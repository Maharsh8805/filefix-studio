import { resizeImage } from '../image/encode';
import { hasTransparency } from '../image/pixels';
import { ToolError } from '../shared/errors';
import type { ReportStage } from '../shared/worker-client';
import { letPageRespond } from '../shared/yield';
import { hasGpu, loadModel, type Model } from './session';

/** The model always enlarges four times. Twice as large is the average of each 2 × 2 pixels. */
const MODEL_SCALE = 4;
/** Extra pixels around each tile, so that the joins don't show. */
const PAD = 10;
const TILE = { cpu: 128, gpu: 256 };
/** A processor needs over a minute for each million pixels, so larger pictures would never end. */
const MAX_INPUT_MEGAPIXELS = { cpu: 0.6, gpu: 6 };

export type Tile = { x: number; y: number; width: number; height: number };

export function tilesFor(width: number, height: number, size: number): Tile[] {
  const tiles: Tile[] = [];
  for (let y = 0; y < height; y += size) {
    for (let x = 0; x < width; x += size) {
      tiles.push({ x, y, width: Math.min(size, width - x), height: Math.min(size, height - y) });
    }
  }
  return tiles;
}

/** Every tile has the same shape, because a model prepares itself again for each new one. */
function readTile({ data, width, height }: ImageData, tile: Tile, side: number): Float32Array {
  const planes = new Float32Array(side * side * 3);
  for (let y = 0; y < side; y++) {
    const sy = Math.min(height - 1, Math.max(0, tile.y + y - PAD));
    for (let x = 0; x < side; x++) {
      const sx = Math.min(width - 1, Math.max(0, tile.x + x - PAD));
      const from = (sy * width + sx) * 4;
      const to = y * side + x;
      for (let c = 0; c < 3; c++) planes[c * side * side + to] = data[from + c]! / 255;
    }
  }
  return planes;
}

export function writeTile(
  output: ImageData,
  tile: Tile,
  result: Float32Array,
  side: number,
  scale: 2 | 4,
) {
  const step = MODEL_SCALE / scale;
  const wide = side * MODEL_SCALE;
  for (let y = 0; y < tile.height * scale; y++) {
    for (let x = 0; x < tile.width * scale; x++) {
      const to = ((tile.y * scale + y) * output.width + tile.x * scale + x) * 4;
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let j = 0; j < step; j++) {
          for (let i = 0; i < step; i++) {
            const row = PAD * MODEL_SCALE + y * step + j;
            const column = PAD * MODEL_SCALE + x * step + i;
            sum += result[(c * wide + row) * wide + column]!;
          }
        }
        output.data[to + c] = (sum / (step * step)) * 255;
      }
      output.data[to + 3] = 255;
    }
  }
}

async function runTiles(image: ImageData, scale: 2 | 4, model: Model, report: ReportStage) {
  const output = new ImageData(image.width * scale, image.height * scale);
  const size = TILE[model.backend];
  const side = size + 2 * PAD;
  const tiles = tilesFor(image.width, image.height, size);
  for (const [index, tile] of tiles.entries()) {
    report(index / tiles.length, 'Adding detail');
    const outputs = await model.run(readTile(image, tile, side), [1, 3, side, side]);
    writeTile(output, tile, Object.values(outputs)[0]!, side, scale);
    await letPageRespond();
  }
  return output;
}

export async function enlarge(
  image: ImageData,
  scale: 2 | 4,
  maxMegapixels: number,
  report: ReportStage,
): Promise<ImageData> {
  const megapixels = (image.width * image.height) / 1e6;
  if (megapixels * scale * scale > maxMegapixels) throw new ToolError('too-large-to-enlarge');
  const attempt = async (backend: 'cpu' | 'gpu') => {
    if (megapixels > MAX_INPUT_MEGAPIXELS[backend]) throw new ToolError('too-large-to-enlarge');
    return runTiles(image, scale, await loadModel('enlarge', report, backend), report);
  };
  const output = (await hasGpu())
    ? await attempt('gpu').catch((error: unknown) => {
        // Drivers fail in many ways, and the processor may still manage it.
        if (error instanceof ToolError) throw error;
        return attempt('cpu');
      })
    : await attempt('cpu');

  if (hasTransparency(image)) {
    const smooth = await resizeImage(image, output.width, output.height);
    for (let i = 3; i < output.data.length; i += 4) output.data[i] = smooth.data[i]!;
  }
  return output;
}
