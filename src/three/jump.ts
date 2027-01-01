import * as THREE from 'three';
import { Stage } from './stage';
import { buildCar } from './car';
import { baseScene, clouds, hills, DUST, rand } from './world';

export interface JumpApi { set(p: number): void; start(): void; onAir?: (d: { feet: number; deg: number }) => void }

/** One jump, scrubbed by scroll. Everything, dust included, is a pure function of progress, so it runs backwards too. */
export function createJump(canvas: HTMLCanvasElement): JumpApi {
  let want = 0, p = 0; const stage = new Stage(canvas, 34, frame), cam = stage.camera, { scene, sun } = baseScene(stage.renderer, DUST, 40, 330);
  scene.add(clouds(9, 14, 190, 26, 52, '#fff3dd'), hills(['#cf7443', '#e09a63', '#efc08d'], 120, 60, 17, 6, true));
  const r = rand(3), c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d')!; g.fillStyle = '#e6a873'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) { g.fillStyle = ['#dc9860', '#efb988', '#d08a52', '#f3c597'][i % 4]; g.globalAlpha = 0.35; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 2 + r() * 13, 1 + r() * 4, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 26); t.anisotropy = 8;
  const dirt = new THREE.MeshStandardMaterial({ map: t, roughness: 1 }), ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), dirt); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // Ramps: take-off at z=0 rising toward -Z, landing at -9.
  const ramp = (z0: number, z1: number, h: number, flip: boolean) => { const s = new THREE.Shape(), L = Math.abs(z1 - z0); s.moveTo(0, 0); s.quadraticCurveTo(L * 0.6, h * 0.16, L, h); s.lineTo(L + h * 0.9, 0); s.closePath(); const q = new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.2, bevelSegments: 4, curveSegments: 24 }); q.translate(0, 0, -1.1); q.rotateY(flip ? -Math.PI / 2 : Math.PI / 2); const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: '#dd9058', roughness: 1 })); m.position.z = flip ? z1 : z0; m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  ramp(2.6, 0, 1.0, false); ramp(-8.6, -11.4, 0.8, true);
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#c9744a', roughness: 1, flatShading: true }), 150), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion();
  for (let i = 0; i < 150; i++) { const x = (r() > 0.4 ? -1 : 1) * (2.4 + r() * 34), s = (0.05 + r() ** 3 * 1.1) * (x > 0 && x < 12 ? 0.22 : 1); M.compose(new THREE.Vector3(x, s * 0.3, 14 - r() * 60), Q.setFromEuler(E.set(r() * 6, r() * 6, r() * 6)), new THREE.Vector3(s, s * 0.7, s)); rocks.setMatrixAt(i, M); } rocks.castShadow = rocks.receiveShadow = true; scene.add(rocks);
  // Track flags.
  for (let i = 0; i < 9; i++) for (const x of [-2.6]) { const z = 7 - i * 3.1, pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 6), new THREE.MeshStandardMaterial({ color: '#fff' })), fl = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.24), new THREE.MeshStandardMaterial({ color: i % 2 ? '#ffc21a' : '#1f6fe0', side: THREE.DoubleSide })); if (z > -1 && z < 3.4 || z < -7.6 && z > -12.6) continue; pole.position.set(x, 0.45, z); fl.rotation.y = Math.PI / 2; fl.position.set(x, 0.78, z - 0.2); scene.add(pole, fl); }
  const car = buildCar({ shape: 'monster', livery: { scheme: 'flame', base: '#1f6fe0', trim: '#ffc21a', accent: '#e4311d', rim: '#ffffff', number: '3' } }), rig = new THREE.Group(); car.root.position.y = -0.3; rig.add(car.root); rig.scale.setScalar(1.25); scene.add(rig);
  // The words stand behind the truck and slide through as it goes.
  const word = (lines: string[], from: number, to: number) => { const q = document.createElement('canvas'), y = q.getContext('2d')!, F = '900 300px "Anybody Variable","Arial Black",sans-serif'; y.font = F; const w = Math.max(...lines.map(l => y.measureText(l).width)) + 60; q.width = w; q.height = 300 * lines.length; y.font = F; y.textBaseline = 'alphabetic'; y.textAlign = 'center'; lines.forEach((l, i) => { const b = 300 * i + 268; for (let k = 14; k > 0; k--) { y.fillStyle = '#b9532a'; y.fillText(l, w / 2 + k, b + k * 0.9); } y.fillStyle = '#fff'; y.fillText(l, w / 2, b); }); const tx = new THREE.CanvasTexture(q); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, q.height / w), new THREE.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: 0.35, fog: false, toneMapped: false })); m.userData = { from, to, ratio: q.height / w }; return m; };
  let signs = new THREE.Group(); const raise = () => { scene.remove(signs); signs = new THREE.Group(); const t = stage.w / stage.h < 0.85; signs.add(...(t ? [word(['Scroll.'], -1, 0.17), word(['Send', 'it.'], 0.2, 0.7), word(['Stuck', 'it.'], 0.73, 2)] : [word(['Scroll.'], -1, 0.17), word(['Send it.'], 0.2, 0.7), word(['Stuck it.'], 0.73, 2)])); scene.add(signs); }; raise(); let was = stage.w / stage.h < 0.85; stage.onResize = () => { const t = stage.w / stage.h < 0.85; if (t !== was) { was = t; raise(); } };
  const N = 150, dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: '#f2c79a', roughness: 1, emissive: '#d98e55', emissiveIntensity: 0.3 }), N), seeds = Array.from({ length: N }, () => [r(), r(), r(), r()]); dust.frustumCulled = false; scene.add(dust);

  const T0 = 0.8, T1 = 2.5, END = 3.55, V = 6.2, H = 1.1, lift = 0.375, S = new THREE.Vector3(), P = new THREE.Vector3(), L = new THREE.Vector3();
  const rampY = (z: number) => { const k = THREE.MathUtils.clamp((2.6 - z) / 2.6, 0, 1); return k * k * 1.0; };
  const landY = (z: number) => { const k = THREE.MathUtils.clamp((z + 11.4) / 2.8, 0, 1); return k * k * 0.8; };
  /** Car pose at time s. */
  function pose(s: number, o: THREE.Vector3): { pitch: number; air: boolean } {
    if (s < T0) { const z = 5.1 - (s / T0) * 5.1, y = rampY(z); return o.set(0, y + lift, z), { pitch: z < 2.6 ? Math.atan(((2.6 - z) / 2.6) * 0.77) : 0, air: false }; }
    if (s < T1) { const k = (s - T0) / (T1 - T0), z = -k * 9.1, y = THREE.MathUtils.lerp(1, 0.74, k) + Math.sin(k * Math.PI) * (H + 1.0), e = k * k * (3 - 2 * k); return o.set(0, y + lift, z), { pitch: 0.65 + e * (Math.PI * 2 - 1.14), air: true }; }
    const k = (s - T1) / (END - T1), z = -9.1 - (1 - (1 - k) ** 2) * 5.2, y = landY(z); return o.set(Math.sin(k * 2.2) * 0.22, y + lift - Math.sin(Math.min(1, k * 5) * Math.PI) * 0.07, z), { pitch: Math.PI * 2 - (z > -11.4 ? 0.5 * Math.max(0, (z + 11.4) / 2.3) : 0), air: false };
  }
  function frame(dt: number, now: number) {
    p += (want - p) * (1 - Math.exp(-dt * 7)); const s = p * END, a = pose(s, P), k = Math.max(0, (s - T1) / (END - T1));
    rig.position.copy(P); rig.rotation.set(a.pitch, k * k * 1.15, a.air ? Math.sin(((s - T0) / (T1 - T0)) * Math.PI) * 0.16 : 0, 'YXZ');
    car.wheels.forEach(w => (w.rotation.x = -(s * 24 + now * (a.air ? 1.2 : 0)))); car.setSteer(k * 0.45 + (a.air ? 0.1 : 0)); car.body.position.y = car.shape.ride + (a.air ? 0.022 : k > 0 && k < 0.25 ? -0.05 * Math.sin(k * 4 * Math.PI) : 0);
    // Dust: bursts at take-off, at landing, and a trail while on the ground.
    for (let i = 0; i < N; i++) { const q = seeds[i], birth = i < 46 ? 0.1 + (i / 46) * 0.75 : i < 104 ? T1 + q[3] * 0.1 : T1 + ((i - 104) / 46) * 0.95, age = s - birth; if (age <= 0 || age > 1.5) { dust.setMatrixAt(i, M.makeScale(0, 0, 0)); continue; } pose(birth, L); const big = i >= 46 && i < 104, sp = big ? 2.1 : 0.8, e = 1 - Math.exp(-age * 2.4); const sz = (big ? 0.13 + q[2] * 0.24 : 0.07 + q[2] * 0.13) * Math.sqrt(Math.min(1, age * 6)) * (1 - age / 1.5) ** 0.6 * (1 + age); M.compose(S.set(L.x + (i % 2 ? 0.36 : -0.36) + (q[0] - 0.5) * sp * e * 1.3, L.y - lift + 0.06 + q[1] * sp * 0.62 * e, L.z + 0.45 + (q[3] * 0.9 - 0.1) * sp * e), Q.identity(), new THREE.Vector3(sz, sz, sz)); dust.setMatrixAt(i, M); } dust.instanceMatrix.needsUpdate = true;
    const tall = stage.w / stage.h < 0.85, d = tall ? 7.2 : 4.5, sw = Math.sin(now * 0.3) * 0.12; cam.position.set(d * (1 - p * 0.14) + sw, 0.62 + P.y * 0.34 + p * 0.5, P.z - 1.5 - p * 2.1 + (tall ? 0.4 : 0)); L.set(0, P.y * 0.84 + (tall ? 0.25 : 0.2), P.z - (tall ? 0 : 0.55) + Math.sin(now * 0.23) * 0.05); cam.lookAt(L); cam.updateMatrixWorld();
    const D = 10.5, vh = 2 * D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), vw = vh * cam.aspect, ss = THREE.MathUtils.smoothstep;
    for (const m of signs.children) { const u = m.userData, w = Math.min(vw * (tall ? 0.9 : 0.86), (vh * (tall ? 0.34 : 0.56)) / u.ratio), off = (1 - ss(p, u.from - 0.09, u.from + 0.03)) - ss(p, u.to - 0.03, u.to + 0.09) + (Math.max(0, Math.min(1, (u.from + Math.min(1, u.to)) / 2)) - p) * 0.14; m.visible = Math.abs(off) < 0.98; m.scale.setScalar(w); m.quaternion.copy(cam.quaternion); m.position.set(off * vw * 1.15, vh * (tall ? 0.2 : 0.13), -D).applyMatrix4(cam.matrixWorld); }
    sun.position.copy(P).add(S.set(6, 9, 3)); sun.target.position.copy(P); stage.renderer.render(scene, cam);
    api.onAir?.({ feet: Math.max(0, (P.y - lift) * 3.1), deg: a.air ? Math.round(THREE.MathUtils.radToDeg(a.pitch - 0.65)) : s >= T1 ? 360 : 0 });
  }
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); sun.shadow.camera.updateProjectionMatrix();
  const api: JumpApi = { set(v) { want = THREE.MathUtils.clamp(v, 0, 1); }, start() { p = want; stage.start(); } };
  return api;
}
