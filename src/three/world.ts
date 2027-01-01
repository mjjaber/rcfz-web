import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { skyEnvironment } from './light';

export const rand = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

export interface Palette { top: string; mid: string; low: string; fog: string; sun: string }
export const DAY: Palette = { top: '#1667d9', mid: '#63b6fb', low: '#ffe7bf', fog: '#cfe6f2', sun: '#fff1d6' };
export const DUST: Palette = { top: '#e0702e', mid: '#f5a552', low: '#ffe0a8', fog: '#f8cd94', sun: '#fff0d8' };

export function skyDome(p: Palette, r = 900) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(p.top) }, b: { value: new THREE.Color(p.mid) }, c: { value: new THREE.Color(p.low) }, s: { value: new THREE.Vector3(0.55, 0.42, -0.72).normalize() } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 a,b,c,s; varying vec3 d;
      void main(){ vec3 n = normalize(d); float h = max(n.y,0.);
        vec3 k = mix(c,b,smoothstep(0.,.2,h)); k = mix(k,a,smoothstep(.14,.75,h));
        float g = max(dot(n,s),0.); k += vec3(1.,.86,.6)*(pow(g,7.)*.16 + pow(g,90.)*.35 + smoothstep(.9986,.9992,g));
        gl_FragColor = vec4(k,1.);
        #include <colorspace_fragment>
      }`,
  });
  const q = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), m); q.frustumCulled = false; q.renderOrder = -10; return q;
}

export function baseScene(renderer: THREE.WebGLRenderer, p: Palette, near: number, far: number) {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(p.fog, near, far); scene.add(skyDome(p));
  scene.environment = skyEnvironment(renderer, p.mid, '#ffffff', p === DAY ? '#9fbf8a' : '#e2b184'); scene.environmentIntensity = 0.6;
  const sun = new THREE.DirectionalLight(p.sun, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 24 }); scene.add(sun, sun.target);
  return { scene, sun };
}

/** Fair-weather cumulus: heaps of spheres with flat bottoms, one draw call each. */
export function clouds(n: number, seed: number, spread: number, y0: number, y1: number, color = '#ffffff') {
  const g = new THREE.Group(), r = rand(seed), mat = new THREE.MeshStandardMaterial({ color, roughness: 1, emissive: color === '#ffffff' ? '#d4e6fa' : color, emissiveIntensity: 0.42 });
  for (let i = 0; i < n; i++) {
    const puffs: THREE.BufferGeometry[] = [], k = 7 + Math.floor(r() * 7), W = 9 + r() * 15;
    for (let j = 0; j < k; j++) {
      const t = (j / (k - 1)) * 2 - 1, s = (1 - t * t * 0.75) * (2.6 + r() * 3.2), b = new THREE.IcosahedronGeometry(s, 4); b.scale(1.15, 0.92, 1); b.translate(t * W * 0.72 + (r() - 0.5) * 2, s * 0.5, (r() - 0.5) * 7);
      const p = b.attributes.position; for (let q = 0; q < p.count; q++) if (p.getY(q) < 0) p.setY(q, p.getY(q) * 0.16); b.deleteAttribute('uv'); b.deleteAttribute('normal'); puffs.push(mergeVertices(b, 0.01));
    }
    const geo = mergeGeometries(puffs); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat), a = r() * 6.283, d = spread * (0.3 + r() * 0.7); m.position.set(Math.cos(a) * d, y0 + r() * (y1 - y0), Math.sin(a) * d); m.rotation.y = r() * 6.28; m.scale.setScalar(0.9 + r() * 1.3); g.add(m);
  }
  return g;
}

/** Rings of hills that fade toward the sky. */
export function hills(colors: string[], r0: number, step: number, h: number, seed: number, mesa = false) {
  const g = new THREE.Group(), q = rand(seed);
  colors.forEach((c, i) => {
    const R = r0 + i * step, n = 180, pos: number[] = [], idx: number[] = [], f = [q() * 9, q() * 9, q() * 9];
    for (let k = 0; k <= n; k++) { const a = (k / n) * 6.2832; let y = (Math.sin(a * 5 + f[0]) * 0.5 + Math.sin(a * 11 + f[1]) * 0.3 + Math.sin(a * 23 + f[2]) * 0.14 + 1.05) * h * (0.6 + i * 0.5); if (mesa) y = Math.min(Math.max(h * 0.16, (y - h * 0.5) * 3.4), h * (0.75 + i * 0.35)); pos.push(Math.cos(a) * R, -2, Math.sin(a) * R, Math.cos(a) * R, y, Math.sin(a) * R); }
    for (let k = 0; k < n; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(idx); g.add(new THREE.Mesh(b, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, fog: false })));
  });
  return g;
}

export function trees(n: number, seed: number, place: (r: () => number) => [number, number] | null) {
  const r = rand(seed), a = new THREE.IcosahedronGeometry(1, 2), b = new THREE.IcosahedronGeometry(0.75, 2); a.translate(0, 1.5, 0); b.translate(0.35, 2.35, 0.1);
  const e = new THREE.IcosahedronGeometry(0.62, 2); e.translate(-0.62, 1.75, 0.28);
  const crown = mergeGeometries([a, b, e]), trunk = new THREE.CylinderGeometry(0.12, 0.17, 1, 7); trunk.translate(0, 0.4, 0);
  const C = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ roughness: 0.95 }), n), T = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: '#6b4a33', roughness: 1 }), n);
  const disc = new THREE.CircleGeometry(1, 18); disc.rotateX(-Math.PI / 2); const D = new THREE.InstancedMesh(disc, new THREE.MeshBasicMaterial({ color: '#26491a', transparent: true, opacity: 0.3, depthWrite: false }), n), flat = new THREE.Quaternion();
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(); let i = 0;
  for (let k = 0; k < n * 6 && i < n; k++) { const p = place(r); if (!p) continue; const s = 0.9 + r() * 1.5; M.compose(new THREE.Vector3(p[0], 0, p[1]), q.setFromAxisAngle(up, r() * 6.28), new THREE.Vector3(s, s * (0.85 + r() * 0.5), s)); C.setMatrixAt(i, M); T.setMatrixAt(i, M); D.setMatrixAt(i, M.compose(new THREE.Vector3(p[0] - s * 0.55, 0.02, p[1] + s * 0.4), flat, new THREE.Vector3(s * 1.5, 1, s * 1.15))); C.setColorAt(i, col.setHSL(0.24 + r() * 0.09, 0.42 + r() * 0.16, 0.3 + r() * 0.12)); i++; }
  C.count = T.count = D.count = i; const g = new THREE.Group(); g.add(D, C, T); return g;
}

/** Round puffs for smoke and dust. One instanced draw call. */
export class Puffs {
  mesh: THREE.InstancedMesh; private d: { p: THREE.Vector3; v: THREE.Vector3; t: number; life: number; s: number }[] = []; private i = 0; private M = new THREE.Matrix4(); private q = new THREE.Quaternion();
  constructor(private n: number, color: string, emissive = '#9fb8cf') {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color, roughness: 1, emissive, emissiveIntensity: 0.25 }), n); this.mesh.frustumCulled = false;
    for (let k = 0; k < n; k++) { this.d.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 9, life: 1, s: 0 }); this.mesh.setMatrixAt(k, this.M.makeScale(0, 0, 0)); }
  }
  emit(p: THREE.Vector3, v: THREE.Vector3, life: number, s: number) { const q = this.d[this.i++ % this.n]; q.p.copy(p); q.v.copy(v); q.t = 0; q.life = life; q.s = s; }
  step(dt: number) {
    const S = new THREE.Vector3();
    this.d.forEach((q, k) => { if (q.t > q.life) { if (q.s) { q.s = 0; this.mesh.setMatrixAt(k, this.M.makeScale(0, 0, 0)); } return; } q.t += dt; q.p.addScaledVector(q.v, dt); q.v.multiplyScalar(1 - dt * 1.4); const u = Math.min(1, q.t / q.life), s = q.s * Math.sqrt(Math.min(1, u * 5)) * (1 - u) ** 0.7 * (1 + u); this.mesh.setMatrixAt(k, this.M.compose(q.p, this.q, S.setScalar(s))); });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** The flying field: patchwork farmland, a mown strip, gates, hangar and windsock. */
export function airfield() {
  const g = new THREE.Group(), R = rand(11), S = 2048, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d')!;
  const greens = ['#7fb24a', '#8fbd55', '#a9c35c', '#6ba045', '#c9c566', '#93b94e', '#dccb72', '#78aa4d'];
  x.fillStyle = greens[0]; x.fillRect(0, 0, S, S);
  for (let row = 0; row < 9; row++) { let u = -R() * 90; while (u < S) { const w = 130 + R() * 260, v = row * 228, h = 228; x.fillStyle = greens[Math.floor(R() * greens.length)]; x.fillRect(u, v, w, h); x.save(); x.beginPath(); x.rect(u, v, w, h); x.clip(); x.globalAlpha = 0.1; x.fillStyle = '#2f5a1e'; const vert = R() > 0.5, k = 11 + R() * 12; for (let i = 0; i < 60; i++) vert ? x.fillRect(u + i * k, v, k / 2, h) : x.fillRect(u, v + i * k, w, k / 2); x.restore(); x.strokeStyle = 'rgba(66,98,38,.55)'; x.lineWidth = 5; x.strokeRect(u, v, w, h); u += w; } }
  // Home field: striped mowing and the strip itself. 1 unit = S/420 px.
  const k = S / 420, mid = S / 2, box = (ux: number, uz: number, w: number, h: number, col: string) => { x.fillStyle = col; x.fillRect(mid + ux * k, mid + uz * k, w * k, h * k); };
  box(-36, -66, 72, 132, '#8cc152'); for (let i = 0; i < 18; i++) if (i % 2) box(-36 + i * 4, -66, 4, 132, '#7eb548');
  box(-5, -54, 10, 108, '#5f6670'); for (let i = 0; i < 14; i++) box(-0.3, -48 + i * 7.2, 0.6, 3.6, '#fff'); for (let i = 0; i < 6; i++) { box(-4.2 + i * 1.5, -53, 0.8, 4, '#fff'); box(-4.2 + i * 1.5, 49, 0.8, 4, '#fff'); }
  box(34, -210, 4, 420, '#d8c7a0');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  const far = new THREE.Mesh(new THREE.CircleGeometry(900, 48), new THREE.MeshStandardMaterial({ color: '#8db65a', roughness: 1 })); far.rotation.x = -Math.PI / 2; far.position.y = -0.3; g.add(far);
  g.add(trees(420, 5, r => { const X = (r() - 0.5) * 400, Z = (r() - 0.5) * 400; if (Math.abs(X) < 42 && Math.abs(Z) < 74) return null; const line = Math.abs(((Z + 210) % 46.7) - 23) > 20 || Math.abs(X - 44) < 4; return line || r() > 0.86 ? [X, Z] : null; }));
  // Hangar.
  const H = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: '#f5f2ea', roughness: 0.8 }), red = new THREE.MeshStandardMaterial({ color: '#e4311d', roughness: 0.6 }), roof = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 14, 28, 1, false, 0, Math.PI), red), wall = new THREE.Mesh(new THREE.BoxGeometry(10, 2.6, 14), white), door = new THREE.Mesh(new THREE.BoxGeometry(7, 3.2, 0.1), new THREE.MeshStandardMaterial({ color: '#26324a' }));
  roof.rotation.set(Math.PI / 2, 0, Math.PI / 2); roof.rotation.order = 'YXZ'; roof.rotation.set(Math.PI / 2, 0, 0); roof.rotation.y = 0; roof.geometry.rotateY(Math.PI / 2 + Math.PI); roof.position.y = 2.6; wall.position.y = 1.3; door.position.set(0, 1.6, 7.02); H.add(roof, wall, door); H.position.set(-26, 0, -8); H.rotation.y = Math.PI / 2; g.add(H);
  // Windsock.
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 6, 10), white), sock = new THREE.Group(); pole.position.set(12, 3, 24); for (let i = 0; i < 5; i++) { const r0 = 0.5 - i * 0.06, s = new THREE.Mesh(new THREE.CylinderGeometry(r0 - 0.06, r0, 0.7, 18, 1, true), new THREE.MeshStandardMaterial({ color: i % 2 ? '#fff' : '#ff7a1a', side: THREE.DoubleSide, roughness: 0.9 })); s.rotation.z = -Math.PI / 2; s.position.x = 0.35 + i * 0.7; sock.add(s); } sock.position.set(12, 5.8, 24); g.add(pole, sock);
  // Race gates: fly through all five.
  const gates: THREE.Group[] = [], chk = (() => { const q = document.createElement('canvas'); q.width = 512; q.height = 32; const y = q.getContext('2d')!; for (let i = 0; i < 16; i++) { y.fillStyle = i % 2 ? '#fff' : '#e4311d'; y.fillRect(i * 32, 0, 32, 32); } const w = new THREE.CanvasTexture(q); w.colorSpace = THREE.SRGBColorSpace; return w; })();
  for (const [gx, gz, ry, gy] of [[0, -30, 0, 0], [58, -62, 0.9, 4], [74, 18, 1.57, 9], [26, 70, 0.4, 5], [-46, 34, -0.8, 2]]) { const q = new THREE.Group(), m = new THREE.MeshStandardMaterial({ map: chk.clone(), roughness: 0.5 }), a = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.42, 14, 64), m); (m.map as THREE.Texture).needsUpdate = true; q.add(a); q.position.set(gx, gy + 4.4, gz); q.rotation.y = ry; if (gy) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, gy + 1, 8), white); p.position.y = -4.4 - gy / 2; q.add(p); } q.userData.mat = m; gates.push(q); g.add(q); }
  return { group: g, sock, gates };
}
