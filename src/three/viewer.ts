import * as THREE from 'three';
import { Stage } from './stage';
import { studioLights, frameTo } from './light';
import { buildPlane } from './plane';
import { buildCar } from './car';
import { buildGear } from './gear';
import type { ModelSpec } from '../lib/types';

export interface ViewerApi { play(what: 'ail' | 'ele' | 'rud' | 'thr' | 'steer' | 'drive' | 'squat'): void }

/** Product turntable: drag to spin, buttons to work the controls. */
export function createViewer(canvas: HTMLCanvasElement, spec: ModelSpec, still: boolean): ViewerApi {
  const stage = new Stage(canvas, 24, frame, { alpha: true, maxDpr: 2 }), scene = new THREE.Scene(); studioLights(scene, stage.renderer);
  const P = spec.kind === 'plane' ? buildPlane(spec.plane) : null, C = spec.kind === 'car' ? buildCar(spec.car) : null, G = spec.kind === 'gear' ? buildGear(spec.gear) : null, obj = (P ?? C ?? G)!.root, pivot = new THREE.Group(); scene.add(pivot); pivot.add(obj);
  const box = new THREE.Box3().setFromObject(obj), mid = box.getCenter(new THREE.Vector3()); obj.position.sub(mid);
  let yaw = 2.5, pitch = spec.kind === 'plane' ? 0.38 : 0.26, vy = 0, drag: [number, number] | null = null, touched = false, act = '', t0 = 0, dist = 3, thr = 0.1;
  const fit = () => { let far = 0; for (let i = 0; i < 8; i++) { const c = frameTo(obj, stage.camera, stage.w / stage.h, (i / 8) * 6.283, pitch, 0.9); far = Math.max(far, c.position.length()); } dist = far * 0.97; }; fit(); stage.onResize = () => { fit(); if (!stage.running) frame(0, 0); };
  canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; touched = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!drag) return; vy = -(e.clientX - drag[0]) * 0.008; yaw += vy; if (e.pointerType === 'mouse') pitch = THREE.MathUtils.clamp(pitch + (e.clientY - drag[1]) * 0.006, -0.7, 1.35); drag = [e.clientX, e.clientY]; if (!stage.running) frame(0, 0); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => (drag = null));
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-0.16, 0], ArrowRight: [0.16, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]; if (!k) return; e.preventDefault(); touched = true; yaw += k[0]; pitch = THREE.MathUtils.clamp(pitch + k[1], -0.7, 1.35); if (!stage.running) frame(0, 0); });
  function frame(dt: number, now: number) {
    if (!drag) { yaw += vy; vy *= Math.exp(-dt * 4); if (!touched) yaw += dt * 0.28; }
    const u = act ? (now - t0) / 1.8 : 2, w = u < 1 ? Math.sin(u * Math.PI * 4) * Math.sin(u * Math.PI) : 0; if (u > 1) act = '';
    if (P) { P.setControls(act === 'ail' ? w : 0, act === 'ele' ? w : 0, act === 'rud' ? w : 0); thr += ((act === 'thr' ? 1 : 0.02) - thr) * Math.min(1, dt * 3); P.spin(dt, thr - 0.25); pivot.rotation.z = act === 'ail' ? -w * 0.25 : 0; pivot.rotation.x = act === 'ele' ? w * 0.18 : 0; for (const r of P.props) { const d = r.userData.disc as THREE.Mesh | undefined; if (d) (d.material as THREE.MeshBasicMaterial).opacity = thr * 0.4; } }
    if (C) { C.setSteer(act === 'steer' ? w * 0.5 : 0.28); if (act === 'drive') C.roll(dt * 2.4 * Math.sin(Math.min(1, u) * Math.PI)); C.body.position.y = C.shape.ride + (act === 'squat' ? -Math.abs(w) * 0.05 : 0); }
    if (G) G.setSticks(act === 'ail' ? w : 0, act === 'ail' ? Math.cos(u * 9) * Math.sin(Math.min(1, u) * Math.PI) : 0, act === 'thr' ? w : 0, act === 'thr' ? Math.sin(Math.min(1, u) * Math.PI) : 0);
    const c = stage.camera; c.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist); c.lookAt(0, 0, 0); stage.renderer.render(scene, c);
  }
  if (still) frame(0, 0); else stage.start();
  return { play(k) { act = k; t0 = performance.now() / 1000; if (still) { stage.start(); setTimeout(() => stage.stop(), 1900); } } };
}
