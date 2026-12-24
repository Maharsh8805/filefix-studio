export type Phrases = {
  exact: Record<string, string>;
  /** For text with numbers or names in it. */
  patterns: [RegExp, string][];
};

let phrases: Phrases | null = null;

/** Chosen by the page before a tool opens. Null is English. */
export function setPhrases(next: Phrases | null) {
  phrases = next;
}

/** Interface text in the page's language, or in English when there is no translation. */
export function t(text: string): string {
  if (!phrases) return text;
  if (Object.hasOwn(phrases.exact, text)) return phrases.exact[text]!;
  const match = phrases.patterns.find(([pattern]) => pattern.test(text));
  return match ? text.replace(match[0], match[1]) : text;
}
