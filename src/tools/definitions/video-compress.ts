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
      slug: 'compress-to-25mb',
      presetSettings: {
        targetMB: 25,
      },
      seo: {
        title: 'Compress Video to 25MB',
        h1: 'Compress a video to 25MB',
        description:
          'Reduce a video to under 25MB in your browser and preview the result before you download. No upload or sign-up.',
        keywords: ['compress video to 25mb', 'video under 25mb'],
      },
    },
  ],
  related: ['video-trim', 'video-to-mp3', 'image-compress', 'formready-pdf-size'],
  status: 'hidden',
};
