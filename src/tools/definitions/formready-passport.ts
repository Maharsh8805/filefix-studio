import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const formreadyPassport: ToolDefinition = {
  id: 'formready-passport',
  name: 'Passport Photo Maker',
  mode: 'formready',
  category: 'formready',
  slug: 'passport-photo-maker',
  engine: 'vision',
  accepts: IMAGE_TYPES,
  multiple: false,
  seo: {
    title: 'Passport Photo Maker with Print Sheet',
    h1: 'Make a passport or ID photo',
    description:
      'Centre the face, whiten the background and set the exact size. Save one photo or a sheet of 4, 6 or 8 to print.',
    keywords: ['passport photo maker', 'id photo print sheet'],
  },
  related: ['formready-background', 'formready-photo-size', 'formready-checker', 'image-crop'],
  status: 'live',
};
