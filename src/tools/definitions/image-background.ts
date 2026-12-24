import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const imageBackground: ToolDefinition = {
  id: 'image-background',
  name: 'Background Remover',
  mode: 'filefix',
  category: 'image',
  slug: 'remove-background',
  engine: 'ai',
  accepts: IMAGE_TYPES,
  multiple: true,
  seo: {
    title: 'Background Remover: Free, No Upload',
    h1: 'Remove the background from an image',
    description:
      'Cut out people, products and pets in your browser. Save a transparent PNG or a plain colour, free and at full size.',
    keywords: ['background remover', 'transparent png maker'],
  },
  related: ['image-crop', 'image-enlarge', 'image-convert', 'formready-background'],
  status: 'live',
};
