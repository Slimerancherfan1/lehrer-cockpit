import { AlertTriangle, Copy, Download, RefreshCw, X } from 'lucide-react';
import type { SyncConflict } from '../../types/cockpit';

export function ConflictModal({
  conflict,
  onClose,
  onResolve,
}: {
  conflict: SyncConflict | null;
  onClose: () => void;
  onResolve: (
    conflictId: string,
    strategy: 'use_drive' | 'use_cockpit' | 'create_copy'
  ) => void;
}) {
  if (!conflict) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="conflict-title"
    >
      <div className="w-full max-w-xl rounded-2xl border border-red-300 bg-white p-5 shadow-2xl dark:border-red-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-red-100 p-2 text-red-700 dark:bg-red-950 dark:text-red-300">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="conflict-title"
                className="font-display text-base font-bold text-ink dark:text-white"
              >
                Konfliktschutz: Manuelle Änderung in Google Drive erkannt
              </h2>
              <p className="mt-0.5 font-mono text-xs text-stone-500 dark:text-slate-400">
                Dokument: {conflict.fileName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dialog schliessen"
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100 dark:text-slate-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-xs text-stone-700 dark:text-slate-300">
          Der automatische Schreibvorgang wurde gestoppt, damit keine manuelle Bearbeitung überschrieben wird.
        </p>

        {/* Vergleich Drive vs. Cockpit */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-stone-200 bg-paper p-3 text-xs dark:border-slate-700 dark:bg-slate-950">
            <p className="font-bold text-ink dark:text-white">
              Stand in Google Drive
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-stone-500">
              modifiedTime:{' '}
              {new Date(conflict.driveModifiedTime).toLocaleString('de-CH')}
            </p>
            <p className="mt-2 text-stone-700 dark:text-slate-300">
              {conflict.driveSummary}
            </p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-paper p-3 text-xs dark:border-slate-700 dark:bg-slate-950">
            <p className="font-bold text-ink dark:text-white">
              Stand im Cockpit
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-stone-500">
              Letzter Sync:{' '}
              {new Date(conflict.lastKnownModifiedTime).toLocaleString('de-CH')}
            </p>
            <p className="mt-2 text-stone-700 dark:text-slate-300">
              {conflict.cockpitSummary}
            </p>
          </div>
        </div>

        {/* 3 Lösungsoptionen */}
        <div className="mt-5 space-y-2">
          <button
            type="button"
            onClick={() => onResolve(conflict.id, 'use_drive')}
            className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-paper px-4 py-2.5 text-left text-xs font-semibold text-ink transition hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <span className="flex items-center gap-2">
              <Download className="h-4 w-4 text-sky-600" />
              Manuelle Änderung aus Drive übernehmen
            </span>
            <span className="text-[11px] font-normal text-stone-500">
              Drive gewinnt
            </span>
          </button>

          <button
            type="button"
            onClick={() => onResolve(conflict.id, 'use_cockpit')}
            className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-paper px-4 py-2.5 text-left text-xs font-semibold text-ink transition hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <span className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 text-amber-600" />
              Mit Cockpit-Stand aktualisieren
            </span>
            <span className="text-[11px] font-normal text-stone-500">
              Cockpit überschreibt
            </span>
          </button>

          <button
            type="button"
            onClick={() => onResolve(conflict.id, 'create_copy')}
            className="flex w-full items-center justify-between rounded-xl border border-stone-900 bg-stone-900 px-4 py-2.5 text-left text-xs font-semibold text-white transition hover:bg-stone-800 dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950"
          >
            <span className="flex items-center gap-2">
              <Copy className="h-4 w-4" />
              Kopie erstellen (Beide behalten)
            </span>
            <span className="text-[11px] opacity-80">Sicherste Option</span>
          </button>
        </div>
      </div>
    </div>
  );
}
