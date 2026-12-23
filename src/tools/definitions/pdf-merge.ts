import type { ToolDefinition } from '../types';
import { PDF_TYPES } from './file-types';

export const pdfMerge: ToolDefinition = {
  id: 'pdf-merge',
  name: 'PDF Merger',
  mode: 'filefix',
  category: 'pdf',
  slug: 'merge',
  engine: 'pdf',
  accepts: PDF_TYPES,
  multiple: true,
  seo: {
    title: 'Merge PDF Files Free',
    h1: 'Merge PDF files',
    description:
      'Combine several PDFs into one file and drag them into the right order. Your documents stay on your device.',
    keywords: ['merge pdf', 'combine pdf files'],
  },
  related: ['pdf-compress', 'jpg-to-pdf', 'pdf-to-jpg', 'formready-images-to-pdf'],
  status: 'hidden',
};
