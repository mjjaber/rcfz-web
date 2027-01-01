import * as THREE from 'three';

/** One cross-section of a body. `z` runs nose (0) to tail (1). `n` is the superellipse exponent: 2 = oval, 5 = boxy. */
export interface Section { z: number; w: number; h: number; y?: number; n?: number }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (p0: number, p1: number, p2: number, p3: number, t: number) => {
  // Monotone-ish cubic: limits overshoot so noses and tails never balloon.
  const m = (a: number, b: number, c: number) => ((b - a) * (c - b) <= 0 ? 0 : (c - a) / 2);
  const m1 = m(p0, p1, p2), m2 = m(p1, p2, p3);
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2;
};

export function sectionAt(s: Section[], z: number): Required<Section> {
  let i = 0;
  while (i < s.length - 2 && z > s[i + 1].z) i++;
  const a = s[i], b = s[i + 1], p = s[Math.max(0, i - 1)], q = s[Math.min(s.length - 1, i + 2)];
  const t = THREE.MathUtils.clamp((z - a.z) / (b.z - a.z || 1), 0, 1);
  return {
    z,
    w: Math.max(0.0005, smooth(p.w, a.w, b.w, q.w, t)),
    h: Math.max(0.0005, smooth(p.h, a.h, b.h, q.h, t)),
    y: smooth(p.y ?? 0, a.y ?? 0, b.y ?? 0, q.y ?? 0, t),
    n: lerp(a.n ?? 2, b.n ?? 2, t),
  };
}

/** Skin a body through its sections. u = nose to tail, v = angle from the right side over the top. */
export function loftBody(s: Section[], length: number, rings = 72, segs = 40): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const z0 = s[0].z, z1 = s[s.length - 1].z;
  for (let i = 0; i <= rings; i++) {
    // Bunch rings toward both ends, where the curvature is.
    const f = i / rings, e = 0.5 - 0.5 * Math.cos(Math.PI * f), k = lerp(f, e, 0.6);
    const z = lerp(z0, z1, k), c = sectionAt(s, z);
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), p = 2 / c.n;
      pos.push(
        Math.sign(ca) * Math.pow(Math.abs(ca), p) * c.w * 0.5 * length,
        (c.y + Math.sign(sa) * Math.pow(Math.abs(sa), p) * c.h * 0.5) * length,
        (z - 0.5) * length,
      );
      uv.push(z, j / segs);
    }
  }
  const row = segs + 1;
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  weldSeam(g, rings, segs);
  return g;
}

/** Average the normals on the v=0 / v=1 seam so no line shows down the side. */
function weldSeam(g: THREE.BufferGeometry, rings: number, segs: number) {
  const n = g.attributes.normal, row = segs + 1, v = new THREE.Vector3();
  for (let i = 0; i <= rings; i++) {
    const a = i * row, b = a + segs;
    v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
}

/** A station along a flying surface. `t` 0 = root, 1 = tip. Lengths in model units. */
export interface Station { t: number; chord: number; le: number; y?: number; th?: number }
export interface Surface {
  half: number; stations: Station[];
  /** Fraction of the half-span that rounds off at the tip. */
  round?: number;
  /** Mirror to both sides (wing, tailplane) or one side only (fin). */
  both?: boolean;
}

export function stationAt(s: Surface, t: number) {
  const a = Math.abs(t), st = s.stations;
  let i = 0;
  while (i < st.length - 2 && a > st[i + 1].t) i++;
  const p = st[i], q = st[i + 1], k = THREE.MathUtils.clamp((a - p.t) / (q.t - p.t || 1), 0, 1);
  let chord = lerp(p.chord, q.chord, k), le = lerp(p.le, q.le, k), th = lerp(p.th ?? 0.12, q.th ?? 0.12, k);
  const y = lerp(p.y ?? 0, q.y ?? 0, k), r = s.round ?? 0.06;
  if (r > 0 && a > 1 - r) {
    const e = Math.sqrt(Math.max(0, 1 - ((a - (1 - r)) / r) ** 2)), f = lerp(0.3, 1, e);
    le += chord * (1 - f) * 0.45; chord *= f; th *= lerp(0.15, 1, e);
  }
  return { chord, le, y, th };
}

/** NACA-style half thickness, closed at the trailing edge. */
const foil = (x: number) => 5 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);

