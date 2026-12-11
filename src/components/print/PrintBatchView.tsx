import { useState } from 'react';
import { Check, Eye, Plus, Printer } from 'lucide-react';
import type { CockpitState, NavTabId, PrintJob, SubjectId } from '../../types/cockpit';
import { SUBJECT_LIST } from '../../data/constants';
import { SubjectBadge } from '../common/SubjectBadge';

export function PrintBatchView({
  state,
  onTogglePrintJob,
  onAddPrintJob,
  onOpenWochenblattPreview,
  onShowToast,
}: {
  state: CockpitState;
  onTogglePrintJob: (jobId: string) => void;
  onAddPrintJob: (job: Omit<PrintJob, 'id' | 'done' | 'tonerMode'>) => void;
  onOpenWochenblattPreview: (weekNumber: number, tab: NavTabId) => void;
  onShowToast: (msg: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [copies, setCopies] = useState(21);
  const [subject, setSubject] = useState<SubjectId | ''>('');

  const doneCount = state.printJobs.filter((j) => j.done).length;
  const totalCount = state.printJobs.length;
  const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 100;

  const handlePreview = (job: PrintJob) => {
    if (job.previewType === 'wochenblatt') {
      onOpenWochenblattPreview(job.weekNumber, 'studio');
      return;
    }
    if (job.previewUrl && !job.previewUrl.startsWith('#')) {
      window.open(job.previewUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    onShowToast(
      `Vorschau «${job.title}» (${job.audienceLabel} · S/W Toner-Spar): Im Live-Modus öffnet sich hier direkt die Google-Drive-Vorschau.`
    );
  };

  const handlePrintPdf = (job: PrintJob) => {
    if (job.previewType === 'wochenblatt') {
      onOpenWochenblattPreview(job.weekNumber, 'studio');
      setTimeout(() => window.print(), 250);
      return;
    }
    const docId = state.sync.fileRegistry.wochenblatt?.fileId;
    if (state.meta.mode === 'live' && job.driveFileId) {
      window.open(
        `https://docs.google.com/document/d/${job.driveFileId}/export?format=pdf`,
        '_blank',
        'noopener,noreferrer'
      );
      return;
    }
    if (state.meta.mode === 'live' && docId && job.category === 'wochenblatt') {
      window.open(
        `https://docs.google.com/document/d/${docId}/export?format=pdf`,
        '_blank',
        'noopener,noreferrer'
      );
      return;
    }
    onShowToast(`PDF-Druckauftrag für «${job.title}» (${job.copies}× S/W) vorbereitet.`);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddPrintJob({
      title: title.trim(),
      copies,
      audienceLabel:
        copies === 21
          ? '21× ganze Klasse'
          : copies === 11
            ? '11× Halbklasse'
            : `${copies}× Exemplar(e)`,
      category: 'arbeitsblatt',
      subject: subject || undefined,
      weekNumber: state.meta.currentWeekNumber + 1,
      previewType: 'summary',
    });
    setTitle('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-ink dark:text-white">
            Sonntagabend-Druck-Batch («5-Minuten-Druckstation»)
          </h1>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Alle Kopien für die kommende Woche gebündelt im S/W-Toner-Spar-Modus.
          </p>
        </div>
        <div className="paper-card rounded-xl px-4 py-2 text-right">
          <div className="font-mono text-sm font-bold text-ink dark:text-white">
            {doneCount} / {totalCount} gedruckt
          </div>
          <div className="mt-1 h-1.5 w-32 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {doneCount === totalCount && totalCount > 0 && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          Druck-Batch komplett erledigt – alle Kopien für die Schulwoche liegen bereit.
        </div>
      )}

      <div className="space-y-3">
        {state.printJobs.map((job) => (
          <div
            key={job.id}
            className={`paper-card flex flex-wrap items-center justify-between gap-4 rounded-xl p-4 transition ${
              job.done ? 'opacity-70' : ''
            }`}
          >
            <div className="flex items-start gap-3.5">
              {/* Grosse Abhak-Box */}
              <button
                type="button"
                onClick={() => onTogglePrintJob(job.id)}
                aria-label={`${job.title} als gedruckt abhaken`}
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 transition active:scale-90 ${
                  job.done
                    ? 'animate-check-pop border-emerald-600 bg-emerald-600 text-white'
                    : 'border-stone-300 bg-white text-transparent hover:border-stone-500 dark:border-slate-600 dark:bg-slate-800'
                }`}
              >
                <Check className="h-5 w-5 stroke-[2.5]" />
              </button>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-stone-900 px-2 py-0.5 font-mono text-xs font-semibold text-white dark:bg-slate-700">
                    {job.audienceLabel}
                  </span>
                  <span className="rounded-md border border-stone-300 bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    S/W Toner-Spar
                  </span>
                  {job.subject && <SubjectBadge subject={job.subject} />}
                </div>
                <h2
                  className={`font-display text-sm font-bold sm:text-base ${
                    job.done
                      ? 'text-stone-500 line-through dark:text-slate-400'
                      : 'text-ink dark:text-white'
                  }`}
                >
                  {job.title}
                </h2>
                {job.notes && (
                  <p className="text-xs text-stone-500 dark:text-slate-400">
                    {job.notes}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handlePreview(job)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-ink transition hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Eye className="h-3.5 w-3.5" />
                Vorschau öffnen
              </button>
              <button
                type="button"
                onClick={() => handlePrintPdf(job)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
              >
                <Printer className="h-3.5 w-3.5" />
                Als PDF drucken
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Zusätzlichen Druckauftrag hinzufügen */}
      <form onSubmit={handleAdd} className="paper-card rounded-xl p-4">
        <h2 className="font-display mb-3 text-sm font-bold text-ink dark:text-white">
          Eigenen Druckauftrag zum Batch hinzufügen
        </h2>
        <div className="flex flex-wrap gap-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Dokumenttitel (z. B. Zusatzblatt Wärmeleitung)"
            className="min-w-[220px] flex-1 rounded-lg border border-stone-200 bg-paper px-3 py-2 text-sm text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <select
            value={copies}
            onChange={(e) => setCopies(Number(e.target.value))}
            className="rounded-lg border border-stone-200 bg-paper px-3 py-2 font-mono text-sm text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value={21}>21× Ganze Klasse</option>
            <option value={11}>11× Halbklasse</option>
            <option value={10}>10× Holschuld-Ablage</option>
            <option value={2}>2× Lösungstisch</option>
            <option value={1}>1× Lehrperson</option>
          </select>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value as SubjectId | '')}
            className="rounded-lg border border-stone-200 bg-paper px-3 py-2 text-sm text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
          >
            <Plus className="h-4 w-4" />
            Hinzufügen
          </button>
        </div>
      </form>
    </div>
  );
}
