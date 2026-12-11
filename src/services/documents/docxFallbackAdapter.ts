import type { CockpitState, WochenblattDocument } from '../../types/cockpit';
import type { DocumentExportAdapter, ExportResult } from './types';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Erzeugt ein sauberes WordprocessingML-XML (.doc/.docx-kompatibler Fallback-Export),
 * der ohne Umbau der App-Logik zugeschaltet werden kann.
 */
function buildWordXml(doc: WochenblattDocument, state: CockpitState): string {
  const gaSection = doc.gaRows
    .map(
      (r) =>
        `<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>${escapeXml(r.subjectShort)} (${escapeXml(r.timingLabel)}): ${escapeXml(r.topicTitle)}</w:t></w:r></w:p>` +
        `<w:p><w:r><w:t>○ Basis: ${escapeXml(r.basisText)}</w:t></w:r></w:p>` +
        r.tasks
          .map((t) => `<w:p><w:r><w:t>☐ ${escapeXml(t)}</w:t></w:r></w:p>`)
          .join('')
    )
    .join('');

  const eaSection = doc.eaRows
    .map(
      (r) =>
        `<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>${escapeXml(r.subjectShort)} (${escapeXml(r.timingLabel)}): ${escapeXml(r.topicTitle)}</w:t></w:r></w:p>` +
        r.tasks
          .map((t) => `<w:p><w:r><w:t>☐ ${escapeXml(t)}</w:t></w:r></w:p>`)
          .join('')
    )
    .join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<?mso-application progid="Word.Document"?>
<w:wordDocument xmlns:w="http://schemas.microsoft.com/office/word/2003/wordml">
  <w:body>
    <w:p><w:r><w:rPr><w:b/><w:sz w:val="28"/></w:rPr><w:t>Wochenblatt KW ${doc.weekNumber} · ${escapeXml(state.meta.schoolName)} · ${escapeXml(state.meta.className)}</w:t></w:r></w:p>
    <w:p><w:r><w:t>${escapeXml(doc.dateRangeLabel)} · Wochenziel: ${escapeXml(doc.weekGoal)}</w:t></w:r></w:p>
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t>● Grundanspruch (Pflicht für alle)</w:t></w:r></w:p>
    ${gaSection}
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t>★ Erweiterter Anspruch (Zusatz für Schnelle, ca. 40 Min.)</w:t></w:r></w:p>
    ${eaSection}
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Hausaufgaben (4-Säulen): ${escapeXml(doc.haBox)}</w:t></w:r></w:p>
  </w:body>
</w:wordDocument>`;
}

export const docxFallbackAdapter: DocumentExportAdapter = {
  id: 'docx_fallback',
  label: 'Word / .docx Fallback-Adapter',
  description:
    'Modularer Fallback-Export als lokal herunterladbares Wordprocessing-Dokument (.doc/.docx-kompatibel), ohne Umbau der App-Logik.',
  getPdfExportUrl() {
    return null;
  },
  exportWochenblatt(doc: WochenblattDocument, state: CockpitState): ExportResult {
    const xml = buildWordXml(doc, state);
    const blob =
      typeof Blob !== 'undefined'
        ? new Blob([xml], {
            type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          })
        : undefined;

    return {
      adapterId: 'docx_fallback',
      fileName: `Wochenblatt_KW${doc.weekNumber}_5Kl_Plaenke_Fallback.doc`,
      mimeType: 'application/msword',
      payloadPreview: xml,
      downloadBlob: blob,
    };
  },
};
