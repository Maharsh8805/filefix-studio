import { EncryptedPDFError, PDFDocument } from '@cantoo/pdf-lib';
import { ToolError } from '../shared/errors';
import type { ReportStage } from '../shared/worker-client';
import { openPdf, readPdfBytes, savePdf, tidy } from './document';
import type { PdfFile } from './types';

/** Encrypts with AES-256, the strongest kind in the PDF standard. */
export async function lockPdf(file: Blob, password: string, report: ReportStage): Promise<PdfFile> {
  report(0.1, 'Opening PDF');
  const document = await openPdf(await readPdfBytes(file));
  report(0.5, 'Locking PDF');
  document.encrypt({ userPassword: password, ownerPassword: password, algorithm: 'AES-256' });
  return { bytes: await savePdf(document), pages: document.getPageCount() };
}

/** Needs the right password. It never works around one. */
export async function unlockPdf(
  file: Blob,
  password: string,
  report: ReportStage,
): Promise<PdfFile> {
  report(0.1, 'Opening PDF');
  const bytes = await readPdfBytes(file);
  const locked = await PDFDocument.load(bytes, { updateMetadata: false }).then(
    () => false,
    (error: unknown) => error instanceof EncryptedPDFError,
  );
  if (!locked) {
    await openPdf(bytes);
    throw new ToolError('not-locked');
  }
  let document: PDFDocument;
  try {
    document = await PDFDocument.load(bytes, { updateMetadata: false, password });
  } catch {
    throw new ToolError('wrong-password');
  }
  report(0.6, 'Saving PDF');
  // The old encrypted index stays in the file otherwise, and readers would still ask for a password.
  tidy(document);
  return { bytes: await savePdf(document), pages: document.getPageCount() };
}
