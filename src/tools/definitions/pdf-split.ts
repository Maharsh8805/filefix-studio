import type { ToolDefinition } from '../types';
import { PDF_TYPES } from './file-types';

export const pdfSplit: ToolDefinition = {
  id: 'pdf-split',
  name: 'PDF Splitter',
  mode: 'filefix',
  category: 'pdf',
  slug: 'split',
  engine: 'pdf',
  accepts: PDF_TYPES,
  multiple: false,
  seo: {
    title: 'Split a PDF or Extract Pages',
    h1: 'Split a PDF or extract pages',
    description:
      'Take pages out of a PDF, or split it by page ranges or into equal parts. It runs in your browser with no upload.',
    keywords: ['split pdf', 'extract pages from pdf'],
  },
  related: ['pdf-organise', 'pdf-merge', 'pdf-compress', 'formready-pdf-size'],
  status: 'live',
};
