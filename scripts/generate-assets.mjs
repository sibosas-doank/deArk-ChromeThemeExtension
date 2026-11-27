import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

/**
 * Pure Node.js PNG encoder & decoder (RGBA, 8-bit) with zero external dependencies.
 */
function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function encodePNG(width, height, getPixel) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter type: None
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = getPixel(x, y, width, height);
      const px = rowStart + 1 + x * 4;
      raw[px] = Math.max(0, Math.min(255, Math.round(r)));
      raw[px + 1] = Math.max(0, Math.min(255, Math.round(g)));
      raw[px + 2] = Math.max(0, Math.min(255, Math.round(b)));
      raw[px + 3] = Math.max(0, Math.min(255, Math.round(a)));
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePNG(filePath) {
  const buf = fs.readFileSync(filePath);
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) {
    if (buf[i] !== sig[i]) throw new Error(`Invalid PNG signature: ${filePath}`);
  }

  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];

  let pos = 8;
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + len;
  }

  if (bitDepth !== 8 || colorType !== 6) {
    throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, colorType=${colorType}) in ${filePath}`);
  }

  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const bpp = 4;
  const stride = width * bpp;
  const rgba = new Uint8Array(width * height * bpp);

  for (let y = 0; y < height; y++) {
    const inRow = y * (stride + 1);
    const filter = inflated[inRow];
    const outRow = y * stride;

    for (let x = 0; x < stride; x++) {
      const rawByte = inflated[inRow + 1 + x];
      const a = x >= bpp ? rgba[outRow + x - bpp] : 0;
      const b = y > 0 ? rgba[outRow - stride + x] : 0;
      const c = x >= bpp && y > 0 ? rgba[outRow - stride + x - bpp] : 0;

      let val = rawByte;
      if (filter === 1) val = (rawByte + a) & 0xff;
      else if (filter === 2) val = (rawByte + b) & 0xff;
      else if (filter === 3) val = (rawByte + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (rawByte + paethPredictor(a, b, c)) & 0xff;
      rgba[outRow + x] = val;
    }
  }

  return { width, height, data: rgba };
}

/**
 * Downsamples an RGBA image using premultiplied-alpha area averaging for crisp edges.
 */
function resizeRGBA(src, targetW, targetH) {
  const out = new Uint8Array(targetW * targetH * 4);
  const scaleX = src.width / targetW;
  const scaleY = src.height / targetH;

  for (let ty = 0; ty < targetH; ty++) {
    const sy0 = Math.floor(ty * scaleY);
    const sy1 = Math.min(src.height, Math.max(sy0 + 1, Math.ceil((ty + 1) * scaleY)));

    for (let tx = 0; tx < targetW; tx++) {
      const sx0 = Math.floor(tx * scaleX);
      const sx1 = Math.min(src.width, Math.max(sx0 + 1, Math.ceil((tx + 1) * scaleX)));

      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;
      let count = 0;

      for (let sy = sy0; sy < sy1; sy++) {
        const rowOffset = sy * src.width * 4;
        for (let sx = sx0; sx < sx1; sx++) {
          const idx = rowOffset + sx * 4;
          const a = src.data[idx + 3] / 255;
          rSum += src.data[idx] * a;
          gSum += src.data[idx + 1] * a;
          bSum += src.data[idx + 2] * a;
          aSum += a;
          count += 1;
        }
      }

      const avgA = aSum / count;
      const outIdx = (ty * targetW + tx) * 4;
      if (avgA > 0) {
        out[outIdx] = Math.min(255, Math.round(rSum / aSum));
        out[outIdx + 1] = Math.min(255, Math.round(gSum / aSum));
        out[outIdx + 2] = Math.min(255, Math.round(bSum / aSum));
        out[outIdx + 3] = Math.min(255, Math.round(avgA * 255));
      }
    }
  }

  return { width: targetW, height: targetH, data: out };
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(c1, c2, t) {
  return [
    lerp(c1[0], c2[0], t),
    lerp(c1[1], c2[1], t),
    lerp(c1[2], c2[2], t),
    255,
  ];
}

function writePng(outPath, buffer) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, buffer);
  console.log(`Generated ${path.relative(rootDir, outPath)} (${buffer.length} bytes)`);
}

// 1. Chrome Theme Frame: subtle sky-cobalt to slate gradient (64x120px, tiles horizontally)
const themeFrameActive = encodePNG(64, 120, (_x, y, _w, h) => {
  const t = y / (h - 1);
  // Top: deep sky cobalt [24, 68, 122] -> Mid: steel blue [42, 74, 112] -> Bottom: obsidian slate [26, 38, 56]
  if (t < 0.5) {
    return lerpColor([24, 68, 122], [44, 76, 114], t / 0.5);
  }
  return lerpColor([44, 76, 114], [24, 34, 48], (t - 0.5) / 0.5);
});

const themeFrameInactive = encodePNG(64, 120, (_x, y, _w, h) => {
  const t = y / (h - 1);
  return lerpColor([38, 54, 76], [24, 30, 40], t);
});

writePng(path.join(rootDir, 'packages/chrome-theme/images/theme_frame.png'), themeFrameActive);
writePng(path.join(rootDir, 'packages/chrome-theme/images/theme_frame_inactive.png'), themeFrameInactive);

// 2. Decode deArk brand logos from /images and emit crisp web-ready 256x256 variants
const logoSources = [
  { src: 'images/Logo Putih.png', out: 'packages/workspace-extension/public/logos/logo-putih.png' },
  { src: 'images/Logo Biru.png', out: 'packages/workspace-extension/public/logos/logo-biru.png' },
  { src: 'images/Logo Hitam.png', out: 'packages/workspace-extension/public/logos/logo-hitam.png' },
];

let decodedWhiteLogo = null;

for (const item of logoSources) {
  const decoded = decodePNG(path.join(rootDir, item.src));
  if (item.src.includes('Putih')) {
    decodedWhiteLogo = decoded;
  }
  const resized = resizeRGBA(decoded, 256, 256);
  const pngBuf = encodePNG(resized.width, resized.height, (x, y) => {
    const idx = (y * resized.width + x) * 4;
    return [
      resized.data[idx],
      resized.data[idx + 1],
      resized.data[idx + 2],
      resized.data[idx + 3],
    ];
  });
  writePng(path.join(rootDir, item.out), pngBuf);
}

// 3. Extension Icons: deArk Logo Putih centered on a frosted deep cobalt-slate rounded tile
// Ensures high contrast on both dark Chrome toolbars and light extension management pages.
function createIcon(size) {
  const logoInset = Math.max(2, Math.round(size * 0.2));
  const logoSize = Math.max(8, size - logoInset * 2);
  const resizedLogo = resizeRGBA(decodedWhiteLogo, logoSize, logoSize);
  const offsetX = Math.floor((size - logoSize) / 2);
  const offsetY = Math.floor((size - logoSize) / 2);

  return encodePNG(size, size, (x, y, w, h) => {
    const nx = (x + 0.5) / w;
    const ny = (y + 0.5) / h;

    // Rounded square SDF
    const half = 0.46;
    const radius = 0.22;
    const dx = Math.abs(nx - 0.5) - (half - radius);
    const dy = Math.abs(ny - 0.5) - (half - radius);
    const outsideDist =
      Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;

    const aa = 1.5 / size;
    if (outsideDist > aa) return [0, 0, 0, 0];
    const outerAlpha = Math.max(0, Math.min(1, (aa - outsideDist) / (2 * aa)));

    // Deep cobalt-to-obsidian frosted backdrop so white logo pops cleanly
    const bg = lerpColor([22, 62, 118], [32, 48, 72], ny);
    let r = bg[0];
    let g = bg[1];
    let b = bg[2];

    // Subtle glass top highlight border
    const borderDist = Math.abs(outsideDist + 0.028);
    if (borderDist < 0.032) {
      const highlight = (1 - borderDist / 0.032) * 0.32 * (1 - ny * 0.45);
      r = lerp(r, 255, highlight);
      g = lerp(g, 255, highlight);
      b = lerp(b, 255, highlight);
    }

    // Composite Logo Putih centered inside the rounded tile
    const lx = x - offsetX;
    const ly = y - offsetY;
    if (lx >= 0 && lx < logoSize && ly >= 0 && ly < logoSize) {
      const idx = (ly * logoSize + lx) * 4;
      const lr = resizedLogo.data[idx];
      const lg = resizedLogo.data[idx + 1];
      const lb = resizedLogo.data[idx + 2];
      const la = resizedLogo.data[idx + 3] / 255;

      if (la > 0) {
        r = lerp(r, lr, la);
        g = lerp(g, lg, la);
        b = lerp(b, lb, la);
      }
    }

    return [r, g, b, Math.round(outerAlpha * 255)];
  });
}

for (const size of [16, 32, 48, 128]) {
  writePng(
    path.join(rootDir, `packages/workspace-extension/public/icons/icon-${size}.png`),
    createIcon(size)
  );
}
