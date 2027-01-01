import { clean, totals, type Store } from '../src/lib/cart';
export interface Env { ASSETS: { fetch(r: Request | URL | string): Promise<Response> }; STRIPE_SECRET_KEY?: string; /** Set to "1" after you turn on Stripe Tax. */ STRIPE_TAX?: string }
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/** Stripe's form encoding for the order. Prices come from our own catalog, never from the browser. */
export function order(lines: Record<string, number>, store: Store, origin: string, tax: boolean) {
  const f = new URLSearchParams({ mode: 'payment', success_url: `${origin}/thanks/`, cancel_url: `${origin}/#cart`, 'shipping_address_collection[allowed_countries][0]': 'US', 'phone_number_collection[enabled]': 'true' });
  Object.entries(lines).forEach(([slug, n], i) => { const it = store.items[slug], k = `line_items[${i}]`; f.set(`${k}[quantity]`, String(n)); f.set(`${k}[price_data][currency]`, 'usd'); f.set(`${k}[price_data][unit_amount]`, String(it.cents)); f.set(`${k}[price_data][product_data][name]`, it.name); f.set(`${k}[price_data][product_data][metadata][slug]`, slug); });
  const t = totals(lines, store), s = 'shipping_options[0][shipping_rate_data]'; f.set(`${s}[type]`, 'fixed_amount'); f.set(`${s}[fixed_amount][amount]`, String(t.ship)); f.set(`${s}[fixed_amount][currency]`, 'usd'); f.set(`${s}[display_name]`, t.ship ? 'US shipping' : 'Free US shipping');
  if (tax) f.set('automatic_tax[enabled]', 'true'); return f;
}

export async function checkout(req: Request, env: Env, call: typeof fetch = fetch): Promise<Response> {
  const origin = new URL(req.url).origin; if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);
  const from = req.headers.get('origin'); if (from && from !== origin) return json({ error: 'Wrong site.' }, 403);
  if (!env.STRIPE_SECRET_KEY) return json({ error: 'Checkout is not switched on yet.' }, 503);
  const text = await req.text(); if (text.length > 10_000) return json({ error: 'That cart is too big.' }, 413);
  let body: any; try { body = JSON.parse(text); } catch { return json({ error: 'That cart could not be read.' }, 400); }
  const res = await env.ASSETS.fetch(new URL('/store.json', origin)); if (!res.ok) return json({ error: 'Checkout is not available right now.' }, 503);
  const store = await res.json() as Store, lines = clean(body?.lines, store); if (!Object.keys(lines).length) return json({ error: 'Your cart is empty, or those items are no longer for sale.' }, 400);
  let r: Response; try { r = await call('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'content-type': 'application/x-www-form-urlencoded' }, body: order(lines, store, origin, env.STRIPE_TAX === '1') }); } catch { return json({ error: 'The payment service did not answer. Please try again.' }, 502); }
  const d = await r.json().catch(() => null) as { url?: string; error?: { message?: string } } | null; if (!r.ok || !d?.url) { console.error('stripe', r.status, d?.error?.message); return json({ error: 'The payment service turned that down. Please try again.' }, 502); }
  return json({ url: d.url });
}
