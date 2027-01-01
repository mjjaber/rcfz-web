import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type GearShape = 'radio' | 'pistol' | 'receiver' | 'battery' | 'charger' | 'bag' | 'checker' | 'simulator';
export interface GearOpts { shape: GearShape; base: string; trim: string; accent: string; /** Big text on the label or screen, e.g. "3S". */ big?: string; small?: string; connector?: string; cells?: number; long?: boolean; /** Balances through the main plug, so there is no thin lead. */ smart?: boolean }
export interface GearModel { root: THREE.Group; setSticks(ail: number, ele: number, rud: number, thr: number): void }

const mat = (color: string, roughness = 0.55, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const box = (w: number, h: number, d: number, r: number, m: THREE.Material) => shade(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m));
const shade = <T extends THREE.Object3D>(o: T) => { o.traverse(c => { c.castShadow = c.receiveShadow = true; }); return o; };
const cyl = (r0: number, r1: number, h: number, m: THREE.Material, n = 40) => shade(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), m));
const wire = (pts: number[][], r: number, color: string) => shade(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...(p as [number, number, number])))), 48, r, 10), mat(color, 0.5)));
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const lum = (h: string) => { const c = new THREE.Color(h); return c.r * 0.3 + c.g * 0.6 + c.b * 0.1; };

function label(w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, glow = 0) {
  const c = document.createElement('canvas'), W = 1024, H = Math.round((1024 * h) / w); c.width = W; c.height = H; const g = c.getContext('2d')!; draw(g, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, transparent: true, ...(glow ? { emissive: '#fff', emissiveMap: t, emissiveIntensity: glow } : {}) })); m.receiveShadow = true; return m;
}
const font = (px: number, w = 900) => `${w} ${px}px "Anybody Variable","Arial Black",sans-serif`;
const fitText = (g: CanvasRenderingContext2D, s: string, x: number, y: number, max: number, px: number, w = 900) => { g.font = font(px, w); const k = Math.min(1, max / g.measureText(s).width); g.font = font(px * k, w); g.fillText(s, x, y); };

function plug(kind = 'XT60') {
  const g = new THREE.Group(), blue = /EC|IC/i.test(kind), tiny = /PH|JST|mCPX/i.test(kind), red = /traxxas|deans|T-plug/i.test(kind), m = mat(blue ? '#1f6fe0' : tiny ? '#f2f2ee' : red ? '#d5202a' : '#ffc21a', 0.45), s = tiny ? 0.55 : 1;
  g.add(box(0.1 * s, 0.05 * s, 0.11 * s, 0.014, m)); for (const x of [-0.024, 0.024]) { const p = cyl(0.014 * s, 0.014 * s, 0.05 * s, mat('#e8c15a', 0.25, 0.9), 16); p.rotation.x = Math.PI / 2; at(p, x * s, 0, 0.065 * s); g.add(p); } return g;
}

