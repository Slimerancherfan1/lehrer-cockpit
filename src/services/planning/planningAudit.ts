import { SUBJECTS, SUBJECT_READINESS_PROMPTS, TIMETABLE_TEMPLATE } from '../../data/constants';
import type {
  CockpitState,
  LessonReviewState,
  LessonSlot,
  SchoolWeek,
} from '../../types/cockpit';
import {
  addDaysIso,
  createSchoolWeekForDate,
  diffDays,
  formatSwissDate,
  getMondayOfIsoWeek,
  getNextSchoolDay,
  isBielHolidayWeek,
} from '../../utils/swissDate';
import { evaluateExamStoffGarantie } from '../automations/automationEngine';

export interface GrobplanungIssue {
  id: string;
  weekNumber: number;
  severity: 'error' | 'warning' | 'info';
  category:
    | 'missing_lessons'
    | 'halfclass_sync'
    | 'exam_load'
    | 'wochenblatt'
    | 'time_budget'
    | 'feinplanung_review'
    | 'incomplete_lesson';
  title: string;
  description: string;
  suggestion: string;
  actionKind?:
    | 'generate_week_lessons'
    | 'open_feinplanung_review'
    | 'open_exams'
    | 'open_studio'
    | 'create_pending';
  lessonId?: string;
  examId?: string;
}

export interface WeekAuditSummary {
  week: SchoolWeek;
  plannedLessonCount: number;
  expectedLessonCount: number;
  reviewedLessonCount: number;
  hasWochenblatt: boolean;
  examsInWeek: number;
  carryOverCount: number;
  issueCount: number;
  errorCount: number;
  warningCount: number;
}

export interface GrobplanungAuditReport {
  issues: GrobplanungIssue[];
  weekSummaries: WeekAuditSummary[];
  totalUpcomingLessons: number;
  reviewedUpcomingLessons: number;
  unreviewedUpcomingLessons: LessonSlot[];
}

export function getDefaultLessonReview(): LessonReviewState {
  return {
    reviewed: false,
    checklist: {
      contentChecked: false,
      materialsChecked: false,
      differentiationChecked: false,
      teacherScriptChecked: false,
      homeworkChecked: false,
      subjectSpecificChecked: false,
    },
  };
}

export function isLessonReviewed(lesson: LessonSlot): boolean {
  return Boolean(lesson.review?.reviewed);
}

export interface LessonReadinessSummary {
  checkedCount: number;
  totalCount: number;
  status: 'ready' | 'in_progress' | 'not_started';
}

export function getLessonReadinessSummary(lesson: LessonSlot): LessonReadinessSummary {
  const totalCount = 6;
  const cl = lesson.review?.checklist;
  if (lesson.review?.reviewed) {
    const rawCount = cl
      ? [
          cl.contentChecked,
          cl.teacherScriptChecked ?? true,
          cl.materialsChecked,
          cl.differentiationChecked,
          cl.homeworkChecked ?? true,
          cl.subjectSpecificChecked ?? true,
        ].filter(Boolean).length
      : totalCount;
    return {
      checkedCount: Math.max(rawCount, 3),
      totalCount,
      status: 'ready',
    };
  }
  if (!cl) {
    return { checkedCount: 0, totalCount, status: 'not_started' };
  }
  const checkedCount = [
    cl.contentChecked,
    Boolean(cl.teacherScriptChecked),
    cl.materialsChecked,
    cl.differentiationChecked,
    Boolean(cl.homeworkChecked),
    Boolean(cl.subjectSpecificChecked),
  ].filter(Boolean).length;

  return {
    checkedCount,
    totalCount,
    status: checkedCount > 0 ? 'in_progress' : 'not_started',
  };
}

