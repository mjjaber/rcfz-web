/**
 * npm run prices            every product
 * npm run prices fms        one store
 * npm run prices <slug>     one product
 *
 * Reads today's prices and stock from the stores and updates src/data/products.json.
 * It asks politely (one request at a time per store) and never guesses: anything it cannot read keeps its old price
 * and is listed at the end.
 */
import { readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../src/data/products.json', import.meta.url), SITE = new URL('../src/data/site.ts', import.meta.url);
const UA = { 'user-agent': 'rc-price-check/1.0' }, wait = ms => new Promise(r => setTimeout(r, ms)), only = process.argv[2];
const items = JSON.parse(await readFile(FILE, 'utf8')), round = n => Math.round(n * 100) / 100, norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, ''), missed = [];
let changed = 0, failed = 0;
/** The store wants a human in a browser. Respect that: skip the store and keep its old prices. */
class Blocked extends Error { constructor() { super('this store is checking for bots'); } }
const blocked = new Set();

async function get(url, init = {}, tries = 3) {
  for (let n = 1; ; n++) {
    const r = await fetch(url, { ...init, headers: { ...UA, ...init.headers }, signal: AbortSignal.timeout(90000) });
    if (r.ok) return r;
    if (r.headers.get('cf-mitigated') === 'challenge') throw new Blocked();
    if (n === tries || ![429, 500, 502, 503].includes(r.status)) throw new Error(`the store answered ${r.status}`);
    await wait((+(r.headers.get('retry-after') ?? 0) || 5 * n) * 1000);
  }
}

/* One reader per kind of store. Each returns what it saw: [{ ref, price, was, stock }]. */

/** Stores that publish product data next to the page. */
const shopifyJson = async url => {
  const u = new URL(url), j = (await (await get(`${u.origin}${u.pathname}.json`)).json()).product;
  return j.variants.map(v => ({ ref: v.title, price: +v.price, was: +v.compare_at_price || 0, stock: v.available ?? v.available_for_sale ?? null }));
};

