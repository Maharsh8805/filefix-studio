import { IMAGE_LIMITS, PDF_LIMITS } from '@/config/limits';
import { getTool, toolPath } from '@/tools/registry';
import type { ToolDefinition } from '@/tools/types';
import type { ToolWorkspaceProps } from './tool-workspace';

const IMAGE_FORMATS = 'JPG, PNG, WEBP, AVIF or HEIC';
const QUESTIONS = {
  formready: 'Preparing an exam or job application?',
  filefix: 'Need this file for something else?',
};

/** Built on the server, so the tool registry stays out of the page's JavaScript. */
export function workspaceProps(
  tool: ToolDefinition,
  presetSettings?: Record<string, unknown>,
): ToolWorkspaceProps {
  const pdf = tool.accepts.includes('application/pdf');
  const image = tool.accepts.includes('image/jpeg');
  const other = tool.related.flatMap((id) => getTool(id) ?? []).find((t) => t.mode !== tool.mode);
  return {
    toolId: tool.id,
    accepts: tool.accepts,
    multiple: tool.multiple,
    formats: [image && IMAGE_FORMATS, pdf && 'PDF'].filter(Boolean).join(', or '),
    maxFileMB: (image ? IMAGE_LIMITS : PDF_LIMITS).high.maxFileMB,
    presetSettings,
    crossLink: other && {
      mode: other.mode,
      question: QUESTIONS[other.mode],
      name: other.name,
      href: toolPath(other),
    },
  };
}