export function syncWeekStatusesForDate(
  weeks: SchoolWeek[],
  activeDate: string
): SchoolWeek[] {
  const activeMonday = getMondayOfIsoWeek(activeDate);
  return weeks.map((w) => {
    let status: SchoolWeek['status'];
    if (w.endDate < activeMonday) {
      status = 'archived';
    } else if (w.startDate <= activeDate && addDaysIso(w.endDate, 2) >= activeDate) {
      status = 'current';
    } else if (w.startDate > activeDate) {
      status = 'upcoming';
    } else {
      status = 'archived';
    }
    return w.status === status ? w : { ...w, status };
  });
}

export function isHolidayOrBreakWeek(week: Pick<SchoolWeek, 'startDate' | 'specialNote'>): boolean {
  if (isBielHolidayWeek(week.startDate)) return true;
  if (week.specialNote && /ferien|schulfrei|bilingual|ausfall/i.test(week.specialNote)) {
    return /ferien|schulfrei/i.test(week.specialNote);
  }
  return false;
}

export function getPlanningHorizonWeeks(state: CockpitState): {
  horizonWeeks: SchoolWeek[];
  missingHorizonWeeks: SchoolWeek[];
  nextSchoolDayWeek: number;
} {
  const nextDay = getNextSchoolDay(state.meta.activeDemoDate);
  const firstMonday = getMondayOfIsoWeek(nextDay.date);
  const horizonWeeks: SchoolWeek[] = [];
  const missingHorizonWeeks: SchoolWeek[] = [];

  let cursorMonday = firstMonday;
  let scanned = 0;
  while (horizonWeeks.length < 2 && scanned < 8) {
    scanned += 1;
    const existing = state.weeks.find((w) => w.startDate === cursorMonday);
    const candidate =
      existing ||
      createSchoolWeekForDate(
        cursorMonday,
        cursorMonday <= state.meta.activeDemoDate ? 'current' : 'upcoming'
      );

    if (!isHolidayOrBreakWeek(candidate)) {
      horizonWeeks.push(candidate);
      if (!existing) {
        missingHorizonWeeks.push(candidate);
      }
    }
    cursorMonday = addDaysIso(cursorMonday, 7);
  }

  return {
    horizonWeeks,
    missingHorizonWeeks,
    nextSchoolDayWeek: nextDay.weekNumber,
  };
}

export interface LessonProblem {
  id: string;
  severity: 'blocker' | 'warning' | 'hint';
  message: string;
  fixAction?: 'quick_edit' | 'add_print' | 'add_reservation' | 'add_pending' | 'sync_mi';
  fixLabel?: string;
}

