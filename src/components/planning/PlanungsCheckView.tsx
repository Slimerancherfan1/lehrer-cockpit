import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CalendarPlus,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  ExternalLink,
  Info,
  ListChecks,
  Plus,
  Printer,
  Sparkles,
} from 'lucide-react';
import { SUBJECTS } from '../../data/constants';
import type {
  CockpitState,
  GuideFocusTarget,
  LessonReviewState,
  NavTabId,
  PendingCategory,
  PrintJob,
  SchoolWeek,
  SubjectId,
} from '../../types/cockpit';
import {
  analyzeLessonFeinplanungHints,
  auditGrobplanung,
  getDefaultLessonReview,
  isLessonReviewed,
} from '../../services/planning/planningAudit';
import { formatSwissDate, getNextSchoolDay } from '../../utils/swissDate';
import { SubjectBadge } from '../common/SubjectBadge';

type FeinFilter = 'next_day' | 'current_week' | 'open_only' | 'all';

export function PlanungsCheckView({
  state,
  activeSubTab,
  focusTarget,
  onChangeSubTab,
  onUpdateLessonReview,
  onOpenInLiveMode,
  onAddPendingTask,
  onAddPrintJob,
  onUpdateSchoolWeek,
  onGenerateMissingLessons,
  onAddUpcomingWeek,
  onNavigate,
  onShowToast,
}: {
  state: CockpitState;
  activeSubTab: 'feinplanung' | 'grobplanung';
  focusTarget: GuideFocusTarget | null;
  onChangeSubTab: (tab: 'feinplanung' | 'grobplanung') => void;
  onUpdateLessonReview: (
    lessonId: string,
    patch: {
      reviewed?: boolean;
      orgTodoNote?: string;
      checklist?: Partial<LessonReviewState['checklist']>;
    }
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
  onNavigate: (tab: NavTabId) => void;
  onShowToast: (msg: string) => void;
}) {
  const activeDate = state.meta.activeDemoDate;
  const nextDay = getNextSchoolDay(activeDate);

  const report = useMemo(() => auditGrobplanung(state), [state]);

  const [filter, setFilter] = useState<FeinFilter>('open_only');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    report.unreviewedUpcomingLessons[0]?.id || state.lessons[0]?.id || ''
  );
  const [orgInput, setOrgInput] = useState('');
  const [orgCategory, setOrgCategory] = useState<PendingCategory>('material');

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
        .filter((w) => w.status === 'current' || w.status === 'upcoming')
        .map((w) => w.weekNumber)
    );
    return state.lessons
      .filter((l) => !l.isCancelled && relevantWeeks.has(l.weekNumber))
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
      );
  }, [state.lessons, state.weeks]);

  const filteredLessons = useMemo(() => {
    return sortedUpcoming.filter((l) => {
      if (filter === 'next_day') return l.date === nextDay.date;
      if (filter === 'current_week')
        return l.weekNumber === state.meta.currentWeekNumber;
      if (filter === 'open_only') return !isLessonReviewed(l);
      return true;
    });
  }, [filter, nextDay.date, sortedUpcoming, state.meta.currentWeekNumber]);

  const activeLesson =
    state.lessons.find((l) => l.id === selectedLessonId) ||
    filteredLessons[0] ||
    sortedUpcoming[0];

  useEffect(() => {
    if (activeLesson) {
      setOrgInput(activeLesson.review?.orgTodoNote || '');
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
        materialsChecked: true,
        differentiationChecked: true,
      },
      orgTodoNote: orgInput,
    });

    const nextCandidate = sortedUpcoming.find(
      (l) => l.id !== activeLesson.id && !isLessonReviewed(l)
    );
    if (nextCandidate) {
      setSelectedLessonId(nextCandidate.id);
      onShowToast(
        `«${activeLesson.title}» durchdacht ✅ (+15 XP) — nächste Lektion geladen.`
      );
    } else {
      onShowToast('Alle anstehenden Feinplanungen sind durchdacht! (+15 XP)');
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
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Linke Spalte: Filter & Lektionsliste */}
          <div className="space-y-3 lg:col-span-5">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'open_only', label: `Noch offen (${report.unreviewedUpcomingLessons.length})` },
                  { id: 'next_day', label: `Nächster Tag (${nextDay.weekday})` },
                  { id: 'current_week', label: `KW ${state.meta.currentWeekNumber}` },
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
                  Keine offenen Lektionen in diesem Filter — stark!
                </div>
              ) : (
                filteredLessons.map((lesson) => {
                  const reviewed = isLessonReviewed(lesson);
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
                            reviewed
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300'
                          }`}
                        >
                          {reviewed ? 'Durchdacht ✅' : 'Noch prüfen'}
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

          {/* Rechte Spalte: Aktive Abfrage-Karte */}
          <div className="lg:col-span-7">
            {activeLesson ? (
              (() => {
                const review = activeLesson.review || getDefaultLessonReview();
                const hints = analyzeLessonFeinplanungHints(activeLesson, state);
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
                          onClick={() => onOpenInLiveMode(activeLesson.id, true)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Im Live-Modus bearbeiten
                        </button>
                      </div>
                    </div>

                    {/* Automatische Hinweise aus Analyse */}
                    {hints.length > 0 && (
                      <div className="space-y-1 rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-200">
                        <p className="flex items-center gap-1.5 font-bold">
                          <Sparkles className="h-3.5 w-3.5" />
                          Nathin-Check: Darauf solltest du kurz achten:
                        </p>
                        <ul className="list-disc space-y-0.5 pl-4">
                          {hints.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Kompakter Blick auf Feinplanung */}
                    <div className="grid gap-2.5 rounded-xl border border-stone-200 bg-paper p-3 text-xs dark:border-slate-700 dark:bg-slate-950 sm:grid-cols-2">
                      <div>
                        <p className="font-bold text-stone-500">1. Stille-Start & 2. Ich-Wir-Du</p>
                        <p className="mt-0.5 text-ink dark:text-slate-200">
                          {activeLesson.fourTakt.stilleStart} · {activeLesson.fourTakt.ichWirDu}
                        </p>
                      </div>
                      <div>
                        <p className="font-bold text-stone-500">3. Selbstständig & 4. Abschluss</p>
                        <p className="mt-0.5 text-ink dark:text-slate-200">
                          {activeLesson.fourTakt.selbststaendig} · {activeLesson.fourTakt.blitzAbschluss}
                        </p>
                      </div>
                      <div className="sm:col-span-2">
                        <p className="font-bold text-stone-500">Material & Reservationen</p>
                        <p className="mt-0.5 text-ink dark:text-slate-200">
                          {activeLesson.materials.length > 0
                            ? activeLesson.materials.join(' · ')
                            : 'Kein Material eingetragen'}{' '}
                          {activeLesson.reservations.length > 0
                            ? `| ${activeLesson.reservations.join(' · ')}`
                            : ''}
                        </p>
                      </div>
                      {activeLesson.feinplanungDetails && (
                        <div className="sm:col-span-2 border-t border-stone-200 pt-2 dark:border-slate-800">
                          <p className="font-bold text-stone-500">Eigene Feinplanung (Live)</p>
                          <p className="mt-0.5 whitespace-pre-wrap text-ink dark:text-slate-200">
                            {activeLesson.feinplanungDetails}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Abfrage-Checkliste */}
                    <div className="space-y-2">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-slate-400">
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        Kurz-Abfrage: Ist diese Feinplanung wirklich durchdacht?
                      </p>

                      {(
                        [
                          {
                            key: 'contentChecked',
                            label: 'Ablauf & 4-Takt-Schritte im Kopf durchgespielt (passt der Einstieg?)',
                          },
                          {
                            key: 'materialsChecked',
                            label: 'Kopien, Arbeitsblätter, Audio & Geräte/Reservationen sind geklärt',
                          },
                          {
                            key: 'differentiationChecked',
                            label: '○ Basis, ● GA, ★ EA und Zeitbudget (45 Min.) passen für meine Klasse',
                          },
                        ] as const
                      ).map((item) => (
                        <label
                          key={item.key}
                          className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-ink transition hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          <input
                            type="checkbox"
                            checked={review.checklist[item.key]}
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
                        Was muss ich für diese Lektion noch organisieren / abklären?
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
                          Sobald alles sitzt, einfach abhaken und zur nächsten springen.
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={handleMarkReviewedAndAdvance}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 active:scale-95"
                      >
                        <Check className="h-4 w-4" />
                        Durchdacht & zur nächsten Lektion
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
