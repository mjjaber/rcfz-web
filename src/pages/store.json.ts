import { products, tile, full } from '../lib/catalog';
import { SHIPPING } from '../data/pricing';
/** What the cart and the checkout may sell, at our prices. Empty while every store is in affiliate mode. */
export const GET = () => new Response(JSON.stringify({ shipping: SHIPPING, items: Object.fromEntries(products.filter(p => p.mode === 'store' && p.stock !== false).flatMap(p => { const one = (k: string, n: string, c: number) => [k, { name: n, cents: Math.round(c * 100), image: tile(p), slug: p.slug }] as const; return p.versions.length ? p.versions.flatMap((v, i) => v.stock ? [one(`${p.slug}~${i}`, `${full(p)}, ${v.label}`, v.show)] : []) : [one(p.slug, full(p), p.show!)]; })) }), { headers: { 'content-type': 'application/json' } });
