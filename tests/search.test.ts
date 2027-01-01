import { describe, expect, it } from 'vitest';
import { finds } from '../src/lib/search';
import { slim } from '../src/lib/catalog';
const all = slim(), hits = (q: string) => all.filter(p => finds(`${p.b} ${p.n} ${p.x}`, q)).length;
describe('search', () => {
  for (const q of ['p51', 'p-51', 'P 51', 'f16', 'mustang', 'spitfire', 'crawler', 'crawlers', 'a10', 'warthog', 'f22', 't28', 'pc21', 'lipo', '6s battery', 'transmitter', 'goggles', 'bell 206', 'heli', 'FMS  jet', 'trainers', 'tx16s', 'bronco', 'whoop', 'paramotor']) it(`finds "${q}"`, () => expect(hits(q)).toBeGreaterThan(0));
  it('still says no', () => expect(hits('zeppelin')).toBe(0)); it('an empty search shows everything', () => expect(hits('  ')).toBe(all.length));
});
