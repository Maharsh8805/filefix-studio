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
    keywords: ['image converter', 'jpg to png', 'webp to jpg'],
  },
  variants: [
    {
      slug: 'heic-to-jpg',
      presetSettings: { format: 'jpg' },
      seo: {
        title: 'HEIC to JPG: Open iPhone Photos Anywhere',
        h1: 'Convert HEIC to JPG',
        description:
          'Turn iPhone HEIC photos into JPG files that open on any phone, computer or website. Convert one or a whole album.',
        keywords: ['heic to jpg', 'heic converter', 'iphone photo to jpg', 'heif'],
      },
    },
  ],
  related: ['image-bulk-convert', 'image-compress', 'image-resize', 'formready-images-to-pdf'],
  status: 'live',
};
