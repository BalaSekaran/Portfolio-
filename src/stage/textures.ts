import * as THREE from 'three';

export const SANS = '"Bricolage Grotesque Variable", "Bricolage Grotesque", system-ui, sans-serif';
export const MONO = '"DM Mono", ui-monospace, monospace';

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d')! };
}

function toTexture(c: HTMLCanvasElement, aniso = 4) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

/** Light floor tiles with thin joints. */
export function floorTexture() {
  const { c, ctx } = canvas(512, 512);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 512);
  const g = ctx.createRadialGradient(256, 256, 40, 256, 256, 360);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.035)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(20,24,32,0.16)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 509, 509);
  const t = toTexture(c, 8);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** A word painted on the floor. */
export function floorWordTexture(text: string) {
  const { c, ctx } = canvas(2048, 400);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = 330;
  ctx.font = `800 ${size}px ${SANS}`;
  while (ctx.measureText(text).width > 1960 && size > 120) {
    size -= 10;
    ctx.font = `800 ${size}px ${SANS}`;
  }
  ctx.fillText(text, 1024, 214);
  return toTexture(c, 8);
}

/** A rounded label for the floating skill tags. */
export function tagTexture(label: string, active: boolean) {
  const pad = 34;
  const h = 96;
  const probe = canvas(10, 10).ctx;
  probe.font = `500 42px ${SANS}`;
  const w = Math.ceil(probe.measureText(label).width) + pad * 2 + (active ? 40 : 0);
  const { c, ctx } = canvas(w, h);
  ctx.fillStyle = active ? '#587bff' : 'rgba(250,249,246,0.94)';
  ctx.beginPath();
  ctx.roundRect(2, 2, w - 4, h - 4, (h - 4) / 2);
  ctx.fill();
  if (!active) {
    ctx.strokeStyle = 'rgba(8,9,11,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pad + 6, h / 2, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = active ? '#ffffff' : '#17191d';
  ctx.font = `500 42px ${SANS}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(label, pad + (active ? 40 : 0), h / 2 + 2);
  return { tex: toTexture(c), aspect: w / h };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines = 6) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      y += lh;
      line = w;
      if (++lines >= maxLines) return y;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lh;
}

/** The standing boards in the experience hall. */
export function panelTexture(p: { kicker: string; title: string; sub: string; word: string; dark?: boolean }) {
  const W = 1024;
  const H = 1536;
  const { c, ctx } = canvas(W, H);
  const dark = !!p.dark;
  ctx.fillStyle = dark ? '#15171c' : '#e7e6e1';
  ctx.fillRect(0, 0, W, H);
  // inner frame
  ctx.strokeStyle = dark ? 'rgba(234,233,228,0.14)' : 'rgba(8,9,11,0.12)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  ctx.fillStyle = dark ? '#a8adb7' : '#4b5059';
  ctx.font = `400 40px ${MONO}`;
  ctx.fillText(p.kicker, 92, 150);
  ctx.fillStyle = '#587bff';
  ctx.fillRect(92, 182, 56, 6);

  ctx.fillStyle = dark ? '#eae9e4' : '#08090b';
  ctx.font = `600 112px ${SANS}`;
  const after = wrap(ctx, p.title, 92, 330, W - 184, 118, 3);

  ctx.fillStyle = dark ? '#a8adb7' : '#4b5059';
  ctx.font = `400 46px ${SANS}`;
  wrap(ctx, p.sub, 92, after + 20, W - 184, 62, 3);

  // dotted field
  ctx.fillStyle = dark ? 'rgba(234,233,228,0.22)' : 'rgba(8,9,11,0.2)';
  for (let y = 0; y < 7; y++) for (let x = 0; x < 13; x++) ctx.fillRect(96 + x * 64, 820 + y * 56, 6, 6);
  ctx.fillStyle = '#587bff';
  ctx.beginPath();
  ctx.arc(96 + 7 * 64 + 3, 820 + 3 * 56 + 3, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = dark ? 'rgba(234,233,228,0.12)' : 'rgba(8,9,11,0.1)';
  ctx.font = `800 300px ${SANS}`;
  ctx.fillText(p.word, 70, H - 110);
  return toTexture(c, 8);
}

/** Soft round glow, for the guide light and halos. */
export function glowTexture(rgb: string) {
  const { c, ctx } = canvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(0.25, `rgba(${rgb},0.45)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return toTexture(c);
}
