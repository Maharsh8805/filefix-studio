import type { ToolDefinition } from '../types';
import { PDF_TYPES } from './file-types';

export const pdfOrganise: ToolDefinition = {
  id: 'pdf-organise',
  name: 'PDF Page Organiser',
  mode: 'filefix',
  category: 'pdf',
  slug: 'organize',
  engine: 'pdf',
  accepts: PDF_TYPES,
  multiple: false,
  seo: {
    title: 'Reorder and Delete PDF Pages',
    h1: 'Reorder or delete PDF pages',
    description:
      'See every page of a PDF, drag pages into a new order, turn them, and remove the ones you don’t need.',
    keywords: ['reorder pdf pages', 'delete pdf pages'],
  },
  related: ['pdf-split', 'pdf-merge', 'pdf-rotate', 'formready-images-to-pdf'],
  status: 'live',
};
