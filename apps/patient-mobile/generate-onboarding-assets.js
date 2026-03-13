/**
 * Script to generate gradient PNG assets for onboarding and auth.
 * Creates valid PNG files with colored gradients using Node.js built-in modules.
 * Run with: node generate-onboarding-assets.js
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)]
    : [0, 0, 0];
}

function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);

  const typeBuffer = Buffer.from(type, 'ascii');
  const crcData = Buffer.concat([typeBuffer, data]);

  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcData), 0);

  return Buffer.concat([length, typeBuffer, data, crc]);
}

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

/**
 * Create a PNG with vertical gradient from color1 (top) to color2 (bottom).
 * Optional: drawPixelFn(x, y) can override pixel color (returns [r,g,b] or null to use gradient).
 */
function createGradientPNG(width, height, color1Hex, color2Hex, drawPixelFn = null) {
  const [r1, g1, b1] = hexToRgb(color1Hex);
  const [r2, g2, b2] = hexToRgb(color2Hex);

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;
  ihdrData[9] = 2;
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;

  const ihdr = createChunk('IHDR', ihdrData);

  const rawData = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    const t = y / (height - 1 || 1);
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);

    const offset = y * (1 + width * 3);
    rawData[offset] = 0;

    for (let x = 0; x < width; x++) {
      const px = offset + 1 + x * 3;
      let pr = r, pg = g, pb = b;

      if (drawPixelFn) {
        const override = drawPixelFn(x, y);
        if (override) {
          pr = override[0];
          pg = override[1];
          pb = override[2];
        }
      }

      rawData[px] = pr;
      rawData[px + 1] = pg;
      rawData[px + 2] = pb;
    }
  }

  const compressed = zlib.deflateSync(rawData);
  const idat = createChunk('IDAT', compressed);
  const iend = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

/**
 * Medical cross pattern: vertical bar + horizontal bar (white, semi-transparent via blend)
 * We'll draw white pixels for the cross shape.
 */
function medicalCrossPattern(width, height) {
  const cx = width / 2;
  const cy = height / 2;
  const barWidth = Math.max(4, Math.floor(width * 0.08));
  const barLength = Math.floor(height * 0.35);

  return (x, y) => {
    const dx = Math.abs(x - cx);
    const dy = Math.abs(y - cy);

    const inVertical = dx <= barWidth / 2 && dy <= barLength / 2;
    const inHorizontal = dy <= barWidth / 2 && dx <= barLength / 2;

    if (inVertical || inHorizontal) {
      return [255, 255, 255];
    }
    return null;
  };
}

const assetsDir = path.join(__dirname, 'assets');
if (!fs.existsSync(assetsDir)) {
  fs.mkdirSync(assetsDir, { recursive: true });
}

const assets = [
  {
    name: 'onboarding-1.png',
    w: 400,
    h: 400,
    color1: '#7B68EE',
    color2: '#5B52E8',
    pattern: medicalCrossPattern,
  },
  {
    name: 'onboarding-2.png',
    w: 400,
    h: 400,
    color1: '#4F46E5',
    color2: '#7B68EE',
    pattern: null,
  },
  {
    name: 'onboarding-3.png',
    w: 400,
    h: 400,
    color1: '#DC2626',
    color2: '#6C63FF',
    pattern: null,
  },
  {
    name: 'auth-header.png',
    w: 800,
    h: 300,
    color1: '#7B68EE',
    color2: '#5B52E8',
    pattern: null,
  },
];

for (const asset of assets) {
  const png = createGradientPNG(
    asset.w,
    asset.h,
    asset.color1,
    asset.color2,
    asset.pattern ? asset.pattern(asset.w, asset.h) : null
  );
  const filePath = path.join(assetsDir, asset.name);
  fs.writeFileSync(filePath, png);
  console.log(`Created ${asset.name} (${asset.w}x${asset.h})`);
}

console.log('All onboarding assets generated!');
