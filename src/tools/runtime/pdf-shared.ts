import { PDF_LIMITS, deviceClass } from '@/config/limits';

export const maxPdfMB = () => PDF_LIMITS[deviceClass()].maxFileMB;
export const stem = (file: File | undefined) => file?.name.replace(/\.[^.]+$/, '') || 'document';
export const pageCount = (pages: number) => `${pages} ${pages === 1 ? 'page' : 'pages'}`;
export const pdfBlob = (bytes: ArrayBuffer) => new Blob([bytes], { type: 'application/pdf' });
