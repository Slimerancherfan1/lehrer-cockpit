import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, EyeOff, SkipForward, Sparkles } from 'lucide-react';
import type { CockpitState } from '../../types/cockpit';
import {
  buildNathinGuideQueue,
  type NathinGuideAction,
  type NathinGuidePriority,
} from '../../services/guide/nathinGuide';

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
    card: 'border-red-300 bg-red-50/85 hover:bg-red-50 dark:border-red-800/80 dark:bg-red-950/35 dark:hover:bg-red-950/50',
    badge: 'bg-red-600 text-white',
    cta: 'bg-red-700 text-white hover:bg-red-800',
  },
  high: {
    card: 'border-amber-300 bg-amber-50/85 hover:bg-amber-50 dark:border-amber-800/80 dark:bg-amber-950/35 dark:hover:bg-amber-950/50',
    badge: 'bg-amber-600 text-white',
    cta: 'bg-stone-900 text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950',
  },
  medium: {
    card: 'border-sky-300 bg-sky-50/80 hover:bg-sky-50 dark:border-sky-800/80 dark:bg-sky-950/35 dark:hover:bg-sky-950/50',
    badge: 'bg-sky-700 text-white',
    cta: 'bg-sky-700 text-white hover:bg-sky-800',
  },
  low: {
    card: 'border-stone-200 bg-white hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800',
    badge: 'bg-stone-700 text-white',
    cta: 'bg-stone-900 text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950',
  },
};

export function NathinBanner({
  state,
  onHide,
  onSelectGuideAction,
}: {
  state: CockpitState;
  onHide: () => void;
  onSelectGuideAction: (action: NathinGuideAction) => void;
}) {
  const queue = useMemo(() => buildNathinGuideQueue(state), [state]);
  const [stepOffset, setStepOffset] = useState(0);

  useEffect(() => {
    if (stepOffset >= queue.length) {
      setStepOffset(0);
    }
  }, [queue.length, stepOffset]);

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

  const handleOpenCurrent = () => {
    onSelectGuideAction(current);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleOpenCurrent}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpenCurrent();
        }
      }}
      className={`mb-5 flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 shadow-xs transition active:scale-[0.995] ${style.card}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <div className="shrink-0 rounded-lg bg-white/90 p-1 shadow-xs dark:bg-slate-800">
          <NathinMascotSvg className="h-10 w-10" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-stone-600 dark:text-slate-300">
              <Sparkles className="h-3 w-3 text-amber-600 dark:text-amber-400" />
              Nathin · Cockpit-Guide
            </span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${style.badge}`}>
              {current.badgeLabel}
            </span>
            <span className="font-mono text-[11px] font-semibold text-stone-500 dark:text-slate-400">
              Punkt {safeIndex + 1} von {queue.length}
            </span>
          </div>
          <p className="mt-0.5 text-sm font-semibold text-ink dark:text-slate-100">
            {current.message}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${style.cta}`}
        >
          <span>{current.ctaLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </span>

        {queue.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setStepOffset((prev) => (prev + 1) % queue.length);
            }}
            title="Zum nächsten offenen Punkt springen"
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Nächster</span>
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onHide();
          }}
          title="Nathin ausblenden (unter Einstellungen wieder einblendbar)"
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-xs text-stone-500 transition hover:bg-black/5 hover:text-stone-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-200"
        >
          <EyeOff className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
