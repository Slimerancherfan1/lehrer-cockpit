import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  EyeOff,
  RotateCcw,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';
import type { CockpitState, NavTabId } from '../../types/cockpit';
import {
  buildNathinGuideQueue,
  type NathinGuideAction,
  type NathinGuidePriority,
} from '../../services/guide/nathinGuide';
import { NathinMascotSvg } from './NathinBanner';

export const NATHIN_LAUNCHER_AUTO_RESET_MS = 15_000;

const LAUNCHER_PRIORITY_STYLES: Record<
  NathinGuidePriority,
  {
    card: string;
    badge: string;
    dot: string;
    cta: string;
  }
> = {
  critical: {
    card: 'border-red-300 bg-red-50/90 dark:border-red-800/80 dark:bg-red-950/35',
    badge: 'bg-red-600 text-white',
    dot: 'bg-red-500',
    cta: 'bg-red-700 text-white hover:bg-red-800',
  },
  high: {
    card: 'border-amber-300 bg-amber-50/90 dark:border-amber-800/80 dark:bg-amber-950/35',
    badge: 'bg-amber-600 text-white',
    dot: 'bg-amber-500',
    cta: 'bg-stone-900 text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950',
  },
  medium: {
    card: 'border-sky-300 bg-sky-50/85 dark:border-sky-800/80 dark:bg-sky-950/35',
    badge: 'bg-sky-700 text-white',
    dot: 'bg-sky-500',
    cta: 'bg-sky-700 text-white hover:bg-sky-800',
  },
  low: {
    card: 'border-stone-200 bg-paper dark:border-slate-700 dark:bg-slate-800/70',
    badge: 'bg-stone-700 text-white',
    dot: 'bg-stone-400',
    cta: 'bg-stone-900 text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950',
  },
};

