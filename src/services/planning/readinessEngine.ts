import { SUBJECTS, SUBJECT_LIST, SUBJECT_READINESS_PROMPTS } from '../../data/constants';
import type {
  CockpitState,
  ExamItem,
  GuideFocusTarget,
  LessonSlot,
  NavTabId,
  PendingTask,
  SabinaHandover,
  SchoolWeek,
  SubjectId,
} from '../../types/cockpit';
import {
  addDaysIso,
  createSchoolWeekForDate,
  diffDays,
  formatSwissDate,
  formatSwissDateShort,
  getMondayOfIsoWeek,
  getNextSchoolDay,
  type NextSchoolDayInfo,
} from '../../utils/swissDate';
import {
  getPlanningHorizonWeeks,
  isHolidayOrBreakWeek,
  isLessonReviewed,
  syncWeekStatusesForDate,
  type LessonProblem,
} from './planningAudit';

export interface MissingWeekSlotInfo {
  weekNumber: number;
  label: string;
  startDate: string;
  endDate: string;
  existingCount: number;
  expectedCount: number;
  weekExists: boolean;
  weekObj: SchoolWeek;
}

export interface SubjectExamCoverage {
  subject: SubjectId;
  upcomingCount: number;
  confirmedCount: number;
  tentativeCount: number;
  unreportedCount: number;
  status: 'ok' | 'tentative' | 'missing';
}

export interface ReadinessAlert {
  id: string;
  severity: 'critical' | 'high' | 'medium';
  kind:
    | 'next_day_missing'
    | 'next_day_unreviewed'
    | 'horizon_missing'
    | 'horizon_unreviewed'
    | 'exam_unconfirmed'
    | 'exam_gaps'
    | 'sabina_report';
  title: string;
  description: string;
  ctaLabel: string;
  targetTab: NavTabId;
  focusTarget?: GuideFocusTarget;
  weekToCreate?: SchoolWeek;
  weekToGenerate?: number;
}

export interface TeachingReadinessReport {
  nextDay: NextSchoolDayInfo;
  daysUntil: number;
  weekdayFull: 'Montag' | 'Freitag';
  nextDayStatus: 'missing_lessons' | 'unreviewed' | 'ready';
  nextDayLessons: LessonSlot[];
  nextDayUnreviewed: LessonSlot[];
  twoWeekHorizon: {
    horizonWeeks: SchoolWeek[];
    missingWeekSlots: MissingWeekSlotInfo[];
    unreviewedLessons: LessonSlot[];
    reviewedCount: number;
    totalCount: number;
  };
  examReadiness: {
    subjectCoverage: Record<SubjectId, SubjectExamCoverage>;
    unconfirmedExams: ExamItem[];
    unreportedExams: ExamItem[];
  };
  alerts: ReadinessAlert[];
}