export function analyzeLessonFeinplanungProblems(
  lesson: LessonSlot,
  state: CockpitState
): LessonProblem[] {
  const problems: LessonProblem[] = [];

  if (/\b(noch planen|festlegen)\b/i.test(`${lesson.title} ${lesson.gaTask}`)) {
    problems.push({
      id: 'placeholder-lesson',
      severity: 'blocker',
      message: 'Platzhalter-Feinplanung: Thema und Kernauftrag (● GA) sind noch nicht konkretisiert.',
      fixAction: 'quick_edit',
      fixLabel: 'Jetzt konkretisieren',
    });
  }

  if (
    !lesson.fourTakt.stilleStart.trim() ||
    !lesson.fourTakt.ichWirDu.trim() ||
    !lesson.fourTakt.selbststaendig.trim() ||
    !lesson.fourTakt.blitzAbschluss.trim()
  ) {
    problems.push({
      id: 'missing-4takt',
      severity: 'warning',
      message: 'Mindestens eine der 4 Takt-Phasen ist noch leer.',
      fixAction: 'quick_edit',
      fixLabel: '4-Takt ergänzen',
    });
  }

  if (!lesson.basisTask.trim() || !lesson.gaTask.trim() || !lesson.eaTask.trim()) {
    problems.push({
      id: 'missing-diff',
      severity: 'warning',
      message: 'Differenzierung (○ Basis / ● GA / ★ EA) noch nicht vollständig ausgefüllt.',
      fixAction: 'quick_edit',
      fixLabel: '○ / ● / ★ ausfüllen',
    });
  } else if (/\b(festlegen|noch planen)\b/i.test(lesson.eaTask)) {
    problems.push({
      id: 'weak-ea',
      severity: 'warning',
      message: 'Was tun Kinder, die schneller fertig sind? ★ EA noch konkret festlegen.',
      fixAction: 'quick_edit',
      fixLabel: '★ EA festlegen',
    });
  }

  if (!lesson.teacherScript?.trim()) {
    problems.push({
      id: 'missing-script',
      severity: 'hint',
      message: 'Noch nicht notiert, was du den Kindern beim Einstieg & Auftrag genau sagst.',
      fixAction: 'quick_edit',
      fixLabel: 'Regie/Ansage notieren',
    });
  }

  if (lesson.materials.length === 0) {
    problems.push({
      id: 'missing-materials',
      severity: 'warning',
      message: 'Kein Material hinterlegt — kurz prüfen, was du mitnehmen musst & was die SuS brauchen.',
      fixAction: 'quick_edit',
      fixLabel: 'Material eintragen',
    });
  }

  const combinedText = [
    lesson.title,
    lesson.gaTask,
    lesson.notes,
    lesson.feinplanungDetails || '',
    ...lesson.materials,
  ]
    .join(' ')
    .toLowerCase();

  if (/\b(druck|drucken|nachdrucken|kopie|kopieren|arbeitsblatt|lernzielblatt|21×)\b/i.test(combinedText)) {
    const hasOpenPrint = state.printJobs.some(
      (j) => !j.done && (j.weekNumber === lesson.weekNumber || j.subject === lesson.subject)
    );
    const hasOpenPrintTask = state.pendingTasks.some(
      (t) =>
        t.status !== 'done' &&
        t.category === 'drucken' &&
        (!t.subject || t.subject === lesson.subject)
    );
    if (!hasOpenPrint && !hasOpenPrintTask) {
      problems.push({
        id: 'missing-print-job',
        severity: 'warning',
        message:
          'Im Text wird Druck/Kopiermaterial erwähnt, aber im Druck-Batch & bei den Pendenzen ist kein offener Druckauftrag dazu vermerkt.',
        fixAction: 'add_print',
        fixLabel: 'In Druck-Batch legen',
      });
    }
  }

  if (/\b(ipad|ipads|laptop|laptops|audio|beamer|lautsprecher)\b/i.test(combinedText) && lesson.reservations.length === 0) {
    problems.push({
      id: 'missing-reservation',
      severity: 'warning',
      message: 'Technik/Geräte (iPad, Audio, Beamer) erwähnt, aber noch keine Reservation eingetragen.',
      fixAction: 'add_reservation',
      fixLabel: 'Reservation merken',
    });
  }

  if (lesson.subject === 'mi' && lesson.halfClass === 'HK_A' && lesson.hkASyncedToHkB === false) {
    problems.push({
      id: 'mi-hka-unsynced',
      severity: 'warning',
      message: 'M&I Halbklasse A ist noch nicht mit Halbklasse B abgeglichen.',
      fixAction: 'sync_mi',
      fixLabel: 'Im Cockpit abgleichen',
    });
  }

  if (
    lesson.subject === 'franzoesisch' &&
    !lesson.review?.checklist?.subjectSpecificChecked &&
    !lesson.subjectPrepNote?.trim()
  ) {
    problems.push({
      id: 'franz-pronunciation',
      severity: 'hint',
      message: SUBJECT_READINESS_PROMPTS.franzoesisch.checkLabel,
      fixAction: 'quick_edit',
      fixLabel: 'Aussprache-Notiz / Check',
    });
  }

  if (
    lesson.weekday === 'Fr' &&
    !lesson.homeworkAssignment?.trim() &&
    !lesson.review?.checklist?.homeworkChecked
  ) {
    problems.push({
      id: 'friday-ga-ha',
      severity: 'hint',
      message:
        'Freitags-Gleichschritt: Klären, was bei nicht erfülltem Grundanspruch (● GA) als verbindliche Hausaufgabe bis nächste Woche mitgegeben wird.',
      fixAction: 'quick_edit',
      fixLabel: 'GA-Hausaufgabe festlegen',
    });
  }

  return problems;
}

