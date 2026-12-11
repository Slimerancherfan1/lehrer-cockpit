import { describe, expect, it } from 'vitest';
import { createDemoState } from '../../data/demoState';
import { parseDebriefInput } from '../debrief/debriefParser';
import {
  applyDebriefResult,
  confirmAutomationProposal,
  evaluateExamStoffGarantie,
  executeWeekClose,
  runExam14DayRadarRule,
} from './automationEngine';

describe('automationEngine', () => {
  it('Regel 1: erzeugt im Vorschau-Modus einen Übertrags-Vorschlag bei teilweiser EA', () => {
    const state = createDemoState();
    const parsed = parseDebriefInput(
      'Französisch GA fertig, EA nur halb, bei L.M. super Mitarbeit notieren',
      state
    );

    const next = applyDebriefResult(state, parsed);
    const carryProposal = next.proposals.find(
      (p) => p.payload.type === 'debrief_carryover'
    );

    expect(carryProposal).toBeDefined();
    expect(next.observations[0].studentId).toBe('S11');
    expect(next.observations[0].text).toBe('Super Mitarbeit');

    if (carryProposal) {
      const confirmed = confirmAutomationProposal(next, carryProposal.id);
      expect(confirmed.wochenblaetter[49].carryOverSourceCount).toBeGreaterThan(
        state.wochenblaetter[49].carryOverSourceCount
      );
    }
  });

  it('Regel 1 & 3: spiegelt M&I HK A im Vollautomatisch-Modus direkt auf HK B', () => {
    const state = createDemoState();
    state.automationRules = state.automationRules.map((r) =>
      r.id === 'mi_halfclass_sync' ? { ...r, mode: 'auto' } : r
    );
    state.proposals = [];

    const parsed = parseDebriefInput('M&I HK A erledigt', state);
    const next = applyDebriefResult(state, parsed);

    const hkb = next.lessons.find((l) => l.id === 'kw48-fr-mi-hkb');
    expect(hkb?.hkASyncedToHkB).toBe(true);
    expect(hkb?.notes).toContain('Steckbrief gestartet');
  });

  it('Regel 2: schliesst KW 48 ab, archiviert sie und setzt KW 49 auf current', () => {
    const state = createDemoState();
    const closed = executeWeekClose(state);

    expect(closed.meta.currentWeekNumber).toBe(49);
    expect(closed.weeks.find((w) => w.weekNumber === 48)?.status).toBe('archived');
    expect(closed.weeks.find((w) => w.weekNumber === 49)?.status).toBe('current');
    expect(closed.wochenblaetter[49]).toBeDefined();
  });

  it('Regel 4: prüft Prüfungs-Stoff-Garantie und erzeugt 14-Tage-Vorlauf-Vorschlag', () => {
    const state = createDemoState();
    const meuhDay = state.exams.find((e) => e.id === 'exam-meuh-day')!;
    const guaranteeBefore = evaluateExamStoffGarantie(meuhDay, state.lessons);

    expect(guaranteeBefore.ok).toBe(false);
    expect(guaranteeBefore.pendingLessons.length).toBeGreaterThan(0);

    const radarState = runExam14DayRadarRule(state);
    expect(
      radarState.proposals.some(
        (p) => p.payload.type === 'exam_14day_prep' && p.payload.examId === 'exam-meuh-day'
      )
    ).toBe(true);
  });
});