/** Stores that ask shopping agents to use their catalog service instead of their pages. */
const ucp = async (url, p) => {
  const u = new URL(url), handle = u.pathname.split('/').pop(), context = { address_country: 'US', currency: 'USD' };
  const meta = { 'ucp-agent': { profile: 'https://shopify.dev/ucp/agent-profiles/examples/2026-04-08/valid-with-capabilities.json' } };
  const ask = async (name, catalog) => {
    const r = await (await get(`${u.origin}/api/ucp/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: { meta, catalog } } }) })).json();
    return r.result?.structuredContent ?? JSON.parse(r.result?.content?.[0]?.text ?? '{}');
  };
  for (const query of [handle.replace(/-/g, ' '), `${p.brand} ${p.name}`, p.name]) {
    const hit = (await ask('search_catalog', { query, context, pagination: { limit: 20 } })).products?.find(x => x.handle === handle);
    if (!hit) { await wait(700); continue; }
    let v = hit.variants ?? [];
    if ((p.versions?.length ?? 1) > v.length) { const more = await ask('get_product', { id: hit.id, context }); const full = (more.product ?? more.products?.[0])?.variants ?? [], have = new Set(v.map(x => norm(x.title))); v = [...v, ...full.filter(x => !have.has(norm(x.title)))]; }
    return v.map(x => ({ ref: x.title, price: (x.price?.amount ?? 0) / 100, was: (x.list_price?.amount ?? 0) / 100, stock: x.availability?.available ?? null }));
  }
  return [];
};

const geprc = async (url, p, id) => {
  // Versions that are options on one page have their own number at the store.
  if (id) { const q = await (await get(`https://geprc.com/wp-json/wc/store/v1/products/${id}`)).json(), c = 10 ** (q.prices?.currency_minor_unit ?? 2); return q.prices ? [{ ref: '', price: +q.prices.price / c, was: +q.prices.regular_price / c, stock: q.is_in_stock }] : []; }
  const slug = new URL(url).pathname.split('/').filter(Boolean).pop(), found = await (await get(`https://geprc.com/wp-json/wc/store/v1/products?slug=${slug}`)).json(), q = found.find(x => !x.permalink.includes('?')) ?? found[0];
  if (!q) return [];
  const c = 10 ** (q.prices.currency_minor_unit ?? 2);
  // `top` marks listings that mean the complete kit on pages that also sell the drone alone.
  const high = +(q.prices.price_range?.max_amount ?? q.prices.price) / c;
  return [{ ref: '', price: +q.prices.price / c, was: +q.prices.regular_price / c, stock: q.is_in_stock }, { ref: '', top: true, price: high, was: 0, stock: q.is_in_stock }];
};

/** HobbyKing's pages carry their data as text chunks. Only the record whose address matches ours is used. */
const hobbyking = async url => {
  const page = await (await get(url)).text(), t = [...page.matchAll(/self\.__next_f\.push\(\[1,"(.*?)"\]\)<\/script>/gs)].map(m => JSON.parse(`"${m[1]}"`)).join('');
  const want = new URL(url).pathname.replace('/en_us/', ''), at = t.indexOf(`"canonical_url":"${want}"`);
  if (at < 0) return [];
  const from = t.lastIndexOf('{"id":', at), next = t.indexOf('"canonical_url":"', at + want.length + 20), bit = t.slice(from, next < 0 ? undefined : next);
  const num = k => +(bit.match(new RegExp(`"${k}":\\{[^{}]*?"value":([\\d.]+)`))?.[1] ?? 0);
  return [{ ref: '', price: num('final_price'), was: num('regular_price'), stock: /"stock_status":"IN_STOCK"/.test(bit) ? true : /OUT_OF_STOCK/.test(bit) ? false : null }];
};

const how = { fms: shopifyJson, geprc, hobbyking, flywing: ucp, flywingusa: ucp, caddx: ucp, betafpv: ucp, enginediy: ucp, radiomaster: ucp };
/** Stores where every version has its own page. */
const perPage = new Set(['geprc', 'hobbyking']);

const state = p => JSON.stringify([p.price, p.was, p.stock, p.versions?.map(v => [v.price, v.was, v.stock])]);
const put = (o, m) => { o.price = round(m.price); o.was = m.was > m.price * 1.01 ? round(m.was) : undefined; if (m.stock != null) o.stock = m.stock; };
const cheapest = list => { const live = list.filter(v => v.stock !== false); return (live.length ? live : list).reduce((a, b) => (b.price < a.price ? b : a)); };

async function readOne(id, p) {
  if (!p.versions) {
    const seen = (await how[id](p.url, p)).filter(v => v.price > 0 && !v.top === !p.top);
    if (!seen.length) throw new Error('no price found');
    return put(p, cheapest(seen));
  }
  let shared = null, n = 0;
  if (perPage.has(id)) for (const v of p.versions) v.url ??= p.url;
  for (const v of p.versions) {
    let seen;
    if (perPage.has(id)) { seen = (await how[id](v.url ?? p.url, p, /^wc:(\d+)$/.exec(v.ref)?.[1])).map(x => ({ ...x, ref: v.ref })); await wait(700); } else seen = shared ??= await how[id](p.url, p);
    const m = seen.find(x => norm(x.ref) === norm(v.ref) && x.price > 0 && !x.top === !v.top);
    if (m) { put(v, m); n++; }
  }
  if (!n) throw new Error('no version could be matched');
  if (n < p.versions.length) missed.push(`${p.slug} (${id}): ${p.versions.length - n} of ${p.versions.length} versions not found`);
  const low = cheapest(p.versions);
  p.price = low.price; p.was = low.was; p.stock = p.versions.some(v => v.stock !== false); if (low.url) p.url = low.url;
}

async function store(id, list) {
  for (const p of list) {
    const before = state(p);
    try { await readOne(id, p); } catch (e) {
      if (e instanceof Blocked) { blocked.add(id); missed.push(`${id}: ${e.message}. Its ${list.length} prices were left alone. Ask the store's affiliate team for a product feed.`); return; }
      failed++; missed.push(`${p.slug} (${id}): ${e.message}`);
    }
    if (state(p) !== before) { changed++; console.log(`${p.slug}: $${p.price}${p.stock === false ? ', sold out' : ''}`); }
    await wait(700);
  }
}

const groups = Object.groupBy(items.filter(p => !only || p.seller === only || p.slug === only), p => p.seller);
await Promise.all(Object.entries(groups).map(([id, list]) => store(id, list)));
await writeFile(FILE, '[\n' + items.map(p => JSON.stringify(p)).join(',\n') + '\n]\n');
// The date on the product pages only moves when (nearly) everything was really read.
const dated = !only && !blocked.size && failed <= items.length * 0.03;
if (dated) await writeFile(SITE, (await readFile(SITE, 'utf8')).replace(/checked: '[^']+'/, `checked: '${new Date().toISOString().slice(0, 10)}'`));
console.log(`\n${changed} changed, ${missed.length} could not be fully read.${only || dated ? '' : ' The "Price checked" date was left alone.'}`);
if (missed.length) console.log(missed.join('\n'));
