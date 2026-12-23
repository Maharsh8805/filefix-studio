import type { ToolDefinition } from '../types';
import { IMAGE_TYPES } from './file-types';

export const jpgToPdf: ToolDefinition = {
  id: 'jpg-to-pdf',
  name: 'JPG to PDF',
  mode: 'filefix',
  category: 'pdf',
  slug: 'jpg-to-pdf',
  engine: 'pdf',
  accepts: IMAGE_TYPES,
  multiple: true,
  seo: {
    title: 'JPG to PDF: Combine Multiple Images',
    h1: 'Convert JPG to PDF',
    description:
      'Turn one or more images into a single PDF. Set the page size, margins, order and orientation in your browser.',
    keywords: ['jpg to pdf', 'multiple images to pdf'],
  },
  related: ['pdf-merge', 'pdf-compress', 'pdf-to-jpg', 'formready-images-to-pdf'],
  status: 'hidden',
};
