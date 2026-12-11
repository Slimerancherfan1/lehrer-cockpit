import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { DRIVE_FOLDER_STRUCTURE } from '../../data/constants';
import type { CockpitState, GuideFocusTarget, Student } from '../../types/cockpit';
import { StudentRosterEditor } from './StudentRosterEditor';
import { buildPushReminderPreview } from '../../services/push/pushPreview';
import { formatSwissDate, getTodayIsoDate } from '../../utils/swissDate';
import pushReminderRaw from '../../../scripts/push-reminder.gs?raw';

export function SettingsView({
  state,
  isSyncing,
  driveFolderLinks,
  focusTarget,
  onClearFocus,
  onSetDriveConfig,
  onConnectDrive,
  onRefreshFromDrive,
  onFlushQueue,
  onToggleSimulateOffline,
  onSimulateConflict,
  onOpenConflict,
  onSetDemoDate,
  onUseTodayDate,
  onSetExportAdapter,
  onToggleNathin,
  onToggleSound,
  onToggleDark,
  onResetDemo,
  onResetGamification,
  onUpdateStudent,
  onAddStudent,
  onDeleteStudent,
  onBulkUpdateStudents,
  onShowToast,
}: {
  state: CockpitState;
  isSyncing: boolean;
  driveFolderLinks: Record<string, string>;
  focusTarget?: GuideFocusTarget | null;
  onClearFocus?: () => void;
  onSetDriveConfig: (config: {
    mode?: 'demo' | 'live';
    rootFolderId?: string;
    googleClientId?: string;
    geminiDebriefUrl?: string;
  }) => void;
  onConnectDrive: () => void;
  onRefreshFromDrive: () => void;
  onFlushQueue: () => void;
  onToggleSimulateOffline: () => void;
  onSimulateConflict: () => void;
  onOpenConflict: (id: string) => void;
  onSetDemoDate: (date: string) => void;
  onUseTodayDate: () => void;
  onSetExportAdapter: (adapter: 'google_docs' | 'docx_fallback') => void;
  onToggleNathin: () => void;
  onToggleSound: () => void;
  onToggleDark: () => void;
  onResetDemo: () => void;
  onResetGamification?: () => void;
  onUpdateStudent: (
    studentId: string,
    patch: Partial<Pick<Student, 'initials' | 'halfClass' | 'seatNumber'>>
  ) => void;
  onAddStudent: (initials: string, halfClass: 'HK_A' | 'HK_B') => void;
  onDeleteStudent: (studentId: string) => void;
  onBulkUpdateStudents: (names: string[]) => void;
  onShowToast: (msg: string) => void;
}) {
  const [showScriptCode, setShowScriptCode] = useState(false);
  const pushPreview = useMemo(() => buildPushReminderPreview(state), [state]);

  useEffect(() => {
    if (focusTarget?.id === 'students-editor') {
      const el = document.getElementById('students-editor');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      onClearFocus?.();
    }
  }, [focusTarget, onClearFocus]);
  const todayIso = getTodayIsoDate();
  const presets = [
    { label: 'Do, 26.11. (Abend vorher)', date: '2026-11-26' },
    { label: 'Fr, 27.11. (Schultag)', date: '2026-11-27' },
    { label: 'So, 29.11. (Druck-Batch)', date: '2026-11-29' },
    { label: 'Mo, 30.11. (Prüfungswoche)', date: '2026-11-30' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold text-ink dark:text-white">
          Google Drive, Konfliktschutz & Einstellungen
        </h1>
        <p className="text-xs text-stone-500 dark:text-slate-400">
          Datenschutz: Keine fremden Drittserver, keine Schüler-Klarnamen, OAuth 2.0 direkt mit deinem eigenen Google-Projekt.
        </p>
      </div>

      {/* Betriebsmodus & OAuth / Ordner-Konfiguration */}
      <section className="paper-card space-y-4 rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <h2 className="font-display text-sm font-bold text-ink dark:text-white">
              Betriebsmodus & Google-Drive-Verbindung
            </h2>
          </div>

          <div className="flex rounded-lg border border-stone-200 bg-paper p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => onSetDriveConfig({ mode: 'demo' })}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                state.meta.mode === 'demo'
                  ? 'bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950'
                  : 'text-stone-600 dark:text-slate-300'
              }`}
            >
              Demo-Modus
            </button>
            <button
              type="button"
              onClick={() => onSetDriveConfig({ mode: 'live' })}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                state.meta.mode === 'live'
                  ? 'bg-emerald-700 text-white'
                  : 'text-stone-600 dark:text-slate-300'
              }`}
            >
              Google-Drive-Live-Modus
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
              Google OAuth 2.0 Client-ID (.env: VITE_GOOGLE_CLIENT_ID)
            </label>
            <input
              type="text"
              value={state.meta.googleClientId}
              onChange={(e) =>
                onSetDriveConfig({ googleClientId: e.target.value })
              }
              placeholder="1234567890-xxxx.apps.googleusercontent.com"
              className="w-full rounded-lg border border-stone-200 bg-paper px-3 py-2 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
              Hauptordner-ID «Unterricht 5. Klasse 2026–27» (VITE_GOOGLE_DRIVE_ROOT_FOLDER_ID)
            </label>
            <input
              type="text"
              value={state.meta.rootFolderId}
              onChange={(e) =>
                onSetDriveConfig({ rootFolderId: e.target.value })
              }
              placeholder="Ordner-ID aus drive.google.com/drive/folders/..."
              className="w-full rounded-lg border border-stone-200 bg-paper px-3 py-2 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3 dark:border-slate-800">
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Anleitung in <code className="font-mono">SETUP_GOOGLE_DRIVE.md</code> · Master-State in <code className="font-mono">01_PLANUNG/00_Cockpit_State.json</code>.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {(state.meta.mode === 'live' || state.meta.rootFolderId.trim().length > 0) && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={onRefreshFromDrive}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-ink transition hover:bg-stone-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                Drive-Stand jetzt abrufen
              </button>
            )}
            <button
              type="button"
              disabled={isSyncing}
              onClick={onConnectDrive}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50 dark:bg-amber-500 dark:text-stone-950"
            >
              <Cloud className="h-4 w-4" />
              {isSyncing ? 'Verbinde...' : 'Mit Google Drive verbinden & Ordner einlesen'}
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
            Gemini Micro-Debrief Link (optionaler Direktlink zu deinem Gemini Tasks / Gem)
          </label>
          <input
            type="url"
            value={state.meta.geminiDebriefUrl || ''}
            onChange={(e) =>
              onSetDriveConfig({ geminiDebriefUrl: e.target.value })
            }
            placeholder="https://gemini.google.com/app"
            className="w-full rounded-lg border border-stone-200 bg-paper px-3 py-2 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <p className="mt-1 text-[11px] text-stone-500 dark:text-slate-400">
            Standard: gemini.google.com – oder füge hier direkt den Link zu deinem eigenen Gemini-Gem / Tasks-Chat ein.
          </p>
        </div>

        {/* Erkannte Drive-Dateien */}
        {Object.keys(state.sync.fileRegistry).length > 0 && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-xs dark:border-emerald-800/60 dark:bg-emerald-950/30">
            <p className="font-bold text-emerald-900 dark:text-emerald-200">
              Verknüpfte Drive-Dateien (mit modifiedTime-Konfliktschutz):
            </p>
            <ul className="mt-1.5 space-y-1">
              {Object.values(state.sync.fileRegistry).map(
                (rec) =>
                  rec && (
                    <li
                      key={rec.key}
                      className="flex items-center justify-between gap-2 text-emerald-950 dark:text-emerald-100"
                    >
                      <span className="font-mono">{rec.name}</span>
                      {rec.webViewLink && (
                        <a
                          href={rec.webViewLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 underline"
                        >
                          Öffnen <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </li>
                  )
              )}
            </ul>
          </div>
        )}
      </section>

      {/* Offline-Puffer & Konfliktschutz */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="paper-card space-y-3 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display flex items-center gap-2 text-sm font-bold text-ink dark:text-white">
              <WifiOff className="h-4 w-4 text-amber-600" />
              Offline-Puffer & Queue (Schulhaus / SBB-Zug)
            </h2>
            <span className="font-mono text-xs font-semibold text-stone-600 dark:text-slate-300">
              {state.sync.offlineQueue.length} ausstehend
            </span>
          </div>

          <p className="text-xs text-stone-500 dark:text-slate-400">
            Alle Eingaben werden sofort lokal in IndexedDB gesichert und bei Netzverbindung nachsynchronisiert.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onToggleSimulateOffline}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                state.meta.simulateOffline
                  ? 'border-amber-600 bg-amber-600 text-white'
                  : 'border-stone-200 bg-paper text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {state.meta.simulateOffline
                ? 'Offline-Simulation AKTIV (beenden)'
                : 'Offline-Modus simulieren'}
            </button>
            <button
              type="button"
              onClick={onFlushQueue}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Queue jetzt synchronisieren
            </button>
          </div>

          {state.sync.offlineQueue.length > 0 && (
            <ul className="max-h-36 space-y-1 overflow-auto rounded-lg bg-paper p-2.5 text-xs dark:bg-slate-950">
              {state.sync.offlineQueue.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-stone-700 dark:text-slate-300"
                >
                  <span className="truncate">{item.description}</span>
                  <span className="font-mono text-[10px] text-stone-400">
                    {item.actionType}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="paper-card space-y-3 rounded-xl p-4">
          <h2 className="font-display flex items-center gap-2 text-sm font-bold text-ink dark:text-white">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            Konfliktschutz («Kein blindes Überschreiben»)
          </h2>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Vor jedem Schreibvorgang wird <code className="font-mono">modifiedTime</code> über die Drive API geprüft. Bei manuellen Änderungen direkt in Drive stoppt die App und zeigt einen Vergleich.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onSimulateConflict}
              className="rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-900 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
            >
              Konfliktschutz testen (Demo-Konflikt auslösen)
            </button>
            {state.sync.conflicts.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onOpenConflict(c.id)}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Offenen Konflikt öffnen ({c.fileName})
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Export-Adapter, Demo-Datum & Erscheinungsbild */}
      <section className="paper-card space-y-4 rounded-xl p-4 sm:p-5">
        <h2 className="font-display text-sm font-bold text-ink dark:text-white">
          Export-Adapter, Demo-Datum & Darstellung
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-1.5 text-xs font-semibold text-stone-600 dark:text-slate-300">
              Dokumenten-Export-Adapter (Adapter-Muster)
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onSetExportAdapter('google_docs')}
                className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  state.meta.exportAdapter === 'google_docs'
                    ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                    : 'border-stone-200 bg-paper text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Google Docs API (Standard)
              </button>
              <button
                type="button"
                onClick={() => onSetExportAdapter('docx_fallback')}
                className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  state.meta.exportAdapter === 'docx_fallback'
                    ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                    : 'border-stone-200 bg-paper text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                .docx Fallback-Adapter
              </button>
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-stone-600 dark:text-slate-300">
              Aktives Datum (Echtzeit oder Demo-Testzeitpunkt)
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={onUseTodayDate}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                  state.meta.activeDemoDate === todayIso
                    ? 'border-emerald-700 bg-emerald-700 text-white'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                }`}
              >
                Heute (Echtzeit · {formatSwissDate(todayIso)})
              </button>
              {presets.map((p) => (
                <button
                  key={p.date}
                  type="button"
                  onClick={() => onSetDemoDate(p.date)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                    state.meta.activeDemoDate === p.date
                      ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                      : 'border-stone-200 bg-paper text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
              <input
                type="date"
                value={state.meta.activeDemoDate}
                onChange={(e) => onSetDemoDate(e.target.value)}
                className="rounded-md border border-stone-200 bg-paper px-2 py-1 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3 dark:border-slate-800">
          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-ink dark:text-slate-200">
              <input
                type="checkbox"
                checked={state.meta.showNathin}
                onChange={onToggleNathin}
                className="h-4 w-4 accent-stone-900"
              />
              Nathin-Guide-Button (unten rechts) anzeigen
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-ink dark:text-slate-200">
              <input
                type="checkbox"
                checked={state.meta.soundEnabled}
                onChange={onToggleSound}
                className="h-4 w-4 accent-stone-900"
              />
              Subtiler Feedback-Ton (Standard: stumm)
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-ink dark:text-slate-200">
              <input
                type="checkbox"
                checked={state.meta.darkMode}
                onChange={onToggleDark}
                className="h-4 w-4 accent-stone-900"
              />
              Dark Mode
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            {onResetGamification && (
              <button
                type="button"
                onClick={onResetGamification}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Welt &amp; Level auf Null (Lv. 0)
              </button>
            )}
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Demo-Daten zurücksetzen
            </button>
          </div>
        </div>
      </section>

      {/* Klassenliste & Pseudonyme */}
      <StudentRosterEditor
        students={state.students}
        onUpdateStudent={onUpdateStudent}
        onAddStudent={onAddStudent}
        onDeleteStudent={onDeleteStudent}
        onBulkUpdate={onBulkUpdateStudents}
      />

      {/* Push-Erinnerungen (So & Do 18:00 · push-reminder.gs) */}
      <section className="paper-card space-y-4 rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display flex items-center gap-2 text-sm font-bold text-ink dark:text-white">
              <BellRing className="h-4 w-4 text-amber-600" />
              Push-Erinnerungen (So & Do 18:00 · push-reminder.gs)
            </h2>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              Liest <code className="font-mono">00_Cockpit_State.json</code> im eigenen Google-Konto und mailt automatisch eine 5-Zeilen-Zusammenfassung (siehe <code className="font-mono">PUSH_REMINDER_SETUP.md</code>).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowScriptCode((v) => !v)}
              className="rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs font-semibold text-ink hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {showScriptCode ? 'Script ausblenden' : 'Apps Script anzeigen'}
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(pushReminderRaw);
                  onShowToast('push-reminder.gs in die Zwischenablage kopiert.');
                } catch {
                  onShowToast('Script über «Script anzeigen» kopieren oder herunterladen.');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <Copy className="h-3.5 w-3.5" />
              Script kopieren
            </button>
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([pushReminderRaw], {
                  type: 'text/plain;charset=utf-8',
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'push-reminder.gs';
                a.click();
                URL.revokeObjectURL(url);
                onShowToast('push-reminder.gs heruntergeladen.');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
            >
              <Download className="h-3.5 w-3.5" />
              push-reminder.gs laden
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-paper p-3.5 text-xs dark:border-slate-700 dark:bg-slate-950">
          <p className="font-bold text-ink dark:text-white">
            Live-Vorschau der nächsten 5-Zeilen-E-Mail:
          </p>
          <p className="mt-1 font-mono text-xs text-stone-500 dark:text-slate-400">
            Betreff: {pushPreview.subject}
          </p>
          <ul className="mt-2 space-y-1 text-stone-700 dark:text-slate-300">
            {pushPreview.lines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>

        {showScriptCode && (
          <pre className="max-h-64 overflow-auto rounded-xl bg-stone-950 p-3.5 font-mono text-xs text-emerald-300">
            {pushReminderRaw}
          </pre>
        )}
      </section>

      {/* Google-Drive-Ordnerstruktur Direktzugriff */}
      <section className="paper-card rounded-xl p-4 sm:p-5">
        <h2 className="font-display mb-3 flex items-center gap-2 text-sm font-bold text-ink dark:text-white">
          <FolderOpen className="h-4 w-4 text-amber-600" />
          Google-Drive-Struktur (Direktzugriffe)
        </h2>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {DRIVE_FOLDER_STRUCTURE.map((folder) => {
            const liveUrl = driveFolderLinks[folder.title];
            return (
              <div
                key={folder.code}
                className="flex flex-col justify-between rounded-lg border border-stone-200 bg-paper p-3 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <div>
                  <p className="font-mono font-bold text-ink dark:text-white">
                    {folder.title}
                  </p>
                  <p className="mt-1 text-stone-500 dark:text-slate-400">
                    {folder.desc}
                  </p>
                </div>
                {liveUrl ? (
                  <a
                    href={liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline dark:text-sky-400"
                  >
                    Ordner in Drive öffnen <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="mt-2 text-xs text-stone-400">
                    Verknüpft im Live-Modus über Hauptordner-ID
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
