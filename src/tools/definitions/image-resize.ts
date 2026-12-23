import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const imageResize: ToolDefinition = {
  id: 'image-resize',
  name: 'Image Resizer',
  mode: 'filefix',
  category: 'image',
  slug: 'resize',
  engine: 'image',
  accepts: IMAGE_TYPES,
  multiple: true,
  seo: {
    title: 'Image Resizer: Pixels, CM or Percent',
    h1: 'Resize images by pixels, cm or percent',
    description:
      'Resize images to exact pixels, a percentage, or centimetres and inches at a chosen DPI. Free, with no upload.',
    keywords: ['image resizer', 'resize image in cm'],
  },
  related: ['image-compress', 'image-crop', 'image-convert', 'formready-photo-size'],
  status: 'hidden',
};
