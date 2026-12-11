import { describe, expect, it } from 'vitest';
import { createDemoState } from '../../data/demoState';
import {
  buildGeminiMicroDebriefPrompt,
  DEFAULT_GEMINI_URL,
  getGeminiDebriefUrl,
} from './geminiBridge';

describe('geminiBridge', () => {
  it('verwendet gültige benutzerdefinierte Gemini-URL oder fällt auf Standard zurück', () => {
    const state = createDemoState();
    expect(getGeminiDebriefUrl(state)).toBe(DEFAULT_GEMINI_URL);

    state.meta.geminiDebriefUrl = 'https://gemini.google.com/gem/12345';
    expect(getGeminiDebriefUrl(state)).toBe('https://gemini.google.com/gem/12345');

    state.meta.geminiDebriefUrl = 'javascript:alert(1)';
    expect(getGeminiDebriefUrl(state)).toBe(DEFAULT_GEMINI_URL);
  });

  it('erstellt einen Micro-Debrief-Prompt mit Datum, KW, Lektionsstand und Notizen', () => {
    const state = createDemoState();
    const prompt = buildGeminiMicroDebriefPrompt(
      state,
      'Französisch GA fertig, NMG-Poster brauchen noch 10 Min.'
    );

    expect(prompt).toContain('Donnerstag, 26.11.2026');
    expect(prompt).toContain('KW 48');
    expect(prompt).toContain('Aktueller Stand KW 48:');
    expect(prompt).toContain('Französisch GA fertig, NMG-Poster brauchen noch 10 Min.');
    expect(prompt).toContain('00_Planungsstand_SJ2026-27');
  });

  it('fügt Platzhalter ein, wenn keine Notizen eingegeben wurden', () => {
    const state = createDemoState();
    state.meta.currentWeekNumber = 50;
    const prompt = buildGeminiMicroDebriefPrompt(state, '   ');

    expect(prompt).not.toContain('Aktueller Stand KW 50:');
    expect(prompt).toContain('[Hier kurz ergänzen, wie weit wir heute gekommen sind]');
  });
});
