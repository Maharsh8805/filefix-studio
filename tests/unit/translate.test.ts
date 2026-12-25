import { afterEach, describe, expect, it } from 'vitest';
import { setPhrases, t } from '@/lib/translate';

afterEach(() => setPhrases(null));

describe('t', () => {
  it('gives the English text back when there is no other language', () => {
    expect(t('Start')).toBe('Start');
  });

  it('puts numbers and names in the right place', () => {
    setPhrases({
      '{1} of {2} files are ready': '{2} में से {1} फ़ाइलें तैयार हैं',
      '{1} files are ready': '{1} ✗',
      'Download {1}': '{1} डाउनलोड करें',
      'Yes, {1}': 'हाँ, {1}',
      'under {1}': '{1} से कम',
    });
    expect(t('2 of 3 files are ready')).toBe('3 में से 2 फ़ाइलें तैयार हैं');
    expect(t('Download a $& b.jpg')).toBe('a $& b.jpg डाउनलोड करें');
    expect(t('Yes, under 50 KB')).toBe('हाँ, 50 KB से कम');
    expect(t('Something new')).toBe('Something new');
  });
});
