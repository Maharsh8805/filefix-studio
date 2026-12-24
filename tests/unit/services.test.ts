import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONSENT_VERSION, noAdsScript, parseChoice } from '@/lib/consent';
import { handOver, takeOver } from '@/lib/handoff';
import { looksEuropean, needsCertifiedMessage } from '@/lib/region';
import { durationBucket, fileType, sizeBucket } from '@/lib/track';

describe('consent', () => {
  it('treats anything but a clear yes to this version as no answer or a no', () => {
    const stored = (value: object) => JSON.stringify({ version: CONSENT_VERSION, ...value });
    expect(parseChoice(stored({ analytics: true, ads: false }))).toEqual({
      analytics: true,
      ads: false,
    });
    expect(parseChoice(stored({ analytics: 'yes' }))).toEqual({ analytics: false, ads: false });
    expect(parseChoice(JSON.stringify({ version: 0, analytics: true, ads: true }))).toBeNull();
    for (const bad of [null, '', 'null', '{', '5']) expect(parseChoice(bad)).toBeNull();
  });

  it('hides ad spaces before the page is drawn only for people who said no', () => {
    const run = (value: string | null) => {
      localStorage.clear();
      delete document.documentElement.dataset.noAds;
      if (value) localStorage.setItem('consent', value);
      window.eval(noAdsScript);
      return document.documentElement.dataset.noAds !== undefined;
    };
    expect(run(null)).toBe(false);
    expect(run('{broken')).toBe(false);
    expect(run(JSON.stringify({ version: CONSENT_VERSION, ads: true }))).toBe(false);
    expect(run(JSON.stringify({ version: CONSENT_VERSION, ads: false }))).toBe(true);
  });

  it('knows where Google requires its certified message', () => {
    for (const code of ['DE', 'GB', 'CH', 'NO']) expect(needsCertifiedMessage(code)).toBe(true);
    for (const code of ['IN', 'US', '']) expect(needsCertifiedMessage(code)).toBe(false);
    expect(looksEuropean('Europe/Paris')).toBe(true);
    expect(looksEuropean('Atlantic/Canary')).toBe(true);
    expect(looksEuropean('Asia/Kolkata')).toBe(false);
  });
});

describe('analytics', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('waits for an answer, and drops what it held if the answer is no', async () => {
    vi.stubEnv('NEXT_PUBLIC_GA_ID', 'G-TEST');
    vi.resetModules();
    const { track, setSender } = await import('@/lib/track');
    const send = vi.fn();
    track('tool_view', { tool: 'a' });
    setSender(null);
    track('tool_view', { tool: 'b' });
    setSender(send);
    expect(send).not.toHaveBeenCalled();
    track('tool_view', { tool: 'c' });
    expect(send.mock.calls).toEqual([['tool_view', { tool: 'c' }]]);
  });

  it('sends rough sizes and times, and only ordinary file types', () => {
    expect([1, 100_000, 5e6, 5e7, 5e8].map(sizeBucket)).toEqual([
      'under 100 KB',
      '100 KB to 1 MB',
      '1 to 10 MB',
      '10 to 100 MB',
      'over 100 MB',
    ]);
    expect(durationBucket(900)).toBe('under 1 s');
    expect(durationBucket(200_000)).toBe('over 2 min');
    expect(fileType(new File([], 'a.jpg', { type: 'image/jpeg' }))).toBe('image/jpeg');
    expect(fileType(new File([], 'a', { type: 'application/x-secret-project' }))).toBe('other');
  });
});

it('hands files to the first tool that asks, once', () => {
  const file = new File(['x'], 'a.jpg');
  const go = (path: string) => history.replaceState(null, '', path);
  go('/image/compress');
  handOver([file], '/image/compress');
  expect(takeOver()).toEqual([file]);
  expect(takeOver()).toEqual([]);

  handOver([file], '/formready/presets');
  go('/formready/presets/example-exam');
  expect(takeOver()).toEqual([file]);

  handOver([file], '/image');
  go('/image-tips');
  expect(takeOver()).toEqual([]);
});
