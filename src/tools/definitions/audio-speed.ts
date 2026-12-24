import type { ToolDefinition } from '../types';
import { AUDIO_TYPES } from './file-types';

export const audioSpeed: ToolDefinition = {
  id: 'audio-speed',
  name: 'Audio Speed Changer',
  mode: 'filefix',
  category: 'audio',
  slug: 'speed',
  engine: 'audio',
  accepts: AUDIO_TYPES,
  multiple: true,
  seo: {
    title: 'Audio Speed Changer',
    h1: 'Change the speed of audio',
    description:
      'Speed up a lecture or slow down a recording from 0.25x to 4x without changing the pitch. Free and private.',
    keywords: ['audio speed changer', 'slow down audio'],
  },
  related: ['audio-trim', 'audio-convert', 'video-speed', 'formready-checker'],
  status: 'live',
};