export interface Cut { t0: number; t1: number; c: number }

/**
 * Skin a wing between span fractions, and chord fractions c0..c1.
 * u = left tip (0) to right tip (1). v 0..0.5 = top from leading to trailing edge, 0.5..1 = bottom back again.
 */
export function loftSurface(s: Surface, o: { from?: number; to?: number; c0?: number; c1?: number; cuts?: Cut[]; steps?: number } = {}) {
  const from = o.from ?? (s.both === false ? 0 : -1), to = o.to ?? 1, c0 = o.c0 ?? 0, c1 = o.c1 ?? 1, steps = o.steps ?? 40;
  const ts: { t: number; end: number }[] = [];
  const endAt = (t: number) => { for (const c of o.cuts ?? []) if (Math.abs(t) > c.t0 && Math.abs(t) < c.t1) return c.c; return c1; };
  const marks = new Set<number>([from, to]);
  for (let i = 0; i <= steps; i++) marks.add(lerp(from, to, i / steps));
  for (const st of s.stations) { marks.add(st.t); marks.add(-st.t); }
  const r = s.round ?? 0.06;
  for (let i = 0; i <= 8; i++) { const a = 1 - r + r * Math.sin((i / 8) * Math.PI / 2); marks.add(a); marks.add(-a); }
  for (const c of o.cuts ?? []) for (const t of [c.t0, c.t1]) for (const d of [-1e-4, 1e-4]) { marks.add(t + d); marks.add(-t + d); }
  [...marks].filter(t => t >= from - 1e-6 && t <= to + 1e-6).sort((a, b) => a - b).forEach(t => ts.push({ t, end: endAt(t) }));

  const N = 14, pos: number[] = [], uv: number[] = [], idx: number[] = [], row = (N + 1) * 2;
  for (const { t, end } of ts) {
    const q = stationAt(s, t), X = t * s.half;
    for (const top of [true, false]) for (let i = 0; i <= N; i++) {
      const k = top ? i / N : 1 - i / N;
      const x = lerp(c0, end, c0 === 0 ? 1 - Math.cos((k * Math.PI) / 2) : k);
      const yy = foil(Math.max(0, Math.min(1, x))) * q.th * q.chord;
      pos.push(X, q.y + (top ? yy * 1.15 : -yy * 0.85), q.le + x * q.chord);
      uv.push((t + 1) / 2, top ? x * 0.5 : 1 - x * 0.5);
    }
  }
  for (let i = 0; i < ts.length - 1; i++) for (let j = 0; j < row - 1; j++) {
    const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  // Close the open ends and the front of cut-out control surfaces.
  for (const i of [0, ts.length - 1]) for (let j = 0; j < N; j++) {
    const a = i * row + j, b = a + 1, c = i * row + row - 1 - j, d = c - 1;
    if (i === 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  if (c0 > 0) for (let i = 0; i < ts.length - 1; i++) {
    const a = i * row, b = a + row, c = a + row - 1, d = b + row - 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A hinged control surface: a group whose local X axis is the hinge line, so `rotation.x` deflects it. */
export function hinged(s: Surface, t0: number, t1: number, c: number, mat: THREE.Material) {
  const a = stationAt(s, t0), b = stationAt(s, t1);
  const A = new THREE.Vector3(t0 * s.half, a.y, a.le + c * a.chord), B = new THREE.Vector3(t1 * s.half, b.y, b.le + c * b.chord);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), B.clone().sub(A).normalize());
  const g = loftSurface(s, { from: t0, to: t1, c0: c, steps: 4 });
  g.applyMatrix4(new THREE.Matrix4().compose(A, q, new THREE.Vector3(1, 1, 1)).invert());
  const outer = new THREE.Group(), inner = new THREE.Group();
  outer.position.copy(A); outer.quaternion.copy(q);
  inner.add(new THREE.Mesh(g, mat)); outer.add(inner);
  return { outer, hinge: inner };
}
