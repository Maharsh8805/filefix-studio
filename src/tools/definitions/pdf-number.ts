import type { ToolDefinition } from '../types';
import { PDF_TYPES } from './file-types';

export const pdfNumber: ToolDefinition = {
  id: 'pdf-number',
  name: 'PDF Page Numbers',
  mode: 'filefix',
  category: 'pdf',
  slug: 'page-numbers',
  engine: 'pdf',
  accepts: PDF_TYPES,
  multiple: true,
  seo: {
    title: 'Add Page Numbers to a PDF',
    h1: 'Add page numbers to a PDF',
    description:
      'Print page numbers on every page of a PDF. Choose the style, the position and the first number, and skip the cover.',
    keywords: ['add page numbers to pdf', 'number pdf pages', 'pagination'],
  },
  related: ['pdf-organise', 'pdf-merge', 'pdf-watermark', 'formready-pdf-size'],
  status: 'live',
};
