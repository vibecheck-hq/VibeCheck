import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const OUTPUTS = [
  { size: 192, path: 'public/icon-192.png' },
  { size: 512, path: 'public/icon-512.png' },
];
const BACKGROUND = [8, 9, 12];
const TEAL = [0, 245, 212];

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data = Buffer.alloc(0)) {
  const name = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, checksum]);
}

function insideRoundedSquare(x, y, left, top, right, bottom, radius) {
  const cx = Math.max(left + radius, Math.min(x, right - radius));
  const cy = Math.max(top + radius, Math.min(y, bottom - radius));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
}

function isVMark(x, y, size) {
  // Two broad diagonal strokes form a centered, geometric V.
  const cx = size / 2;
  const top = size * 0.245;
  const bottom = size * 0.755;
  const halfWidth = size * 0.285;
  const stroke = size * 0.105;
  const leftX = cx - halfWidth + ((x - (cx - halfWidth)) * ((cx - (cx - halfWidth)) / (bottom - top)));
  const rightX = cx + halfWidth - ((x - (cx + halfWidth)) * ((cx + halfWidth - cx) / (bottom - top)));
  const yProgress = (y - top) / (bottom - top);
  const leftCenter = cx - halfWidth + yProgress * halfWidth;
  const rightCenter = cx + halfWidth - yProgress * halfWidth;
  return (y >= top && y <= bottom && (Math.abs(x - leftCenter) <= stroke / 2 || Math.abs(x - rightCenter) <= stroke / 2));
}

function createPng(size) {
  const pixels = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 3 + 1);
    pixels[row] = 0; // PNG filter type 0 (None)
    for (let x = 0; x < size; x += 1) {
      const inside = insideRoundedSquare(x + 0.5, y + 0.5, 0, 0, size, size, size * 0.22);
      const isMark = inside && isVMark(x + 0.5, y + 0.5, size);
      const color = isMark ? TEAL : BACKGROUND;
      const offset = row + 1 + x * 3;
      pixels[offset] = color[0];
      pixels[offset + 1] = color[1];
      pixels[offset + 2] = color[2];
    }
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // truecolor RGB
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels, { level: 9 })),
    chunk('IEND'),
  ]);
}

for (const { size, path } of OUTPUTS) {
  writeFileSync(path, createPng(size));
  console.log(`Generated ${path} (${size}x${size})`);
}
