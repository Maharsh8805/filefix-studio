import type { ToolDefinition } from '../types';
import { PDF_TYPES } from './file-types';

export const pdfLock: ToolDefinition = {
  id: 'pdf-lock',
  name: 'PDF Protector',
  mode: 'filefix',
  category: 'pdf',
  slug: 'protect',
  engine: 'pdf',
  accepts: PDF_TYPES,
  multiple: true,
  seo: {
    title: 'Password Protect a PDF',
    h1: 'Put a password on a PDF',
    description:
      'Lock a PDF with a password before you send it. The file is encrypted on your device and never uploaded.',
    keywords: ['password protect pdf', 'lock pdf', 'encrypt pdf', 'secure pdf'],
  },
  related: ['pdf-unlock', 'pdf-watermark', 'pdf-compress', 'formready-pdf-size'],
  status: 'live',
};
