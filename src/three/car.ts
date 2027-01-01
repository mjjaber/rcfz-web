import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export type CarScheme = 'plain' | 'stripe' | 'slash' | 'flame' | 'twotone' | 'race' | 'splatter';
export interface CarLivery { scheme: CarScheme; base: string; trim: string; accent: string; number?: string; rim?: string; cage?: string }
export type CarShapeName = 'crawler' | 'jeep' | 'monster' | 'desert' | 'shortcourse' | 'buggy' | 'street' | 'truggy' | 'rockbuggy' | 'muscle';

interface CarShape {
  wb: number; track: number; tireR: number; tireW: number; ride: number; width: number;
  /** Lower body outline, x nose(0)..tail(1), y up, in body-length units. Arches are cut at the axles. */
  lower: [number, number][]; arch?: number;
  cab?: { pts: [number, number][]; width: number; taper: number; roof?: boolean; glass?: boolean };
  taperTop: number; taperNose: number; taperTail?: number;
  tread: 'lug' | 'bar' | 'slick' | 'pin'; rim: 'beadlock' | 'spoke' | 'dish';
  bumper?: boolean; wing?: [number, number, number]; rack?: boolean; spare?: 'bed' | 'rear'; lights?: boolean; cage?: boolean; flares?: boolean; bed?: [number, number, number]; shocks?: boolean;
}

