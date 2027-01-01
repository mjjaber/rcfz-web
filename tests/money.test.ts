import { describe, expect, it } from 'vitest';
import { sellPrice, CARD, rules } from '../src/data/pricing';
import { buyLink } from '../src/lib/catalog';
import { sellers } from '../src/data/sellers';
const item = (o = {}) => ({ price: 100, type: 'trainer', seller: 'fms', ...o });
describe('your price', () => {
  it('keeps the promised profit after the card fee, at every cost', () => {
    for (let cost = 1; cost < 1500; cost += 7.37) { const r = sellPrice(item({ price: cost })), due = Math.max(cost * rules.base.markup, rules.base.minProfit); expect(r.profit).toBeGreaterThanOrEqual(Math.round(due * 100) / 100 - 0.02); expect(Math.round((r.price * 100) % 100)).toBe(99); expect(r.price - cost - due - (r.price * CARD.percent + CARD.fixed)).toBeLessThan(1.02); }
  });
  it('uses your supplier cost when you record one', () => expect(sellPrice(item({ price: 500, cost: 400 })).cost).toBe(400));
  it('never goes under the minimum advertised price', () => { expect(sellPrice(item({ map: 300 })).price).toBe(300); expect(sellPrice(item({ map: 300, fixedPrice: 250 })).price).toBe(300); });
  it('accepts a price set by hand', () => expect(sellPrice(item({ fixedPrice: 149.5 })).price).toBe(149.5));
  it('refuses nonsense costs', () => { for (const price of [0, -5, NaN, Infinity]) expect(() => sellPrice(item({ price }))).toThrow(); });
});
describe('affiliate links', () => {
  const s = (link: string) => ({ ...sellers.fms, link }), u = 'https://www.fmshobby.com/products/a?b=1&c=2';
  it('leaves the address alone until a link format is pasted in', () => expect(buyLink(s(''), u)).toBe(u));
  it('adds a code', () => expect(buyLink(s('{url}?ref=ME'), 'https://x.com/p')).toBe('https://x.com/p?ref=ME'));
  it('wraps and encodes', () => expect(buyLink(s('https://n.example/c?id=1&url={encodedUrl}'), u)).toBe(`https://n.example/c?id=1&url=${encodeURIComponent(u)}`));
});
