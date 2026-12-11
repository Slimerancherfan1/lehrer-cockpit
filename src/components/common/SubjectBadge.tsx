import { SUBJECTS } from '../../data/constants';
import type { HalfClass, LessonStatus, SubjectId } from '../../types/cockpit';

export function SubjectBadge({
  subject,
  halfClass,
}: {
  subject: SubjectId;
  halfClass?: HalfClass;
}) {
  const meta = SUBJECTS[subject];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${meta.accentBg} ${meta.accentText} ${meta.accentBorder}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.accentDot}`} />
      {meta.name}
      {halfClass && halfClass !== 'ALL' && (
        <span className="font-mono text-[11px] opacity-85">
          · {halfClass === 'HK_A' ? 'HK A' : 'HK B'}
        </span>
      )}
    </span>
  );
}

export function StatusPill({
  status,
  onClick,
  size = 'sm',
}: {
  status: LessonStatus;
  onClick?: () => void;
  size?: 'sm' | 'md';
}) {
  const config: Record<
    LessonStatus,
    { label: string; icon: string; cls: string }
  > = {
    done: {
      label: 'Erledigt',
      icon: '✅',
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
    },
    partial: {
      label: 'Teilweise',
      icon: '⏳',
      cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
    },
    open: {
      label: 'Offen',
      icon: '⭕',
      cls: 'bg-stone-100 text-stone-700 border-stone-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    },
  };

  const c = config[status];
  const pad = size === 'md' ? 'px-3 py-1.5 text-xs' : 'px-2 py-0.5 text-xs';

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 rounded-md border font-medium transition hover:opacity-85 active:scale-95 ${pad} ${c.cls}`}
      >
        <span>{c.icon}</span>
        <span>{c.label}</span>
      </button>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium ${pad} ${c.cls}`}
    >
      <span>{c.icon}</span>
      <span>{c.label}</span>
    </span>
  );
}
