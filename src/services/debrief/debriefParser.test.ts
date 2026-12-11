import { describe, expect, it } from 'vitest';
import { createDemoState } from '../../data/demoState';
import { parseDebriefInput } from './debriefParser';

describe('parseDebriefInput', () => {
  it('zerlegt das exakte Auftrags-Beispiel sauber in Status, Beobachtung und Druck-Pendenz', () => {
    const state = createDemoState();
    const input =
      'Französisch GA fertig, EA nur halb, bei L.M. super Mitarbeit notieren, 3 Blätter für HK A nachdrucken';

    const result = parseDebriefInput(input, state);

    expect(result.statusUpdates).toHaveLength(2);
    expect(result.statusUpdates[0]).toMatchObject({
      subject: 'franzoesisch',
      scope: 'GA',
      newStatus: 'done',
    });
    expect(result.statusUpdates[1]).toMatchObject({
      subject: 'franzoesisch',
      scope: 'EA',
      newStatus: 'partial',
    });

    expect(result.observations).toHaveLength(1);
    expect(result.observations[0]).toMatchObject({
      studentId: 'S11',
      studentInitials: 'L.M.',
      text: 'Super Mitarbeit',
    });

    expect(result.newTasks).toHaveLength(1);
    expect(result.newTasks[0]).toMatchObject({
      category: 'drucken',
    });
    expect(result.newTasks[0].title).toContain('3 Blätter für HK A nachdrucken');
  });

  it('erkennt M&I HK A und Abwesenheitshinweise korrekt', () => {
    const state = createDemoState();
    const input =
      'M&I HK A teilweise, bei M.K. krank notieren, Sabina Rückmeldung weiterleiten';

    const result = parseDebriefInput(input, state);

    expect(result.statusUpdates[0]).toMatchObject({
      subject: 'mi',
      halfClass: 'HK_A',
      newStatus: 'partial',
    });
    expect(result.observations[0]).toMatchObject({
      studentInitials: 'M.K.',
      isAbsenceHint: true,
    });
    expect(result.newTasks[0]).toMatchObject({
      category: 'sabina',
    });
  });

  it('erkennt frei gewählte Schüler-Pseudonyme (z. B. Fuchs, Luna) sicher im Debrief', () => {
    const state = createDemoState();
    state.students[0] = { ...state.students[0], initials: 'Fuchs' };
    state.students[1] = { ...state.students[1], initials: 'Luna' };

    const input = 'bei Fuchs sehr aufmerksam mitgearbeitet, für Luna krank notieren';
    const result = parseDebriefInput(input, state);

    expect(result.observations).toHaveLength(2);
    expect(result.observations[0]).toMatchObject({
      studentId: 'S01',
      studentInitials: 'Fuchs',
      text: 'Sehr aufmerksam mitgearbeitet',
    });
    expect(result.observations[1]).toMatchObject({
      studentId: 'S02',
      studentInitials: 'Luna',
      isAbsenceHint: true,
      text: 'Krank',
    });
  });
});
