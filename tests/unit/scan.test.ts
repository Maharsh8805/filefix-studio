import { describe, expect, it } from 'vitest';
import { findPageCorners, isUsable, type Quad } from '@/engines/image/page-corners';
import { finishPage, flatSize, flattenPage } from '@/engines/image/scan';

const quad = (...points: [number, number][]) => points.map(([x, y]) => ({ x, y })) as Quad;
const SHEET = quad([70, 60], [250, 45], [280, 330], [50, 350]);

function inside(area: Quad, x: number, y: number) {
  return area.every((point, i) => {
    const next = area[(i + 1) % 4]!;
    return (next.x - point.x) * (y - point.y) - (next.y - point.y) * (x - point.x) >= 0;
  });
}

/** A pale sheet with dark lines of writing, lying on a table. */
function photo(area: Quad | null, paper = 235, table = 90) {
  const image = new ImageData(320, 400);
  for (let y = 0; y < 400; y++) {
    for (let x = 0; x < 320; x++) {
      const on = area && inside(area, x + 0.5, y + 0.5);
      const ink = on && y % 14 < 2 && x > 100 && x < 220 && y > 90 && y < 300;
      const value = ink ? 40 : on ? paper - y * 0.04 : table + ((x * 7 + y * 13) % 9);
      image.data.set([value, value, value, 255], (y * 320 + x) * 4);
    }
  }
  return image;
}

describe('finding a page', () => {
  it.each([
    ['on a dark table', 235, 90],
    ['on a light table', 250, 205],
    ['darker than the table', 90, 220],
  ])('finds its corners %s', (_, paper, table) => {
    const found = findPageCorners(photo(SHEET, paper, table))!;
    found.forEach((point, i) => {
      expect(Math.hypot(point.x - SHEET[i]!.x, point.y - SHEET[i]!.y)).toBeLessThan(1.5);
    });
  });

  it('isn’t fooled by a stripe that runs beside the page', () => {
    const image = photo(SHEET);
    for (let y = 0; y < 400; y++) image.data.set([150, 190, 110, 255], (y * 320 + 46) * 4);
    for (let y = 0; y < 400; y++) image.data.set([150, 190, 110, 255], (y * 320 + 47) * 4);
    const found = findPageCorners(image)!;
    expect(Math.abs(found[0].x - SHEET[0].x)).toBeLessThan(1.5);
    expect(Math.abs(found[3].x - SHEET[3].x)).toBeLessThan(1.5);
  });

  it('returns nothing when there is no page', () => {
    expect(findPageCorners(photo(null))).toBeNull();
    expect(findPageCorners(new ImageData(40, 40))).toBeNull();
  });

  it('refuses corners that cross or fold', () => {
    expect(isUsable(SHEET)).toBe(true);
    expect(isUsable(quad([0, 0], [10, 10], [10, 0], [0, 10]))).toBe(false);
    expect(isUsable(quad([0, 0], [10, 0], [5, 0], [0, 10]))).toBe(false);
  });
});

describe('straightening', () => {
  it('maps the four corners to the corners of the page', () => {
    const image = new ImageData(100, 100);
    const colours = [
      [255, 0, 0],
      [0, 255, 0],
      [0, 0, 255],
      [255, 255, 0],
    ];
    const corners = quad([20, 20], [80, 10], [90, 90], [10, 70]);
    corners.forEach(({ x, y }, i) => {
      for (let dy = -6; dy <= 6; dy++)
        for (let dx = -6; dx <= 6; dx++)
          image.data.set([...colours[i]!, 255], ((y + dy) * 100 + x + dx) * 4);
    });
    const page = flattenPage(image, corners, 'auto');
    const at = (x: number, y: number) => [
      ...page.data.subarray((y * page.width + x) * 4, (y * page.width + x) * 4 + 3),
    ];
    expect(at(1, 1)).toEqual(colours[0]);
    expect(at(page.width - 2, 1)).toEqual(colours[1]);
    expect(at(page.width - 2, page.height - 2)).toEqual(colours[2]);
    expect(at(1, page.height - 2)).toEqual(colours[3]);
  });

  it('uses the chosen paper shape either way up', () => {
    const upright = flatSize(quad([0, 0], [200, 0], [200, 270], [0, 270]), 'a4');
    expect(upright.height / upright.width).toBeCloseTo(1.414, 1);
    const wide = flatSize(quad([0, 0], [270, 0], [270, 200], [0, 200]), 'letter');
    expect(wide.width / wide.height).toBeCloseTo(1.294, 1);
    expect(flatSize(quad([0, 0], [9000, 0], [9000, 9000], [0, 9000]), 'auto').width).toBe(3508);
  });
});

it('whitens shaded paper, and keeps dark pictures when asked for natural colours', () => {
  const image = new ImageData(400, 400);
  for (let y = 0; y < 400; y++) {
    for (let x = 0; x < 400; x++) {
      const paper = 230 - x * 0.2;
      const picture = x > 40 && x < 200 && y > 40 && y < 200;
      const value = picture ? 50 : paper;
      image.data.set([value, value, value, 255], (y * 400 + x) * 4);
    }
  }
  const at = (result: ImageData, x: number, y: number) => result.data[(y * 400 + x) * 4]!;
  const clean = finishPage(image, 'clean');
  expect([at(clean, 390, 300), at(clean, 20, 300)]).toEqual([255, 255]);
  const colour = finishPage(image, 'colour');
  expect(at(colour, 390, 300)).toBeGreaterThan(245);
  expect(at(colour, 120, 120)).toBeLessThan(100);
  expect(finishPage(image, 'original')).toBe(image);
});
