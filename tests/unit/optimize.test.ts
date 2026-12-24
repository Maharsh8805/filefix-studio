import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { describeUse, destinationPath, destinations } from '@/config/destinations';
import { DestinationSchema } from '@/config/destinations/schema';
import { optimizeContent } from '@/content/optimize';
import { targetDimensions } from '@/engines/image/dimensions';
import { MAX_DESCRIPTION, MAX_TITLE, fullTitle } from '@/lib/metadata';
import { explain, runtime } from '@/tools/runtime/optimize';

describe('destinations', () => {
  it.each(destinations)('$id has page copy and fits search limits', (destination) => {
    const { id, seo, uses } = destination;
    expect(optimizeContent).toHaveProperty([id]);
    expect(existsSync(`src/content/optimize/${id}.mdx`)).toBe(true);
    expect(fullTitle(seo.title, destinationPath(destination)).length).toBeLessThanOrEqual(
      MAX_TITLE,
    );
    expect(seo.description.length).toBeLessThanOrEqual(MAX_DESCRIPTION);
    expect(runtime.schema.safeParse({ uses, use: uses[0]!.id }).success).toBe(true);
  });

  it('can only be verified with a date', () => {
    const verified = { ...destinations[0]!, verified: true };
    expect(DestinationSchema.safeParse(verified).success).toBe(false);
    expect(DestinationSchema.safeParse({ ...verified, lastVerified: '2026-12-24' }).success).toBe(
      true,
    );
  });

  it('refuses a rule with only one exact side', () => {
    const image = { width: 100, format: 'jpg', maxKB: 5 };
    const uses = [{ id: 'a', label: 'A', image }];
    expect(DestinationSchema.safeParse({ ...destinations[0]!, uses }).success).toBe(false);
  });

  it('describes rules in words', () => {
    const image = { width: 10, height: 20, format: 'jpg' as const, maxKB: 1500 };
    expect(describeUse({ id: 'a', label: 'A', image, pdf: { maxKB: 300 } })).toEqual([
      { type: 'Images', text: 'Exactly 10 × 20 pixels, JPG, under 1.5 MB' },
      { type: 'PDFs', text: 'Under 300 KB' },
    ]);
  });
});

it('explains what was done in one sentence', () => {
  expect(explain([false, 'resized to 5 × 5', undefined, 'converted to JPG'])).toBe(
    'Resized to 5 × 5, converted to JPG.',
  );
  expect(explain([false])).toBe('Nothing needed changing.');
});

it('shrinks to a box without enlarging', () => {
  const box = { kind: 'box', width: 100, height: 100, keepAspect: true, shrinkOnly: true } as const;
  expect(targetDimensions({ width: 200, height: 50 }, box)).toEqual({ width: 100, height: 25 });
  expect(targetDimensions({ width: 80, height: 50 }, box)).toEqual({ width: 80, height: 50 });
});