/** Body length is 1. Axle centres sit at ±wb/2. */
export const CARS: Record<CarShapeName, CarShape> = {
  crawler: { wb: 0.62, track: 0.4, tireR: 0.128, tireW: 0.105, ride: 0.15, width: 0.37, arch: 0.15, taperTop: 0.96, taperNose: 0.95, tread: 'lug', rim: 'beadlock', bumper: true, lights: true, flares: true, spare: 'bed', bed: [0.64, 0.97, 0.115], shocks: true,
    lower: [[0.02, 0.03], [0.02, 0.15], [0.05, 0.185], [0.3, 0.205], [0.34, 0.21], [0.64, 0.21], [0.98, 0.2], [0.98, 0.05], [0.9, 0.03]], cab: { pts: [[0.3, 0.2], [0.385, 0.345], [0.41, 0.355], [0.6, 0.355], [0.625, 0.345], [0.635, 0.2]], width: 0.345, taper: 0.84, roof: true, glass: true } },
  jeep: { wb: 0.63, track: 0.43, tireR: 0.135, tireW: 0.11, ride: 0.15, width: 0.35, arch: 0.155, taperTop: 0.98, taperNose: 0.84, tread: 'lug', rim: 'beadlock', bumper: true, lights: true, flares: true, rack: true, spare: 'rear', shocks: true,
    lower: [[0.03, 0.05], [0.03, 0.185], [0.05, 0.2], [0.36, 0.215], [0.96, 0.215], [0.97, 0.2], [0.97, 0.03], [0.1, 0.03]], cab: { pts: [[0.36, 0.205], [0.415, 0.365], [0.43, 0.375], [0.94, 0.375], [0.955, 0.36], [0.965, 0.205]], width: 0.335, taper: 0.9, roof: true, glass: true } },
  monster: { wb: 0.66, track: 0.56, tireR: 0.17, tireW: 0.15, ride: 0.235, width: 0.37, taperTop: 0.88, taperNose: 0.84, tread: 'bar', rim: 'dish', bumper: true, shocks: true, wing: [0.99, 0.26, 0.32],
    lower: [[0.04, 0.04], [0.03, 0.1], [0.07, 0.145], [0.3, 0.19], [0.66, 0.195], [0.96, 0.185], [0.97, 0.09], [0.9, 0.03]], cab: { pts: [[0.28, 0.18], [0.4, 0.3], [0.43, 0.308], [0.58, 0.306], [0.61, 0.295], [0.7, 0.19]], width: 0.33, taper: 0.76, roof: true, glass: true } },
  desert: { wb: 0.6, track: 0.44, tireR: 0.115, tireW: 0.1, ride: 0.125, width: 0.42, arch: 0.145, taperTop: 0.95, taperNose: 0.86, tread: 'bar', rim: 'beadlock', bumper: true, lights: true, spare: 'bed', bed: [0.62, 0.95, 0.09], shocks: true,
    lower: [[0.01, 0.04], [0.0, 0.1], [0.04, 0.145], [0.28, 0.175], [0.62, 0.185], [0.99, 0.19], [0.99, 0.09], [0.93, 0.03]], cab: { pts: [[0.26, 0.17], [0.37, 0.285], [0.395, 0.293], [0.57, 0.293], [0.6, 0.285], [0.63, 0.18]], width: 0.36, taper: 0.8, roof: true, glass: true } },
  shortcourse: { wb: 0.59, track: 0.47, tireR: 0.1, tireW: 0.09, ride: 0.075, width: 0.52, arch: 0.125, taperTop: 0.93, taperNose: 0.9, tread: 'pin', rim: 'beadlock', bumper: true, lights: true, bed: [0.62, 0.95, 0.07],
    lower: [[0.01, 0.02], [0.0, 0.08], [0.05, 0.135], [0.3, 0.165], [0.62, 0.17], [0.99, 0.17], [1.0, 0.05], [0.97, 0.02]], cab: { pts: [[0.27, 0.16], [0.38, 0.27], [0.41, 0.278], [0.56, 0.276], [0.59, 0.266], [0.64, 0.165]], width: 0.43, taper: 0.78, roof: true, glass: true } },
  buggy: { wb: 0.64, track: 0.5, tireR: 0.108, tireW: 0.085, ride: 0.095, width: 0.2, taperTop: 0.72, taperNose: 0.4, taperTail: 0.72, tread: 'pin', rim: 'dish', shocks: true, wing: [0.98, 0.235, 0.36], bumper: true,
    lower: [[0.03, 0.035], [0.03, 0.06], [0.2, 0.09], [0.4, 0.125], [0.72, 0.12], [0.92, 0.1], [0.94, 0.05], [0.9, 0.03]], cab: { pts: [[0.34, 0.11], [0.45, 0.19], [0.49, 0.198], [0.58, 0.192], [0.76, 0.12]], width: 0.18, taper: 0.66, roof: true, glass: true } },
  street: { wb: 0.57, track: 0.38, tireR: 0.082, tireW: 0.08, ride: 0.028, width: 0.43, arch: 0.094, taperTop: 0.94, taperNose: 0.84, taperTail: 0.93, tread: 'slick', rim: 'spoke', wing: [0.94, 0.232, 0.4],
    lower: [[0.0, 0.018], [0.0, 0.07], [0.05, 0.108], [0.3, 0.145], [0.68, 0.158], [0.98, 0.15], [1.0, 0.1], [0.99, 0.022]], cab: { pts: [[0.28, 0.138], [0.42, 0.232], [0.46, 0.243], [0.58, 0.24], [0.62, 0.232], [0.82, 0.152]], width: 0.37, taper: 0.74, roof: true, glass: true } },
  muscle: { wb: 0.58, track: 0.35, tireR: 0.078, tireW: 0.07, ride: 0.034, width: 0.4, arch: 0.09, taperTop: 0.95, taperNose: 0.93, taperTail: 0.95, tread: 'slick', rim: 'spoke', bumper: true,
    lower: [[0.0, 0.018], [0.0, 0.09], [0.02, 0.122], [0.36, 0.142], [0.7, 0.148], [0.99, 0.14], [1.0, 0.1], [0.99, 0.02]], cab: { pts: [[0.36, 0.136], [0.47, 0.215], [0.5, 0.225], [0.62, 0.222], [0.65, 0.214], [0.8, 0.142]], width: 0.35, taper: 0.78, roof: true, glass: true } },
  truggy: { wb: 0.66, track: 0.56, tireR: 0.135, tireW: 0.12, ride: 0.12, width: 0.27, taperTop: 0.78, taperNose: 0.55, taperTail: 0.85, tread: 'pin', rim: 'dish', shocks: true, wing: [0.98, 0.26, 0.4], bumper: true,
    lower: [[0.04, 0.035], [0.03, 0.08], [0.16, 0.12], [0.36, 0.15], [0.7, 0.15], [0.94, 0.13], [0.95, 0.05], [0.9, 0.03]], cab: { pts: [[0.32, 0.14], [0.44, 0.23], [0.47, 0.238], [0.58, 0.234], [0.74, 0.15]], width: 0.23, taper: 0.7, roof: true, glass: true } },
  rockbuggy: { wb: 0.66, track: 0.5, tireR: 0.145, tireW: 0.115, ride: 0.165, width: 0.26, taperTop: 0.9, taperNose: 0.62, taperTail: 0.8, tread: 'lug', rim: 'beadlock', shocks: true, cage: true, lights: true,
    lower: [[0.08, 0.02], [0.07, 0.08], [0.2, 0.115], [0.42, 0.13], [0.9, 0.12], [0.92, 0.05], [0.84, 0.0], [0.2, 0.0]] },
};

const phys = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.16, metalness: 0, ...o });

/** Corner-cutting: turns a drafted outline into a moulded one. */
function round(p: [number, number][], n: number, k = 0.2): [number, number][] {
  for (let r = 0; r < n; r++) { const o: [number, number][] = [p[0]]; for (let i = 1; i < p.length - 1; i++) { const [a, b, c] = [p[i - 1], p[i], p[i + 1]]; o.push([b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k], [b[0] + (c[0] - b[0]) * k, b[1] + (c[1] - b[1]) * k]); } o.push(p[p.length - 1]); p = o; }
  return p;
}

