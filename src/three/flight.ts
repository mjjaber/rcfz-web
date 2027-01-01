import * as THREE from 'three';

export interface Sticks { ail: number; ele: number; rud: number; thr: number }
const FWD = new THREE.Vector3(0, 0, -1), UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), clamp = THREE.MathUtils.clamp;
export const M_PER_UNIT = 1.4;
/** 400 ft, the recreational ceiling, in model units. */
export const CEILING = 400 / 3.281 / M_PER_UNIT;

/** An arcade flight model with beginner-style self-levelling. Frame-rate independent enough for 30-120 fps. */
export class Flight {
  pos = new THREE.Vector3(0, 14, 40); q = new THREE.Quaternion(); vel = new THREE.Vector3(0, 0, -11); speed = 11; rates = new THREE.Vector3(); grounded = false; homing = false;
  private f = new THREE.Vector3(); private u = new THREE.Vector3(); private r = new THREE.Vector3(); private d = new THREE.Quaternion();
  reset(p: THREE.Vector3, heading: number) { this.pos.copy(p); this.q.setFromAxisAngle(UP, heading); this.speed = 11; this.vel.copy(FWD).applyQuaternion(this.q).multiplyScalar(11); this.rates.set(0, 0, 0); this.grounded = false; }
  get fwd() { return this.f.copy(FWD).applyQuaternion(this.q); }
  get bank() { const r = this.r.copy(X).applyQuaternion(this.q), u = this.u.copy(UP).applyQuaternion(this.q); return Math.atan2(-r.y, u.y); }
  /** Returns 'crash' when the model meets the ground badly. */
  step(dt: number, s: Sticks): 'ok' | 'crash' {
    let { ail, ele, rud } = s; const f = this.fwd, pitch = Math.asin(clamp(f.y, -1, 1)), bank = this.bank;
    // Geofence: past the edge of the field the model turns itself for home.
    const out = Math.hypot(this.pos.x, this.pos.z); if (out > 120) this.homing = true; if (out < 85) this.homing = false;
    if (this.homing) { const want = Math.atan2(this.pos.x, this.pos.z), cur = Math.atan2(-f.x, -f.z), e = Math.atan2(Math.sin(want - cur), Math.cos(want - cur)); ail = clamp(-e * 1.6 - bank * 1.3, -1, 1) * 0.9; ele = clamp(0.25 - pitch * 1.5 + Math.abs(bank) * 0.35, -1, 1); }
    if (this.pos.y > CEILING) ele = Math.min(ele, -0.5 - pitch);
    const auth = clamp(this.speed / 9, 0.35, 1.2), k = 1 - Math.exp(-dt * 9);
    let roll = ail * 3.3, pit = ele * 2.0, yaw = rud * 1.0;
    if (Math.abs(ail) < 0.06) roll += -bank * 1.5 * (Math.abs(bank) < 2.2 ? 1 : 0.4);
    if (Math.abs(ele) < 0.06 && Math.abs(bank) < 1.2) pit += -pitch * 1.25;
    if (this.grounded) { roll = -bank * 6; if (this.speed < 7) pit = Math.min(pit, 0); }
    this.rates.x += (pit * auth - this.rates.x) * k; this.rates.y += (yaw * auth - this.rates.y) * k; this.rates.z += (roll * auth - this.rates.z) * k;
    this.q.multiply(this.d.setFromAxisAngle(FWD, this.rates.z * dt)).multiply(this.d.setFromAxisAngle(X, this.rates.x * dt)).multiply(this.d.setFromAxisAngle(UP, -this.rates.y * dt));
    this.q.premultiply(this.d.setFromAxisAngle(UP, (-Math.sin(bank) * Math.cos(pitch) * 11 * dt) / Math.max(7, this.speed))).normalize();
    const nf = this.fwd, top = 5 + s.thr * 13; this.speed += ((top - this.speed) * 0.7 - nf.y * 7.5) * dt; this.speed = clamp(this.speed, 2.5, 24);
    this.vel.lerp(this.u.copy(nf).multiplyScalar(this.speed), 1 - Math.exp(-dt * 5)); if (this.speed < 6.5 && !this.grounded) this.vel.y -= (6.5 - this.speed) * 3.2 * dt;
    this.pos.addScaledVector(this.vel, dt);
    const floor = 0.19; this.grounded = false;
    if (this.pos.y < floor) { const gentle = this.vel.y > -4.2 && Math.abs(bank) < 0.5 && nf.y > -0.34; if (!gentle) return 'crash'; this.pos.y = floor; this.vel.y = Math.max(0, this.vel.y); this.grounded = true; this.speed *= 1 - dt * 0.35; if (nf.y < 0) this.q.multiply(this.d.setFromAxisAngle(X, -nf.y * 0.5)); }
    return 'ok';
  }
}
