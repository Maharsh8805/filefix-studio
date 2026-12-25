import type { ToolDefinition } from './types';

/** What a tool works on, for its colour and drawing. FormReady keeps one colour of its own. */
export type Kind = 'image' | 'video' | 'audio' | 'pdf' | 'form';

export function kindOf({ category }: Pick<ToolDefinition, 'category'>): Kind {
  return category === 'formready' || category === 'optimize' ? 'form' : category;
}

/** The kinds of file that can be dropped on a tool. */
export function kindsAccepted(accepts: string[]): Exclude<Kind, 'form'>[] {
  const found = [
    accepts.some((type) => type.startsWith('image/')) && 'image',
    accepts.includes('application/pdf') && 'pdf',
    accepts.some((type) => type.startsWith('video/')) && 'video',
    accepts.some((type) => type.startsWith('audio/')) && 'audio',
  ] as const;
  return found.filter((kind) => kind !== false);
}
