import type { ToolDefinition } from '../types';
import { AUDIO_TYPES } from './file-types';

export const audioTrim: ToolDefinition = {
  id: 'audio-trim',
  name: 'Audio Trimmer',
  mode: 'filefix',
  category: 'audio',
  slug: 'trim',
  engine: 'audio',
  accepts: AUDIO_TYPES,
  multiple: false,
  seo: {
    title: 'Audio Trimmer and Ringtone Maker',
    h1: 'Trim audio and make ringtones',
    description:
      'Cut audio on a waveform, add a fade in or out and save it as a ringtone. Free, with nothing uploaded.',
    keywords: ['audio trimmer', 'ringtone maker'],
  },
  related: ['audio-convert', 'video-to-mp3', 'video-trim', 'formready-checker'],
  status: 'hidden',
};