/** Side outline of the body with wheel arches bitten out of the sill. */
function outline(s: CarShape): THREE.Shape {
  const sh = new THREE.Shape(), p = round(s.lower, 2), top = p.slice(0, -1), last = p[p.length - 1], sill = p[0][1];
  sh.moveTo(...p[0]); for (const q of top.slice(1)) sh.lineTo(...q); sh.lineTo(...last);
  if (s.arch) for (const ax of [0.5 + s.wb / 2, 0.5 - s.wb / 2]) {
    const cy = s.tireR - s.ride, r = s.arch, dy = sill - cy, half = Math.sqrt(Math.max(0.0001, r * r - dy * dy));
    const a0 = Math.atan2(dy, half), a1 = Math.PI - a0; sh.lineTo(ax + half, sill); sh.absarc(ax, cy, r, a0, a1, false);
  }
  sh.closePath(); return sh;
}

/** Extrude a side outline across the car, then pinch it in plan (nose, tail) and in section (tumblehome). */
function shell(shape: THREE.Shape, width: number, bevel: number, f: (x: number, y: number) => number): THREE.BufferGeometry {
  const depth = width - bevel * 2;
  let g: THREE.BufferGeometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelOffset: -bevel * 0.8, bevelSegments: 5, steps: 1, curveSegments: 20 });
  g.translate(0, 0, -depth / 2);
  const p = g.attributes.position, pos: number[] = [], flat: boolean[] = [], face = width / 2 - 1e-4;
  for (let i = 0; i < p.count; i += 3) {
    const t = [0, 1, 2].map(k => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]), cap = t.every(v => Math.abs(v[2]) > face);
    if (cap) {
      // Skip needle triangles the triangulator leaves on the flat sides: they shade as dotted lines.
      const d = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]), area = Math.abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1]));
      if (area / Math.max(d(t[0], t[1]), d(t[1], t[2]), d(t[2], t[0])) < 0.0007) continue;
    }
    flat.push(cap); for (const [x, y, z] of t) pos.push(z * f(x, y), y, x - 0.5);
  }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // The axis swap mirrors the winding; flip it back.
  const a = q.attributes.position.array as Float32Array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; }
  g = toCreasedNormals(q, 0.62); atlas(g, width, flat); return g;
}

/** Texture atlas: left half is the side view, right half the plan view. */
function atlas(g: THREE.BufferGeometry, width: number, flat: boolean[]) {
  const p = g.attributes.position, uv: number[] = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1); C.fromBufferAttribute(p, i + 2);
    n.copy(B).sub(A).cross(C.clone().sub(A)).normalize();
    const side = flat[i / 3] || Math.abs(n.x) > 0.6;
    for (const v of [A, B, C]) side ? uv.push(((v.z + 0.5) * 0.98 + 0.01) * 0.5, v.y / 0.45) : uv.push(0.5 + ((v.z + 0.5) * 0.98 + 0.01) * 0.5, v.x / width * 0.96 + 0.5);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
}

