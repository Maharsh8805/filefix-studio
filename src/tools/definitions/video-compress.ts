import type { ToolDefinition } from '../types';
import { VIDEO_TYPES } from './file-types';

export const videoCompress: ToolDefinition = {
  id: 'video-compress',
  name: 'Video Compressor',
  mode: 'filefix',
  category: 'video',
  slug: 'compress',
  engine: 'video',
  accepts: VIDEO_TYPES,
  multiple: true,
  seo: {
    title: 'Video Compressor: Exact MB Size',
    h1: 'Compress a video to an exact size',
    description:
      'Compress a video to a target size in MB for email or chat. Free, private and processed on your own device.',
    keywords: ['video compressor', 'compress video to mb'],
  },
  variants: [
    {
      slug: 'compress-to-10mb',
      presetSettings: { targetMB: 10 },
      seo: {
        title: 'Compress Video to 10MB',
        h1: 'Compress a video to 10MB',
        description:
          'Shrink a short clip to under 10MB in your browser for forms, chats and email. Nothing is uploaded.',
        keywords: ['compress video to 10mb', 'video under 10mb'],
      },
    },
    {
      slug: 'compress-to-25mb',
      presetSettings: { targetMB: 25 },
      seo: {
        title: 'Compress Video to 25MB',
        h1: 'Compress a video to 25MB',
        description:
          'Reduce a video to under 25MB in your browser and preview the result before you download. No upload or sign-up.',
        keywords: ['compress video to 25mb', 'video under 25mb'],
      },
    },
    {
      slug: 'compress-to-50mb',
      presetSettings: { targetMB: 50 },
      seo: {
        title: 'Compress Video to 50MB',
        h1: 'Compress a video to 50MB',
        description:
          'Bring a longer video under 50MB while keeping it clear. It runs on your own device, for free.',
        keywords: ['compress video to 50mb', 'video under 50mb'],
      },
    },
    {
      slug: 'compress-to-100mb',
      presetSettings: { targetMB: 100 },
      seo: {
        title: 'Compress Video to 100MB',
        h1: 'Compress a video to 100MB',
        description:
          'Get a large recording under 100MB without installing software. See the real size before you save it.',
        keywords: ['compress video to 100mb', 'video under 100mb'],
      },
    },
  ],
  related: ['video-trim', 'video-to-mp3', 'image-compress', 'formready-pdf-size'],
  status: 'live',
};
