import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ASSET_ORIGIN, SITE_URL, modeForPath } from '@/config/site';
import { breadcrumbJsonLd, serializeJsonLd } from '@/lib/json-ld';
import { buildMetadata } from '@/lib/metadata';

describe('buildMetadata', () => {
  const page = { title: 'Merge PDF', description: 'Join files.', path: '/pdf/merge' };

  it('sets the branded title, canonical URL and social image', () => {
    const meta = buildMetadata(page);
    expect(meta.title).toEqual({ absolute: 'Merge PDF | FileFix Studio' });
    expect(meta.alternates?.canonical).toBe(`${SITE_URL}/pdf/merge`);
    expect(meta.openGraph).toMatchObject({ images: [{ url: `${SITE_URL}/og/pdf.png` }] });
    expect(buildMetadata({ ...page, path: '/guides' }).openGraph).toMatchObject({
      images: [{ url: `${SITE_URL}/og/filefix.png` }],
    });
    expect(meta.robots).toBeUndefined();
  });

  it('uses FormReady branding under /formready', () => {
    const meta = buildMetadata({ ...page, path: '/formready/checker' });
    expect(meta.title).toEqual({ absolute: 'Merge PDF | FormReady' });
    expect(meta.openGraph).toMatchObject({ images: [{ url: `${SITE_URL}/og/formready.png` }] });
  });

  it('supports noindex and hreflang', () => {
    const meta = buildMetadata({ ...page, noindex: true, languages: { hi: '/hi/pdf/merge' } });
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(meta.alternates?.languages).toEqual({ hi: `${SITE_URL}/hi/pdf/merge` });
  });
});

describe('modeForPath', () => {
  it('matches the formready section only', () => {
    expect(modeForPath('/formready')).toBe('formready');
    expect(modeForPath('/formready/checker')).toBe('formready');
    expect(modeForPath('/formready-guide')).toBe('filefix');
    expect(modeForPath('/')).toBe('filefix');
  });
});

describe('JSON-LD', () => {
  it('cannot close the script element early', () => {
    expect(serializeJsonLd({ name: '</script><b>' })).not.toContain('<');
  });

  it('numbers breadcrumbs from one with absolute URLs', () => {
    expect(breadcrumbJsonLd([{ name: 'Home', path: '/' }])).toMatchObject({
      itemListElement: [{ position: 1, name: 'Home', item: `${SITE_URL}/` }],
    });
  });
});

describe('public/_headers', () => {
  const headers = readFileSync('public/_headers', 'utf8');

  it('allows the configured asset origin', () => {
    expect(headers.match(/https:\/\/assets\.[\w.-]+/g)).toEqual([ASSET_ORIGIN, ASSET_ORIGIN]);
  });

  it('stays within the 2,000 characters Cloudflare allows per line', () => {
    for (const line of headers.split('\n')) expect(line.length).toBeLessThanOrEqual(2000);
  });
});
