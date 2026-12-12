import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  CloudUpload,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Gamepad2,
  Laptop,
  Package,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Shuffle,
  Sparkles,
  Timer,
} from 'lucide-react';
import { STILLE_START_BANK, ZERO_PREP_GAMES } from '../../data/classroomBanks';
import { SUBJECT_LIST, SUBJECTS, SUBJECT_READINESS_PROMPTS } from '../../data/constants';
import type {
  CockpitState,
  FourTaktPlan,
  GuideFocusTarget,
  LessonSlot,
  LessonStatus,
  PendingCategory,
  SubjectId,
} from '../../types/cockpit';
import { formatSwissDate, formatSwissDateTime, getNextSchoolDay } from '../../utils/swissDate';
import { SubjectBadge } from '../common/SubjectBadge';

const PRESET_TIMERS = [
  { label: 'Takt 1: Stille-Start', seconds: 3 * 60 },
  { label: 'Takt 2: Ich-Wir-Du', seconds: 9 * 60 },
  { label: 'Takt 3: Selbstständig', seconds: 20 * 60 },
  { label: 'Takt 4: Blitz-Abschluss', seconds: 6 * 60 },
  { label: 'Lektion (45 Min.)', seconds: 45 * 60 },
];

export function LiveModeView({
  state,
  isSyncing,
  selectedLessonId: externalSelectedLessonId,
  focusTarget,
  onSelectLessonId,
  onSetLessonStatus,
  onUpdateLessonFeinplanung,
  onSyncLessonToDrive,
  onImportFromDriveDoc,
  onToggleLessonReviewed,
  onAddPendingTask,
  onShowToast,
}: {
  state: CockpitState;
  isSyncing: boolean;
  selectedLessonId: string | null;
  focusTarget: GuideFocusTarget | null;
  onSelectLessonId: (id: string) => void;
  onSetLessonStatus: (lessonId: string, status: LessonStatus) => void;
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
  onSyncLessonToDrive: (
    lessonId: string,
    options?: { createNewDocIfMissing?: boolean }
  ) => Promise<void>;
  onImportFromDriveDoc: (lessonId: string, docUrlOrId: string) => Promise<void>;
  onToggleLessonReviewed: (lessonId: string, reviewed: boolean) => void;
  onAddPendingTask: (task: {
    title: string;
    category: PendingCategory;
    dueDate: string;
    subject?: SubjectId;
    notes?: string;
  }) => void;
  onShowToast: (msg: string) => void;
}) {
  const nextDay = getNextSchoolDay(state.meta.activeDemoDate);
  const dayLessons = state.lessons
    .filter((l) => l.date === nextDay.date)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const fallbackLessonId = dayLessons[0]?.id || state.lessons[0]?.id || '';
  const activeLesson =
    state.lessons.find((l) => l.id === externalSelectedLessonId) ||
    state.lessons.find((l) => l.id === fallbackLessonId) ||
    state.lessons[0];

  // Live-Editor-Zustand für die aktive Feinplanung
  const [editMode, setEditMode] = useState(Boolean(focusTarget?.openEditor));
  const [draftTitle, setDraftTitle] = useState('');
  const [draftFourTakt, setDraftFourTakt] = useState<FourTaktPlan>({
    stilleStart: '',
    ichWirDu: '',
    selbststaendig: '',
    blitzAbschluss: '',
  });
  const [draftBasis, setDraftBasis] = useState('');
  const [draftGa, setDraftGa] = useState('');
  const [draftEa, setDraftEa] = useState('');
  const [draftMaterials, setDraftMaterials] = useState('');
  const [draftReservations, setDraftReservations] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [draftCarryOver, setDraftCarryOver] = useState('');
  const [draftFeinDetails, setDraftFeinDetails] = useState('');
  const [draftTeacherScript, setDraftTeacherScript] = useState('');
  const [draftHomework, setDraftHomework] = useState('');
  const [draftSubjectPrep, setDraftSubjectPrep] = useState('');
  const [draftDocId, setDraftDocId] = useState('');
  const [quickTodo, setQuickTodo] = useState('');

  // Stille-Start Bank
  const [ssFilter, setSsFilter] = useState<SubjectId | 'ALL'>(
    activeLesson?.subject || 'ALL'
  );
  const [ssIndex, setSsIndex] = useState(0);
  const [showSolution, setShowSolution] = useState(false);

  // Zero-Prep-Spiel
  const [onlyQuickGames, setOnlyQuickGames] = useState(false);
  const [gameIndex, setGameIndex] = useState(0);

  // Lektions-/Phasen-Countdown
  const [durationSec, setDurationSec] = useState(3 * 60);
  const [remainingSec, setRemainingSec] = useState(3 * 60);
  const [running, setRunning] = useState(false);
  const [activePhaseLabel, setActivePhaseLabel] = useState('Takt 1: Stille-Start');

  useEffect(() => {
    if (focusTarget?.type === 'lesson' && focusTarget.openEditor) {
      setEditMode(true);
    }
  }, [focusTarget]);

  useEffect(() => {
    if (!activeLesson) return;
    setDraftTitle(activeLesson.title);
    setDraftFourTakt({ ...activeLesson.fourTakt });
    setDraftBasis(activeLesson.basisTask);
    setDraftGa(activeLesson.gaTask);
    setDraftEa(activeLesson.eaTask);
    setDraftMaterials(activeLesson.materials.join('\n'));
    setDraftReservations(activeLesson.reservations.join('\n'));
    setDraftNotes(activeLesson.notes);
    setDraftCarryOver(activeLesson.carryOverNote || '');
    setDraftFeinDetails(activeLesson.feinplanungDetails || '');
    setDraftTeacherScript(activeLesson.teacherScript || '');
    setDraftHomework(activeLesson.homeworkAssignment || '');
    setDraftSubjectPrep(activeLesson.subjectPrepNote || '');
    setDraftDocId(
      activeLesson.feinplanungDocId ||
        activeLesson.links.find((l) => l.kind === 'feinplanung')?.driveFileId ||
        ''
    );
    setSsFilter(activeLesson.subject);
  }, [activeLesson?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onShowToast(`Timer beendet: ${activePhaseLabel}`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, activePhaseLabel, onShowToast]);

  const filteredStilleStarts = STILLE_START_BANK.filter(
    (s) => ssFilter === 'ALL' || s.subject === ssFilter
  );
  const currentStilleStart =
    filteredStilleStarts[ssIndex % filteredStilleStarts.length] ||
    STILLE_START_BANK[0];

  const filteredGames = ZERO_PREP_GAMES.filter(
    (g) => !onlyQuickGames || g.durationMin <= 5
  );
  const currentGame =
    filteredGames[gameIndex % filteredGames.length] || ZERO_PREP_GAMES[0];

  const pickRandomStilleStart = () => {
    const len = filteredStilleStarts.length;
    if (len <= 1) return;
    const next = (ssIndex + 1 + Math.floor(Math.random() * (len - 1))) % len;
    setSsIndex(next);
    setShowSolution(false);
  };

  const pickRandomGame = () => {
    const len = filteredGames.length;
    if (len <= 1) return;
    const next = (gameIndex + 1 + Math.floor(Math.random() * (len - 1))) % len;
    setGameIndex(next);
  };

  const selectPreset = (label: string, sec: number) => {
    setRunning(false);
    setActivePhaseLabel(label);
    setDurationSec(sec);
    setRemainingSec(sec);
  };

  const buildPatchFromDraft = () => ({
    title: draftTitle.trim() || activeLesson?.title || '',
    fourTakt: draftFourTakt,
    basisTask: draftBasis,
    gaTask: draftGa,
    eaTask: draftEa,
    materials: draftMaterials
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
    reservations: draftReservations
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
    notes: draftNotes,
    carryOverNote: draftCarryOver.trim() || undefined,
    feinplanungDetails: draftFeinDetails,
    teacherScript: draftTeacherScript.trim() || undefined,
    homeworkAssignment: draftHomework.trim() || undefined,
    subjectPrepNote: draftSubjectPrep.trim() || undefined,
    feinplanungDocId: draftDocId.trim() || undefined,
  });

  const handleSaveOnly = () => {
    if (!activeLesson) return;
    onUpdateLessonFeinplanung(activeLesson.id, buildPatchFromDraft());
    setEditMode(false);
  };

  const handleSaveAndSyncDrive = async (createNewDocIfMissing = false) => {
    if (!activeLesson) return;
    onUpdateLessonFeinplanung(activeLesson.id, buildPatchFromDraft());
    await onSyncLessonToDrive(activeLesson.id, { createNewDocIfMissing });
    setEditMode(false);
  };

  const handleAddQuickTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLesson || !quickTodo.trim()) return;
    onAddPendingTask({
      title: `${quickTodo.trim()} (${SUBJECTS[activeLesson.subject].shortName})`,
      category: 'material',
      dueDate: activeLesson.date,
      subject: activeLesson.subject,
      notes: `Aus Live-Modus «${activeLesson.title}»`,
    });
    setQuickTodo('');
    onShowToast('Live-Notiz als Pendenz gespeichert.');
  };

  const mm = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const ss = String(remainingSec % 60).padStart(2, '0');
  const timerPct = durationSec > 0 ? Math.round((remainingSec / durationSec) * 100) : 0;

  const sortedAllLessons = [...state.lessons].sort(
    (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-ink dark:text-white">
            «Live-Modus» fürs Klassenzimmer
          </h1>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Deine Lektions-Feinplanung direkt im Blick, live anpassbar, per 1-Klick in Google Drive gespeichert & mit Timer/Toolbox gekoppelt.
          </p>
        </div>

        {/* Lektions-Schnellwahl + 1-Klick Slides */}
        {activeLesson && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeLesson.id}
              onChange={(e) => {
                onSelectLessonId(e.target.value);
                setEditMode(false);
              }}
              aria-label="Aktive Lektion wählen"
              className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-ink dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {sortedAllLessons.map((l) => (
                <option key={l.id} value={l.id}>
                  KW {l.weekNumber} · {l.weekday} {formatSwissDate(l.date)} {l.startTime} · {SUBJECTS[l.subject].shortName}: {l.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                const slides = activeLesson.links.find((x) => x.kind === 'slides');
                if (slides && !slides.url.startsWith('#')) {
                  window.open(slides.url, '_blank', 'noopener,noreferrer');
                } else {
                  onShowToast(
                    `4-Takt-Slides für «${activeLesson.title}» bereit (im Live-Modus öffnet sich Google Slides).`
                  );
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              4-Takt-Slides
            </button>
          </div>
        )}
      </div>

      {/* Schnell-Pills für Lektionen des nächsten/aktuellen Schultags */}
      {dayLessons.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wide text-stone-500 dark:text-slate-400">
            {nextDay.weekday} ({formatSwissDate(nextDay.date)}):
          </span>
          {dayLessons.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => {
                onSelectLessonId(l.id);
                setEditMode(false);
              }}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                activeLesson?.id === l.id
                  ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {l.startTime} {SUBJECTS[l.subject].shortName}
              {l.halfClass !== 'ALL' ? ` (${l.halfClass === 'HK_A' ? 'HK A' : 'HK B'})` : ''}
            </button>
          ))}
        </div>
      )}

      {/* LIVE-FEINPLANUNG DER AKTIVEN LEKTION */}
      {activeLesson && (
        <section className="paper-card space-y-4 rounded-xl p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-3 dark:border-slate-800">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-stone-600 dark:text-slate-300">
                  <FileText className="h-3.5 w-3.5 text-amber-600" />
                  Live-Feinplanung · {activeLesson.weekday} {formatSwissDate(activeLesson.date)} ({activeLesson.startTime}–{activeLesson.endTime})
                </span>
                <SubjectBadge subject={activeLesson.subject} halfClass={activeLesson.halfClass} />
                {activeLesson.feinplanungDriveSyncedAt && (
                  <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    Drive-Sync: {formatSwissDateTime(activeLesson.feinplanungDriveSyncedAt)}
                  </span>
                )}
              </div>
              <h2 className="font-display text-lg font-bold text-ink dark:text-white">
                {activeLesson.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {/* Durchdacht-Toggle */}
              <button
                type="button"
                onClick={() =>
                  onToggleLessonReviewed(
                    activeLesson.id,
                    !activeLesson.review?.reviewed
                  )
                }
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  activeLesson.review?.reviewed
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {activeLesson.review?.reviewed ? 'Durchdacht ✅' : 'Noch prüfen'}
              </button>

              {/* Status-Toggles */}
              {(['done', 'partial', 'open'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onSetLessonStatus(activeLesson.id, st)}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                    activeLesson.status === st
                      ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                      : 'border-stone-200 bg-paper text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {st === 'done' ? '✅' : st === 'partial' ? '⏳' : '⭕'}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setEditMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  editMode
                    ? 'bg-stone-200 text-stone-900 dark:bg-slate-700 dark:text-white'
                    : 'bg-stone-900 text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950'
                }`}
              >
                <Edit3 className="h-3.5 w-3.5" />
                {editMode ? 'Ansicht' : 'Live bearbeiten'}
              </button>
            </div>
          </div>

          {!editMode ? (
            /* ANSICHT-MODUS: Direkt im Klassenzimmer ablesbar */
            <div className="space-y-4">
              {/* 4-Takt-Ablauf mit direktem Timer-Klick */}
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: '1. Stille-Start',
                    preset: PRESET_TIMERS[0],
                    text: activeLesson.fourTakt.stilleStart,
                  },
                  {
                    label: '2. Ich-Wir-Du',
                    preset: PRESET_TIMERS[1],
                    text: activeLesson.fourTakt.ichWirDu,
                  },
                  {
                    label: '3. Selbstständig',
                    preset: PRESET_TIMERS[2],
                    text: activeLesson.fourTakt.selbststaendig,
                  },
                  {
                    label: '4. Blitz-Abschluss',
                    preset: PRESET_TIMERS[3],
                    text: activeLesson.fourTakt.blitzAbschluss,
                  },
                ].map((phase) => (
                  <div
                    key={phase.label}
                    className="flex flex-col justify-between rounded-xl border border-stone-200 bg-paper p-3 text-xs dark:border-slate-700 dark:bg-slate-950"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-stone-500 dark:text-slate-400">
                          {phase.label}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            selectPreset(phase.preset.label, phase.preset.seconds)
                          }
                          title={`Timer auf ${phase.preset.seconds / 60} Min. laden`}
                          className="inline-flex items-center gap-0.5 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-stone-700 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Timer className="h-3 w-3" />
                          {phase.preset.seconds / 60}’
                        </button>
                      </div>
                      <p className="mt-1.5 font-medium leading-relaxed text-ink dark:text-slate-100">
                        {phase.text || '—'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Differenzierung ○ / ● / ★ */}
              <div className="grid gap-2.5 rounded-xl border border-stone-200 bg-white/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60 sm:grid-cols-3">
                <div>
                  <span className="font-bold text-stone-500 dark:text-slate-400">○ Basis: </span>
                  <span className="text-ink dark:text-slate-200">{activeLesson.basisTask}</span>
                </div>
                <div>
                  <span className="font-bold text-ink dark:text-white">● GA: </span>
                  <span className="font-medium text-ink dark:text-slate-100">{activeLesson.gaTask}</span>
                </div>
                <div>
                  <span className="font-bold text-stone-500 dark:text-slate-400">★ EA: </span>
                  <span className="text-ink dark:text-slate-200">{activeLesson.eaTask}</span>
                </div>
              </div>

              {/* Eigene Feinplanungs-Notizen & Material */}
              <div className="grid gap-3 lg:grid-cols-2">
                <div className="rounded-xl border border-stone-200 bg-paper p-3 text-xs dark:border-slate-700 dark:bg-slate-950">
                  <p className="font-bold text-stone-500 dark:text-slate-400">
                    Meine Feinplanung / Ablauf-Notizen
                  </p>
                  {activeLesson.feinplanungDetails?.trim() ? (
                    <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-ink dark:text-slate-200">
                      {activeLesson.feinplanungDetails}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-stone-500 dark:text-slate-400">
                      Noch keine zusätzlichen Detailnotizen eingetragen — klicke auf «Live bearbeiten», um eigene Ideen, Zeiten oder Drive-Inhalte hier einzutragen.
                    </p>
                  )}
                  {activeLesson.teacherScript && (
                    <p className="mt-2 border-t border-stone-200 pt-2 text-ink dark:border-slate-800 dark:text-slate-200">
                      <strong>Was sage ich den SuS?</strong> {activeLesson.teacherScript}
                    </p>
                  )}
                  {activeLesson.homeworkAssignment && (
                    <p className="mt-1 text-ink dark:text-slate-200">
                      <strong>HA / GA-Sicherung:</strong> {activeLesson.homeworkAssignment}
                    </p>
                  )}
                  {activeLesson.subjectPrepNote && (
                    <p className="mt-1 text-sky-900 dark:text-sky-300">
                      <strong>Fach-Hinweis:</strong> {activeLesson.subjectPrepNote}
                    </p>
                  )}
                  {activeLesson.notes && (
                    <p className="mt-2 border-t border-stone-200 pt-2 text-stone-700 dark:border-slate-800 dark:text-slate-300">
                      <strong>Unterrichts-Notiz:</strong> {activeLesson.notes}
                    </p>
                  )}
                  {activeLesson.carryOverNote && (
                    <p className="mt-1 font-medium text-amber-800 dark:text-amber-300">
                      <strong>Übertrag:</strong> {activeLesson.carryOverNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-col justify-between space-y-2.5 rounded-xl border border-stone-200 bg-paper p-3 text-xs dark:border-slate-700 dark:bg-slate-950">
                  <div className="space-y-2">
                    <div>
                      <p className="flex items-center gap-1.5 font-bold text-stone-500 dark:text-slate-400">
                        <Package className="h-3.5 w-3.5" />
                        Material & Kopien
                      </p>
                      <p className="mt-0.5 text-ink dark:text-slate-200">
                        {activeLesson.materials.length > 0
                          ? activeLesson.materials.join(' · ')
                          : 'Kein Material hinterlegt'}
                      </p>
                    </div>
                    {activeLesson.reservations.length > 0 && (
                      <div>
                        <p className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                          <Laptop className="h-3.5 w-3.5" />
                          Technik & Reservationen
                        </p>
                        <p className="mt-0.5 text-ink dark:text-slate-200">
                          {activeLesson.reservations.join(' · ')}
                        </p>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {activeLesson.links.map((lnk) =>
                        lnk.url.startsWith('#') ? (
                          <button
                            key={lnk.id}
                            type="button"
                            onClick={() =>
                              onShowToast(
                                `Demo-Link «${lnk.label}»: Im Live-Modus öffnet sich hier direkt deine Google-Drive-Datei.`
                              )
                            }
                            className="inline-flex items-center gap-1 rounded border border-stone-200 bg-white px-2 py-1 text-[11px] font-medium text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <ExternalLink className="h-3 w-3" />
                            {lnk.label}
                          </button>
                        ) : (
                          <a
                            key={lnk.id}
                            href={lnk.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-stone-200 bg-white px-2 py-1 text-[11px] font-medium text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <ExternalLink className="h-3 w-3" />
                            {lnk.label}
                          </a>
                        )
                      )}
                    </div>
                  </div>

                  {/* Live-Pendenz während der Stunde festhalten */}
                  <form onSubmit={handleAddQuickTodo} className="flex gap-1.5 border-t border-stone-200 pt-2 dark:border-slate-800">
                    <input
                      type="text"
                      value={quickTodo}
                      onChange={(e) => setQuickTodo(e.target.value)}
                      placeholder="+ Spontane Pendenz / Organisation merken..."
                      className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-ink dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={!quickTodo.trim()}
                      className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-40 dark:bg-amber-500 dark:text-stone-950"
                    >
                      <Plus className="h-3 w-3" />
                      Merken
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ) : (
            /* LIVE-BEARBEITUNGS-MODUS + GOOGLE DRIVE ÜBERNAHME */
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    Lektions-Titel
                  </label>
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-paper px-3 py-2 text-sm font-semibold text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    1. Stille-Start (3 Min.)
                  </label>
                  <textarea
                    rows={2}
                    value={draftFourTakt.stilleStart}
                    onChange={(e) =>
                      setDraftFourTakt({ ...draftFourTakt, stilleStart: e.target.value })
                    }
                    className="w-full rounded-lg border border-stone-200 bg-paper p-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    2. Ich-Wir-Du (8–10 Min.)
                  </label>
                  <textarea
                    rows={2}
                    value={draftFourTakt.ichWirDu}
                    onChange={(e) =>
                      setDraftFourTakt({ ...draftFourTakt, ichWirDu: e.target.value })
                    }
                    className="w-full rounded-lg border border-stone-200 bg-paper p-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    3. Selbstständiges Arbeiten
                  </label>
                  <textarea
                    rows={2}
                    value={draftFourTakt.selbststaendig}
                    onChange={(e) =>
                      setDraftFourTakt({ ...draftFourTakt, selbststaendig: e.target.value })
                    }
                    className="w-full rounded-lg border border-stone-200 bg-paper p-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    4. Blitz-Abschluss / Spiel
                  </label>
                  <textarea
                    rows={2}
                    value={draftFourTakt.blitzAbschluss}
                    onChange={(e) =>
                      setDraftFourTakt({ ...draftFourTakt, blitzAbschluss: e.target.value })
                    }
                    className="w-full rounded-lg border border-stone-200 bg-paper p-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    ○ Basis
                  </label>
                  <input
                    type="text"
                    value={draftBasis}
                    onChange={(e) => setDraftBasis(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    ● GA (Pflicht)
                  </label>
                  <input
                    type="text"
                    value={draftGa}
                    onChange={(e) => setDraftGa(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    ★ EA (Zusatz)
                  </label>
                  <input
                    type="text"
                    value={draftEa}
                    onChange={(e) => setDraftEa(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    Material (eine Angabe pro Zeile)
                  </label>
                  <textarea
                    rows={3}
                    value={draftMaterials}
                    onChange={(e) => setDraftMaterials(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-paper p-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    Reservationen / Technik (pro Zeile)
                  </label>
                  <textarea
                    rows={3}
                    value={draftReservations}
                    onChange={(e) => setDraftReservations(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-paper p-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    Was sage ich den Kindern? (Einstieg / Auftrag)
                  </label>
                  <input
                    type="text"
                    value={draftTeacherScript}
                    onChange={(e) => setDraftTeacherScript(e.target.value)}
                    placeholder="Kurze Ansage / Übergang..."
                    className="w-full rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    Hausaufgaben / GA-Nachhol-HA
                  </label>
                  <input
                    type="text"
                    value={draftHomework}
                    onChange={(e) => setDraftHomework(e.target.value)}
                    placeholder="z. B. ● GA fertig bis Mo..."
                    className="w-full rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    {SUBJECT_READINESS_PROMPTS[activeLesson.subject].noteLabel}
                  </label>
                  <input
                    type="text"
                    value={draftSubjectPrep}
                    onChange={(e) => setDraftSubjectPrep(e.target.value)}
                    placeholder={SUBJECT_READINESS_PROMPTS[activeLesson.subject].notePlaceholder}
                    className="w-full rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                  Ausführliche Feinplanung / eigene Regieanweisungen (wird mit Google Drive synchronisiert)
                </label>
                <textarea
                  rows={4}
                  value={draftFeinDetails}
                  onChange={(e) => setDraftFeinDetails(e.target.value)}
                  placeholder="Was genau sage ich, welche Übergänge brauche ich, worauf achte ich bei einzelnen Kindern?"
                  className="w-full rounded-lg border border-stone-200 bg-paper p-2.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    Unterrichtsnotizen / Rückblick
                  </label>
                  <input
                    type="text"
                    value={draftNotes}
                    onChange={(e) => setDraftNotes(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    Übertrag-Hinweis (optional)
                  </label>
                  <input
                    type="text"
                    value={draftCarryOver}
                    onChange={(e) => setDraftCarryOver(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {/* Google-Doc-Verknüpfung */}
              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs dark:border-sky-800/70 dark:bg-sky-950/30">
                <label className="mb-1 block font-bold text-sky-950 dark:text-sky-100">
                  Verknüpftes Google Doc für diese Feinplanung (URL oder Doc-ID, optional)
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={draftDocId}
                    onChange={(e) => setDraftDocId(e.target.value)}
                    placeholder="https://docs.google.com/document/d/... oder Dokument-ID"
                    className="min-w-[220px] flex-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 font-mono text-xs text-ink dark:border-sky-800 dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={isSyncing || !draftDocId.trim()}
                    onClick={() => onImportFromDriveDoc(activeLesson.id, draftDocId)}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-white px-2.5 py-1.5 font-semibold text-sky-900 hover:bg-sky-100 disabled:opacity-40 dark:border-sky-700 dark:bg-slate-900 dark:text-sky-200"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Text aus Drive-Doc holen
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-sky-900/80 dark:text-sky-200/80">
                  Beim Übernehmen wird nur der markierte Cockpit-Block in deinem Doc aktualisiert — deine bestehenden Inhalte bleiben vollständig erhalten.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditMode(false)}
                  className="rounded-lg border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:text-slate-300"
                >
                  Abbrechen
                </button>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleSaveOnly}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-900 bg-white px-3.5 py-2 text-xs font-semibold text-stone-900 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Lokal speichern
                  </button>
                  {!draftDocId.trim() && (
                    <button
                      type="button"
                      disabled={isSyncing}
                      onClick={() => handleSaveAndSyncDrive(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sky-700 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-900 hover:bg-sky-100 disabled:opacity-50 dark:border-sky-700 dark:bg-sky-950/60 dark:text-sky-200"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Neues Drive-Doc anlegen & syncen
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={() => handleSaveAndSyncDrive(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50 dark:bg-amber-500 dark:text-stone-950"
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    {isSyncing ? 'Speichere in Drive...' : 'Speichern & in Google Drive übernehmen'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Phasen-Countdown */}
      <section className="paper-card rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-slate-400">
              <Timer className="h-3.5 w-3.5" />
              Lektions- & Phasen-Countdown
            </p>
            <p className="font-display text-sm font-bold text-ink dark:text-white">
              {activePhaseLabel}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {PRESET_TIMERS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => selectPreset(p.label, p.seconds)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    activePhaseLabel === p.label
                      ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                      : 'border-stone-200 bg-paper text-stone-700 hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {p.label} ({p.seconds / 60}’)
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div
                className={`font-mono text-3xl font-bold tabular-nums ${
                  remainingSec <= 30 && running
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-ink dark:text-white'
                }`}
              >
                {mm}:{ss}
              </div>
              <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                  style={{ width: `${timerPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? 'Pause' : 'Start'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDurationSec((d) => d + 60);
                  setRemainingSec((r) => r + 60);
                }}
                className="rounded-lg border border-stone-200 bg-paper px-2.5 py-2 font-mono text-xs font-semibold text-ink hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                +1’
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setRemainingSec(durationSec);
                }}
                aria-label="Timer zurücksetzen"
                className="rounded-lg border border-stone-200 bg-paper p-2 text-stone-600 hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Zwei Klassenzimmer-Werkzeuge: Stille-Start & Zero-Prep-Spiel */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* 1. Stille-Start-Bank */}
        <section className="paper-card flex flex-col justify-between space-y-4 rounded-xl p-4 sm:p-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-base font-bold text-ink dark:text-white">
                <Sparkles className="h-4 w-4 text-amber-600" />
                Stille-Start-Bank (3 Min.)
              </h2>
              <button
                type="button"
                onClick={pickRandomStilleStart}
                className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-stone-800 active:scale-95 dark:bg-amber-500 dark:text-stone-950"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Zufälliger Stille-Start
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSsFilter('ALL');
                  setSsIndex(0);
                  setShowSolution(false);
                }}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                  ssFilter === 'ALL'
                    ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                    : 'border-stone-200 bg-paper text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Alle Fächer
              </button>
              {SUBJECT_LIST.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSsFilter(s.id);
                    setSsIndex(0);
                    setShowSolution(false);
                  }}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                    ssFilter === s.id
                      ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                      : 'border-stone-200 bg-paper text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {s.shortName}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-stone-200 bg-paper p-4 dark:border-slate-700 dark:bg-slate-950">
              <div className="mb-2 flex items-center justify-between gap-2">
                <SubjectBadge subject={currentStilleStart.subject} />
                <span className="font-mono text-xs text-stone-500">
                  {currentStilleStart.title}
                </span>
              </div>
              <p className="text-sm font-semibold leading-relaxed text-ink dark:text-white">
                {currentStilleStart.prompt}
              </p>
              {showSolution && (
                <div className="mt-3 border-t border-stone-200 pt-2.5 text-xs font-medium text-emerald-800 dark:border-slate-800 dark:text-emerald-300">
                  Lösung / Check: {currentStilleStart.solution}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowSolution((s) => !s)}
              className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {showSolution ? 'Lösung ausblenden' : 'Kurzlösung zeigen'}
            </button>
            <button
              type="button"
              onClick={() => selectPreset('Takt 1: Stille-Start', 3 * 60)}
              className="text-xs font-semibold text-stone-600 hover:underline dark:text-slate-400"
            >
              3-Min.-Timer laden
            </button>
          </div>
        </section>

        {/* 2. Zero-Prep-Spiel-Toolbox */}
        <section className="paper-card flex flex-col justify-between space-y-4 rounded-xl p-4 sm:p-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-base font-bold text-ink dark:text-white">
                <Gamepad2 className="h-4 w-4 text-teal-600" />
                Zero-Prep-Spiel-Toolbox
              </h2>
              <button
                type="button"
                onClick={pickRandomGame}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800 active:scale-95"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Zufälliges Spiel
              </button>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={onlyQuickGames}
                onChange={(e) => {
                  setOnlyQuickGames(e.target.checked);
                  setGameIndex(0);
                }}
                className="h-4 w-4 accent-teal-700"
              />
              Nur 5-Minuten-Blitzspiele (Restzeit am Lektionsende)
            </label>

            <div className="rounded-xl border border-stone-200 bg-paper p-4 dark:border-slate-700 dark:bg-slate-950">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded bg-stone-900 px-2 py-0.5 font-mono text-xs font-semibold text-white dark:bg-slate-700">
                  {currentGame.durationMin} Min.
                </span>
                <span className="rounded border border-stone-200 bg-white px-2 py-0.5 text-xs font-medium text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  Energie: {currentGame.energy}
                </span>
                <span className="text-xs text-stone-500 dark:text-slate-400">
                  {currentGame.setting}
                </span>
              </div>
              <h3 className="font-display text-sm font-bold text-ink dark:text-white">
                {currentGame.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                {currentGame.rules}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex flex-wrap gap-1">
              {currentGame.subjects.map((s) => (
                <span
                  key={s}
                  className="rounded bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {SUBJECTS[s].shortName}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                selectPreset(
                  `Spiel: ${currentGame.title}`,
                  currentGame.durationMin * 60
                )
              }
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              {currentGame.durationMin}-Min.-Timer laden
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
