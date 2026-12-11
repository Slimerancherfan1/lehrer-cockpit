import { describe, expect, it } from 'vitest';
import { createDemoState } from '../../data/demoState';
import {
  calculateClassGradeStats,
  calculateSwissExactGrade,
  calculateWeightedSubjectAverages,
  roundToHalfGrade,
} from './swissGrade';

describe('swissGrade', () => {
  it('berechnet Note exakt nach Schweizer Formel und rundet auf halbe Noten', () => {
    expect(calculateSwissExactGrade(20, 20)).toBe(6);
    expect(calculateSwissExactGrade(0, 20)).toBe(1);
    expect(calculateSwissExactGrade(12, 20)).toBe(4);
    expect(roundToHalfGrade(4.74)).toBe(4.5);
    expect(roundToHalfGrade(4.75)).toBe(5);
    expect(roundToHalfGrade(5.26)).toBe(5.5);
  });

  it('berechnet Klassenschnitt & 0.5x-Gewichtung bei Französisch-Vokabulartests korrekt', () => {
    const state = createDemoState();
    const vok1 = state.exams.find((e) => e.id === 'exam-vok1')!;
    const sheet1 = state.gradeSheets['exam-vok1'];
    const stats = calculateClassGradeStats(sheet1, vok1.weight);

    expect(stats.gradedCount).toBe(20); // 21 SuS minus M.K. (abwesend)
    expect(stats.weight).toBe(0.5);
    expect(stats.averageExact).toBeGreaterThan(4.5);

    // Zweite Prüfung (1.0x) mit festem Durchschnitt 6.0 simulieren -> 0.5x vs 1.0x Gewichtung prüfen
    const meuhSheet = structuredClone(state.gradeSheets['exam-meuh-day']);
    Object.values(meuhSheet.entries).forEach((e) => {
      e.achievedPoints = 30;
    });
    const weighted = calculateWeightedSubjectAverages(state.exams, {
      ...state.gradeSheets,
      'exam-meuh-day': meuhSheet,
    });
    const franzAvg = weighted.find((w) => w.subject === 'franzoesisch')!;
    const expectedWeighted = Number(
      (((stats.averageExact! * 0.5 + 6.0 * 1.0) / 1.5)).toFixed(2)
    );
    expect(franzAvg.weightedClassAvg).toBe(expectedWeighted);
  });
});
