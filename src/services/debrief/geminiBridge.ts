import { SUBJECTS } from '../../data/constants';
import type { CockpitState } from '../../types/cockpit';
import { formatSwissLongDate } from '../../utils/swissDate';

export const DEFAULT_GEMINI_URL = 'https://gemini.google.com/app';

export function getGeminiDebriefUrl(state: CockpitState): string {
  const custom = state.meta.geminiDebriefUrl?.trim();
  if (custom && (custom.startsWith('http://') || custom.startsWith('https://'))) {
    return custom;
  }
  return DEFAULT_GEMINI_URL;
}

export function buildGeminiMicroDebriefPrompt(
  state: CockpitState,
  rawNotes: string
): string {
  const dateLabel = formatSwissLongDate(state.meta.activeDemoDate);
  const kw = state.meta.currentWeekNumber;
  const quarter = state.meta.currentQuarter;

  const weekLessons = state.lessons.filter((l) => l.weekNumber === kw);
  const lessonLines = weekLessons.map((l) => {
    const icon = l.status === 'done' ? '✅' : l.status === 'partial' ? '⏳' : '⭕';
    const hc =
      l.halfClass === 'HK_A' ? ' (HK A)' : l.halfClass === 'HK_B' ? ' (HK B)' : '';
    return `- ${icon} ${l.weekday} · ${SUBJECTS[l.subject].shortName}${hc}: ${l.title}`;
  });

  const sections: string[] = [
    `Micro-Debrief vom ${dateLabel} (KW ${kw}, ${quarter} · ${state.meta.className}, ${state.meta.schoolName})`,
  ];

  if (lessonLines.length > 0) {
    sections.push('', `Aktueller Stand KW ${kw}:`, ...lessonLines);
  }

  const trimmedNotes = rawNotes.trim();
  sections.push(
    '',
    'Mein Micro-Debrief:',
    trimmedNotes || '[Hier kurz ergänzen, wie weit wir heute gekommen sind]'
  );

  sections.push(
    '',
    'Bitte aktualisiere auf dieser Basis meinen Planungsstand (00_Planungsstand_SJ2026-27), passe die nächsten Feinplanungen und Überträge an und zeige mir kurz, was fürs nächste Wochenblatt nachgezogen werden muss.'
  );

  return sections.join('\n');
}
