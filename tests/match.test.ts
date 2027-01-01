import { describe, expect, it } from 'vitest';
import { match } from '../src/lib/match';
import { slim as all } from '../src/lib/slim';
const places = { plane: ['yard', 'park', 'field', 'water'], car: ['indoors', 'street', 'bash', 'trail'] } as const;
describe('match finder', () => {
  for (const kind of ['plane', 'car'] as const) for (const space of places[kind]) for (const skill of [0, 1, 2] as const) for (const budget of [200, 350, 600, 5000])
    it(`${kind}, ${space}, skill ${skill}, $${budget}`, () => {
      const r = match(all, { kind, space, skill, budget }); expect(r.length, 'always offers something').toBeGreaterThan(0); expect(new Set(r.map(x => x.p.slug)).size).toBe(r.length);
      for (const x of r) { expect(x.p.kind).toBe(kind); expect(x.why.length).toBeGreaterThan(0); expect(x.over).toBe(x.p.total > budget * (x.p.listed ? 1 : 1.04)); if (space === 'water') expect(x.p.space === 'water' || x.p.floats, x.p.slug).toBe(true); if (!skill) expect(x.p.level).toBeLessThan(3); if (!skill && kind === 'plane') expect(x.p.level).toBe(1); }
      const firstOver = r.findIndex(x => x.over); if (firstOver >= 0) expect(r.slice(firstOver).every(x => x.over)).toBe(true);
    });
  it('never calls a model within budget when what it needs costs more', () => { const p = all.find(p => p.slug.includes('umx-turbo-timber'))!; expect(p.total).toBeGreaterThan(p.price + 50); });
});
