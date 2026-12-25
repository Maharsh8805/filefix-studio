import type { ToolDefinition } from '../types';
import { PDF_TYPES } from './file-types';

export const pdfToText: ToolDefinition = {
  id: 'pdf-to-text',
  name: 'PDF to Text',
  mode: 'filefix',
  category: 'pdf',
  slug: 'to-text',
  engine: 'pdf',
  accepts: PDF_TYPES,
  multiple: true,
  seo: {
    title: 'PDF to Text: Copy Words from a PDF',
    h1: 'Get the text out of a PDF',
    description:
      'Take all the words out of a PDF, then copy them or save a TXT file. Handy when a PDF won’t let you select text neatly.',
    keywords: ['pdf to text', 'extract text from pdf', 'copy text from pdf', 'pdf to txt'],
  },
  related: ['pdf-to-jpg', 'pdf-split', 'pdf-unlock', 'formready-scan'],
  status: 'live',
};