function skin(l: CarLivery, s: CarShape): THREE.CanvasTexture {
  const c = document.createElement('canvas'), W = 2048, H = 1024; c.width = W; c.height = H; const g = c.getContext('2d')!;
  g.fillStyle = l.base; g.fillRect(0, 0, W, H);
  const sx = (u: number) => u * W * 0.5, sy = (y: number) => H - (y / 0.45) * H, tx = (u: number) => W * 0.5 + u * W * 0.5, ty = (x: number) => (0.5 - x) * H;
  const side = (col: string, pts: [number, number][]) => { g.fillStyle = col; g.beginPath(); pts.forEach(([u, y], i) => (i ? g.lineTo(sx(u), sy(y)) : g.moveTo(sx(u), sy(y)))); g.fill(); };
  const top = (col: string, pts: [number, number][]) => { for (const k of [1, -1]) { g.fillStyle = col; g.beginPath(); pts.forEach(([u, x], i) => (i ? g.lineTo(tx(u), ty(x * k)) : g.moveTo(tx(u), ty(x * k)))); g.fill(); } };
  g.save(); g.beginPath(); g.rect(0, 0, W / 2, H); g.clip();
  const hi = Math.max(...s.lower.map(p => p[1])), lo = Math.min(...s.lower.map(p => p[1])), mid = lo + (hi - lo) * 0.52;
  switch (l.scheme) {
    case 'stripe': side(l.trim, [[0, mid - 0.018], [1, mid - 0.018], [1, mid + 0.012], [0, mid + 0.012]]); side(l.accent, [[0, mid - 0.034], [1, mid - 0.034], [1, mid - 0.024], [0, mid - 0.024]]); break;
    case 'twotone': side(l.trim, [[0, -0.1], [1, -0.1], [1, mid], [0, mid]]); side(l.accent, [[0, mid], [1, mid], [1, mid + 0.008], [0, mid + 0.008]]); break;
    case 'slash': side(l.trim, [[0.36, -0.1], [0.62, 0.45], [1, 0.45], [1, -0.1]]); side(l.accent, [[0.3, -0.1], [0.56, 0.45], [0.605, 0.45], [0.345, -0.1]]); break;
    case 'race': side(l.trim, [[0, -0.1], [0, mid], [0.3, mid - 0.01], [0.66, hi], [1, hi + 0.1], [1, -0.1]]); side(l.accent, [[0, mid], [0.3, mid - 0.01], [0.66, hi], [1, hi + 0.1], [0.58, hi + 0.02], [0.28, mid + 0.014], [0, mid + 0.02]]); break;
    case 'flame': g.fillStyle = l.trim; g.beginPath(); g.moveTo(0, sy(-0.1)); g.lineTo(0, sy(0.45)); g.lineTo(sx(0.12), sy(0.45)); for (let i = 0; i < 6; i++) { const y = hi + 0.02 - i * 0.035; g.quadraticCurveTo(sx(0.2), sy(y), sx(0.5 + (i % 2) * 0.16), sy(y - 0.008)); g.quadraticCurveTo(sx(0.28), sy(y - 0.02), sx(0.14), sy(y - 0.03)); } g.lineTo(0, sy(-0.1)); g.fill(); break;
    case 'splatter': { let r = 7; const q = () => ((r = (r * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 90; i++) { g.fillStyle = i % 3 ? l.trim : l.accent; g.beginPath(); g.ellipse(sx(0.35 + q() * 0.7), sy(q() * 0.24), 8 + q() * 46, 4 + q() * 15, -0.5, 0, 7); g.fill(); } break; }
  }
  // Door shut-lines.
  g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 4; g.beginPath(); g.moveTo(sx(0.35), sy(hi)); g.lineTo(sx(0.37), sy(lo + 0.02)); g.moveTo(sx(0.6), sy(hi)); g.lineTo(sx(0.59), sy(lo + 0.02)); g.stroke();
  g.restore();
  if (l.scheme === 'stripe' || l.scheme === 'race') { top(l.trim, [[0, 0.05], [1, 0.05], [1, 0.14], [0, 0.14]]); }
  if (l.scheme === 'slash') top(l.trim, [[0.62, -0.5], [1, -0.5], [1, 0.5], [0.62, 0.5]]);
  if (l.scheme === 'flame') top(l.trim, [[0, 0], [0, 0.5], [0.3, 0.42], [0.14, 0.32], [0.36, 0.22], [0.14, 0.12], [0.4, 0]]);
  if (l.scheme === 'splatter') { let r = 19; const q = () => ((r = (r * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 70; i++) { g.fillStyle = i % 3 ? l.trim : l.accent; g.beginPath(); g.ellipse(tx(0.35 + q() * 0.65), q() * H, 10 + q() * 50, 6 + q() * 26, 0, 0, 7); g.fill(); } }
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 4; g.strokeRect(tx(0.07), ty(0.34), tx(0.27) - tx(0.07), ty(-0.34) - ty(0.34));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function tire(r: number, w: number, tread: CarShape['tread'], rimKind: CarShape['rim'], m: Record<string, THREE.Material>) {
  const g = new THREE.Group(), ri = r * (tread === 'slick' ? 0.7 : 0.56), prof: THREE.Vector2[] = [], core = tread === 'slick' ? r : r * 0.94, h = w / 2;
  const P = (x: number, y: number) => prof.push(new THREE.Vector2(x, y));
  P(ri, -h * 0.86); P(ri + (core - ri) * 0.4, -h * 1.02); P(core * 0.93, -h * 0.98); P(core * 0.985, -h * 0.8); P(core, -h * 0.45); P(core, h * 0.45); P(core * 0.985, h * 0.8); P(core * 0.93, h * 0.98); P(ri + (core - ri) * 0.4, h * 1.02); P(ri, h * 0.86);
  const t = new THREE.Mesh(toCreasedNormals(new THREE.LatheGeometry(prof, 56), 0.7), m.rubber); t.rotation.z = Math.PI / 2; g.add(t);
  const lugs: THREE.BufferGeometry[] = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const lug = (a: number, x: number, sx: number, sy: number, sz: number, yaw: number, rad = core) => { const b = new THREE.BoxGeometry(sx, sy, sz); b.applyMatrix4(M.makeRotationY(yaw)); e.set(a, 0, 0); q.setFromEuler(e); b.applyMatrix4(M.compose(new THREE.Vector3(x, Math.cos(a) * rad, Math.sin(a) * rad), q, new THREE.Vector3(1, 1, 1))); lugs.push(b.toNonIndexed()); };
  const n = tread === 'lug' ? 24 : tread === 'bar' ? 22 : 34;
  if (tread !== 'slick') for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832, b = a + Math.PI / n;
    if (tread === 'lug') { lug(a, h * 0.68, w * 0.36, r * 0.13, r * 0.12, 0.25); lug(b, -h * 0.68, w * 0.36, r * 0.13, r * 0.12, -0.25); lug(a, -h * 0.1, w * 0.3, r * 0.11, r * 0.1, -0.5); lug(a, h * 0.98, w * 0.05, r * 0.2, r * 0.1, 0, core * 0.88); lug(b, -h * 0.98, w * 0.05, r * 0.2, r * 0.1, 0, core * 0.88); }
    else if (tread === 'bar') { lug(a, h * 0.46, w * 0.52, r * 0.12, r * 0.085, 0.5); lug(b, -h * 0.46, w * 0.52, r * 0.12, r * 0.085, -0.5); }
    else for (let k = 0; k < 5; k++) lug(k % 2 ? a : b, h * (-0.78 + k * 0.39), w * 0.1, r * 0.1, r * 0.07, 0);
  }
  if (lugs.length) { const merged = mergeGeometries(lugs); g.add(new THREE.Mesh(merged, m.rubber)); }
  const dish = new THREE.Mesh(toCreasedNormals(new THREE.LatheGeometry([[0, h * 0.38], [ri * 0.3, h * 0.4], [ri * 0.36, h * 0.3], [ri * 0.82, h * (rimKind === 'dish' ? 0.34 : 0.02)], [ri * 0.9, h * 0.86], [ri * 1.02, h * 0.92], [ri * 1.02, -h * 0.92], [ri * 0.9, -h * 0.9]].map(([x, y]) => new THREE.Vector2(x, y)), 40), 0.5), rimKind === 'spoke' ? m.rimDark : m.rim); dish.rotation.z = -Math.PI / 2;
  const face = new THREE.Group(); face.add(dish);
  const parts: THREE.BufferGeometry[] = [], N = rimKind === 'spoke' ? 10 : 6;
  for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, b = new RoundedBoxGeometry(w * 0.1, ri * 0.66, ri * (rimKind === 'spoke' ? 0.12 : 0.24), 2, 0.002); b.translate(0, ri * 0.56, 0); b.rotateX(a); b.translate(h * (rimKind === 'spoke' ? 0.6 : 0.42), 0, 0); parts.push(b.index ? b.toNonIndexed() : b); }
  if (rimKind === 'beadlock') for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832, b = new THREE.CylinderGeometry(ri * 0.055, ri * 0.055, h * 0.14, 8); b.rotateZ(Math.PI / 2); b.translate(h * 0.96, Math.cos(a) * ri * 0.95, Math.sin(a) * ri * 0.95); parts.push(b.toNonIndexed()); }
  for (const p of parts) for (const k of Object.keys(p.attributes)) if (!['position', 'normal', 'uv'].includes(k)) p.deleteAttribute(k);
  face.add(new THREE.Mesh(mergeGeometries(parts), m.rim));
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(ri * 0.13, ri * 0.16, h * 0.3, 6), m.accent); nut.rotation.z = Math.PI / 2; nut.position.x = h * 0.5; face.add(nut);
  g.add(face); g.userData.face = face; return g;
}

function rod(to: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) {
  const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), m);
  c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); to.add(c); return c;
}

