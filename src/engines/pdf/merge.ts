import { PDFDocument } from '@cantoo/pdf-lib';
import { ToolError } from '../shared/errors';
import type { ReportStage } from '../shared/worker-client';
import { letPageRespond } from '../shared/yield';
import { openPdf, readPdfBytes, savePdf, tidy } from './document';
import type { PdfFile } from './types';

/** Runs a step for one file, and names that file if the step fails. */
export async function forFile<T>(file: File, step: () => Promise<T>): Promise<T> {
  try {
    return await step();
  } catch (error) {
    throw new ToolError(error instanceof ToolError ? error.code : 'corrupt-file', file.name);
  }
}

export async function mergePdfs(files: File[], report: ReportStage): Promise<PdfFile> {
  const output = await PDFDocument.create();
  for (const [index, file] of files.entries()) {
    report((0.9 * index) / files.length, `Adding file ${index + 1} of ${files.length}`);
    await letPageRespond();
    await forFile(file, async () => {
      const source = await openPdf(await readPdfBytes(file));
      const pages = await output.copyPages(source, source.getPageIndices());
      pages.forEach((page) => output.addPage(page));
    });
  }
  report(0.95, 'Saving PDF');
  await output.flush();
  tidy(output);
  return { bytes: await savePdf(output), pages: output.getPageCount() };
}
