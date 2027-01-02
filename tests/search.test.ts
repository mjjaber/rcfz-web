import { describe, expect, it } from 'vitest';
import { priceIn, finds, shelfOf } from '../src/lib/search';
import { slim } from '../src/lib/catalog';
const all = slim(), hits = (q: string) => all.filter(p => finds(`${p.b} ${p.n} ${p.x}`, q)).length;
describe('search', () => {
  for (const q of ['p51', 'p-51', 'P 51', 'f16', 'mustang', 'spitfire', 'crawler', 'crawlers', 'a10', 'warthog', 'f22', 't28', 'pc21', 'lipo', '6s battery', 'transmitter', 'goggles', 'bell 206', 'heli', 'FMS  jet', 'trainers', 'tx16s', 'bronco', 'whoop', 'paramotor', 'helicopter', 'drone', 'beginner', 'battery', 'beginner helicopter', 'stirling', 'steam train', 'flight controller', 'esc', 'fc', 'fuselage', 'airwolf body', 'drone motor', 'sopwith camel', 'boxer engine', 'v12']) it(`finds "${q}"`, () => expect(hits(q)).toBeGreaterThan(0));
  it('finds whole departments', () => { const n = (q: string, d: string) => all.filter(p => p.d === d && finds(`${p.b} ${p.n} ${p.x}`, q)).length, size = (d: string) => all.filter(p => p.d === d).length; for (const [q, d] of [['helicopter', 'helicopters'], ['drones', 'drones'], ['car', 'cars'], ['boat', 'boats'], ['plane', 'planes']]) expect(n(q, d)).toBe(size(d)); expect(n('battery', 'gear')).toBeGreaterThan(20); expect(n('6s battery', 'gear')).toBeGreaterThan(5); });
  it('puts the right shelf first', () => { expect(shelfOf('swashplate')).toBe('parts'); expect(shelfOf('airwolf')).toBeUndefined(); expect(shelfOf('cars')).toBe('cars'); expect(shelfOf('6s batteries')).toBe('gear'); expect(shelfOf('mustang')).toBeUndefined(); });
  it('still says no', () => expect(hits('zeppelin')).toBe(0)); it('an empty search shows everything', () => expect(hits('  ')).toBe(all.length));
  it('reads a price out of plain words', () => {
    expect(priceIn('plane under 200')).toEqual({ words: 'plane', min: 0, max: 200 }); expect(priceIn('helicopter below $1,000')).toEqual({ words: 'helicopter', min: 0, max: 1000 }); expect(priceIn('jet over 300 under 600')).toEqual({ words: 'jet', min: 300, max: 600 });
    for (const q of ['under 1000mm', 'battery over 5000 mah', 'glider under 2 kg', 'mustang', '6S battery']) expect(priceIn(q)).toEqual({ words: q, min: 0, max: Infinity });
  });
  it('knows a P-51 is a Mustang even when the store does not say so', () => { const p = all.find(p => p.s === 'fms-red-tail-p-51d-v8-1450mm')!; expect(finds(`${p.b} ${p.n} ${p.x}`, 'mustang')).toBe(true); });
});