export function NathinGuideLauncher({
  state,
  activeTab,
  autoResetMs = NATHIN_LAUNCHER_AUTO_RESET_MS,
  onSelectGuideAction,
  onNavigate,
  onHide,
}: {
  state: CockpitState;
  activeTab: NavTabId;
  autoResetMs?: number;
  onSelectGuideAction: (action: NathinGuideAction) => void;
  onNavigate?: (tab: NavTabId) => void;
  onHide?: () => void;
}) {
  const queue = useMemo(() => buildNathinGuideQueue(state), [state]);
  const queueSignature = useMemo(() => queue.map((a) => a.id).join('|'), [queue]);

  const [open, setOpen] = useState(false);
  const [stepOffset, setStepOffset] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setStepOffset(0);
  }, [queueSignature]);

  useEffect(() => {
    setStepOffset(0);
    setOpen(false);
  }, [activeTab]);

  useEffect(() => {
    if (stepOffset === 0 || open || isHovered) return;
    const timer = window.setTimeout(() => {
      setStepOffset(0);
    }, autoResetMs);
    return () => window.clearTimeout(timer);
  }, [stepOffset, open, isHovered, autoResetMs]);

  useEffect(() => {
    if (!open) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!state.meta.showNathin) return null;

  const safeIndex = stepOffset < queue.length ? stepOffset : 0;
  const current = queue[safeIndex];
  const topPriority: NathinGuidePriority = queue[0]?.priority ?? 'low';
  const topStyle = LAUNCHER_PRIORITY_STYLES[topPriority];
  const currentStyle = current
    ? LAUNCHER_PRIORITY_STYLES[current.priority]
    : LAUNCHER_PRIORITY_STYLES.low;

  const handleTriggerAction = (action: NathinGuideAction) => {
    setOpen(false);
    setStepOffset(0);
    onSelectGuideAction(action);
  };

  const handleQuickNav = (tab: NavTabId) => {
    setOpen(false);
    onNavigate?.(tab);
  };

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {open && (
        <div
          role="dialog"
          aria-label="Nathin-Guide Schritt für Schritt"
          className="absolute right-0 bottom-full mb-3 w-[min(23rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        >
          {/* Kopfzeile */}
          <div className="flex items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-white p-0.5 shadow-xs dark:bg-slate-800">
                <NathinMascotSvg className="h-7 w-7" />
              </div>
              <div>
                <p className="flex items-center gap-1 text-xs font-bold text-ink dark:text-white">
                  <Sparkles className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                  <span>Nathin · Schritt-für-Schritt</span>
                </p>
                <p className="font-mono text-[11px] text-stone-500 dark:text-slate-400">
                  {queue.length === 0
                    ? 'Alles grün'
                    : `Punkt ${safeIndex + 1} von ${queue.length}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {onHide && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onHide();
                  }}
                  title="Guide-Button ausblenden"
                  aria-label="Guide-Button ausblenden"
                  className="rounded-md p-1.5 text-stone-400 transition hover:bg-stone-200 hover:text-stone-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Guide schliessen"
                className="rounded-md p-1.5 text-stone-500 transition hover:bg-stone-200 hover:text-stone-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {queue.length === 0 ? (
            <div className="space-y-3 p-4">
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/35 dark:text-emerald-100">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <p className="font-medium">
                  Alles abgearbeitet! Pendenzen, Druck-Batch und Feinplanungen stehen auf grün.
                </p>
              </div>
              {onNavigate && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleQuickNav('cockpit')}
                    className="rounded-lg border border-stone-200 bg-paper px-2.5 py-1 text-xs font-semibold text-ink hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Start-Cockpit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickNav('pendenzen')}
                    className="rounded-lg border border-stone-200 bg-paper px-2.5 py-1 text-xs font-semibold text-ink hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Pendenzen-Radar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickNav('druckbatch')}
                    className="rounded-lg border border-stone-200 bg-paper px-2.5 py-1 text-xs font-semibold text-ink hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Druck-Batch
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div>
              {/* Aktiver Fokus-Schritt */}
              <div className="p-3">
                <div className={`rounded-xl border p-3 ${currentStyle.card}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${currentStyle.badge}`}
                    >
                      {current.badgeLabel}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-stone-500 dark:text-slate-400">
                      #{safeIndex + 1}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-snug font-semibold text-ink dark:text-slate-100">
                    {current.message}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleTriggerAction(current)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${currentStyle.cta}`}
                    >
                      <span>{current.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>

                    {queue.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setStepOffset((prev) => (prev + 1) % queue.length)}
                        title="Zum nächsten offenen Punkt springen"
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                        <span>Nächster</span>
                      </button>
                    )}

                    {safeIndex > 0 && (
                      <button
                        type="button"
                        onClick={() => setStepOffset(0)}
                        title="Zurück zum dringendsten Punkt (#1)"
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white/90 px-2 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Dringendster</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Auswahlliste aller Schritte */}
              <div className="border-t border-stone-200 dark:border-slate-800">
                <p className="bg-stone-50 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:bg-slate-950 dark:text-slate-400">
                  Direkt auswählen ({queue.length})
                </p>
                <div
                  role="menu"
                  aria-label="Alle offenen Nathin-Schritte"
                  className="max-h-56 divide-y divide-stone-100 overflow-y-auto dark:divide-slate-800"
                >
                  {queue.map((item, idx) => {
                    const itemStyle = LAUNCHER_PRIORITY_STYLES[item.priority];
                    const isActive = idx === safeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={() => handleTriggerAction(item)}
                        className={`flex w-full items-start gap-2.5 px-3.5 py-2 text-left transition hover:bg-stone-50 dark:hover:bg-slate-800/70 ${
                          isActive ? 'bg-amber-50/50 dark:bg-amber-950/20' : ''
                        }`}
                      >
                        <span className="mt-0.5 shrink-0 font-mono text-[10px] font-bold text-stone-400 dark:text-slate-500">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${itemStyle.dot}`}
                            />
                            <span className="truncate text-[10px] font-bold uppercase tracking-wide text-stone-600 dark:text-slate-300">
                              {item.badgeLabel}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug font-medium text-ink dark:text-slate-200">
                            {item.message}
                          </p>
                        </div>
                        <ArrowRight className="mt-1 h-3 w-3 shrink-0 text-stone-400" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Kompakter Floating-Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Nathin-Guide öffnen"
        aria-expanded={open}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-ink shadow-lg transition hover:bg-stone-50 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
      >
        <NathinMascotSvg className="h-6 w-6 shrink-0" />
        <span className="hidden sm:inline">Guide</span>
        {queue.length === 0 ? (
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <span
            className={`inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none ${topStyle.badge}`}
          >
            {queue.length}
          </span>
        )}
      </button>
    </div>
  );
}
