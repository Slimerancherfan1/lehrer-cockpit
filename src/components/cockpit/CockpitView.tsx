import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  ExternalLink,
  ListChecks,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CockpitState,
  ExternalDriveUpdate,
  LessonStatus,
  NavTabId,
} from '../../types/cockpit';
import { TIMETABLE_TEMPLATE } from '../../data/constants';
import {
  diffDays,
  formatSwissDate,
  formatSwissDateTime,
  formatSwissLongDate,
  getIsoWeekNumber,
  getNextSchoolDay,
  getTodayIsoDate,
  isTaskOverdue,
} from '../../utils/swissDate';
import { getGeminiDebriefUrl } from '../../services/debrief/geminiBridge';
import { evaluateExamStoffGarantie } from '../../services/automations/automationEngine';
import { auditGrobplanung } from '../../services/planning/planningAudit';
import { LessonCard } from './LessonCard';
import { ProgressWidget } from './ProgressWidget';

export function CockpitView({
  state,
  isSyncing,
  driveExternalUpdates,
  onNavigate,
  onSetLessonStatus,
  onOpenInLiveMode,
  onOpenPlanningCheck,
  onApproveProposal,
  onDismissProposal,
  onTriggerWeekClose,
  onOpenSubstitution,
  onUseTodayDate,
  onRefreshFromDrive,
  onDismissDriveUpdates,
  onShowToast,
}: {
  state: CockpitState;
  isSyncing: boolean;
  driveExternalUpdates: ExternalDriveUpdate[];
  onNavigate: (tab: NavTabId) => void;
  onSetLessonStatus: (lessonId: string, status: LessonStatus) => void;
  onOpenInLiveMode: (lessonId: string) => void;
  onOpenPlanningCheck: (subTab: 'feinplanung' | 'grobplanung') => void;
  onApproveProposal: (proposalId: string) => void;
  onDismissProposal: (proposalId: string) => void;
  onTriggerWeekClose: () => void;
  onOpenSubstitution: () => void;
  onUseTodayDate: () => void;
  onRefreshFromDrive: () => void;
  onDismissDriveUpdates: () => void;
  onShowToast: (msg: string) => void;
}) {
  const [showAllWeekLessons, setShowAllWeekLessons] = useState(false);

  const activeDate = state.meta.activeDemoDate;
  const todayIso = getTodayIsoDate();
  const isTodayActive = activeDate === todayIso;
  const activeKw = getIsoWeekNumber(activeDate);
  const geminiUrl = getGeminiDebriefUrl(state);
  const nextDay = getNextSchoolDay(activeDate);

  const nextDayLessons = state.lessons
    .filter((l) => l.date === nextDay.date)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const currentWeekLessons = state.lessons
    .filter((l) => l.weekNumber === state.meta.currentWeekNumber && l.date !== nextDay.date)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

  const overdueTasks = state.pendingTasks.filter((t) =>
    isTaskOverdue(t.dueDate, activeDate, t.status)
  );
  const dueSoonTasks = state.pendingTasks.filter(
    (t) =>
      t.status !== 'done' &&
      !isTaskOverdue(t.dueDate, activeDate, t.status) &&
      diffDays(activeDate, t.dueDate) <= 1
  );

  // Offene Nachhol-Prüfungen
  const openMakeups = state.exams.flatMap((ex) =>
    ex.absences
      .filter((a) => a.status !== 'completed')
      .map((a) => {
        const student = state.students.find((s) => s.id === a.studentId);
        return {
          examId: ex.id,
          examTitle: ex.title,
          studentInitials: student?.initials || a.studentId,
          status: a.status,
          scheduledDate: a.scheduledDate,
        };
      })
  );

  // Prüfungen innerhalb 14 Tage mit fehlender Stoff-Garantie
  const stoffWarnings = state.exams
    .filter((ex) => {
      const d = diffDays(activeDate, ex.date);
      return d >= 0 && d <= 14;
    })
    .map((ex) => ({
      exam: ex,
      daysLeft: diffDays(activeDate, ex.date),
      guarantee: evaluateExamStoffGarantie(ex, state.lessons),
    }))
    .filter((item) => !item.guarantee.ok);

  const openPrintCount = state.printJobs.filter((j) => !j.done).length;
  const planAudit = auditGrobplanung(state);
  const grobWarnCount = planAudit.issues.filter(
    (i) => i.severity === 'error' || i.severity === 'warning'
  ).length;

  const linkedPlanningDocs = [
    state.sync.fileRegistry.planungsstand,
    state.sync.fileRegistry.grobplanung,
    state.sync.fileRegistry.wochenblatt,
  ].filter((d): d is NonNullable<typeof d> => Boolean(d?.webViewLink));

  return (
    <div className="space-y-6">
      {/* Aktuelles Datum, Gemini Micro-Debrief & Drive Live-Stand */}
      <section
        aria-label="Aktuelles Datum und Schnellzugriffe"
        className="paper-card flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <Calendar className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <span className="font-display text-sm font-bold text-ink dark:text-white">
            {isTodayActive ? 'Heute · ' : 'Aktives Datum · '}
            {formatSwissLongDate(activeDate)}
          </span>
          <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-xs font-semibold text-stone-700 dark:bg-slate-800 dark:text-slate-300">
            KW {activeKw} · {state.meta.currentQuarter}
          </span>
          {!isTodayActive && (
            <>
              <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                Demo-Datum
              </span>
              <button
                type="button"
                onClick={onUseTodayDate}
                className="rounded-lg bg-stone-900 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
              >
                Auf Heute wechseln
              </button>
            </>
          )}
          {state.meta.mode === 'live' && state.sync.lastSyncedAt && (
            <span className="text-[11px] text-stone-500 dark:text-slate-400">
              Drive-Stand: {formatSwissDateTime(state.sync.lastSyncedAt)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={geminiUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900 transition hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Gemini Micro-Debrief</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          {state.meta.mode === 'live' && (
            <button
              type="button"
              onClick={onRefreshFromDrive}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Drive aktualisieren</span>
            </button>
          )}
        </div>
      </section>

      {/* Hinweis auf externe Änderungen in Google Drive (z. B. durch Gemini Tasks) */}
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

      {/* Dringend-Leiste ganz oben */}
      <section aria-label="Dringend und Automations-Freigaben" className="space-y-3">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {/* Überfällige & heute fällige Pendenzen */}
          <button
            type="button"
            onClick={() => onNavigate('pendenzen')}
            className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition hover:brightness-95 ${
              overdueTasks.length > 0
                ? 'border-red-300 bg-red-50/90 text-red-950 dark:border-red-800/70 dark:bg-red-950/40 dark:text-red-100'
                : 'border-amber-200 bg-amber-50/80 text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-100'
            }`}
          >
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide">
                <AlertCircle className="h-3.5 w-3.5" />
                Pendenzen & Nachfassen
              </p>
              <p className="mt-1 text-sm font-semibold">
                {overdueTasks.length} überfällig · {dueSoonTasks.length} heute/morgen
              </p>
              <p className="mt-0.5 line-clamp-1 text-xs opacity-80">
                {overdueTasks[0]?.title || dueSoonTasks[0]?.title || 'Keine überfälligen Aufgaben'}
              </p>
            </div>
            <ArrowRight className="mt-1 h-4 w-4 shrink-0 opacity-60" />
          </button>

          {/* Offene Nachhol-Prüfungen */}
          <button
            type="button"
            onClick={() => onNavigate('pruefungen')}
            className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition hover:brightness-95 ${
              openMakeups.length > 0
                ? 'border-orange-300 bg-orange-50/90 text-orange-950 dark:border-orange-800/70 dark:bg-orange-950/40 dark:text-orange-100'
                : 'border-stone-200 bg-white text-ink dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
            }`}
          >
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide">
                <AlertTriangle className="h-3.5 w-3.5" />
                Nachhol-Prüfungen
              </p>
              <p className="mt-1 text-sm font-semibold">
                {openMakeups.length > 0
                  ? `${openMakeups.length} Nachholtermin(e) offen`
                  : 'Keine Nachholtermine offen'}
              </p>
              <p className="mt-0.5 line-clamp-1 text-xs opacity-80">
                {openMakeups[0]
                  ? `Nachholen offen: ${openMakeups[0].studentInitials} – ${openMakeups[0].examTitle}`
                  : 'Alle SuS haben alle Prüfungen abgelegt'}
              </p>
            </div>
            <ArrowRight className="mt-1 h-4 w-4 shrink-0 opacity-60" />
          </button>

          {/* Prüfungs-Stoff-Garantie */}
          <button
            type="button"
            onClick={() => onNavigate('pruefungen')}
            className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition hover:brightness-95 ${
              stoffWarnings.length > 0
                ? 'border-amber-300 bg-amber-50/90 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100'
                : 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-100'
            }`}
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wide">
                Prüfungs-Vorlauf (14 Tage)
              </p>
              <p className="mt-1 text-sm font-semibold">
                {stoffWarnings.length > 0
                  ? `${stoffWarnings.length} Stoff-Warnung(en)`
                  : 'Stoff-Garantie erfüllt'}
              </p>
              <p className="mt-0.5 line-clamp-1 text-xs opacity-80">
                {stoffWarnings[0]
                  ? `${stoffWarnings[0].exam.title} in ${stoffWarnings[0].daysLeft} Tagen`
                  : 'Alle nahen Prüfungsthemen sind auf ✅'}
              </p>
            </div>
            <ArrowRight className="mt-1 h-4 w-4 shrink-0 opacity-60" />
          </button>

          {/* Druck-Batch Status */}
          <button
            type="button"
            onClick={() => onNavigate('druckbatch')}
            className="paper-card flex items-start justify-between gap-3 rounded-xl p-3.5 text-left transition hover:bg-stone-50 dark:hover:bg-slate-800/70"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-slate-400">
                Druck-Batch (S/W)
              </p>
              <p className="mt-1 text-sm font-semibold text-ink dark:text-white">
                {openPrintCount > 0
                  ? `${openPrintCount} Auftrag/Aufträge offen`
                  : 'Alles gedruckt ✅'}
              </p>
              <p className="mt-0.5 line-clamp-1 text-xs text-stone-500 dark:text-slate-400">
                {state.printJobs.find((j) => !j.done)?.title ||
                  '5-Minuten-Druckstation komplett'}
              </p>
            </div>
            <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-stone-400" />
          </button>
        </div>

        {/* Planungs-Check Schnellleiste (Feinplanungen durchdenken & Grobplanung prüfen) */}
        <div className="paper-card flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2.5">
            <ListChecks className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="text-xs">
              <span className="font-bold text-ink dark:text-white">
                Planungs-Check:
              </span>{' '}
              <span className="text-stone-600 dark:text-slate-300">
                {planAudit.reviewedUpcomingLessons}/{planAudit.totalUpcomingLessons} Feinplanungen durchdacht · {grobWarnCount} Grobplanungs-Hinweis(e)
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenPlanningCheck('feinplanung')}
              className="rounded-lg border border-stone-200 bg-paper px-2.5 py-1 text-xs font-semibold text-ink hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              Feinplanungen abfragen ({planAudit.unreviewedUpcomingLessons.length})
            </button>
            <button
              type="button"
              onClick={() => onOpenPlanningCheck('grobplanung')}
              className="rounded-lg border border-stone-200 bg-paper px-2.5 py-1 text-xs font-semibold text-ink hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              Grobplanung prüfen ({grobWarnCount})
            </button>
          </div>
        </div>

        {/* Bereitstehende 1-Klick-Automations-Vorschläge */}
        {state.proposals.length > 0 && (
          <div className="space-y-2">
            {state.proposals.map((prop) => (
              <div
                key={prop.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-3 dark:border-sky-800/70 dark:bg-sky-950/35"
              >
                <div className="flex items-start gap-2.5">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" />
                  <div>
                    <p className="text-sm font-semibold text-sky-950 dark:text-sky-100">
                      {prop.title}
                    </p>
                    <p className="text-xs text-sky-900/80 dark:text-sky-200/80">
                      {prop.description}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onApproveProposal(prop.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-800 active:scale-95"
                  >
                    <Check className="h-3.5 w-3.5" />
                    1-Klick-Freigabe
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissProposal(prop.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-medium text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-200"
                  >
                    <X className="h-3.5 w-3.5" />
                    Verwerfen
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Nächster Schultag (oder Heute) */}
      <section aria-label="Unterricht Heute und Nächster Schultag" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-stone-500 dark:text-slate-400" />
              <h1 className="font-display text-xl font-bold text-ink dark:text-white">
                {nextDay.label}
              </h1>
              <span className="rounded bg-stone-200 px-2 py-0.5 font-mono text-xs font-semibold text-stone-800 dark:bg-slate-800 dark:text-slate-200">
                KW {nextDay.weekNumber}
              </span>
            </div>
            {nextDay.weekday === 'Fr' && (
              <p className="mt-1 text-xs font-medium text-emerald-800 dark:text-emerald-400">
                {TIMETABLE_TEMPLATE.fridayRitual}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('live')}
              className="rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 transition hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200"
            >
              Live-Modus
            </button>
            <button
              type="button"
              onClick={onOpenSubstitution}
              className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-900 transition hover:bg-red-100 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
            >
              Ich falle morgen aus
            </button>
            {nextDay.weekday === 'Fr' && (
              <button
                type="button"
                onClick={() => onNavigate('freitagscheck')}
                className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Freitags-Check (21 SuS)
              </button>
            )}
            <button
              type="button"
              onClick={onTriggerWeekClose}
              className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-stone-800 active:scale-95 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
            >
              KW {state.meta.currentWeekNumber} abschliessen
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {nextDayLessons.length === 0 ? (
            <div className="paper-card space-y-3 rounded-xl p-6 text-center text-sm text-stone-500 dark:text-slate-400">
              <p>
                Für {formatSwissDate(nextDay.date)} (KW {nextDay.weekNumber}) sind im Cockpit noch keine Lektionen erfasst.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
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
                <a
                  href={geminiUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Gemini Micro-Debrief öffnen</span>
                </a>
              </div>
            </div>
          ) : (
            nextDayLessons.map((lesson) => (
              <LessonCard
                key={lesson.id}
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
            ))
          )}
        </div>

        {/* Übrige Lektionen der aktuellen Woche (ausklappbar) */}
        {currentWeekLessons.length > 0 && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAllWeekLessons((v) => !v)}
              className="text-xs font-semibold text-stone-600 underline-offset-4 hover:underline dark:text-slate-400"
            >
              {showAllWeekLessons
                ? `Übrige Lektionen der KW ${state.meta.currentWeekNumber} ausblenden`
                : `Auch übrige Lektionen der KW ${state.meta.currentWeekNumber} anzeigen (${currentWeekLessons.length})`}
            </button>

            {showAllWeekLessons && (
              <div className="mt-3 space-y-3">
                {currentWeekLessons.map((lesson) => (
                  <LessonCard
                    key={lesson.id}
                    lesson={lesson}
                    onSetStatus={onSetLessonStatus}
                    onOpenInLiveMode={onOpenInLiveMode}
                    onOpenResourceHint={(label) =>
                      onShowToast(`Demo-Link «${label}» bereit für Live-Modus.`)
                    }
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Gamification & Fortschritts-Widget */}
      <ProgressWidget state={state} />
    </div>
  );
}
