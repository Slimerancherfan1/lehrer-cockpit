import {
  Calculator,
  CalendarCheck,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  PlayCircle,
  Printer,
  Settings,
  Sprout,
  Users,
} from 'lucide-react';
import type { NavTabId } from '../../types/cockpit';

const MOBILE_ITEMS: Array<{
  id: NavTabId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'cockpit', label: 'Cockpit', icon: LayoutDashboard },
  { id: 'live', label: 'Live', icon: PlayCircle },
  { id: 'planung', label: 'Planung', icon: ListChecks },
  { id: 'pendenzen', label: 'Pendenzen', icon: ClipboardList },
  { id: 'druckbatch', label: 'Drucken', icon: Printer },
  { id: 'studio', label: 'Studio', icon: FileText },
  { id: 'pruefungen', label: 'Prüfungen', icon: GraduationCap },
  { id: 'noten', label: 'Noten', icon: Calculator },
  { id: 'hub', label: 'Sabina', icon: Users },
  { id: 'freitagscheck', label: 'Check', icon: CalendarCheck },
  { id: 'welt', label: 'Welt', icon: Sprout },
  { id: 'einstellungen', label: 'Drive', icon: Settings },
];

export function MobileNav({
  activeTab,
  onSelect,
}: {
  activeTab: NavTabId;
  onSelect: (tab: NavTabId) => void;
}) {
  return (
    <nav
      className="no-print fixed inset-x-0 bottom-0 z-30 flex border-t border-stone-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 lg:hidden"
      aria-label="Mobile Navigation"
    >
      <div className="flex w-full items-center gap-1 overflow-x-auto px-2 py-1.5">
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`flex shrink-0 flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition ${
                active
                  ? 'bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950'
                  : 'text-stone-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
