import { products } from '../lib/catalog';
import { SHIPPING } from '../data/pricing';
/** What you sell yourself. The cart shows it and the checkout Worker charges from it, so the two cannot disagree. */
export const GET = () => new Response(JSON.stringify({ shipping: SHIPPING, items: Object.fromEntries(products.filter(p => p.mode === 'store').map(p => [p.slug, { name: p.fullName, cents: Math.round(p.show * 100), image: p.render }])) }), { headers: { 'content-type': 'application/json' } });
