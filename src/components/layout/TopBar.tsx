import {
  AlertTriangle,
  Cloud,
  CloudOff,
  Moon,
  RefreshCw,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CockpitState } from '../../types/cockpit';
import { formatSwissWeekdayDate, getTodayIsoDate } from '../../utils/swissDate';

export function TopBar({
  state,
  isSyncing,
  onToggleDark,
  onToggleSound,
  onOpenSettings,
  onFlushQueue,
  onOpenConflict,
  onUseTodayDate,
  onRefreshFromDrive,
}: {
  state: CockpitState;
  isSyncing: boolean;
  onToggleDark: () => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onFlushQueue: () => void;
  onOpenConflict: () => void;
  onUseTodayDate: () => void;
  onRefreshFromDrive: () => void;
}) {
  const queueLen = state.sync.offlineQueue.length;
  const conflictLen = state.sync.conflicts.length;
  const isTodayActive = state.meta.activeDemoDate === getTodayIsoDate();

  const renderSyncPill = () => {
    if (conflictLen > 0) {
      return (
        <button
          type="button"
          onClick={onOpenConflict}
          className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-3 py-1 text-xs font-semibold text-red-800 transition hover:bg-red-100 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300"
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>{conflictLen} Konflikt(e) prüfen</span>
        </button>
      );
    }

    if (state.sync.status === 'offline') {
      return (
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
        >
          <CloudOff className="h-3.5 w-3.5" />
          <span>
            Offline{queueLen > 0 ? ` · ${queueLen} lokale Änderungen` : ''}
          </span>
        </button>
      );
    }

    if (queueLen > 0) {
      return (
        <button
          type="button"
          onClick={onFlushQueue}
          disabled={isSyncing}
          className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-sky-50 px-3 py-1 text-xs font-medium text-sky-900 transition hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          <span>{queueLen} lokale Änderung(en) ausstehend</span>
        </button>
      );
    }

    if (state.meta.mode === 'live') {
      return (
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
        >
          <Cloud className="h-3.5 w-3.5" />
          <span>Online / Synchronisiert</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={onOpenSettings}
        className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
      >
        <Cloud className="h-3.5 w-3.5" />
        <span>Demo-Modus · Lokal gepuffert</span>
      </button>
    );
  };

  return (
    <header className="no-print sticky top-0 z-20 border-b border-stone-200 bg-paper/90 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-stone-900 px-2.5 py-1 font-mono text-xs font-semibold text-white dark:bg-slate-800">
            KW {state.meta.currentWeekNumber} · {state.meta.currentQuarter}
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-stone-600 dark:text-slate-400">
            {isTodayActive && (
              <span
                className="h-2 w-2 rounded-full bg-emerald-500"
                title="Echtzeit-Datum aktiv"
              />
            )}
            <span>
              {isTodayActive ? 'Heute, ' : ''}
              {formatSwissWeekdayDate(state.meta.activeDemoDate)}
            </span>
          </span>
          {!isTodayActive && (
            <button
              type="button"
              onClick={onUseTodayDate}
              className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
            >
              Auf Heute stellen
            </button>
          )}
          <span className="hidden text-xs text-stone-400 sm:inline">·</span>
          <span className="hidden text-xs font-medium text-stone-600 dark:text-slate-400 sm:inline">
            {state.meta.teacherPrimary} & {state.meta.teacherPartner}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {renderSyncPill()}

          {state.meta.mode === 'live' && (
            <button
              type="button"
              onClick={onRefreshFromDrive}
              disabled={isSyncing}
              title="Aktuellen Stand & Änderungen aus Google Drive abrufen"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Drive aktualisieren</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            title={
              state.meta.soundEnabled
                ? 'Feedback-Ton ausschalten'
                : 'Dezenter Feedback-Ton (derzeit stumm)'
            }
            aria-label="Ton umschalten"
            className="rounded-lg border border-stone-200 bg-white p-2 text-stone-600 transition hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {state.meta.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            title={state.meta.darkMode ? 'Light Mode aktivieren' : 'Dark Mode aktivieren'}
            aria-label="Designmodus umschalten"
            className="rounded-lg border border-stone-200 bg-white p-2 text-stone-600 transition hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {state.meta.darkMode ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
