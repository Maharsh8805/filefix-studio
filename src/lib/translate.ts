/** English text to its translation. `{1}`, `{2}` and so on stand for numbers and names. */
export type Phrases = Record<string, string>;

let exact: Phrases | null = null;
let templates: { pattern: RegExp; order: number[]; translation: string }[] = [];

const HOLE = /\{(\d)\}/g;

function toTemplate([english, translation]: [string, string]) {
  const escaped = english.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
  return {
    pattern: new RegExp(`^${escaped.replace(HOLE, '(.+)')}$`, 's'),
    order: [...english.matchAll(HOLE)].map((hole) => Number(hole[1])),
    translation,
    fixed: english.replace(HOLE, '').length,
  };
}

/** The site is only in English. A page in another language would call this before a tool opens. */
export function setPhrases(next: Phrases | null) {
  if (next === exact) return;
  exact = next;
  templates = Object.entries(next ?? {})
    .filter(([english]) => english.includes('{1}'))
    .map(toTemplate)
    // "Yes, under 50 KB" fits both "Yes, under {1}" and "{1} KB". The more exact one wins.
    .sort((a, b) => b.fixed - a.fixed);
}

/** Interface text in the page's language, or in English when there is no translation. */
export function t(text: string): string {
  if (!exact) return text;
  if (Object.hasOwn(exact, text)) return exact[text]!;
  for (const { pattern, order, translation } of templates) {
    const found = pattern.exec(text);
    // What fills a hole may need translating too, as in "2 pages had no text".
    if (found) {
      return translation.replace(HOLE, (_, hole) => t(found[order.indexOf(Number(hole)) + 1]!));
    }
  }
  return text;
}
