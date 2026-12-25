import { describe, expect, it } from 'vitest';
import { searchTools } from '@/lib/tool-search';
import { searchIndex } from '@/tools/search-index';

const items = searchIndex([]);
const first = (query: string) => searchTools(items, query)[0]?.href;

describe('tool search', () => {
  it.each([
    ['photo 50kb', '/image/compress-to-50kb'],
    ['compress photo to 50 KB', '/image/compress-to-50kb'],
    ['pdf under 200 kb', '/pdf/compress-to-200kb'],
    ['make my picture smaller', '/image/compress'],
    ['reduce video size', '/video/compress'],
    ['join pdfs', '/pdf/merge'],
    ['heic', '/image/heic-to-jpg'],
    ['png to jpg', '/image/convert'],
    ['lock pdf', '/pdf/protect'],
    ['remove password from pdf', '/pdf/unlock'],
    ['page numbers', '/pdf/page-numbers'],
    ['join two photos', '/image/join'],
    ['copy text from pdf', '/pdf/to-text'],
    ['watermark', '/pdf/watermark'],
    ['pdf to image', '/pdf/to-jpg'],
    ['image to pdf', '/pdf/jpg-to-pdf'],
    ['ringtone', '/audio/trim'],
    ['cut a song', '/audio/trim'],
    ['remove background', '/image/remove-background'],
    ['signature', '/formready/signature-resizer'],
    ['name and date on photo', '/formready/photo-with-name-and-date'],
    ['mp3 from a video', '/video/to-mp3'],
  ])('“%s” finds %s first', (query, href) => {
    expect(first(query)).toBe(href);
  });

  it('finds pages about a place, and nothing for nonsense', () => {
    expect(searchTools(items, 'whatsapp').map(({ href }) => href)).toContain('/optimize/whatsapp');
    expect(searchTools(items, 'xyzzy')).toEqual([]);
    expect(searchTools(items, '   ')).toEqual([]);
    expect(searchTools(items, 'compress').length).toBeLessThanOrEqual(6);
  });
});
