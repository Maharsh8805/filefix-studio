import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { HINDI_HOME, hindiPages, hindiPath } from '@/content/hi';
import { hindi } from '@/content/hi/interface';
import { MAX_DESCRIPTION, MAX_TITLE, fullTitle } from '@/lib/metadata';
import { setPhrases, t } from '@/lib/translate';
import { allTools, toolPath } from '@/tools/registry';
import { toolRuntimes } from '@/tools/runtime';

afterEach(() => setPhrases(null));

const DEVANAGARI = /[\u0900-\u097F]/;
/** The same in both languages. */
const SAME = /^(JPG|PNG|PDF|DPI|KB|A4|\d+ [KM]B)$/;

function expectTranslated(texts: string[]) {
  setPhrases(hindi);
  expect(texts.filter((text) => !SAME.test(text) && !DEVANAGARI.test(t(text)))).toEqual([]);
}

/** Whole sentences written in single quotes. */
const sentencesIn = (file: string) =>
  [...readFileSync(file, 'utf8').matchAll(/'([A-Z][^'\n]* [^'\n]*\.)'/g)].map((match) => match[1]!);

describe('Hindi pages', () => {
  it('fit search limits and match real tools', () => {
    const pages = Object.entries(hindiPages).map(([id, { seo }]) => ({
      path: hindiPath(toolPath(allTools.find((tool) => tool.id === id)!)),
      seo,
    }));
    for (const { path, seo } of [...pages, HINDI_HOME]) {
      expect(fullTitle(seo.title, path).length, path).toBeLessThanOrEqual(MAX_TITLE);
      expect(seo.description.length, path).toBeLessThanOrEqual(MAX_DESCRIPTION);
    }
  });

  it.each(Object.keys(hindiPages))('%s has every setting in Hindi', async (id) => {
    const { fields, together } = await toolRuntimes[id]!();
    expectTranslated(
      fields.flatMap((field) => [
        field.label,
        ...(field.hint ? [field.hint] : []),
        ...(field.control === 'select' && Array.isArray(field.options)
          ? field.options.map(({ label }) => label)
          : []),
      ]),
    );
    if (together) expectTranslated([together.label]);
  });
});

describe('interface text', () => {
  const folder = 'src/components/tool-shell';
  const shell = readdirSync(folder)
    // These belong to tools without a Hindi page.
    .filter((name) => !['page-grid.tsx', 'trim-editor.tsx', 'media-player.tsx'].includes(name))
    .map((name) => `${folder}/${name}`);

  it('covers every fixed phrase in the tool shell', () => {
    const files = [...shell, 'src/components/formready/photo-editor.tsx'];
    const phrases = files.flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(/\bt\(\s*'([^']+)'/g)].map((match) => match[1]!),
    );
    expect(phrases.length).toBeGreaterThan(25);
    expectTranslated(phrases);
  });

  it('covers the notes, reports and form errors these tools give', () => {
    const files = [
      'src/tools/runtime/image-shared.ts',
      'src/tools/runtime/formready-shared.ts',
      'src/tools/runtime/formready-images-to-pdf.ts',
      'src/tools/runtime/pdf-compress.ts',
      'src/lib/requirements.ts',
    ];
    // Shown only by the PDF compressor's own settings, which have no Hindi page.
    const elsewhere = [
      'Enter 1 or more.',
      'Pictures are compressed. Text stays sharp and selectable.',
      'A last resort for small targets. Text in the new copy can’t be selected.',
    ];
    const sentences = files.flatMap(sentencesIn).filter((text) => !elsewhere.includes(text));
    expect(sentences.length).toBeGreaterThan(20);
    expectTranslated(sentences);
  });

  it('puts numbers and names in the right place', () => {
    setPhrases(hindi);
    expect(t('2 of 3 files are ready')).toBe('3 में से 2 फ़ाइलें तैयार हैं');
    expect(t('Yes, between 20 and 50 KB')).toBe('हाँ, 20 से 50 KB के बीच');
    expect(t('(was 1.20 MB, 95% smaller)')).toBe('(पहले 1.20 MB, अब 95% छोटी)');
    expect(t('Download a $& b.jpg')).toBe('a $& b.jpg डाउनलोड करें');
    expect(t('Something new')).toBe('Something new');
  });

  it('stays in English elsewhere', () => {
    expect(t('Start')).toBe('Start');
  });
});
