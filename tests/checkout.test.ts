import { describe, expect, it, vi } from 'vitest';
import { checkout } from '../worker/checkout';
import { clean, totals, type Store } from '../src/lib/cart';
const store: Store = { shipping: { flat: 14.99, freeOver: 150 }, items: { cub: { name: 'Cub', cents: 9999, image: '' }, jet: { name: 'Jet', cents: 50000, image: '' } } };
const env = (o = {}) => ({ ASSETS: { fetch: async () => new Response(JSON.stringify(store)) }, STRIPE_SECRET_KEY: 'sk_test_x', ...o }), post = (b: unknown, h = {}) => new Request('https://rcflightzone.com/api/checkout', { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b), headers: { origin: 'https://rcflightzone.com', ...h } });
const stripe = (ok = true) => vi.fn(async (_u: any, _i?: any) => new Response(JSON.stringify(ok ? { url: 'https://checkout.stripe.com/x' } : { error: { message: 'secret detail' } }), { status: ok ? 200 : 400 }));
describe('checkout', () => {
  it('charges our price, not one sent by the browser', async () => { const s = stripe(), r = await checkout(post({ lines: { cub: 2 }, price: 1, items: { cub: { cents: 1 } } }), env(), s as any); expect((await r.json() as any).url).toContain('stripe'); const b = s.mock.calls[0][1].body as URLSearchParams; expect(b.get('line_items[0][price_data][unit_amount]')).toBe('9999'); expect(b.get('line_items[0][quantity]')).toBe('2'); expect(b.get('shipping_options[0][shipping_rate_data][fixed_amount][amount]')).toBe('0'); });
  it('adds shipping under the free limit', async () => { const s = stripe(); await checkout(post({ lines: { cub: 1 } }), env(), s as any); expect((s.mock.calls[0][1].body as URLSearchParams).get('shipping_options[0][shipping_rate_data][fixed_amount][amount]')).toBe('1499'); });
  it('turns away bad requests before reaching Stripe', async () => { const s = stripe(), go = (r: Request, e: any = env()) => checkout(r, e, s as any).then(x => x.status); expect(await go(new Request('https://rcflightzone.com/api/checkout'))).toBe(405); expect(await go(post({ lines: { cub: 1 } }, { origin: 'https://evil.example' }))).toBe(403); expect(await go(post('{nope'))).toBe(400); expect(await go(post({ lines: { nope: 3, __proto__: 1, constructor: 2 } }))).toBe(400); expect(await go(post({ lines: { cub: -1 } }))).toBe(400); expect(await go(post(null))).toBe(400); expect(await go(post('x'.repeat(20000)))).toBe(413); expect(await go(post({ lines: { cub: 1 } }), env({ STRIPE_SECRET_KEY: undefined }))).toBe(503); expect(s).not.toHaveBeenCalled(); });
  it('does not leak payment errors', async () => { vi.spyOn(console, 'error').mockImplementation(() => {}); const r = await checkout(post({ lines: { cub: 1 } }), env(), stripe(false) as any); expect(r.status).toBe(502); expect(await r.text()).not.toContain('secret'); });
  it('survives Stripe being down', async () => expect((await checkout(post({ lines: { cub: 1 } }), env(), (async () => { throw new Error('x'); }) as any)).status).toBe(502));
});
describe('cart', () => {
  it('cleans up what it reads', () => { expect(clean({ cub: '3', jet: 99, gone: 1, toString: 2 }, store)).toEqual({ cub: 3, jet: 10 }); for (const x of [null, 'a', 5, [], { cub: NaN }, { cub: 0.4 }]) expect(clean(x, store)).toEqual({}); });
  it('totals', () => expect(totals({ cub: 1, jet: 1 }, store)).toEqual({ sub: 59999, ship: 0, total: 59999, count: 2 }));
});
