import type { ToolDefinition } from '../types';
import { PDF_TYPES } from './file-types';

export const pdfToJpg: ToolDefinition = {
  id: 'pdf-to-jpg',
  name: 'PDF to JPG',
  mode: 'filefix',
  category: 'pdf',
  slug: 'to-jpg',
  engine: 'pdf',
  accepts: PDF_TYPES,
  multiple: false,
  seo: {
    title: 'PDF to JPG Converter',
    h1: 'Convert PDF to JPG',
    description:
      'Save each page of a PDF as a JPG image at the DPI you choose, then download every page together as a ZIP.',
    keywords: ['pdf to jpg', 'pdf to image'],
  },
  related: ['jpg-to-pdf', 'pdf-compress', 'pdf-merge', 'formready-photo-size'],
  status: 'hidden',
};
