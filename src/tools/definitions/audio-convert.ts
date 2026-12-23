import type { ToolDefinition } from '../types';
import { AUDIO_TYPES } from './file-types';

export const audioConvert: ToolDefinition = {
  id: 'audio-convert',
  name: 'Audio Converter',
  mode: 'filefix',
  category: 'audio',
  slug: 'convert',
  engine: 'audio',
  accepts: AUDIO_TYPES,
  multiple: true,
  seo: {
    title: 'Audio Converter: MP3, WAV, M4A, OGG',
    h1: 'Convert audio files',
    description:
      'Convert audio between MP3, WAV, M4A, OGG and FLAC in your browser. Handles batches and never uploads a file.',
    keywords: ['audio converter', 'wav to mp3'],
  },
  related: ['audio-trim', 'video-to-mp3', 'video-compress', 'formready-checker'],
  status: 'hidden',
};
