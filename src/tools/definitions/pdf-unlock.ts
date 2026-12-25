import type { ToolDefinition } from '../types';
import { PDF_TYPES } from './file-types';

export const pdfUnlock: ToolDefinition = {
  id: 'pdf-unlock',
  name: 'PDF Unlocker',
  mode: 'filefix',
  category: 'pdf',
  slug: 'unlock',
  engine: 'pdf',
  accepts: PDF_TYPES,
  multiple: true,
  seo: {
    title: 'Remove a Password from a PDF',
    h1: 'Remove the password from a PDF',
    description:
      'Know the password but tired of typing it? Save a copy of your bank statement or e-Aadhaar that opens without one.',
    keywords: ['unlock pdf', 'remove pdf password', 'pdf password remover', 'decrypt pdf'],
  },
  related: ['pdf-lock', 'pdf-compress', 'pdf-merge', 'formready-pdf-size'],
  status: 'live',
};
