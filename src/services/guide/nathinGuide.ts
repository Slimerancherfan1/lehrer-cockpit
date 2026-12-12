import { SUBJECTS } from '../../data/constants';
import type { CockpitState, GuideFocusTarget, NavTabId } from '../../types/cockpit';
import {
  diffDays,
  formatSwissDate,
  formatSwissDateShort,
  getNextSchoolDay,
  isTaskOverdue,
} from '../../utils/swissDate';
import { evaluateExamStoffGarantie } from '../automations/automationEngine';
import { auditGrobplanung } from '../planning/planningAudit';
import { evaluateTeachingReadiness } from '../planning/readinessEngine';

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

  const readiness = evaluateTeachingReadiness(state);

  // 2b. Dringende Unterrichts-Sicherheit für den nächsten Schultag
  if (readiness.nextDayStatus === 'missing_lessons') {
    const prefix =
      readiness.daysUntil === 0
        ? `Heute (${readiness.weekdayFull}, ${formatSwissDateShort(nextDay.date)})`
        : readiness.daysUntil === 1
          ? `Morgen (${readiness.weekdayFull}, ${formatSwissDateShort(nextDay.date)})`
          : `Am ${readiness.weekdayFull} (${formatSwissDateShort(nextDay.date)})`;
    actions.push({
      id: `guide-next-missing-kw${nextDay.weekNumber}`,
      priority: readiness.daysUntil <= 2 ? 'critical' : 'high',
      category: 'feinplanung_review',
      badgeLabel: 'Feinplanung fehlt!',
      message: `${prefix} geht es weiter — noch keine Lektionen/Feinplanungen für KW ${nextDay.weekNumber} erfasst!`,
      ctaLabel: 'Jetzt anlegen & prüfen',
      targetTab: 'planung',
      focusTarget: { type: 'feinplanung_review' },
    });
  } else if (readiness.nextDayStatus === 'unreviewed') {
    const first = readiness.nextDayUnreviewed[0];
    const prefix =
      readiness.daysUntil === 0
        ? `Heute (${readiness.weekdayFull}, ${formatSwissDateShort(nextDay.date)})`
        : readiness.daysUntil === 1
          ? `Morgen (${readiness.weekdayFull}, ${formatSwissDateShort(nextDay.date)})`
          : `Am ${readiness.weekdayFull} (${formatSwissDateShort(nextDay.date)})`;
    actions.push({
      id: `guide-fein-next-${first.id}`,
      priority: readiness.daysUntil <= 2 ? 'critical' : 'high',
      category: 'feinplanung_review',
      badgeLabel: 'Unterrichts-Ready?',
      message: `${prefix} geht es weiter — ${readiness.nextDayUnreviewed.length}/${readiness.nextDayLessons.length} Feinplanungen noch nicht durchgespielt! Nächste: ${SUBJECTS[first.subject].shortName} «${first.title}».`,
      ctaLabel: 'Jetzt durchspielen',
      targetTab: 'planung',
      focusTarget: { type: 'feinplanung_review', id: first.id },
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

  // 6. Weitere ungeprüfte Feinplanungen & fehlende Wochen im 2-Wochen-Horizont
  const remainingMissingWeeks = readiness.twoWeekHorizon.missingWeekSlots.filter(
    (m) => !(m.weekNumber === nextDay.weekNumber && readiness.nextDayStatus === 'missing_lessons')
  );
  for (const mw of remainingMissingWeeks.slice(0, 2)) {
    actions.push({
      id: `guide-horizon-missing-kw${mw.weekNumber}`,
      priority: 'high',
      category: 'grobplanung',
      badgeLabel: '2-Wochen-Horizont',
      message: `KW ${mw.weekNumber} (${mw.label}): Noch ${mw.expectedCount - mw.existingCount} Lektion(en) nicht erfasst.`,
      ctaLabel: 'Woche ergänzen',
      targetTab: 'planung',
      focusTarget: { type: 'feinplanung_review' },
    });
  }

  const remainingUnreviewed = readiness.twoWeekHorizon.unreviewedLessons.filter(
    (l) => l.date !== nextDay.date
  );
  if (remainingUnreviewed.length > 0) {
    const firstRem = remainingUnreviewed[0];
    actions.push({
      id: `guide-fein-horizon-${firstRem.id}`,
      priority: 'high',
      category: 'feinplanung_review',
      badgeLabel: 'Feinplanung durchspielen',
      message: `Kommende 2 Wochen: Noch ${remainingUnreviewed.length} Feinplanung(en) offen — als Nächstes KW ${firstRem.weekNumber} (${firstRem.weekday}): ${SUBJECTS[firstRem.subject].shortName} «${firstRem.title}».`,
      ctaLabel: 'Jetzt durchspielen',
      targetTab: 'planung',
      focusTarget: { type: 'feinplanung_review', id: firstRem.id },
    });
  }

  // 6b. Ungefähre / unbestätigte Prüfungstermine (in den nächsten 45 Tagen)
  for (const ex of readiness.examReadiness.unconfirmedExams) {
    const daysLeft = diffDays(activeDate, ex.date);
    if (daysLeft >= 0 && daysLeft <= 45) {
      actions.push({
        id: `guide-exam-tentative-${ex.id}`,
        priority: 'medium',
        category: 'exam_stoff',
        badgeLabel: 'Prüfungsdatum klären',
        message: `${SUBJECTS[ex.subject].shortName}: Termin «${ex.title}» (${formatSwissDate(ex.date)}) steht noch auf «Ungefähr».`,
        ctaLabel: 'Im Prüfungs-Radar klären',
        targetTab: 'pruefungen',
        focusTarget: { type: 'exam', id: ex.id },
      });
    }
  }

  // 7. Grobplanungs-Lücken & Warnungen
  const coveredMissingWeeks = new Set(
    readiness.twoWeekHorizon.missingWeekSlots.map((m) => m.weekNumber)
  );
  if (readiness.nextDayStatus === 'missing_lessons') {
    coveredMissingWeeks.add(nextDay.weekNumber);
  }
  const grobAudit = auditGrobplanung(state);
  const importantGrobIssues = grobAudit.issues
    .filter(
      (i) =>
        (i.severity === 'error' || i.severity === 'warning') &&
        i.category !== 'feinplanung_review' &&
        !(i.category === 'missing_lessons' && coveredMissingWeeks.has(i.weekNumber))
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
