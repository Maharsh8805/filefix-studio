import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const imageCrop: ToolDefinition = {
  id: 'image-crop',
  name: 'Image Cropper',
  mode: 'filefix',
  category: 'image',
  slug: 'crop',
  engine: 'image',
  accepts: IMAGE_TYPES,
  multiple: false,
  seo: {
    title: 'Image Cropper: Free or Fixed Ratio',
    h1: 'Crop, rotate and flip images',
    description:
      'Crop images freely or to 1:1, 4:5, 16:9 and passport ratios. Rotate and flip in your browser with no upload.',
    keywords: ['image cropper', 'crop image online'],
  },
  related: ['image-resize', 'image-compress', 'image-convert', 'formready-signature'],
  status: 'hidden',
};
