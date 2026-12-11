import { describe, expect, it } from 'vitest';
import { createDemoState } from '../../data/demoState';
import { applyUndoSnapshot, evaluateCustomRule } from './customRules';

describe('customRules & Undo', () => {
  it('führt eine eigene Regel im Vollautomatisch-Modus aus und macht sie per Undo rückgängig', () => {
    const state = createDemoState();
    const rule = {
      ...state.customRules[0],
      mode: 'auto' as const,
    };
    const beforeCount = state.sabinaHandovers.length;

    const { triggered, nextState } = evaluateCustomRule(state, rule);
    expect(triggered).toBe(true);
    expect(nextState.sabinaHandovers.length).toBe(beforeCount + 1);

    const snapId = nextState.automationLogs[0].undoSnapshotId;
    expect(snapId).toBeDefined();

    const restored = applyUndoSnapshot(nextState, snapId!);
    expect(restored.sabinaHandovers.length).toBe(beforeCount);
    expect(restored.automationLogs[0].summary).toContain('Rückgängig ausgeführt');
  });
});
