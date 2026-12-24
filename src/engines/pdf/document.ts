import {
  EncryptedPDFError,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  PDFStream,
  type PDFObject,
} from '@cantoo/pdf-lib';
import { zlibSync } from 'fflate';
import { ToolError } from '../shared/errors';

/** Some programs write other data before the PDF starts, and readers allow for it. */
export function looksLikePdf(bytes: Uint8Array): boolean {
  return new TextDecoder('latin1').decode(bytes.subarray(0, 1024)).includes('%PDF-');
}

export async function readPdfBytes(file: Blob): Promise<Uint8Array<ArrayBuffer>> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length === 0) throw new ToolError('empty-file');
  if (!looksLikePdf(bytes)) throw new ToolError('wrong-type');
  return bytes;
}

export async function openPdf(bytes: Uint8Array): Promise<PDFDocument> {
  let document: PDFDocument;
  try {
    document = await PDFDocument.load(bytes, { updateMetadata: false });
    if (document.getPageCount() > 0) return document;
  } catch (error) {
    if (error instanceof EncryptedPDFError) throw new ToolError('password-protected');
  }
  throw new ToolError('corrupt-file');
}

function isSigned(document: PDFDocument): boolean {
  const form = document.catalog.lookup(PDFName.of('AcroForm'));
  const flags = form instanceof PDFDict ? form.lookup(PDFName.of('SigFlags')) : undefined;
  return flags instanceof PDFNumber && (flags.asNumber() & 1) === 1;
}
export { isSigned };

/** Deletes objects nothing refers to. Editing programs often leave old versions of pages behind. */
function removeUnused(document: PDFDocument) {
  const { context } = document;
  const { Root, Info } = context.trailerInfo;
  const reached = new Set<PDFRef>();
  const queue: (PDFObject | undefined)[] = [Root, Info];
  while (queue.length > 0) {
    const item = queue.pop();
    if (item instanceof PDFRef) {
      if (reached.has(item)) continue;
      reached.add(item);
      queue.push(context.lookup(item));
    } else if (item instanceof PDFDict) {
      queue.push(...item.values());
    } else if (item instanceof PDFArray) {
      queue.push(...item.asArray());
    } else if (item instanceof PDFStream) {
      queue.push(item.dict);
    }
  }
  for (const [ref] of context.enumerateIndirectObjects()) {
    if (!reached.has(ref)) context.delete(ref);
  }
}

function compressPlainStreams(document: PDFDocument) {
  for (const [ref, object] of document.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream) || object.dict.has(PDFName.of('Filter'))) continue;
    const contents = object.getContents();
    if (contents.length < 128) continue;
    const smaller = zlibSync(contents, { level: 9 });
    if (smaller.length >= contents.length) continue;
    const dict = object.dict.clone(document.context);
    dict.set(PDFName.of('Filter'), PDFName.of('FlateDecode'));
    dict.delete(PDFName.of('DecodeParms'));
    document.context.assign(ref, PDFRawStream.of(dict, smaller));
  }
}

/** Everything that shrinks a file without changing how it looks. */
export function tidy(document: PDFDocument) {
  removeUnused(document);
  compressPlainStreams(document);
}

export async function savePdf(document: PDFDocument): Promise<ArrayBuffer> {
  const bytes = await document.save({ useObjectStreams: true });
  return bytes.slice().buffer as ArrayBuffer;
}
