import type { ToolDefinition } from '../types';
import { VIDEO_TYPES } from './file-types';

export const videoTrim: ToolDefinition = {
  id: 'video-trim',
  name: 'Video Trimmer',
  mode: 'filefix',
  category: 'video',
  slug: 'trim',
  engine: 'video',
  accepts: VIDEO_TYPES,
  multiple: false,
  seo: {
    title: 'Video Trimmer: Cut Clips Online',
    h1: 'Trim a video',
    description:
      'Set the start and end on a timeline, preview the clip and save it. Trimming happens in your browser, not a server.',
    keywords: ['video trimmer', 'cut video online'],
  },
  related: ['video-compress', 'video-to-mp3', 'audio-trim', 'formready-checker'],
  status: 'hidden',
};
