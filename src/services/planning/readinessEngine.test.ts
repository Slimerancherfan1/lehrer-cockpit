import { describe, expect, it } from 'vitest';
import { createDemoState } from '../../data/demoState';
import { analyzeLessonFeinplanungProblems } from './planningAudit';
import {
  applyTeacherReadinessMigration,
  buildGeminiLessonFixPrompt,
  buildSabinaExamAndTopicMessage,
  evaluateTeachingReadiness,
} from './readinessEngine';

describe('readinessEngine', () => {
  it('erkennt am Samstag (12.12.2026), dass am Montag (14.12., KW 51) noch Feinplanungen fehlen', () => {
    const state = createDemoState();
    state.meta.activeDemoDate = '2026-12-12';
    state.meta.currentWeekNumber = 50;

    const report = evaluateTeachingReadiness(state);
    expect(report.nextDay.date).toBe('2026-12-14');
    expect(report.nextDay.weekNumber).toBe(51);
    expect(report.nextDayStatus).toBe('missing_lessons');

    const nextMissingAlert = report.alerts.find(
      (a) => a.kind === 'next_day_missing'
    );
    expect(nextMissingAlert).toBeDefined();
    expect(nextMissingAlert?.severity).toBe('critical');
    expect(nextMissingAlert?.weekToGenerate).toBe(51);
  });

  it('erkennt ungeprüfte Feinplanungen für den nächsten Schultag und prüft 4-Fach-Prüfungsabdeckung', () => {
    const state = createDemoState();
    const report = evaluateTeachingReadiness(state);

    expect(report.nextDayStatus).toBe('unreviewed');
    expect(report.nextDayUnreviewed.length).toBeGreaterThan(0);

    // M&I hat im Demo-State keinen kommenden Test, Französisch hat einen ungefähren Termin
    expect(report.examReadiness.subjectCoverage.mi.status).toBe('missing');
    expect(report.examReadiness.subjectCoverage.franzoesisch.status).toBe(
      'tentative'
    );
    expect(report.examReadiness.unconfirmedExams.length).toBeGreaterThanOrEqual(1);
    expect(
      report.alerts.some((a) => a.kind === 'exam_unconfirmed')
    ).toBe(true);
    expect(report.alerts.some((a) => a.kind === 'exam_gaps')).toBe(true);
  });

  it('führt applyTeacherReadinessMigration idempotent aus und aktualisiert Wochenstatus', () => {
    const state = createDemoState();
    state.meta.activeDemoDate = '2026-12-12';

    const once = applyTeacherReadinessMigration(state);
    expect(once.meta.readinessPackVersion).toBe(1);
    expect(
      once.pendingTasks.some((t) => t.id === 'pend-readiness-nmg-thema')
    ).toBe(true);
    expect(
      once.pendingTasks.some((t) => t.id === 'pend-readiness-ipad-roadmap')
    ).toBe(true);
    expect(
      once.sabinaHandovers.some((h) => h.id === 'sab-readiness-termine')
    ).toBe(true);

    const kw48 = once.weeks.find((w) => w.weekNumber === 48);
    const kw50 = once.weeks.find((w) => w.weekNumber === 50);
    const kw51 = once.weeks.find((w) => w.weekNumber === 51);
    expect(kw48?.status).toBe('archived');
    expect(kw50?.status).toBe('current');
    expect(kw51?.status).toBe('upcoming');

    // Wenn User eine Pendenz entfernt und Migration erneut läuft, wird sie NICHT neu erzeugt
    const withoutNmg = {
      ...once,
      pendingTasks: once.pendingTasks.filter(
        (t) => t.id !== 'pend-readiness-nmg-thema'
      ),
    };
    const twice = applyTeacherReadinessMigration(withoutNmg);
    expect(twice.pendingTasks.length).toBe(withoutNmg.pendingTasks.length);
  });

  it('generiert Gemini-Fix-Prompt und Sabina-Prüfungsübersicht', () => {
    const state = createDemoState();
    const franzLesson = state.lessons.find((l) => l.id === 'kw48-fr-franz')!;
    const problems = analyzeLessonFeinplanungProblems(franzLesson, state);
    const prompt = buildGeminiLessonFixPrompt(franzLesson, problems);
    expect(prompt).toContain('Französisch');
    expect(prompt).toContain('Aussprache');

    const sabinaMsg = buildSabinaExamAndTopicMessage(state);
    expect(sabinaMsg).toContain('Sabina');
    expect(sabinaMsg).toContain('NMG');
    expect(sabinaMsg).toContain('Datum noch ungefähr');
  });
});
