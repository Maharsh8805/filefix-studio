import type { ToolDefinition } from '../types';
import { VIDEO_TYPES } from './file-types';

export const videoToMp3: ToolDefinition = {
  id: 'video-to-mp3',
  name: 'Video to MP3',
  mode: 'filefix',
  category: 'video',
  slug: 'to-mp3',
  engine: 'video',
  accepts: VIDEO_TYPES,
  multiple: true,
  seo: {
    title: 'Video to MP3 Converter',
    h1: 'Convert video to MP3',
    description:
      'Extract the audio from a video as MP3, M4A or WAV and choose the bitrate. Runs in your browser with no upload.',
    keywords: ['video to mp3', 'extract audio from video'],
  },
  related: ['video-trim', 'video-compress', 'audio-trim', 'formready-checker'],
  status: 'hidden',
};