function shock(to: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number, m: Record<string, THREE.Material>) {
  const d = b.clone().sub(a), len = d.length(), g = new THREE.Group(); g.position.copy(a); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const rodm = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.28, r * 0.28, len, 8), m.metal); rodm.position.y = len / 2; const can = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.66, r * 0.66, len * 0.5, 14), m.dark); can.position.y = len * 0.72;
  class Helix extends THREE.Curve<THREE.Vector3> { getPoint(t: number, o = new THREE.Vector3()) { const q = t * Math.PI * 2 * 7; return o.set(Math.cos(q) * r, len * (0.12 + t * 0.74), Math.sin(q) * r); } }
  g.add(rodm, can, new THREE.Mesh(new THREE.TubeGeometry(new Helix(), 110, r * 0.2, 6), m.accent)); to.add(g);
}

export interface CarOpts { shape: CarShapeName; livery: CarLivery }
export interface CarModel { root: THREE.Group; body: THREE.Group; wheels: THREE.Group[]; steer: THREE.Group[]; setSteer(a: number): void; roll(d: number): void; shape: CarShape }

/** Nose points to -Z, tyres touch y = 0, body length is 1. */
export function buildCar(o: CarOpts): CarModel {
  const s = CARS[o.shape] ?? CARS.monster, l = o.livery, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const m = {
    paint: phys({ map: skin(l, s) }), trim: phys({ color: l.trim }), accent: phys({ color: l.accent, metalness: 0.25 }), glass: phys({ color: '#101a28', roughness: 0.05, clearcoat: 1 }),
    dark: phys({ color: '#202329', roughness: 0.62, clearcoat: 0.15 }), metal: phys({ color: '#c6cbd3', metalness: 0.8, roughness: 0.28 }), rubber: new THREE.MeshStandardMaterial({ color: '#1a1b1e', roughness: 0.88 }),
    rim: phys({ color: l.rim ?? '#e9ecef', metalness: 0.35, roughness: 0.3 }), rimDark: phys({ color: '#2b2e35', metalness: 0.5 }), lamp: new THREE.MeshStandardMaterial({ color: '#fff7df', emissive: '#ffe9b0', emissiveIntensity: 0.9 }), tail: new THREE.MeshStandardMaterial({ color: '#d1170e', emissive: '#c00', emissiveIntensity: 0.5 }),
    base: phys({ color: l.base }),
  };
  body.position.y = s.ride; const hi = Math.max(...s.lower.map(p => p[1])), lo = Math.min(...s.lower.map(p => p[1]));
  const sm = (a: number, b: number, x: number) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const plan = (x: number) => THREE.MathUtils.lerp(s.taperNose, 1, sm(0, 0.4, x)) * THREE.MathUtils.lerp(s.taperTail ?? 0.98, 1, 1 - sm(0.66, 1, x));
  const widthAt = (x: number, y: number) => plan(x) * THREE.MathUtils.lerp(1, s.taperTop, sm(lo + (hi - lo) * 0.45, hi, y));
  body.add(new THREE.Mesh(shell(outline(s), s.width, 0.022, widthAt), m.paint));
  if (l.number) {
    // Separate decals, so the number reads correctly from both sides.
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!;
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(8, 8, 240, 240, 50); g.fill(); g.fillStyle = '#12182a'; g.font = '900 168px "Anybody Variable","Arial Black",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l.number, 128, 138);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const mat = phys({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -4 }), y = lo + (hi - lo) * 0.5, z = -0.02;
    for (const k of [1, -1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085), mat); d.rotation.y = (k * Math.PI) / 2; d.position.set(k * ((s.width / 2) * widthAt(z + 0.5, y) + 0.0025), y, z); body.add(d); }
  }

  if (s.cab) {
    const c = s.cab, y0 = c.pts[0][1], y1 = Math.max(...c.pts.map(p => p[1])), shp = new THREE.Shape(); round(c.pts, 1, 0.14).forEach((p, i) => (i ? shp.lineTo(...p) : shp.moveTo(...p))); shp.closePath();
    const f = (x: number, y: number) => plan(x) * THREE.MathUtils.lerp(1, c.taper, THREE.MathUtils.clamp((y - y0) / (y1 - y0), 0, 1));
    body.add(new THREE.Mesh(shell(shp, c.width, 0.016, f), m.glass));
    // Roof skin: the top slice of the cab, a hair wider than the glass.
    const top = c.pts.filter(p => p[1] > y1 - 0.02), xa = top[0][0], xb = top[top.length - 1][0], rs = new THREE.Shape();
    rs.moveTo(xa - 0.016, y1 - 0.02); rs.lineTo(xa + 0.006, y1 + 0.004); rs.lineTo((xa + xb) / 2, y1 + 0.01); rs.lineTo(xb - 0.004, y1 + 0.004); rs.lineTo(xb + 0.012, y1 - 0.02); rs.closePath();
    body.add(new THREE.Mesh(shell(rs, c.width + 0.008, 0.012, () => c.taper * plan((xa + xb) / 2)), m.paint));
    // Pillars: four corners and the B-pillar.
    const pil = (xb0: number, yb: number, xt: number, yt: number, w: number) => { for (const k of [1, -1]) { const A = new THREE.Vector3(k * (c.width / 2) * f(xb0, yb) * 0.985, yb, xb0 - 0.5), B = new THREE.Vector3(k * (c.width / 2) * f(xt, yt) * 0.985, yt, xt - 0.5), d = B.clone().sub(A), g = new THREE.Mesh(new RoundedBoxGeometry(0.014, d.length(), w, 2, 0.005), m.base); g.position.copy(A).addScaledVector(d, 0.5); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); body.add(g); } };
    const a = c.pts[0], b = c.pts[1], e = c.pts[c.pts.length - 1], d = c.pts[c.pts.length - 2], mx = (b[0] + d[0]) / 2 + 0.01;
    pil(a[0] + 0.012, a[1], b[0] + 0.01, b[1], 0.018); pil(e[0] - 0.012, e[1], d[0] - 0.008, d[1], o.shape === 'jeep' ? 0.03 : 0.024); pil(mx, y0, mx, y1 - 0.01, 0.016); if (o.shape === 'jeep') pil(0.77, y0, 0.765, y1 - 0.01, 0.014);
  }
  // Nose: grille and lamps.
  const nx = s.lower[1][0], nh = s.lower[2][1];
  if (!s.cage && o.shape !== 'buggy' && o.shape !== 'truggy') {
    const w = s.width * s.taperNose, gr = new THREE.Mesh(new RoundedBoxGeometry(w * 0.5, (nh - lo) * 0.42, 0.016, 2, 0.006), m.dark); gr.position.set(0, lo + (nh - lo) * 0.55, nx - 0.5 + 0.001); body.add(gr);
    for (const k of [1, -1]) {
      const lamp = new THREE.Mesh(o.shape === 'jeep' ? new THREE.CylinderGeometry(0.027, 0.027, 0.014, 24).rotateX(Math.PI / 2) : new RoundedBoxGeometry(w * 0.17, (nh - lo) * 0.26, 0.016, 2, 0.006), m.lamp); lamp.position.set(k * w * 0.36, lo + (nh - lo) * 0.6, nx - 0.5 + 0.0); body.add(lamp);
      const t = new THREE.Mesh(new RoundedBoxGeometry(0.034, 0.04, 0.012, 2, 0.004), m.tail); t.position.set(k * s.width * 0.4, hi - 0.05, 0.482); body.add(t);
    }
  }
  if (s.bed) {
    const [a, b, dp] = s.bed, bx = new THREE.Mesh(new THREE.BoxGeometry(s.width * 0.74, 0.004, b - a - 0.03), m.dark); bx.position.set(0, hi + 0.0035, (a + b) / 2 - 0.49); body.add(bx);
    if (s.spare) { const t = tire(s.tireR * 0.92, s.tireW * 0.8, s.tread, s.rim, m); t.rotation.set(0, 0, Math.PI / 2 - 0.0); t.position.set(0, hi + s.tireW * 0.34, (a + b) / 2 - 0.49); body.add(t); }
    for (const k of [1, -1]) { rod(body, new THREE.Vector3(k * s.width * 0.36, hi, a - 0.48), new THREE.Vector3(k * s.width * 0.34, hi + dp, a - 0.475), 0.006, m.dark); rod(body, new THREE.Vector3(k * s.width * 0.34, hi + dp, a - 0.475), new THREE.Vector3(k * s.width * 0.38, hi, b - 0.55), 0.006, m.dark); }
    rod(body, new THREE.Vector3(s.width * 0.34, hi + dp, a - 0.475), new THREE.Vector3(-s.width * 0.34, hi + dp, a - 0.475), 0.006, m.dark);
  }
  if (s.spare === 'rear') { const t = tire(s.tireR * 0.95, s.tireW * 0.8, s.tread, s.rim, m); t.rotation.y = -Math.PI / 2; t.position.set(0.02, 0.19, 0.5 + s.tireW * 0.34); body.add(t); }
  if (s.flares && s.arch) for (const ax of [-s.wb / 2, s.wb / 2]) for (const k of [1, -1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(s.arch + 0.004, 0.011, 8, 28, Math.PI * 0.92), m.dark); t.scale.z = 2.4; t.rotation.set(0, Math.PI / 2, 0); t.rotation.order = 'YXZ'; t.rotation.z = Math.PI * 0.04; t.position.set(k * (s.width / 2 * plan(ax + 0.5) + 0.004), s.tireR - s.ride, ax); body.add(t); }
  if (s.bumper) for (const [z, k] of [[nx - 0.5 - 0.03, 1], [s.lower[s.lower.length - 2][0] - 0.5 + 0.03, 0.9]] as const) { const w = Math.min(s.width, 0.42) * (o.shape === 'buggy' || o.shape === 'truggy' ? 0.8 : 0.86) * k, b = new THREE.Mesh(new RoundedBoxGeometry(w, 0.036, 0.03, 3, 0.012), m.dark); b.position.set(0, lo + 0.022, z); body.add(b); for (const q of [1, -1]) rod(body, new THREE.Vector3(q * w * 0.3, lo + 0.03, z), new THREE.Vector3(q * w * 0.3, lo + 0.04, z * 0.9), 0.008, m.dark); }
  if (s.lights && s.cab) { const c = s.cab, y = Math.max(...c.pts.map(p => p[1])), w = c.width * c.taper * 0.8, z = c.pts[1][0] - 0.49, b = new THREE.Mesh(new RoundedBoxGeometry(w, 0.022, 0.02, 2, 0.005), m.dark); b.position.set(0, y + 0.02, z); body.add(b); for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(new RoundedBoxGeometry(w / 7.4, 0.014, 0.006, 1, 0.002), m.lamp); q.position.set((i - 2.5) * (w / 6.4), y + 0.02, z - 0.01); body.add(q); } }
  if (s.rack) { const y = 0.402, w = 0.27; for (const x of [-w / 2, w / 2]) rod(body, new THREE.Vector3(x, y, -0.04), new THREE.Vector3(x, y, 0.42), 0.006, m.dark); for (let i = 0; i < 8; i++) { const z = -0.04 + i * 0.0657; rod(body, new THREE.Vector3(-w / 2, y, z), new THREE.Vector3(w / 2, y, z), 0.0045, m.dark); } const bx = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.06, 0.16, 3, 0.012), m.trim); bx.position.set(0.02, y + 0.035, 0.27); body.add(bx); }
  if (s.wing) { const [z, y, w] = s.wing, g = new THREE.Group(); g.position.set(0, y, z - 0.5); const p = new THREE.Mesh(new RoundedBoxGeometry(w, 0.01, 0.1, 3, 0.004), m.trim); p.rotation.x = 0.16; g.add(p); for (const k of [1, -1]) { const e = new THREE.Mesh(new RoundedBoxGeometry(0.008, 0.06, 0.13, 2, 0.003), m.accent); e.position.x = (k * w) / 2; g.add(e); } body.add(g); for (const k of [1, -1]) rod(body, new THREE.Vector3(k * w * 0.2, y, z - 0.5), new THREE.Vector3(k * w * 0.2, hi - 0.03, z - 0.56), 0.007, m.dark); }
  if (s.cage) {
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), c = m.trim, r = 0.0095;
    for (const k of [1, -1]) { const p = [V(k * 0.07, 0.085, -0.42), V(k * 0.115, 0.12, -0.14), V(k * 0.095, 0.262, -0.02), V(k * 0.095, 0.268, 0.16), V(k * 0.105, 0.125, 0.4)]; for (let i = 0; i < p.length - 1; i++) rod(body, p[i], p[i + 1], r, c); rod(body, p[1], V(k * 0.11, 0.12, 0.2), r, c); rod(body, V(k * 0.11, 0.12, 0.2), p[3], r, c); rod(body, V(k * 0.11, 0.12, 0.2), p[4], r, c); }
    for (const [y, z, x] of [[0.262, -0.02, 0.095], [0.268, 0.16, 0.095], [0.12, -0.14, 0.115], [0.125, 0.4, 0.105]]) rod(body, V(-x, y, z), V(x, y, z), r, c);
    const roof = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.008, 0.17, 2, 0.003), m.paint); roof.position.set(0, 0.275, 0.07); body.add(roof);
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.1, 0.05, 3, 0.02), m.dark); seat.position.set(0, 0.165, 0.11); body.add(seat); const head = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 16), m.accent); head.position.set(0, 0.205, 0.06); body.add(head);
    for (let i = 0; i < 4; i++) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.016, 18).rotateX(Math.PI / 2), m.lamp); q.position.set((i - 1.5) * 0.044, 0.292, -0.02); body.add(q); }
  }
  // Running gear.
  const chassis = new THREE.Mesh(new RoundedBoxGeometry(Math.min(s.width * 0.6, 0.2), 0.034, s.wb * 1.12, 3, 0.012), m.dark); chassis.position.set(0, s.ride + Math.min(0, lo) + 0.004, 0); root.add(chassis);
  const wheels: THREE.Group[] = [], steer: THREE.Group[] = [];
  for (const z of [-s.wb / 2, s.wb / 2]) {
    rod(root, new THREE.Vector3(-s.track / 2, s.tireR, z), new THREE.Vector3(s.track / 2, s.tireR, z), 0.013, m.metal);
    const diff = new THREE.Mesh(new THREE.SphereGeometry(0.04, 20, 14), m.dark); diff.position.set(s.tread === 'lug' ? 0.02 : 0, s.tireR, z); diff.scale.set(1.2, 1, 0.9); root.add(diff);
    for (const k of [1, -1]) {
      const g = new THREE.Group(), w = tire(s.tireR, s.tireW, s.tread, s.rim, m); g.position.set((k * s.track) / 2, s.tireR, z); w.userData.face.rotation.y = k > 0 ? 0 : Math.PI; g.add(w); root.add(g); wheels.push(w); if (z < 0) steer.push(g);
      const sx = k * (s.track / 2 - s.tireW * 0.72);
      if (s.shocks) { const ty = s.ride + hi * 0.72, tx = k * s.width * (o.shape === 'buggy' || o.shape === 'truggy' ? 0.42 : 0.34); shock(root, new THREE.Vector3(sx, s.tireR + 0.006, z + 0.03), new THREE.Vector3(tx, ty, z + 0.045), 0.0175, m); }
      for (const dz of [0.05, -0.05]) rod(root, new THREE.Vector3(sx, s.tireR - 0.012, z), new THREE.Vector3(k * 0.05, s.ride + 0.012, z + dz), 0.007, m.dark);
    }
  }
  root.traverse(c => { const q = c as THREE.Mesh; if (q.isMesh) q.castShadow = q.receiveShadow = true; });
  return { root, body, wheels, steer, shape: s, setSteer(a) { steer.forEach(g => (g.rotation.y = a)); }, roll(d) { wheels.forEach(w => (w.rotation.x -= d / s.tireR)); } };
}
