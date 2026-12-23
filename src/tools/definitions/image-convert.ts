import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const imageConvert: ToolDefinition = {
  id: 'image-convert',
  name: 'Image Converter',
  mode: 'filefix',
  category: 'image',
  slug: 'convert',
  engine: 'image',
  accepts: IMAGE_TYPES,
  multiple: true,
  seo: {
    title: 'Image Converter: JPG, PNG, WEBP, HEIC',
    h1: 'Convert images to JPG, PNG, WEBP or AVIF',
    description:
      'Convert images between JPG, PNG, WEBP and AVIF, and turn iPhone HEIC photos into JPG or PNG. No upload needed.',
    keywords: ['image converter', 'heic to jpg'],
  },
  related: ['image-bulk-convert', 'image-compress', 'image-resize', 'formready-images-to-pdf'],
  status: 'hidden',
};
