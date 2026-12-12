import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  ListChecks,
  PlayCircle,
  Printer,
  Sparkles,
  Sprout,
  Target,
  X,
} from 'lucide-react';
import {
  getDailyFaithImpulse,
  computeWorldBonuses,
} from '../../services/gamification/gamificationEngine';
import { AvatarRenderer } from '../gamification/AvatarRenderer';
import type {
  CockpitState,
  ExternalDriveUpdate,
  LessonSlot,
  LessonStatus,
  NavTabId,
  SchoolWeek,
} from '../../types/cockpit';
import { TIMETABLE_TEMPLATE } from '../../data/constants';
import {
  createSchoolWeekForDate,
  diffDays,
  formatSwissDate,
  formatSwissDateShort,
  formatSwissDateTime,
  getNextSchoolDay,
  getTodayIsoDate,
  isTaskOverdue,
} from '../../utils/swissDate';
import { getGeminiDebriefUrl } from '../../services/debrief/geminiBridge';
import { evaluateExamStoffGarantie } from '../../services/automations/automationEngine';
import { auditGrobplanung } from '../../services/planning/planningAudit';
import { evaluateTeachingReadiness } from '../../services/planning/readinessEngine';
import {
  classifyPrintJobSchedule,
  getNextPrintMondayWindow,
} from '../../services/print/printSync';
import { SubjectBadge } from '../common/SubjectBadge';
import { LessonCard } from './LessonCard';
import { ProgressWidget } from './ProgressWidget';

