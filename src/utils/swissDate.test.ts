import { describe, expect, it } from 'vitest';
import {
  formatSwissLongDate,
  getNextSchoolDay,
  getQuarterForWeek,
  getTodayIsoDate,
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
});