export function analyzeLessonFeinplanungHints(
  lesson: LessonSlot,
  state: CockpitState
): string[] {
  return analyzeLessonFeinplanungProblems(lesson, state).map((p) => p.message);
}

export function buildStandardWeekLessons(week: SchoolWeek): LessonSlot[] {
  const result: LessonSlot[] = [];

  for (const slot of TIMETABLE_TEMPLATE.monday) {
    const subj = SUBJECTS[slot.subject];
    const hcSuffix = slot.halfClass === 'HK_A' ? ' (HK A)' : '';
    result.push({
      id: `kw${week.weekNumber}-mo-${slot.subject}-${slot.halfClass.toLowerCase()}`,
      weekNumber: week.weekNumber,
      date: week.startDate,
      weekday: 'Mo',
      startTime: slot.startTime,
      endTime: slot.endTime,
      subject: slot.subject,
      halfClass: slot.halfClass,
      title: `${subj.name}${hcSuffix} · KW ${week.weekNumber} (noch planen)`,
      basisTask: 'Einstieg / Basisziel festlegen',
      gaTask: 'Kernauftrag ● GA festlegen',
      eaTask: 'Zusatzauftrag ★ EA festlegen',
      materials: [],
      reservations: slot.subject === 'mi' ? ['11 iPads / Laptops reservieren'] : [],
      links: [],
      fourTakt: {
        stilleStart: '3-Min.-Stille-Start wählen',
        ichWirDu: 'Gemeinsamer Einstieg (8–10 Min.)',
        selbststaendig: '○ Basis · ● GA · ★ EA',
        blitzAbschluss: 'Kurzer Abschluss / Zero-Prep-Check',
      },
      status: 'open',
      notes: '',
      review: getDefaultLessonReview(),
    });
  }

  for (const slot of TIMETABLE_TEMPLATE.friday) {
    const subj = SUBJECTS[slot.subject];
    const hcSuffix = slot.halfClass === 'HK_B' ? ' (HK B)' : '';
    result.push({
      id: `kw${week.weekNumber}-fr-${slot.subject}-${slot.halfClass.toLowerCase()}`,
      weekNumber: week.weekNumber,
      date: week.endDate,
      weekday: 'Fr',
      startTime: slot.startTime,
      endTime: slot.endTime,
      subject: slot.subject,
      halfClass: slot.halfClass,
      title: `${subj.name}${hcSuffix} · KW ${week.weekNumber} (noch planen)`,
      basisTask: 'Einstieg / Basisziel festlegen',
      gaTask: 'Kernauftrag ● GA festlegen',
      eaTask: 'Zusatzauftrag ★ EA festlegen',
      materials: [],
      reservations:
        slot.subject === 'mi'
          ? ['11 iPads / Laptops reservieren']
          : slot.subject === 'nmg'
            ? [TIMETABLE_TEMPLATE.fridayRitual]
            : [],
      links: [],
      fourTakt: {
        stilleStart: '3-Min.-Stille-Start wählen',
        ichWirDu: 'Gemeinsamer Einstieg (8–10 Min.)',
        selbststaendig: '○ Basis · ● GA · ★ EA',
        blitzAbschluss:
          slot.subject === 'nmg'
            ? '11:00 Uhr Freitags-Ritual: Wochenblatt-Check & Lesen'
            : 'Kurzer Abschluss / Blitz-Check',
      },
      status: 'open',
      notes: '',
      review: getDefaultLessonReview(),
    });
  }

  return result;
}

