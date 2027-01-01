/** Small, dependency-free helpers for reading store data. Facts only: no descriptions, no photos. */

/** CSV with quotes, doubled quotes, and line breaks inside quotes. Tabs and pipes are detected from the header. */
export function parseCsv(text) {
  const src = text.replace(/^\uFEFF/, ''), head = src.slice(0, src.indexOf('\n') + 1 || undefined), sep = [',', '\t', '|', ';'].sort((a, b) => head.split(b).length - head.split(a).length)[0];
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < src.length; i++) { const c = src[i]; if (quoted) { if (c === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; } else if (c === '"' && !cell) quoted = true; else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; } else cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [h = [], ...rest] = rows.filter(r => r.some(x => x.trim())), keys = h.map(k => k.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_')); return rest.map(r => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}
const first = (o, keys) => { for (const k of keys) if (o[k]) return o[k]; return null; };
export const toPrice = v => { const n = Number(String(v ?? '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null; };
/** Strips tracking so the same product always has the same address. */
export function cleanUrl(u) { try { const x = new URL(u); x.hash = ''; x.search = ''; x.hostname = x.hostname.toLowerCase(); return x.href.replace(/\/$/, ''); } catch { return null; } }
/** One row from an affiliate network's product feed. Column names differ by network, so try the common ones. */
export function fromFeed(r) {
  const price = toPrice(first(r, ['sale_price', 'sale_price_usd'])) ?? toPrice(first(r, ['price', 'retail_price', 'product_price', 'current_price'])), url = first(r, ['link', 'product_url', 'url', 'buy_url', 'buy_link']), name = first(r, ['title', 'product_name', 'name']);
  const stock = first(r, ['availability', 'in_stock', 'stock_status', 'stock']); return name && url && price ? { name, url, price, brand: first(r, ['brand', 'brand_name', 'manufacturer', 'manufacturer_name']), sku: first(r, ['mpn', 'manufacturer_part_number', 'sku', 'product_sku', 'id']), inStock: stock ? !/out|^no$|^false$|^0$/i.test(stock) : null } : null;
}
/** Words that tell two versions of one product apart. */
const KIND = [['RTF', /\b(rtf|ready.to.fly)\b/i], ['PNP', /\b(pnp|plug.?(and|n|&).?play)\b/i], ['BNF', /\bbnf\b/i], ['ARF', /\barf\b/i], ['KIT', /\bkit\b/i], ['RTR', /\brtr\b/i]];
const kindOf = s => KIND.find(([, r]) => r.test(s ?? ''))?.[0] ?? null;
/**
 * One product from a Shopify store's public product data. Pass our own listing as `mine` to get the same version of it.
 * @param {any} p @param {string} base @param {any} [mine]
 * When a product has several prices and we cannot tell which is ours, `unsure` is true and the price must not be saved.
 */
export function fromShopify(p, base, mine = null) {
  const v = (p.variants ?? []).map(x => ({ price: toPrice(x.price), sku: x.sku || null, title: x.title ?? '', ok: x.available ?? null })).filter(x => x.price), prices = list => new Set(list.map(x => x.price)).size; if (!v.length) return null;
  let pool = v, unsure = false;
  if (mine && prices(v) > 1) { const sku = mine.sku && v.filter(x => key(x.sku) === key(mine.sku)), kind = kindOf(mine.ready), same = kind ? v.filter(x => kindOf(x.title) === kind) : []; pool = sku?.length ? sku : same.length ? same : v; unsure = prices(pool) > 1; }
  const live = pool.filter(x => x.ok !== false), best = (live.length ? live : pool).sort((a, b) => a.price - b.price)[0];
  return { name: p.title, url: new URL(`/products/${p.handle}`, base).href, price: best.price, brand: p.vendor ?? null, sku: best.sku, inStock: pool.some(x => x.ok === null) ? null : live.length > 0, from: prices(v) > 1, unsure };
}
const key = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
/** Compares fresh store data with our listings. Big moves are held back for a person to check, because they are often a different version. */
export function diff(ours, fresh, { limit = 0.35 } = {}) {
  const byUrl = new Map(fresh.map(f => [cleanUrl(f.url), f])), bySku = new Map(fresh.filter(f => key(f.sku).length > 4).map(f => [key(f.sku), f])), out = { change: [], check: [], same: [], missing: [] };
  for (const p of ours) { const f = byUrl.get(cleanUrl(p.url)) ?? bySku.get(key(p.sku)); if (!f) { out.missing.push(p); continue; } const move = Math.abs(f.price - p.price) / p.price; if (move < 0.0001) out.same.push({ p, f }); else (move > limit || f.unsure ? out.check : out.change).push({ p, f }); } return out;
}
