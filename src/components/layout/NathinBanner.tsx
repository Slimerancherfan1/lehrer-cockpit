import { EyeOff } from 'lucide-react';
import type { CockpitState } from '../../types/cockpit';
import { diffDays, getNextSchoolDay, isTaskOverdue } from '../../utils/swissDate';

export function NathinMascotSvg({ className = 'h-12 w-12' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Cockpit-Begleiter Nathin der Lemur"
    >
      {/* Ohren */}
      <circle cx="15" cy="24" r="7" fill="#D6D3CD" stroke="#292524" strokeWidth="2" />
      <circle cx="49" cy="24" r="7" fill="#D6D3CD" stroke="#292524" strokeWidth="2" />
      <circle cx="15" cy="24" r="3.5" fill="#78716C" />
      <circle cx="49" cy="24" r="3.5" fill="#78716C" />
      {/* Kopf */}
      <ellipse cx="32" cy="34" rx="20" ry="18" fill="#F5F5F4" stroke="#292524" strokeWidth="2" />
      {/* Typische Lemur-Stirn */}
      <path d="M22 18C26 23 38 23 42 18" stroke="#44403C" strokeWidth="2.5" strokeLinecap="round" />
      {/* Sonnenbrille */}
      <rect x="15" y="26" width="14" height="9" rx="3" fill="#1C1917" stroke="#0F172A" strokeWidth="1.5" />
      <rect x="35" y="26" width="14" height="9" rx="3" fill="#1C1917" stroke="#0F172A" strokeWidth="1.5" />
      <path d="M29 29.5H35" stroke="#1C1917" strokeWidth="2" />
      {/* Brillen-Glanz */}
      <path d="M18 28.5L21 28.5" stroke="#E7E5E0" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M38 28.5L41 28.5" stroke="#E7E5E0" strokeWidth="1.3" strokeLinecap="round" />
      {/* Schnauze & Nase */}
      <ellipse cx="32" cy="40" rx="6.5" ry="5" fill="#E7E5E0" />
      <ellipse cx="32" cy="38.5" rx="3" ry="2" fill="#1C1917" />
      {/* Ruhiges Lächeln */}
      <path d="M28.5 42.5C30 44.2 34 44.2 35.5 42.5" stroke="#292524" strokeWidth="1.6" strokeLinecap="round" />
      {/* Ringelschwanz-Akzent rechts unten */}
      <path
        d="M49 46C55 46 58 40 55 34"
        stroke="#44403C"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="3 3"
      />
    </svg>
  );
}

export function buildNathinOneLineStatus(state: CockpitState): string {
  const activeDate = state.meta.activeDemoDate;
  const overdueCount = state.pendingTasks.filter((t) =>
    isTaskOverdue(t.dueDate, activeDate, t.status)
  ).length;
  const openMakeups = state.exams.reduce(
    (sum, ex) => sum + ex.absences.filter((a) => a.status !== 'completed').length,
    0
  );
  const openPrints = state.printJobs.filter((j) => !j.done).length;
  const upcomingExams = state.exams.filter((ex) => {
    const d = diffDays(activeDate, ex.date);
    return d >= 0 && d <= 14;
  }).length;
  const nextDay = getNextSchoolDay(activeDate);
  const nextLessonsCount = state.lessons.filter((l) => l.date === nextDay.date).length;

  if (state.sync.conflicts.length > 0) {
    return `Achtung: ${state.sync.conflicts.length} Dokument-Konflikt(e) mit Google Drive erkannt – bitte zuerst prüfen.`;
  }
  if (overdueCount > 0 || openMakeups > 0) {
    return `${overdueCount} überfällige Pendenz(en) und ${openMakeups} offene Nachhol-Prüfung(en) warten ganz oben auf dich.`;
  }
  if (openPrints > 0) {
    return `Für ${nextDay.weekday} stehen ${nextLessonsCount} Lektionen und noch ${openPrints} Druckauftrag/Druckaufträge im Batch bereit.`;
  }
  if (upcomingExams > 0) {
    return `Alle Druckaufträge sind erledigt – ${upcomingExams} Prüfung(en) liegen im 14-Tage-Vorlauf.`;
  }
  return `Alles im grünen Bereich: ${nextLessonsCount} Lektionen für ${nextDay.weekday} sind sauber vorbereitet.`;
}

export function NathinBanner({
  state,
  onHide,
}: {
  state: CockpitState;
  onHide: () => void;
}) {
  if (!state.meta.showNathin) return null;

  const sentence = buildNathinOneLineStatus(state);

  return (
    <div className="paper-card mb-5 flex items-center justify-between gap-4 rounded-xl px-4 py-3">
      <div className="flex items-center gap-3.5">
        <div className="shrink-0 rounded-lg bg-stone-100 p-1 dark:bg-slate-800">
          <NathinMascotSvg className="h-10 w-10" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-slate-400">
            Nathin · Cockpit-Check
          </p>
          <p className="text-sm font-medium text-ink dark:text-slate-100">
            {sentence}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onHide}
        title="Nathin ausblenden (unter Einstellungen wieder einblendbar)"
        className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        <EyeOff className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Ausblenden</span>
      </button>
    </div>
  );
}
