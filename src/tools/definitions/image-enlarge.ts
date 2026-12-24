import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const imageEnlarge: ToolDefinition = {
  id: 'image-enlarge',
  name: 'Image Enhancer',
  mode: 'filefix',
  category: 'image',
  slug: 'enhance',
  engine: 'ai',
  accepts: IMAGE_TYPES,
  multiple: true,
  seo: {
    title: 'Image Enhancer: Enlarge 2x or 4x',
    h1: 'Enlarge and sharpen an image',
    description:
      'Make a small picture 2 or 4 times larger with clean edges. The AI model runs on your own device, so nothing is uploaded.',
    keywords: ['image enhancer', 'image upscaler'],
  },
  related: ['image-resize', 'image-background', 'image-compress', 'formready-photo-size'],
  status: 'live',
};
