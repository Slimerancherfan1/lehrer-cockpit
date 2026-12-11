import { describe, expect, it } from 'vitest';
import { createDemoState } from '../../data/demoState';
import { generateSubstitutionBriefing } from './briefingGenerator';

describe('generateSubstitutionBriefing', () => {
  it('erstellt für den nächsten Schultag (Fr 27.11.2026) ein komplettes Briefing mit 4 Lektionen und Freitags-Ritual', () => {
    const state = createDemoState();
    const briefing = generateSubstitutionBriefing({
      state,
      recipient: 'Sabina Bajic',
      extraNote: 'Bitte um 07:20 Uhr iPad-Koffer aufschliessen.',
    });

    expect(briefing.targetDate).toBe('2026-11-27');
    expect(briefing.lessons).toHaveLength(4);
    expect(briefing.plainText).toContain('Sabina Bajic');
    expect(briefing.plainText).toContain('● GA');
    expect(briefing.plainText).toContain('★ EA');
    expect(briefing.plainText).toContain('Freitags-Ritual');
    expect(briefing.plainText).toContain('60_STELLVERTRETUNG');
    expect(briefing.plainText).toContain('iPad-Koffer aufschliessen');
  });
});
