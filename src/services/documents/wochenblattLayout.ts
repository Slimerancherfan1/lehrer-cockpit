import type { WochenblattDocument, WochenblattTaskRow } from '../../types/cockpit';

export interface WochenblattLayoutMetrics {
  page1UsedUnits: number;
  page1MaxUnits: number;
  page2UsedUnits: number;
  page2MaxUnits: number;
  estimatedPages: number;
  isOverTwoPages: boolean;
  carryOverCount: number;
  hasCarryOverOverflow: boolean;
  carryOverWarningText: string | null;
  pageOverflowWarningText: string | null;
  suggestions: string[];
}

function estimateRowUnits(row: WochenblattTaskRow): number {
  const titleLines = Math.ceil((row.topicTitle.length + 12) / 55);
  const basisLines = row.basisText ? Math.ceil((row.basisText.length + 10) / 58) : 0;
  const taskLines = row.tasks.reduce(
    (sum, t) => sum + Math.max(1, Math.ceil(t.length / 54)),
    0
  );
  return 1.2 + titleLines * 0.7 + basisLines * 0.7 + taskLines * 0.85;
}

/**
 * Berechnet das Zeilen- und Platzbudget für ein strikt 2-seitiges A4-Wochenblatt.
 */
export function analyzeWochenblattLayout(
  doc: WochenblattDocument,
  carryOverThreshold = 2
): WochenblattLayoutMetrics {
  // Seite 1: Kopfzeile + Mini-Stundenplan + Korrekturzeile + ● GA (inkl. ○ Basis)
  const PAGE1_BASE_HEADER = 10;
  const PAGE1_MAX = 42;

  const gaUnits = doc.gaRows.reduce((acc, row) => acc + estimateRowUnits(row), 0);
  const page1UsedUnits = Number((PAGE1_BASE_HEADER + gaUnits).toFixed(1));

  // Seite 2: ★ EA + Notizen + Überfachliche Kompetenzen + HA-Box + Infos + Ausblick + Rätsel
  const PAGE2_BASE_BLOCKS = 12;
  const PAGE2_MAX = 42;

  const eaUnits = doc.eaRows.reduce((acc, row) => acc + estimateRowUnits(row), 0);
  const haUnits = Math.ceil(doc.haBox.length / 90) * 1.1;
  const infoUnits = doc.importantInfos.reduce(
    (sum, info) => sum + Math.max(1, Math.ceil(info.length / 80)),
    0
  );
  const previewUnits =
    Math.ceil(
      (doc.nextWeekPreview.exams.length +
        doc.nextWeekPreview.topics.length +
        doc.nextWeekPreview.specials.length) /
        110
    ) * 0.9;
  const bottomUnits = doc.includeNathin ? 3.5 : 2.5;

  const page2UsedUnits = Number(
    (PAGE2_BASE_BLOCKS + eaUnits + haUnits + infoUnits + previewUnits + bottomUnits).toFixed(1)
  );

  const page1Ratio = page1UsedUnits / PAGE1_MAX;
  const page2Ratio = page2UsedUnits / PAGE2_MAX;
  const isOverTwoPages = page1Ratio > 1 || page2Ratio > 1;

  const estimatedPages = isOverTwoPages
    ? Number((1 + Math.max(page1Ratio, page2Ratio)).toFixed(1))
    : page2UsedUnits > 4
      ? 2
      : 1;

  const taggedCarryOverRows =
    doc.gaRows.filter((r) => r.isCarryOver).length +
    doc.eaRows.filter((r) => r.isCarryOver).length;

  const carryOverCount = Math.max(doc.carryOverSourceCount, taggedCarryOverRows);
  const threshold = Math.max(1, carryOverThreshold);
  const hasCarryOverOverflow =
    carryOverCount >= threshold || (carryOverCount >= 1 && isOverTwoPages);

  const suggestions: string[] = [];
  if (page1Ratio > 1) {
    suggestions.push('Seite 1 (● GA) kürzen oder einen Übertrag in die Folgewoche verschieben.');
  }
  if (page2Ratio > 1) {
    suggestions.push('Seite 2 (★ EA / Infos / HA-Box) kompakter formulieren oder Rätsel kürzen.');
  }
  if (hasCarryOverOverflow) {
    suggestions.push('Offene Überträge gezielt priorisieren, damit genügend Übungszeit bleibt.');
  }

  return {
    page1UsedUnits,
    page1MaxUnits: PAGE1_MAX,
    page2UsedUnits,
    page2MaxUnits: PAGE2_MAX,
    estimatedPages,
    isOverTwoPages,
    carryOverCount,
    hasCarryOverOverflow,
    carryOverWarningText: hasCarryOverOverflow
      ? `Achtung: ${carryOverCount} Überträge aus Vorwoche – Wochenblatt droht zu voll zu werden.`
      : null,
    pageOverflowWarningText: isOverTwoPages
      ? `Achtung: Das Wochenblatt überschreitet 2 A4-Seiten (geschätzt ${estimatedPages} Seiten). Bitte Aufgaben kürzen.`
      : null,
    suggestions,
  };
}
