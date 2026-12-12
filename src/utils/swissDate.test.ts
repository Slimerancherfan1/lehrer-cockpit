import { describe, expect, it } from 'vitest';
import {
  createSchoolWeekForDate,
  formatSwissLongDate,
  getFridayOfIsoWeek,
  getMondayOfIsoWeek,
  getNextSchoolDay,
  getQuarterForWeek,
  getTodayIsoDate,
  isBielHolidayWeek,
} from './swissDate';

describe('swissDate helpers', () => {
  it('berechnet das korrekte Schulquartal pro Kalenderwoche', () => {
    expect(getQuarterForWeek(35)).toBe('Q1');
    expect(getQuarterForWeek(50)).toBe('Q2');
    expect(getQuarterForWeek(8)).toBe('Q3');
    expect(getQuarterForWeek(22)).toBe('Q4');
  });

  it('formatiert Schweizer Langdatum mit vollständigem Wochentag', () => {
    expect(formatSwissLongDate('2026-12-11')).toBe('Freitag, 11.12.2026');
    expect(formatSwissLongDate('2026-11-26')).toBe('Donnerstag, 26.11.2026');
  });

  it('liefert ein gültiges ISO-Datum für heute', () => {
    expect(getTodayIsoDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('ermittelt für Freitag den heutigen Tag als Schultag', () => {
    const info = getNextSchoolDay('2026-12-11');
    expect(info.isToday).toBe(true);
    expect(info.weekday).toBe('Fr');
    expect(info.weekNumber).toBe(50);
  });

  it('berechnet Wochen-Montag, Freitag, neue Schulwochen und Bieler Ferienwochen korrekt', () => {
    expect(getMondayOfIsoWeek('2026-12-12')).toBe('2026-12-07');
    expect(getFridayOfIsoWeek('2026-12-12')).toBe('2026-12-11');

    const kw51 = createSchoolWeekForDate('2026-12-14');
    expect(kw51.weekNumber).toBe(51);
    expect(kw51.startDate).toBe('2026-12-14');
    expect(kw51.endDate).toBe('2026-12-18');
    expect(kw51.label).toBe('14.12.2026–18.12.2026');

    expect(isBielHolidayWeek('2026-12-14')).toBe(false);
    expect(isBielHolidayWeek('2026-12-21')).toBe(true);
    expect(isBielHolidayWeek('2026-12-28')).toBe(true);
  });
});
