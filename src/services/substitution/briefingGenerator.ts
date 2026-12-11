import { SUBJECTS, TIMETABLE_TEMPLATE } from '../../data/constants';
import type { CockpitState, LessonSlot } from '../../types/cockpit';
import { formatSwissWeekdayDate, getNextSchoolDay } from '../../utils/swissDate';

export interface SubstitutionBriefing {
  targetDate: string;
  targetDateLabel: string;
  recipient: string;
  lessons: LessonSlot[];
  pendingToday: string[];
  classInfoNotes: string[];
  stvFolderHint: string;
  plainText: string;
}

/**
 * Generiert aus dem aktuellen Planungsstand und 60_STELLVERTRETUNG sofort ein kopier-
 * und druckfertiges Tages-Briefing für Sabina Bajic oder eine Stellvertretung.
 */
export function generateSubstitutionBriefing(params: {
  state: CockpitState;
  targetDate?: string;
  recipient?: string;
  extraNote?: string;
}): SubstitutionBriefing {
  const { state, recipient = 'Sabina Bajic / Stellvertretung', extraNote = '' } = params;
  const fallbackDay = getNextSchoolDay(state.meta.activeDemoDate);
  const date = params.targetDate || fallbackDay.date;
  const targetDateLabel = formatSwissWeekdayDate(date);

  const lessons = state.lessons
    .filter((l) => l.date === date)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const pendingToday = state.pendingTasks
    .filter((t) => t.status !== 'done' && t.dueDate <= date)
    .map((t) => t.title);

  const openMakeups = state.exams.flatMap((ex) =>
    ex.absences
      .filter((a) => a.status !== 'completed')
      .map((a) => {
        const stu = state.students.find((s) => s.id === a.studentId);
        return `Nachholen offen: ${stu?.initials || a.studentId} (${ex.title})`;
      })
  );

  const isFriday = new Date(date + 'T12:00:00').getDay() === 5;
  const classInfoNotes = [
    `Klasse: ${state.meta.className}, ${state.meta.schoolName} (${state.meta.studentCount} SuS: 11 HK A / 10 HK B).`,
    '4-Takt-Ablauf pro Lektion: 1. Stille-Start (3 Min.) -> 2. Ich-Wir-Du (8–10 Min.) -> 3. ○ Basis / ● GA / ★ EA -> 4. Blitz-Abschluss.',
    'Lösungsordner für Selbstkorrektur liegt am Lösungstisch bereit.',
    ...(isFriday ? [TIMETABLE_TEMPLATE.fridayRitual] : []),
    ...openMakeups,
  ];

  const stvFolderHint =
    'Ordner 60_STELLVERTRETUNG (Notfall-Pakete Deutsch, Französisch Paket A–D, NMG, M&I) steht im Drive als Reserve bereit.';

  const lines: string[] = [
    `STELLVERTRETUNGS-BRIEFING · ${targetDateLabel}`,
    `Für: ${recipient} | Von: ${state.meta.teacherPrimary}`,
    `Klasse: ${state.meta.className} (${state.meta.schoolName})`,
    '',
    '1. STUNDENPLAN & STOFF:',
  ];

  if (lessons.length === 0) {
    lines.push(
      `Für ${targetDateLabel} sind im Mo/Fr-Raster von Samuel Elsässer keine regulären Lektionen hinterlegt (evt. Mi/Do-Stundenplan von Sabina Bajic).`
    );
  } else {
    lessons.forEach((l) => {
      const hc = l.halfClass === 'ALL' ? '' : ` [${l.halfClass === 'HK_A' ? 'HK A' : 'HK B'}]`;
      lines.push(`• ${l.startTime}–${l.endTime} · ${SUBJECTS[l.subject].name}${hc}: ${l.title}`);
      lines.push(`  ○ Basis: ${l.basisTask}`);
      lines.push(`  ● GA (Pflicht): ${l.gaTask}`);
      lines.push(`  ★ EA (Zusatz): ${l.eaTask}`);
      if (l.materials.length > 0) {
        lines.push(`  Material: ${l.materials.join(', ')}`);
      }
      if (l.reservations.length > 0) {
        lines.push(`  Reservation / Hinweis: ${l.reservations.join(', ')}`);
      }
      if (l.links.length > 0) {
        lines.push(`  Links: ${l.links.map((x) => x.label).join(' · ')}`);
      }
    });
  }

  lines.push('');
  lines.push('2. WICHTIGE KLASSENINFOS & ROUTINEN:');
  classInfoNotes.forEach((n) => lines.push(`• ${n}`));

  if (pendingToday.length > 0) {
    lines.push('');
    lines.push('3. HEUTE/BISHER FÄLLIGE HINWEISE:');
    pendingToday.forEach((p) => lines.push(`• ${p}`));
  }

  lines.push('');
  lines.push(`4. RESERVE-MATERIAL: ${stvFolderHint}`);

  if (extraNote.trim()) {
    lines.push('');
    lines.push(`PERSÖNLICHE NOTIZ: ${extraNote.trim()}`);
  }

  return {
    targetDate: date,
    targetDateLabel,
    recipient,
    lessons,
    pendingToday,
    classInfoNotes,
    stvFolderHint,
    plainText: lines.join('\n'),
  };
}
