/** Pixels as three planes of red, green and blue, or blue, green and red, scaled for a model. */
export function toPlanes(
  { data, width, height }: ImageData,
  scale: (value: number, channel: number) => number,
  order: readonly [number, number, number] = [0, 1, 2],
): Float32Array {
  const size = width * height;
  const planes = new Float32Array(size * 3);
  order.forEach((channel, c) => {
    const table = Float32Array.from({ length: 256 }, (_, value) => scale(value, channel));
    for (let i = 0; i < size; i++) planes[c * size + i] = table[data[i * 4 + channel]!]!;
  });
  return planes;
}