export function auditGrobplanung(state: CockpitState): GrobplanungAuditReport {
  const issues: GrobplanungIssue[] = [];
  const weekSummaries: WeekAuditSummary[] = [];

  const activeDate = state.meta.activeDemoDate;
  const nextDay = getNextSchoolDay(activeDate);

  const relevantWeeks = state.weeks
    .filter(
      (w) =>
        w.status === 'current' ||
        w.status === 'upcoming' ||
        w.endDate >= activeDate
    )
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  const relevantLessons = state.lessons.filter((l) =>
    relevantWeeks.some((w) => w.weekNumber === l.weekNumber)
  );
  const unreviewedUpcomingLessons = relevantLessons.filter(
    (l) => !l.isCancelled && !isLessonReviewed(l)
  );

  for (let idx = 0; idx < relevantWeeks.length; idx += 1) {
    const week = relevantWeeks[idx];
    const weekLessons = state.lessons.filter((l) => l.weekNumber === week.weekNumber);
    const activeWeekLessons = weekLessons.filter((l) => !l.isCancelled);
    const weekExams = state.exams.filter((e) => e.weekNumber === week.weekNumber);
    const reviewedCount = activeWeekLessons.filter(isLessonReviewed).length;
    const carryOverCount = activeWeekLessons.filter(
      (l) => Boolean(l.carryOverNote) || l.status === 'partial'
    ).length;
    const hasWochenblatt = Boolean(state.wochenblaetter[week.weekNumber]);
    const expectedLessonCount = 6;
    const weekIssuesBefore = issues.length;

    const hasHolidayNote = Boolean(
      week.specialNote && /ferien|frei|bilingual|ausfall|projekttag/i.test(week.specialNote)
    );

    // 1. Fehlende Stundenplan-Slots / Lektionen
    if (weekLessons.length === 0 && !hasHolidayNote) {
      issues.push({
        id: `gp-missing-all-kw${week.weekNumber}`,
        weekNumber: week.weekNumber,
        severity: 'error',
        category: 'missing_lessons',
        title: `KW ${week.weekNumber}: Noch gar keine Lektionen erfasst`,
        description: `Für ${week.label} sind 0 von 6 Standard-Lektionen (Mo + Fr) eingetragen.`,
        suggestion:
          'Mit 1 Klick die 6 Standard-Slots (Französisch, M&I HK A/B, Deutsch, NMG) anlegen und grob benennen.',
        actionKind: 'generate_week_lessons',
      });
    } else if (weekLessons.length < expectedLessonCount && !hasHolidayNote) {
      const missingCount = expectedLessonCount - weekLessons.length;
      issues.push({
        id: `gp-missing-partial-kw${week.weekNumber}`,
        weekNumber: week.weekNumber,
        severity: 'warning',
        category: 'missing_lessons',
        title: `KW ${week.weekNumber}: ${missingCount} Stundenplan-Lektion(en) fehlen noch`,
        description: `Aktuell sind ${weekLessons.length} von ${expectedLessonCount} regulären Lektionen in KW ${week.weekNumber} geplant.`,
        suggestion:
          'Fehlende Standard-Lektionen ergänzen oder in der Wochennotiz vermerken, falls ein Spezialtag / Ausfall stattfindet.',
        actionKind: 'generate_week_lessons',
      });
    }

    // 2. M&I Halbklassen-Symmetrie (HK A vs HK B)
    const miHkA = activeWeekLessons.filter(
      (l) => l.subject === 'mi' && l.halfClass === 'HK_A'
    );
    const miHkB = activeWeekLessons.filter(
      (l) => l.subject === 'mi' && l.halfClass === 'HK_B'
    );
    if (miHkA.length !== miHkB.length) {
      issues.push({
        id: `gp-mi-asymmetry-kw${week.weekNumber}`,
        weekNumber: week.weekNumber,
        severity: 'warning',
        category: 'halfclass_sync',
        title: `KW ${week.weekNumber}: M&I-Halbklassen nicht im Gleichgewicht`,
        description: `HK A hat ${miHkA.length} Lektion(en), HK B hat ${miHkB.length} Lektion(en).`,
        suggestion:
          'Prüfe, ob ein Halbklassen-Ausgleich (z. B. TypingClub) oder eine fehlende HK-Lektion ergänzt werden muss.',
        actionKind: 'generate_week_lessons',
      });
    } else if (miHkA.some((l) => l.hkASyncedToHkB === false)) {
      issues.push({
        id: `gp-mi-unsynced-kw${week.weekNumber}`,
        weekNumber: week.weekNumber,
        severity: 'warning',
        category: 'halfclass_sync',
        title: `KW ${week.weekNumber}: M&I HK A → HK B Abgleich offen`,
        description:
          'Am Montag gab es in M&I HK A Änderungen/Notizen, die noch auf HK B gespiegelt werden sollten.',
        suggestion: 'Im Start-Cockpit oder Planungs-Check den Stand für HK B abgleichen.',
        actionKind: 'open_feinplanung_review',
        lessonId: miHkA[0]?.id,
      });
    }

    // 3. Prüfungs-Dichte & Vorlauf in dieser Woche
    const examsByDate: Record<string, typeof weekExams> = {};
    for (const ex of weekExams) {
      examsByDate[ex.date] = [...(examsByDate[ex.date] || []), ex];
    }
    for (const [exDate, list] of Object.entries(examsByDate)) {
      if (list.length >= 2) {
        issues.push({
          id: `gp-exam-overload-${exDate}`,
          weekNumber: week.weekNumber,
          severity: 'warning',
          category: 'exam_load',
          title: `KW ${week.weekNumber}: ${list.length} Prüfungen am selben Tag (${formatSwissDate(exDate)})`,
          description: `${list.map((e) => e.title).join(' & ')} liegen beide auf ${formatSwissDate(exDate)}.`,
          suggestion:
            'Prüfe, ob die Vorbereitungszeit & Entlastungswoche reicht und Audio/Raum/Material für beide Checks getrennt bereit sind.',
          actionKind: 'open_exams',
          examId: list[0].id,
        });
      }
    }

    for (const ex of weekExams) {
      const matchingSlot = activeWeekLessons.some(
        (l) => l.date === ex.date && l.subject === ex.subject
      );
      if (!matchingSlot && weekLessons.length > 0) {
        issues.push({
          id: `gp-exam-noslot-${ex.id}`,
          weekNumber: week.weekNumber,
          severity: 'warning',
          category: 'exam_load',
          title: `KW ${week.weekNumber}: Prüfung «${ex.title}» ohne passendes Fach-Zeitfenster`,
          description: `Am ${formatSwissDate(ex.date)} ist keine aktive ${SUBJECTS[ex.subject].name}-Lektion im Stundenplan eingetragen.`,
          suggestion: 'Lektion im Wochenplan ergänzen oder Prüfungsdatum prüfen.',
          actionKind: 'open_exams',
          examId: ex.id,
        });
      }

      const daysLeft = diffDays(activeDate, ex.date);
      const guarantee = evaluateExamStoffGarantie(ex, state.lessons);
      if (daysLeft >= 0 && daysLeft <= 14 && !guarantee.ok) {
        issues.push({
          id: `gp-exam-stoff-${ex.id}`,
          weekNumber: week.weekNumber,
          severity: 'warning',
          category: 'exam_load',
          title: `KW ${week.weekNumber}: Stoff-Garantie für «${ex.title}» noch offen (${daysLeft} Tage)`,
          description: `${guarantee.pendingLessons.length} vorausgesetzte Lektion(en) stehen noch nicht auf ✅ Erledigt.`,
          suggestion:
            'Prüfe, ob der Stoff bis zum Prüfungstermin realistisch durchkommt oder ob Übungszeit verschoben werden muss.',
          actionKind: 'open_exams',
          examId: ex.id,
        });
      }
    }

    // 4. Fehlendes Wochenblatt für aktuelle oder direkt nächste Woche
    if (idx <= 1 && !hasWochenblatt) {
      issues.push({
        id: `gp-wb-missing-kw${week.weekNumber}`,
        weekNumber: week.weekNumber,
        severity: 'warning',
        category: 'wochenblatt',
        title: `KW ${week.weekNumber}: Wochenblatt-Entwurf fehlt noch`,
        description: `Für ${week.label} ist noch kein Wochenblatt im Dokumenten-Studio angelegt.`,
        suggestion:
          'Im Dokumenten-Studio oder beim Wochenabschluss das Wochenblatt für diese KW anlegen.',
        actionKind: 'open_studio',
      });
    }

    // 5. Zeitbudget / Übertrags-Stau
    if (carryOverCount >= 2) {
      issues.push({
        id: `gp-budget-kw${week.weekNumber}`,
        weekNumber: week.weekNumber,
        severity: 'warning',
        category: 'time_budget',
        title: `KW ${week.weekNumber}: Zeitbudget knapp (${carryOverCount} Überträge / Teil-Lektionen)`,
        description:
          'Mehrere Lektionen enthalten Überträge oder Teil-Abschlüsse — die Grobplanung könnte zu voll sein.',
        suggestion:
          'Inhalt im nächsten Block straffen oder einen Puffer einplanen, damit kein Rückstau entsteht.',
        actionKind: 'open_feinplanung_review',
      });
    }

    // 6. Noch nicht durchdachte Feinplanungen
    const unreviewedInWeek = activeWeekLessons.filter((l) => !isLessonReviewed(l));
    if (unreviewedInWeek.length > 0) {
      const hasImmediate = unreviewedInWeek.some(
        (l) => l.date === nextDay.date || week.status === 'current'
      );
      issues.push({
        id: `gp-review-kw${week.weekNumber}`,
        weekNumber: week.weekNumber,
        severity: hasImmediate ? 'warning' : 'info',
        category: 'feinplanung_review',
        title: `KW ${week.weekNumber}: ${unreviewedInWeek.length} Feinplanung(en) noch nicht durchdacht`,
        description:
          'Steht vielleicht schon im Drive, muss aber noch kurz durchgedacht, geprüft und auf «Durchdacht ✅» gesetzt werden.',
        suggestion:
          'Unter «Feinplanungen durchdenken» Schritt für Schritt abhaken und fehlende Organisation als Pendenz erfassen.',
        actionKind: 'open_feinplanung_review',
        lessonId: unreviewedInWeek[0].id,
      });
    }

    // 7. Unvollständige Lektionsfelder
    const incompleteCount = activeWeekLessons.filter(
      (l) =>
        l.materials.length === 0 ||
        !l.fourTakt.stilleStart.trim() ||
        !l.fourTakt.ichWirDu.trim()
    ).length;
    if (incompleteCount > 0) {
      issues.push({
        id: `gp-incomplete-kw${week.weekNumber}`,
        weekNumber: week.weekNumber,
        severity: 'info',
        category: 'incomplete_lesson',
        title: `KW ${week.weekNumber}: ${incompleteCount} Lektion(en) ohne vollständige Material-/4-Takt-Angaben`,
        description:
          'Bei diesen Lektionen fehlen noch Materialhinweise oder einzelne 4-Takt-Einträge.',
        suggestion: 'Im Live-Modus oder Planungs-Check kurz ergänzen.',
        actionKind: 'open_feinplanung_review',
      });
    }

    const weekIssues = issues.slice(weekIssuesBefore);
    weekSummaries.push({
      week,
      plannedLessonCount: weekLessons.length,
      expectedLessonCount,
      reviewedLessonCount: reviewedCount,
      hasWochenblatt,
      examsInWeek: weekExams.length,
      carryOverCount,
      issueCount: weekIssues.length,
      errorCount: weekIssues.filter((i) => i.severity === 'error').length,
      warningCount: weekIssues.filter((i) => i.severity === 'warning').length,
    });
  }

  return {
    issues,
    weekSummaries,
    totalUpcomingLessons: relevantLessons.filter((l) => !l.isCancelled).length,
    reviewedUpcomingLessons: relevantLessons.filter(
      (l) => !l.isCancelled && isLessonReviewed(l)
    ).length,
    unreviewedUpcomingLessons,
  };
}
