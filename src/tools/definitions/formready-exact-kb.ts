import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const formreadyExactKb: ToolDefinition = {
  id: 'formready-exact-kb',
  name: 'Exact KB Compressor',
  mode: 'formready',
  category: 'formready',
  slug: 'exact-kb-compressor',
  engine: 'image',
  accepts: IMAGE_TYPES,
  multiple: true,
  seo: {
    title: 'Exact KB Compressor for Form Uploads',
    h1: 'Compress a photo into an exact KB range',
    description:
      'Set a minimum and maximum KB and get a photo that falls between them, ready for an application portal.',
    keywords: ['exact kb compressor', 'photo between 20kb and 50kb'],
  },
  related: ['formready-photo-size', 'formready-signature', 'formready-checker', 'image-compress'],
  status: 'hidden',
};