/** A hand-held transmitter with working gimbals. Front faces +Z before the final turn. */
function radio(o: GearOpts) {
  const g = new THREE.Group(), base = mat(o.base, 0.6), trim = mat(o.trim, 0.45), acc = mat(o.accent, 0.35, 0.15), metal = mat('#cfd4db', 0.22, 0.9), black = mat('#0e1013', 0.5), lean = new THREE.Group();
  const s = new THREE.Shape(); s.moveTo(-0.3, 0.36); s.quadraticCurveTo(0, 0.4, 0.3, 0.36); s.bezierCurveTo(0.45, 0.35, 0.5, 0.25, 0.49, 0.12); s.bezierCurveTo(0.5, -0.05, 0.5, -0.24, 0.43, -0.36); s.bezierCurveTo(0.39, -0.43, 0.3, -0.42, 0.25, -0.35); s.quadraticCurveTo(0.18, -0.28, 0, -0.28); s.quadraticCurveTo(-0.18, -0.28, -0.25, -0.35); s.bezierCurveTo(-0.3, -0.42, -0.39, -0.43, -0.43, -0.36); s.bezierCurveTo(-0.5, -0.24, -0.5, -0.05, -0.49, 0.12); s.bezierCurveTo(-0.5, 0.25, -0.45, 0.35, -0.3, 0.36);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.045, bevelSegments: 8, curveSegments: 20 }); geo.translate(0, 0, -0.05); lean.add(shade(new THREE.Mesh(geo, base)));
  const face = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.0, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 20 }); face.scale(0.94, 0.93, 1); lean.add(at(shade(new THREE.Mesh(face, trim)), 0, 0, 0.09));
  const sticks: THREE.Group[] = [];
  for (const x of [-0.27, 0.27]) {
    lean.add(at(shade(new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.016, 16, 64), acc)), x, 0.075, 0.108)); const well = shade(new THREE.Mesh(new THREE.SphereGeometry(0.128, 40, 20, 0, 6.2832, 0, Math.PI / 2), mat('#15181d', 0.35))); well.scale.y = 0.42; well.rotation.x = Math.PI / 2; lean.add(at(well, x, 0.075, 0.1));
    const st = new THREE.Group(), post = cyl(0.011, 0.014, 0.12, metal, 20), cap = cyl(0.03, 0.022, 0.03, metal, 12); post.rotation.x = cap.rotation.x = Math.PI / 2; post.position.z = 0.1; cap.position.z = 0.168; st.add(post, cap); lean.add(at(st, x, 0.075, 0.1)); sticks.push(st);
    for (const [dx, dy, w, h] of [[0, -0.185, 0.1, 0.022], [x > 0 ? -0.165 : 0.165, 0, 0.022, 0.09]]) lean.add(at(box(w, h, 0.02, 0.008, black), x + dx, 0.075 + dy, 0.112));
  }
  const scr = label(0.27, 0.13, (c, W, H) => { c.fillStyle = '#0c2b57'; c.fillRect(0, 0, W, H); c.fillStyle = '#9fd4ff'; c.fillRect(0, 0, W, H * 0.16); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; fitText(c, o.big ?? 'READY', W * 0.06, H * 0.47, W * 0.62, H * 0.42); c.fillStyle = '#ffc21a'; fitText(c, o.small ?? '', W * 0.06, H * 0.8, W * 0.62, H * 0.18, 700); for (let i = 0; i < 4; i++) { c.fillStyle = i < 3 ? '#62e08a' : '#2c5a93'; c.fillRect(W * (0.74 + i * 0.055), H * (0.82 - i * 0.12), W * 0.04, H * (0.08 + i * 0.12)); } }, 0.55);
  lean.add(at(box(0.3, 0.16, 0.02, 0.014, black), 0, -0.165, 0.106), at(scr, 0, -0.165, 0.1185)); lean.add(at(box(0.11, 0.032, 0.02, 0.014, acc), 0, 0.17, 0.108));
  for (const [x, r] of [[-0.36, 0.3], [-0.25, -0.35], [0.25, -0.35], [0.36, 0.3]]) { const n = new THREE.Group(), c = cyl(0.02, 0.022, 0.03, black, 20), t = cyl(0.012, 0.008, 0.075, metal, 16); t.position.y = 0.045; n.add(c, t); n.rotation.x = r; lean.add(at(n, x, 0.395, 0.02)); }
  for (const x of [-0.1, 0.1]) { const k = cyl(0.03, 0.032, 0.03, black); k.rotation.x = Math.PI / 2; lean.add(at(k, x, 0.265, 0.115)); const tick = box(0.006, 0.026, 0.004, 0.002, acc); lean.add(at(tick, x, 0.268, 0.132)); }
  const ant = box(0.05, 0.2, 0.028, 0.013, black); ant.rotation.z = -0.5; lean.add(at(ant, 0.06, 0.49, -0.02), at(cyl(0.022, 0.022, 0.03, black), 0, 0.41, -0.02));
  const handle = wire([[-0.2, 0.38, -0.03], [-0.19, 0.47, -0.05], [0, 0.505, -0.06], [0.19, 0.47, -0.05], [0.2, 0.38, -0.03]], 0.014, '#aeb6c1'); lean.add(handle);
  lean.rotation.x = -0.52; lean.position.y = 0.4; g.add(lean);
  return { g, sticks };
}

