// Usage: node tools/inspect.mjs <rawDir> <outDir>
// Prints dimensions and writes segmented preview strips with y-rulers for crop planning.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
const [raw, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(raw)) {
  if (f.startsWith('hx-')) continue;
  const p = path.join(raw, f);
  const meta = await sharp(p).metadata();
  console.log(f, meta.width, meta.height, meta.format);
  const W = 900, scale = W / meta.width;
  const segH = Math.round(1600 / scale); // source px per strip
  for (let y = 0, i = 0; y < meta.height; y += segH, i++) {
    const h = Math.min(segH, meta.height - y);
    const img = await sharp(p).extract({ left: 0, top: y, width: meta.width, height: h }).resize(W).png().toBuffer();
    const rh = Math.round(h * scale);
    let marks = '';
    for (let yy = Math.ceil(y / 200) * 200; yy < y + h; yy += 200) {
      const py = Math.round((yy - y) * scale);
      marks += `<line x1="0" x2="40" y1="${py}" y2="${py}" stroke="red" stroke-width="2"/><text x="2" y="${py - 2}" font-size="14" fill="red" font-family="Arial">${yy}</text>`;
    }
    const svg = Buffer.from(`<svg width="${W}" height="${rh}" xmlns="http://www.w3.org/2000/svg">${marks}</svg>`);
    await sharp(img).composite([{ input: svg }]).jpeg({ quality: 70 }).toFile(path.join(out, `${path.parse(f).name}_${i}.jpg`));
  }
}
