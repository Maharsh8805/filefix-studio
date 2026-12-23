import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const formreadySignature: ToolDefinition = {
  id: 'formready-signature',
  name: 'Signature Resizer',
  mode: 'formready',
  category: 'formready',
  slug: 'signature-resizer',
  engine: 'image',
  accepts: IMAGE_TYPES,
  multiple: false,
  seo: {
    title: 'Signature Resizer for Online Forms',
    h1: 'Resize and crop a signature for online forms',
    description:
      'Trim, clean and resize a scanned signature to the exact pixels and KB a form needs, on a plain white background.',
    keywords: ['signature resizer', 'resize signature for online form'],
  },
  related: ['formready-photo-size', 'formready-exact-kb', 'formready-checker', 'image-crop'],
  status: 'hidden',
};
