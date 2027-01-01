import * as THREE from 'three';

/** A soft daylight environment painted by hand: blue above, warm at the horizon, bright key panel. */
export function skyEnvironment(renderer: THREE.WebGLRenderer, top = '#5fb2ff', mid = '#ffffff', low = '#a9b89a'): THREE.Texture {
  const s = new THREE.Scene(), geo = new THREE.SphereGeometry(10, 32, 24), col: number[] = [], p = geo.attributes.position;
  const T = new THREE.Color(top), M = new THREE.Color(mid), B = new THREE.Color(low), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; y > 0 ? c.copy(M).lerp(T, Math.pow(y, 0.6)) : c.copy(M).lerp(B, Math.min(1, -y * 5)); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const panel = (x: number, y: number, z: number, w: number, h: number, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel(5, 7, 3, 5, 2.4, 7); panel(-7, 3, -2, 1.2, 5, 4);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}

export function studioLights(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  scene.environment = skyEnvironment(renderer); scene.environmentIntensity = 0.62;
  const key = new THREE.DirectionalLight('#fff3de', 2.5); key.position.set(1.6, 2.6, 0.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.008;
  Object.assign(key.shadow.camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -0.9, near: 0.1, far: 7 });
  const rim = new THREE.DirectionalLight('#a9d4ff', 1.0); rim.position.set(-2, 1, -2);
  scene.add(key, rim); return key;
}

const ortho = new THREE.OrthographicCamera();
/** Aim a camera at an object from yaw/pitch and fit it tightly to the frame. */
export function frameTo(obj: THREE.Object3D, cam: THREE.PerspectiveCamera, aspect: number, yaw: number, pitch: number, fill = 0.92, useOrtho = false): THREE.Camera {
  obj.updateMatrixWorld(true);
  const pts: THREE.Vector3[] = [], v = new THREE.Vector3();
  obj.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || !m.visible || m.name === 'disc' || m.userData.noFrame) return; const p = m.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 160)); for (let i = 0; i < p.count; i += step) pts.push(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).clone()); });
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const c: THREE.Camera = useOrtho ? ortho : cam;
  c.up.set(0, 1, 0); if (Math.abs(pitch) > 1.55) c.up.set(0, 0, -Math.sign(pitch));
  const target = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3());
  if (!useOrtho) { cam.aspect = aspect; cam.updateProjectionMatrix(); }
  let dist = 4;
  for (let k = 0; k < 7; k++) {
    c.position.copy(target).addScaledVector(dir, dist); c.lookAt(target); c.updateMatrixWorld(true);
    const inv = c.matrixWorldInverse.copy(c.matrixWorld).invert(), t = useOrtho ? 1 : Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of pts) { v.copy(p).applyMatrix4(inv); const d = useOrtho ? 1 : -v.z * t; const x = v.x / (d * (useOrtho ? 1 : aspect)), y = v.y / d; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const right = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1);
    const sx = useOrtho ? 1 : dist * t * aspect, sy = useOrtho ? 1 : dist * t;
    target.addScaledVector(right, ((x0 + x1) / 2) * sx).addScaledVector(up, ((y0 + y1) / 2) * sy);
    if (useOrtho) { const hw = (x1 - x0) / 2 / fill, hh = (y1 - y0) / 2 / fill, H = Math.max(hh, hw / aspect); Object.assign(ortho, { left: -H * aspect, right: H * aspect, top: H, bottom: -H, near: 0.01, far: 20 }); ortho.updateProjectionMatrix(); }
    else dist *= Math.max((x1 - x0) / 2, (y1 - y0) / 2) / fill;
  }
  c.position.copy(target).addScaledVector(dir, useOrtho ? 4 : dist); c.lookAt(target); c.updateMatrixWorld(true); return c;
}
