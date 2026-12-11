import { describe, expect, it } from 'vitest';
import { createDemoState } from '../../data/demoState';
import { analyzeWochenblattLayout } from './wochenblattLayout';

describe('analyzeWochenblattLayout', () => {
  it('hält ein reguläres Wochenblatt innerhalb von 2 A4-Seiten', () => {
    const state = createDemoState();
    const metrics = analyzeWochenblattLayout(state.wochenblaetter[48]);

    expect(metrics.isOverTwoPages).toBe(false);
    expect(metrics.estimatedPages).toBe(2);
  });

  it('meldet Überlauf-Warnung bei mehreren Überträgen aus der Vorwoche und 2-Seiten-Warnung bei zu vielen Aufgaben', () => {
    const state = createDemoState();
    const wb = structuredClone(state.wochenblaetter[49]);
    wb.carryOverSourceCount = 3;
    wb.gaRows = [
      ...wb.gaRows,
      ...wb.gaRows.map((r, idx) => ({
        ...r,
        id: `extra-${idx}`,
        isCarryOver: true,
        tasks: ['1. Zusatzübertrag A', '2. Zusatzübertrag B', '3. Zusatzübertrag C', '4. Zusatzübertrag D'],
      })),
    ];

    const metrics = analyzeWochenblattLayout(wb);

    expect(metrics.hasCarryOverOverflow).toBe(true);
    expect(metrics.carryOverWarningText).toContain('Achtung: 5 Überträge');
    expect(metrics.isOverTwoPages).toBe(true);
    expect(metrics.pageOverflowWarningText).toContain('überschreitet 2 A4-Seiten');
  });
});
