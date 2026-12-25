// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAX_DESCRIPTION, MAX_TITLE, fullTitle } from '@/lib/metadata';
import { FOOTER_LINKS } from '@/lib/navigation';
import { allTools, toolPages } from '@/tools/registry';

const folder = 'src/content/guides';
const guides = readdirSync(folder)
  .filter((file) => file.endsWith('.mdx'))
  .map((file) => ({ slug: file.slice(0, -4), text: readFileSync(`${folder}/${file}`, 'utf8') }));
const field = (text: string, name: string) =>
  text.match(new RegExp(`${name}:\\s*'((?:[^'])*)'`))?.[1] ?? '';

const known = new Set([
  '/',
  '/formready',
  '/formready/presets',
  '/guides',
  '/image',
  '/video',
  '/audio',
  '/pdf',
  '/optimize',
  '/hi/formready',
  '/about/open-source',
  ...guides.map(({ slug }) => `/guides/${slug}`),
  ...toolPages(allTools).map(({ path }) => path),
  ...FOOTER_LINKS.map(({ href }) => href),
]);

describe('guides', () => {
  it.each(guides)('$slug is listed, fits search limits and names real tools', ({ slug, text }) => {
    expect(readFileSync(`${folder}/index.ts`, 'utf8')).toContain(`'${slug}':`);
    const title = field(text, 'title');
    expect(title).not.toBe('');
    expect(fullTitle(title, `/guides/${slug}`).length).toBeLessThanOrEqual(MAX_TITLE);
    const description = field(text, 'description');
    expect(description.length).toBeGreaterThan(50);
    expect(description.length).toBeLessThanOrEqual(MAX_DESCRIPTION);
    const tools = [...text.match(/tools: \[([^\]]+)\]/)![1]!.matchAll(/'([^']+)'/g)];
    expect(tools.length).toBeGreaterThan(0);
    for (const [, id] of tools) expect(allTools.map((tool) => tool.id)).toContain(id);
  });
});

it('has no broken internal links in any copy', () => {
  for (const area of ['guides', 'tools', 'legal', 'optimize', 'hi']) {
    for (const file of readdirSync(`src/content/${area}`).filter((name) => name.endsWith('.mdx'))) {
      const text = readFileSync(`src/content/${area}/${file}`, 'utf8');
      for (const [, link] of text.matchAll(/\]\((\/[^)]*)\)/g)) {
        expect(known, `${file} links to ${link}`).toContain(link);
      }
    }
  }
});
