import '@fontsource-variable/anybody/standard.css';
import * as THREE from 'three';
import { buildPlane, SHAPES, type PlaneOpts } from '../src/three/plane';
import { buildCar, CARS, type CarOpts } from '../src/three/car';
import { buildGear, type GearOpts } from '../src/three/gear';
import { studioLights, frameTo } from '../src/three/light';

const canvas = document.querySelector('canvas')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(); studioLights(scene, renderer);
const cam = new THREE.PerspectiveCamera(24, 4 / 3, 0.01, 50);

declare global { interface Window { ready: Promise<unknown>; shapes: string[]; cars: string[]; shot: (o: any) => string } }
window.ready = document.fonts.load('900 40px "Anybody Variable"');
window.shapes = Object.keys(SHAPES); window.cars = Object.keys(CARS);

const res = { value: new THREE.Vector2(1, 1) };
/** Soft contact shadow under the tires. */
function contact(w: number, l: number) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!, r = g.createRadialGradient(128, 128, 20, 128, 128, 128); r.addColorStop(0, 'rgba(20,12,8,.62)'); r.addColorStop(0.55, 'rgba(20,12,8,.4)'); r.addColorStop(1, 'rgba(20,12,8,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  // Fade out before the edge of the picture, so the shadow never ends in a straight cut.
  mat.onBeforeCompile = s => { s.uniforms.uRes = res; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec2 uRes;\nvoid main() {').replace('#include <dithering_fragment>', '#include <dithering_fragment>\nvec2 q = gl_FragCoord.xy / uRes; vec2 e = smoothstep(vec2(0.0), vec2(0.16, 0.14), min(q, 1.0 - q)); gl_FragColor.a *= e.x * e.y;'); };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, l * 1.35), mat); m.rotation.x = -Math.PI / 2; m.position.y = 0.002; m.userData.noFrame = true; return m;
}

let current: THREE.Object3D | null = null, key = '';
window.shot = (o: { plane?: PlaneOpts; car?: CarOpts; gear?: GearOpts; w: number; h: number; yaw: number; pitch: number; roll?: number; ortho?: boolean; fill?: number; bg?: string; deflect?: number }) => {
  const k = JSON.stringify(o.plane ?? o.car ?? o.gear);
  if (k !== key) {
    if (current) scene.remove(current);
    if (o.car) { const m = buildCar(o.car); m.setSteer(0.35); current = m.root; current.add(contact(m.shape.track + m.shape.tireW, 1.12)); }
    else if (o.gear) { const m = buildGear(o.gear); m.setSticks(0.25, -0.2, 0, 0.3); current = m.root; const b = new THREE.Box3().setFromObject(current), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), q = contact(s.x * 0.86, s.z * 0.9); q.position.x = c.x; q.position.z = c.z; current.add(q); }
    else {
    const m = buildPlane(o.plane!); m.props.forEach((p, i) => (p.rotation.z = 0.5 + i));
    if (o.deflect) m.setControls(o.deflect, o.deflect, o.deflect);
    current = m.root; }
    scene.add(current!); key = k;
  }
  renderer.setPixelRatio(1); renderer.setSize(o.w, o.h, false); res.value.set(o.w, o.h);
  scene.background = o.bg ? new THREE.Color(o.bg) : null;
  current!.rotation.set(0, 0, 0); current!.rotation.order = 'YXZ'; current!.rotation.z = o.roll ?? 0;
  const c = frameTo(current!, cam, o.w / o.h, o.yaw, o.pitch, o.fill ?? 0.92, o.ortho);
  renderer.render(scene, c);
  return canvas.toDataURL('image/png');
};
