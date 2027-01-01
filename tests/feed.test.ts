import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS helper
import { parseCsv, fromFeed, fromShopify, diff, cleanUrl, toPrice } from '../scripts/lib/feed.mjs';
describe('store data', () => {
  it('reads awkward CSV', () => expect(parseCsv('\uFEFFName,Price\r\n"Cub, 1.2m ""S""",$1,299.00\n').length).toBe(1));
  it('handles quotes, commas and line breaks', () => expect(parseCsv('Product Name,Sale Price\n"A ""B"", C\nD","$1,299.50"\n\n')).toEqual([{ product_name: 'A "B", C\nD', sale_price: '$1,299.50' }]));
  it('detects tabs', () => expect(parseCsv('title\tprice\nX\t5')).toEqual([{ title: 'X', price: '5' }]));
  it('prefers the sale price', () => expect(fromFeed({ title: 'X', price: '$20', sale_price: '15.00 USD', link: 'https://a.b/c', availability: 'out of stock' })).toMatchObject({ price: 15, inStock: false }));
  it('uses the cheapest version in stock', () => expect(fromShopify({ title: 'X', handle: 'x', vendor: 'V', variants: [{ price: '10', available: false }, { price: '30', available: true, sku: 'b' }, { price: '20.00', available: true, sku: 'a' }] }, 'https://s.com')).toEqual({ name: 'X', url: 'https://s.com/products/x', price: 20, brand: 'V', sku: 'a', inStock: true, from: true }));
  it('ignores tracking in addresses', () => expect(cleanUrl('https://WWW.a.com/p/?utm=1#x')).toBe('https://www.a.com/p')); it('rejects junk prices', () => expect(['', 'call', '0', null].map(toPrice)).toEqual([null, null, null, null]));
  it('holds back big jumps for a person to check', () => { const ours = [{ slug: 'a', url: 'https://s.com/a', price: 100 }, { slug: 'b', url: 'https://s.com/b', price: 100 }, { slug: 'c', url: 'https://s.com/c', price: 100, sku: 'ABC-123' }, { slug: 'd', url: 'https://s.com/d', price: 1 }], d = diff(ours, [{ url: 'https://s.com/a?x=1', price: 110 }, { url: 'https://s.com/b', price: 20 }, { url: 'https://s.com/zz', sku: 'abc123', price: 100 }]); expect([d.change, d.check, d.same].map(x => x.map((y: any) => y.p.slug))).toEqual([['a'], ['b'], ['c']]); expect(d.missing.map((x: any) => x.slug)).toEqual(['d']); });
});
