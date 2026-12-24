import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const formreadyScan: ToolDefinition = {
  id: 'formready-scan',
  name: 'Document Scanner',
  mode: 'formready',
  category: 'formready',
  slug: 'document-scanner',
  engine: 'vision',
  accepts: IMAGE_TYPES,
  multiple: false,
  seo: {
    title: 'Document Scanner: Photo to Clean PDF',
    h1: 'Scan a document from a photo',
    description:
      'Turn a photo of a page into a straight, clean scan. Finds the edges, whitens the paper and saves a PDF or JPG on your device.',
    keywords: ['document scanner', 'photo to scan'],
  },
  related: ['formready-images-to-pdf', 'formready-pdf-size', 'formready-checker', 'pdf-merge'],
  status: 'live',
};
