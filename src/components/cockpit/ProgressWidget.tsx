import { CheckCircle2, Flame, Target } from 'lucide-react';
import { QUARTERS, SUBJECT_LIST } from '../../data/constants';
import type { CockpitState } from '../../types/cockpit';

export function ProgressWidget({ state }: { state: CockpitState }) {
  const { gamification, lessons, meta } = state;

  const subjectProgress = SUBJECT_LIST.map((subj) => {
    const subjLessons = lessons.filter((l) => l.subject === subj.id);
    const done = subjLessons.filter((l) => l.status === 'done').length;
    const pct = subjLessons.length
      ? Math.round((done / subjLessons.length) * 100)
      : 0;
    return { subj, done, total: subjLessons.length, pct };
  });

  const quarterIndex = QUARTERS.findIndex((q) => q.id === meta.currentQuarter);

  return (
    <section className="grid gap-4 lg:grid-cols-2">
      {/* Tages- & Wochen-Quests */}
      <div className="paper-card rounded-xl p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display flex items-center gap-2 text-sm font-bold text-ink dark:text-white">
            <Target className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            Tages- & Wochen-Quests
          </h2>
          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            <Flame className="h-3.5 w-3.5" />
            {gamification.streakWeeks} Wo. · Lv. {gamification.level}
          </span>
        </div>
        <div className="space-y-2.5">
          {gamification.quests.map((q) => {
            const pct = Math.min(100, Math.round((q.current / q.target) * 100));
            return (
              <div key={q.id} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`flex items-center gap-1.5 font-medium ${
                      q.completed
                        ? 'text-emerald-700 line-through dark:text-emerald-400'
                        : 'text-ink dark:text-slate-200'
                    }`}
                  >
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        q.completed ? 'text-emerald-600' : 'text-stone-300 dark:text-slate-600'
                      }`}
                    />
                    {q.title}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-stone-500 dark:text-slate-400">
                    {q.current}/{q.target} · +{q.xpReward} XP
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      q.completed ? 'bg-emerald-600' : 'bg-amber-600 dark:bg-amber-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quartals- & Fachfortschritt */}
      <div className="paper-card rounded-xl p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-ink dark:text-white">
            Quartals- & Fachfortschritt (4 Fächer)
          </h2>
          <span className="shrink-0 whitespace-nowrap font-mono text-xs text-stone-500 dark:text-slate-400">
            {meta.schoolYear}
          </span>
        </div>

        {/* Quartale Q1–Q4 */}
        <div className="mb-4 grid grid-cols-4 gap-1.5">
          {QUARTERS.map((q, idx) => {
            const isPast = idx < quarterIndex;
            const isCurrent = idx === quarterIndex;
            return (
              <div
                key={q.id}
                className={`rounded-lg border px-2 py-1.5 text-center text-xs ${
                  isCurrent
                    ? 'border-stone-900 bg-stone-900 font-semibold text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                    : isPast
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-stone-200 bg-paper text-stone-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400'
                }`}
              >
                <div className="font-mono font-bold">{q.id}</div>
                <div className="truncate text-[10px] opacity-85">{q.range}</div>
              </div>
            );
          })}
        </div>

        {/* Fach-Balken */}
        <div className="space-y-2">
          {subjectProgress.map(({ subj, done, total, pct }) => (
            <div key={subj.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-ink dark:text-slate-200">
                  {subj.name}
                </span>
                <span className="font-mono text-[11px] text-stone-500 dark:text-slate-400">
                  {done}/{total} Lektionen ({pct}%)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${subj.accentDot}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
