import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Flight, CEILING } from '../src/three/flight';
const fly = (s: any, sec: number, f = new Flight(), dt = 1 / 60) => { let crashed = false; for (let t = 0; t < sec; t += dt) if (f.step(dt, s) === 'crash') { crashed = true; break; } return { f, crashed }; }, idle = { ail: 0, ele: 0, rud: 0, thr: 0.55 };
describe('the plane on the front page', () => {
  it('flies itself when you let go', () => { const { f, crashed } = fly(idle, 60); expect(crashed).toBe(false); expect(Math.abs(f.bank)).toBeLessThan(1.3); expect(f.pos.y).toBeGreaterThan(1); });
  it('banks the way you push', () => { expect(fly({ ...idle, ail: 1 }, 0.35).f.bank).toBeGreaterThan(0.2); expect(fly({ ...idle, ail: -1 }, 0.35).f.bank).toBeLessThan(-0.2); });
  it('climbs when you pull back', () => expect(fly({ ...idle, ele: 0.5, thr: 1 }, 1).f.pos.y).toBeGreaterThan(14.5));
  it('comes home and stays under 400 ft', () => { let far = 0, high = 0; const f = new Flight(); for (let i = 0; i < 60 * 120; i++) { f.step(1 / 60, { ail: 0, ele: 0.25, rud: 0, thr: 1 }); far = Math.max(far, Math.hypot(f.pos.x, f.pos.z)); high = Math.max(high, f.pos.y); } expect(far).toBeLessThan(200); expect(high).toBeLessThan(CEILING + 25); });
  it('can be crashed', () => { const f = new Flight(); f.reset(new THREE.Vector3(0, 6, 0), 0); expect(fly({ ail: 0, ele: -1, rud: 0, thr: 1 }, 6, f).crashed).toBe(true); });
  it('never produces broken numbers', () => { let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1, f = new Flight(); for (let i = 0; i < 6000; i++) { if (f.step(1 / 30, { ail: r(), ele: r(), rud: r(), thr: Math.abs(r()) }) === 'crash') f.reset(new THREE.Vector3(0, 14, 40), 0); expect(Number.isFinite(f.pos.x + f.pos.y + f.speed + f.q.w)).toBe(true); } });
});
