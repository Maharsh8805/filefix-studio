export type SearchItem = {
  name: string;
  href: string;
  /** Lower-case words that also find it. */
  words: string;
  kind: string;
  /** A ready-made size, or a page about a tool. The tool itself comes first unless a number is typed. */
  extra?: boolean;
};

/** "50kb", "50 KB" and "50 kb." all become the same words. */
function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/(\d)\s*(kb|mb)\b/g, '$1$2')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** Words people type that say nothing about which tool they need. */
const FILLER = new Set(
  'a an the to for my of in on into from and or is i how do can want need make file files under below less than size one two three both together'.split(
    ' ',
  ),
);

/** Everyday words and what the tools call them. */
const MEANINGS: Record<string, string[]> = {
  photo: ['image'],
  image: ['jpg', 'photo'],
  picture: ['image'],
  pic: ['image'],
  shrink: ['compress'],
  reduce: ['compress'],
  smaller: ['compress'],
  join: ['merge'],
  combine: ['merge'],
  cut: ['trim', 'crop', 'split'],
  sound: ['audio'],
  song: ['audio'],
  voice: ['audio'],
  sign: ['signature'],
  bigger: ['enlarge', 'enhancer'],
  change: ['convert', 'resize'],
};

/** Tools that match every meaningful word, best first: words in the name count for more. */
export function searchTools(items: SearchItem[], query: string, most = 6): SearchItem[] {
  const all = tokens(query);
  const useful = all.filter((word) => !FILLER.has(word));
  const wanted = useful.length > 0 ? useful : all;
  if (wanted.length === 0) return [];
  return items
    .map((item, order) => {
      const name = tokens(item.name);
      const other = tokens(item.words);
      let score = 0;
      for (const word of wanted) {
        const singular = word.length > 3 ? word.replace(/s$/, '') : word;
        const options = [singular, ...(MEANINGS[singular] ?? [])];
        const best = Math.max(
          ...options.map((option, i) => {
            const first = i === 0 ? 1 : 0;
            if (name.includes(option)) return 6 + first;
            if (name.some((part) => part.startsWith(option))) return 4 + first;
            if (other.some((part) => part.startsWith(option))) return 1 + first;
            return 0;
          }),
        );
        if (best === 0) return { item, order, score: 0 };
        score += best;
      }
      if (item.extra && !wanted.some((word) => /\d/.test(word))) score /= 2;
      // "PDF to image" and "image to PDF" use the same words, so the first one counts for more.
      if ([wanted[0]!, ...(MEANINGS[wanted[0]!] ?? [])].includes(name[0]!)) score += 2;
      return { item, order, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, most)
    .map(({ item }) => item);
}
