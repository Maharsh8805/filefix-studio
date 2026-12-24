import type { ToolDefinition } from '../types';
import { PDF_TYPES } from './file-types';

export const pdfRotate: ToolDefinition = {
  id: 'pdf-rotate',
  name: 'PDF Rotator',
  mode: 'filefix',
  category: 'pdf',
  slug: 'rotate',
  engine: 'pdf',
  accepts: PDF_TYPES,
  multiple: false,
  seo: {
    title: 'Rotate PDF Pages and Save',
    h1: 'Rotate PDF pages',
    description:
      'Turn sideways or upside-down pages in a PDF, one at a time or all together, and save them that way for good.',
    keywords: ['rotate pdf', 'rotate pdf pages'],
  },
  related: ['pdf-organise', 'pdf-split', 'pdf-merge', 'formready-pdf-size'],
  status: 'live',
};
