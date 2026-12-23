import type { ToolDefinition } from '../types';
import { PDF_TYPES } from './file-types';

export const pdfCompress: ToolDefinition = {
  id: 'pdf-compress',
  name: 'PDF Compressor',
  mode: 'filefix',
  category: 'pdf',
  slug: 'compress',
  engine: 'pdf',
  accepts: PDF_TYPES,
  multiple: true,
  seo: {
    title: 'PDF Compressor: Exact KB Size',
    h1: 'Compress a PDF to an exact size',
    description:
      'Compress a PDF to a target size or quality level and compare the result with your limit. Free and private.',
    keywords: ['pdf compressor', 'reduce pdf size'],
  },
  variants: [
    {
      slug: 'compress-to-100kb',
      presetSettings: {
        targetKB: 100,
      },
      seo: {
        title: 'Compress PDF to 100KB',
        h1: 'Compress a PDF to 100KB',
        description:
          'Reduce a PDF to under 100KB in your browser and check the result before you download. Your document is never uploaded.',
        keywords: ['compress pdf to 100kb', 'pdf under 100kb'],
      },
    },
    {
      slug: 'compress-to-200kb',
      presetSettings: {
        targetKB: 200,
      },
      seo: {
        title: 'Compress PDF to 200KB',
        h1: 'Compress a PDF to 200KB',
        description:
          'Reduce a PDF to under 200KB in your browser and check the result before you download. Your document is never uploaded.',
        keywords: ['compress pdf to 200kb', 'pdf under 200kb'],
      },
    },
    {
      slug: 'compress-to-500kb',
      presetSettings: {
        targetKB: 500,
      },
      seo: {
        title: 'Compress PDF to 500KB',
        h1: 'Compress a PDF to 500KB',
        description:
          'Reduce a PDF to under 500KB in your browser and check the result before you download. Your document is never uploaded.',
        keywords: ['compress pdf to 500kb', 'pdf under 500kb'],
      },
    },
    {
      slug: 'compress-to-1mb',
      presetSettings: {
        targetKB: 1024,
      },
      seo: {
        title: 'Compress PDF to 1MB',
        h1: 'Compress a PDF to 1MB',
        description:
          'Reduce a PDF to under 1MB in your browser and check the result before you download. Your document is never uploaded.',
        keywords: ['compress pdf to 1mb', 'pdf under 1mb'],
      },
    },
  ],
  related: ['pdf-merge', 'pdf-to-jpg', 'jpg-to-pdf', 'formready-pdf-size'],
  status: 'hidden',
};
