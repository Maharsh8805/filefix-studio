import { IMAGE_LIMITS, MEDIA_LIMITS, PDF_LIMITS } from '@/config/limits';
import { getTool, toolPath } from '@/tools/registry';
import type { ToolDefinition } from '@/tools/types';
import type { ToolWorkspaceProps } from './tool-workspace';

/** Found by one type that every tool of that kind accepts. */
const UPLOADS = [
  { type: 'image/jpeg', formats: 'JPG, PNG, WEBP, AVIF or HEIC', limits: IMAGE_LIMITS },
  { type: 'application/pdf', formats: 'PDF', limits: PDF_LIMITS },
  { type: 'video/mp4', formats: 'MP4, MOV, WEBM or MKV', limits: MEDIA_LIMITS },
  { type: 'audio/mpeg', formats: 'MP3, WAV, M4A, AAC, OGG or FLAC', limits: MEDIA_LIMITS },
];
const QUESTIONS = {
  formready: 'Preparing an exam or job application?',
  filefix: 'Need this file for something else?',
};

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
    formats: uploads.map(({ formats }) => formats).join(', or '),
    maxFileMB: uploads[0]!.limits.high.maxFileMB,
    presetSettings,
    crossLink: other && {
      mode: other.mode,
      question: QUESTIONS[other.mode],
      name: other.name,
      href: toolPath(other),
    },
  };
}
