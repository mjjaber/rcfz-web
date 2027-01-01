import { describe, expect, it } from 'vitest';
import { match, type Slim } from '../src/lib/match';
import { products, gear, TYPES } from '../src/lib/catalog';
import { allIn } from '../src/lib/fit';
const all: Slim[] = products.filter(p => p.kind !== 'gear').map(p => ({ slug: p.slug, name: p.name, brand: p.brand, kind: p.kind as any, type: p.type, typeName: TYPES[p.type].one, level: p.level, space: p.space, ready: p.ready, price: p.show, total: p.needs.length ? allIn(p, gear) : p.show, tile: p.tile, render: p.render, strip: p.strip, steady: !!p.specs.stabilization, seller: p.seller.name }));
const places = { plane: ['yard', 'park', 'field', 'water'], car: ['indoors', 'street', 'bash', 'trail'] } as const;
describe('match finder', () => {
  for (const kind of ['plane', 'car'] as const) for (const space of places[kind]) for (const skill of [0, 1, 2] as const) for (const budget of [200, 350, 600, 5000])
    it(`${kind}, ${space}, skill ${skill}, $${budget}`, () => {
      const r = match(all, { kind, space, skill, budget }); expect(r.length, 'always offers something').toBeGreaterThan(0); expect(new Set(r.map(x => x.p.slug)).size).toBe(r.length);
      for (const x of r) { expect(x.p.kind).toBe(kind); expect(x.why.length).toBeGreaterThan(0); expect(x.over).toBe((x.p.total ?? x.p.price) > budget); if (!skill) expect(x.p.level).toBeLessThan(3); if (!skill && kind === 'plane') expect(x.p.level).toBe(1); }
      const firstOver = r.findIndex(x => x.over); if (firstOver >= 0) expect(r.slice(firstOver).every(x => x.over)).toBe(true);
    });
});
