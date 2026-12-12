import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CalendarPlus,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Edit3,
  ExternalLink,
  FolderSearch,
  Info,
  ListChecks,
  Plus,
  Printer,
  Save,
  Sparkles,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_READINESS_PROMPTS } from '../../data/constants';
import type {
  CockpitState,
  DiscoveredFeinplanungDoc,
  GuideFocusTarget,
  LessonReviewState,
  LessonSlot,
  NavTabId,
  PendingCategory,
  PrintJob,
  SchoolWeek,
  SubjectId,
} from '../../types/cockpit';
import {
  analyzeLessonFeinplanungProblems,
  auditGrobplanung,
  getDefaultLessonReview,
  getLessonReadinessSummary,
  isLessonReviewed,
} from '../../services/planning/planningAudit';
import {
  buildGeminiLessonFixPrompt,
  evaluateTeachingReadiness,
} from '../../services/planning/readinessEngine';
import { getGeminiDebriefUrl } from '../../services/debrief/geminiBridge';
import { formatSwissDate, formatSwissDateShort, getNextSchoolDay } from '../../utils/swissDate';
import { SubjectBadge } from '../common/SubjectBadge';

type FeinFilter = 'open_only' | 'next_day' | 'next_week' | 'horizon_2w' | 'all';

export function PlanungsCheckView({
  state,
  activeSubTab,
  focusTarget,
  discoveredFeinplanungDocs = [],
  onChangeSubTab,
  onUpdateLessonReview,
  onUpdateLessonFeinplanung,
  onOpenInLiveMode,
  onAddPendingTask,
  onAddPrintJob,
  onUpdateSchoolWeek,
  onGenerateMissingLessons,
  onAddUpcomingWeek,
  onEnsureWeekAndGenerateLessons,
  onImportFromDriveDoc,
  onNavigate,
  onShowToast,
}: {
  state: CockpitState;
  activeSubTab: 'feinplanung' | 'grobplanung';
  focusTarget: GuideFocusTarget | null;
  discoveredFeinplanungDocs?: DiscoveredFeinplanungDoc[];
  onChangeSubTab: (tab: 'feinplanung' | 'grobplanung') => void;
  onUpdateLessonReview: (
    lessonId: string,
    patch: {
      reviewed?: boolean;
      orgTodoNote?: string;
      checklist?: Partial<LessonReviewState['checklist']>;
    }
  ) => void;
  onUpdateLessonFeinplanung: (
    lessonId: string,
    patch: Partial<
      Pick<
        LessonSlot,
        | 'title'
        | 'basisTask'
        | 'gaTask'
        | 'eaTask'
        | 'materials'
        | 'reservations'
        | 'fourTakt'
        | 'notes'
        | 'carryOverNote'
        | 'feinplanungDetails'
        | 'feinplanungDocId'
        | 'teacherScript'
        | 'homeworkAssignment'
        | 'subjectPrepNote'
      >
    >
  ) => void;
  onOpenInLiveMode: (lessonId: string, openEditor?: boolean) => void;
  onAddPendingTask: (task: {
    title: string;
    category: PendingCategory;
    dueDate: string;
    subject?: SubjectId;
    notes?: string;
  }) => void;
  onAddPrintJob: (job: Omit<PrintJob, 'id' | 'done' | 'tonerMode'>) => void;
  onUpdateSchoolWeek: (
    weekNumber: number,
    patch: Partial<Pick<SchoolWeek, 'weekGoal' | 'haFocus' | 'specialNote'>>
  ) => void;
  onGenerateMissingLessons: (weekNumber: number) => void;
  onAddUpcomingWeek: (week: SchoolWeek) => void;
  onEnsureWeekAndGenerateLessons: (week: SchoolWeek) => void;
  onImportFromDriveDoc?: (lessonId: string, docUrlOrId: string) => Promise<void>;
  onNavigate: (tab: NavTabId) => void;
  onShowToast: (msg: string) => void;
}) {
  const activeDate = state.meta.activeDemoDate;
  const nextDay = getNextSchoolDay(activeDate);

  const report = useMemo(() => auditGrobplanung(state), [state]);
  const readiness = useMemo(() => evaluateTeachingReadiness(state), [state]);

  const [filter, setFilter] = useState<FeinFilter>('open_only');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    readiness.twoWeekHorizon.unreviewedLessons[0]?.id ||
      report.unreviewedUpcomingLessons[0]?.id ||
      state.lessons[0]?.id ||
      ''
  );
  const [orgInput, setOrgInput] = useState('');
  const [orgCategory, setOrgCategory] = useState<PendingCategory>('material');

  // Inline Quick-Fix Editor für akute Lücken direkt in der Durchspiel-Karte
  const [quickEditOpen, setQuickEditOpen] = useState(false);
  const [qeTitle, setQeTitle] = useState('');
  const [qeGa, setQeGa] = useState('');
  const [qeEa, setQeEa] = useState('');
  const [qeScript, setQeScript] = useState('');
  const [qeHomework, setQeHomework] = useState('');
  const [qeMaterials, setQeMaterials] = useState('');
  const [qeSubjectPrep, setQeSubjectPrep] = useState('');
  const [showDriveDocs, setShowDriveDocs] = useState(false);

  // Grobplanung: Neue Woche anlegen
  const maxWeekNum = state.weeks.reduce(
    (max, w) => Math.max(max, w.weekNumber),
    state.meta.currentWeekNumber
  );
  const [newWeekNum, setNewWeekNum] = useState(maxWeekNum + 1);
  const [newWeekStart, setNewWeekStart] = useState('2026-12-21');
  const [newWeekEnd, setNewWeekEnd] = useState('2026-12-25');
  const [newWeekGoal, setNewWeekGoal] = useState('');

  useEffect(() => {
    if (focusTarget?.type === 'feinplanung_review' && focusTarget.id) {
      setSelectedLessonId(focusTarget.id);
      setFilter('all');
    }
  }, [focusTarget]);

  const sortedUpcoming = useMemo(() => {
    const relevantWeeks = new Set(
      state.weeks
        .filter(
          (w) =>
            w.status === 'current' ||
            w.status === 'upcoming' ||
            w.endDate >= activeDate
        )
        .map((w) => w.weekNumber)
    );
    return state.lessons
      .filter(
        (l) =>
          !l.isCancelled &&
          (relevantWeeks.has(l.weekNumber) || l.date >= activeDate)
      )
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
      );
  }, [state.lessons, state.weeks, activeDate]);

  const horizonWeekNumbers = useMemo(
    () => new Set(readiness.twoWeekHorizon.horizonWeeks.map((w) => w.weekNumber)),
    [readiness.twoWeekHorizon.horizonWeeks]
  );

  const filteredLessons = useMemo(() => {
    return sortedUpcoming.filter((l) => {
      if (filter === 'next_day') return l.date === nextDay.date;
      if (filter === 'next_week') return l.weekNumber === nextDay.weekNumber;
      if (filter === 'horizon_2w') return horizonWeekNumbers.has(l.weekNumber);
      if (filter === 'open_only') return !isLessonReviewed(l);
      return true;
    });
  }, [filter, nextDay.date, nextDay.weekNumber, horizonWeekNumbers, sortedUpcoming]);

  const activeLesson =
    state.lessons.find((l) => l.id === selectedLessonId) ||
    filteredLessons[0] ||
    sortedUpcoming[0];

  useEffect(() => {
    if (activeLesson) {
      setOrgInput(activeLesson.review?.orgTodoNote || '');
      setQeTitle(activeLesson.title);
      setQeGa(activeLesson.gaTask);
      setQeEa(activeLesson.eaTask);
      setQeScript(activeLesson.teacherScript || '');
      setQeHomework(activeLesson.homeworkAssignment || '');
      setQeMaterials(activeLesson.materials.join('\n'));
      setQeSubjectPrep(activeLesson.subjectPrepNote || '');
      setQuickEditOpen(false);
    }
  }, [activeLesson?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const progressPct =
    report.totalUpcomingLessons > 0
      ? Math.round(
          (report.reviewedUpcomingLessons / report.totalUpcomingLessons) * 100
        )
      : 100;

  const handleMarkReviewedAndAdvance = () => {
    if (!activeLesson) return;
    onUpdateLessonReview(activeLesson.id, {
      reviewed: true,
      checklist: {
        contentChecked: true,
        teacherScriptChecked: true,
        materialsChecked: true,
        differentiationChecked: true,
        homeworkChecked: true,
        subjectSpecificChecked: true,
      },
      orgTodoNote: orgInput,
    });

    const nextCandidate = sortedUpcoming.find(
      (l) => l.id !== activeLesson.id && !isLessonReviewed(l)
    );
    if (nextCandidate) {
      setSelectedLessonId(nextCandidate.id);
      onShowToast(
        `«${activeLesson.title}» ist Unterrichts-Ready ✅ (+15 XP) — nächste Lektion geladen.`
      );
    } else {
      onShowToast('Alle anstehenden Feinplanungen sind durchgespielt & ready! (+15 XP)');
    }
  };

  const handleSaveQuickEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLesson) return;
    onUpdateLessonFeinplanung(activeLesson.id, {
      title: qeTitle.trim() || activeLesson.title,
      gaTask: qeGa.trim() || activeLesson.gaTask,
      eaTask: qeEa.trim() || activeLesson.eaTask,
      teacherScript: qeScript.trim() || undefined,
      homeworkAssignment: qeHomework.trim() || undefined,
      subjectPrepNote: qeSubjectPrep.trim() || undefined,
      materials: qeMaterials
        .split('\n')
        .map((m) => m.trim())
        .filter(Boolean),
    });
    setQuickEditOpen(false);
  };

  const handleCopyGeminiFix = async (openTab: boolean) => {
    if (!activeLesson) return;
    const problems = analyzeLessonFeinplanungProblems(activeLesson, state);
    const prompt = buildGeminiLessonFixPrompt(activeLesson, problems);
    try {
      await navigator.clipboard.writeText(prompt);
      onShowToast(
        'Fix-Prompt für Gemini kopiert — direkt einfügen & Lücke gemeinsam schliessen.'
      );
    } catch {
      onShowToast('Bitte Gemini öffnen und Lektions-Lücken dort beschreiben.');
    }
    if (openTab) {
      window.open(getGeminiDebriefUrl(state), '_blank', 'noopener,noreferrer');
    }
  };

  const handleCreatePendingFromOrg = () => {
    if (!activeLesson || !orgInput.trim()) return;
    onAddPendingTask({
      title: `${orgInput.trim()} (${SUBJECTS[activeLesson.subject].shortName} ${formatSwissDate(activeLesson.date)})`,
      category: orgCategory,
      dueDate: activeLesson.date,
      subject: activeLesson.subject,
      notes: `Aus Feinplanungs-Check für «${activeLesson.title}»`,
    });
    onUpdateLessonReview(activeLesson.id, { orgTodoNote: orgInput.trim() });
    setOrgInput('');
    onShowToast('Organisations-Pendenz direkt angelegt.');
  };

  const handleCreatePrintFromOrg = () => {
    if (!activeLesson) return;
    const title = orgInput.trim() || `Arbeitsblätter ${activeLesson.title}`;
    onAddPrintJob({
      title,
      copies: activeLesson.halfClass === 'ALL' ? state.students.length : 11,
      audienceLabel:
        activeLesson.halfClass === 'ALL'
          ? `${state.students.length}× ganze Klasse`
          : '11× Halbklasse',
      category: 'arbeitsblatt',
      subject: activeLesson.subject,
      weekNumber: activeLesson.weekNumber,
      previewType: 'summary',
    });
    onShowToast(`Druckauftrag «${title}» in den Druck-Batch gelegt.`);
  };

  const handleAddNewWeek = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWeekNum || !newWeekStart || !newWeekEnd) return;
    onAddUpcomingWeek({
      weekNumber: newWeekNum,
      quarter: state.meta.currentQuarter,
      label: `${formatSwissDate(newWeekStart)}–${formatSwissDate(newWeekEnd)}`,
      startDate: newWeekStart,
      endDate: newWeekEnd,
      status: 'upcoming',
      weekGoal: newWeekGoal.trim() || `Wochenziel KW ${newWeekNum} festlegen`,
      haFocus: '10–15 Min. (4-Säulen-HA)',
    });
    setNewWeekNum((n) => n + 1);
    setNewWeekGoal('');
  };

  const errorCount = report.issues.filter((i) => i.severity === 'error').length;
  const warningCount = report.issues.filter((i) => i.severity === 'warning').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display flex items-center gap-2 text-xl font-bold text-ink dark:text-white">
            <ListChecks className="h-5 w-5 text-amber-600" />
            Planungs-Check: Feinplanungen & Grobplanung
          </h1>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Auch was schon im Google Drive steht, wird hier aktiv abgefragt und durchdacht — inklusive Grobplanungs-Lückenprüfung.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => onChangeSubTab('feinplanung')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeSubTab === 'feinplanung'
                ? 'bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950'
                : 'text-stone-600 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            Feinplanungen durchdenken ({report.unreviewedUpcomingLessons.length} offen)
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('grobplanung')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeSubTab === 'grobplanung'
                ? 'bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950'
                : 'text-stone-600 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            Grobplanung prüfen ({errorCount + warningCount} Hinweise)
          </button>
        </div>
      </div>

      {/* Fortschrittsbalken über alle kommenden Lektionen */}
      <section className="paper-card rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-ink dark:text-white">
            Durchdacht-Quote (aktuelle & kommende Wochen):{' '}
            <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
              {report.reviewedUpcomingLessons} / {report.totalUpcomingLessons} Lektionen ({progressPct}%)
            </span>
          </span>
          <span className="text-stone-500 dark:text-slate-400">
            Pro durchdachter Feinplanung: +15 XP
          </span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </section>

      {activeSubTab === 'feinplanung' ? (
        <div className="space-y-4">
          {/* Warnkarte falls im 2-Wochen-Horizont (nächste Woche!) Lektionen fehlen */}
          {readiness.twoWeekHorizon.missingWeekSlots.length > 0 && (
            <section className="space-y-2 rounded-xl border border-red-300 bg-red-50/80 p-3.5 dark:border-red-900/70 dark:bg-red-950/30">
              <p className="flex items-center gap-1.5 text-xs font-bold text-red-900 dark:text-red-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Lücke im 2-Wochen-Horizont: Fehlende Lektionen für kommende Schulwochen
              </p>
              <div className="space-y-2">
                {readiness.twoWeekHorizon.missingWeekSlots.map((slot) => (
                  <div
                    key={slot.weekNumber}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs dark:border-red-900/60 dark:bg-slate-900"
                  >
                    <div>
                      <span className="font-mono font-bold text-ink dark:text-white">
                        KW {slot.weekNumber} ({slot.label})
                      </span>
                      <span className="ml-2 text-stone-600 dark:text-slate-300">
                        {slot.existingCount}/{slot.expectedCount} Lektionen erfasst
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEnsureWeekAndGenerateLessons(slot.weekObj)}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Standard-Lektionen anlegen &amp; durchspielen
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Gefundene Google Drive Feinplanungs-Docs (falls verbunden) */}
          {discoveredFeinplanungDocs.length > 0 && (
            <section className="paper-card rounded-xl p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-bold text-ink dark:text-white">
                  <FolderSearch className="h-4 w-4 text-sky-600" />
                  {discoveredFeinplanungDocs.length} Feinplanungs-Dokument(e) in Google Drive gefunden
                </span>
                <button
                  type="button"
                  onClick={() => setShowDriveDocs((v) => !v)}
                  className="rounded-lg border border-stone-200 bg-paper px-2.5 py-1 font-semibold text-ink hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {showDriveDocs ? 'Ausblenden' : 'Liste anzeigen & verknüpfen'}
                </button>
              </div>
              {showDriveDocs && (
                <div className="mt-2.5 max-h-48 space-y-1.5 overflow-y-auto border-t border-stone-100 pt-2.5 dark:border-slate-800">
                  {discoveredFeinplanungDocs.map((doc) => (
                    <div
                      key={doc.fileId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-ink dark:text-white">
                          {doc.name}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          {doc.folderName}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {doc.webViewLink && (
                          <a
                            href={doc.webViewLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-stone-200 bg-white px-2 py-1 text-[11px] font-medium text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            Öffnen <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {activeLesson && onImportFromDriveDoc && (
                          <button
                            type="button"
                            onClick={() => onImportFromDriveDoc(activeLesson.id, doc.fileId)}
                            className="rounded bg-sky-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-sky-800"
                          >
                            Mit aktiver Lektion verknüpfen
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          <div className="grid gap-5 lg:grid-cols-12">
          {/* Linke Spalte: Filter & Lektionsliste */}
          <div className="space-y-3 lg:col-span-5">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  {
                    id: 'open_only',
                    label: `Noch offen (${sortedUpcoming.filter((l) => !isLessonReviewed(l)).length})`,
                  },
                  {
                    id: 'next_day',
                    label: `Nächster Tag (${nextDay.weekday} ${formatSwissDateShort(nextDay.date)})`,
                  },
                  { id: 'next_week', label: `KW ${nextDay.weekNumber}` },
                  {
                    id: 'horizon_2w',
                    label: `2-Wochen-Horizont (${readiness.twoWeekHorizon.totalCount})`,
                  },
                  { id: 'all', label: `Alle (${sortedUpcoming.length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    filter === f.id
                      ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                      : 'border-stone-200 bg-white text-stone-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {filteredLessons.length === 0 ? (
                <div className="paper-card rounded-xl p-6 text-center text-xs text-stone-500 dark:text-slate-400">
                  Keine Lektionen in diesem Filter — falls kommende Wochen fehlen, oben mit 1 Klick anlegen.
                </div>
              ) : (
                filteredLessons.map((lesson) => {
                  const summary = getLessonReadinessSummary(lesson);
                  const active = activeLesson?.id === lesson.id;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => setSelectedLessonId(lesson.id)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-stone-900 bg-white ring-2 ring-stone-900/15 dark:border-amber-500 dark:bg-slate-900 dark:ring-amber-500/20'
                          : 'border-stone-200 bg-white/80 hover:bg-white dark:border-slate-800 dark:bg-slate-900/60 dark:hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-semibold text-stone-500 dark:text-slate-400">
                            KW {lesson.weekNumber} · {lesson.weekday} {formatSwissDate(lesson.date)}
                          </span>
                          <SubjectBadge subject={lesson.subject} halfClass={lesson.halfClass} />
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            summary.status === 'ready'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                              : summary.status === 'in_progress'
                                ? 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-300'
                                : 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300'
                          }`}
                        >
                          {summary.status === 'ready'
                            ? 'Ready ✅'
                            : `${summary.checkedCount}/${summary.totalCount} geprüft`}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs font-bold text-ink dark:text-white">
                        {lesson.title}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Rechte Spalte: Tiefe Durchspiel-Karte ("Bin ich wirklich ready?") */}
          <div className="lg:col-span-7">
            {activeLesson ? (
              (() => {
                const review = activeLesson.review || getDefaultLessonReview();
                const summary = getLessonReadinessSummary(activeLesson);
                const problems = analyzeLessonFeinplanungProblems(activeLesson, state);
                const subjectPrompt = SUBJECT_READINESS_PROMPTS[activeLesson.subject];
                const feinLink = activeLesson.links.find(
                  (l) => l.kind === 'feinplanung'
                );
                return (
                  <section className="paper-card space-y-4 rounded-xl p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-xs font-semibold text-stone-700 dark:bg-slate-800 dark:text-slate-300">
                            KW {activeLesson.weekNumber} · {activeLesson.weekday} {formatSwissDate(activeLesson.date)} · {activeLesson.startTime}–{activeLesson.endTime}
                          </span>
                          <SubjectBadge
                            subject={activeLesson.subject}
                            halfClass={activeLesson.halfClass}
                          />
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              summary.status === 'ready'
                                ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300'
                                : summary.status === 'in_progress'
                                  ? 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-300'
                                  : 'bg-red-100 text-red-900 dark:bg-red-950/70 dark:text-red-300'
                            }`}
                          >
                            {summary.status === 'ready'
                              ? 'Unterrichts-Ready ✅'
                              : `In Prüfung (${summary.checkedCount}/${summary.totalCount})`}
                          </span>
                        </div>
                        <h2 className="font-display mt-2 text-lg font-bold text-ink dark:text-white">
                          {activeLesson.title}
                        </h2>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {feinLink && !feinLink.url.startsWith('#') && (
                          <a
                            href={feinLink.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            Drive-Doc <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setQuickEditOpen((v) => !v)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                            quickEditOpen
                              ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                              : 'border-stone-200 bg-white text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
                          }`}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          {quickEditOpen ? 'Quick-Fix schliessen' : 'Hier direkt fixen'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenInLiveMode(activeLesson.id, true)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Live-Editor
                        </button>
                      </div>
                    </div>

                    {/* Inline Quick-Fix Formular */}
                    {quickEditOpen && (
                      <form
                        onSubmit={handleSaveQuickEdit}
                        className="space-y-3 rounded-xl border border-sky-300 bg-sky-50/70 p-3.5 text-xs dark:border-sky-800 dark:bg-sky-950/30"
                      >
                        <p className="font-bold text-sky-950 dark:text-sky-100">
                          Lektion direkt hier vervollständigen &amp; absichern:
                        </p>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          <div className="sm:col-span-2">
                            <label className="mb-1 block font-semibold text-stone-600 dark:text-slate-300">
                              Lektionstitel / Thema
                            </label>
                            <input
                              type="text"
                              value={qeTitle}
                              onChange={(e) => setQeTitle(e.target.value)}
                              className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-stone-600 dark:text-slate-300">
                              ● Grundanspruch (GA — Pflicht für alle)
                            </label>
                            <input
                              type="text"
                              value={qeGa}
                              onChange={(e) => setQeGa(e.target.value)}
                              className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-stone-600 dark:text-slate-300">
                              ★ Erweiterter Anspruch (wenn Kinder schneller sind)
                            </label>
                            <input
                              type="text"
                              value={qeEa}
                              onChange={(e) => setQeEa(e.target.value)}
                              placeholder="Konkreter Zusatzauftrag..."
                              className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="mb-1 block font-semibold text-stone-600 dark:text-slate-300">
                              Was sage ich den Kindern genau? (Einstieg, Auftragserklärung, Übergänge)
                            </label>
                            <textarea
                              rows={2}
                              value={qeScript}
                              onChange={(e) => setQeScript(e.target.value)}
                              placeholder="z. B. Erst gemeinsam Beispiel 1 lösen, dann 15 Min. Partnerarbeit, Stopp-Signal bei ..."
                              className="w-full rounded-lg border border-stone-200 bg-white p-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-stone-600 dark:text-slate-300">
                              Hausaufgaben / Freitags-GA-Nachhol-Auftrag
                            </label>
                            <input
                              type="text"
                              value={qeHomework}
                              onChange={(e) => setQeHomework(e.target.value)}
                              placeholder="z. B. Wer ● GA bis 11:00 nicht hat: AH S. 126 fertig"
                              className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-stone-600 dark:text-slate-300">
                              {subjectPrompt.noteLabel}
                            </label>
                            <input
                              type="text"
                              value={qeSubjectPrep}
                              onChange={(e) => setQeSubjectPrep(e.target.value)}
                              placeholder={subjectPrompt.notePlaceholder}
                              className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="mb-1 block font-semibold text-stone-600 dark:text-slate-300">
                              Material &amp; Mitnehmen (eine Zeile pro Stück)
                            </label>
                            <textarea
                              rows={2}
                              value={qeMaterials}
                              onChange={(e) => setQeMaterials(e.target.value)}
                              className="w-full rounded-lg border border-stone-200 bg-white p-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setQuickEditOpen(false)}
                            className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-semibold text-stone-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            Abbrechen
                          </button>
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-700 px-3.5 py-1.5 font-semibold text-white hover:bg-sky-800"
                          >
                            <Save className="h-3.5 w-3.5" />
                            Änderungen speichern
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Mitdenk-Probleme & 1-Klick-Fixes + Gemini-Brücke */}
                    {problems.length > 0 && (
                      <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-200">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="flex items-center gap-1.5 font-bold">
                            <Sparkles className="h-3.5 w-3.5" />
                            Cockpit-Mitdenk-Check ({problems.length} Punkt(e) prüfen):
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCopyGeminiFix(false)}
                              className="inline-flex items-center gap-1 rounded-md border border-amber-400 bg-white px-2 py-1 text-[11px] font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200"
                            >
                              <Copy className="h-3 w-3" />
                              Fix-Prompt kopieren
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyGeminiFix(true)}
                              className="inline-flex items-center gap-1 rounded-md bg-sky-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-sky-800"
                            >
                              <Sparkles className="h-3 w-3" />
                              Mit Gemini fixen
                            </button>
                          </div>
                        </div>
                        <ul className="space-y-1.5">
                          {problems.map((p) => (
                            <li
                              key={p.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/80 px-2.5 py-1.5 dark:bg-slate-900/70"
                            >
                              <span className="flex-1">
                                <strong className="mr-1">
                                  {p.severity === 'blocker'
                                    ? '🔴'
                                    : p.severity === 'warning'
                                      ? '🟠'
                                      : '💡'}
                                </strong>
                                {p.message}
                              </span>
                              {p.fixAction === 'quick_edit' && (
                                <button
                                  type="button"
                                  onClick={() => setQuickEditOpen(true)}
                                  className="rounded border border-stone-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                >
                                  {p.fixLabel}
                                </button>
                              )}
                              {p.fixAction === 'add_print' && (
                                <button
                                  type="button"
                                  onClick={handleCreatePrintFromOrg}
                                  className="rounded border border-amber-400 bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-950 hover:bg-amber-200"
                                >
                                  {p.fixLabel}
                                </button>
                              )}
                              {p.fixAction === 'add_reservation' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onAddPendingTask({
                                      title: `Geräte/Reservation klären: ${activeLesson.title}`,
                                      category: 'material',
                                      dueDate: activeLesson.date,
                                      subject: activeLesson.subject,
                                    });
                                  }}
                                  className="rounded border border-stone-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                >
                                  {p.fixLabel}
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Kompakter Blick auf Feinplanung */}
                    <div className="grid gap-2.5 rounded-xl border border-stone-200 bg-paper p-3 text-xs dark:border-slate-700 dark:bg-slate-950 sm:grid-cols-2">
                      <div>
                        <p className="font-bold text-stone-500">1. Stille-Start &amp; 2. Ich-Wir-Du</p>
                        <p className="mt-0.5 text-ink dark:text-slate-200">
                          {activeLesson.fourTakt.stilleStart} · {activeLesson.fourTakt.ichWirDu}
                        </p>
                      </div>
                      <div>
                        <p className="font-bold text-stone-500">3. Selbstständig &amp; 4. Abschluss</p>
                        <p className="mt-0.5 text-ink dark:text-slate-200">
                          {activeLesson.fourTakt.selbststaendig} · {activeLesson.fourTakt.blitzAbschluss}
                        </p>
                      </div>
                      <div>
                        <p className="font-bold text-stone-500">● GA (Pflicht) &amp; ★ EA (Schnelle SuS)</p>
                        <p className="mt-0.5 text-ink dark:text-slate-200">
                          <strong>● GA:</strong> {activeLesson.gaTask}
                          <br />
                          <strong>★ EA:</strong> {activeLesson.eaTask}
                        </p>
                      </div>
                      <div>
                        <p className="font-bold text-stone-500">Material &amp; Reservationen</p>
                        <p className="mt-0.5 text-ink dark:text-slate-200">
                          {activeLesson.materials.length > 0
                            ? activeLesson.materials.join(' · ')
                            : 'Kein Material eingetragen'}{' '}
                          {activeLesson.reservations.length > 0
                            ? `| ${activeLesson.reservations.join(' · ')}`
                            : ''}
                        </p>
                      </div>
                      {(activeLesson.teacherScript ||
                        activeLesson.homeworkAssignment ||
                        activeLesson.subjectPrepNote) && (
                        <div className="sm:col-span-2 space-y-1 border-t border-stone-200 pt-2 dark:border-slate-800">
                          {activeLesson.teacherScript && (
                            <p className="text-ink dark:text-slate-200">
                              <strong>Was sage ich?</strong> {activeLesson.teacherScript}
                            </p>
                          )}
                          {activeLesson.homeworkAssignment && (
                            <p className="text-ink dark:text-slate-200">
                              <strong>Hausaufgaben / GA-Sicherung:</strong>{' '}
                              {activeLesson.homeworkAssignment}
                            </p>
                          )}
                          {activeLesson.subjectPrepNote && (
                            <p className="text-ink dark:text-slate-200">
                              <strong>Fach-Notiz:</strong> {activeLesson.subjectPrepNote}
                            </p>
                          )}
                        </div>
                      )}
                      {activeLesson.feinplanungDetails && (
                        <div className="sm:col-span-2 border-t border-stone-200 pt-2 dark:border-slate-800">
                          <p className="font-bold text-stone-500">Eigene Feinplanung (Live)</p>
                          <p className="mt-0.5 whitespace-pre-wrap text-ink dark:text-slate-200">
                            {activeLesson.feinplanungDetails}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* 6-Punkte-Durchspiel-Checkliste */}
                    <div className="space-y-2">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-slate-400">
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        Bin ich wirklich ready? (6-Punkte-Durchspiel-Check)
                      </p>

                      {(
                        [
                          {
                            key: 'contentChecked',
                            label:
                              '1. Ablauf durchgespielt: 4-Takt-Schritte & 45-Min.-Zeitbudget funktionieren',
                          },
                          {
                            key: 'teacherScriptChecked',
                            label:
                              '2. Was sage ich den Kindern? Einstieg, Auftragserklärung & Übergänge sind klar',
                          },
                          {
                            key: 'materialsChecked',
                            label:
                              '3. Vorbereiten & Mitnehmen: Kopien, Arbeitsblätter, Lösungen & Geräte sind geklärt',
                          },
                          {
                            key: 'differentiationChecked',
                            label:
                              '4. Grundanspruch (● GA) & Schnelle Kinder (★ EA / erweiterter Anspruch) stehen fest',
                          },
                          {
                            key: 'homeworkChecked',
                            label:
                              '5. Hausaufgaben & Gleichschritt: Klar, was HA ist und was bei fehlendem ● GA am Fr nachgeholt wird',
                          },
                          {
                            key: 'subjectSpecificChecked',
                            label: `6. ${subjectPrompt.checkLabel}`,
                          },
                        ] as const
                      ).map((item) => (
                        <label
                          key={item.key}
                          className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-ink transition hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(review.checklist[item.key])}
                            onChange={(e) =>
                              onUpdateLessonReview(activeLesson.id, {
                                checklist: { [item.key]: e.target.checked },
                              })
                            }
                            className="mt-0.5 h-4 w-4 accent-emerald-700"
                          />
                          <span>{item.label}</span>
                        </label>
                      ))}
                    </div>

                    {/* Was muss ich dafür noch organisieren? */}
                    <div className="space-y-2 rounded-xl border border-stone-200 bg-paper p-3 dark:border-slate-700 dark:bg-slate-950">
                      <label className="block text-xs font-bold text-ink dark:text-white">
                        Was muss ich für diese Lektion noch organisieren / mitnehmen / abklären?
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          value={orgInput}
                          onChange={(e) => setOrgInput(e.target.value)}
                          placeholder="z. B. 21× Arbeitsblatt kopieren, Audio-Datei auf USB, iPads buchen..."
                          className="min-w-[200px] flex-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <select
                          value={orgCategory}
                          onChange={(e) =>
                            setOrgCategory(e.target.value as PendingCategory)
                          }
                          aria-label="Kategorie für Organisations-Pendenz"
                          className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        >
                          <option value="material">Material / Technik</option>
                          <option value="drucken">Drucken / Kopieren</option>
                          <option value="planung">Planung &amp; Unterricht</option>
                          <option value="sabina">Sabina</option>
                          <option value="korrigieren">Korrigieren</option>
                          <option value="eltern_admin">Eltern / Admin</option>
                        </select>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleCreatePendingFromOrg}
                          disabled={!orgInput.trim()}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-stone-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Als Pendenz anlegen
                        </button>
                        <button
                          type="button"
                          onClick={handleCreatePrintFromOrg}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          In Druck-Batch aufnehmen
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 dark:border-slate-800">
                      {review.reviewed ? (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateLessonReview(activeLesson.id, { reviewed: false })
                          }
                          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          Wieder auf «Noch prüfen» setzen
                        </button>
                      ) : (
                        <span className="text-xs text-stone-500 dark:text-slate-400">
                          Sobald du dich sicher fühlst: abhaken &amp; direkt zur nächsten Lektion.
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={handleMarkReviewedAndAdvance}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 active:scale-95"
                      >
                        <Check className="h-4 w-4" />
                        Ready zum Unterrichten ✅ &amp; weiter
                      </button>
                    </div>
                  </section>
                );
              })()
            ) : (
              <div className="paper-card rounded-xl p-8 text-center text-sm text-stone-500">
                Keine Lektionen gefunden.
              </div>
            )}
          </div>
          </div>
        </div>
      ) : (
        /* Tab 2: Grobplanung prüfen */
        <div className="space-y-5">
          {/* Kennzahlen */}
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="paper-card rounded-xl p-3.5">
              <p className="text-xs text-stone-500">Geprüfte Wochen</p>
              <p className="mt-1 font-mono text-xl font-bold text-ink dark:text-white">
                {report.weekSummaries.length}
              </p>
            </div>
            <div className="paper-card rounded-xl p-3.5">
              <p className="text-xs text-stone-500">Fehlende Blöcke / Fehler</p>
              <p className="mt-1 font-mono text-xl font-bold text-red-700 dark:text-red-400">
                {errorCount}
              </p>
            </div>
            <div className="paper-card rounded-xl p-3.5">
              <p className="text-xs text-stone-500">Engpässe / Warnungen</p>
              <p className="mt-1 font-mono text-xl font-bold text-amber-700 dark:text-amber-400">
                {warningCount}
              </p>
            </div>
            <div className="paper-card rounded-xl p-3.5">
              <p className="text-xs text-stone-500">Feinplanungen durchdacht</p>
              <p className="mt-1 font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400">
                {report.reviewedUpcomingLessons}/{report.totalUpcomingLessons}
              </p>
            </div>
          </div>

          {/* Konkrete Prüfbefunde */}
          <section className="space-y-2.5">
            <h2 className="font-display text-sm font-bold text-ink dark:text-white">
              Automatische Grobplanungs-Prüfung (Lücken, Zeitbudget, Halbklassen & Prüfungen)
            </h2>

            {report.issues.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4" />
                Keine Lücken oder Engpässe in der Grobplanung gefunden!
              </div>
            ) : (
              <div className="space-y-2.5">
                {report.issues.map((issue) => {
                  const isFocused =
                    focusTarget?.type === 'grobplanung' &&
                    focusTarget.id === issue.id;
                  const cls =
                    issue.severity === 'error'
                      ? 'border-red-300 bg-red-50/80 dark:border-red-800/70 dark:bg-red-950/30'
                      : issue.severity === 'warning'
                        ? 'border-amber-300 bg-amber-50/80 dark:border-amber-800/70 dark:bg-amber-950/30'
                        : 'border-stone-200 bg-white dark:border-slate-700 dark:bg-slate-900';

                  return (
                    <div
                      key={issue.id}
                      className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border p-3.5 text-xs ${cls} ${
                        isFocused ? 'ring-2 ring-stone-900 dark:ring-amber-400' : ''
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 font-bold text-ink dark:text-white">
                          {issue.severity === 'error' ? (
                            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                          ) : issue.severity === 'warning' ? (
                            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                          ) : (
                            <Info className="h-4 w-4 shrink-0 text-sky-600" />
                          )}
                          <span>{issue.title}</span>
                        </div>
                        <p className="text-stone-700 dark:text-slate-300">
                          {issue.description}
                        </p>
                        <p className="font-medium text-stone-600 dark:text-slate-400">
                          Empfehlung: {issue.suggestion}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {issue.actionKind === 'generate_week_lessons' && (
                          <button
                            type="button"
                            onClick={() => onGenerateMissingLessons(issue.weekNumber)}
                            className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
                          >
                            6 Standard-Lektionen anlegen
                          </button>
                        )}
                        {issue.actionKind === 'open_feinplanung_review' && (
                          <button
                            type="button"
                            onClick={() => {
                              if (issue.lessonId) setSelectedLessonId(issue.lessonId);
                              onChangeSubTab('feinplanung');
                            }}
                            className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
                          >
                            Feinplanungen öffnen
                          </button>
                        )}
                        {issue.actionKind === 'open_exams' && (
                          <button
                            type="button"
                            onClick={() => onNavigate('pruefungen')}
                            className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
                          >
                            Prüfungs-Radar öffnen
                          </button>
                        )}
                        {issue.actionKind === 'open_studio' && (
                          <button
                            type="button"
                            onClick={() => onNavigate('studio')}
                            className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
                          >
                            Zum Studio
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onAddPendingTask({
                              title: `Grobplanung KW ${issue.weekNumber}: ${issue.title}`,
                              category: 'material',
                              dueDate: state.meta.activeDemoDate,
                              notes: issue.suggestion,
                            });
                            onShowToast('Hinweis als Pendenz ins Radar übernommen.');
                          }}
                          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          Als Pendenz merken
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Wochen-für-Wochen Grobplanungs-Übersicht */}
          <section className="space-y-3">
            <h2 className="font-display text-sm font-bold text-ink dark:text-white">
              Wochen-Übersicht (KW bearbeiten & fehlende Blöcke ergänzen)
            </h2>

            <div className="space-y-3">
              {report.weekSummaries.map((ws) => (
                <div
                  key={ws.week.weekNumber}
                  className="paper-card space-y-3 rounded-xl p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-stone-900 px-2.5 py-0.5 font-mono text-xs font-bold text-white dark:bg-amber-500 dark:text-stone-950">
                        KW {ws.week.weekNumber}
                      </span>
                      <span className="text-xs font-semibold text-ink dark:text-white">
                        {ws.week.label}
                      </span>
                      <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[11px] text-stone-700 dark:bg-slate-800 dark:text-slate-300">
                        {ws.plannedLessonCount}/{ws.expectedLessonCount} Lektionen
                      </span>
                      <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {ws.reviewedLessonCount} durchdacht
                      </span>
                      {ws.examsInWeek > 0 && (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                          {ws.examsInWeek} Prüfung(en)
                        </span>
                      )}
                    </div>

                    {ws.plannedLessonCount < ws.expectedLessonCount && (
                      <button
                        type="button"
                        onClick={() => onGenerateMissingLessons(ws.week.weekNumber)}
                        className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Fehlende Standard-Lektionen anlegen
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-stone-500">
                        Wochenziel
                      </label>
                      <input
                        type="text"
                        value={ws.week.weekGoal}
                        onChange={(e) =>
                          onUpdateSchoolWeek(ws.week.weekNumber, {
                            weekGoal: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-stone-500">
                        HA-Fokus (4-Säulen)
                      </label>
                      <input
                        type="text"
                        value={ws.week.haFocus}
                        onChange={(e) =>
                          onUpdateSchoolWeek(ws.week.weekNumber, {
                            haFocus: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-stone-500">
                        Spezialhinweis / Ferien / Entlastung
                      </label>
                      <input
                        type="text"
                        value={ws.week.specialNote || ''}
                        onChange={(e) =>
                          onUpdateSchoolWeek(ws.week.weekNumber, {
                            specialNote: e.target.value,
                          })
                        }
                        placeholder="z. B. Prüfungswoche, Ausfall, Projekttag..."
                        className="w-full rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Weitere Schulwoche hinzufügen */}
            <form
              onSubmit={handleAddNewWeek}
              className="paper-card flex flex-wrap items-end gap-2.5 rounded-xl p-4"
            >
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-stone-500">
                  KW
                </label>
                <input
                  type="number"
                  min={1}
                  max={53}
                  value={newWeekNum}
                  onChange={(e) => setNewWeekNum(Number(e.target.value))}
                  className="w-20 rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-stone-500">
                  Montag
                </label>
                <input
                  type="date"
                  value={newWeekStart}
                  onChange={(e) => setNewWeekStart(e.target.value)}
                  className="rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-stone-500">
                  Freitag
                </label>
                <input
                  type="date"
                  value={newWeekEnd}
                  onChange={(e) => setNewWeekEnd(e.target.value)}
                  className="rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="min-w-[200px] flex-1">
                <label className="mb-1 block text-[11px] font-semibold text-stone-500">
                  Wochenziel (optional)
                </label>
                <input
                  type="text"
                  value={newWeekGoal}
                  onChange={(e) => setNewWeekGoal(e.target.value)}
                  placeholder="Neues Wochenziel für die Grobplanung..."
                  className="w-full rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                Woche ergänzen
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
