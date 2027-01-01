import * as THREE from 'three';

export type PlaneScheme = 'sunburst' | 'cheat' | 'warbird' | 'camo' | 'jet' | 'demo' | 'bush' | 'bolt' | 'glider' | 'airliner' | 'solid';
export interface Livery {
  scheme: PlaneScheme;
  base: string; trim: string; accent: string;
  /** Underside colour, defaults to base. */
  belly?: string;
  nose?: string; tail?: string;
  number?: string;
  stars?: boolean; stripes?: boolean; checker?: boolean;
}

type Ctx = CanvasRenderingContext2D;
const FONT = '"Anybody Variable", "Arial Black", sans-serif';

const canvas = (w: number, h: number): [HTMLCanvasElement, Ctx] => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
};
const tex = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** Seeded so the same product always gets the same camouflage. */
const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

function star(g: Ctx, x: number, y: number, r: number, sx = 1) {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  g.fillStyle = '#1d2f5e'; g.fillRect(-r * 2.05, -r * 0.42, r * 4.1, r * 0.84);
  g.beginPath(); g.arc(0, 0, r * 1.12, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.fillRect(-r * 1.92, -r * 0.3, r * 3.84, r * 0.6);
  g.fillStyle = '#1d2f5e'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.38 : r * 0.96; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  g.fill(); g.restore();
}

function camo(g: Ctx, w: number, h: number, colors: string[], seed: number, size: number) {
  const r = rng(seed);
  for (let i = 0; i < 46; i++) {
    g.fillStyle = colors[i % colors.length];
    const x = r() * w, y = r() * h; g.beginPath();
    const n = 9, pts = Array.from({ length: n }, (_, k) => { const a = (k / n) * 6.283, q = size * (0.5 + r() * 0.8); return [x + Math.cos(a) * q * 1.5, y + Math.sin(a) * q]; });
    pts.forEach((p, k) => { const q = pts[(k + 1) % n]; const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; k ? g.quadraticCurveTo(p[0], p[1], m[0], m[1]) : g.moveTo(m[0], m[1]); });
    g.quadraticCurveTo(pts[0][0], pts[0][1], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
    g.fill();
  }
}

function checks(g: Ctx, x: number, y: number, w: number, h: number, nx: number, ny: number, a: string, b: string) {
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(x + (i * w) / nx, y + (j * h) / ny, w / nx + 1, h / ny + 1);
  }
}

/** Fuselage skin. Helpers place marks by u (nose 0..tail 1) and e (elevation, -1 belly .. 0 mid-side .. 1 spine). */
export function bodyTexture(l: Livery): THREE.CanvasTexture {
  const W = 2048, H = 1024, [c, g] = canvas(W, H);
  const P = (side: 1 | -1, u: number, e: number): [number, number] => {
    const th = side > 0 ? e * 90 : 180 - e * 90;
    return [u * W, (1 - (((th % 360) + 360) % 360) / 360) * H];
  };
  const poly = (color: string, pts: [number, number][]) => {
    g.fillStyle = color;
    for (const side of [1, -1] as const) {
      // Draw twice, offset by a full turn, so shapes that cross the belly seam stay whole.
      for (const off of [0, H, -H]) {
        g.beginPath();
        pts.forEach(([u, e], i) => { const th = side > 0 ? e * 90 : 180 - e * 90, y = (1 - th / 360) * H + off; i ? g.lineTo(u * W, y) : g.moveTo(u * W, y); });
        g.fill();
      }
    }
  };
  const band = (color: string, a: number, b: number) => { g.fillStyle = color; g.fillRect(a * W, 0, (b - a) * W, H); };
  const sides = (fn: () => void, u: number, e: number) => {
    for (const side of [1, -1] as const) {
      const [x, y] = P(side, u, e); g.save(); g.translate(x, y); side > 0 ? g.scale(-1, 1) : g.scale(1, -1); fn(); g.restore();
      if (side > 0 && e <= 0.05) { g.save(); g.translate(x, y - H + 0); g.scale(-1, 1); fn(); g.restore(); }
    }
  };
  const text = (s: string, u: number, e: number, px: number, color: string, stretch = 1.25) =>
    sides(() => { g.scale(stretch, 1); g.font = `900 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, 0, 0); }, u, e);

  g.fillStyle = l.base; g.fillRect(0, 0, W, H);
  const belly = l.belly ?? l.base;
  switch (l.scheme) {
    case 'sunburst':
      poly(l.trim, [[0, -1], [0, 0.55], [0.2, 0.3], [0.5, -0.05], [1, -0.1], [1, -1]]);
      poly(l.accent, [[0, 0.55], [0.2, 0.3], [0.5, -0.05], [1, -0.1], [1, 0.02], [0.5, 0.1], [0.22, 0.46], [0, 0.72]]);
      break;
    case 'cheat':
      poly(belly === l.base ? l.trim : belly, [[0, -1], [0, 0.05], [0.25, -0.12], [0.6, -0.2], [1, 0.25], [1, -1]]);
      poly(l.accent, [[0, 0.05], [0.25, -0.12], [0.6, -0.2], [1, 0.25], [1, 0.42], [0.6, -0.06], [0.25, 0.02], [0, 0.18]]);
      break;
    case 'bush':
      poly(l.trim, [[0, -1], [0, 0.4], [0.16, 0.35], [0.34, -0.1], [0.7, -0.1], [1, 0.6], [1, -1]]);
      poly(l.accent, [[0, 0.4], [0.16, 0.35], [0.34, -0.1], [0.7, -0.1], [1, 0.6], [1, 0.78], [0.7, 0.06], [0.36, 0.06], [0.18, 0.5], [0, 0.54]]);
      break;
    case 'bolt':
      poly(l.trim, [[0.02, 0.12], [0.3, 0.06], [0.28, -0.05], [0.62, -0.02], [0.6, -0.12], [0.98, 0.02], [0.64, 0.08], [0.655, 0.0], [0.33, 0.14], [0.335, 0.2], [0.02, 0.26]]);
      break;
    case 'warbird':
      if (l.belly) poly(l.belly, [[0, -1], [0, -0.28], [0.5, -0.22], [1, -0.05], [1, -1]]);
      break;
    case 'camo':
      camo(g, W, H, [l.trim, l.base], 77, 95);
      if (l.belly) poly(l.belly, [[0, -1], [0, -0.3], [0.5, -0.22], [1, -0.1], [1, -1]]);
      break;
    case 'jet':
      poly(l.trim, [[0, 1], [0, 0.45], [0.3, 0.4], [0.55, 0.25], [1, 0.3], [1, 1]]);
      if (l.belly) poly(l.belly, [[0, -1], [0, -0.3], [1, -0.2], [1, -1]]);
      break;
    case 'demo':
      poly(l.trim, [[0, -1], [0, 0.0], [0.3, -0.15], [0.62, 0.1], [1, 0.9], [1, -1]]);
      poly(l.accent, [[0, 0.0], [0.3, -0.15], [0.62, 0.1], [1, 0.9], [1, 1], [0.86, 1], [0.6, 0.28], [0.3, 0.0], [0, 0.14]]);
      break;
    case 'glider': band(l.trim, 0, 0.1); band(l.accent, 0.1, 0.116); break;
    case 'airliner':
      poly(l.trim, [[0, -1], [0, -0.3], [0.7, -0.3], [1, 0.4], [1, -1]]);
      poly(l.accent, [[0, -0.3], [0.7, -0.3], [1, 0.4], [1, 0.56], [0.7, -0.2], [0, -0.22]]);
      g.fillStyle = '#26324a';
      for (let u = 0.16; u < 0.8; u += 0.0125) for (const s of [1, -1] as const) { const [x, y] = P(s, u, 0.2); g.beginPath(); g.roundRect(x - 5, y - 9, 10, 18, 4); g.fill(); }
      break;
  }
  if (l.nose) band(l.nose, 0, 0.13);
  if (l.checker) checks(g, 0.035 * W, 0, 0.1 * W, H, 6, 24, l.trim, '#fff');
  if (l.tail) band(l.tail, 0.84, 1);
  if (l.stripes) for (let i = 0; i < 5; i++) band(i % 2 ? '#fff' : '#15171b', 0.66 + i * 0.018, 0.66 + (i + 1) * 0.018);
  if (l.stars) sides(() => star(g, 0, 0, 36, 1.15), 0.6, 0.02);
  if (l.number) text(l.number, l.stars ? 0.74 : 0.66, 0.12, 74, l.scheme === 'warbird' || l.scheme === 'camo' ? '#15171b' : l.accent === l.base ? l.trim : '#fff');

  // Panel lines: a faint drafting of hatches so large flat areas still read as a model.
  g.strokeStyle = 'rgba(10,20,40,.16)'; g.lineWidth = 2;
  for (const u of [0.13, 0.27, 0.43, 0.57, 0.72, 0.86]) { g.beginPath(); g.moveTo(u * W, 0); g.lineTo(u * W, H); g.stroke(); }
  return tex(c);
}

/** Wing, tailplane or fin skin. x = left tip to right tip. Top surface is the lower half of the canvas. */
export function wingTexture(l: Livery, kind: 'wing' | 'tail' | 'fin'): THREE.CanvasTexture {
  const W = kind === 'wing' ? 2048 : 1024, H = kind === 'wing' ? 1024 : 512, [c, g] = canvas(W, H);
  const Q = (top: boolean, t: number, x: number): [number, number] => [((t + 1) / 2) * W, top ? (1 - x * 0.5) * H : x * 0.5 * H];
  const poly = (color: string, top: boolean, pts: [number, number][]) => {
    for (const s of [1, -1]) { g.fillStyle = color; g.beginPath(); pts.forEach(([t, x], i) => { const p = Q(top, t * s, x); i ? g.lineTo(...p) : g.moveTo(...p); }); g.fill(); }
  };
  const both = (color: string, pts: [number, number][]) => { poly(color, true, pts); poly(color, false, pts); };
  const rect = (color: string, a: number, b: number, x0 = 0, x1 = 1) => both(color, [[a, x0], [b, x0], [b, x1], [a, x1]]);

  g.fillStyle = l.base; g.fillRect(0, 0, W, H);
  if (l.belly) { g.fillStyle = l.belly; g.fillRect(0, 0, W, H / 2); }
  const surf = kind === 'fin' && l.tail ? l.tail : null;
  switch (l.scheme) {
    case 'sunburst': {
      const rays = kind === 'wing' ? 5 : 3;
      for (let i = 0; i < rays; i++) {
        const a0 = (i / rays) * 1.15, a1 = ((i + 0.5) / rays) * 1.15;
        poly(l.trim, true, [[0, 0.25], [a0, 1], [a1, 1]]); poly(l.trim, true, [[0, 0.25], [1, 1 - a0 * 1.1], [1, 1 - a1 * 1.1]]);
      }
      if (kind === 'wing') checks(g, 0, 0, W, H / 2, 24, 4, l.trim, '#fff');
      rect(l.accent, 0, 1, 0, 0.07);
      break;
    }
    case 'cheat': rect(l.trim, 0.8, 1); rect(l.accent, 0.765, 0.8); break;
    case 'bush': both(l.trim, [[0.62, 0], [1, 0], [1, 1], [0.78, 1]]); both(l.accent, [[0.57, 0], [0.62, 0], [0.78, 1], [0.73, 1]]); break;
    case 'bolt': if (kind === 'wing') rect(l.trim, 0, 1, 0, 0.05); break;
    case 'camo': { g.save(); g.beginPath(); g.rect(0, H / 2, W, H / 2); g.clip(); camo(g, W, H, [l.trim, l.base], 31, kind === 'wing' ? 110 : 60); g.restore(); break; }
    case 'jet': both(l.trim, [[0, 0.1], [0.7, 0.3], [0.95, 0.5], [0.95, 0.75], [0, 0.8]]); break;
    case 'demo': both(l.trim, [[0.35, 0], [1, 0], [1, 1], [0.7, 1]]); both(l.accent, [[0.26, 0], [0.35, 0], [0.7, 1], [0.6, 1]]); break;
    case 'glider': rect(l.trim, 0.82, 1); rect(l.accent, 0.79, 0.82); break;
    case 'airliner': rect(l.trim, 0.9, 1); break;
    case 'warbird': if (l.nose && kind !== 'fin') rect(l.nose, 0.9, 1); break;
  }
  if (kind === 'wing' && l.stripes) for (let i = 0; i < 5; i++) rect(i % 2 ? '#fff' : '#15171b', 0.2 + i * 0.045, 0.245 + i * 0.045);
  if (kind === 'wing' && l.stars) { const [x, y] = Q(true, -0.66, 0.42); star(g, x, y, 62, 0.62); const [x2, y2] = Q(false, 0.66, 0.42); star(g, x2, y2, 62, 0.62); }
  if (surf) { g.fillStyle = surf; g.fillRect(0, 0, W, H); }
  if (kind === 'fin' && l.checker) checks(g, W / 2, 0, W / 2, H, 8, 16, l.trim, '#fff');
  // Hinge and rib lines.
  g.strokeStyle = 'rgba(10,20,40,.2)'; g.lineWidth = 2;
  for (const top of [true, false]) { g.beginPath(); g.moveTo(...Q(top, -1, 0.74)); g.lineTo(...Q(top, 1, 0.74)); g.stroke(); }
  g.strokeStyle = 'rgba(10,20,40,.08)';
  for (let t = -0.9; t < 1; t += 0.15) for (const top of [true, false]) { g.beginPath(); g.moveTo(...Q(top, t, 0)); g.lineTo(...Q(top, t, 1)); g.stroke(); }
  return tex(c);
}
