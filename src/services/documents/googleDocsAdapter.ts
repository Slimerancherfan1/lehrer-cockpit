import type { CockpitState, WochenblattDocument } from '../../types/cockpit';
import type { DocumentExportAdapter, ExportResult } from './types';

export interface GoogleDocsBatchRequest {
  [key: string]: unknown;
}

/**
 * Erzeugt echte Google Docs API v1 batchUpdate-Requests für das 2-seitige S/W-Wochenblatt
 * inkl. A4-Seitenmass (595.28pt × 841.89pt), kompakter Ränder und Tabellenstruktur.
 */
export function buildWochenblattGoogleDocsRequests(
  doc: WochenblattDocument,
  state: CockpitState
): GoogleDocsBatchRequest[] {
  const requests: GoogleDocsBatchRequest[] = [
    {
      updateDocumentStyle: {
        documentStyle: {
          pageSize: {
            width: { magnitude: 595.28, unit: 'PT' },
            height: { magnitude: 841.89, unit: 'PT' },
          },
          marginTop: { magnitude: 28, unit: 'PT' },
          marginBottom: { magnitude: 28, unit: 'PT' },
          marginLeft: { magnitude: 30, unit: 'PT' },
          marginRight: { magnitude: 30, unit: 'PT' },
        },
        fields: 'pageSize,marginTop,marginBottom,marginLeft,marginRight',
      },
    },
  ];

  const lines: string[] = [];
  lines.push(
    `WOCHENBLATT KW ${doc.weekNumber} · ${state.meta.schoolName} · ${state.meta.className}`
  );
  lines.push(
    `Name: _____________________   ${doc.dateRangeLabel}   |   Erst ● GA, dann ★ EA!`
  );
  lines.push(`Wochenziel: ${doc.weekGoal}`);
  lines.push('');
  lines.push('● GRUNDANSPRUCH (Pflicht für alle) & ○ Basis-Start:');
  for (const row of doc.gaRows) {
    lines.push(
      `[ ] ${row.subjectShort} (${row.timingLabel}): ${row.topicTitle}`
    );
    if (row.basisText) {
      lines.push(`    ○ Basis: ${row.basisText}`);
    }
    for (const task of row.tasks) {
      lines.push(`    ☐ ${task}`);
    }
  }
  lines.push('');
  lines.push('★ ERWEITERTER ANSPRUCH («Schon fertig?»-Zusatz, ca. 40 Min.):');
  for (const row of doc.eaRows) {
    lines.push(
      `[ ] ${row.subjectShort} (${row.timingLabel}): ${row.topicTitle}`
    );
    for (const task of row.tasks) {
      lines.push(`    ☐ ${task}`);
    }
  }
  lines.push('');
  lines.push(`HAUSAUFGABEN & NICHT VERGESSEN (4-Säulen-HA): ${doc.haBox}`);
  lines.push(
    `WICHTIGE INFOS: ${doc.importantInfos.join(' · ')}`
  );
  lines.push(
    `AUSBLICK NÄCHSTE WOCHE: ${doc.nextWeekPreview.exams} | ${doc.nextWeekPreview.topics} | ${doc.nextWeekPreview.specials}`
  );
  lines.push(`WOCHEN-RÄTSEL: ${doc.riddle}`);
  lines.push(`UNNÜTZES WISSEN: ${doc.funFact}`);
  lines.push('Unterschrift Lehrperson: ___________________   Eltern: ___________________');

  const fullText = lines.join('\n') + '\n';

  requests.push({
    insertText: {
      location: { index: 1 },
      text: fullText,
    },
  });

  // Titelzeile fett formatieren
  requests.push({
    updateTextStyle: {
      range: {
        startIndex: 1,
        endIndex: 1 + lines[0].length,
      },
      textStyle: {
        bold: true,
        fontSize: { magnitude: 12, unit: 'PT' },
      },
      fields: 'bold,fontSize',
    },
  });

  return requests;
}

/**
 * Erstellt die strukturierte Text-Aktualisierung für 00_Planungsstand_SJ2026-27
 */
export function buildPlanungsstandSummaryText(state: CockpitState): string {
  const openTasks = state.pendingTasks.filter((t) => t.status !== 'done');
  const currentLessons = state.lessons.filter(
    (l) => l.weekNumber === state.meta.currentWeekNumber
  );

  const lines: string[] = [
    `Planungsstand & Wochen-Cockpit (${state.meta.schoolYear}) · Stand KW ${state.meta.currentWeekNumber}`,
    `Klasse: ${state.meta.className}, ${state.meta.schoolName} | Lehrperson: ${state.meta.teacherPrimary}`,
    '',
    '1. Offene Pendenzen (mit strikter Nachfass-Regel):',
    ...openTasks.map(
      (t) => `- [${t.status === 'partial' ? '⏳' : '⭕'}] (${t.dueDate}) ${t.title}`
    ),
    '',
    `2. Unterrichtsstand KW ${state.meta.currentWeekNumber}:`,
    ...currentLessons.map((l) => {
      const icon = l.status === 'done' ? '✅' : l.status === 'partial' ? '⏳' : '⭕';
      return `- [${icon}] ${l.weekday} ${l.startTime} ${l.subject.toUpperCase()}: ${l.title}`;
    }),
  ];
  return lines.join('\n');
}

export const googleDocsAdapter: DocumentExportAdapter = {
  id: 'google_docs',
  label: 'Google Docs API (Standard)',
  description:
    'Erstellt und aktualisiert das 2-seitige S/W-Wochenblatt direkt als natives Google Doc inkl. 1-Klick-PDF-Export.',
  getPdfExportUrl(googleDocId?: string) {
    if (!googleDocId) return null;
    return `https://docs.google.com/document/d/${googleDocId}/export?format=pdf`;
  },
  exportWochenblatt(doc, state, existingDocId): ExportResult {
    const requests = buildWochenblattGoogleDocsRequests(doc, state);
    return {
      adapterId: 'google_docs',
      fileName: `Wochenblatt_KW${doc.weekNumber}_5Kl_Plaenke`,
      mimeType: 'application/vnd.google-apps.document',
      payloadPreview: JSON.stringify(requests, null, 2),
      googleDocsRequestsCount: requests.length,
      pdfExportUrl: this.getPdfExportUrl(existingDocId) || undefined,
    };
  },
};
