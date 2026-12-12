import { DRIVE_NAMING_CONVENTIONS } from '../../data/constants';
import type {
  DiscoveredFeinplanungDoc,
  DriveFileRecord,
  SubjectId,
} from '../../types/cockpit';

interface DriveItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
}

async function listFolderChildren(
  folderId: string,
  accessToken: string
): Promise<DriveItem[]> {
  const q = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
  const fields = encodeURIComponent(
    'files(id,name,mimeType,modifiedTime,webViewLink)'
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&pageSize=100`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Drive Ordnerabfrage fehlgeschlagen (${res.status})`);
  }
  const json = (await res.json()) as { files?: DriveItem[] };
  return json.files || [];
}

function findByHints(items: DriveItem[], hints: string[]): DriveItem | undefined {
  for (const hint of hints) {
    const found = items.find((i) =>
      i.name.toLowerCase().includes(hint.toLowerCase())
    );
    if (found) return found;
  }
  return undefined;
}

export interface DiscoveryResult {
  fileRegistry: Partial<Record<DriveFileRecord['key'], DriveFileRecord>>;
  folderLinks: Record<string, string>;
  feinplanungDocs: DiscoveredFeinplanungDoc[];
  planungFolderId?: string;
  wochenblattFolderId?: string;
}

const FOLDER_MIME = 'application/vnd.google-apps.folder';
const DOC_OR_PDF_MIMES = new Set([
  'application/vnd.google-apps.document',
  'application/pdf',
]);

async function collectFeinplanungDocsFromFolder(params: {
  folderId: string;
  folderName: string;
  subject?: SubjectId;
  accessToken: string;
  target: DiscoveredFeinplanungDoc[];
  seenIds: Set<string>;
  depth?: number;
}): Promise<void> {
  const { folderId, folderName, subject, accessToken, target, seenIds, depth = 0 } = params;
  try {
    const items = await listFolderChildren(folderId, accessToken);
    for (const item of items) {
      if (DOC_OR_PDF_MIMES.has(item.mimeType) && !seenIds.has(item.id)) {
        seenIds.add(item.id);
        target.push({
          fileId: item.id,
          name: item.name,
          subject,
          webViewLink: item.webViewLink,
          modifiedTime: item.modifiedTime,
          folderName,
        });
      } else if (
        item.mimeType === FOLDER_MIME &&
        depth < 1 &&
        /feinplanung|wochenplanung|kw|planung|lektion|unterricht/i.test(item.name)
      ) {
        await collectFeinplanungDocsFromFolder({
          folderId: item.id,
          folderName: `${folderName}/${item.name}`,
          subject,
          accessToken,
          target,
          seenIds,
          depth: depth + 1,
        });
      }
    }
  } catch {
    // Fehlertolerant: fehlende Rechte oder leere Fachordner blockieren das Discovery nicht
  }
}

/**
 * Durchsucht den konfigurierten Hauptordner anhand der Namenskonventionen und verknüpft
 * 00_Cockpit_State.json, Planungsstand, Grobplanung, Lernziele, Wochenblatt und Beurteilungs-Sheet.
 */
