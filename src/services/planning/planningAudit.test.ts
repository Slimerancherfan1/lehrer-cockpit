import { describe, expect, it } from 'vitest';
import { createDemoState } from '../../data/demoState';
import {
  analyzeLessonFeinplanungHints,
  auditGrobplanung,
  buildStandardWeekLessons,
} from './planningAudit';

describe('planningAudit', () => {
  it('erkennt unvollständige Grobplanung, fehlende Wochenlektionen und offene Feinplanungs-Reviews', () => {
    const state = createDemoState();
    const report = auditGrobplanung(state);

    // Im Demo-Datensatz hat KW 50/51 standardmässig noch 0 Lektionen -> Fehler erkannt
    const missingKw50 = report.issues.find(
      (i) => i.weekNumber === 50 && i.category === 'missing_lessons' && i.severity === 'error'
    );
    expect(missingKw50).toBeDefined();

    // Am Fr 04.12. liegen 2 Prüfungen -> Hinweis auf Prüfungs-Dichte
    const examLoad = report.issues.find(
      (i) => i.weekNumber === 49 && i.category === 'exam_load'
    );
    expect(examLoad).toBeDefined();

    // Ungeprüfte Feinplanungen werden gezählt
    expect(report.unreviewedUpcomingLessons.length).toBeGreaterThan(0);
    expect(report.reviewedUpcomingLessons).toBe(0);
  });

  it('erzeugt 6 Standard-Lektionen für eine leere Schulwoche und schliesst damit die Lücke', () => {
    const state = createDemoState();
    const kw50 = state.weeks.find((w) => w.weekNumber === 50)!;
    const generated = buildStandardWeekLessons(kw50);

    expect(generated).toHaveLength(6);
    expect(generated.filter((l) => l.weekday === 'Mo')).toHaveLength(2);
    expect(generated.filter((l) => l.weekday === 'Fr')).toHaveLength(4);

    state.lessons.push(...generated);
    const updatedReport = auditGrobplanung(state);
    const missingKw50 = updatedReport.issues.find(
      (i) => i.weekNumber === 50 && i.category === 'missing_lessons'
    );
    expect(missingKw50).toBeUndefined();
  });

  it('erkennt konkrete Feinplanungs-Hinweise (z. B. HK A Abgleich oder fehlende Technik-Reservation)', () => {
    const state = createDemoState();
    const miLesson = state.lessons.find((l) => l.id === 'kw48-mo-mi-hka')!;
    const hints = analyzeLessonFeinplanungHints(miLesson, state);
    expect(hints.some((h) => h.includes('Halbklasse B'))).toBe(true);

    const noResLesson = {
      ...miLesson,
      reservations: [],
      materials: ['iPad-Koffer', 'Arbeitsblatt 21× drucken'],
      hkASyncedToHkB: true,
    };
    const hints2 = analyzeLessonFeinplanungHints(noResLesson, state);
    expect(hints2.some((h) => h.includes('Technik/Geräte'))).toBe(true);
  });
});
