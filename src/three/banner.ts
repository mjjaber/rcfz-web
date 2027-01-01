import * as THREE from 'three';

/** A towed advertising banner. It trails along the path the tow plane has actually flown. */
export class Banner {
  group = new THREE.Group(); free = false;
  private geo: THREE.BufferGeometry; private trail: THREE.Vector3[] = []; private N = 46; private M = 5; private rope: THREE.Line; private vel = new THREE.Vector3(); private drop = 0; private mats: THREE.Material[] = [];
  constructor(lines: string[], public len: number, public h: number, private gap = 0.7) {
    const H = 512, W = Math.round((H * len) / h), draw = () => {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#e4311d'; g.fillRect(0, 0, W, H * 0.055); g.fillRect(0, H * 0.945, W, H * 0.055);
      g.fillStyle = '#0b2a5b'; g.textAlign = 'center'; g.textBaseline = 'middle'; const fs = (H * 0.8) / lines.length;
      lines.forEach((t, i) => { g.font = `900 ${fs}px "Anybody Variable","Arial Black",sans-serif`; const w = g.measureText(t).width; g.save(); g.translate(W / 2, H * 0.52 + (i - (lines.length - 1) / 2) * fs * 0.98); g.scale((W * 0.94) / w, 1); g.fillText(t, 0, fs * 0.05); g.restore(); });
      const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; q.anisotropy = 8; return q;
    };
    const t = draw(), N = this.N, M = this.M, uvA: number[] = [], uvB: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { uvA.push(1 - i / N, j / M); uvB.push(i / N, j / M); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * (M + 1) * 3), 3)); this.geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvA, 2)); this.geo.setIndex(idx);
    const back = this.geo.clone(); back.setAttribute('position', this.geo.attributes.position); back.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((N + 1) * (M + 1) * 3), 3)); back.setAttribute('uv', new THREE.Float32BufferAttribute(uvB, 2));
    const mk = (side: THREE.Side) => { const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.34 }); this.mats.push(m); return m; };
    for (const [g, s] of [[this.geo, THREE.FrontSide], [back, THREE.BackSide]] as const) { const m = new THREE.Mesh(g, mk(s)); m.frustumCulled = false; this.group.add(m); } back.setAttribute('normal', this.geo.attributes.position.clone());
    this.back = back;
    this.rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 4 }, () => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: '#0b2a5b' })); this.rope.frustumCulled = false; this.group.add(this.rope);
  }
  private back: THREE.BufferGeometry;
  reset(p: THREE.Vector3, back: THREE.Vector3) { this.free = false; this.drop = 0; this.group.visible = true; this.group.position.set(0, 0, 0); this.trail = Array.from({ length: 160 }, (_, i) => p.clone().addScaledVector(back, i * 0.06)); }
  release(v: THREE.Vector3) { if (this.free) return; this.free = true; this.vel.copy(v).multiplyScalar(0.35); }
  step(tail: THREE.Vector3, time: number, dt: number) {
    if (!this.group.visible) return;
    if (this.free) { this.drop += dt; this.vel.y -= 2.4 * dt; this.vel.multiplyScalar(1 - dt * 0.7); this.group.position.addScaledVector(this.vel, dt); if (this.drop > 5) this.group.visible = false; }
    else if (this.trail[0].distanceTo(tail) > 0.05) { this.trail.unshift(tail.clone()); if (this.trail.length > 260) this.trail.pop(); }
    const { N, M } = this, P = this.geo.attributes.position as THREE.BufferAttribute, pt = this.free ? this.trail[0] : tail, at = new THREE.Vector3(), dir = new THREE.Vector3(), side = new THREE.Vector3();
    let seg = 0, acc = 0, prev = pt; const need = (d: number) => { while (seg < this.trail.length - 1) { const l = prev.distanceTo(this.trail[seg]); if (acc + l >= d || seg > this.trail.length - 2) { at.copy(prev).lerp(this.trail[seg], l ? THREE.MathUtils.clamp((d - acc) / l, 0, 1) : 0); dir.copy(this.trail[seg + 1]).sub(prev).normalize(); return; } acc += l; prev = this.trail[seg++]; } at.copy(prev); };
    const first = new THREE.Vector3(), last = new THREE.Vector3(), wild = this.free ? 1 + this.drop * 2 : 1;
    for (let i = 0; i <= N; i++) {
      const u = i / N; need(this.gap + u * this.len); side.set(dir.z, 0, -dir.x).normalize(); const a = (0.035 + u * 0.1) * wild, w = Math.sin(u * 15 - time * 9) * a + Math.sin(u * 7 - time * 5.3 + 1) * a * 0.6, sag = -0.05 - Math.sin(u * 3.1) * 0.03;
      for (let j = 0; j <= M; j++) { const v = j / M - 0.5, k = i * (M + 1) + j, lag = (0.5 - Math.abs(v)) * 0.05 * Math.sin(u * 20 - time * 11); P.setXYZ(k, at.x + side.x * (w + lag), at.y + sag + v * this.h + Math.sin(u * 9 - time * 7) * 0.012 * wild, at.z + side.z * (w + lag)); if (!i && !j) first.set(P.getX(k), P.getY(k), P.getZ(k)); if (!i && j === M) last.set(P.getX(k), P.getY(k), P.getZ(k)); }
    }
    P.needsUpdate = true; this.geo.computeVertexNormals(); this.back.setAttribute('normal', this.geo.attributes.normal);
    const r = this.rope.geometry.attributes.position; this.rope.visible = !this.free; r.setXYZ(0, last.x, last.y, last.z); r.setXYZ(1, tail.x, tail.y, tail.z); r.setXYZ(2, first.x, first.y, first.z); r.setXYZ(3, last.x, last.y, last.z); r.needsUpdate = true;
  }
}
