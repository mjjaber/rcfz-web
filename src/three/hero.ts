import * as THREE from 'three';
import { Stage } from './stage';
import { buildPlane, type PlaneOpts } from './plane';
import { airfield, baseScene, clouds, hills, Puffs, DAY } from './world';
import { Banner } from './banner';
import { Flight, M_PER_UNIT, type Sticks } from './flight';

export interface Telemetry { mph: number; feet: number; thr: number; gates: number; state: 'demo' | 'live' | 'crashed'; homing: boolean }
export interface HeroApi { sticks: Sticks; engage(): void; release(): void; live: boolean; onTelemetry?: (t: Telemetry) => void; onSticks?: (s: Sticks) => void; start(): void; still(): void; stop(): void; resume(): void }

export const HERO_PLANE: PlaneOpts = { shape: 'aerobat', spanMm: 1400, lengthMm: 1250, livery: { scheme: 'sunburst', base: '#ffffff', trim: '#e4311d', accent: '#ffc21a' } };

export function createHero(canvas: HTMLCanvasElement): HeroApi {
  const sticks: Sticks = { ail: 0, ele: 0, rud: 0, thr: 0.55 }, flight = new Flight();
  const stage = new Stage(canvas, 40, frame), { scene, sun } = baseScene(stage.renderer, DAY, 90, 520), cam = stage.camera;
  const field = airfield(), sky = clouds(30, 21, 270, 26, 66), high = clouds(9, 8, 420, 90, 130);
  scene.add(field.group, sky, high, hills(['#9cc7a0', '#a9cfcf', '#bcdcec'], 330, 90, 15, 3));
  field.gates.forEach(g => g.scale.setScalar(0.001));
  const plane = buildPlane(HERO_PLANE), ship = new THREE.Group(); ship.rotation.order = 'YXZ'; ship.add(plane.root); scene.add(ship);
  const smoke = new Puffs(280, '#ffffff', '#cfe2f5'), dust = new Puffs(40, '#d9c49a', '#8a744a'); scene.add(smoke.mesh, dust.mesh);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.55, 28), new THREE.MeshBasicMaterial({ color: '#1f3a12', transparent: true, opacity: 0.3, depthWrite: false })); blob.rotation.x = -Math.PI / 2; scene.add(blob);
  const tall = () => stage.w / stage.h < 0.85;
  let banner = mk(), mode: 'demo' | 'live' | 'crashed' = 'demo', clock = 0, idle = 0, crash = 0, gates = 0, puff = 0, thrShown = 0.55; const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), look = new THREE.Vector3(), eye = new THREE.Vector3(), shown: Sticks = { ail: 0, ele: 0, rud: 0, thr: 0.55 };
  function mk() { const b = tall() ? new Banner(['RCFLY', 'DESIGN', '.COM'], 1.2, 0.8, 0.26) : new Banner(['RCFLYDESIGN.COM'], 4.3, 0.56, 0.6); scene.add(b.group); return b; }
  let wasTall = tall(); stage.onResize = () => { if (tall() !== wasTall) { wasTall = tall(); scene.remove(banner.group); banner = mk(); if (mode === 'demo') pathPose(clock, true); else banner.group.visible = false; if (!stage.running) still(); } };

  // Demo: one long lazy circuit, tow banner out, camera flying formation beside it.
  const R = 74, W = 0.15;
  function pathAt(t: number, o: THREE.Vector3) { const a = t * W; return o.set(Math.cos(a) * R, 15 + Math.sin(a * 2.3) * 2.2 + Math.sin(t * 0.9) * 0.16, Math.sin(a) * R * 0.86); }
  function pathPose(t: number, fresh = false) {
    pathAt(t, A); pathAt(t + 0.05, B); C.copy(B).sub(A).normalize(); const head = Math.atan2(-C.x, -C.z), bank = Math.sin(t * 0.7) * 0.07 + 0.16; ship.position.copy(A); ship.rotation.set(Math.asin(C.y) + 0.03 + Math.sin(t * 1.3) * 0.015, head, -bank);
    shown.ail = Math.sin(t * 1.9) * 0.22 + 0.05; shown.ele = Math.sin(t * 1.3 + 1) * 0.2; shown.rud = Math.sin(t * 0.8) * 0.18; shown.thr = 0.55 + Math.sin(t * 0.5) * 0.06;
    if (fresh) { const far: THREE.Vector3[] = []; for (let i = 0; i < 260; i++) far.push(pathAt(t - i * 0.006 * 1, new THREE.Vector3())); tail(B); banner.reset(B, C.clone().negate()); (banner as unknown as { trail: THREE.Vector3[] }).trail = far.map(p => p.addScaledVector(C, -plane.length * 0.5)); }
    return C;
  }
  const tail = (o: THREE.Vector3) => o.set(0, 0.01, plane.length * 0.5).applyQuaternion(ship.quaternion).add(ship.position);
  function demoCam(dt: number, snap = false) {
    const f = pathPose(clock).clone(), right = look.set(-f.z, 0, f.x).normalize(), t = tall(), d = t ? 2.6 / (stage.w / stage.h) ** 0.75 + 3.2 : Math.max(6.5, 10.9 / (stage.w / stage.h)), sway = Math.sin(clock * 0.21) * 0.9;
    // Stand off to the plane's right so the banner reads left to right.
    eye.copy(A).addScaledVector(right, d).addScaledVector(f, t ? -0.5 + sway * 0.3 : -0.9 + sway).add(C.set(0, t ? -0.5 : -0.75 + Math.sin(clock * 0.17) * 0.35, 0)); const q = A.clone().addScaledVector(f, t ? -0.72 : -1.95).add(C.set(0, t ? -0.5 : -0.58, 0));
    const k = snap ? 1 : 1 - Math.exp(-dt * (mode === 'demo' ? blend : 8)); cam.position.lerp(eye, k); target.lerp(q, k); cam.up.set(0, 1, 0); cam.lookAt(target);
  }
  const key = new THREE.Vector3(5, 10, -4), target = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), camUp = new THREE.Vector3(0, 1, 0); let blend = 60;

  function explode() {
    mode = 'crashed'; crash = 0; gates = 0;
    plane.root.children[0].children.forEach((c, i) => { const u = c.userData; u.p ??= c.position.clone(); u.q ??= c.quaternion.clone(); u.v = new THREE.Vector3((Math.random() - 0.5) * 3, 1.5 + Math.random() * 3.2, (Math.random() - 0.5) * 3).applyQuaternion(ship.quaternion.clone().invert()); u.w = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(9 + i * 0.1); });
    for (let i = 0; i < 34; i++) dust.emit(A.copy(ship.position).add(B.set((Math.random() - 0.5) * 0.8, 0, (Math.random() - 0.5) * 0.8)), B.set((Math.random() - 0.5) * 5, Math.random() * 3.4, (Math.random() - 0.5) * 5), 1 + Math.random(), 0.16 + Math.random() * 0.22);
  }
  function mend() { plane.root.children[0].children.forEach(c => { if (c.userData.p) { c.position.copy(c.userData.p); c.quaternion.copy(c.userData.q); } }); }
  const resetGates = () => { gates = 0; field.gates.forEach(g => { g.userData.hit = false; g.userData.mat.emissiveIntensity = 0; }); };
  function respawn() { mend(); resetGates(); flight.reset(A.set(0, 9, 46), 0); mode = 'live'; idle = 0; cam.position.set(0, 10, 52); target.copy(flight.pos); camUp.set(0, 1, 0); }

  function frame(dt: number, now: number) {
    clock += dt;
    if (mode === 'demo') { blend = Math.min(60, blend + dt * 14); demoCam(dt); tail(B); banner.step(B, now, dt); }
    else if (mode === 'live') {
      const s = sticks, still = Math.abs(s.ail) + Math.abs(s.ele) + Math.abs(s.rud) < 0.02; idle = still ? idle + dt : 0; Object.assign(shown, s);
      if (flight.step(dt, s) === 'crash') explode();
      ship.position.copy(flight.pos); ship.quaternion.copy(flight.q); tail(B); banner.step(B, now, dt);
      for (const g of field.gates) if (!g.userData.hit && g.position.distanceTo(flight.pos) < 3.9) { g.userData.hit = true; gates++; g.userData.mat.emissive.set('#ffc21a'); g.userData.mat.emissiveIntensity = 0.9; g.userData.mat.emissiveMap = g.userData.mat.map; g.userData.mat.needsUpdate = true; }
      puff += dt * (26 + s.thr * 74); while (puff > 1) { puff--; smoke.emit(A.copy(B).addScaledVector(flight.vel, -puff * 0.015), C.copy(flight.vel).multiplyScalar(0.05).add(look.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.5)), 2.6, 0.045 + Math.random() * 0.035); }
      // Chase camera: behind and a little above, with lag so manoeuvres read.
      const f = A.copy(flight.fwd), flat = B.set(f.x, f.y * 0.45, f.z).normalize(), dist = (tall() ? 4.9 : 3.5) + flight.speed * 0.045; eye.copy(flight.pos).addScaledVector(flat, -dist).add(C.set(0, 0.85, 0)); eye.y = Math.max(0.55, eye.y); cam.position.lerp(eye, 1 - Math.exp(-dt * 4.2)); target.lerp(look.copy(flight.pos).addScaledVector(f, 1.6).add(C.set(0, tall() ? -0.5 : -0.35, 0)), 1 - Math.exp(-dt * 9)); camUp.lerp(C.copy(UP).applyQuaternion(flight.q).multiplyScalar(0.28).add(UP), 1 - Math.exp(-dt * 3)).normalize(); cam.up.copy(camUp); cam.lookAt(target);
      if (idle > 25) release();
    } else {
      crash += dt; plane.root.children[0].children.forEach(c => { const u = c.userData; if (!u.v) return; u.v.add(C.set(0, -7 * dt, 0).applyQuaternion(ship.quaternion.clone().invert())); c.position.addScaledVector(u.v, dt); const wy = c.getWorldPosition(C).y; if (wy < 0.05) { u.v.multiplyScalar(0.55).add(C.set(0, 1.1, 0).applyQuaternion(ship.quaternion.clone().invert())); u.w.multiplyScalar(0.5); if (crash > 1.3) u.v.set(0, 0, 0); } c.rotation.x += u.w.x * dt; c.rotation.y += u.w.y * dt; c.rotation.z += u.w.z * dt; });
      cam.position.y = Math.max(0.8, cam.position.y); target.lerp(ship.position, 1 - Math.exp(-dt * 6)); cam.lookAt(target); banner.step(B, now, dt); if (crash > 2.3) respawn();
    }
    thrShown += (shown.thr - thrShown) * Math.min(1, dt * 6); plane.setControls(shown.ail, shown.ele, shown.rud); plane.spin(dt, mode === 'crashed' ? 0 : thrShown); blur(mode === 'crashed' ? 0 : 1);
    smoke.step(dt); dust.step(dt); field.sock.rotation.y = 0.5 + Math.sin(now * 0.7) * 0.2; field.sock.rotation.z = -0.12 + Math.sin(now * 2.1) * 0.05; sky.rotation.y += dt * 0.0022;
    // Gates inflate when someone takes over and fold away for the demo.
    for (const g of field.gates) { const k = g.scale.x + ((mode === 'demo' ? 0.001 : 1) - g.scale.x) * Math.min(1, dt * 3); g.scale.setScalar(k); g.visible = k > 0.02; }
    light(); stage.renderer.render(scene, cam);
    api.onTelemetry?.({ mph: Math.round((mode === 'demo' ? 11 : mode === 'live' ? flight.speed : 0) * M_PER_UNIT * 2.237), feet: Math.max(0, Math.round(ship.position.y * M_PER_UNIT * 3.281)), thr: thrShown, gates, state: mode, homing: flight.homing }); if (mode === 'demo') api.onSticks?.(shown);
  }
  function blur(k: number) { for (const r of plane.props) { const d = r.userData.disc as THREE.Mesh | undefined; if (d) (d.material as THREE.MeshBasicMaterial).opacity = 0.34 * k; (r.userData.blades as THREE.Object3D[] | undefined)?.forEach((b, i) => (b.visible = !k || i === 0)); } }
  function light() { if (mode === 'demo') key.copy(cam.position).sub(ship.position).setY(0).normalize().multiplyScalar(6).setY(8); else key.lerp(C.set(5, 10, -4), 0.02); sun.position.copy(ship.position).add(key); sun.target.position.copy(ship.position); blob.position.set(ship.position.x, 0.03, ship.position.z); const h = ship.position.y; blob.scale.setScalar(1 + h * 0.03); (blob.material as THREE.MeshBasicMaterial).opacity = 0.34 * Math.max(0.15, 1 - h / 50); }
  function engage() { if (mode !== 'demo') { idle = 0; return; } const f = pathPose(clock).clone(); flight.pos.copy(ship.position); flight.q.copy(ship.quaternion); flight.vel.copy(f).multiplyScalar(11); flight.speed = 11; flight.homing = false; camUp.set(0, 1, 0); banner.release(flight.vel); mode = 'live'; idle = 0; resetGates(); api.live = true; }
  function release() { if (mode === 'demo') return; mend(); mode = 'demo'; api.live = false; blend = 1.2; clock = Math.atan2(ship.position.z / 0.86, ship.position.x) / W + 2; pathPose(clock, true); Object.assign(sticks, { ail: 0, ele: 0, rud: 0, thr: 0.55 }); }
  function still() { clock = 7.4; pathPose(clock, true); demoCam(0, true); for (let i = 0; i < 3; i++) { tail(B); banner.step(B, 2, 0); } plane.setControls(0.15, 0.1, 0); blur(1); light(); stage.renderer.render(scene, cam); }

  const api: HeroApi = { sticks, engage, release, live: false, start() { clock = 7.4; pathPose(clock, true); demoCam(0, true); stage.start(); }, still, stop: () => stage.stop(), resume: () => stage.start() };
  return api;
}
