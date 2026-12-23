import type { ToolDefinition } from '../types';
import { PDF_TYPES } from './file-types';

export const formreadyPdfSize: ToolDefinition = {
  id: 'formready-pdf-size',
  name: 'PDF Size Reducer',
  mode: 'formready',
  category: 'formready',
  slug: 'pdf-size-reducer',
  engine: 'pdf',
  accepts: PDF_TYPES,
  multiple: true,
  seo: {
    title: 'PDF Size Reducer for Applications',
    h1: 'Reduce PDF size for an application',
    description:
      'Bring certificates and mark sheets under 100 KB, 200 KB, 500 KB or 1 MB before you upload them to a portal.',
    keywords: ['pdf size reducer', 'reduce pdf size for online application'],
  },
  related: ['formready-images-to-pdf', 'formready-checker', 'formready-exact-kb', 'pdf-compress'],
  status: 'hidden',
};
