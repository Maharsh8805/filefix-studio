import { describe, expect, it } from 'vitest';
import { toolContent } from '@/content/tools';
import { MAX_DESCRIPTION, MAX_TITLE, fullTitle } from '@/lib/metadata';
import { categoryFaqs, formFaqs, homeFaqs } from '@/content/hubs';
import { getMenus } from '@/lib/navigation';
import { CATEGORIES, allTools, isCategory, selectVisible, toolPages } from '@/tools/registry';
import { toolRuntimes } from '@/tools/runtime';

const pages = toolPages(allTools);
const byId = new Map(allTools.map((tool) => [tool.id, tool]));

function expectUnique(values: string[]) {
  expect(values.filter((value, index) => values.indexOf(value) !== index)).toEqual([]);
}

describe('tool registry', () => {
  it('has unique ids, paths, titles, headings and descriptions', () => {
    expectUnique(allTools.map((tool) => tool.id));
    expectUnique(pages.map((page) => page.path));
    const seo = pages.map((page) => (page.variant ?? page.tool).seo);
    expectUnique(seo.map((copy) => copy.title));
    expectUnique(seo.map((copy) => copy.h1));
    expectUnique(seo.map((copy) => copy.description));
  });

  it.each(pages.map((page) => [page.path, page] as const))(
    '%s fits search limits',
    (path, page) => {
      const { title, description } = (page.variant ?? page.tool).seo;
      expect(fullTitle(title, path).length).toBeLessThanOrEqual(MAX_TITLE);
      expect(description.length).toBeLessThanOrEqual(MAX_DESCRIPTION);
      expect(path).toMatch(/^\/[a-z]+\/[a-z0-9-]+$/);
    },
  );

  it('keeps category hubs within search limits', () => {
    for (const [id, { seo }] of Object.entries(CATEGORIES)) {
      expect(fullTitle(seo.title, `/${id}`).length).toBeLessThanOrEqual(MAX_TITLE);
      expect(seo.description.length).toBeLessThanOrEqual(MAX_DESCRIPTION);
    }
  });

  it.each(allTools.map((tool) => [tool.id, tool] as const))(
    '%s links to three same-mode tools and one from the other mode',
    (id, tool) => {
      const related = tool.related.map((relatedId) => byId.get(relatedId));
      expect(related).not.toContain(undefined);
      expect(tool.related).not.toContain(id);
      expectUnique(tool.related);
      expect(related.filter((other) => other?.mode === tool.mode)).toHaveLength(3);
      expect(related.filter((other) => other?.mode !== tool.mode)).toHaveLength(1);
    },
  );

  it('puts FormReady tools under /formready and the rest under a file category', () => {
    for (const tool of allTools) {
      expect(
        tool.mode === 'formready' ? tool.category === 'formready' : isCategory(tool.category),
      ).toBe(true);
    }
  });

  it('requires a runtime and page copy before a tool can be shown', () => {
    for (const { tool, variant } of toolPages(selectVisible(allTools, false))) {
      expect(toolRuntimes).toHaveProperty([tool.id]);
      expect(toolContent).toHaveProperty([variant ? `${tool.id}/${variant.slug}` : tool.id]);
    }
  });

  it('hides unfinished tools except in preview', () => {
    const [first] = allTools;
    const tools = [
      { ...first!, id: 'a', status: 'live' as const },
      { ...first!, id: 'b', status: 'hidden' as const },
    ];
    expect(selectVisible(tools, false).map((tool) => tool.id)).toEqual(['a']);
    expect(selectVisible(tools, true)).toHaveLength(2);
  });
});

describe('navigation', () => {
  it('shows only menus that lead somewhere', () => {
    expect(getMenus('filefix', [])).toEqual([]);
    expect(getMenus('formready', [])).toEqual([]);
    expect(getMenus('filefix', allTools).map((menu) => menu.all.href)).toEqual([
      '/image',
      '/video',
      '/audio',
      '/pdf',
    ]);
    expect(getMenus('formready', allTools).map((menu) => menu.label)).toEqual([
      'Photo',
      'Signature',
      'Documents',
      'Checker',
    ]);
  });

  it('puts every tool in exactly one menu', () => {
    const inMenus = (['filefix', 'formready'] as const).flatMap((mode) =>
      getMenus(mode, allTools).flatMap((menu) => menu.tools.map((tool) => tool.id)),
    );
    expect(inMenus.toSorted()).toEqual(allTools.map((tool) => tool.id).toSorted());
  });

  it('has answers on every page that lists tools', () => {
    for (const faqs of [homeFaqs, formFaqs, ...Object.values(categoryFaqs)]) {
      expect(faqs.length).toBeGreaterThanOrEqual(4);
    }
    const all = [homeFaqs, formFaqs, ...Object.values(categoryFaqs)].flat();
    expectUnique(all.map((faq) => faq.question));
    expectUnique(all.map((faq) => faq.answer));
  });
});
