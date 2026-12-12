import type { PendingCategory, QuarterId, SubjectId } from '../types/cockpit';

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  shortName: string;
  materialsLabel: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  accentDot: string;
  printLabel: string;
}

export const SUBJECTS: Record<SubjectId, SubjectMeta> = {
  deutsch: {
    id: 'deutsch',
    name: 'Deutsch',
    shortName: 'Deu',
    materialsLabel: 'Grammatik & Rechtschreibung · Die Sprachstarken 5',
    accentBg: 'bg-amber-50 dark:bg-amber-950/35',
    accentText: 'text-amber-800 dark:text-amber-300',
    accentBorder: 'border-amber-200 dark:border-amber-800/60',
    accentDot: 'bg-amber-500',
    printLabel: 'Deu',
  },
  franzoesisch: {
    id: 'franzoesisch',
    name: 'Französisch',
    shortName: 'Franz',
    materialsLabel: 'Mille feuilles 5.1, 5.2, 5.3 · Vokabulartests (0.5×)',
    accentBg: 'bg-sky-50 dark:bg-sky-950/35',
    accentText: 'text-sky-800 dark:text-sky-300',
    accentBorder: 'border-sky-200 dark:border-sky-800/60',
    accentDot: 'bg-sky-600',
    printLabel: 'Franz',
  },
  nmg: {
    id: 'nmg',
    name: 'NMG',
    shortName: 'NMG',
    materialsLabel: 'Ethik, Religionen & Weltsichten · NaTech 5',
    accentBg: 'bg-emerald-50 dark:bg-emerald-950/35',
    accentText: 'text-emerald-800 dark:text-emerald-300',
    accentBorder: 'border-emerald-200 dark:border-emerald-800/60',
    accentDot: 'bg-emerald-600',
    printLabel: 'NMG',
  },
  mi: {
    id: 'mi',
    name: 'Medien & Informatik',
    shortName: 'M & I',
    materialsLabel: 'Inform@21 · TypingClub · Halbklassen HK A / HK B',
    accentBg: 'bg-teal-50 dark:bg-teal-950/35',
    accentText: 'text-teal-800 dark:text-teal-300',
    accentBorder: 'border-teal-200 dark:border-teal-800/60',
    accentDot: 'bg-teal-600',
    printLabel: 'M & I',
  },
};

export const SUBJECT_LIST: SubjectMeta[] = [
  SUBJECTS.deutsch,
  SUBJECTS.franzoesisch,
  SUBJECTS.nmg,
  SUBJECTS.mi,
];

export const PENDING_CATEGORIES: Record<
  PendingCategory,
  { label: string; shortLabel: string }
> = {
  drucken: { label: 'Drucken / Kopieren', shortLabel: 'Drucken' },
  material: { label: 'Material / Technik', shortLabel: 'Material' },
  korrigieren: { label: 'Korrigieren', shortLabel: 'Korrigieren' },
  sabina: { label: 'Stellenpartnerin (Sabina)', shortLabel: 'Sabina' },
  eltern_admin: { label: 'Eltern / Admin', shortLabel: 'Eltern/Admin' },
  planung: { label: 'Planung & Unterricht', shortLabel: 'Planung' },
};

export const SUBJECT_READINESS_PROMPTS: Record<
  SubjectId,
  { checkLabel: string; noteLabel: string; notePlaceholder: string }
> = {
  franzoesisch: {
    checkLabel:
      'Französisch-Check: Aussprache aller Wörter/Sätze/Zahlen & c/ç sicher? Audio-Tracks & Wörterbücher bereit?',
    noteLabel: 'Aussprache- & Sprachhinweise (Französisch)',
    notePlaceholder: 'z. B. schwierige Wörter laut vorgeübt, Liaison, Audio-Track Nr. ...',
  },
  deutsch: {
    checkLabel:
      'Deutsch-Check: Beispielsätze, Grammatikproben (Artikel/Zeit/Steigerung) & AH-Lösungen am Lösungstisch klar?',
    noteLabel: 'Erklär- & Proben-Hinweise (Deutsch)',
    notePlaceholder: 'z. B. Fangwörter-Beispiele an der Tafel, AH-Lösung S. ...',
  },
  nmg: {
    checkLabel:
      'NMG-Check: Thema/Experiment durchgespielt, Material getestet & Folgethema mit Sabina abgestimmt?',
    noteLabel: 'Experiment- & Themenhinweise (NMG)',
    notePlaceholder: 'z. B. Sicherheits-/Ablaufhinweis, Folgethema nach aktuellem Block...',
  },
  mi: {
    checkLabel:
      'M&I-Check: iPads/Laptops, Logins, Links/Roadmap getestet & Halbklasse A / B exakt auf gleichem Stand?',
    noteLabel: 'Technik- & Halbklassen-Hinweis (M&I)',
    notePlaceholder: 'z. B. WLAN/iPad-Wagen, TypingClub-Stand HK A vs. HK B...',
  },
};

