import type { ToolDefinition } from './types';

/** What a tool works on, for its colour and drawing. FormReady keeps one colour of its own. */
export type Kind = 'image' | 'video' | 'audio' | 'pdf' | 'form';

export function kindOf({ category }: Pick<ToolDefinition, 'category'>): Kind {
  return category === 'formready' || category === 'optimize' ? 'form' : category;
}
