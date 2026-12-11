import type { DriveFileRecord, SyncConflict } from '../../types/cockpit';

export interface ConflictCheckResult {
  hasConflict: boolean;
  driveModifiedTime: string;
  conflict?: SyncConflict;
}

/**
 * Prüft vor jedem Schreibvorgang auf ein Google Doc dessen modifiedTime über die Drive API v3
 * gegen den zuletzt bekannten Sync-Zeitstempel. Bei Abweichung wird ein Konflikt gemeldet
 * und der automatische Schreibvorgang gestoppt.
 */
export async function fetchDriveModifiedTime(
  fileId: string,
  accessToken: string
): Promise<{ modifiedTime: string; name?: string }> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    fileId
  )}?fields=id,name,modifiedTime`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Drive Metadaten-Abruf fehlgeschlagen (${response.status})`);
  }

  const data = (await response.json()) as { modifiedTime?: string; name?: string };
  if (!data.modifiedTime) {
    throw new Error('Drive API lieferte keinen modifiedTime-Zeitstempel.');
  }
  return { modifiedTime: data.modifiedTime, name: data.name };
}

export function evaluateModifiedTimeConflict(params: {
  fileKey: DriveFileRecord['key'];
  fileName: string;
  fileId: string;
  lastKnownModifiedTime?: string;
  driveModifiedTime: string;
  cockpitSummary: string;
}): ConflictCheckResult {
  const {
    fileKey,
    fileName,
    fileId,
    lastKnownModifiedTime,
    driveModifiedTime,
    cockpitSummary,
  } = params;

  if (!lastKnownModifiedTime) {
    return { hasConflict: false, driveModifiedTime };
  }

  const knownTs = new Date(lastKnownModifiedTime).getTime();
  const driveTs = new Date(driveModifiedTime).getTime();

  // Toleranz 2 Sekunden für Rundungsabweichungen
  if (driveTs - knownTs > 2000) {
    return {
      hasConflict: true,
      driveModifiedTime,
      conflict: {
        id: `conflict-${fileKey}-${Date.now()}`,
        fileKey,
        fileName,
        fileId,
        driveModifiedTime,
        lastKnownModifiedTime,
        driveSummary: `Das Dokument «${fileName}» wurde direkt in Google Drive um ${new Date(
          driveModifiedTime
        ).toLocaleString('de-CH')} bearbeitet.`,
        cockpitSummary,
        detectedAt: new Date().toISOString(),
      },
    };
  }

  return { hasConflict: false, driveModifiedTime };
}

export async function guardDocumentWrite(params: {
  record: DriveFileRecord;
  accessToken: string;
  cockpitSummary: string;
}): Promise<ConflictCheckResult> {
  const { record, accessToken, cockpitSummary } = params;
  const remote = await fetchDriveModifiedTime(record.fileId, accessToken);
  return evaluateModifiedTimeConflict({
    fileKey: record.key,
    fileName: record.name,
    fileId: record.fileId,
    lastKnownModifiedTime: record.lastKnownModifiedTime,
    driveModifiedTime: remote.modifiedTime,
    cockpitSummary,
  });
}

export async function createDriveConflictCopy(
  fileId: string,
  originalName: string,
  accessToken: string
): Promise<{ newFileId: string; newName: string }> {
  const stamp = new Date().toISOString().slice(0, 16).replace('T', '_');
  const newName = `${originalName}_Cockpit_Kopie_${stamp}`;

  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/copy`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: newName }),
    }
  );

  if (!response.ok) {
    throw new Error(`Kopie konnte nicht in Drive erstellt werden (${response.status})`);
  }

  const data = (await response.json()) as { id: string; name?: string };
  return { newFileId: data.id, newName: data.name || newName };
}
