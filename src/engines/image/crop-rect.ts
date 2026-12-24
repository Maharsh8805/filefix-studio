import type { Size } from './dimensions';
import type { Rect } from './types';

export type Corner = 'nw' | 'ne' | 'sw' | 'se';

const MIN_SIDE = 16;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** The largest centred area with the given width-to-height ratio, or the whole image. */
export function centredRect(image: Size, ratio: number | null): Rect {
  if (!ratio) return { x: 0, y: 0, ...image };
  const width = Math.min(image.width, image.height * ratio);
  const height = width / ratio;
  return { x: (image.width - width) / 2, y: (image.height - height) / 2, width, height };
}

/** Drops a crop made for a different shape, so the caller starts again from the centre. */
export function cropAtRatio(crop: Rect | null, ratio: number | null): Rect | null {
  if (!crop || !ratio) return crop;
  return Math.abs(crop.width / crop.height / ratio - 1) < 0.01 ? crop : null;
}

export function moveRect(rect: Rect, dx: number, dy: number, image: Size): Rect {
  return {
    ...rect,
    x: clamp(rect.x + dx, 0, image.width - rect.width),
    y: clamp(rect.y + dy, 0, image.height - rect.height),
  };
}

/** Moves one corner while the opposite corner stays where it is. */
export function dragCorner(
  rect: Rect,
  corner: Corner,
  dx: number,
  dy: number,
  image: Size,
  ratio: number | null,
): Rect {
  const west = corner === 'nw' || corner === 'sw';
  const north = corner === 'nw' || corner === 'ne';
  const anchorX = west ? rect.x + rect.width : rect.x;
  const anchorY = north ? rect.y + rect.height : rect.y;
  const roomX = west ? anchorX : image.width - anchorX;
  const roomY = north ? anchorY : image.height - anchorY;

  let width = clamp(rect.width + (west ? -dx : dx), Math.min(MIN_SIDE, roomX), roomX);
  let height = clamp(rect.height + (north ? -dy : dy), Math.min(MIN_SIDE, roomY), roomY);
  if (ratio) {
    width = Math.min(Math.max(width, height * ratio), roomX, roomY * ratio);
    height = width / ratio;
  }
  return {
    x: west ? anchorX - width : anchorX,
    y: north ? anchorY - height : anchorY,
    width,
    height,
  };
}

/** Applies a typed value, keeping the area inside the image and at the chosen ratio. */
export function editRect(
  rect: Rect,
  side: keyof Rect,
  value: number,
  image: Size,
  ratio: number | null,
): Rect {
  if (side === 'x') return moveRect(rect, value - rect.x, 0, image);
  if (side === 'y') return moveRect(rect, 0, value - rect.y, image);
  const dx = side === 'width' ? value - rect.width : 0;
  const dy = side === 'height' ? value - rect.height : 0;
  if (!ratio) return dragCorner(rect, 'se', dx, dy, image, null);
  const wanted = side === 'width' ? value : value * ratio;
  const width = clamp(wanted, 1, Math.min(image.width - rect.x, (image.height - rect.y) * ratio));
  return { ...rect, width, height: width / ratio };
}
