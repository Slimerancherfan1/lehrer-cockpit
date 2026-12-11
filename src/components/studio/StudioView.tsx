import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CloudUpload,
  Download,
  FileCode2,
  Printer,
} from 'lucide-react';
import type {
  AutomationMode,
  AutomationRuleId,
  CockpitState,
  CustomAutomationRule,
  RuleSettings,
  WochenblattDocument,
} from '../../types/cockpit';
import { analyzeWochenblattLayout } from '../../services/documents/wochenblattLayout';
import { getDocumentExportAdapter } from '../../services/documents/exportRegistry';
import { WochenblattPreview } from './WochenblattPreview';
import { AutomationRulesPanel } from './AutomationRulesPanel';

export function StudioView({
  state,
  selectedWeek,
  isSyncing,
  onSelectWeek,
  onUpdateWochenblatt,
  onMoveCarryOver,
  onSyncToDrive,
  onSetRuleMode,
  onToggleRuleEnabled,
  onApproveProposal,
  onDismissProposal,
  onUpdateRuleSettings,
  onAddCustomRule,
  onToggleCustomRule,
  onSetCustomRuleMode,
  onDeleteCustomRule,
  onRunCustomRuleNow,
  onUndoAction,
  onShowToast,
}: {
  state: CockpitState;
  selectedWeek: number;
  isSyncing: boolean;
  onSelectWeek: (weekNumber: number) => void;
  onUpdateWochenblatt: (weekNumber: number, updated: WochenblattDocument) => void;
  onMoveCarryOver: (fromWeek: number, rowId: string) => void;
  onSyncToDrive: (weekNumber: number) => void;
  onSetRuleMode: (ruleId: AutomationRuleId, mode: AutomationMode) => void;
  onToggleRuleEnabled: (ruleId: AutomationRuleId) => void;
  onApproveProposal: (proposalId: string) => void;
  onDismissProposal: (proposalId: string) => void;
  onUpdateRuleSettings: (patch: Partial<RuleSettings>) => void;
  onAddCustomRule: (rule: Omit<CustomAutomationRule, 'id'>) => void;
  onToggleCustomRule: (ruleId: string) => void;
  onSetCustomRuleMode: (ruleId: string, mode: AutomationMode) => void;
  onDeleteCustomRule: (ruleId: string) => void;
  onRunCustomRuleNow: (ruleId: string) => void;
  onUndoAction: (snapshotId: string) => void;
  onShowToast: (msg: string) => void;
}) {
  const [subTab, setSubTab] = useState<'generator' | 'automations'>('generator');
  const [showApiPayload, setShowApiPayload] = useState(false);

  const availableWeeks = Object.keys(state.wochenblaetter)
    .map(Number)
    .sort((a, b) => a - b);

  const doc =
    state.wochenblaetter[selectedWeek] ||
    state.wochenblaetter[availableWeeks[availableWeeks.length - 1]];

  const layoutMetrics = useMemo(
    () =>
      doc
        ? analyzeWochenblattLayout(
            doc,
            state.ruleSettings?.carryOverWarningThreshold ?? 2
          )
        : null,
    [doc, state.ruleSettings?.carryOverWarningThreshold]
  );

  const adapter = getDocumentExportAdapter(state.meta.exportAdapter);
  const exportPreview = useMemo(
    () =>
      doc
        ? adapter.exportWochenblatt(
            doc,
            state,
            state.sync.fileRegistry.wochenblatt?.fileId
          )
        : null,
    [adapter, doc, state]
  );

  const handleDownloadFallbackOrPrint = () => {
    if (adapter.id === 'docx_fallback' && exportPreview?.downloadBlob) {
      const url = URL.createObjectURL(exportPreview.downloadBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = exportPreview.fileName;
      a.click();
      URL.revokeObjectURL(url);
      onShowToast(`Fallback-Datei «${exportPreview.fileName}» heruntergeladen.`);
      return;
    }

    const googleDocId = state.sync.fileRegistry.wochenblatt?.fileId;
    if (state.meta.mode === 'live' && googleDocId) {
      window.open(
        `https://docs.google.com/document/d/${googleDocId}/export?format=pdf`,
        '_blank',
        'noopener,noreferrer'
      );
      return;
    }

    window.print();
  };

  if (!doc || !layoutMetrics) return null;

  const updateRowTasks = (
    tier: 'gaRows' | 'eaRows',
    rowId: string,
    tasksText: string
  ) => {
    const lines = tasksText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    onUpdateWochenblatt(doc.weekNumber, {
      ...doc,
      [tier]: doc[tier].map((r) =>
        r.id === rowId ? { ...r, tasks: lines } : r
      ),
    });
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-ink dark:text-white">
            Dokumenten-Studio & Regel-Editor
          </h1>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            2-seitiges A4-Wochenblatt im Google-Docs-Format (S/W Toner-Spar), Kern-Automationen & eigener Regel-Editor.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-stone-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setSubTab('generator')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              subTab === 'generator'
                ? 'bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950'
                : 'text-stone-600 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            Wochenblatt-Generator
          </button>
          <button
            type="button"
            onClick={() => setSubTab('automations')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              subTab === 'automations'
                ? 'bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950'
                : 'text-stone-600 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            Automationen & Regeln ({state.proposals.length} offen)
          </button>
        </div>
      </div>

      {subTab === 'automations' ? (
        <AutomationRulesPanel
          state={state}
          onSetMode={onSetRuleMode}
          onToggleEnabled={onToggleRuleEnabled}
          onApproveProposal={onApproveProposal}
          onDismissProposal={onDismissProposal}
          onUpdateRuleSettings={onUpdateRuleSettings}
          onAddCustomRule={onAddCustomRule}
          onToggleCustomRule={onToggleCustomRule}
          onSetCustomRuleMode={onSetCustomRuleMode}
          onDeleteCustomRule={onDeleteCustomRule}
          onRunCustomRuleNow={onRunCustomRuleNow}
          onUndoAction={onUndoAction}
        />
      ) : (
        <div className="space-y-4">
          {/* Steuerleiste & Warnungen */}
          <div className="no-print space-y-3">
            <div className="paper-card flex flex-wrap items-center justify-between gap-3 rounded-xl p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                  Woche:
                </span>
                {availableWeeks.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => onSelectWeek(kw)}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition ${
                      doc.weekNumber === kw
                        ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                        : 'border-stone-200 bg-paper text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    KW {kw}
                  </button>
                ))}
                <span className="ml-2 font-mono text-xs text-stone-500 dark:text-slate-400">
                  Seitenbudget: S1 {layoutMetrics.page1UsedUnits}/{layoutMetrics.page1MaxUnits} · S2 {layoutMetrics.page2UsedUnits}/{layoutMetrics.page2MaxUnits} ({layoutMetrics.estimatedPages} A4)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowApiPayload((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  {adapter.id === 'google_docs' ? 'Docs-API-Requests' : '.docx-XML'}
                </button>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => onSyncToDrive(doc.weekNumber)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-900 bg-white px-3 py-1.5 text-xs font-semibold text-stone-900 transition hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  In Google Docs speichern
                </button>
                <button
                  type="button"
                  onClick={handleDownloadFallbackOrPrint}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
                >
                  {adapter.id === 'docx_fallback' ? (
                    <>
                      <Download className="h-3.5 w-3.5" />
                      Als .doc/.docx laden
                    </>
                  ) : (
                    <>
                      <Printer className="h-3.5 w-3.5" />
                      Als PDF drucken
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* 2-Seiten-Warnung */}
            {layoutMetrics.isOverTwoPages && layoutMetrics.pageOverflowWarningText && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-bold">{layoutMetrics.pageOverflowWarningText}</p>
                  {layoutMetrics.suggestions.length > 0 && (
                    <p className="mt-0.5 opacity-90">{layoutMetrics.suggestions.join(' ')}</p>
                  )}
                </div>
              </div>
            )}

            {/* Überlauf-Warnung bei Überträgen */}
            {layoutMetrics.hasCarryOverOverflow && layoutMetrics.carryOverWarningText && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <span className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {layoutMetrics.carryOverWarningText}
                </span>
                {doc.gaRows.some((r) => r.isCarryOver) && (
                  <button
                    type="button"
                    onClick={() => {
                      const row = doc.gaRows.find((r) => r.isCarryOver);
                      if (row) onMoveCarryOver(doc.weekNumber, row.id);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200"
                  >
                    1 Übertrag in KW {doc.weekNumber + 1} verschieben
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}

            {showApiPayload && exportPreview && (
              <div className="paper-card rounded-xl p-3.5">
                <p className="mb-2 text-xs font-bold text-ink dark:text-white">
                  Adapter: {adapter.label} ({exportPreview.fileName})
                </p>
                <pre className="max-h-56 overflow-auto rounded-lg bg-stone-950 p-3 font-mono text-[11px] text-emerald-300">
                  {exportPreview.payloadPreview}
                </pre>
              </div>
            )}
          </div>

          {/* Split-Ansicht: Editor links, Live-A4-Druckvorschau rechts */}
          <div className="grid gap-6 xl:grid-cols-12">
            <div className="no-print space-y-4 xl:col-span-5">
              <div className="paper-card space-y-3 rounded-xl p-4">
                <h2 className="font-display text-sm font-bold text-ink dark:text-white">
                  Wochenblatt KW {doc.weekNumber} bearbeiten
                </h2>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    Wochenziel
                  </label>
                  <input
                    type="text"
                    value={doc.weekGoal}
                    onChange={(e) =>
                      onUpdateWochenblatt(doc.weekNumber, {
                        ...doc,
                        weekGoal: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                    4-Säulen-Hausaufgaben-Box
                  </label>
                  <textarea
                    rows={3}
                    value={doc.haBox}
                    onChange={(e) =>
                      onUpdateWochenblatt(doc.weekNumber, {
                        ...doc,
                        haBox: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-stone-200 bg-paper p-2.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-slate-400">
                    ● Grundanspruch (pro Zeile ein ☐-Auftrag)
                  </p>
                  {doc.gaRows.map((row) => (
                    <div
                      key={row.id}
                      className="rounded-lg border border-stone-200 bg-paper p-2.5 dark:border-slate-700 dark:bg-slate-900"
                    >
                      <div className="mb-1 flex items-center justify-between text-xs font-semibold text-ink dark:text-white">
                        <span>
                          {row.subjectShort} · {row.topicTitle}
                        </span>
                        {row.isCarryOver && (
                          <button
                            type="button"
                            onClick={() => onMoveCarryOver(doc.weekNumber, row.id)}
                            className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 hover:bg-amber-200"
                          >
                            → KW {doc.weekNumber + 1}
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={row.tasks.length + 1}
                        value={row.tasks.join('\n')}
                        onChange={(e) =>
                          updateRowTasks('gaRows', row.id, e.target.value)
                        }
                        className="w-full rounded border border-stone-200 bg-white p-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-slate-400">
                    ★ Erweiterter Anspruch (Seite 2)
                  </p>
                  {doc.eaRows.map((row) => (
                    <div
                      key={row.id}
                      className="rounded-lg border border-stone-200 bg-paper p-2.5 dark:border-slate-700 dark:bg-slate-900"
                    >
                      <div className="mb-1 text-xs font-semibold text-ink dark:text-white">
                        {row.subjectShort} · {row.topicTitle}
                      </div>
                      <textarea
                        rows={row.tasks.length + 1}
                        value={row.tasks.join('\n')}
                        onChange={(e) =>
                          updateRowTasks('eaRows', row.id, e.target.value)
                        }
                        className="w-full rounded border border-stone-200 bg-white p-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  ))}
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={doc.includeNathin}
                    onChange={(e) =>
                      onUpdateWochenblatt(doc.weekNumber, {
                        ...doc,
                        includeNathin: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-stone-900"
                  />
                  Detektiv Nathin auf Seite 2 abdrucken
                </label>
              </div>
            </div>

            <div className="xl:col-span-7">
              <WochenblattPreview doc={doc} state={state} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
