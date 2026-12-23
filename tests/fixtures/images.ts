import { crc32, deflateSync } from 'node:zlib';

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

/** A synthetic, photo-like PNG: smooth colours plus repeatable grain. */
export function makePng(width: number, height: number): Buffer {
  const rows = Buffer.alloc(height * (1 + width * 3));
  let seed = 1;
  let at = 0;
  for (let y = 0; y < height; y++) {
    at++; // Filter type 0.
    for (let x = 0; x < width; x++) {
      seed = (seed * 16807) % 2147483647;
      const grain = (seed % 25) - 12;
      rows[at++] = 128 + 90 * Math.sin(x / 37) + grain;
      rows[at++] = 128 + 90 * Math.cos(y / 53) + grain;
      rows[at++] = 128 + 90 * Math.sin((x + y) / 71) + grain;
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows, { level: 1 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

export const pngFile = (name: string, width: number, height: number) => ({
  name,
  mimeType: 'image/png',
  buffer: makePng(width, height),
});
