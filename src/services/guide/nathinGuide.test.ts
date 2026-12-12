import { describe, expect, it } from 'vitest';
import { createDemoState } from '../../data/demoState';
import { buildNathinGuideQueue } from './nathinGuide';

describe('buildNathinGuideQueue', () => {
  it('priorisiert Konflikte und überfällige Pendenzen ganz vorne mit Direktziel', () => {
    const state = createDemoState();
    const queue = buildNathinGuideQueue(state);

    expect(queue.length).toBeGreaterThan(0);
    // Im Demo-Datensatz gibt es überfällige Pendenzen -> direkt am Anfang
    expect(queue[0].category).toBe('overdue_task');
    expect(queue[0].priority).toBe('critical');
    expect(queue[0].targetTab).toBe('pendenzen');
    expect(queue[0].focusTarget?.type).toBe('task');
    expect(queue[0].focusTarget?.id).toBeTruthy();

    // Wenn ein Drive-Konflikt existiert, steht dieser an Position 0
    state.sync.conflicts.push({
      id: 'c-1',
      fileKey: 'wochenblatt',
      fileName: 'Wochenblatt_KW48',
      fileId: 'f-1',
      driveModifiedTime: '2026-11-26T18:00:00Z',
      lastKnownModifiedTime: '2026-11-26T17:00:00Z',
      driveSummary: 'Drive',
      cockpitSummary: 'Cockpit',
      detectedAt: '2026-11-26T18:01:00Z',
    });
    const withConflict = buildNathinGuideQueue(state);
    expect(withConflict[0].category).toBe('conflict');
    expect(withConflict[0].targetTab).toBe('einstellungen');
  });

  it('rückt automatisch nach und liefert leere Queue, wenn alles abgearbeitet ist', () => {
    const state = createDemoState();
    state.pendingTasks = state.pendingTasks.map((t) => ({ ...t, status: 'done' }));
    state.proposals = [];
    state.exams = state.exams
      .filter((ex) => ex.id === 'exam-vok1')
      .map((ex) => ({
        ...ex,
        absences: [],
        requiredLessonIds: [],
      }));
    state.lessons = state.lessons.map((l) => ({
      ...l,
      status: 'done',
      carryOverNote: undefined,
      hkASyncedToHkB: true,
      review: {
        reviewed: true,
        checklist: {
          contentChecked: true,
          materialsChecked: true,
          differentiationChecked: true,
        },
      },
    }));
    state.weeks = state.weeks.filter((w) => w.weekNumber <= 49);
    state.printJobs = state.printJobs.map((j) => ({ ...j, done: true }));
    state.sabinaHandovers = state.sabinaHandovers.map((h) => ({ ...h, done: true }));
    state.weeklyChecks = {};

    const cleanQueue = buildNathinGuideQueue(state);
    expect(cleanQueue).toEqual([]);
  });

  it('warnt kritisch, wenn am kommenden Montag (nächste Woche) noch keine Feinplanungen erfasst sind', () => {
    const state = createDemoState();
    state.meta.activeDemoDate = '2026-12-12';
    state.meta.currentWeekNumber = 50;

    const queue = buildNathinGuideQueue(state);
    const nextMondayAlert = queue.find(
      (a) => a.category === 'feinplanung_review' && a.priority === 'critical'
    );
    expect(nextMondayAlert).toBeDefined();
    expect(nextMondayAlert?.message).toContain('Montag');
    expect(nextMondayAlert?.message).toContain('KW 51');
  });
});
