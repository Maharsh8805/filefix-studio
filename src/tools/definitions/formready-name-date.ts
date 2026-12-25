import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const formreadyNameDate: ToolDefinition = {
  id: 'formready-name-date',
  name: 'Name and Date on Photo',
  mode: 'formready',
  category: 'formready',
  slug: 'photo-with-name-and-date',
  engine: 'image',
  accepts: IMAGE_TYPES,
  multiple: false,
  seo: {
    title: 'Add Name and Date to a Photo',
    h1: 'Add your name and date to a photo',
    description:
      'Print a name and date on a white strip below your photo, at the exact size and KB limit your form asks for.',
    keywords: ['photo with name and date', 'add name on photo', 'date of photo for form'],
  },
  related: ['formready-photo-size', 'formready-passport', 'formready-checker', 'image-crop'],
  status: 'live',
};
