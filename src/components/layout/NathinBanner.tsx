import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  EyeOff,
  ListChecks,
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

export const NATHIN_AUTO_RESET_MS = 15_000;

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
  const queue = buildNathinGuideQueue(state);
  if (queue.length > 0) {
    return queue[0].message;
  }
  return 'Alles abgearbeitet! Dein Unterricht und alle Pendenzen sind sauber im grünen Bereich.';
}

const PRIORITY_STYLES: Record<
  NathinGuidePriority,
  {
    card: string;
    badge: string;
    cta: string;
  }
> = {
  critical: {
    card: 'border-red-300 bg-red-50/85 dark:border-red-800/80 dark:bg-red-950/35',
    badge: 'bg-red-600 text-white',
    cta: 'bg-red-700 text-white hover:bg-red-800',
  },
  high: {
    card: 'border-amber-300 bg-amber-50/85 dark:border-amber-800/80 dark:bg-amber-950/35',
    badge: 'bg-amber-600 text-white',
    cta: 'bg-stone-900 text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950',
  },
  medium: {
    card: 'border-sky-300 bg-sky-50/80 dark:border-sky-800/80 dark:bg-sky-950/35',
    badge: 'bg-sky-700 text-white',
    cta: 'bg-sky-700 text-white hover:bg-sky-800',
  },
  low: {
    card: 'border-stone-200 bg-white dark:border-slate-700 dark:bg-slate-900',
    badge: 'bg-stone-700 text-white',
    cta: 'bg-stone-900 text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950',
  },
};

