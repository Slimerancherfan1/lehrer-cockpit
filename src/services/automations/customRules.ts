import type {
  AutomationProposal,
  CockpitState,
  CustomAutomationRule,
  PendingTask,
  PrintJob,
  SabinaHandover,
  UndoSnapshot,
} from '../../types/cockpit';
import { diffDays, isTaskOverdue } from '../../utils/swissDate';

export function pushUndoSnapshot(state: CockpitState, label: string): CockpitState {
  // Schlanker Snapshot ohne verschachtelte Undo-History, max. 10 Einträge
  const serializable: CockpitState = {
    ...state,
    undoHistory: [],
  };
  const snap: UndoSnapshot = {
    id: `undo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    label,
    stateJson: JSON.stringify(serializable),
  };
  return {
    ...state,
    undoHistory: [snap, ...state.undoHistory].slice(0, 10),
  };
}

export function applyUndoSnapshot(
  state: CockpitState,
  snapshotId: string
): CockpitState {
  const snap = state.undoHistory.find((s) => s.id === snapshotId);
  if (!snap) return state;

  const restored = JSON.parse(snap.stateJson) as CockpitState;
  return {
    ...restored,
    undoHistory: state.undoHistory.filter((s) => s.id !== snapshotId),
    automationLogs: [
      {
        id: `log-undo-${Date.now()}`,
        timestamp: new Date().toISOString(),
        ruleId: 'manual',
        summary: `Rückgängig ausgeführt: Zustand vor «${snap.label}» wiederhergestellt.`,
        mode: 'manual',
      },
      ...restored.automationLogs,
    ],
  };
}

export function checkCustomRuleCondition(
  state: CockpitState,
  rule: CustomAutomationRule
): boolean {
  if (!rule.enabled) return false;
  const subjMatch = (subj?: string) =>
    !rule.subjectFilter || rule.subjectFilter === 'ALL' || subj === rule.subjectFilter;

  switch (rule.trigger) {
    case 'overdue_task':
      return state.pendingTasks.some(
        (t) => isTaskOverdue(t.dueDate, state.meta.activeDemoDate, t.status) && subjMatch(t.subject)
      );
    case 'exam_approaching': {
      const limit = rule.thresholdDays ?? state.ruleSettings.examRadarDays;
      return state.exams.some((ex) => {
        const d = diffDays(state.meta.activeDemoDate, ex.date);
        return d >= 0 && d <= limit && subjMatch(ex.subject);
      });
    }
    case 'student_sick': {
      const kw = state.meta.currentWeekNumber;
      const checks = state.weeklyChecks[kw] || {};
      const sickInCheck = Object.values(checks).some((v) => v === 'Krank');
      const sickInExam = state.exams.some((ex) =>
        ex.absences.some((a) => a.status !== 'completed')
      );
      return sickInCheck || sickInExam;
    }
    case 'print_batch_done':
      return state.printJobs.length > 0 && state.printJobs.every((j) => j.done);
    case 'after_debrief':
      return true;
  }
}

export function executeCustomRuleAction(
  state: CockpitState,
  rule: CustomAutomationRule
): CockpitState {
  const withUndo = pushUndoSnapshot(state, `Eigene Regel: ${rule.name}`);
  const snapId = withUndo.undoHistory[0]?.id;
  const now = new Date().toISOString();
  let next = { ...withUndo };

  if (rule.action === 'create_pending') {
    const task: PendingTask = {
      id: `pend-cr-${Date.now()}`,
      title: rule.actionText,
      category: 'material',
      dueDate: next.meta.activeDemoDate,
      subject: rule.subjectFilter && rule.subjectFilter !== 'ALL' ? rule.subjectFilter : undefined,
      status: 'open',
      source: `Regel: ${rule.name}`,
      createdAt: now,
    };
    next = { ...next, pendingTasks: [task, ...next.pendingTasks] };
  } else if (rule.action === 'create_print_job') {
    const job: PrintJob = {
      id: `print-cr-${Date.now()}`,
      title: rule.actionText,
      copies: 21,
      audienceLabel: '21× ganze Klasse',
      tonerMode: 'sw_toner_spar',
      category: 'arbeitsblatt',
      subject: rule.subjectFilter && rule.subjectFilter !== 'ALL' ? rule.subjectFilter : undefined,
      weekNumber: next.meta.currentWeekNumber + 1,
      done: false,
      previewType: 'summary',
    };
    next = { ...next, printJobs: [job, ...next.printJobs] };
  } else if (rule.action === 'create_sabina_handover') {
    const handover: SabinaHandover = {
      id: `sab-cr-${Date.now()}`,
      title: rule.actionText,
      dueDate: next.meta.activeDemoDate,
      done: false,
      note: `Automatisch aus Regel «${rule.name}»`,
    };
    next = { ...next, sabinaHandovers: [handover, ...next.sabinaHandovers] };
  }

  return {
    ...next,
    customRules: next.customRules.map((r) =>
      r.id === rule.id ? { ...r, lastTriggeredAt: now } : r
    ),
    automationLogs: [
      {
        id: `log-cr-${Date.now()}`,
        timestamp: now,
        ruleId: rule.id,
        summary: `Eigene Regel «${rule.name}» ausgeführt: ${rule.actionText}`,
        mode: rule.mode === 'auto' ? 'auto' : 'confirmed',
        undoSnapshotId: snapId,
      },
      ...next.automationLogs,
    ],
  };
}

export function evaluateCustomRule(
  state: CockpitState,
  rule: CustomAutomationRule
): { triggered: boolean; nextState: CockpitState } {
  if (!checkCustomRuleCondition(state, rule)) {
    return { triggered: false, nextState: state };
  }

  if (rule.mode === 'auto') {
    return { triggered: true, nextState: executeCustomRuleAction(state, rule) };
  }

  const already = state.proposals.some(
    (p) => p.payload.type === 'custom_rule_action' && p.payload.customRuleId === rule.id
  );
  if (already) return { triggered: true, nextState: state };

  const proposal: AutomationProposal = {
    id: `prop-cr-${rule.id}-${Date.now()}`,
    ruleId: 'debrief_sync',
    title: `Eigene Regel: ${rule.name}`,
    description: rule.actionText,
    createdAt: new Date().toISOString(),
    payload: {
      type: 'custom_rule_action',
      customRuleId: rule.id,
      action: rule.action,
      actionText: rule.actionText,
      subjectFilter: rule.subjectFilter,
    },
  };

  return {
    triggered: true,
    nextState: {
      ...state,
      proposals: [proposal, ...state.proposals],
    },
  };
}
