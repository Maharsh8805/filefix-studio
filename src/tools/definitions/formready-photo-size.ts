import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const formreadyPhotoSize: ToolDefinition = {
  id: 'formready-photo-size',
  name: 'Photo Size Adjuster',
  mode: 'formready',
  category: 'formready',
  slug: 'photo-size-adjuster',
  engine: 'image',
  accepts: IMAGE_TYPES,
  multiple: false,
  seo: {
    title: 'Photo Size Adjuster for Forms',
    h1: 'Adjust a photo for an application form',
    description:
      'Set the exact pixels or centimetres, DPI and KB range that a form asks for, with guides to keep the face in frame.',
    keywords: ['photo resizer for forms', 'photo size in kb and cm'],
  },
  related: ['formready-signature', 'formready-exact-kb', 'formready-checker', 'image-resize'],
  status: 'hidden',
};
