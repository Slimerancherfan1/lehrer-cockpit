import { useState } from 'react';
import {
  Check,
  History,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { SUBJECT_LIST } from '../../data/constants';
import type {
  AutomationMode,
  AutomationRuleId,
  CockpitState,
  CustomAutomationAction,
  CustomAutomationRule,
  CustomAutomationTrigger,
  RuleSettings,
  SubjectId,
} from '../../types/cockpit';

const TRIGGER_LABELS: Record<CustomAutomationTrigger, string> = {
  after_debrief: 'Nach 30-Sek.-Debrief',
  overdue_task: 'Wenn eine Pendenz überfällig ist',
  exam_approaching: 'Wenn Prüfung im Vorlauf liegt',
  student_sick: 'Wenn Kind «Krank / Nachholen» markiert ist',
  print_batch_done: 'Wenn Druck-Batch zu 100 % erledigt ist',
};

const ACTION_LABELS: Record<CustomAutomationAction, string> = {
  create_pending: 'Neue Pendenz im Radar anlegen',
  create_print_job: 'Druckauftrag in Batch aufnehmen',
  create_sabina_handover: 'Übergabe für Sabina Bajic erstellen',
  add_log_note: 'Eintrag ins Protokoll schreiben',
};

export function AutomationRulesPanel({
  state,
  onSetMode,
  onToggleEnabled,
  onApproveProposal,
  onDismissProposal,
  onUpdateRuleSettings,
  onAddCustomRule,
  onToggleCustomRule,
  onSetCustomRuleMode,
  onDeleteCustomRule,
  onRunCustomRuleNow,
  onUndoAction,
}: {
  state: CockpitState;
  onSetMode: (ruleId: AutomationRuleId, mode: AutomationMode) => void;
  onToggleEnabled: (ruleId: AutomationRuleId) => void;
  onApproveProposal: (proposalId: string) => void;
  onDismissProposal: (proposalId: string) => void;
  onUpdateRuleSettings: (patch: Partial<RuleSettings>) => void;
  onAddCustomRule: (rule: Omit<CustomAutomationRule, 'id'>) => void;
  onToggleCustomRule: (ruleId: string) => void;
  onSetCustomRuleMode: (ruleId: string, mode: AutomationMode) => void;
  onDeleteCustomRule: (ruleId: string) => void;
  onRunCustomRuleNow: (ruleId: string) => void;
  onUndoAction: (snapshotId: string) => void;
}) {
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState<CustomAutomationTrigger>('exam_approaching');
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'ALL'>('ALL');
  const [action, setAction] = useState<CustomAutomationAction>('create_pending');
  const [actionText, setActionText] = useState('');
  const [mode, setMode] = useState<AutomationMode>('preview_confirm');

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !actionText.trim()) return;
    onAddCustomRule({
      name: name.trim(),
      enabled: true,
      mode,
      trigger,
      thresholdDays:
        trigger === 'exam_approaching' ? state.ruleSettings.examRadarDays : undefined,
      subjectFilter,
      action,
      actionText: actionText.trim(),
    });
    setName('');
    setActionText('');
  };

  return (
    <div className="space-y-6">
      {/* Offene 1-Klick-Freigaben */}
      {state.proposals.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="font-display flex items-center gap-2 text-sm font-bold text-ink dark:text-white">
            <Sparkles className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            Bereitstehende Automations-Vorschläge ({state.proposals.length})
          </h2>
          {state.proposals.map((prop) => (
            <div
              key={prop.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/80 p-3.5 dark:border-sky-800/70 dark:bg-sky-950/35"
            >
              <div>
                <p className="text-sm font-semibold text-sky-950 dark:text-sky-100">
                  {prop.title}
                </p>
                <p className="text-xs text-sky-900/80 dark:text-sky-200/80">
                  {prop.description}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onApproveProposal(prop.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800"
                >
                  <Check className="h-3.5 w-3.5" />
                  Freigeben
                </button>
                <button
                  type="button"
                  onClick={() => onDismissProposal(prop.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-medium text-sky-900 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-200"
                >
                  <X className="h-3.5 w-3.5" />
                  Verwerfen
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Bedingungen feinjustieren */}
      <section className="paper-card rounded-xl p-4">
        <h2 className="font-display mb-3 flex items-center gap-2 text-sm font-bold text-ink dark:text-white">
          <SlidersHorizontal className="h-4 w-4 text-amber-600" />
          Schwellenwerte & Bedingungen feinjustieren
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 flex items-center justify-between text-xs font-semibold text-stone-600 dark:text-slate-300">
              <span>Prüfungs-Vorlauf-Radar (Tage vor Termin)</span>
              <span className="font-mono font-bold text-ink dark:text-white">
                {state.ruleSettings.examRadarDays} Tage
              </span>
            </label>
            <input
              type="range"
              min={7}
              max={28}
              value={state.ruleSettings.examRadarDays}
              onChange={(e) =>
                onUpdateRuleSettings({ examRadarDays: Number(e.target.value) })
              }
              className="w-full accent-stone-900 dark:accent-amber-500"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center justify-between text-xs font-semibold text-stone-600 dark:text-slate-300">
              <span>Wochenblatt Überlauf-Warnung ab X Überträgen</span>
              <span className="font-mono font-bold text-ink dark:text-white">
                ab {state.ruleSettings.carryOverWarningThreshold} Überträgen
              </span>
            </label>
            <input
              type="range"
              min={1}
              max={5}
              value={state.ruleSettings.carryOverWarningThreshold}
              onChange={(e) =>
                onUpdateRuleSettings({
                  carryOverWarningThreshold: Number(e.target.value),
                })
              }
              className="w-full accent-stone-900 dark:accent-amber-500"
            />
          </div>
        </div>
      </section>

      {/* Die 4 festen Wenn-Dann-Kernregeln */}
      <section className="space-y-3">
        <div>
          <h2 className="font-display text-sm font-bold text-ink dark:text-white">
            4 feste Wenn-Dann-Kernregeln
          </h2>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Jede Regel kann einzeln zwischen «Vorschau & 1-Klick» (Standard) und «Vollautomatisch» umgeschaltet werden.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {state.automationRules.map((rule) => (
            <div
              key={rule.id}
              className="paper-card flex flex-col justify-between gap-3 rounded-xl p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-ink dark:text-white">
                    {rule.name}
                  </h3>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-stone-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={() => onToggleEnabled(rule.id)}
                      className="h-4 w-4 accent-stone-900"
                    />
                    Aktiv
                  </label>
                </div>
                <p className="mt-1 text-xs font-medium text-amber-800 dark:text-amber-300">
                  Wenn: {rule.triggerLabel}
                </p>
                <p className="mt-1 text-xs text-stone-600 dark:text-slate-300">
                  Dann: {rule.actionSummary}
                </p>
              </div>

              <div className="flex items-center gap-1.5 border-t border-stone-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onSetMode(rule.id, 'preview_confirm')}
                  className={`flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    rule.mode === 'preview_confirm'
                      ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                      : 'border-stone-200 bg-paper text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Vorschau & 1-Klick
                </button>
                <button
                  type="button"
                  onClick={() => onSetMode(rule.id, 'auto')}
                  className={`flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    rule.mode === 'auto'
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-stone-200 bg-paper text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Vollautomatisch
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Regel-Editor: Eigene Wenn-Dann-Regeln */}
      <section className="paper-card space-y-4 rounded-xl p-4">
        <div>
          <h2 className="font-display text-sm font-bold text-ink dark:text-white">
            Regel-Editor: Eigene Wenn-Dann-Regeln
          </h2>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Erstelle eigene Auslöser für deinen Schulalltag (z. B. Sabina-Erinnerung bei Krankheit oder automatische Druckaufträge).
          </p>
        </div>

        <div className="space-y-2">
          {state.customRules.map((cr) => (
            <div
              key={cr.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-stone-200 bg-paper p-3 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="checkbox"
                    checked={cr.enabled}
                    onChange={() => onToggleCustomRule(cr.id)}
                    aria-label={`${cr.name} aktivieren`}
                    className="h-4 w-4 accent-stone-900"
                  />
                  <span className="font-bold text-ink dark:text-white">
                    {cr.name}
                  </span>
                  <span className="rounded bg-stone-200 px-1.5 py-0.5 text-xs dark:bg-slate-800">
                    {TRIGGER_LABELS[cr.trigger]}
                  </span>
                </div>
                <p className="text-stone-600 dark:text-slate-300">
                  Dann ({ACTION_LABELS[cr.action]}): <strong>{cr.actionText}</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onSetCustomRuleMode(
                      cr.id,
                      cr.mode === 'auto' ? 'preview_confirm' : 'auto'
                    )
                  }
                  className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                    cr.mode === 'auto'
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-stone-200 bg-white text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white'
                  }`}
                >
                  {cr.mode === 'auto' ? 'Vollautomatisch' : 'Vorschau & 1-Klick'}
                </button>
                <button
                  type="button"
                  onClick={() => onRunCustomRuleNow(cr.id)}
                  className="inline-flex items-center gap-1 rounded-md bg-stone-900 px-2.5 py-1 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
                >
                  <Play className="h-3 w-3" />
                  Prüfen / Ausführen
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCustomRule(cr.id)}
                  aria-label="Regel löschen"
                  className="rounded-md p-1.5 text-stone-400 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleAddRule}
          className="grid gap-2.5 border-t border-stone-100 pt-3 dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-3"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Regelname (z. B. Audio-Check vor Franz)"
            className="rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <select
            value={trigger}
            onChange={(e) =>
              setTrigger(e.target.value as CustomAutomationTrigger)
            }
            className="rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {(Object.keys(TRIGGER_LABELS) as CustomAutomationTrigger[]).map(
              (k) => (
                <option key={k} value={k}>
                  Wenn: {TRIGGER_LABELS[k]}
                </option>
              )
            )}
          </select>
          <select
            value={subjectFilter}
            onChange={(e) =>
              setSubjectFilter(e.target.value as SubjectId | 'ALL')
            }
            className="rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="ALL">Alle Fächer</option>
            {SUBJECT_LIST.map((s) => (
              <option key={s.id} value={s.id}>
                Nur {s.name}
              </option>
            ))}
          </select>
          <select
            value={action}
            onChange={(e) =>
              setAction(e.target.value as CustomAutomationAction)
            }
            className="rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {(Object.keys(ACTION_LABELS) as CustomAutomationAction[]).map(
              (k) => (
                <option key={k} value={k}>
                  Dann: {ACTION_LABELS[k]}
                </option>
              )
            )}
          </select>
          <input
            type="text"
            value={actionText}
            onChange={(e) => setActionText(e.target.value)}
            placeholder="Aktionstext (z. B. Audio-Box testen)"
            className="rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="flex items-center gap-2">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as AutomationMode)}
              className="flex-1 rounded-lg border border-stone-200 bg-paper px-2 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="preview_confirm">Vorschau & 1-Klick</option>
              <option value="auto">Vollautomatisch</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
            >
              <Plus className="h-3.5 w-3.5" />
              Regel
            </button>
          </div>
        </form>
      </section>

      {/* Aktivitäts-Protokoll mit Rückgängig-Funktion */}
      <section className="paper-card rounded-xl p-4">
        <h2 className="font-display mb-3 flex items-center gap-2 text-sm font-bold text-ink dark:text-white">
          <History className="h-4 w-4 text-stone-500" />
          Automations- & Sync-Protokoll (mit Rückgängig-Funktion)
        </h2>
        <div className="space-y-2">
          {state.automationLogs.slice(0, 15).map((log) => {
            const hasUndo =
              log.undoSnapshotId &&
              state.undoHistory.some((u) => u.id === log.undoSnapshotId);
            return (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2 text-xs last:border-none last:pb-0 dark:border-slate-800"
              >
                <span className="flex-1 text-ink dark:text-slate-200">
                  {log.summary}
                </span>
                <div className="flex items-center gap-2">
                  {hasUndo && log.undoSnapshotId && (
                    <button
                      type="button"
                      onClick={() => onUndoAction(log.undoSnapshotId!)}
                      className="inline-flex items-center gap-1 rounded border border-stone-300 bg-paper px-2 py-0.5 text-xs font-semibold text-ink hover:bg-stone-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Rückgängig
                    </button>
                  )}
                  <span className="font-mono text-xs text-stone-400">
                    {new Date(log.timestamp).toLocaleString('de-CH', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
