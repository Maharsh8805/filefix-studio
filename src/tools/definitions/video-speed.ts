import type { ToolDefinition } from '../types';
import { VIDEO_TYPES } from './file-types';

export const videoSpeed: ToolDefinition = {
  id: 'video-speed',
  name: 'Video Speed Changer',
  mode: 'filefix',
  category: 'video',
  slug: 'speed',
  engine: 'video',
  accepts: VIDEO_TYPES,
  multiple: true,
  seo: {
    title: 'Video Speed Changer: 0.25x to 4x',
    h1: 'Speed up or slow down a video',
    description:
      'Play a video up to 4 times faster or slower and keep voices at their normal pitch. Runs in your browser, with no upload.',
    keywords: ['speed up video', 'slow down video'],
  },
  related: ['video-trim', 'video-to-gif', 'audio-speed', 'formready-checker'],
  status: 'live',
};