export const TIMETABLE_TEMPLATE = {
  monday: [
    { startTime: '14:35', endTime: '15:20', subject: 'franzoesisch' as SubjectId, halfClass: 'ALL' as const },
    { startTime: '15:35', endTime: '16:20', subject: 'mi' as SubjectId, halfClass: 'HK_A' as const },
  ],
  friday: [
    { startTime: '07:25', endTime: '08:10', subject: 'mi' as SubjectId, halfClass: 'HK_B' as const },
    { startTime: '08:15', endTime: '09:00', subject: 'deutsch' as SubjectId, halfClass: 'ALL' as const },
    { startTime: '09:05', endTime: '09:50', subject: 'franzoesisch' as SubjectId, halfClass: 'ALL' as const },
    { startTime: '10:10', endTime: '11:15', subject: 'nmg' as SubjectId, halfClass: 'ALL' as const },
  ],
  fridayRitual: 'Ab 11:00 Uhr Freitags-Ritual: Wochenblatt-Kontrolle, Aufräumen und Lesen',
};

export const QUARTERS: Array<{ id: QuarterId; label: string; range: string }> = [
  { id: 'Q1', label: 'Q1 · Sommer–Herbst', range: 'KW 33–38' },
  { id: 'Q2', label: 'Q2 · Herbst–Weihnachten', range: 'KW 42–52' },
  { id: 'Q3', label: 'Q3 · Winter–Frühling', range: 'KW 02–14' },
  { id: 'Q4', label: 'Q4 · Frühling–Sommer', range: 'KW 17–26' },
];

export const DRIVE_FOLDER_STRUCTURE = [
  { code: '00_SYSTEM', title: '00_SYSTEM', desc: 'Routinen, Spiel-Toolbox, Stille-Start-Bank, 4-Takt-Slides, Vorlagen' },
  { code: '01_PLANUNG', title: '01_PLANUNG', desc: 'Planungsstand, Quartalsplanung, Lernziele, Wochenblatt, Prüfungen' },
  { code: '02_GRUNDLAGEN', title: '02_GRUNDLAGEN', desc: 'Lehrplan 21, Stundenplan, Schulferienplan Biel' },
  { code: '10_DEUTSCH', title: '10_DEUTSCH', desc: 'Die Sprachstarken 5 · Grammatik & Rechtschreibung' },
  { code: '20_FRANZOESISCH', title: '20_FRANZOESISCH', desc: 'Mille feuilles 5.1–5.3 · Revue & Tâches' },
  { code: '30_NMG', title: '30_NMG', desc: 'Ethik, Religionen, NaTech & 04_Themen_Korb' },
  { code: '40_MI', title: '40_MEDIEN & INFORMATIK', desc: 'Inform@21 · TypingClub · Halbklassen A/B' },
  { code: '50_TRAINING', title: '50_PRUEFUNGSTRAINING_UND_ZUSATZMATERIAL', desc: 'Freiwilliges Holschuld-Übungsmaterial nach Fächern' },
  { code: '60_STV', title: '60_STELLVERTRETUNG', desc: 'Tages-Briefings & Notfall-Unterlagen' },
  { code: '70_BEURTEILUNG', title: '70_ELTERNGESPRAECHE_UND_BEURTEILUNG', desc: 'Noten-Sheet, Kurzbeobachtungen, 3-Sätze-Elterngespräche' },
  { code: '80_BIBLIOTHEK', title: '80_MATERIALBIBLIOTHEK_UND_EXKURSIONEN', desc: 'Zusatzmaterial & Ausflüge' },
  { code: '90_ARCHIV', title: '90_ARCHIV', desc: 'Abgeschlossene Quartale & Sicherungen' },
];

export const DRIVE_NAMING_CONVENTIONS = {
  cockpitStateFile: '00_Cockpit_State.json',
  planungsstandPrefix: '00_Planungsstand_SJ2026-27',
  grobplanungPrefix: '01_Jahres_und_Quartalsplanung_SJ2026-27',
  lernzielePrefix: '02_Lernziele_und_Pruefungsuebersicht_SJ2026-27',
  beurteilungSheetPrefix: '00_Beurteilung_Noten_und_Beobachtungen_SJ2026-27',
  wochenblattFolderHints: ['01_Aktuelles_Wochenblatt', '03_Wochenplanung'],
  planungFolderHints: ['01_PLANUNG'],
  beurteilungFolderHints: ['70_ELTERNGESPRAECHE_UND_BEURTEILUNG', '70_BEURTEILUNG'],
  sheetTabs: {
    grades: 'Pruefungen_und_Noten',
    observations: 'Kurzbeobachtungen_Eltern',
    weeklyCheck: 'HA_und_Wochenblatt_Check',
    scale: 'Notenskala_Rechner',
  },
};

export const EXAM_MILESTONE_LABELS = [
  'Lernzielblatt erstellt & abgegeben',
  'Holschuld-Training verknüpft',
  'Prüfungs-Stoff-Garantie (alle Themen ✅)',
  'Spezial-Check (Audio / Material / Raster)',
  'Gedruckt (21×) & durchgeführt',
  'Korrigiert, eingetragen & Unterschriften zurück',
];