/** Surface radio: wheel on the side, trigger in front of the grip. */
function pistol(o: GearOpts) {
  const g = new THREE.Group(), base = mat(o.base, 0.6), trim = mat(o.trim, 0.45), acc = mat(o.accent, 0.4), black = mat('#0e1013', 0.6);
  const s = new THREE.Shape(); s.moveTo(-0.3, 0.5); s.bezierCurveTo(-0.34, 0.66, -0.2, 0.78, 0, 0.78); s.bezierCurveTo(0.2, 0.79, 0.34, 0.72, 0.34, 0.6); s.bezierCurveTo(0.34, 0.5, 0.2, 0.47, 0.12, 0.44); s.bezierCurveTo(0.08, 0.34, 0.13, 0.2, 0.16, 0.12); s.lineTo(-0.1, 0.12); s.bezierCurveTo(-0.1, 0.24, -0.14, 0.34, -0.17, 0.42); s.quadraticCurveTo(-0.28, 0.44, -0.3, 0.5);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.05, bevelSegments: 8, curveSegments: 20 }); geo.translate(0, 0, -0.07); g.add(shade(new THREE.Mesh(geo, base)));
  g.add(at(box(0.52, 0.11, 0.34, 0.045, base), 0.03, 0.055, 0), at(box(0.46, 0.014, 0.28, 0.007, trim), 0.03, 0.115, 0));
  const wheel = new THREE.Group(), tyre = shade(new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.038, 20, 60), mat('#3a404b', 0.8))), hub = cyl(0.05, 0.05, 0.05, acc), ring = shade(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 14, 60), acc)); ring.position.z = 0.02; wheel.add(ring); hub.rotation.x = Math.PI / 2; wheel.add(tyre, hub); for (let i = 0; i < 5; i++) { const sp = box(0.028, 0.12, 0.022, 0.008, trim); sp.position.set(Math.sin(i * 1.2566) * 0.07, Math.cos(i * 1.2566) * 0.07, 0); sp.rotation.z = -i * 1.2566; wheel.add(sp); } for (let i = 0; i < 26; i++) { const n = box(0.012, 0.03, 0.084, 0.005, black); n.position.set(Math.sin(i * 0.2417) * 0.155, Math.cos(i * 0.2417) * 0.155, 0); n.rotation.z = -i * 0.2417; wheel.add(n); } g.add(at(wheel, 0.02, 0.62, 0.2));
  const tr = shade(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 14, 36), acc)); tr.scale.set(1, 1.2, 1.5); g.add(at(tr, -0.235, 0.35, 0)); g.add(at(box(0.05, 0.22, 0.026, 0.012, black), 0.25, 0.86, -0.02));
  const scr = label(0.2, 0.09, (c, W, H) => { c.fillStyle = '#0c2b57'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, o.big ?? '', W / 2, H * 0.52, W * 0.86, H * 0.62); }, 0.5); scr.rotation.set(-0.0, 0, 0); g.add(at(scr, 0.03, 0.06, 0.1735));
  return { g, sticks: [] as THREE.Group[], wheel };
}

