import { IMAGE_LIMITS, MEDIA_LIMITS, PDF_LIMITS } from '@/config/limits';
import { groupsFor } from '@/config/destinations';
import type { Destination } from '@/config/destinations/schema';
import type { FileGroup } from '@/engines/shared/detect';
import { PRESETS_PATH } from '@/lib/navigation';
import { AUDIO_TYPES, IMAGE_TYPES, PDF_TYPES, VIDEO_TYPES } from '@/tools/definitions/file-types';
import { HINDI } from '@/content/hi/site';
import { getTool, toolPath } from '@/tools/registry';
import type { NextTools } from './next-steps';
import type { ToolDefinition } from '@/tools/types';
import type { ToolWorkspaceProps } from './tool-workspace';

/** Found by one type that every tool of that kind accepts. */
const UPLOADS = [
  {
    group: 'image',
    type: 'image/jpeg',
    formats: 'JPG, PNG, WEBP, AVIF or HEIC',
    limits: IMAGE_LIMITS,
  },
  { group: 'pdf', type: 'application/pdf', formats: 'PDF', limits: PDF_LIMITS },
  { group: 'video', type: 'video/mp4', formats: 'MP4, MOV, WEBM or MKV', limits: MEDIA_LIMITS },
  {
    group: 'audio',
    type: 'audio/mpeg',
    formats: 'MP3, WAV, M4A, AAC, OGG or FLAC',
    limits: MEDIA_LIMITS,
  },
] as const;
type Upload = (typeof UPLOADS)[number];

function hintFor(uploads: Upload[]): string {
  const formats = uploads.map((upload) => upload.formats).join(', or ');
  return `${formats}. Up to ${limitFor(uploads)} each, or less on phones.`;
}

function limitFor(uploads: Upload[]): string {
  const most = Math.max(...uploads.map(({ limits }) => limits.high.maxFileMB));
  return most >= 1000 ? `${most / 1000} GB` : `${most} MB`;
}

const QUESTIONS = {
  formready: 'Preparing an exam or job application?',
  filefix: 'Need this file for something else?',
};

/** What people are likely to do next with each kind of file. */
const NEXT: Record<ToolDefinition['mode'], Partial<Record<FileGroup, string[]>>> = {
  filefix: {
    image: ['image-compress', 'image-resize', 'image-crop', 'image-convert', 'jpg-to-pdf'],
    pdf: ['pdf-compress', 'pdf-merge', 'pdf-organise', 'pdf-to-jpg'],
    video: ['video-compress', 'video-trim', 'video-to-mp3', 'video-to-gif'],
    audio: ['audio-trim', 'audio-compress', 'audio-convert', 'audio-enhance'],
  },
  formready: {
    image: [
      'formready-exact-kb',
      'formready-photo-size',
      'formready-images-to-pdf',
      'formready-checker',
    ],
    pdf: ['formready-pdf-size', 'formready-checker'],
  },
};

/** The kinds of file each engine can make. */
const MAKES: Record<ToolDefinition['engine'], FileGroup[]> = {
  image: ['image'],
  ai: ['image'],
  vision: ['image', 'pdf'],
  pdf: ['pdf', 'image'],
  video: ['video', 'audio', 'image'],
  audio: ['audio'],
};

function nextTools(tool: ToolDefinition): NextTools | undefined {
  // No other tool can open a locked file.
  if (tool.id === 'pdf-lock') return undefined;
  return Object.fromEntries(
    MAKES[tool.engine].map((group) => [
      group,
      (NEXT[tool.mode][group] ?? [])
        .flatMap((id) => (id === tool.id ? [] : (getTool(id) ?? [])))
        .map((next) => ({ name: next.name, href: toolPath(next), multiple: next.multiple })),
    ]),
  );
}

/** Built on the server, so the tool registry stays out of the page's JavaScript. */
export function workspaceProps(
  tool: ToolDefinition,
  presetSettings?: Record<string, unknown>,
): ToolWorkspaceProps {
  const uploads = UPLOADS.filter(({ type }) => tool.accepts.includes(type));
  const other = tool.related.flatMap((id) => getTool(id) ?? []).find((t) => t.mode !== tool.mode);
  return {
    toolId: tool.id,
    accepts: tool.accepts,
    multiple: tool.multiple,
    hint: hintFor(uploads),
    presetSettings,
    nextTools: nextTools(tool),
    crossLink: other && {
      mode: other.mode,
      question: QUESTIONS[other.mode],
      name: other.name,
      href: toolPath(other),
    },
  };
}

const TYPES: Record<FileGroup, string[]> = {
  image: IMAGE_TYPES,
  video: VIDEO_TYPES,
  audio: AUDIO_TYPES,
  pdf: PDF_TYPES,
};

export const typesFor = (groups: FileGroup[]) => groups.flatMap((group) => TYPES[group]);

export function optimizerProps(destination: Destination): ToolWorkspaceProps {
  const groups = groupsFor(destination);
  const uploads = UPLOADS.filter(({ group }) => groups.includes(group));
  return {
    toolId: 'optimize',
    accepts: typesFor(groups),
    multiple: true,
    hint: hintFor(uploads),
    presetSettings: { uses: destination.uses, use: destination.uses[0]!.id },
    crossLink: {
      mode: 'formready',
      question: QUESTIONS.formready,
      name: 'Application presets',
      href: PRESETS_PATH,
    },
  };
}

/** The Hindi page for a tool. The interface text itself loads with the tool. */
export function hindiProps(tool: ToolDefinition): ToolWorkspaceProps {
  const uploads = UPLOADS.filter(({ type }) => tool.accepts.includes(type));
  const formats = uploads.map((upload) => upload.formats.replace(' or ', ' या ')).join(', ');
  const { crossLink, ...props } = workspaceProps(tool);
  return {
    ...props,
    // These lead to English pages.
    nextTools: undefined,
    language: 'hi',
    text: HINDI.drop,
    hint: HINDI.hint(formats, limitFor(uploads)),
    crossLink: crossLink && { ...crossLink, question: HINDI.crossQuestion },
  };
}
