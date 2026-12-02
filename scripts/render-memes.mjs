// Rasterise + quantise les illustrations vectorielles plates d'OOPSQR.
// Objectif : des PNG simplissimes (peu de couleurs, aplats) qui restent
// lisibles une fois compresses puis encodes dans un QR code (~2 Ko max).
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const require = createRequire(import.meta.url);
const sharp = require('sharp');

const SIZE = Number(process.argv[2] || 256);

// Palettes expresse : uniquement les teintes reellement utilisees.
const palettes = {
  'meme-rigolade': ['#6A3BE0', '#7B4DFF', '#FFFFFF', '#C6F432', '#2E0F6E'],
  'meme-juge': ['#E9E4FF', '#FFFFFF', '#6A3BE0', '#4A1FA8', '#C6F432', '#2E0F6E'],
  'meme-alerte': ['#6A3BE0', '#FFFFFF', '#C6F432', '#4A1FA8', '#2E0F6E'],
};

const hexToRgb = (hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

const srcDir = path.join(process.cwd(), 'public', 'memes');

for (const [name, palette] of Object.entries(palettes)) {
  const svg = await readFile(path.join(srcDir, `${name}.svg`), 'utf8');

  const rendered = sharp(Buffer.from(svg), { density: 96 }).resize(SIZE, SIZE, { kernel: 'nearest' });
  const { data, info } = await rendered.ensureAlpha(1).raw().toBuffer({ resolveWithObject: true });

  const table = palette.map(hexToRgb);
  const rgb = Buffer.alloc(info.width * info.height * 3);
  for (let i = 0; i < info.width * info.height; i += 1) {
    const o = i * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    let best = 0;
    let bestDelta = Infinity;
    for (let c = 0; c < table.length; c += 1) {
      const dr = r - table[c][0];
      const dg = g - table[c][1];
      const db = b - table[c][2];
      const delta = dr * dr * 2 + dg * dg * 3 + db * db;
      if (delta < bestDelta) {
        bestDelta = delta;
        best = c;
      }
    }
    const t = table[best];
    rgb[i * 3] = t[0];
    rgb[i * 3 + 1] = t[1];
    rgb[i * 3 + 2] = t[2];
  }

  const out = path.join(srcDir, `${name}.png`);
  const info2 = await sharp(rgb, { raw: { width: info.width, height: info.height, channels: 3 } })
    .png({ compressionLevel: 9, palette: true, colors: palette.length, effort: 10 })
    .toFile(out);

  console.log(`${name}.png  ${info.width}x${info.height}  ${palette.length} couleurs  ${(info2.size / 1024).toFixed(2)} Ko`);
}

console.log('done');