function battery(o: GearOpts) {
  const g = new THREE.Group(), n = o.cells ?? 3, T = 0.07 + n * 0.055, W = o.long ? 0.34 : 0.3 + n * 0.012, L = o.long ? 1 : 0.86, body = box(L, T, W, o.long ? 0.018 : 0.03, mat(o.base, o.long ? 0.5 : 0.34)); body.position.y = T / 2; g.add(body);
  const ink = lum(o.accent) > 0.45 ? '#0c1a36' : '#fff', paint = (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = o.accent; c.fillRect(0, 0, W, H); c.fillStyle = o.base; c.beginPath(); c.moveTo(W * 0.5, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(W * 0.4, H); c.fill(); c.fillStyle = o.trim; c.beginPath(); c.moveTo(W * 0.47, 0); c.lineTo(W * 0.5, 0); c.lineTo(W * 0.4, H); c.lineTo(W * 0.37, H); c.fill(); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = ink; fitText(c, o.big ?? '', W * 0.05, H * 0.54, W * 0.32, H * 0.86); c.fillStyle = lum(o.base) > 0.45 ? '#0c1a36' : '#fff'; fitText(c, o.small ?? '', W * 0.53, H * 0.53, W * 0.42, H * 0.42, 800); };
  const top = label(L * 0.95, W * 0.86, paint); top.rotation.x = -Math.PI / 2; g.add(at(top, 0, T + 0.0015, 0)); const side = label(L * 0.95, T * 0.82, paint); g.add(at(side, 0, T / 2, W / 2 + 0.0015));
  const x = L / 2, y = T * 0.6, r = n > 4 || o.long ? 0.02 : 0.015, P = plug(o.connector), ex = x + 0.3; g.add(wire([[x - 0.02, y, 0.05], [x + 0.1, y + 0.05, 0.07], [x + 0.2, 0.07, 0.12], [ex - 0.02, 0.032, 0.175], [ex + 0.03, 0.028, 0.2]], r, '#d8201a'), wire([[x - 0.02, y, 0.0], [x + 0.1, y + 0.02, 0.02], [x + 0.2, 0.06, 0.07], [ex, 0.032, 0.135], [ex + 0.05, 0.028, 0.16]], r, '#15181d')); P.rotation.y = 0.95; g.add(at(P, ex + 0.075, 0.03, 0.215));
  if (!o.smart && !/^PH/i.test(o.connector ?? '')) { const cols = ['#15181d', '#e7c11c', '#2f8df0', '#f2f2ee', '#2f8f46', '#ef7a1a', '#d8201a']; for (let i = 0; i <= n; i++) { const o2 = i * 0.0105; g.add(wire([[x - 0.02, y * 0.9, -0.09 - o2], [x + 0.08, y + 0.02, -0.1 - o2], [x + 0.15, 0.05, -0.12 - o2], [x + 0.2, 0.02, -0.13 - o2]], 0.0048, cols[i % 7])); } g.add(at(box(0.05, 0.032, 0.03 + n * 0.0115, 0.006, mat('#f4f3ee', 0.5)), x + 0.22, 0.018, -0.13 - n * 0.00525)); }
  return { g, sticks: [] as THREE.Group[] };
}

function charger(o: GearOpts) {
  const g = new THREE.Group(), base = mat(o.base, 0.5), acc = mat(o.accent, 0.4), black = mat('#0b0d10', 0.5); g.add(at(box(0.86, 0.26, 0.62, 0.05, base), 0, 0.16, 0), at(box(0.865, 0.03, 0.625, 0.014, acc), 0, 0.1, 0));
  const scr = label(0.42, 0.28, (c, W, H) => { c.fillStyle = '#071a33'; c.fillRect(0, 0, W, H); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#fff'; fitText(c, o.big ?? '', W * 0.06, H * 0.3, W * 0.56, H * 0.36); c.fillStyle = '#ffc21a'; fitText(c, o.small ?? '', W * 0.06, H * 0.56, W * 0.56, H * 0.13, 700); for (let i = 0; i < 6; i++) { c.fillStyle = '#163b68'; c.fillRect(W * (0.68 + i * 0.046), H * 0.12, W * 0.032, H * 0.5); c.fillStyle = '#62e08a'; const h = H * 0.5 * [0.82, 0.86, 0.8, 0.84, 0.88, 0.83][i]; c.fillRect(W * (0.68 + i * 0.046), H * 0.62 - h, W * 0.032, h); } c.fillStyle = '#163b68'; c.fillRect(W * 0.06, H * 0.74, W * 0.88, H * 0.12); c.fillStyle = '#2f8df0'; c.fillRect(W * 0.06, H * 0.74, W * 0.62, H * 0.12); }, 0.6);
  scr.rotation.x = -Math.PI / 2; g.add(at(box(0.46, 0.012, 0.32, 0.006, black), -0.12, 0.292, -0.02), at(scr, -0.12, 0.2995, -0.02)); const knob = cyl(0.062, 0.066, 0.05, mat('#cfd4db', 0.3, 0.85), 36); g.add(at(knob, 0.27, 0.315, 0.06)); for (const z of [-0.15, -0.06]) g.add(at(box(0.08, 0.016, 0.045, 0.008, acc), 0.27, 0.295, z));
  for (let i = 0; i < 7; i++) g.add(at(box(0.004, 0.12, 0.02, 0.002, black), 0.4315, 0.17, -0.2 + i * 0.065));
  g.add(wire([[-0.3, 0.14, 0.3], [-0.3, 0.1, 0.4], [-0.2, 0.03, 0.5], [0, 0.02, 0.56], [0.14, 0.022, 0.52]], 0.014, '#d8201a'), wire([[-0.24, 0.14, 0.3], [-0.24, 0.1, 0.38], [-0.15, 0.03, 0.46], [0.02, 0.02, 0.51], [0.15, 0.022, 0.47]], 0.014, '#15181d')); const P = plug(o.connector); P.rotation.y = 1.85; g.add(at(P, 0.2, 0.026, 0.485));
  return { g, sticks: [] as THREE.Group[] };
}

function receiver(o: GearOpts, checker = false) {
  const g = new THREE.Group(), base = mat(o.base, 0.45), pin = mat('#e8c15a', 0.25, 0.9); g.add(at(box(0.7, 0.2, 0.44, 0.03, base), 0, 0.1, 0));
  const l = label(0.64, 0.38, (c, W, H) => { c.fillStyle = checker ? '#240607' : o.accent; c.beginPath(); c.roundRect(0, 0, W, H, 40); c.fill(); c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = checker ? '#ff4b3a' : lum(o.accent) > 0.45 ? '#0c1a36' : '#fff'; fitText(c, o.big ?? '', W / 2, H * 0.42, W * 0.86, H * 0.5); c.fillStyle = checker ? '#ffb4aa' : c.fillStyle; fitText(c, o.small ?? '', W / 2, H * 0.78, W * 0.86, H * 0.15, 700); }, checker ? 0.9 : 0); l.rotation.x = -Math.PI / 2; g.add(at(l, 0, 0.2015, 0));
  const n = checker ? 9 : 7; for (let i = 0; i < n; i++) for (let j = 0; j < (checker ? 1 : 3); j++) { const p = cyl(0.008, 0.008, 0.07, pin, 10); p.rotation.x = Math.PI / 2; g.add(at(p, -0.24 + (i * 0.48) / (n - 1), 0.05 + j * 0.045, 0.245)); }
  if (!checker) for (const s of [-1, 1]) { g.add(wire([[s * 0.34, 0.12, -0.12], [s * 0.46, 0.14, -0.16], [s * 0.54, 0.06, -0.26], [s * 0.5, 0.02, -0.42]], 0.008, '#15181d'), wire([[s * 0.5, 0.02, -0.42], [s * 0.48, 0.02, -0.48], [s * 0.46, 0.02, -0.54]], 0.005, '#cfd4db')); } else { g.add(at(box(0.62, 0.15, 0.2, 0.03, mat(o.trim, 0.6)), 0, 0.085, -0.27)); for (const s of [-1, 1]) g.add(at(cyl(0.075, 0.075, 0.07, mat('#15181d', 0.6)), s * 0.17, 0.19, -0.27), at(cyl(0.018, 0.018, 0.074, mat(o.accent, 0.6)), s * 0.17, 0.19, -0.27)); }
  return { g, sticks: [] as THREE.Group[] };
}

function bag(o: GearOpts) {
  const g = new THREE.Group(), cloth = mat(o.base, 0.95), s = new RoundedBoxGeometry(0.9, 0.62, 0.3, 14, 0.09), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) * (1 + 0.35 * (0.31 - y)) + Math.sin(x * 9 + y * 5) * 0.008); p.setX(i, x * (1 + 0.05 * (0.3 - y))); } s.computeVertexNormals(); g.add(at(shade(new THREE.Mesh(s, cloth)), 0, 0.31, 0));
  g.add(at(box(0.92, 0.15, 0.3, 0.05, mat(o.trim, 0.9)), 0, 0.575, 0.012), at(box(0.3, 0.06, 0.02, 0.01, mat(o.accent, 0.7)), 0, 0.53, 0.172)); g.add(wire([[-0.18, 0.64, 0], [-0.17, 0.78, 0], [0, 0.83, 0], [0.17, 0.78, 0], [0.18, 0.64, 0]], 0.02, o.accent));
  const l = label(0.5, 0.2, (c, W, H) => { c.fillStyle = '#ffc21a'; c.beginPath(); c.roundRect(0, 0, W, H, 40); c.fill(); c.fillStyle = '#0c1a36'; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, o.big ?? '', W / 2, H * 0.54, W * 0.86, H * 0.6); }); l.rotation.x = -0.05; g.add(at(l, 0, 0.3, 0.182)); return { g, sticks: [] as THREE.Group[] };
}

