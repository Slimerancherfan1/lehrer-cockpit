import type { QuarterId, SchoolWeek } from '../types/cockpit';

export function parseIsoDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatSwissDate(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return dateStr;
  const [y, m, d] = dateStr.split('-');
  return `${d}.${m}.${y}`;
}

export function formatSwissDateShort(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return dateStr;
  const [, m, d] = dateStr.split('-');
  return `${d}.${m}.`;
}

export function formatSwissWeekdayDate(dateStr: string): string {
  const dt = parseIsoDate(dateStr);
  const weekdays = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  return `${weekdays[dt.getDay()]}, ${formatSwissDate(dateStr)}`;
}

export function getIsoWeekNumber(dateStr: string): number {
  const d = parseIsoDate(dateStr);
  const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  return Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function diffDays(fromIso: string, toIso: string): number {
  const a = parseIsoDate(fromIso).getTime();
  const b = parseIsoDate(toIso).getTime();
  return Math.round((b - a) / 86400000);
}

export interface NextSchoolDayInfo {
  date: string;
  weekday: 'Mo' | 'Fr';
  isToday: boolean;
  label: string;
  weekNumber: number;
}

/**
 * Ermittelt ab activeDate den heutigen (falls Mo/Fr) oder nächsten Unterrichtstag (Montag oder Freitag).
 */
export function getNextSchoolDay(activeDate: string): NextSchoolDayInfo {
  const current = parseIsoDate(activeDate);
  const dow = current.getDay(); // 0=So, 1=Mo, 2=Di, 3=Mi, 4=Do, 5=Fr, 6=Sa

  if (dow === 1) {
    return {
      date: activeDate,
      weekday: 'Mo',
      isToday: true,
      label: `Heute · Montag, ${formatSwissDate(activeDate)}`,
      weekNumber: getIsoWeekNumber(activeDate),
    };
  }
  if (dow === 5) {
    return {
      date: activeDate,
      weekday: 'Fr',
      isToday: true,
      label: `Heute · Freitag, ${formatSwissDate(activeDate)}`,
      weekNumber: getIsoWeekNumber(activeDate),
    };
  }

  let daysToAdd = 1;
  let weekday: 'Mo' | 'Fr' = 'Mo';

  if (dow === 2 || dow === 3 || dow === 4) {
    // Di, Mi, Do -> nächster Unterrichtstag ist Freitag
    daysToAdd = 5 - dow;
    weekday = 'Fr';
  } else if (dow === 6) {
    // Sa -> Montag (+2)
    daysToAdd = 2;
    weekday = 'Mo';
  } else {
    // So -> Montag (+1)
    daysToAdd = 1;
    weekday = 'Mo';
  }

  const target = new Date(current);
  target.setDate(target.getDate() + daysToAdd);
  const targetIso = toIsoDate(target);
  const weekdayFull = weekday === 'Mo' ? 'Montag' : 'Freitag';
  const prefix = daysToAdd === 1 ? 'Morgen' : 'Nächster Schultag';

  return {
    date: targetIso,
    weekday,
    isToday: false,
    label: `${prefix} · ${weekdayFull}, ${formatSwissDate(targetIso)}`,
    weekNumber: getIsoWeekNumber(targetIso),
  };
}

export function isTaskOverdue(dueDate: string, activeDate: string, status: string): boolean {
  if (status === 'done') return false;
  return dueDate < activeDate;
}

export function formatTimeNowSwiss(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getTodayIsoDate(): string {
  return toIsoDate(new Date());
}

export function formatSwissLongDate(dateStr: string): string {
  const dt = parseIsoDate(dateStr);
  const weekdays = [
    'Sonntag',
    'Montag',
    'Dienstag',
    'Mittwoch',
    'Donnerstag',
    'Freitag',
    'Samstag',
  ];
  return `${weekdays[dt.getDay()]}, ${formatSwissDate(dateStr)}`;
}

export function getQuarterForWeek(weekNumber: number): QuarterId {
  if (weekNumber >= 33 && weekNumber <= 39) return 'Q1';
  if (weekNumber >= 40) return 'Q2';
  if (weekNumber >= 1 && weekNumber <= 15) return 'Q3';
  return 'Q4';
}

export function formatSwissDateTime(isoStr: string): string {
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return isoStr;
  return dt.toLocaleString('de-CH', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function addDaysIso(dateStr: string, days: number): string {
  const dt = parseIsoDate(dateStr);
  dt.setDate(dt.getDate() + days);
  return toIsoDate(dt);
}

export function getMondayOfIsoWeek(dateStr: string): string {
  const dt = parseIsoDate(dateStr);
  const day = dt.getDay(); // 0=So..6=Sa
  const diffToMonday = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diffToMonday);
  return toIsoDate(dt);
}

export function getFridayOfIsoWeek(dateStr: string): string {
  return addDaysIso(getMondayOfIsoWeek(dateStr), 4);
}

export function isBielHolidayWeek(mondayIso: string): boolean {
  const monday = getMondayOfIsoWeek(mondayIso);
  const holidayRanges: Array<[string, string]> = [
    ['2026-12-21', '2027-01-03'], // Weihnachtsferien 2026/27
    ['2027-02-15', '2027-02-21'], // Sportferien 2027
    ['2027-04-12', '2027-04-25'], // Frühlingsferien 2027
    ['2027-07-05', '2027-08-15'], // Sommerferien 2027
  ];
  return holidayRanges.some(([start, end]) => monday >= start && monday <= end);
}

export function createSchoolWeekForDate(
  dateStr: string,
  status: SchoolWeek['status'] = 'upcoming'
): SchoolWeek {
  const startDate = getMondayOfIsoWeek(dateStr);
  const endDate = getFridayOfIsoWeek(startDate);
  const weekNumber = getIsoWeekNumber(startDate);
  const quarter = getQuarterForWeek(weekNumber);
  const isHoliday = isBielHolidayWeek(startDate);

  return {
    weekNumber,
    quarter,
    label: `${formatSwissDate(startDate)}–${formatSwissDate(endDate)}`,
    startDate,
    endDate,
    status,
    weekGoal: isHoliday
      ? `Schulferien (Stadt Biel · KW ${weekNumber})`
      : `Wochenziel KW ${weekNumber} festlegen`,
    haFocus: isHoliday ? 'Keine Ferien-Hausaufgaben' : '10–15 Min. (4-Säulen-HA)',
    specialNote: isHoliday ? 'Schulferien Stadt Biel' : undefined,
  };
}
