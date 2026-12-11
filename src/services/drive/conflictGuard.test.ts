import { describe, expect, it } from 'vitest';
import { evaluateModifiedTimeConflict } from './conflictGuard';

describe('evaluateModifiedTimeConflict', () => {
  it('erlaubt Schreiben wenn driveModifiedTime mit lastKnownModifiedTime übereinstimmt', () => {
    const res = evaluateModifiedTimeConflict({
      fileKey: 'wochenblatt',
      fileName: 'Wochenblatt_KW49',
      fileId: 'doc-123',
      lastKnownModifiedTime: '2026-11-26T16:00:00.000Z',
      driveModifiedTime: '2026-11-26T16:00:01.000Z',
      cockpitSummary: 'KW 49 Entwurf',
    });

    expect(res.hasConflict).toBe(false);
    expect(res.conflict).toBeUndefined();
  });

  it('stoppt Schreibvorgang und liefert SyncConflict bei neuerer manueller Drive-Änderung', () => {
    const res = evaluateModifiedTimeConflict({
      fileKey: 'wochenblatt',
      fileName: 'Wochenblatt_KW49',
      fileId: 'doc-123',
      lastKnownModifiedTime: '2026-11-26T16:00:00.000Z',
      driveModifiedTime: '2026-11-26T17:15:00.000Z',
      cockpitSummary: 'KW 49 Entwurf',
    });

    expect(res.hasConflict).toBe(true);
    expect(res.conflict).toBeDefined();
    expect(res.conflict?.fileName).toBe('Wochenblatt_KW49');
  });
});
