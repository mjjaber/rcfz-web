import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { products, TYPES, READY, near, planes, cars, gear, bySlug } from '../src/lib/catalog';
import { sellers } from '../src/data/sellers';
import { featured } from '../src/data/featured';
import { typeIntro } from '../src/data/types';
import { SHAPES } from '../src/three/plane';
import { CARS } from '../src/three/car';
const pub = (p: string) => existsSync(new URL(`../public${p}`, import.meta.url));
describe('listings', () => {
  it('has the full range', () => expect([products.length >= 200, planes.length > 80, cars.length > 60, gear.length > 20]).toEqual([true, true, true, true]));
  it('has no duplicates', () => { for (const k of ['slug', 'url', 'fullName'] as const) expect(new Set(products.map(p => p[k])).size, k).toBe(products.length); });
  it.each(products.map(p => [p.slug, p] as const))('%s is complete', (_, p) => {
    expect(TYPES[p.type]?.kind).toBe(p.kind); expect(READY[p.ready]).toBeTruthy(); expect(typeIntro[p.type]).toBeTruthy(); expect(p.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(p.price).toBeGreaterThan(2); expect(p.price).toBeLessThan(3000); expect(p.priceChecked).toMatch(/^\d{4}-\d\d-\d\d$/); expect(p.take.length).toBeGreaterThan(20);
    const host = (u: string) => new URL(u).hostname.split('.').slice(-2).join('.'); expect(new URL(p.url).protocol).toBe('https:'); expect(host(p.url), 'links to its own store').toBe(host(p.seller.home));
    for (const f of [p.render, p.kind !== 'gear' && p.strip, p.top, p.side, `/og/${p.slug}.jpg`]) if (f) expect(pub(f), f).toBe(true);
    if (p.kind === 'plane') expect(SHAPES[p.model.shape], p.model.shape).toBeTruthy(); if (p.kind === 'car') expect((CARS as Record<string, unknown>)[p.model.shape], p.model.shape).toBeTruthy();
    const n = near(p); expect(n).toHaveLength(4); expect(n).not.toContain(p);
  });
  it('features only real listings', () => { for (const s of Object.values(featured).flat()) expect(bySlug.has(s), s).toBe(true); });
  it('has copy free of leftovers', () => { for (const p of products) expect(`${p.name} ${p.take} ${p.headsUp}`, p.slug).not.toMatch(/undefined|null|TODO|lorem|—|&amp;|\s{2}/i); });
  it('every store in use has a home page', () => { for (const p of products) expect(sellers[p.sellerId].home).toMatch(/^https:/); });
});
