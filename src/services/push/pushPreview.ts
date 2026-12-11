import type { CockpitState } from '../../types/cockpit';
import { diffDays, isTaskOverdue } from '../../utils/swissDate';

export interface PushReminderPreview {
  subject: string;
  lines: string[];
}

/**
 * Erzeugt die exakte 5-Zeilen-Zusammenfassung, wie sie push-reminder.gs
 * am Sonntagabend (18:00) und Donnerstagabend (18:00) per Mail verschickt.
 */
export function buildPushReminderPreview(state: CockpitState): PushReminderPreview {
  const activeDate = state.meta.activeDemoDate;
  const kw = state.meta.currentWeekNumber;

  const openPrints = state.printJobs.filter((j) => !j.done);
  const overdueTasks = state.pendingTasks.filter((t) =>
    isTaskOverdue(t.dueDate, activeDate, t.status)
  );
  const openMakeups = state.exams.flatMap((ex) =>
    ex.absences
      .filter((a) => a.status !== 'completed')
      .map((a) => {
        const s = state.students.find((st) => st.id === a.studentId);
        return `${s?.initials || a.studentId} (${ex.title})`;
      })
  );
  const upcomingExams = state.exams.filter((ex) => {
    const d = diffDays(activeDate, ex.date);
    return d >= 0 && d <= state.ruleSettings.examRadarDays;
  });

  const subject = `Cockpit-Push (KW ${kw}): ${openPrints.length} Druck · ${overdueTasks.length} überfällig · ${openMakeups.length} Nachholen`;

  const g = state.gamification;
  const pinned = g?.realLifeRewards?.find((r) => r.id === g.pinnedRewardId);

  const lines = [
    `1) Druck-Batch: ${openPrints.length} Auftrag/Aufträge offen${openPrints[0] ? ` (${openPrints[0].title})` : ' (alles gedruckt)'}`,
    `2) Überfällige Pendenzen: ${overdueTasks.length}${overdueTasks[0] ? ` — z. B. ${overdueTasks[0].title}` : ' (keine überfälligen)'}`,
    `3) Offene Nachhol-Prüfungen: ${openMakeups.length}${openMakeups[0] ? ` — ${openMakeups[0]}` : ' (keine offenen)'}`,
    `4) Prüfungen in <= ${state.ruleSettings.examRadarDays} Tagen: ${upcomingExams.length}${upcomingExams[0] ? ` (${upcomingExams[0].title})` : ''}`,
    '5) Direktlink ins Cockpit: <COCKPIT_URL>',
    ...(g
      ? [
          `6) Abenteuer-Stand: Lv. ${g.level} · ${g.coins} Coins · ${g.stars} Sterne${pinned ? ` (Ziel: ${pinned.title})` : ''}`,
        ]
      : []),
  ];

  return { subject, lines };
}
