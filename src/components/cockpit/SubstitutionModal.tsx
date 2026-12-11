import { useMemo, useState } from 'react';
import { Copy, Printer, ShieldAlert, X } from 'lucide-react';
import type { CockpitState } from '../../types/cockpit';
import { generateSubstitutionBriefing } from '../../services/substitution/briefingGenerator';
import { getNextSchoolDay } from '../../utils/swissDate';

export function SubstitutionModal({
  open,
  state,
  onClose,
  onShowToast,
}: {
  open: boolean;
  state: CockpitState;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}) {
  const nextSchoolDay = getNextSchoolDay(state.meta.activeDemoDate);
  const [targetDate, setTargetDate] = useState(nextSchoolDay.date);
  const [recipient, setRecipient] = useState('Sabina Bajic / Stellvertretung');
  const [extraNote, setExtraNote] = useState('');

  const briefing = useMemo(
    () =>
      generateSubstitutionBriefing({
        state,
        targetDate,
        recipient,
        extraNote,
      }),
    [state, targetDate, recipient, extraNote]
  );

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(briefing.plainText);
      onShowToast('Stellvertretungs-Briefing in die Zwischenablage kopiert.');
    } catch {
      onShowToast('Text markieren und mit Ctrl/Cmd+C kopieren.');
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stv-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="rounded-lg bg-red-100 p-2 text-red-700 dark:bg-red-950 dark:text-red-300">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="stv-modal-title"
                className="font-display text-lg font-bold text-ink dark:text-white"
              >
                1-Klick-Stellvertretungs-Briefing («Ich falle morgen aus»)
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Automatisch aus Planungsstand, Stundenplan & 60_STELLVERTRETUNG zusammengestellt.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Stellvertretungs-Briefing schliessen"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Empfänger, Datum & persönliche Notiz */}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
              Ausfall-Tag
            </label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full rounded-lg border border-stone-200 bg-paper px-3 py-1.5 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
              Empfänger/in
            </label>
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              className="w-full rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
              Zusatznotiz (optional)
            </label>
            <input
              type="text"
              value={extraNote}
              onChange={(e) => setExtraNote(e.target.value)}
              placeholder="z. B. Schlüssel im Fach 12..."
              className="w-full rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        {/* Fertiges Briefing */}
        <div className="mt-4 rounded-xl border border-stone-200 bg-paper p-4 dark:border-slate-700 dark:bg-slate-950">
          <pre className="max-h-80 overflow-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-ink dark:text-slate-100">
            {briefing.plainText}
          </pre>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-4 dark:border-slate-800">
          <span className="text-xs text-stone-500 dark:text-slate-400">
            {briefing.lessons.length} Lektion(en) · Direkt über Klapp / E-Mail versendbar
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
            >
              <Copy className="h-3.5 w-3.5" />
              Briefing kopieren
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <Printer className="h-3.5 w-3.5" />
              Drucken / PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