function simulator(o: GearOpts) {
  const r = radio({ ...o, big: o.big ?? 'SIM' }), g = new THREE.Group(), dark = mat('#1a1d23', 0.4); r.g.scale.setScalar(0.62); r.g.position.set(-0.22, 0, 0.3); g.add(r.g);
  const scr = label(1.16, 0.66, (c, W, H) => { const s = c.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#1667d9'); s.addColorStop(0.6, '#8ccbff'); s.addColorStop(0.68, '#ffe7bf'); c.fillStyle = s; c.fillRect(0, 0, W, H); c.fillStyle = '#9cc7a0'; c.beginPath(); c.moveTo(0, H * 0.7); c.bezierCurveTo(W * 0.3, H * 0.55, W * 0.6, H * 0.78, W, H * 0.6); c.lineTo(W, H); c.lineTo(0, H); c.fill(); c.fillStyle = '#7fb24a'; c.fillRect(0, H * 0.74, W, H); c.fillStyle = '#5f6670'; c.beginPath(); c.moveTo(W * 0.5, H * 0.74); c.lineTo(W * 0.54, H * 0.74); c.lineTo(W * 0.86, H); c.lineTo(W * 0.5, H); c.fill(); c.save(); c.translate(W * 0.68, H * 0.34); c.rotate(-0.2); c.scale(W / 1000, W / 1000); c.fillStyle = '#e4311d'; c.fill(new Path2D('M-150 0c0-16 30-24 80-24h120l40-50h28l-12 60c0 20-30 30-90 30h-90c-50 0-76-4-76-16z')); c.fillStyle = '#fff'; c.fill(new Path2D('M-60-16-20 74h44l10-90z')); c.fillStyle = '#ffc21a'; c.fill(new Path2D('M50-24 70 26h28l2-50z')); c.restore(); }, 0.55);
  g.add(at(box(1.22, 0.74, 0.05, 0.02, dark), 0.14, 0.62, -0.26), at(scr, 0.14, 0.625, -0.2335), at(box(0.1, 0.26, 0.05, 0.02, dark), 0.14, 0.14, -0.28), at(box(0.5, 0.03, 0.26, 0.014, dark), 0.14, 0.015, -0.24)); g.add(wire([[-0.1, 0.12, 0.2], [0.18, 0.03, 0.2], [0.36, 0.015, 0.08], [0.34, 0.015, -0.1]], 0.009, '#15181d')); return { g, sticks: r.sticks };
}

export function buildGear(o: GearOpts): GearModel {
  const m = { radio, pistol, battery, charger, receiver, bag, simulator, checker: (q: GearOpts) => receiver(q, true) }[o.shape](o), root = new THREE.Group(); m.g.rotation.y = Math.PI; root.add(m.g); const [l, r] = m.sticks, wheel = (m as { wheel?: THREE.Group }).wheel;
  return { root, setSticks(ail, ele, rud, thr) { if (l && r) { l.rotation.set(-(thr * 2 - 1) * 0.34, rud * 0.34, 0); r.rotation.set(ele * 0.34, ail * 0.34, 0); } if (wheel) wheel.rotation.z = -ail * 1.2; } };
}
