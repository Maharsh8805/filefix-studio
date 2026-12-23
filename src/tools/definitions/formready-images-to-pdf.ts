import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const formreadyImagesToPdf: ToolDefinition = {
  id: 'formready-images-to-pdf',
  name: 'Images to PDF',
  mode: 'formready',
  category: 'formready',
  slug: 'images-to-pdf',
  engine: 'pdf',
  accepts: IMAGE_TYPES,
  multiple: true,
  seo: {
    title: 'Certificate Images to PDF',
    h1: 'Turn certificate images into one PDF',
    description:
      'Combine photos of certificates and mark sheets into a single, neatly ordered A4 PDF for your application.',
    keywords: ['certificate images to pdf', 'marksheet photo to pdf'],
  },
  related: ['formready-pdf-size', 'formready-checker', 'formready-photo-size', 'jpg-to-pdf'],
  status: 'hidden',
};
