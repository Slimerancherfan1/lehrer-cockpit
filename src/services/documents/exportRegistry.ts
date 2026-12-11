import type { DocumentExportAdapter } from './types';
import { googleDocsAdapter } from './googleDocsAdapter';
import { docxFallbackAdapter } from './docxFallbackAdapter';

export function getDocumentExportAdapter(
  adapterId: 'google_docs' | 'docx_fallback'
): DocumentExportAdapter {
  if (adapterId === 'docx_fallback') {
    return docxFallbackAdapter;
  }
  return googleDocsAdapter;
}
