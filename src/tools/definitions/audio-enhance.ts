import type { ToolDefinition } from '../types';
import { AUDIO_TYPES } from './file-types';

export const audioEnhance: ToolDefinition = {
  id: 'audio-enhance',
  name: 'Voice Enhancer',
  mode: 'filefix',
  category: 'audio',
  slug: 'enhance-voice',
  engine: 'audio',
  accepts: AUDIO_TYPES,
  multiple: true,
  seo: {
    title: 'Voice Enhancer for Recordings',
    h1: 'Make a voice recording clearer',
    description:
      'Reduce noise, sharpen speech and set an even volume for podcasts, lectures and voice notes. It all runs on your device.',
    keywords: ['voice enhancer', 'make voice recording clearer', 'normalize audio volume'],
  },
  related: ['audio-denoise', 'audio-trim', 'audio-convert', 'formready-checker'],
  status: 'live',
};
