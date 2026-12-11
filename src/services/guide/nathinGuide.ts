import { SUBJECTS } from '../../data/constants';
import type { CockpitState, GuideFocusTarget, NavTabId } from '../../types/cockpit';
import { diffDays, formatSwissDate, getNextSchoolDay, isTaskOverdue } from '../../utils/swissDate';
import { evaluateExamStoffGarantie } from '../automations/automationEngine';
import { auditGrobplanung, isLessonReviewed } from '../planning/planningAudit';

export type NathinGuidePriority = 'critical' | 'high' | 'medium' | 'low';

export interface NathinGuideAction {
  id: string;
  priority: NathinGuidePriority;
  category:
    | 'conflict'
    | 'overdue_task'
    | 'proposal'
    | 'exam_stoff'
    | 'exam_makeup'
    | 'feinplanung_review'
    | 'grobplanung'
    | 'print_job'
    | 'sabina'
    | 'friday_check';
  badgeLabel: string;
  message: string;
  ctaLabel: string;
  targetTab: NavTabId;
  focusTarget?: GuideFocusTarget;
}

export function buildNathinGuideQueue(state: CockpitState): NathinGuideAction[] {
  const actions: NathinGuideAction[] = [];
  const activeDate = state.meta.activeDemoDate;
  const nextDay = getNextSchoolDay(activeDate);

  // 1. Drive-Konflikte (höchste Dringlichkeit)
  for (const conflict of state.sync.conflicts) {
    actions.push({
      id: `guide-conflict-${conflict.id}`,
      priority: 'critical',
      category: 'conflict',
      badgeLabel: 'Drive-Konflikt',
      message: `Konflikt bei «${conflict.fileName}» erkannt — zuerst entscheiden, welche Version gilt.`,
      ctaLabel: 'Konflikt lösen',
      targetTab: 'einstellungen',
      focusTarget: { type: 'conflict', id: conflict.id },
    });
  }

  // 2. Überfällige Pendenzen (jede einzelne direkt ansteuerbar)
  const overdueTasks = state.pendingTasks
    .filter((t) => isTaskOverdue(t.dueDate, activeDate, t.status))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  for (const task of overdueTasks) {
    actions.push({
      id: `guide-overdue-${task.id}`,
      priority: 'critical',
      category: 'overdue_task',
      badgeLabel: 'Überfällige Pendenz',
      message: `Überfällig seit ${formatSwissDate(task.dueDate)}: «${task.title}»`,
      ctaLabel: 'Direkt zur Pendenz',
      targetTab: 'pendenzen',
      focusTarget: { type: 'task', id: task.id },
    });
  }

  // 3. Offene 1-Klick-Automations-Vorschläge
  for (const prop of state.proposals) {
    actions.push({
      id: `guide-prop-${prop.id}`,
      priority: 'high',
      category: 'proposal',
      badgeLabel: '1-Klick-Vorschlag',
      message: `${prop.title} — wartet im Start-Cockpit auf deine Freigabe.`,
      ctaLabel: 'Im Cockpit prüfen',
      targetTab: 'cockpit',
      focusTarget: { type: 'proposal', id: prop.id },
    });
  }

  // 4. Prüfungs-Stoff-Garantie innerhalb 14 Tage
  const upcomingExams = state.exams
    .filter((ex) => {
      const d = diffDays(activeDate, ex.date);
      return d >= 0 && d <= 14;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  for (const ex of upcomingExams) {
    const guarantee = evaluateExamStoffGarantie(ex, state.lessons);
    if (!guarantee.ok) {
      actions.push({
        id: `guide-stoff-${ex.id}`,
        priority: 'high',
        category: 'exam_stoff',
        badgeLabel: 'Prüfungs-Vorlauf',
        message: `Stoff-Garantie für «${ex.title}» (${formatSwissDate(ex.date)}): noch ${guarantee.pendingLessons.length} Lektion(en) nicht auf ✅.`,
        ctaLabel: 'Prüfung prüfen',
        targetTab: 'pruefungen',
        focusTarget: { type: 'exam', id: ex.id },
      });
    }
  }

  // 5. Offene Nachhol-Prüfungen
  for (const ex of state.exams) {
    const openAbsences = ex.absences.filter((a) => a.status !== 'completed');
    if (openAbsences.length > 0) {
      const names = openAbsences
        .map((a) => state.students.find((s) => s.id === a.studentId)?.initials || a.studentId)
        .join(', ');
      actions.push({
        id: `guide-makeup-${ex.id}`,
        priority: 'high',
        category: 'exam_makeup',
        badgeLabel: 'Nachhol-Prüfung',
        message: `${openAbsences.length} Nachholtermin(e) offen bei «${ex.title}» (${names}).`,
        ctaLabel: 'Nachholen planen',
        targetTab: 'pruefungen',
        focusTarget: { type: 'exam', id: ex.id },
      });
    }
  }

  // 6. Ungeprüfte Feinplanungen (nächster Schultag zuerst, dann aktuelle Woche)
  const immediateUnreviewed = state.lessons
    .filter(
      (l) =>
        !l.isCancelled &&
        !isLessonReviewed(l) &&
        (l.date === nextDay.date || l.weekNumber === state.meta.currentWeekNumber)
    )
    .sort((a, b) => {
      const aNext = a.date === nextDay.date ? 0 : 1;
      const bNext = b.date === nextDay.date ? 0 : 1;
      if (aNext !== bNext) return aNext - bNext;
      return a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime);
    });

  if (immediateUnreviewed.length > 0) {
    const first = immediateUnreviewed[0];
    actions.push({
      id: `guide-fein-${first.id}`,
      priority: 'high',
      category: 'feinplanung_review',
      badgeLabel: 'Feinplanung durchdenken',
      message: `${immediateUnreviewed.length} Feinplanung(en) für ${nextDay.weekday} / KW ${state.meta.currentWeekNumber} noch ungeprüft — als Nächstes: ${SUBJECTS[first.subject].shortName} «${first.title}».`,
      ctaLabel: 'Jetzt durchdenken',
      targetTab: 'planung',
      focusTarget: { type: 'feinplanung_review', id: first.id },
    });
  }

  // 7. Grobplanungs-Lücken & Warnungen
  const grobAudit = auditGrobplanung(state);
  const importantGrobIssues = grobAudit.issues
    .filter(
      (i) =>
        (i.severity === 'error' || i.severity === 'warning') &&
        i.category !== 'feinplanung_review'
    )
    .slice(0, 3);

  for (const issue of importantGrobIssues) {
    actions.push({
      id: `guide-grob-${issue.id}`,
      priority: 'medium',
      category: 'grobplanung',
      badgeLabel: 'Grobplanung-Check',
      message: issue.title,
      ctaLabel: 'Im Planungs-Check öffnen',
      targetTab: 'planung',
      focusTarget: { type: 'grobplanung', id: issue.id },
    });
  }

  // 8. Offene Druckaufträge
  const openPrints = state.printJobs.filter((j) => !j.done);
  if (openPrints.length > 0) {
    actions.push({
      id: `guide-print-${openPrints[0].id}`,
      priority: 'medium',
      category: 'print_job',
      badgeLabel: 'Druck-Batch',
      message: `Noch ${openPrints.length} Druckauftrag/Druckaufträge offen — nächster: ${openPrints[0].copies}× ${openPrints[0].title}.`,
      ctaLabel: 'Zum Druck-Batch',
      targetTab: 'druckbatch',
      focusTarget: { type: 'print', id: openPrints[0].id },
    });
  }

  // 9. Fällige Sabina-Übergaben (überfällig oder innerhalb 2 Tage)
  const urgentSabina = state.sabinaHandovers.filter(
    (h) => !h.done && diffDays(activeDate, h.dueDate) <= 2
  );
  if (urgentSabina.length > 0) {
    actions.push({
      id: `guide-sabina-${urgentSabina[0].id}`,
      priority: 'medium',
      category: 'sabina',
      badgeLabel: 'Übergabe Sabina',
      message: `Übergabe an ${state.meta.teacherPartner} fällig (${formatSwissDate(urgentSabina[0].dueDate)}): «${urgentSabina[0].title}».`,
      ctaLabel: 'Zum Sabina-Hub',
      targetTab: 'hub',
      focusTarget: { type: 'handover', id: urgentSabina[0].id },
    });
  }

  // 10. Freitags-Check falls am Freitag oder bereits angefangen und noch offen
  const currentChecks = state.weeklyChecks[state.meta.currentWeekNumber] || {};
  const checkedCount = state.students.filter((s) => Boolean(currentChecks[s.id])).length;
  if (
    checkedCount < state.students.length &&
    (nextDay.weekday === 'Fr' && checkedCount > 0)
  ) {
    actions.push({
      id: `guide-friday-kw${state.meta.currentWeekNumber}`,
      priority: 'low',
      category: 'friday_check',
      badgeLabel: 'Freitags-Check',
      message: `Freitags-Check KW ${state.meta.currentWeekNumber}: ${checkedCount}/${state.students.length} SuS erfasst.`,
      ctaLabel: 'Check fortsetzen',
      targetTab: 'freitagscheck',
    });
  }

  return actions;
}
