import { describe, expect, it } from 'vitest';
import { joinLayout } from '@/engines/image/join';
import { flattenOn, pasteOnto, plainImage } from '@/engines/image/pixels';

const photo = { width: 400, height: 500 };
const signature = { width: 800, height: 200 };
const corner = (image: ImageData, x: number, y: number) => {
  const at = (y * image.width + x) * 4;
  return [...image.data.slice(at, at + 4)];
};

describe('joining images', () => {
  it('gives pictures the same width in a column and the same height in a row', () => {
    const column = joinLayout(
      [photo, signature],
      { direction: 'column', match: true, gap: 0.1 },
      50,
    );
    expect(column).toMatchObject({ width: 800, height: 1000 + 80 + 200, limited: false });
    expect(column.places).toEqual([
      { x: 0, y: 0, width: 800, height: 1000 },
      { x: 0, y: 1080, width: 800, height: 200 },
    ]);
    const row = joinLayout([photo, signature], { direction: 'row', match: true, gap: 0 }, 50);
    expect(row).toMatchObject({ width: 400 + 2000, height: 500 });
  });

  it('keeps their own sizes and centres them when asked', () => {
    const { width, height, places } = joinLayout(
      [photo, signature],
      { direction: 'row', match: false, gap: 0 },
      50,
    );
    expect([width, height]).toEqual([1200, 500]);
    expect(places[1]).toEqual({ x: 400, y: 150, width: 800, height: 200 });
  });

  it('shrinks everything together when the result would be too large', () => {
    const big = { width: 6000, height: 4000 };
    const layout = joinLayout(Array(6).fill(big), { direction: 'row', match: true, gap: 0.05 }, 25);
    expect(layout.limited).toBe(true);
    expect(Math.max(layout.width, layout.height)).toBeLessThanOrEqual(16_000);
    expect(layout.width * layout.height).toBeLessThanOrEqual(25e6);
    const last = layout.places.at(-1)!;
    expect(last.x + last.width).toBe(layout.width);
  });

  it('paints the background, and puts clear areas on it', () => {
    const canvas = plainImage(4, 3, [10, 20, 30]);
    pasteOnto(canvas, flattenOn(new ImageData(2, 2), [200, 0, 0]), 1, 1);
    expect(corner(canvas, 0, 0)).toEqual([10, 20, 30, 255]);
    expect(corner(canvas, 1, 1)).toEqual([200, 0, 0, 255]);
    expect(corner(canvas, 2, 2)).toEqual([200, 0, 0, 255]);
    expect(corner(canvas, 3, 2)).toEqual([10, 20, 30, 255]);
  });
});
