import type { ToolDefinition } from '../types';
import { IMAGE_TYPES, PDF_TYPES } from './file-types';

export const formreadyChecker: ToolDefinition = {
  id: 'formready-checker',
  name: 'Document Checker',
  mode: 'formready',
  category: 'formready',
  slug: 'checker',
  engine: 'image',
  accepts: [...IMAGE_TYPES, ...PDF_TYPES],
  multiple: false,
  seo: {
    title: 'Application Document Checker',
    h1: 'Check a file against application rules',
    description:
      'Check a photo, signature or PDF against size, dimension, format and DPI limits before you submit your form.',
    keywords: ['application document checker', 'check photo size for form'],
  },
  related: ['formready-photo-size', 'formready-signature', 'formready-pdf-size', 'image-compress'],
  status: 'hidden',
};
