import type { ToolDefinition } from '../types';
import { AUDIO_TYPES } from './file-types';

export const audioCompress: ToolDefinition = {
  id: 'audio-compress',
  name: 'Audio Compressor',
  mode: 'filefix',
  category: 'audio',
  slug: 'compress',
  engine: 'audio',
  accepts: AUDIO_TYPES,
  multiple: true,
  seo: {
    title: 'Audio Compressor: Exact MB Size',
    h1: 'Compress audio to a size limit',
    description:
      'Shrink MP3, WAV and M4A files to fit a size in MB. The best quality that fits is chosen for you. Nothing is uploaded.',
    keywords: ['audio compressor', 'reduce mp3 size'],
  },
  related: ['audio-convert', 'audio-trim', 'video-compress', 'formready-checker'],
  status: 'live',
};
