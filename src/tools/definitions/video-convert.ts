import type { ToolDefinition } from '../types';
import { VIDEO_TYPES } from './file-types';

export const videoConvert: ToolDefinition = {
  id: 'video-convert',
  name: 'Video Converter',
  mode: 'filefix',
  category: 'video',
  slug: 'convert',
  engine: 'video',
  accepts: VIDEO_TYPES,
  multiple: true,
  seo: {
    title: 'Video Converter: MP4 and WEBM',
    h1: 'Convert a video to MP4 or WEBM',
    description:
      'Convert MOV, MKV, WEBM and MP4 videos in your browser. Copies without quality loss when it can, and nothing is uploaded.',
    keywords: ['video converter', 'mov to mp4'],
  },
  related: ['video-compress', 'video-resize', 'video-to-gif', 'formready-checker'],
  status: 'live',
};
