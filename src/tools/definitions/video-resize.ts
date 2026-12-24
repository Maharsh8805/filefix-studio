import type { ToolDefinition } from '../types';
import { VIDEO_TYPES } from './file-types';

export const videoResize: ToolDefinition = {
  id: 'video-resize',
  name: 'Video Resizer',
  mode: 'filefix',
  category: 'video',
  slug: 'resize',
  engine: 'video',
  accepts: VIDEO_TYPES,
  multiple: true,
  seo: {
    title: 'Video Resizer: 1080p, 720p, 480p',
    h1: 'Resize a video',
    description:
      'Change a video to 1080p, 720p, 480p or your own size without stretching it. Free, private and done on your device.',
    keywords: ['video resizer', 'change video resolution'],
  },
  related: ['video-compress', 'video-convert', 'video-trim', 'formready-checker'],
  status: 'live',
};