export function CockpitView({
  state,
  driveExternalUpdates,
  onNavigate,
  onSetLessonStatus,
  onOpenInLiveMode,
  onOpenPlanningCheck,
  onOpenLessonInPlanningCheck,
  onEnsureWeekAndGenerateLessons,
  onApproveProposal,
  onDismissProposal,
  onTriggerWeekClose,
  onTogglePendingStatus,
  onTogglePrintJob,
  onUseTodayDate,
  onDismissDriveUpdates,
  onShowToast,
  onOpenWelt,
  onClaimDailyBlessing,
  onClaimQuest,
}: {
  state: CockpitState;
  driveExternalUpdates: ExternalDriveUpdate[];
  onNavigate: (tab: NavTabId) => void;
  onSetLessonStatus: (lessonId: string, status: LessonStatus) => void;
  onOpenInLiveMode: (lessonId: string) => void;
  onOpenPlanningCheck: (subTab: 'feinplanung' | 'grobplanung') => void;
  onOpenLessonInPlanningCheck?: (lessonId?: string) => void;
  onEnsureWeekAndGenerateLessons?: (week: SchoolWeek) => void;
  onApproveProposal: (proposalId: string) => void;
  onDismissProposal: (proposalId: string) => void;
  onTriggerWeekClose: () => void;
  onTogglePendingStatus: (taskId: string) => void;
  onTogglePrintJob: (jobId: string) => void;
  onUseTodayDate: () => void;
  onDismissDriveUpdates: () => void;
  onShowToast: (msg: string) => void;
  onOpenWelt: (subTab?: 'world' | 'shop' | 'quests' | 'avatar' | 'faith') => void;
  onClaimDailyBlessing: () => void;
  onClaimQuest: (questId: string) => void;
}) {
  const [showAllWeekLessons, setShowAllWeekLessons] = useState(false);
  const [expandedLessonIds, setExpandedLessonIds] = useState<Record<string, boolean>>({});
  const [showProgress, setShowProgress] = useState(false);

  const activeDate = state.meta.activeDemoDate;
  const todayIso = getTodayIsoDate();
  const isTodayActive = activeDate === todayIso;
  const geminiUrl = getGeminiDebriefUrl(state);
  const nextDay = getNextSchoolDay(activeDate);

  const currentWeek = state.weeks.find(
    (w) => w.weekNumber === state.meta.currentWeekNumber
  );

  const nextDayLessons = useMemo(
    () =>
      state.lessons
        .filter((l) => l.date === nextDay.date && !l.isCancelled)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [state.lessons, nextDay.date]
  );

  const currentWeekLessons = useMemo(
    () =>
      state.lessons
        .filter(
          (l) =>
            l.weekNumber === state.meta.currentWeekNumber &&
            l.date !== nextDay.date &&
            !l.isCancelled
        )
        .sort(
          (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
        ),
    [state.lessons, state.meta.currentWeekNumber, nextDay.date]
  );

  const displayedLessons = showAllWeekLessons
    ? [...nextDayLessons, ...currentWeekLessons]
    : nextDayLessons;

  const doneNextDay = nextDayLessons.filter((l) => l.status === 'done').length;
  const firstOpenNextLesson =
    nextDayLessons.find((l) => l.status !== 'done') || nextDayLessons[0];

  const overdueTasks = useMemo(
    () =>
      state.pendingTasks
        .filter((t) => isTaskOverdue(t.dueDate, activeDate, t.status))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [state.pendingTasks, activeDate]
  );

  const dueSoonTasks = useMemo(
    () =>
      state.pendingTasks
        .filter(
          (t) =>
            t.status !== 'done' &&
            !isTaskOverdue(t.dueDate, activeDate, t.status) &&
            diffDays(activeDate, t.dueDate) <= 1
        )
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [state.pendingTasks, activeDate]
  );

  const urgentTasks = [...overdueTasks, ...dueSoonTasks].slice(0, 4);

  const openMakeups = useMemo(
    () =>
      state.exams
        .flatMap((ex) =>
          ex.absences
            .filter((a) => a.status !== 'completed')
            .map((a) => {
              const student = state.students.find((s) => s.id === a.studentId);
              return {
                examId: ex.id,
                examTitle: ex.title,
                studentInitials: student?.initials || a.studentId,
              };
            })
        )
        .slice(0, 2),
    [state.exams, state.students]
  );

  const stoffWarnings = useMemo(
    () =>
      state.exams
        .filter((ex) => {
          const d = diffDays(activeDate, ex.date);
          return d >= 0 && d <= 14;
        })
        .map((ex) => ({
          exam: ex,
          daysLeft: diffDays(activeDate, ex.date),
          guarantee: evaluateExamStoffGarantie(ex, state.lessons),
        }))
        .filter((item) => !item.guarantee.ok)
        .slice(0, 2),
    [state.exams, state.lessons, activeDate]
  );

  const printWindow = useMemo(
    () => getNextPrintMondayWindow(activeDate),
    [activeDate]
  );

  const focusPrintJobs = useMemo(() => {
    return state.printJobs
      .filter((j) => !j.done)
      .map((job) => ({
        job,
        schedule: classifyPrintJobSchedule(job, activeDate, state.weeks),
      }))
      .filter((item) => item.schedule.bucket !== 'later')
      .sort((a, b) => {
        if (a.schedule.bucket !== b.schedule.bucket) {
          return a.schedule.bucket === 'urgent' ? -1 : 1;
        }
        return (a.schedule.targetDate || '9999-12-31').localeCompare(
          b.schedule.targetDate || '9999-12-31'
        );
      });
  }, [state.printJobs, state.weeks, activeDate]);

  const urgentPrintCount = focusPrintJobs.filter(
    (p) => p.schedule.bucket === 'urgent'
  ).length;

  const planAudit = useMemo(() => auditGrobplanung(state), [state]);
  const readiness = useMemo(() => evaluateTeachingReadiness(state), [state]);
  const grobWarnCount = planAudit.issues.filter(
    (i) => i.severity === 'error' || i.severity === 'warning'
  ).length;

  const linkedPlanningDocs = [
    state.sync.fileRegistry.planungsstand,
    state.sync.fileRegistry.grobplanung,
    state.sync.fileRegistry.wochenblatt,
  ].filter((d): d is NonNullable<typeof d> => Boolean(d?.webViewLink));

  const completedQuests = state.gamification.quests.filter((q) => q.completed).length;
  const claimableQuests = state.gamification.quests.filter((q) => q.completed && !q.claimed).length;
  const readyHarvests = state.gamification.buildings.filter((b) => b.readyToHarvest).length;
  const dailyImpulse = getDailyFaithImpulse(state, activeDate);
  const blessingClaimed = state.gamification.lastDailyBlessingDate === activeDate;
  const worldBonuses = useMemo(
    () => computeWorldBonuses(state.gamification.buildings),
    [state.gamification.buildings]
  );
  const printBounty = Math.round(25 * (1 + worldBonuses.printBonusPct / 100));
  const pendenzBounty = Math.round(20 * (1 + worldBonuses.pendenzBonusPct / 100));
  const pinnedReward = state.gamification.realLifeRewards.find(
    (r) => r.id === state.gamification.pinnedRewardId
  );
  const pinnedPct = pinnedReward
    ? Math.min(100, Math.round((state.gamification.coins / Math.max(1, pinnedReward.coinCost)) * 100))
    : 0;

  const toggleLessonExpanded = (id: string) => {
    setExpandedLessonIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const statusButtons: Array<{
    value: LessonStatus;
    icon: string;
    label: string;
    activeCls: string;
  }> = [
    {
      value: 'done',
      icon: '✅',
      label: 'Erledigt',
      activeCls:
        'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    },
    {
      value: 'partial',
      icon: '⏳',
      label: 'Teilweise',
      activeCls:
        'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    },
    {
      value: 'open',
      icon: '⭕',
      label: 'Offen',
      activeCls:
        'border-stone-300 bg-stone-100 text-stone-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200',
    },
  ];

  const renderCompactLesson = (lesson: LessonSlot) => {
    if (expandedLessonIds[lesson.id]) {
      return (
        <div key={lesson.id} className="space-y-1.5">
          <LessonCard
            lesson={lesson}
            onSetStatus={onSetLessonStatus}
            onOpenInLiveMode={onOpenInLiveMode}
            onOpenResourceHint={(label) =>
              onShowToast(
                state.meta.mode === 'demo'
                  ? `Demo-Link «${label}»: Im Google-Drive-Live-Modus öffnet sich hier direkt deine Datei.`
                  : `Link «${label}» geöffnet.`
              )
            }
          />
          <button
            type="button"
            onClick={() => toggleLessonExpanded(lesson.id)}
            className="inline-flex items-center gap-1 px-1 text-xs font-medium text-stone-500 hover:text-ink dark:text-slate-400 dark:hover:text-white"
          >
            <ChevronUp className="h-3.5 w-3.5" />
            <span>Kompaktansicht</span>
          </button>
        </div>
      );
    }

    return (
      <article
        key={lesson.id}
        className={`paper-card rounded-xl p-3.5 transition ${
          lesson.status === 'done' ? 'opacity-80' : ''
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-stone-600 dark:text-slate-300">
                <Clock className="h-3.5 w-3.5 text-stone-400" />
                {lesson.startTime}–{lesson.endTime}
              </span>
              <SubjectBadge subject={lesson.subject} halfClass={lesson.halfClass} />
              {lesson.review?.reviewed ? (
                <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Durchdacht
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onOpenLessonInPlanningCheck
                      ? onOpenLessonInPlanningCheck(lesson.id)
                      : onOpenPlanningCheck('feinplanung')
                  }
                  className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 transition hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300"
                >
                  Durchspielen →
                </button>
              )}
              {lesson.reservations[0] && (
                <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-slate-800 dark:text-slate-300">
                  {lesson.reservations[0]}
                </span>
              )}
              {lesson.carryOverNote && (
                <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-800 dark:bg-sky-950/50 dark:text-sky-300">
                  Übertrag
                </span>
              )}
            </div>

            <h3 className="font-display text-sm font-bold text-ink sm:text-base dark:text-white">
              {lesson.title}
            </h3>

            <p className="line-clamp-2 text-xs text-stone-600 dark:text-slate-300">
              <span className="font-semibold text-ink dark:text-slate-100">● GA:</span>{' '}
              {lesson.gaTask}
            </p>
          </div>

          {/* Kompakte Status-Buttons */}
          <div className="flex shrink-0 items-center gap-1" role="group" aria-label="Lektions-Status">
            {statusButtons.map((btn) => {
              const active = lesson.status === btn.value;
              return (
                <button
                  key={btn.value}
                  type="button"
                  title={btn.label}
                  aria-label={`${lesson.title}: ${btn.label}`}
                  onClick={() => onSetLessonStatus(lesson.id, btn.value)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition active:scale-95 ${
                    active
                      ? btn.activeCls
                      : 'border-stone-200 bg-white text-stone-500 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{btn.icon}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onOpenInLiveMode(lesson.id)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
          >
            <PlayCircle className="h-3.5 w-3.5" />
            <span>Live-Modus</span>
          </button>

          <button
            type="button"
            onClick={() => toggleLessonExpanded(lesson.id)}
            className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-ink dark:text-slate-400 dark:hover:text-white"
          >
            <span>Details &amp; 4-Takt</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      {/* Luftiger, ruhiger Kopf */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-xl font-bold text-ink dark:text-white">
              Start-Cockpit · {nextDay.label}
            </h1>
            <span className="rounded bg-stone-200 px-2 py-0.5 font-mono text-xs font-semibold text-stone-800 dark:bg-slate-800 dark:text-slate-200">
              KW {nextDay.weekNumber}
            </span>
            {!isTodayActive && (
              <button
                type="button"
                onClick={onUseTodayDate}
                className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
              >
                Demo-Datum · Auf Heute wechseln
              </button>
            )}
          </div>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            {nextDay.weekday === 'Fr'
              ? TIMETABLE_TEMPLATE.fridayRitual
              : currentWeek?.weekGoal || 'Überblick über deinen nächsten Schultag & anstehende Punkte.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              firstOpenNextLesson
                ? onOpenInLiveMode(firstOpenNextLesson.id)
                : onNavigate('live')
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-stone-800 active:scale-95 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
          >
            <PlayCircle className="h-3.5 w-3.5" />
            <span>Live-Modus</span>
          </button>
          <a
            href={geminiUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900 transition hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Gemini Debrief</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <button
            type="button"
            onClick={onTriggerWeekClose}
            className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            KW {state.meta.currentWeekNumber} abschliessen
          </button>
        </div>
      </header>

      {/* Kompakte Abenteuer- & Segens-Leiste (hält den Unterrichts-Überblick frei) */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/90 via-white to-sky-50/80 px-4 py-3 shadow-xs dark:border-slate-700/80 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/40">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenWelt('avatar')}
            className="shrink-0 transition hover:scale-105"
            title="Avatar & Welt öffnen"
          >
            <AvatarRenderer avatar={state.gamification.avatar} size="sm" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-ink dark:text-white">
              <span>Lv. {state.gamification.level}</span>
              <span className="font-mono text-amber-700 dark:text-amber-300">
                🪙 {state.gamification.coins}
              </span>
              <span className="font-mono text-sky-700 dark:text-sky-300">
                ✨ {state.gamification.stars}
              </span>
              {pinnedReward && (
                <button
                  type="button"
                  onClick={() => onOpenWelt('shop')}
                  className="hidden items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-stone-700 hover:bg-white sm:inline-flex dark:bg-slate-800 dark:text-slate-200"
                >
                  <span>{pinnedReward.emoji}</span>
                  <span className="max-w-[140px] truncate">{pinnedReward.title}</span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-300">
                    ({pinnedPct}%)
                  </span>
                </button>
              )}
            </div>
            <p className="mt-0.5 truncate text-[11px] text-stone-600 dark:text-slate-300">
              🕊️ <strong>{dailyImpulse.reference}:</strong> «{dailyImpulse.text}»
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!blessingClaimed && (
            <button
              type="button"
              onClick={onClaimDailyBlessing}
              className="inline-flex items-center gap-1 rounded-xl bg-sky-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-sky-800 active:scale-95"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Morgen-Segen (+20 🪙 · +1 ✨)
            </button>
          )}
          {readyHarvests > 0 && (
            <button
              type="button"
              onClick={() => onOpenWelt('world')}
              className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-stone-950 transition hover:bg-amber-400"
            >
              <Sprout className="h-3.5 w-3.5" />
              {readyHarvests}× Ernte bereit!
            </button>
          )}
          {claimableQuests > 0 && (
            <button
              type="button"
              onClick={() => onOpenWelt('quests')}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              {claimableQuests} Quest-Loot!
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenWelt('world')}
            className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <span>Welt &amp; Shop</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* Hinweis auf externe Änderungen in Google Drive */}
      {driveExternalUpdates.length > 0 && (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/35 dark:text-emerald-100">
          <div className="space-y-1">
            <p className="font-bold">
              Änderungen in Google Drive erkannt (z. B. durch Gemini Tasks):
            </p>
            <ul className="space-y-1">
              {driveExternalUpdates.map((u) => (
                <li key={u.key} className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold">{u.name}</span>
                  <span className="opacity-75">
                    ({formatSwissDateTime(u.modifiedTime)})
                  </span>
                  {u.webViewLink && (
                    <a
                      href={u.webViewLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold underline"
                    >
                      Öffnen <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            onClick={onDismissDriveUpdates}
            aria-label="Drive-Hinweis ausblenden"
            className="rounded-lg p-1 text-emerald-800 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Haupt-Raster: Links Unterricht, Rechts Konkrete Fokus-Liste */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Linke Spalte: Nächster Schultag */}
        <section
          aria-label="Unterricht Nächster Schultag"
          className="space-y-3 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display flex items-center gap-2 text-sm font-bold text-ink dark:text-white">
              <Calendar className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>
                {nextDay.weekday === 'Mo' ? 'Montags-Lektionen' : 'Freitags-Lektionen'} (
                {doneNextDay}/{nextDayLessons.length} erledigt)
              </span>
            </h2>

            {currentWeekLessons.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAllWeekLessons((v) => !v)}
                className="text-xs font-semibold text-stone-600 underline-offset-4 hover:underline dark:text-slate-400"
              >
                {showAllWeekLessons
                  ? 'Nur nächster Schultag'
                  : `+ Übrige KW ${state.meta.currentWeekNumber} (${currentWeekLessons.length})`}
              </button>
            )}
          </div>

          {/* Unterrichts-Ready-Banner für den nächsten Schultag */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
              readiness.nextDayStatus === 'ready'
                ? 'border-emerald-200 bg-emerald-50/75 text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/25 dark:text-emerald-200'
                : readiness.nextDayStatus === 'missing_lessons'
                  ? 'border-red-300 bg-red-50/85 text-red-950 dark:border-red-800/70 dark:bg-red-950/30 dark:text-red-200'
                  : 'border-amber-300 bg-amber-50/85 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200'
            }`}
          >
            <div className="min-w-0 flex-1">
              {readiness.nextDayStatus === 'ready' ? (
                <p className="font-semibold">
                  ✅ {readiness.weekdayFull} ({formatSwissDateShort(nextDay.date)}): Alle Feinplanungen durchgespielt &amp; ready!
                </p>
              ) : readiness.nextDayStatus === 'missing_lessons' ? (
                <p className="font-semibold">
                  🔴 {readiness.weekdayFull} ({formatSwissDateShort(nextDay.date)}, KW {nextDay.weekNumber}): Noch keine Lektionen/Feinplanungen erfasst!
                </p>
              ) : (
                <p className="font-semibold">
                  🟠 {readiness.weekdayFull} ({formatSwissDateShort(nextDay.date)}): {readiness.nextDayUnreviewed.length}/{readiness.nextDayLessons.length} Feinplanungen noch nicht durchgespielt
                </p>
              )}
            </div>
            {readiness.nextDayStatus === 'missing_lessons' ? (
              <button
                type="button"
                onClick={() => {
                  const weekObj =
                    state.weeks.find((w) => w.weekNumber === nextDay.weekNumber) ||
                    createSchoolWeekForDate(nextDay.date);
                  onEnsureWeekAndGenerateLessons?.(weekObj);
                  onOpenLessonInPlanningCheck?.();
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-red-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-800"
              >
                KW {nextDay.weekNumber} anlegen &amp; prüfen →
              </button>
            ) : readiness.nextDayStatus === 'unreviewed' ? (
              <button
                type="button"
                onClick={() =>
                  onOpenLessonInPlanningCheck
                    ? onOpenLessonInPlanningCheck(readiness.nextDayUnreviewed[0]?.id)
                    : onOpenPlanningCheck('feinplanung')
                }
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-stone-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
              >
                Jetzt durchspielen →
              </button>
            ) : null}
          </div>

          {displayedLessons.length === 0 ? (
            <div className="paper-card space-y-3 rounded-xl p-6 text-center text-sm text-stone-500 dark:text-slate-400">
              <p>
                Für {formatSwissDate(nextDay.date)} (KW {nextDay.weekNumber}) sind im Cockpit noch keine Lektionen erfasst.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {onEnsureWeekAndGenerateLessons && (
                  <button
                    type="button"
                    onClick={() => {
                      const weekObj =
                        state.weeks.find((w) => w.weekNumber === nextDay.weekNumber) ||
                        createSchoolWeekForDate(nextDay.date);
                      onEnsureWeekAndGenerateLessons(weekObj);
                      onOpenLessonInPlanningCheck?.();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
                  >
                    Standard-Lektionen für KW {nextDay.weekNumber} anlegen &amp; prüfen
                  </button>
                )}
                {linkedPlanningDocs.map((doc) => (
                  <a
                    key={doc.key}
                    href={doc.webViewLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs font-semibold text-ink hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <span>{doc.name}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {displayedLessons.map((lesson) => renderCompactLesson(lesson))}
            </div>
          )}
        </section>

        {/* Rechte Spalte: Konkrete Fokus-Liste */}
        <aside
          aria-label="Jetzt anstehend"
          className="space-y-4 lg:col-span-5"
        >
          {/* Block A: 1-Klick-Freigaben (nur falls vorhanden) */}
          {state.proposals.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-display flex items-center gap-1.5 text-sm font-bold text-sky-900 dark:text-sky-200">
                <Sparkles className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                <span>1-Klick-Freigaben ({state.proposals.length})</span>
              </h2>
              <div className="space-y-2">
                {state.proposals.map((prop) => (
                  <div
                    key={prop.id}
                    className="rounded-xl border border-sky-200 bg-sky-50/80 p-3 dark:border-sky-800/70 dark:bg-sky-950/35"
                  >
                    <p className="text-xs font-bold text-sky-950 dark:text-sky-100">
                      {prop.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-sky-900/80 dark:text-sky-200/80">
                      {prop.description}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onApproveProposal(prop.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-700 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-sky-800"
                      >
                        <Check className="h-3 w-3" />
                        Freigeben
                      </button>
                      <button
                        type="button"
                        onClick={() => onDismissProposal(prop.id)}
                        className="rounded-lg border border-sky-200 bg-white px-2 py-1 text-[11px] font-medium text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-200"
                      >
                        Verwerfen
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Block B: Dringend & Fällig (Konkret & direkt abhakbar) */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display flex items-center gap-1.5 text-sm font-bold text-ink dark:text-white">
                <AlertCircle
                  className={`h-4 w-4 ${
                    overdueTasks.length > 0 || openMakeups.length > 0 || stoffWarnings.length > 0
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-emerald-600'
                  }`}
                />
                <span>Dringend &amp; Fällig</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('pendenzen')}
                className="text-xs font-semibold text-stone-500 hover:text-ink dark:text-slate-400 dark:hover:text-white"
              >
                Pendenzen →
              </button>
            </div>

            {urgentTasks.length === 0 &&
            openMakeups.length === 0 &&
            stoffWarnings.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                Keine überfälligen Pendenzen oder Prüfungs-Warnungen.
              </div>
            ) : (
              <div className="paper-card divide-y divide-stone-100 overflow-hidden rounded-xl dark:divide-slate-800">
                {urgentTasks.map((task) => {
                  const overdue = isTaskOverdue(task.dueDate, activeDate, task.status);
                  return (
                    <div key={task.id} className="flex items-start gap-2.5 p-3">
                      <button
                        type="button"
                        onClick={() => onTogglePendingStatus(task.id)}
                        aria-label={`Pendenz «${task.title}» abhaken`}
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-stone-300 bg-white text-transparent transition hover:border-emerald-600 hover:text-emerald-600 dark:border-slate-600 dark:bg-slate-800"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                              overdue
                                ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {overdue ? 'Überfällig' : 'Fällig'} ·{' '}
                            {formatSwissDateShort(task.dueDate)}
                          </span>
                          {task.subject && <SubjectBadge subject={task.subject} />}
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                            +{pendenzBounty} 🪙
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-ink dark:text-slate-100">
                          {task.title}
                        </p>
                      </div>
                    </div>
                  );
                })}

                {openMakeups.map((mk) => (
                  <button
                    key={`${mk.examId}-${mk.studentInitials}`}
                    type="button"
                    onClick={() => onNavigate('pruefungen')}
                    className="flex w-full items-center justify-between gap-2 p-3 text-left transition hover:bg-stone-50 dark:hover:bg-slate-800/60"
                  >
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-semibold text-orange-900 dark:bg-orange-950/60 dark:text-orange-300">
                        <AlertTriangle className="h-3 w-3" />
                        Nachhol-Prüfung
                      </span>
                      <p className="mt-1 truncate text-xs font-semibold text-ink dark:text-slate-100">
                        {mk.studentInitials} · {mk.examTitle}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                  </button>
                ))}

                {stoffWarnings.map((sw) => (
                  <button
                    key={sw.exam.id}
                    type="button"
                    onClick={() => onNavigate('pruefungen')}
                    className="flex w-full items-center justify-between gap-2 p-3 text-left transition hover:bg-stone-50 dark:hover:bg-slate-800/60"
                  >
                    <div className="min-w-0">
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                        Stoff-Garantie · in {sw.daysLeft} T.
                      </span>
                      <p className="mt-1 truncate text-xs font-semibold text-ink dark:text-slate-100">
                        {sw.exam.title}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Block C: Nächstes Druckfenster (Montags-Rhythmus) */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display flex items-center gap-1.5 text-sm font-bold text-ink dark:text-white">
                  <Printer className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <span>Druck-Batch · {printWindow.label}</span>
                  {urgentPrintCount > 0 && (
                    <span className="rounded-full bg-red-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {urgentPrintCount} dringend
                    </span>
                  )}
                </h2>
                <p className="text-[11px] text-stone-500 dark:text-slate-400">
                  {printWindow.coversLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('druckbatch')}
                className="text-xs font-semibold text-stone-500 hover:text-ink dark:text-slate-400 dark:hover:text-white"
              >
                Alle →
              </button>
            </div>

            {focusPrintJobs.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                Alles für {printWindow.label} gedruckt ✅
              </div>
            ) : (
              <div className="paper-card divide-y divide-stone-100 overflow-hidden rounded-xl dark:divide-slate-800">
                {focusPrintJobs.slice(0, 3).map(({ job, schedule }) => (
                  <div key={job.id} className="flex items-start gap-2.5 p-3">
                    <button
                      type="button"
                      onClick={() => onTogglePrintJob(job.id)}
                      aria-label={`Druckauftrag «${job.title}» abhaken`}
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-stone-300 bg-white text-transparent transition hover:border-emerald-600 hover:text-emerald-600 dark:border-slate-600 dark:bg-slate-800"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-stone-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white dark:bg-slate-700">
                          {job.copies}×
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            schedule.bucket === 'urgent'
                              ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                              : 'bg-stone-100 text-stone-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {schedule.urgencyNote}
                        </span>
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                          +{printBounty} 🪙
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs font-semibold text-ink dark:text-slate-100">
                        {job.title}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Block D: Planungs-Status (Kompakt) */}
          <section className="paper-card divide-y divide-stone-100 overflow-hidden rounded-xl dark:divide-slate-800">
            <button
              type="button"
              onClick={() => onOpenPlanningCheck('feinplanung')}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition hover:bg-stone-50 dark:hover:bg-slate-800/60"
            >
              <span className="flex items-center gap-2 font-semibold text-ink dark:text-slate-100">
                <ListChecks className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                Feinplanungen durchdenken
              </span>
              <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-stone-600 dark:text-slate-300">
                {planAudit.reviewedUpcomingLessons}/{planAudit.totalUpcomingLessons}
                <ArrowRight className="h-3.5 w-3.5 text-stone-400" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenPlanningCheck('grobplanung')}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition hover:bg-stone-50 dark:hover:bg-slate-800/60"
            >
              <span className="font-semibold text-ink dark:text-slate-100">
                Grobplanung prüfen
              </span>
              <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-stone-600 dark:text-slate-300">
                {grobWarnCount} Hinweise
                <ArrowRight className="h-3.5 w-3.5 text-stone-400" />
              </span>
            </button>

            {nextDay.weekday === 'Fr' && (
              <button
                type="button"
                onClick={() => onNavigate('freitagscheck')}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition hover:bg-stone-50 dark:hover:bg-slate-800/60"
              >
                <span className="font-semibold text-ink dark:text-slate-100">
                  Freitags-Check ({state.students.length} SuS)
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-stone-400" />
              </button>
            )}
          </section>
        </aside>
      </div>

      {/* Einklappbare Fortschritt & Quests Fusszeile */}
      <section className="space-y-3">
        <button
          type="button"
          onClick={() => setShowProgress((v) => !v)}
          aria-expanded={showProgress}
          className="paper-card flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-left text-xs transition hover:bg-stone-50 dark:hover:bg-slate-800/70"
        >
          <span className="flex flex-wrap items-center gap-2 font-semibold text-ink dark:text-slate-200">
            <Target className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>
              Fortschritt &amp; Quests · Level {state.gamification.level} ({state.gamification.xp} XP · 🪙 {state.gamification.coins}) ·{' '}
              {completedQuests}/{state.gamification.quests.length} Quests · {state.meta.currentQuarter}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-stone-500 dark:text-slate-400">
            <span>{showProgress ? 'Ausblenden' : 'Anzeigen'}</span>
            {showProgress ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </span>
        </button>

        {showProgress && (
          <ProgressWidget
            state={state}
            onClaimQuest={onClaimQuest}
            onOpenWeltQuests={() => onOpenWelt('quests')}
          />
        )}
      </section>
    </div>
  );
}
