import { describe, expect, it } from 'vitest';
import type { DriveFileRecord } from '../../types/cockpit';
import { detectExternalDriveChanges } from './driveSync';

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
