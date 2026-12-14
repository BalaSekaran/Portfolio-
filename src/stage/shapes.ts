import * as THREE from 'three';

// Hand-drawn block letters for the entrance wordmark. Units: cap height 10.
// Only the glyphs the wordmark needs (B, A, L) are drawn.

function letterB() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(5.6, 0);
  s.bezierCurveTo(7.9, 0, 8.8, 1.3, 8.8, 2.85);
  s.bezierCurveTo(8.8, 4.05, 8.1, 4.9, 7.1, 5.2);
  s.bezierCurveTo(7.9, 5.6, 8.4, 6.4, 8.4, 7.4);
  s.bezierCurveTo(8.4, 9.0, 7.3, 10, 5.3, 10);
  s.lineTo(0, 10);
  s.lineTo(0, 0);

  // Bowls opened up so the sky shows through them, as in the A.
  const low = new THREE.Path();
  low.moveTo(2.75, 1.95);
  low.lineTo(5.25, 1.95);
  low.bezierCurveTo(6.2, 1.95, 6.55, 2.55, 6.55, 3.15);
  low.bezierCurveTo(6.55, 3.75, 6.2, 4.35, 5.25, 4.35);
  low.lineTo(2.75, 4.35);
  low.lineTo(2.75, 1.95);

  const high = new THREE.Path();
  high.moveTo(2.75, 5.9);
  high.lineTo(5.0, 5.9);
  high.bezierCurveTo(5.85, 5.9, 6.15, 6.45, 6.15, 6.95);
  high.bezierCurveTo(6.15, 7.5, 5.85, 8.05, 5.0, 8.05);
  high.lineTo(2.75, 8.05);
  high.lineTo(2.75, 5.9);

  s.holes.push(low, high);
  return { shape: s, width: 8.8 };
}

function letterA() {
  // Legs run at one slope (0.38) inside and out, so the strokes stay even and
  // the counter opens wide enough to see the sky through it.
  const k = 0.38;
  const leg = 2.6; // horizontal stroke width
  const barLow = 2.0;
  const barHigh = 3.9;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(leg, 0);
  s.lineTo(leg + k * barLow, barLow);
  s.lineTo(11 - leg - k * barLow, barLow);
  s.lineTo(11 - leg, 0);
  s.lineTo(11, 0);
  s.lineTo(11 - k * 10, 10);
  s.lineTo(k * 10, 10);
  s.lineTo(0, 0);

  const apex = (11 - 2 * leg) / (2 * k); // where the inner edges meet
  const hole = new THREE.Path();
  hole.moveTo(leg + k * barHigh, barHigh);
  hole.lineTo(11 - leg - k * barHigh, barHigh);
  hole.lineTo(5.5, apex);
  hole.lineTo(leg + k * barHigh, barHigh);
  s.holes.push(hole);
  return { shape: s, width: 11 };
}

function letterL() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(7.8, 0);
  s.lineTo(7.8, 2.9);
  s.lineTo(3.25, 2.9);
  s.lineTo(3.25, 10);
  s.lineTo(0, 10);
  s.lineTo(0, 0);
  return { shape: s, width: 7.8 };
}

const GLYPHS: Record<string, () => { shape: THREE.Shape; width: number }> = { B: letterB, A: letterA, L: letterL };

/** Extruded word, origin at its baseline-left. Returns the geometry and its width. */
export function wordGeometry(word: string, depth: number, tracking = 0.7) {
  const geos: THREE.BufferGeometry[] = [];
  let x = 0;
  for (const ch of word) {
    const g = GLYPHS[ch]();
    const geo = new THREE.ExtrudeGeometry(g.shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.35,
      bevelSize: 0.22,
      bevelSegments: 3,
      curveSegments: 18,
    });
    geo.translate(x, 0, 0);
    geos.push(geo);
    x += g.width + tracking;
  }
  return { geos, width: x - tracking };
}

/** A rounded rectangle path centred on x, sitting on y = 0. */
export function roundedRect<T extends THREE.Path>(path: T, w: number, h: number, r: number, y0 = 0): T {
  const x0 = -w / 2;
  path.moveTo(x0 + r, y0);
  path.lineTo(x0 + w - r, y0);
  path.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  path.lineTo(x0 + w, y0 + h - r);
  path.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  path.lineTo(x0 + r, y0 + h);
  path.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
  path.lineTo(x0, y0 + r);
  path.quadraticCurveTo(x0, y0, x0 + r, y0);
  return path;
}

/** A rounded-rectangle ring (a portal). Inner opening is inset by `t` all round. */
export function ringShape(w: number, h: number, r: number, t: number) {
  const outer = roundedRect(new THREE.Shape(), w, h, r);
  const inner = roundedRect(new THREE.Path(), w - 2 * t, h - 2 * t, Math.max(0.2, r - t * 0.6), t);
  outer.holes.push(inner);
  return outer;
}