export function evaluateTeachingReadiness(
  state: CockpitState
): TeachingReadinessReport {
  const activeDate = state.meta.activeDemoDate;
  const nextDay = getNextSchoolDay(activeDate);
  const daysUntil = Math.max(0, diffDays(activeDate, nextDay.date));
  const weekdayFull: 'Montag' | 'Freitag' =
    nextDay.weekday === 'Mo' ? 'Montag' : 'Freitag';

  const nextDayWeekObj =
    state.weeks.find((w) => w.weekNumber === nextDay.weekNumber) ||
    createSchoolWeekForDate(nextDay.date);
  const nextDayIsHoliday = isHolidayOrBreakWeek(nextDayWeekObj);

  const nextDayLessons = state.lessons
    .filter((l) => l.date === nextDay.date && !l.isCancelled)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const nextDayUnreviewed = nextDayLessons.filter((l) => !isLessonReviewed(l));

  let nextDayStatus: TeachingReadinessReport['nextDayStatus'] = 'ready';
  if (!nextDayIsHoliday) {
    if (nextDayLessons.length === 0) {
      nextDayStatus = 'missing_lessons';
    } else if (nextDayUnreviewed.length > 0) {
      nextDayStatus = 'unreviewed';
    }
  }

  // 2-Wochen-Horizont ab dem nächsten Schultag
  const { horizonWeeks } = getPlanningHorizonWeeks(state);
  const horizonWeekNums = new Set(horizonWeeks.map((w) => w.weekNumber));

  const missingWeekSlots: MissingWeekSlotInfo[] = [];
  for (const hw of horizonWeeks) {
    const weekExists = state.weeks.some((w) => w.weekNumber === hw.weekNumber);
    const weekLessons = state.lessons.filter((l) => l.weekNumber === hw.weekNumber);
    const hasSpecialSkip = Boolean(
      hw.specialNote && /ferien|frei|bilingual|ausfall|projekttag/i.test(hw.specialNote)
    );
    const expectedCount = 6;
    if (weekLessons.length < expectedCount && !hasSpecialSkip) {
      missingWeekSlots.push({
        weekNumber: hw.weekNumber,
        label: hw.label,
        startDate: hw.startDate,
        endDate: hw.endDate,
        existingCount: weekLessons.length,
        expectedCount,
        weekExists,
        weekObj: hw,
      });
    }
  }

  const horizonLessons = state.lessons
    .filter((l) => !l.isCancelled && horizonWeekNums.has(l.weekNumber))
    .sort(
      (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
    );
  const unreviewedHorizon = horizonLessons.filter((l) => !isLessonReviewed(l));
  const reviewedHorizonCount = horizonLessons.length - unreviewedHorizon.length;

  // Prüfungs-Readiness über alle 4 Fächer
  const upcomingExams = state.exams
    .filter((ex) => ex.date >= activeDate)
    .sort((a, b) => a.date.localeCompare(b.date));

  const subjectCoverage = {} as Record<SubjectId, SubjectExamCoverage>;
  for (const subj of SUBJECT_LIST) {
    const subjExams = upcomingExams.filter((ex) => ex.subject === subj.id);
    const tentativeCount = subjExams.filter(
      (ex) => ex.dateStatus === 'tentative' || ex.dateStatus === 'unscheduled'
    ).length;
    const confirmedCount = subjExams.length - tentativeCount;
    const unreportedCount = subjExams.filter(
      (ex) => ex.reportedToPartner === false
    ).length;

    subjectCoverage[subj.id] = {
      subject: subj.id,
      upcomingCount: subjExams.length,
      confirmedCount,
      tentativeCount,
      unreportedCount,
      status:
        subjExams.length === 0
          ? 'missing'
          : tentativeCount > 0
            ? 'tentative'
            : 'ok',
    };
  }

  const unconfirmedExams = upcomingExams.filter(
    (ex) => ex.dateStatus === 'tentative' || ex.dateStatus === 'unscheduled'
  );
  const unreportedExams = upcomingExams.filter(
    (ex) => ex.reportedToPartner === false
  );

  // Mitdenk-Alerts zusammenstellen
  const alerts: ReadinessAlert[] = [];
  const nextDayShort = formatSwissDateShort(nextDay.date);
  const timePrefix =
    daysUntil === 0
      ? `Heute (${weekdayFull}, ${nextDayShort})`
      : daysUntil === 1
        ? `Morgen (${weekdayFull}, ${nextDayShort})`
        : `Am ${weekdayFull} (${nextDayShort})`;

  if (nextDayStatus === 'missing_lessons') {
    const slotInfo = missingWeekSlots.find(
      (m) => m.weekNumber === nextDay.weekNumber
    );
    alerts.push({
      id: `readiness-next-missing-kw${nextDay.weekNumber}`,
      severity: daysUntil <= 2 ? 'critical' : 'high',
      kind: 'next_day_missing',
      title: `${timePrefix} geht es weiter — noch keine Feinplanungen für KW ${nextDay.weekNumber}!`,
      description: `Für ${nextDayWeekObj.label} sind am ${weekdayFull} noch 0 Lektionen im Cockpit erfasst. Lege jetzt die Standard-Lektionen an und spiele sie durch.`,
      ctaLabel: `KW ${nextDay.weekNumber} anlegen & durchspielen`,
      targetTab: 'planung',
      focusTarget: { type: 'feinplanung_review' },
      weekToCreate: slotInfo && !slotInfo.weekExists ? slotInfo.weekObj : undefined,
      weekToGenerate: nextDay.weekNumber,
    });
  } else if (nextDayStatus === 'unreviewed') {
    const first = nextDayUnreviewed[0];
    alerts.push({
      id: `readiness-next-unreviewed-${nextDay.date}`,
      severity: daysUntil <= 2 ? 'critical' : 'high',
      kind: 'next_day_unreviewed',
      title: `${timePrefix} geht es weiter — ${nextDayUnreviewed.length} von ${nextDayLessons.length} Feinplanungen noch nicht durchgespielt!`,
      description: `Als Nächstes prüfen: ${SUBJECTS[first.subject].shortName} «${first.title}». Kurz Ablauf, Ansage, Material & ★ EA abhaken.`,
      ctaLabel: 'Jetzt durchspielen',
      targetTab: 'planung',
      focusTarget: { type: 'feinplanung_review', id: first.id },
    });
  }

  for (const missing of missingWeekSlots) {
    if (
      missing.weekNumber === nextDay.weekNumber &&
      nextDayStatus === 'missing_lessons'
    ) {
      continue;
    }
    alerts.push({
      id: `readiness-horizon-missing-kw${missing.weekNumber}`,
      severity: 'high',
      kind: 'horizon_missing',
      title: `Kommende Woche KW ${missing.weekNumber} (${missing.label}): ${missing.existingCount}/${missing.expectedCount} Lektionen erfasst`,
      description:
        'Im 2-Wochen-Horizont fehlen noch Lektionen, damit sie rechtzeitig unter Pendenzen & Feinplanungen geprüft werden können.',
      ctaLabel: `KW ${missing.weekNumber} ergänzen`,
      targetTab: 'planung',
      focusTarget: { type: 'feinplanung_review' },
      weekToCreate: !missing.weekExists ? missing.weekObj : undefined,
      weekToGenerate: missing.weekNumber,
    });
  }

  const remainingHorizonUnreviewed = unreviewedHorizon.filter(
    (l) => l.date !== nextDay.date
  );
  if (remainingHorizonUnreviewed.length > 0) {
    const firstRem = remainingHorizonUnreviewed[0];
    alerts.push({
      id: `readiness-horizon-unreviewed-kw${firstRem.weekNumber}`,
      severity: 'high',
      kind: 'horizon_unreviewed',
      title: `2-Wochen-Horizont: Noch ${remainingHorizonUnreviewed.length} weitere Feinplanung(en) nicht durchgespielt`,
      description: `Nächste offene Lektion: KW ${firstRem.weekNumber} · ${firstRem.weekday} ${formatSwissDateShort(firstRem.date)} · ${SUBJECTS[firstRem.subject].shortName} «${firstRem.title}».`,
      ctaLabel: 'Feinplanung prüfen',
      targetTab: 'planung',
      focusTarget: { type: 'feinplanung_review', id: firstRem.id },
    });
  }

  if (unconfirmedExams.length > 0) {
    alerts.push({
      id: 'readiness-exam-unconfirmed',
      severity: 'medium',
      kind: 'exam_unconfirmed',
      title: `${unconfirmedExams.length} Prüfungstermin(e) noch «Ungefähr» — Datum definitiv klären`,
      description: unconfirmedExams
        .map((e) => `${SUBJECTS[e.subject].shortName}: ${e.title} (${formatSwissDate(e.date)})`)
        .join(' · '),
      ctaLabel: 'Termine im Prüfungs-Radar klären',
      targetTab: 'pruefungen',
      focusTarget: { type: 'exam', id: unconfirmedExams[0].id },
    });
  }

  const missingExamSubjects = SUBJECT_LIST.filter(
    (s) => subjectCoverage[s.id].upcomingCount === 0
  );
  if (missingExamSubjects.length > 0) {
    alerts.push({
      id: 'readiness-exam-subject-gaps',
      severity: 'medium',
      kind: 'exam_gaps',
      title: `Noch keine kommenden Tests festgelegt in: ${missingExamSubjects.map((s) => s.shortName).join(', ')}`,
      description:
        'Prüfe im Prüfungs-Radar, welche Tests in den nächsten Wochen anstehen, und teile die definitiven Daten Sabina mit.',
      ctaLabel: 'Prüfungen planen',
      targetTab: 'pruefungen',
    });
  }

  if (unreportedExams.length > 0) {
    alerts.push({
      id: 'readiness-exam-sabina-unreported',
      severity: 'medium',
      kind: 'sabina_report',
      title: `${unreportedExams.length} Prüfung(en) noch nicht an ${state.meta.teacherPartner} gemeldet`,
      description:
        'Über den Prüfungs-Radar lässt sich die komplette Prüfungs- & Themenübersicht mit 1 Klick für Sabina kopieren.',
      ctaLabel: 'Übersicht für Sabina öffnen',
      targetTab: 'pruefungen',
      focusTarget: { type: 'exam', id: unreportedExams[0].id },
    });
  }

  return {
    nextDay,
    daysUntil,
    weekdayFull,
    nextDayStatus,
    nextDayLessons,
    nextDayUnreviewed,
    twoWeekHorizon: {
      horizonWeeks,
      missingWeekSlots,
      unreviewedLessons: unreviewedHorizon,
      reviewedCount: reviewedHorizonCount,
      totalCount: horizonLessons.length,
    },
    examReadiness: {
      subjectCoverage,
      unconfirmedExams,
      unreportedExams,
    },
    alerts,
  };
}

export function buildGeminiLessonFixPrompt(
  lesson: LessonSlot,
  problems: LessonProblem[]
): string {
  const subj = SUBJECTS[lesson.subject];
  const promptInfo = SUBJECT_READINESS_PROMPTS[lesson.subject];
  const problemLines =
    problems.length > 0
      ? problems.map((p, i) => `${i + 1}. ${p.message}`).join('\n')
      : '1. Allgemeine Schärfung für ruhigen Ablauf & klare Differenzierung.';

  return [
    `Ich unterrichte am ${lesson.weekday}, ${formatSwissDate(lesson.date)} (${lesson.startTime}–${lesson.endTime}) eine 5. Klasse (21 SuS, Biel) im Fach ${subj.name}.`,
    `Aktueller Lektionstitel: «${lesson.title}»`,
    '',
    'Aktuelle Lücken / Fragen aus meinem Lehrer-Cockpit:',
    problemLines,
    '',
    'Bitte erstelle mir eine direkt unterrichtsfertige Feinplanung im 4-Takt-Modell mit:',
    '1. Stille-Start (3 Min.)',
    '2. Ich-Wir-Du (8–10 Min.): Was genau sage ich den Kindern wortwörtlich beim Einstieg & bei der Auftragserklärung?',
    '3. Selbstständiges Arbeiten: ○ Basis · ● GA (Pflicht für alle) · ★ EA (konkrete Aufgabe für schnelle Kinder)',
    '4. Blitz-Abschluss (5–8 Min.)',
    '5. Mitnehmen & Material (exakte Liste inkl. Kopienzahl)',
    '6. Hausaufgaben / Freitags-Gleichschritt (Was müssen Kinder nachholen, falls sie ● GA nicht schaffen?)',
    `7. Fach-Check (${subj.name}): ${promptInfo.checkLabel}`,
  ].join('\n');
}

export function buildSabinaExamAndTopicMessage(state: CockpitState): string {
  const activeDate = state.meta.activeDemoDate;
  const upcoming = state.exams
    .filter((ex) => ex.date >= activeDate)
    .sort((a, b) => a.date.localeCompare(b.date));

  const lines: string[] = [
    `Hallo ${state.meta.teacherPartner.split(' ')[0]}`,
    '',
    'Hier meine aktuelle Übersicht zu den kommenden Prüfungen & Themen (5. Klasse Plänke):',
    '',
  ];

  for (const subj of SUBJECT_LIST) {
    const subjExams = upcoming.filter((e) => e.subject === subj.id);
    if (subjExams.length === 0) {
      lines.push(`- ${subj.name}: Nächster Test noch in Planung (Datum folgt).`);
    } else {
      for (const ex of subjExams) {
        const statusTag =
          ex.dateStatus === 'tentative'
            ? ' (Datum noch ungefähr)'
            : ex.dateStatus === 'unscheduled'
              ? ' (Termin noch offen)'
              : ' (definitiv)';
        lines.push(
          `- ${subj.name}: ${formatSwissDate(ex.date)} · ${ex.title}${statusTag}`
        );
      }
    }
  }

  lines.push(
    '',
    'NMG-Themenplanung: Folgethema nach dem aktuellen Block gebe ich dir direkt nach Entscheid durch.',
    '',
    `Liebe Grüsse\n${state.meta.teacherPrimary.split(' ')[0]}`
  );

  return lines.join('\n');
}

const READINESS_PACK_VERSION = 1;

function buildSeedReadinessTasks(activeDate: string): PendingTask[] {
  const monday = getMondayOfIsoWeek(activeDate);
  const in2Days = addDaysIso(activeDate, 2);
  const in4Days = addDaysIso(activeDate, 4);
  const nextWeekEnd = addDaysIso(monday, 11);
  const nowIso = new Date().toISOString();

  return [
    {
      id: 'pend-readiness-nmg-thema',
      title:
        'NMG-Lücke schliessen: Folgethema festlegen & Klassenlehrerin (Sabina) mitteilen',
      category: 'planung',
      dueDate: in2Days,
      subject: 'nmg',
      status: 'open',
      source: 'Unterrichts-Sicherheit',
      notes:
        'Aktuelle NMG-Planung nach diesem Block ist noch offen. Thema wählen, Grobplanung prüfen und Sabina Bescheid geben.',
      createdAt: nowIso,
    },
    {
      id: 'pend-readiness-pruefungen-deu',
      title: 'Deutsch: Nächste Prüfungen / LZKs festlegen (Inhalt & Datum)',
      category: 'planung',
      dueDate: in4Days,
      subject: 'deutsch',
      status: 'open',
      source: 'Prüfungs-Klarheit',
      notes: 'Noch festlegen, welche Deutsch-LZKs wann geschrieben werden.',
      createdAt: nowIso,
    },
    {
      id: 'pend-readiness-pruefungen-nmg',
      title: 'NMG: Nächste Prüfungen / Produktbeurteilungen festlegen (Inhalt & Datum)',
      category: 'planung',
      dueDate: in4Days,
      subject: 'nmg',
      status: 'open',
      source: 'Prüfungs-Klarheit',
      notes: 'Passend zum gewählten NMG-Folgethema Prüfungsform & Termin definieren.',
      createdAt: nowIso,
    },
    {
      id: 'pend-readiness-pruefungen-mi',
      title: 'M&I: Nächsten Test / beurteilte Aufgabe terminieren',
      category: 'planung',
      dueDate: in4Days,
      subject: 'mi',
      status: 'open',
      source: 'Prüfungs-Klarheit',
      notes: 'Datum und Kriterien für den nächsten M&I-Check bestimmen.',
      createdAt: nowIso,
    },
    {
      id: 'pend-readiness-pruefungen-franz',
      title: 'Französisch: Ungefähre Prüfungstermine prüfen & definitiv bestätigen',
      category: 'planung',
      dueDate: in4Days,
      subject: 'franzoesisch',
      status: 'open',
      source: 'Prüfungs-Klarheit',
      notes: 'Im Prüfungs-Radar prüfen, ob die ungefähren Daten wirklich passen.',
      createdAt: nowIso,
    },
    {
      id: 'pend-readiness-sabina-pruefungen',
      title:
        'Definitive Prüfungstermine (alle 4 Fächer) & NMG-Folgethema an Sabina abgeben',
      category: 'sabina',
      dueDate: nextWeekEnd,
      status: 'open',
      source: 'Koordination Stellenpartnerin',
      notes:
        'Sobald alle Prüfungen auf «Definitiv» stehen, direkt über den Prüfungs-Radar an Sabina kopieren.',
      createdAt: nowIso,
    },
    {
      id: 'pend-readiness-ipad-roadmap',
      title:
        'Unterrichtsgestaltung: iPad Gamified Roadmap als Wochenblatt-Ersatz/Ergänzung durchdenken',
      category: 'planung',
      dueDate: nextWeekEnd,
      status: 'open',
      source: 'Ideen & Unterrichtsgestaltung',
      notes:
        'Konzept wie in M&I für alle Fächer prüfen: Kinder nutzen iPads mit gamifizierter Roadmap, sehen ihren Fortschritt/Status (erledigt vs. offen) und werden spielerisch durch die Wochenziele geführt.',
      createdAt: nowIso,
    },
  ];
}

function buildSeedReadinessHandover(activeDate: string): SabinaHandover {
  return {
    id: 'sab-readiness-termine',
    title:
      'Definitive Prüfungstermine (Deutsch, NMG, M&I, Französisch) & NMG-Folgethema abgeben',
    dueDate: addDaysIso(activeDate, 5),
    done: false,
    note: 'Im Prüfungs-Radar mit 1 Klick als Übersicht für Sabina kopierbar.',
  };
}

/**
 * Aktualisiert Wochen-Status anhand des aktiven Datums und ergänzt einmalig
 * (idempotent) die offenen Unterrichts-Sicherheits-Pendenzen.
 */
export function applyTeacherReadinessMigration(
  state: CockpitState
): CockpitState {
  const syncedWeeks = syncWeekStatusesForDate(
    state.weeks,
    state.meta.activeDemoDate
  );

  if ((state.meta.readinessPackVersion ?? 0) >= READINESS_PACK_VERSION) {
    return syncedWeeks === state.weeks ? state : { ...state, weeks: syncedWeeks };
  }

  const existingIds = new Set(state.pendingTasks.map((t) => t.id));
  const seedTasks = buildSeedReadinessTasks(state.meta.activeDemoDate).filter(
    (t) => !existingIds.has(t.id)
  );

  const hasHandover = state.sabinaHandovers.some(
    (h) => h.id === 'sab-readiness-termine'
  );
  const nextHandovers = hasHandover
    ? state.sabinaHandovers
    : [buildSeedReadinessHandover(state.meta.activeDemoDate), ...state.sabinaHandovers];

  return {
    ...state,
    meta: {
      ...state.meta,
      readinessPackVersion: READINESS_PACK_VERSION,
    },
    weeks: syncedWeeks,
    pendingTasks: [...seedTasks, ...state.pendingTasks],
    sabinaHandovers: nextHandovers,
    weeklyGaFollowUps: state.weeklyGaFollowUps || {},
  };
}
