import { DRIVE_NAMING_CONVENTIONS, SUBJECTS } from '../../data/constants';
import type {
  ExamGradeSheet,
  ExamItem,
  Student,
  StudentObservation,
  WeeklyCheckMark,
} from '../../types/cockpit';
import {
  calculateSwissExactGrade,
  getGradePredicate,
  roundToHalfGrade,
} from '../grades/swissGrade';
import { formatSwissDate } from '../../utils/swissDate';

/**
 * Schreibt neue 1-Zeilen-Beobachtungen gezielt in den Tab Kurzbeobachtungen_Eltern.
 */
export async function appendObservationsToSheet(params: {
  spreadsheetId: string;
  accessToken: string;
  observations: StudentObservation[];
  students: Student[];
}): Promise<number> {
  const { spreadsheetId, accessToken, observations, students } = params;
  const unsynced = observations.filter((o) => !o.syncedToSheet);
  if (unsynced.length === 0) return 0;

  const rows = unsynced.map((o) => {
    const student = students.find((s) => s.id === o.studentId);
    return [
      formatSwissDate(o.date),
      student?.initials || o.studentId,
      o.subject ? SUBJECTS[o.subject].name : 'Allgemein',
      o.text,
      'Cockpit-Debrief',
    ];
  });

  const range = encodeURIComponent(
    `${DRIVE_NAMING_CONVENTIONS.sheetTabs.observations}!A:E`
  );
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${range}:append?valueInputOption=USER_ENTERED`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values: rows }),
  });

  if (!res.ok) {
    throw new Error(`Sheets-Update (Kurzbeobachtungen) fehlgeschlagen (${res.status})`);
  }
  return unsynced.length;
}

/**
 * Schreibt den Freitags-Abhak-Status gezielt in den Tab HA_und_Wochenblatt_Check.
 */
export async function syncFridayCheckToSheet(params: {
  spreadsheetId: string;
  accessToken: string;
  weekNumber: number;
  students: Student[];
  checks: Record<string, WeeklyCheckMark>;
}): Promise<void> {
  const { spreadsheetId, accessToken, weekNumber, students, checks } = params;
  const rows = students.map((s) => [
    `KW ${weekNumber}`,
    s.seatNumber,
    s.initials,
    s.halfClass,
    checks[s.id] || '',
  ]);

  const range = encodeURIComponent(
    `${DRIVE_NAMING_CONVENTIONS.sheetTabs.weeklyCheck}!A:E`
  );
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${range}:append?valueInputOption=USER_ENTERED`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values: rows }),
  });

  if (!res.ok) {
    throw new Error(`Sheets-Update (HA_und_Wochenblatt_Check) fehlgeschlagen (${res.status})`);
  }
}

/**
 * Schreibt berechnete Prüfungsnoten gezielt in den Tab Pruefungen_und_Noten.
 */
export async function syncGradesToSheet(params: {
  spreadsheetId: string;
  accessToken: string;
  exam: ExamItem;
  sheet: ExamGradeSheet;
  students: Student[];
}): Promise<number> {
  const { spreadsheetId, accessToken, exam, sheet, students } = params;
  const rows = students.map((s) => {
    const entry = sheet.entries[s.id];
    const valid =
      entry?.achievedPoints !== null &&
      entry?.achievedPoints !== undefined &&
      !entry?.absent;
    const exact = valid
      ? calculateSwissExactGrade(entry.achievedPoints!, sheet.maxPoints)
      : null;
    const rounded = exact !== null ? roundToHalfGrade(exact) : null;
    return [
      formatSwissDate(exam.date),
      SUBJECTS[exam.subject].name,
      exam.title,
      `${exam.weight}x`,
      s.initials,
      valid ? entry.achievedPoints : 'Abwesend',
      sheet.maxPoints,
      exact !== null ? exact : '',
      rounded !== null ? rounded : '',
      rounded !== null ? getGradePredicate(rounded) : 'Nachholen / Offen',
    ];
  });

  const range = encodeURIComponent(
    `${DRIVE_NAMING_CONVENTIONS.sheetTabs.grades}!A:J`
  );
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${range}:append?valueInputOption=USER_ENTERED`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values: rows }),
  });

  if (!res.ok) {
    throw new Error(`Sheets-Update (Pruefungen_und_Noten) fehlgeschlagen (${res.status})`);
  }
  return rows.length;
}
