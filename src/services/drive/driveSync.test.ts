import { describe, expect, it } from 'vitest';
import { createDemoState } from '../../data/demoState';
import type { DriveFileRecord } from '../../types/cockpit';
import {
  buildLessonFeinplanungDocText,
  detectExternalDriveChanges,
  extractGoogleDocId,
} from './driveSync';

describe('detectExternalDriveChanges', () => {
  it('ignoriert unveränderte oder minimal abweichende Zeitstempel (<= 2s)', () => {
    const prev: Partial<Record<DriveFileRecord['key'], DriveFileRecord>> = {
      planungsstand: {
        key: 'planungsstand',
        name: '00_Planungsstand_SJ2026-27',
        fileId: 'file-1',
        lastKnownModifiedTime: '2026-12-11T18:00:00.000Z',
      },
    };
    const next: Partial<Record<DriveFileRecord['key'], DriveFileRecord>> = {
      planungsstand: {
        key: 'planungsstand',
        name: '00_Planungsstand_SJ2026-27',
        fileId: 'file-1',
        lastKnownModifiedTime: '2026-12-11T18:00:01.000Z',
      },
    };

    expect(detectExternalDriveChanges(prev, next)).toEqual([]);
  });

  it('meldet Dateien, die in Google Drive neuer als bekannt sind', () => {
    const prev: Partial<Record<DriveFileRecord['key'], DriveFileRecord>> = {
      planungsstand: {
        key: 'planungsstand',
        name: '00_Planungsstand_SJ2026-27',
        fileId: 'file-1',
        lastKnownModifiedTime: '2026-12-11T18:00:00.000Z',
      },
      wochenblatt: {
        key: 'wochenblatt',
        name: 'Wochenblatt_KW50',
        fileId: 'file-2',
        lastKnownModifiedTime: '2026-12-11T17:00:00.000Z',
      },
    };
    const next: Partial<Record<DriveFileRecord['key'], DriveFileRecord>> = {
      planungsstand: {
        key: 'planungsstand',
        name: '00_Planungsstand_SJ2026-27',
        fileId: 'file-1',
        lastKnownModifiedTime: '2026-12-11T19:15:00.000Z',
        webViewLink: 'https://docs.google.com/document/d/file-1/edit',
      },
      wochenblatt: {
        key: 'wochenblatt',
        name: 'Wochenblatt_KW50',
        fileId: 'file-2',
        lastKnownModifiedTime: '2026-12-11T17:00:00.000Z',
      },
    };

    const updates = detectExternalDriveChanges(prev, next);
    expect(updates).toHaveLength(1);
    expect(updates[0]).toMatchObject({
      key: 'planungsstand',
      name: '00_Planungsstand_SJ2026-27',
      modifiedTime: '2026-12-11T19:15:00.000Z',
    });
  });
});

describe('Feinplanung Drive Helpers', () => {
  it('extrahiert Google-Doc-IDs aus URLs und ignoriert Demo-Hashes', () => {
    expect(extractGoogleDocId('#demo-feinplanung-deu')).toBeNull();
    expect(
      extractGoogleDocId('https://docs.google.com/document/d/1AbCdEfGhIjKlMnOpQrStUvWxYz123456/edit')
    ).toBe('1AbCdEfGhIjKlMnOpQrStUvWxYz123456');
    expect(extractGoogleDocId('1AbCdEfGhIjKlMnOpQrStUvWxYz123456')).toBe(
      '1AbCdEfGhIjKlMnOpQrStUvWxYz123456'
    );
  });

  it('erzeugt einen eindeutigen marker-basierten Feinplanungs-Block für Google Docs', () => {
    const state = createDemoState();
    const lesson = {
      ...state.lessons[0],
      feinplanungDetails: 'Eigenes Skript für Einstieg: erst Audio hören.',
    };
    const text = buildLessonFeinplanungDocText(lesson, state);

    expect(text).toContain(`=== COCKPIT LIVE-FEINPLANUNG (${lesson.id}) ===`);
    expect(text).toContain('Eigenes Skript für Einstieg: erst Audio hören.');
    expect(text).toContain(`=== ENDE COCKPIT LIVE-FEINPLANUNG (${lesson.id}) ===`);
  });
});
