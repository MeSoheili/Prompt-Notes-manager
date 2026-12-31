// Generates extension/icon{16,48,128}.png from a rounded-square + "P" glyph.
// Uses Node's built-in capabilities only (no canvas): writes a minimal PNG encoder.
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}

// Draw glyphs into an RGBA raster with simple per-pixel functions.
function raster(size, draw) {
  const px = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = draw(x + 0.5, y + 0.5, size);
      const i = (y * size + x) * 4;
      px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
    }
  }
  return px;
}

function roundedRectMask(x, y, size) {
  const radius = size * 0.22;
  const inRect = x >= radius && x <= size - radius ? null : null;
  // signed distance to rounded rect
  const rx = radius;
  const qx = Math.abs(x - size / 2) - (size / 2 - rx);
  const qy = Math.abs(y - size / 2) - (size / 2 - rx);
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
  const dist = Math.min(Math.max(qx, qy), 0) + Math.hypot(ox, oy) - rx;
  return dist <= 0;
}

function glyphMask(x, y, size) {
  // "P" shape: vertical bar + bowl, centered
  const u = (x - size * 0.28) / (size * 0.44); // normalize to 0..1 box
  const v = (y - size * 0.2) / (size * 0.6);
  if (u < 0 || u > 1 || v < 0 || v > 1) return false;
  const barW = 0.22;
  // vertical bar
  if (u <= barW) return true;
  // bowl: right of bar, upper 55%
  if (v <= 0.55) {
    const ringR = 0.26;
    const cx = barW + ringR, cy = 0.275;
    const d = Math.hypot((u - cx) / 0.78, (v - cy) / 0.55);
    return d <= ringR && d >= ringR - barW;
  }
  return false;
}

const BG = [2, 132, 199]; // sky-600
const FG = [255, 255, 255];

function drawPixel(x, y, size) {
  if (!roundedRectMask(x, y, size)) return [0, 0, 0, 0];
  const anti = 0.75; // soften glyph edges
  const inside = glyphMask(x, y, size);
  const nearby = inside || glyphMask(x + anti, y) || glyphMask(x - anti, y) || glyphMask(x, y + anti) || glyphMask(x, y - anti);
  if (inside) return [...FG, 255];
  if (nearby) return [FG[0], FG[1], FG[2], 180];
  return [...BG, 255];
}

function encodePng(size, px) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter none
    Buffer.from(px.buffer, y * size * 4, size * 4).copy(raw, y * (size * 4 + 1) + 1);
  }
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

mkdirSync('extension/icons', { recursive: true });
for (const size of [16, 48, 128]) {
  const px = raster(size, drawPixel);
  writeFileSync(`extension/icons/icon${size}.png`, encodePng(size, px));
  console.log(`extension/icons/icon${size}.png written`);
}
