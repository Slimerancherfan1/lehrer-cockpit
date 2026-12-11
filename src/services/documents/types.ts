import type { CockpitState, WochenblattDocument } from '../../types/cockpit';

export interface ExportResult {
  adapterId: 'google_docs' | 'docx_fallback';
  fileName: string;
  mimeType: string;
  payloadPreview: string;
  googleDocsRequestsCount?: number;
  pdfExportUrl?: string;
  downloadBlob?: Blob;
}

export interface DocumentExportAdapter {
  id: 'google_docs' | 'docx_fallback';
  label: string;
  description: string;
  exportWochenblatt: (
    doc: WochenblattDocument,
    state: CockpitState,
    existingDocId?: string
  ) => ExportResult;
  getPdfExportUrl: (googleDocId?: string) => string | null;
}
