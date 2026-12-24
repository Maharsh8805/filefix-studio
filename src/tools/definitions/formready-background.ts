import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const formreadyBackground: ToolDefinition = {
  id: 'formready-background',
  name: 'Background Whitener',
  mode: 'formready',
  category: 'formready',
  slug: 'background-changer',
  engine: 'ai',
  accepts: IMAGE_TYPES,
  multiple: false,
  seo: {
    title: 'White Background for ID Photos',
    h1: 'Make a photo background white',
    description:
      'Replace the background of a portrait with white or any plain colour for an application form. Your photo stays on your device.',
    keywords: ['white background photo', 'photo background changer'],
  },
  related: ['formready-passport', 'formready-photo-size', 'formready-checker', 'image-background'],
  status: 'live',
};
