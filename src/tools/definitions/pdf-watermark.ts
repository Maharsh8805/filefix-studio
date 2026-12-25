import type { ToolDefinition } from '../types';
import { PDF_TYPES } from './file-types';

export const pdfWatermark: ToolDefinition = {
  id: 'pdf-watermark',
  name: 'PDF Watermark',
  mode: 'filefix',
  category: 'pdf',
  slug: 'watermark',
  engine: 'pdf',
  accepts: PDF_TYPES,
  multiple: true,
  seo: {
    title: 'Add a Watermark to a PDF',
    h1: 'Add a watermark to a PDF',
    description:
      'Print words such as COPY, DRAFT or the reason you shared it across every page of a PDF. Works in Hindi too.',
    keywords: ['add watermark to pdf', 'stamp pdf', 'pdf watermark', 'write on pdf'],
  },
  related: ['pdf-lock', 'pdf-number', 'pdf-merge', 'formready-scan'],
  status: 'live',
};