export async function discoverDriveWorkspace(
  rootFolderId: string,
  accessToken: string
): Promise<DiscoveryResult> {
  if (!rootFolderId.trim()) {
    throw new Error('Keine Google Drive Hauptordner-ID konfiguriert.');
  }

  const rootItems = await listFolderChildren(rootFolderId.trim(), accessToken);
  const folderLinks: Record<string, string> = {};
  for (const item of rootItems) {
    if (item.mimeType === 'application/vnd.google-apps.folder' && item.webViewLink) {
      folderLinks[item.name] = item.webViewLink;
    }
  }

  const registry: Partial<Record<DriveFileRecord['key'], DriveFileRecord>> = {};
  const feinplanungDocs: DiscoveredFeinplanungDoc[] = [];
  const seenFeinIds = new Set<string>();
  const planungFolder = findByHints(rootItems, DRIVE_NAMING_CONVENTIONS.planungFolderHints);
  let wochenblattFolderId: string | undefined;

  if (planungFolder) {
    const planungItems = await listFolderChildren(planungFolder.id, accessToken);

    const cockpitJson = planungItems.find(
      (i) => i.name === DRIVE_NAMING_CONVENTIONS.cockpitStateFile
    );
    if (cockpitJson) {
      registry.cockpit_state = {
        key: 'cockpit_state',
        name: cockpitJson.name,
        fileId: cockpitJson.id,
        webViewLink: cockpitJson.webViewLink,
        lastKnownModifiedTime: cockpitJson.modifiedTime,
      };
    }

    const planungsstand = planungItems.find((i) =>
      i.name.startsWith(DRIVE_NAMING_CONVENTIONS.planungsstandPrefix)
    );
    if (planungsstand) {
      registry.planungsstand = {
        key: 'planungsstand',
        name: planungsstand.name,
        fileId: planungsstand.id,
        webViewLink: planungsstand.webViewLink,
        lastKnownModifiedTime: planungsstand.modifiedTime,
      };
    }

    const lernziele = planungItems.find((i) =>
      i.name.startsWith(DRIVE_NAMING_CONVENTIONS.lernzielePrefix)
    );
    if (lernziele) {
      registry.lernziele = {
        key: 'lernziele',
        name: lernziele.name,
        fileId: lernziele.id,
        webViewLink: lernziele.webViewLink,
        lastKnownModifiedTime: lernziele.modifiedTime,
      };
    }

    // Grobplanung kann direkt in 01_PLANUNG oder im Unterordner 02_Quartals_und_Grobplanung liegen
    let grobplanung = planungItems.find((i) =>
      i.name.startsWith(DRIVE_NAMING_CONVENTIONS.grobplanungPrefix)
    );
    if (!grobplanung) {
      const quartalsFolder = findByHints(planungItems, [
        '02_Quartals_und_Grobplanung',
        'Quartal',
      ]);
      if (quartalsFolder) {
        const subItems = await listFolderChildren(quartalsFolder.id, accessToken);
        grobplanung = subItems.find((i) =>
          i.name.startsWith(DRIVE_NAMING_CONVENTIONS.grobplanungPrefix)
        );
      }
    }
    if (grobplanung) {
      registry.grobplanung = {
        key: 'grobplanung',
        name: grobplanung.name,
        fileId: grobplanung.id,
        webViewLink: grobplanung.webViewLink,
        lastKnownModifiedTime: grobplanung.modifiedTime,
      };
    }

    // Aktuelles Wochenblatt & Wochenplanung-Docs
    const wochenPlanungFolder = findByHints(planungItems, ['03_Wochenplanung']);
    if (wochenPlanungFolder) {
      await collectFeinplanungDocsFromFolder({
        folderId: wochenPlanungFolder.id,
        folderName: wochenPlanungFolder.name,
        accessToken,
        target: feinplanungDocs,
        seenIds: seenFeinIds,
      });
      const wpSub = await listFolderChildren(wochenPlanungFolder.id, accessToken);
      const aktWbFolder = findByHints(wpSub, ['01_Aktuelles_Wochenblatt']);
      if (aktWbFolder) {
        wochenblattFolderId = aktWbFolder.id;
        const wbItems = await listFolderChildren(aktWbFolder.id, accessToken);
        const wbGoogleDoc = wbItems.find(
          (i) => i.mimeType === 'application/vnd.google-apps.document'
        );
        if (wbGoogleDoc) {
          registry.wochenblatt = {
            key: 'wochenblatt',
            name: wbGoogleDoc.name,
            fileId: wbGoogleDoc.id,
            webViewLink: wbGoogleDoc.webViewLink,
            lastKnownModifiedTime: wbGoogleDoc.modifiedTime,
          };
        }
      }
    }
  }

  const beurteilungFolder = findByHints(
    rootItems,
    DRIVE_NAMING_CONVENTIONS.beurteilungFolderHints
  );
  if (beurteilungFolder) {
    const bItems = await listFolderChildren(beurteilungFolder.id, accessToken);
    const sheet = bItems.find((i) =>
      i.name.startsWith(DRIVE_NAMING_CONVENTIONS.beurteilungSheetPrefix)
    );
    if (sheet) {
      registry.beurteilung_sheet = {
        key: 'beurteilung_sheet',
        name: sheet.name,
        fileId: sheet.id,
        webViewLink: sheet.webViewLink,
        lastKnownModifiedTime: sheet.modifiedTime,
      };
    }
  }

  // Fachordner nach Feinplanungen / Wochenplanungs-Docs scannen
  const subjectFolderHints: Array<{ subject: SubjectId; hints: string[] }> = [
    { subject: 'deutsch', hints: ['10_DEUTSCH', 'Deutsch'] },
    { subject: 'franzoesisch', hints: ['20_FRANZOESISCH', 'Französisch', 'Franzoesisch'] },
    { subject: 'nmg', hints: ['30_NMG', 'NMG'] },
    { subject: 'mi', hints: ['40_MEDIEN', '40_MI', 'Medien'] },
  ];
  for (const sf of subjectFolderHints) {
    const folder = findByHints(rootItems, sf.hints);
    if (folder) {
      await collectFeinplanungDocsFromFolder({
        folderId: folder.id,
        folderName: folder.name,
        subject: sf.subject,
        accessToken,
        target: feinplanungDocs,
        seenIds: seenFeinIds,
      });
    }
  }

  return {
    fileRegistry: registry,
    folderLinks,
    feinplanungDocs,
    planungFolderId: planungFolder?.id,
    wochenblattFolderId,
  };
}
