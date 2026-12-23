/**
 * `output: 'export'` rejects a dynamic route with no pages. While every tool is hidden, one
 * placeholder keeps the build working; it renders the 404 page and is never linked or listed.
 */
export const EMPTY_SEGMENT = '__none';

export function orPlaceholder<T extends Record<string, string>>(params: T[], placeholder: T): T[] {
  return params.length > 0 ? params : [placeholder];
}