export function NathinBanner({
  state,
  activeTab,
  autoResetMs = NATHIN_AUTO_RESET_MS,
  onHide,
  onSelectGuideAction,
}: {
  state: CockpitState;
  activeTab?: NavTabId;
  autoResetMs?: number;
  onHide: () => void;
  onSelectGuideAction: (action: NathinGuideAction) => void;
}) {
  const queue = useMemo(() => buildNathinGuideQueue(state), [state]);
  const queueSignature = useMemo(() => queue.map((a) => a.id).join('|'), [queue]);

  const [stepOffset, setStepOffset] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Auto-Reset auf Punkt #1, sobald sich die Queue verändert (erledigt / neu / neu priorisiert)
  useEffect(() => {
    setStepOffset(0);
  }, [queueSignature]);

  // Auto-Reset auf Punkt #1 und Menü schliessen bei Tab-Wechsel
  useEffect(() => {
    setStepOffset(0);
    setMenuOpen(false);
  }, [activeTab]);

  // Auto-Reset nach Inaktivität, pausiert solange Menü offen oder Maus darüber
  useEffect(() => {
    if (stepOffset === 0 || menuOpen || isHovered) return;
    const timer = window.setTimeout(() => {
      setStepOffset(0);
    }, autoResetMs);
    return () => window.clearTimeout(timer);
  }, [stepOffset, menuOpen, isHovered, autoResetMs]);

  // Auto-Reset bei Rückkehr in den Browser-Tab
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !menuOpen) {
        setStepOffset(0);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [menuOpen]);

  // Menü bei Klick ausserhalb oder Escape schliessen
  useEffect(() => {
    if (!menuOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  if (!state.meta.showNathin) return null;

  if (queue.length === 0) {
    return (
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-300 bg-emerald-50/85 px-4 py-3 dark:border-emerald-800/70 dark:bg-emerald-950/30">
        <div className="flex items-center gap-3.5">
          <div className="shrink-0 rounded-lg bg-white/90 p-1 shadow-xs dark:bg-slate-800">
            <NathinMascotSvg className="h-10 w-10" />
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Nathin · Cockpit-Guide · Alles erledigt
            </p>
            <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-100">
              Alles abgearbeitet! Alle Pendenzen, Prüfungs-Checks und Feinplanungen stehen auf grün.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onHide}
          title="Nathin ausblenden (unter Einstellungen wieder einblendbar)"
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs text-emerald-800 transition hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
        >
          <EyeOff className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Ausblenden</span>
        </button>
      </div>
    );
  }

  const safeIndex = stepOffset < queue.length ? stepOffset : 0;
  const current = queue[safeIndex];
  const style = PRIORITY_STYLES[current.priority];

  const handleOpenAction = (action: NathinGuideAction) => {
    setMenuOpen(false);
    setStepOffset(0);
    onSelectGuideAction(action);
  };

  return (
    <div
      ref={containerRef}
      className="relative mb-5"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 shadow-xs transition ${style.card}`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Nathin-Menü mit allen offenen Punkten öffnen"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            title="Alle offenen Punkte anzeigen"
            className="relative shrink-0 rounded-lg bg-white/90 p-1 shadow-xs transition hover:scale-105 focus:outline-none focus:ring-2 focus:ring-stone-400 dark:bg-slate-800"
          >
            <NathinMascotSvg className="h-10 w-10" />
            <span
              className={`absolute -top-1.5 -right-1.5 inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1 py-0.5 font-mono text-[10px] font-bold leading-none shadow-xs ${style.badge}`}
            >
              {queue.length}
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 -ml-1 text-left transition hover:bg-black/5 dark:hover:bg-white/10"
              >
                <Sparkles className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-600 dark:text-slate-300">
                  Nathin · Cockpit-Guide
                </span>
                <span className="font-mono text-[11px] font-semibold text-stone-500 dark:text-slate-400">
                  Punkt {safeIndex + 1} von {queue.length}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-stone-500 transition-transform dark:text-slate-400 ${
                    menuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${style.badge}`}>
                {current.badgeLabel}
              </span>

              {safeIndex > 0 && (
                <span className="rounded-full bg-stone-200/80 px-2 py-0.5 text-[10px] font-medium text-stone-600 dark:bg-slate-800 dark:text-slate-300">
                  Vorschau · autom. zurück zu #1
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleOpenAction(current)}
              className="mt-0.5 block w-full text-left text-sm font-semibold text-ink hover:underline dark:text-slate-100"
            >
              {current.message}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleOpenAction(current)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${style.cta}`}
          >
            <span>{current.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            title="Alle offenen Pendenzen & Punkte im Menü ansehen"
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <ListChecks className="h-3.5 w-3.5" />
            <span>Alle ({queue.length})</span>
            <ChevronDown
              className={`h-3 w-3 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {safeIndex > 0 && (
            <button
              type="button"
              onClick={() => setStepOffset(0)}
              title="Zurück zum dringendsten Punkt (#1)"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Dringendster</span>
            </button>
          )}

          {queue.length > 1 && (
            <button
              type="button"
              onClick={() => setStepOffset((prev) => (prev + 1) % queue.length)}
              title="Zum nächsten offenen Punkt springen"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <SkipForward className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Nächster</span>
            </button>
          )}

          <button
            type="button"
            onClick={onHide}
            title="Nathin ausblenden (unter Einstellungen wieder einblendbar)"
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-xs text-stone-500 transition hover:bg-black/5 hover:text-stone-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-200"
          >
            <EyeOff className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          role="menu"
          aria-label="Alle offenen Nathin-Punkte"
          className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between gap-3 border-b border-stone-200 bg-stone-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center gap-2.5">
              <NathinMascotSvg className="h-6 w-6 shrink-0" />
              <div>
                <p className="text-xs font-bold text-ink dark:text-white">
                  Alle offenen Punkte ({queue.length})
                </p>
                <p className="text-[11px] text-stone-500 dark:text-slate-400">
                  Nach Dringlichkeit sortiert — #1 ist am dringendsten
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Menü schliessen"
              onClick={() => setMenuOpen(false)}
              className="rounded-md p-1 text-stone-500 transition hover:bg-stone-200 hover:text-stone-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-80 divide-y divide-stone-100 overflow-y-auto dark:divide-slate-800">
            {queue.map((item, index) => {
              const itemStyle = PRIORITY_STYLES[item.priority];
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  onClick={() => handleOpenAction(item)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-stone-50 dark:hover:bg-slate-800/70"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          index === 0
                            ? 'bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950'
                            : 'bg-stone-200 text-stone-700 dark:bg-slate-700 dark:text-slate-200'
                        }`}
                      >
                        #{index + 1}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${itemStyle.badge}`}
                      >
                        {item.badgeLabel}
                      </span>
                      {index === 0 && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800 dark:bg-red-950/60 dark:text-red-300">
                          Dringendster
                        </span>
                      )}
                      {index === safeIndex && safeIndex > 0 && (
                        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                          Aktuell im Banner
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-medium text-ink dark:text-slate-100">
                      {item.message}
                    </p>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-stone-700 dark:text-amber-400">
                    <span className="hidden sm:inline">{item.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>

          {safeIndex > 0 && (
            <div className="flex items-center justify-between border-t border-stone-200 bg-stone-50 px-4 py-2 dark:border-slate-800 dark:bg-slate-950">
              <span className="text-[11px] text-stone-500 dark:text-slate-400">
                Aktuelle Banner-Vorschau: #{safeIndex + 1} von {queue.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  setStepOffset(0);
                  setMenuOpen(false);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 transition hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <RotateCcw className="h-3 w-3" />
                Banner auf #1 zurücksetzen
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
