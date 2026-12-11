import { describe, expect, it } from 'vitest';
import { createDemoState } from '../../data/demoState';
import type { PendingTask, PrintJob } from '../../types/cockpit';
import {
  classifyPrintJobSchedule,
  getNextPrintMondayWindow,
  getPlannedPrintMondayForDueDate,
  isPrintRelatedTask,
  syncPrintTasksToPrintJobs,
} from './printSync';

describe('printSync', () => {
  it('erkennt Druck- und Kopier-Pendenzen zuverlässig anhand Kategorie oder Titel', () => {
    expect(
      isPrintRelatedTask({
        category: 'drucken',
        title: 'Lernzielblatt vorbereiten',
      })
    ).toBe(true);

    expect(
      isPrintRelatedTask({
        category: 'material',
        title: 'Verben Lernzielkontrolle Drucken 18.12.',
      })
    ).toBe(true);

    expect(
      isPrintRelatedTask({
        category: 'material',
        title: '21× Arbeitsblatt kopieren',
      })
    ).toBe(true);

    expect(
      isPrintRelatedTask({
        category: 'korrigieren',
        title: 'Nachdrucken für HK B',
      })
    ).toBe(true);

    expect(
      isPrintRelatedTask({
        category: 'eltern_admin',
        title: 'Elterngespräch vorbereiten',
      })
    ).toBe(false);
  });

  it('berechnet das Montags-Druckfenster und ordnet Freitag + nächsten Montag korrekt zu', () => {
    // Freitag, 11.12.2026 -> Nächster Druck-Montag: 14.12.2026 (für Fr 18.12. & Mo 21.12.)
    const windowFr = getNextPrintMondayWindow('2026-12-11');
    expect(windowFr.isToday).toBe(false);
    expect(windowFr.printMonday).toBe('2026-12-14');
    expect(windowFr.fridayDate).toBe('2026-12-18');
    expect(windowFr.nextMondayDate).toBe('2026-12-21');

    expect(getPlannedPrintMondayForDueDate('2026-12-18')).toBe('2026-12-14');
    expect(getPlannedPrintMondayForDueDate('2026-12-21')).toBe('2026-12-14');
    expect(getPlannedPrintMondayForDueDate('2026-12-14')).toBe('2026-12-07');
    expect(getPlannedPrintMondayForDueDate('2026-11-27')).toBe('2026-11-23');

    const baseJob: PrintJob = {
      id: 'j-test',
      title: 'Verben Lernzielkontrolle Drucken',
      copies: 21,
      audienceLabel: '21× ganze Klasse',
      tonerMode: 'sw_toner_spar',
      category: 'pruefungstraining',
      weekNumber: 51,
      done: false,
      previewType: 'summary',
    };

    const classFr = classifyPrintJobSchedule(
      { ...baseJob, dueDate: '2026-12-18' },
      '2026-12-11',
      []
    );
    expect(classFr.bucket).toBe('next_monday');
    expect(classFr.plannedPrintMonday).toBe('2026-12-14');

    const classNextMo = classifyPrintJobSchedule(
      { ...baseJob, dueDate: '2026-12-21' },
      '2026-12-11',
      []
    );
    expect(classNextMo.bucket).toBe('next_monday');
    expect(classNextMo.plannedPrintMonday).toBe('2026-12-14');

    const classUrgentMo = classifyPrintJobSchedule(
      { ...baseJob, dueDate: '2026-12-14' },
      '2026-12-11',
      []
    );
    expect(classUrgentMo.bucket).toBe('urgent');

    const classLater = classifyPrintJobSchedule(
      { ...baseJob, dueDate: '2026-12-25' },
      '2026-12-11',
      []
    );
    expect(classLater.bucket).toBe('later');
    expect(classLater.plannedPrintMonday).toBe('2026-12-21');

    // Am Montag selbst (14.12.2026): isToday = true, Fr 18.12. & Mo 21.12. stehen im aktuellen Druckfenster
    const windowMo = getNextPrintMondayWindow('2026-12-14');
    expect(windowMo.isToday).toBe(true);
    expect(windowMo.printMonday).toBe('2026-12-14');
    const onMonday = classifyPrintJobSchedule(
      { ...baseJob, dueDate: '2026-12-18' },
      '2026-12-14',
      []
    );
    expect(onMonday.bucket).toBe('next_monday');
    expect(onMonday.urgencyNote).toContain('Heute drucken');
  });

  it('übernimmt neue Druck-Pendenzen idempotent in den Druck-Batch ohne Duplikate bei Demo-Daten', () => {
    const demo = createDemoState();
    const initialCount = demo.printJobs.length;

    // Bestehende Demo-Pendenzen (pend-3 & pend-4) dürfen keine Duplikate erzeugen
    const afterDemoSync = syncPrintTasksToPrintJobs(demo);
    expect(afterDemoSync.printJobs.length).toBe(initialCount);

    // Neue Druck-Pendenz (auch mit Kategorie 'material') wird verknüpft und als PrintJob angelegt
    const verbenTask: PendingTask = {
      id: 'pend-verben',
      title: 'Verben Lernzielkontrolle Drucken 18.12.',
      category: 'material',
      dueDate: '2026-12-18',
      subject: 'deutsch',
      status: 'open',
      source: 'Manuell im Cockpit',
      createdAt: '2026-12-11T22:00:00.000Z',
    };

    const withTask = syncPrintTasksToPrintJobs({
      ...demo,
      pendingTasks: [verbenTask, ...demo.pendingTasks],
    });

    expect(withTask.printJobs.length).toBe(initialCount + 1);
    const createdJob = withTask.printJobs.find(
      (j) => j.linkedTaskId === 'pend-verben'
    );
    expect(createdJob).toBeDefined();
    expect(createdJob?.dueDate).toBe('2026-12-18');
    expect(createdJob?.copies).toBe(21);
    expect(createdJob?.subject).toBe('deutsch');

    // Zweiter Durchlauf bleibt idempotent
    const secondRun = syncPrintTasksToPrintJobs(withTask);
    expect(secondRun).toBe(withTask);
    expect(secondRun.printJobs.length).toBe(initialCount + 1);
  });
});
