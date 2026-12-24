import type { ToolDefinition } from '../types';
import { AUDIO_TYPES } from './file-types';

export const audioDenoise: ToolDefinition = {
  id: 'audio-denoise',
  name: 'Noise Remover',
  mode: 'filefix',
  category: 'audio',
  slug: 'remove-noise',
  engine: 'audio',
  accepts: AUDIO_TYPES,
  multiple: true,
  seo: {
    title: 'Remove Background Noise from Audio',
    h1: 'Remove background noise from a recording',
    description:
      'Clean fan, traffic and room noise out of a voice recording in your browser. Your recording never leaves your device.',
    keywords: ['remove background noise', 'noise remover'],
  },
  related: ['audio-trim', 'audio-compress', 'audio-convert', 'formready-checker'],
  status: 'live',
};
