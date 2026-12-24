import type { ToolDefinition } from '../types';
import { VIDEO_TYPES } from './file-types';

export const videoToGif: ToolDefinition = {
  id: 'video-to-gif',
  name: 'Video to GIF',
  mode: 'filefix',
  category: 'video',
  slug: 'to-gif',
  engine: 'video',
  accepts: VIDEO_TYPES,
  multiple: false,
  seo: {
    title: 'Video to GIF Converter',
    h1: 'Turn a video into a GIF',
    description:
      'Pick a moment from a video, set the width and frame rate, and save it as a GIF. No watermark, sign-up or upload.',
    keywords: ['video to gif', 'mp4 to gif'],
  },
  related: ['video-trim', 'video-resize', 'video-speed', 'formready-checker'],
  status: 'live',
};
