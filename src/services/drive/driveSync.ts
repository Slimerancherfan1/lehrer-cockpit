import { DRIVE_NAMING_CONVENTIONS } from '../../data/constants';
import type {
  CockpitState,
  DriveFileRecord,
  ExternalDriveUpdate,
  SyncConflict,
} from '../../types/cockpit';
import { buildWochenblattGoogleDocsRequests } from '../documents/googleDocsAdapter';
import {
  createDriveConflictCopy,
  guardDocumentWrite,
} from './conflictGuard';
import { appendObservationsToSheet, syncFridayCheckToSheet } from './sheetsSync';

/**
 * Erstellt oder aktualisiert 00_Cockpit_State.json im Ordner 01_PLANUNG.
 */
export async function saveCockpitStateToDrive(params: {
  state: CockpitState;
  accessToken: string;
  planungFolderId?: string;
}): Promise<DriveFileRecord> {
  const { state, accessToken, planungFolderId } = params;
  const existing = state.sync.fileRegistry.cockpit_state;

  const jsonBody = JSON.stringify(
    {
      ...state,
      sync: {
        ...state.sync,
        offlineQueue: [],
        conflicts: [],
      },
    },
    null,
    2
  );

  if (existing?.fileId) {
    const res = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
        existing.fileId
      )}?uploadType=media&fields=id,name,modifiedTime,webViewLink`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: jsonBody,
      }
    );
    if (!res.ok) {
      throw new Error(`00_Cockpit_State.json Update fehlgeschlagen (${res.status})`);
    }
    const updated = (await res.json()) as {
      id: string;
      name: string;
      modifiedTime: string;
      webViewLink?: string;
    };
    return {
      key: 'cockpit_state',
      name: updated.name,
      fileId: updated.id,
      webViewLink: updated.webViewLink,
      lastKnownModifiedTime: updated.modifiedTime,
      lastSyncedAt: new Date().toISOString(),
    };
  }

  if (!planungFolderId) {
    throw new Error('Ordner 01_PLANUNG wurde noch nicht gefunden.');
  }

  // Multipart Upload für neue 00_Cockpit_State.json
  const boundary = 'cockpit_state_boundary_2026';
  const metadata = JSON.stringify({
    name: DRIVE_NAMING_CONVENTIONS.cockpitStateFile,
    parents: [planungFolderId],
    mimeType: 'application/json',
  });
  const multipartBody =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n` +
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${jsonBody}\r\n--${boundary}--`;

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );
  if (!res.ok) {
    throw new Error(`00_Cockpit_State.json Erstellung fehlgeschlagen (${res.status})`);
  }
  const created = (await res.json()) as {
    id: string;
    name: string;
    modifiedTime: string;
    webViewLink?: string;
  };
  return {
    key: 'cockpit_state',
    name: created.name,
    fileId: created.id,
    webViewLink: created.webViewLink,
    lastKnownModifiedTime: created.modifiedTime,
    lastSyncedAt: new Date().toISOString(),
  };
}

/**
 * Schreibt das aktive Wochenblatt via Google Docs API (mit vorherigem Konfliktschutz!).
 */
export async function syncWochenblattToGoogleDoc(params: {
  state: CockpitState;
  weekNumber: number;
  accessToken: string;
  wochenblattFolderId?: string;
  forceOverwrite?: boolean;
}): Promise<{
  record?: DriveFileRecord;
  conflict?: SyncConflict;
}> {
  const { state, weekNumber, accessToken, wochenblattFolderId, forceOverwrite } =
    params;
  const wb = state.wochenblaetter[weekNumber];
  if (!wb) {
    throw new Error(`Kein Wochenblatt für KW ${weekNumber} vorhanden.`);
  }

  let docRecord = state.sync.fileRegistry.wochenblatt;

  // Wenn noch kein Google Doc existiert, neues Dokument in 01_Aktuelles_Wochenblatt anlegen
  if (!docRecord) {
    const createRes = await fetch('https://docs.googleapis.com/v1/documents', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: `Wochenblatt_KW${weekNumber}_5Kl_Plaenke`,
      }),
    });
    if (!createRes.ok) {
      throw new Error(`Google Doc Erstellung fehlgeschlagen (${createRes.status})`);
    }
    const createdDoc = (await createRes.json()) as {
      documentId: string;
      title: string;
    };

    if (wochenblattFolderId) {
      await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
          createdDoc.documentId
        )}?addParents=${encodeURIComponent(wochenblattFolderId)}`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
    }

    docRecord = {
      key: 'wochenblatt',
      name: createdDoc.title,
      fileId: createdDoc.documentId,
      webViewLink: `https://docs.google.com/document/d/${createdDoc.documentId}/edit`,
    };
  } else if (!forceOverwrite) {
    // Konfliktschutz vor dem Schreiben!
    const guard = await guardDocumentWrite({
      record: docRecord,
      accessToken,
      cockpitSummary: `Wochenblatt KW ${weekNumber} (${wb.gaRows.length} GA-Fächer, ${wb.eaRows.length} EA-Aufträge)`,
    });
    if (guard.hasConflict && guard.conflict) {
      return { conflict: guard.conflict };
    }
  }

  // Aktuelle Dokumentlänge auslesen, Inhalt ersetzen & A4-Requests anwenden
  const docGet = await fetch(
    `https://docs.googleapis.com/v1/documents/${encodeURIComponent(docRecord.fileId)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!docGet.ok) {
    throw new Error(`Google Doc Lesen fehlgeschlagen (${docGet.status})`);
  }
  const docJson = (await docGet.json()) as {
    body?: { content?: Array<{ endIndex?: number }> };
  };
  const contentList = docJson.body?.content || [];
  const lastEnd = contentList[contentList.length - 1]?.endIndex || 2;

  const requests: Array<Record<string, unknown>> = [];
  if (lastEnd > 2) {
    requests.push({
      deleteContentRange: {
        range: { startIndex: 1, endIndex: lastEnd - 1 },
      },
    });
  }
  requests.push(...buildWochenblattGoogleDocsRequests(wb, state));

  const batchRes = await fetch(
    `https://docs.googleapis.com/v1/documents/${encodeURIComponent(
      docRecord.fileId
    )}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ requests }),
    }
  );
  if (!batchRes.ok) {
    throw new Error(`Google Doc Aktualisierung fehlgeschlagen (${batchRes.status})`);
  }

  // Neuen modifiedTime Zeitstempel sichern
  const metaRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      docRecord.fileId
    )}?fields=modifiedTime,webViewLink`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const metaJson = metaRes.ok
    ? ((await metaRes.json()) as { modifiedTime?: string; webViewLink?: string })
    : {};

  return {
    record: {
      ...docRecord,
      webViewLink: metaJson.webViewLink || docRecord.webViewLink,
      lastKnownModifiedTime: metaJson.modifiedTime || new Date().toISOString(),
      lastSyncedAt: new Date().toISOString(),
    },
  };
}

export async function flushLiveSyncQueue(params: {
  state: CockpitState;
  accessToken: string;
  planungFolderId?: string;
}): Promise<{
  updatedStateRecord?: DriveFileRecord;
  syncedObservationIds: string[];
  conflict?: SyncConflict;
}> {
  const { state, accessToken, planungFolderId } = params;
  const syncedObservationIds: string[] = [];

  const updatedStateRecord = await saveCockpitStateToDrive({
    state,
    accessToken,
    planungFolderId,
  });

  const sheetRecord = state.sync.fileRegistry.beurteilung_sheet;
  if (sheetRecord) {
    const unsyncedObs = state.observations.filter((o) => !o.syncedToSheet);
    if (unsyncedObs.length > 0) {
      await appendObservationsToSheet({
        spreadsheetId: sheetRecord.fileId,
        accessToken,
        observations: state.observations,
        students: state.students,
      });
      for (const o of unsyncedObs) {
        syncedObservationIds.push(o.id);
      }
    }

    const fridayQueueItem = state.sync.offlineQueue.find(
      (q) => q.actionType === 'sync_sheet_friday_check'
    );
    if (fridayQueueItem) {
      const checks = state.weeklyChecks[state.meta.currentWeekNumber] || {};
      await syncFridayCheckToSheet({
        spreadsheetId: sheetRecord.fileId,
        accessToken,
        weekNumber: state.meta.currentWeekNumber,
        students: state.students,
        checks,
      });
    }
  }

  return { updatedStateRecord, syncedObservationIds };
}

export async function resolveConflictWithCopy(params: {
  conflict: SyncConflict;
  accessToken: string;
}): Promise<{ newFileId: string; newName: string }> {
  return createDriveConflictCopy(
    params.conflict.fileId,
    params.conflict.fileName,
    params.accessToken
  );
}

/**
 * Lädt 00_Cockpit_State.json aus Google Drive herunter, falls vorhanden.
 */
export async function loadCockpitStateFromDrive(
  fileId: string,
  accessToken: string
): Promise<Partial<CockpitState> | null> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (!res.ok) {
    throw new Error(
      `00_Cockpit_State.json konnte nicht aus Drive geladen werden (${res.status})`
    );
  }
  const parsed = (await res.json()) as unknown;
  if (
    parsed &&
    typeof parsed === 'object' &&
    ('meta' in parsed || 'lessons' in parsed)
  ) {
    return parsed as Partial<CockpitState>;
  }
  return null;
}

/**
 * Vergleicht zwei Drive-Dateiregister und erkennt Dateien, die extern
 * (z. B. durch Gemini Tasks oder direkt in Google Drive) geändert wurden.
 */
export function detectExternalDriveChanges(
  prevRegistry: Partial<Record<DriveFileRecord['key'], DriveFileRecord>>,
  nextRegistry: Partial<Record<DriveFileRecord['key'], DriveFileRecord>>
): ExternalDriveUpdate[] {
  const updates: ExternalDriveUpdate[] = [];
  for (const [rawKey, nextRecord] of Object.entries(nextRegistry)) {
    if (!nextRecord || !nextRecord.lastKnownModifiedTime) continue;
    const key = rawKey as DriveFileRecord['key'];
    const prevRecord = prevRegistry[key];
    if (!prevRecord?.lastKnownModifiedTime) continue;

    const prevTs = new Date(prevRecord.lastKnownModifiedTime).getTime();
    const nextTs = new Date(nextRecord.lastKnownModifiedTime).getTime();
    if (!Number.isNaN(prevTs) && !Number.isNaN(nextTs) && nextTs - prevTs > 2000) {
      updates.push({
        key,
        name: nextRecord.name,
        modifiedTime: nextRecord.lastKnownModifiedTime,
        webViewLink: nextRecord.webViewLink,
      });
    }
  }
  return updates;
}
