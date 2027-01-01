import { describe, expect, it } from 'vitest';
import { finds } from '../src/lib/search';
import { products, TYPES } from '../src/lib/catalog';
const text = (p: (typeof products)[number]) => `${p.name} ${p.fullName} ${p.brand} ${TYPES[p.type].one} ${p.specs.scale ?? ''} ${p.take}`, hits = (q: string) => products.filter(p => finds(text(p), q)).length;
describe('search', () => {
  for (const q of ['p51', 'p-51', 'P 51', 'f16', 'eflite', 'e-flite', 'xmaxx', 'gravedigger', 'crawlers', 'a10', 'warthog', 'f22', 'b25', 't28', 'sr71', 'pc21', 'batteries', 'lipo', 'transmitter', 'rc plane', 'traxxas slash', 'FMS  jet']) it(`finds "${q}"`, () => expect(hits(q)).toBeGreaterThan(0));
  it('still says no', () => { expect(hits('zeppelin')).toBe(0); expect(hits('f35')).toBeLessThan(3); }); it('an empty search shows everything', () => expect(hits('  ')).toBe(products.length));
});
