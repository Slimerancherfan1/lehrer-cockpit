import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  PlayCircle,
  Printer,
  Settings,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import type { CockpitState, NavTabId } from '../../types/cockpit';
import { auditGrobplanung } from '../../services/planning/planningAudit';
import {
  buildNathinGuideQueue,
  type NathinGuideAction,
  type NathinGuidePriority,
} from '../../services/guide/nathinGuide';
import { isTaskOverdue } from '../../utils/swissDate';
import { NathinMascotSvg } from './NathinBanner';

interface NavItem {
  id: NavTabId;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
  badgeAlert?: boolean;
}

const SIDEBAR_PRIORITY_STYLES: Record<
  NathinGuidePriority,
  { badge: string; dot: string }
> = {
  critical: { badge: 'bg-red-600 text-white', dot: 'bg-red-500' },
  high: { badge: 'bg-amber-600 text-white', dot: 'bg-amber-500' },
  medium: { badge: 'bg-sky-700 text-white', dot: 'bg-sky-500' },
  low: { badge: 'bg-stone-700 text-white', dot: 'bg-stone-400' },
};

export function Sidebar({
  activeTab,
  onSelect,
  onOpenSubstitution,
  onSelectGuideAction,
  onToggleNathin,
  state,
}: {
  activeTab: NavTabId;
  onSelect: (tab: NavTabId) => void;
  onOpenSubstitution: () => void;
  onSelectGuideAction: (action: NathinGuideAction) => void;
  onToggleNathin: () => void;
  state: CockpitState;
}) {
  const [nathinOpen, setNathinOpen] = useState(false);

  const nathinQueue = useMemo(() => buildNathinGuideQueue(state), [state]);
  const topNathinPriority: NathinGuidePriority = nathinQueue[0]?.priority ?? 'low';

  const overdueCount = state.pendingTasks.filter((t) =>
    isTaskOverdue(t.dueDate, state.meta.activeDemoDate, t.status)
  ).length;
  const openPendenzen = state.pendingTasks.filter((t) => t.status !== 'done').length;
  const openPrint = state.printJobs.filter((j) => !j.done).length;
  const openMakeups = state.exams.reduce(
    (sum, ex) => sum + ex.absences.filter((a) => a.status !== 'completed').length,
    0
  );
  const openSabina = state.sabinaHandovers.filter((h) => !h.done).length;
  const openFeinplanungen = auditGrobplanung(state).unreviewedUpcomingLessons.length;

  const dailyItems: NavItem[] = [
    {
      id: 'cockpit',
      label: 'Start-Cockpit',
      icon: LayoutDashboard,
      badge: state.proposals.length > 0 ? state.proposals.length : undefined,
    },
    {
      id: 'live',
      label: 'Live-Modus',
      icon: PlayCircle,
    },
    {
      id: 'planung',
      label: 'Planungs-Check',
      icon: ListChecks,
      badge: openFeinplanungen > 0 ? openFeinplanungen : undefined,
    },
    {
      id: 'pendenzen',
      label: 'Pendenzen-Radar',
      icon: ClipboardList,
      badge: openPendenzen > 0 ? openPendenzen : undefined,
      badgeAlert: overdueCount > 0,
    },
    {
      id: 'druckbatch',
      label: 'Druck-Batch',
      icon: Printer,
      badge: openPrint > 0 ? openPrint : undefined,
    },
    {
      id: 'freitagscheck',
      label: 'Freitags-Check',
      icon: CalendarCheck,
    },
  ];

  const systemItems: NavItem[] = [
    {
      id: 'studio',
      label: 'Wochenblatt & Regeln',
      icon: FileText,
    },
    {
      id: 'pruefungen',
      label: 'Prüfungs-Radar',
      icon: GraduationCap,
      badge: openMakeups > 0 ? openMakeups : undefined,
      badgeAlert: openMakeups > 0,
    },
    {
      id: 'noten',
      label: 'Notenrechner (1–6)',
      icon: Calculator,
    },
    {
      id: 'hub',
      label: 'Sabina & HA-Hub',
      icon: Users,
      badge: openSabina > 0 ? openSabina : undefined,
    },
    {
      id: 'einstellungen',
      label: 'Drive & Push',
      icon: Settings,
      badge: state.sync.conflicts.length > 0 ? state.sync.conflicts.length : undefined,
      badgeAlert: state.sync.conflicts.length > 0,
    },
  ];

  const xpInLevel = state.gamification.xp % 150;
  const levelPct = Math.round((xpInLevel / 150) * 100);

  const renderGroup = (title: string, items: NavItem[]) => (
    <div className="space-y-1">
      <p className="px-3 pt-2 text-[11px] font-bold uppercase tracking-wider text-stone-400 dark:text-slate-500">
        {title}
      </p>
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
              active
                ? 'bg-stone-900 text-white dark:bg-slate-800 dark:text-white'
                : 'text-stone-700 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800/60'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            {item.badge !== undefined && (
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                  item.badgeAlert
                    ? 'bg-red-600 text-white'
                    : active
                      ? 'bg-white/20 text-white'
                      : 'bg-stone-200 text-stone-700 dark:bg-slate-700 dark:text-slate-200'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <aside className="no-print hidden w-64 shrink-0 flex-col justify-between overflow-y-auto border-r border-stone-200 bg-white px-3.5 py-5 dark:border-slate-800 dark:bg-slate-900 lg:flex">
      <div className="min-h-0">
        <div className="mb-4 px-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-stone-900 text-sm font-bold text-white dark:bg-amber-500 dark:text-stone-950">
              5K
            </div>
            <div>
              <p className="font-display text-sm font-bold leading-tight text-ink dark:text-white">
                Unterrichts-Selbstläufer
              </p>
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Plänke · 5. Klasse ({state.meta.studentCount} SuS)
              </p>
            </div>
          </div>
        </div>

        {/* Aufklappbares Nathin-Guide Menü direkt in der Sidebar */}
        <div className="mb-3 rounded-xl border border-stone-200 bg-paper/80 dark:border-slate-800 dark:bg-slate-950/70">
          <button
            type="button"
            onClick={() => setNathinOpen((o) => !o)}
            aria-expanded={nathinOpen}
            className="flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left transition hover:bg-stone-100/80 dark:hover:bg-slate-800/60 rounded-xl"
          >
            <div className="flex min-w-0 items-center gap-2">
              <div className="shrink-0 rounded-md bg-white p-0.5 shadow-xs dark:bg-slate-800">
                <NathinMascotSvg className="h-7 w-7" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold leading-tight text-ink dark:text-white">
                  Nathin-Guide
                </p>
                <p className="truncate text-[11px] text-stone-500 dark:text-slate-400">
                  {nathinQueue.length === 0
                    ? 'Alles im grünen Bereich'
                    : `#1: ${nathinQueue[0].badgeLabel}`}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {nathinQueue.length === 0 ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none ${SIDEBAR_PRIORITY_STYLES[topNathinPriority].badge}`}
                >
                  {nathinQueue.length}
                </span>
              )}
              <ChevronDown
                className={`h-3.5 w-3.5 text-stone-400 transition-transform ${
                  nathinOpen ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {nathinOpen && (
            <div className="border-t border-stone-200 dark:border-slate-800">
              {nathinQueue.length === 0 ? (
                <p className="px-3 py-2.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  Alle Pendenzen, Prüfungs-Checks und Feinplanungen stehen auf grün.
                </p>
              ) : (
                <div className="max-h-60 divide-y divide-stone-200/70 overflow-y-auto dark:divide-slate-800">
                  {nathinQueue.map((item, idx) => {
                    const pStyle = SIDEBAR_PRIORITY_STYLES[item.priority];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectGuideAction(item);
                          setNathinOpen(false);
                        }}
                        className="flex w-full items-start gap-2 px-2.5 py-2 text-left transition hover:bg-white dark:hover:bg-slate-800/80"
                      >
                        <span className="mt-0.5 shrink-0 font-mono text-[10px] font-bold text-stone-400 dark:text-slate-500">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${pStyle.dot}`}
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
              )}

              <div className="border-t border-stone-200 px-2.5 py-1.5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onToggleNathin}
                  className="w-full rounded-md px-2 py-1 text-center text-[11px] font-medium text-stone-600 transition hover:bg-stone-200/70 hover:text-ink dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  {state.meta.showNathin
                    ? 'Banner oben ausblenden'
                    : 'Banner oben einblenden'}
                </button>
              </div>
            </div>
          )}
        </div>

        <nav className="space-y-3" aria-label="Hauptnavigation">
          {renderGroup('Alltag & Unterricht', dailyItems)}
          {renderGroup('Planung & System', systemItems)}
        </nav>

        <button
          type="button"
          onClick={onOpenSubstitution}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-900 transition hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          Ich falle morgen aus
        </button>
      </div>

      {/* Kompakte Level & Streak-Box unten links */}
      <div className="mt-5 rounded-xl border border-stone-200 bg-paper p-3.5 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-center justify-between text-xs font-semibold text-ink dark:text-slate-200">
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            Level {state.gamification.level}
          </span>
          <span className="font-mono text-stone-500 dark:text-slate-400">
            {state.gamification.xp} XP
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-amber-600 transition-all duration-300 dark:bg-amber-500"
            style={{ width: `${levelPct}%` }}
          />
        </div>
        <div className="mt-2.5 flex items-center justify-between text-xs text-stone-500 dark:text-slate-400">
          <span>Wochen-Streak</span>
          <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
            {state.gamification.streakWeeks} Wochen
          </span>
        </div>
      </div>
    </aside>
  );
}
