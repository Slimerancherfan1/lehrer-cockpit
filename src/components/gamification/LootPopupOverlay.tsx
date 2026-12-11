import { Coins, Sparkles, Star, X } from 'lucide-react';
import type { LootPopup } from '../../types/cockpit';

const ACCENT_MAP: Record<NonNullable<LootPopup['accent']>, string> = {
  gold: 'border-amber-400 bg-gradient-to-r from-amber-50 to-yellow-50 text-amber-950 dark:border-amber-500/70 dark:from-amber-950/90 dark:to-stone-900 dark:text-amber-100',
  emerald:
    'border-emerald-400 bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-950 dark:border-emerald-500/70 dark:from-emerald-950/90 dark:to-slate-900 dark:text-emerald-100',
  sky: 'border-sky-400 bg-gradient-to-r from-sky-50 to-cyan-50 text-sky-950 dark:border-sky-500/70 dark:from-sky-950/90 dark:to-slate-900 dark:text-sky-100',
  violet:
    'border-violet-400 bg-gradient-to-r from-violet-50 to-fuchsia-50 text-violet-950 dark:border-violet-500/70 dark:from-violet-950/90 dark:to-slate-900 dark:text-violet-100',
};

export function LootPopupOverlay({
  popups,
  onDismiss,
}: {
  popups: LootPopup[];
  onDismiss: (id: string) => void;
}) {
  if (popups.length === 0) return null;

  return (
    <div
      className="no-print pointer-events-none fixed right-4 bottom-36 z-40 flex flex-col items-end gap-2 sm:right-6 lg:bottom-20"
      aria-live="polite"
    >
      {popups.map((popup) => {
        const cls = ACCENT_MAP[popup.accent || 'gold'];
        return (
          <div
            key={popup.id}
            className={`animate-loot-rise pointer-events-auto flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 shadow-xl backdrop-blur ${cls}`}
          >
            <div className="min-w-0">
              <p className="text-xs font-bold leading-tight">{popup.title}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold">
                {popup.coins ? (
                  <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                    <Coins className="h-3.5 w-3.5" />+{popup.coins}
                  </span>
                ) : null}
                {popup.stars ? (
                  <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300">
                    <Star className="h-3.5 w-3.5 fill-current" />+{popup.stars}
                  </span>
                ) : null}
                {popup.xp ? (
                  <span className="inline-flex items-center gap-1 text-violet-700 dark:text-violet-300">
                    <Sparkles className="h-3 w-3" />+{popup.xp} XP
                  </span>
                ) : null}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(popup.id)}
              aria-label="Loot-Meldung schliessen"
              className="rounded-md p-1 opacity-60 transition hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
