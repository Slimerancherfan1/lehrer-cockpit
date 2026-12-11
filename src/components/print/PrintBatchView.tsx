import { useEffect, useMemo, useState } from 'react';
import { Calendar, Check, Coins, Eye, Link2, Plus, Printer, Sparkles } from 'lucide-react';
import type { CockpitState, NavTabId, PrintJob, SubjectId } from '../../types/cockpit';
import { SUBJECT_LIST } from '../../data/constants';
import { computeWorldBonuses } from '../../services/gamification/gamificationEngine';
import {
  classifyPrintJobSchedule,
  getNextPrintMondayWindow,
  type PrintJobScheduleClassification,
} from '../../services/print/printSync';
import {
  formatSwissDateShort,
  formatSwissWeekdayDate,
  getIsoWeekNumber,
} from '../../utils/swissDate';
import { SubjectBadge } from '../common/SubjectBadge';

interface ClassifiedPrintJob {
  job: PrintJob;
  schedule: PrintJobScheduleClassification;
}

export function PrintBatchView({
  state,
  focusedPrintJobId,
  onClearFocus,
  onTogglePrintJob,
  onAddPrintJob,
  onOpenWochenblattPreview,
  onShowToast,
}: {
  state: CockpitState;
  focusedPrintJobId?: string | null;
  onClearFocus?: () => void;
  onTogglePrintJob: (jobId: string) => void;
  onAddPrintJob: (job: Omit<PrintJob, 'id' | 'done' | 'tonerMode'>) => void;
  onOpenWochenblattPreview: (weekNumber: number, tab: NavTabId) => void;
  onShowToast: (msg: string) => void;
}) {
  const activeDate = state.meta.activeDemoDate;
  const printWindow = useMemo(
    () => getNextPrintMondayWindow(activeDate),
    [activeDate]
  );

  const [title, setTitle] = useState('');
  const [copies, setCopies] = useState(21);
  const [subject, setSubject] = useState<SubjectId | ''>('');
  const [dueDate, setDueDate] = useState(printWindow.fridayDate);

  useEffect(() => {
    setDueDate(printWindow.fridayDate);
  }, [printWindow.fridayDate]);

  useEffect(() => {
    if (!focusedPrintJobId) return;
    const timer = window.setTimeout(() => {
      const el = document.querySelector(`[data-print-id="${focusedPrintJobId}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [focusedPrintJobId]);

  const doneCount = state.printJobs.filter((j) => j.done).length;
  const totalCount = state.printJobs.length;
  const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 100;
  const bonuses = useMemo(
    () => computeWorldBonuses(state.gamification.buildings),
    [state.gamification.buildings]
  );
  const printBounty = Math.round(25 * (1 + bonuses.printBonusPct / 100));
  const batchBonus = Math.round(100 * (1 + bonuses.printBonusPct / 100));

  const groupedSections = useMemo(() => {
    const classified: ClassifiedPrintJob[] = state.printJobs.map((job) => ({
      job,
      schedule: classifyPrintJobSchedule(job, activeDate, state.weeks),
    }));

    const sortItems = (a: ClassifiedPrintJob, b: ClassifiedPrintJob) => {
      if (a.job.done !== b.job.done) return a.job.done ? 1 : -1;
      const dateA = a.schedule.targetDate || '9999-12-31';
      const dateB = b.schedule.targetDate || '9999-12-31';
      return dateA.localeCompare(dateB);
    };

    const urgent = classified
      .filter((c) => c.schedule.bucket === 'urgent')
      .sort(sortItems);
    const nextMonday = classified
      .filter((c) => c.schedule.bucket === 'next_monday')
      .sort(sortItems);
    const later = classified
      .filter((c) => c.schedule.bucket === 'later')
      .sort(sortItems);

    return [
      {
        id: 'urgent' as const,
        title: 'Dringend / Vor dem nächsten Druck-Montag',
        subtitle: 'Muss vor oder spätestens am Montagmorgen bereitliegen (Freitags keine Druckzeit).',
        tone: 'urgent' as const,
        items: urgent,
      },
      {
        id: 'next_monday' as const,
        title: `Druckfenster ${printWindow.label} (${printWindow.coversLabel})`,
        subtitle: 'Am Montag gebündelt drucken für Freitag dieser Woche & den darauffolgenden Montag.',
        tone: 'primary' as const,
        items: nextMonday,
      },
      {
        id: 'later' as const,
        title: 'Spätere Druck-Montage',
        subtitle: 'Bereits vorgemerkt für kommende Wochen.',
        tone: 'later' as const,
        items: later,
      },
    ].filter((sec) => sec.items.length > 0);
  }, [state.printJobs, state.weeks, activeDate, printWindow]);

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
    const effectiveDueDate = dueDate || printWindow.fridayDate;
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
      weekNumber: getIsoWeekNumber(effectiveDueDate),
      dueDate: effectiveDueDate,
      previewType: 'summary',
    });
    setTitle('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-ink dark:text-white">
            Montags-Druck-Batch («5-Minuten-Druckstation»)
          </h1>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Montags druckst du für Freitag &amp; den nächsten Montag (Freitags keine Druckzeit). Druck-/Kopier-Pendenzen erscheinen hier automatisch · S/W Toner-Spar.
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

      {/* Motivierende Druck-Loot-Leiste */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/75 px-4 py-2.5 text-xs dark:border-amber-800/50 dark:bg-amber-950/30">
        <span className="flex items-center gap-2 font-semibold text-amber-950 dark:text-amber-200">
          <Coins className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <span>
            Jeder abgehakte Druckauftrag bringt <strong>+{printBounty} 🪙</strong>
            {bonuses.printBonusPct > 0 ? ` (inkl. +${bonuses.printBonusPct}% Druck-Schmiede-Bonus!)` : ''}
          </span>
        </span>
        <span className="font-mono text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
          Komplett-Bonus: +{batchBonus} 🪙 · +1 ✨
        </span>
      </div>

      <div className="space-y-5">
        {groupedSections.map((section) => (
          <section key={section.id} className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-0.5">
              <div>
                <h2
                  className={`font-display text-sm font-bold ${
                    section.tone === 'urgent'
                      ? 'text-red-800 dark:text-red-300'
                      : 'text-ink dark:text-white'
                  }`}
                >
                  {section.title} ({section.items.filter((i) => !i.job.done).length} offen)
                </h2>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  {section.subtitle}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {section.items.map(({ job, schedule }) => {
                const isFocused = focusedPrintJobId === job.id;
                return (
                  <div
                    key={job.id}
                    data-print-id={job.id}
                    className={`paper-card flex flex-wrap items-center justify-between gap-4 rounded-xl p-4 transition ${
                      job.done ? 'opacity-70' : ''
                    } ${
                      isFocused
                        ? 'ring-2 ring-amber-500/60 border-amber-500 dark:border-amber-400'
                        : ''
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      {/* Grosse Abhak-Box */}
                      <button
                        type="button"
                        onClick={() => {
                          onTogglePrintJob(job.id);
                          if (isFocused) onClearFocus?.();
                        }}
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
                          {isFocused && (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-600 px-2 py-0.5 text-[11px] font-bold text-white">
                              <Sparkles className="h-3 w-3" />
                              Von Nathin markiert
                            </span>
                          )}
                          <span className="rounded-md bg-stone-900 px-2 py-0.5 font-mono text-xs font-semibold text-white dark:bg-slate-700">
                            {job.audienceLabel}
                          </span>
                          <span className="rounded-md border border-stone-300 bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            S/W Toner-Spar
                          </span>
                          {job.subject && <SubjectBadge subject={job.subject} />}
                          {schedule.targetDate && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] font-medium ${
                                schedule.bucket === 'urgent' && !job.done
                                  ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                                  : 'bg-stone-100 text-stone-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              <Calendar className="h-3 w-3" />
                              Einsatz: {formatSwissWeekdayDate(schedule.targetDate)}
                            </span>
                          )}
                          {schedule.bucket === 'later' && schedule.plannedPrintMonday && (
                            <span className="rounded-md bg-sky-50 px-2 py-0.5 font-mono text-[11px] font-medium text-sky-800 dark:bg-sky-950/50 dark:text-sky-300">
                              Druck-Mo: {formatSwissDateShort(schedule.plannedPrintMonday)}
                            </span>
                          )}
                          {job.linkedTaskId && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
                              <Link2 className="h-3 w-3" />
                              Aus Pendenzen
                            </span>
                          )}
                          {!job.done && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                              +{printBounty} 🪙
                            </span>
                          )}
                        </div>
                        <h3
                          className={`font-display text-sm font-bold sm:text-base ${
                            job.done
                              ? 'text-stone-500 line-through dark:text-slate-400'
                              : 'text-ink dark:text-white'
                          }`}
                        >
                          {job.title}
                        </h3>
                        {(job.notes || (schedule.bucket === 'urgent' && !job.done)) && (
                          <p className="text-xs text-stone-500 dark:text-slate-400">
                            {schedule.bucket === 'urgent' && !job.done
                              ? `${schedule.urgencyNote}${job.notes ? ` · ${job.notes}` : ''}`
                              : job.notes}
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
                );
              })}
            </div>
          </section>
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
            placeholder="Dokumenttitel (z. B. Verben Lernzielkontrolle)"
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
          <label className="flex items-center gap-1.5 rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <span>Einsatz:</span>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              aria-label="Einsatzdatum im Unterricht"
              className="bg-transparent font-mono text-xs text-ink focus:outline-none dark:text-white"
            />
          </label>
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
