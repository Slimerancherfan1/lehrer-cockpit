import { useEffect, useState } from 'react';
import { AlertCircle, Plus, Printer, Sparkles, Trash2 } from 'lucide-react';
import { PENDING_CATEGORIES, SUBJECT_LIST } from '../../data/constants';
import type { CockpitState, NavTabId, PendingCategory, SubjectId } from '../../types/cockpit';
import { isPrintRelatedTask } from '../../services/print/printSync';
import { formatSwissDate, isTaskOverdue } from '../../utils/swissDate';
import { StatusPill, SubjectBadge } from '../common/SubjectBadge';

export function PendenzenView({
  state,
  focusedTaskId,
  onClearFocus,
  onToggleStatus,
  onAddTask,
  onDeleteTask,
  onNavigate,
}: {
  state: CockpitState;
  focusedTaskId?: string | null;
  onClearFocus?: () => void;
  onToggleStatus: (taskId: string) => void;
  onAddTask: (task: {
    title: string;
    category: PendingCategory;
    dueDate: string;
    subject?: SubjectId;
    notes?: string;
  }) => void;
  onDeleteTask: (taskId: string) => void;
  onNavigate?: (tab: NavTabId) => void;
}) {
  const [categoryFilter, setCategoryFilter] = useState<PendingCategory | 'ALL'>('ALL');
  const [showDone, setShowDone] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<PendingCategory>('drucken');
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [newDueDate, setNewDueDate] = useState(state.meta.activeDemoDate);
  const [newSubject, setNewSubject] = useState<SubjectId | ''>('');

  useEffect(() => {
    if (!focusedTaskId) return;
    setCategoryFilter('ALL');
    const timer = window.setTimeout(() => {
      const el = document.querySelector(`[data-task-id="${focusedTaskId}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [focusedTaskId]);

  const activeDate = state.meta.activeDemoDate;

  const filtered = state.pendingTasks.filter((t) => {
    if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
    if (!showDone && t.status === 'done') return false;
    return true;
  });

  // Strikte Nachfass-Regel: Überfällige Aufgaben stehen IMMER ganz oben!
  const overdueTasks = filtered
    .filter((t) => isTaskOverdue(t.dueDate, activeDate, t.status))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const upcomingOrDoneTasks = filtered
    .filter((t) => !isTaskOverdue(t.dueDate, activeDate, t.status))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddTask({
      title: newTitle.trim(),
      category: newCategory,
      dueDate: newDueDate,
      subject: newSubject || undefined,
    });
    setNewTitle('');
    setCategoryTouched(false);
  };

  const willSyncToPrintBatch =
    newCategory === 'drucken' ||
    isPrintRelatedTask({ category: newCategory, title: newTitle });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-ink dark:text-white">
            Pendenzen-Radar (Strikte Nachfass-Regel)
          </h1>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Keine Aufgabe verschwindet nach Ablauf des Datums. Nicht Abgehaktes wandert automatisch nach oben.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={showDone}
            onChange={(e) => setShowDone(e.target.checked)}
            className="h-4 w-4 rounded border-stone-300 accent-stone-900"
          />
          Erledigte anzeigen
        </label>
      </div>

      {/* Kategorie-Filter */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setCategoryFilter('ALL')}
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
            categoryFilter === 'ALL'
              ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
              : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          Alle Bereiche
        </button>
        {(Object.keys(PENDING_CATEGORIES) as PendingCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              categoryFilter === cat
                ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {PENDING_CATEGORIES[cat].label}
          </button>
        ))}
      </div>

      {/* Sektion 1: Überfällig / Nachfassen */}
      {overdueTasks.length > 0 && (
        <section className="space-y-2.5 rounded-xl border border-red-300 bg-red-50/70 p-4 dark:border-red-900/70 dark:bg-red-950/30">
          <h2 className="font-display flex items-center gap-2 text-sm font-bold text-red-900 dark:text-red-200">
            <AlertCircle className="h-4 w-4" />
            Überfällig / Nachfassen ({overdueTasks.length})
          </h2>
          <div className="space-y-2">
            {overdueTasks.map((task) => {
              const isFocused = focusedTaskId === task.id;
              return (
              <div
                key={task.id}
                data-task-id={task.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-white p-3 dark:bg-slate-900 ${
                  isFocused
                    ? 'border-red-600 ring-2 ring-red-500/40 dark:border-amber-400 dark:ring-amber-400/30'
                    : 'border-red-200 dark:border-red-900/60'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {isFocused && (
                      <span className="inline-flex items-center gap-1 rounded bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">
                        <Sparkles className="h-3 w-3" />
                        Von Nathin markiert
                      </span>
                    )}
                    <span className="rounded bg-red-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-red-800 dark:bg-red-950 dark:text-red-300">
                      Fällig: {formatSwissDate(task.dueDate)}
                    </span>
                    <span className="rounded bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700 dark:bg-slate-800 dark:text-slate-300">
                      {PENDING_CATEGORIES[task.category].label}
                    </span>
                    {task.subject && <SubjectBadge subject={task.subject} />}
                    {isPrintRelatedTask(task) && onNavigate && (
                      <button
                        type="button"
                        onClick={() => onNavigate('druckbatch')}
                        className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 transition hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300"
                      >
                        <Printer className="h-3 w-3" />
                        Im Druck-Batch →
                      </button>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-ink dark:text-white">
                    {task.title}
                  </p>
                  {task.notes && (
                    <p className="text-xs text-stone-500 dark:text-slate-400">
                      {task.notes}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill
                    status={task.status}
                    size="md"
                    onClick={() => {
                      onToggleStatus(task.id);
                      if (isFocused) onClearFocus?.();
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label="Pendenz löschen"
                    className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-red-600 dark:hover:bg-slate-800"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Sektion 2: Aktuelle & geplante Pendenzen */}
      <section className="space-y-2">
        <h2 className="font-display text-sm font-bold text-ink dark:text-white">
          Aktuell & Kommend ({upcomingOrDoneTasks.length})
        </h2>
        {upcomingOrDoneTasks.length === 0 ? (
          <div className="paper-card rounded-xl p-6 text-center text-sm text-stone-500 dark:text-slate-400">
            Keine weiteren Pendenzen in diesem Filter.
          </div>
        ) : (
          upcomingOrDoneTasks.map((task) => (
            <div
              key={task.id}
              className="paper-card flex flex-wrap items-center justify-between gap-3 rounded-xl p-3.5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[11px] font-medium text-stone-700 dark:bg-slate-800 dark:text-slate-300">
                    {formatSwissDate(task.dueDate)}
                  </span>
                  <span className="rounded bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700 dark:bg-slate-800 dark:text-slate-300">
                    {PENDING_CATEGORIES[task.category].label}
                  </span>
                  {task.subject && <SubjectBadge subject={task.subject} />}
                  {isPrintRelatedTask(task) && onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('druckbatch')}
                      className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 transition hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300"
                    >
                      <Printer className="h-3 w-3" />
                      Im Druck-Batch →
                    </button>
                  )}
                </div>
                <p
                  className={`text-sm font-semibold ${
                    task.status === 'done'
                      ? 'text-stone-400 line-through dark:text-slate-500'
                      : 'text-ink dark:text-white'
                  }`}
                >
                  {task.title}
                </p>
                {task.notes && (
                  <p className="text-xs text-stone-500 dark:text-slate-400">
                    {task.notes}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <StatusPill
                  status={task.status}
                  size="md"
                  onClick={() => onToggleStatus(task.id)}
                />
                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  aria-label="Pendenz löschen"
                  className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-red-600 dark:hover:bg-slate-800"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Neue Pendenz hinzufügen */}
      <form onSubmit={handleSubmit} className="paper-card rounded-xl p-4">
        <h2 className="font-display mb-3 text-sm font-bold text-ink dark:text-white">
          Neue Pendenz erfassen
        </h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => {
              const val = e.target.value;
              setNewTitle(val);
              if (
                !categoryTouched &&
                newCategory !== 'drucken' &&
                isPrintRelatedTask({ category: 'material', title: val })
              ) {
                setNewCategory('drucken');
              }
            }}
            placeholder="z. B. Verben Lernzielkontrolle drucken 18.12...."
            className="rounded-lg border border-stone-200 bg-paper px-3 py-2 text-sm text-ink focus:border-stone-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:col-span-2"
          />
          <select
            value={newCategory}
            onChange={(e) => {
              setNewCategory(e.target.value as PendingCategory);
              setCategoryTouched(true);
            }}
            className="rounded-lg border border-stone-200 bg-paper px-3 py-2 text-sm text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {(Object.keys(PENDING_CATEGORIES) as PendingCategory[]).map((c) => (
              <option key={c} value={c}>
                {PENDING_CATEGORIES[c].label}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={newDueDate}
            onChange={(e) => setNewDueDate(e.target.value)}
            className="rounded-lg border border-stone-200 bg-paper px-3 py-2 font-mono text-sm text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <select
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value as SubjectId | '')}
            className="rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="">Fach optional</option>
            {SUBJECT_LIST.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
          >
            <Plus className="h-4 w-4" />
            Pendenz speichern
          </button>
        </div>
        {willSyncToPrintBatch && (
          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">
            <Printer className="h-3.5 w-3.5 shrink-0" />
            <span>
              Wird automatisch im Montags-Druck-Batch eingereiht (Montag drucken für Fr &amp; nächsten Mo).
            </span>
          </p>
        )}
      </form>
    </div>
  );
}
