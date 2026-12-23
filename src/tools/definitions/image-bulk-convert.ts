import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const imageBulkConvert: ToolDefinition = {
  id: 'image-bulk-convert',
  name: 'Bulk Image Converter',
  mode: 'filefix',
  category: 'image',
  slug: 'bulk-convert',
  engine: 'image',
  accepts: IMAGE_TYPES,
  multiple: true,
  seo: {
    title: 'Bulk Image Converter with ZIP',
    h1: 'Bulk image converter',
    description:
      'Convert a whole folder of images to one format in a single batch, then download them together as a ZIP file.',
    keywords: ['bulk image converter', 'batch convert images'],
  },
  related: ['image-convert', 'image-compress', 'image-resize', 'formready-exact-kb'],
  status: 'hidden',
};
