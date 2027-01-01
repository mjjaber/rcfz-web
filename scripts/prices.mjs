#!/usr/bin/env node
/**
 * Refreshes prices from the stores.
 *
 *   npm run prices                          check every store that publishes product data, show what moved
 *   npm run prices -- --write               save the changes
 *   npm run prices -- --seller fms --write  one store only
 *   npm run prices -- --seller horizon --feed horizon.csv --write
 *                                           use the product feed from your affiliate dashboard
 *   npm run prices -- --seller motionrc --new
 *                                           list products they sell that you do not have yet (saved to incoming/)
 *
 * It reads names, prices, part numbers and stock. It never copies descriptions or photos.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { parseCsv, fromFeed, fromShopify, diff, cleanUrl } from './lib/feed.mjs';
const arg = k => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? null : process.argv[i + 1]; }, has = k => process.argv.includes(`--${k}`);
const SHOPIFY = { fms: 'https://www.fmshobby.com', motionrc: 'https://motionrc.com', hobbyzone: 'https://www.hobbyzone.com', redcat: 'https://www.redcatracing.com', dynam: 'https://www.dynamrc.com', rlaarlo: 'https://rlaarlo.com', helidirect: 'https://www.helidirect.com', racedayquads: 'https://www.racedayquads.com', cen: 'https://www.cenracingusa.com' };
const file = new URL('../src/data/products.json', import.meta.url), all = JSON.parse(await readFile(file, 'utf8')), only = arg('seller'), feed = arg('feed'), today = new Date().toISOString().slice(0, 10), wait = ms => new Promise(r => setTimeout(r, ms));
const get = async u => { const r = await fetch(u, { headers: { accept: 'application/json', 'user-agent': 'price-check/1.0' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${r.status} from ${new URL(u).hostname}`); return r.json(); };
async function shop(base, mine) {
  if (has('new')) { const out = []; for (let page = 1; page <= 40; page++) { const { products } = await get(`${base}/products.json?limit=250&page=${page}`); if (!products?.length) break; out.push(...products.map(p => fromShopify(p, base)).filter(Boolean)); await wait(700); } return out; }
  const out = []; for (const p of mine) { try { const { product } = await get(`${cleanUrl(p.url)}.json`), f = fromShopify(product, base, p); if (f) out.push({ ...f, url: p.url }); } catch (e) { console.log(`  skipped ${p.slug}: ${e.message}`); } await wait(350); } return out;
}
if (feed && !only) { console.error('Add --seller so I know whose feed this is.'); process.exit(1); }
const ids = only ? [only] : Object.keys(SHOPIFY); let changed = 0;
for (const id of ids) {
  const mine = all.filter(p => p.seller === id); if (!mine.length) { console.log(`${id}: no listings`); continue; } if (!feed && !SHOPIFY[id]) { console.log(`${id}: no public product data. Use --feed with the file from your affiliate dashboard.`); continue; }
  console.log(`\n${id}: ${mine.length} listings`); let fresh; try { fresh = feed ? parseCsv(await readFile(feed, 'utf8')).map(fromFeed).filter(Boolean) : await shop(SHOPIFY[id], mine); } catch (e) { console.log(`  could not read: ${e.message}`); continue; }
  const d = diff(mine, fresh);
  for (const { p, f } of d.change) { console.log(`  ${p.slug}: $${p.price} -> $${f.price}`); if (has('write')) { p.price = f.price; delete p.priceNote; changed++; } }
  for (const { p, f } of d.check) console.log(`  CHECK ${p.slug}: $${p.price} vs $${f.price}. ${f.unsure ? 'It comes in several versions and I cannot tell which is yours' : 'Too big a jump to save'}, so look at the page.`);
  for (const { p, f } of [...d.change, ...d.same]) { if (f.inStock === false) console.log(`  out of stock: ${p.slug}`); if (has('write')) p.priceChecked = today; }
  if (d.missing.length) console.log(`  not found: ${d.missing.map(p => p.slug).join(', ')}`); console.log(`  ${d.same.length} unchanged, ${d.change.length} moved, ${d.check.length} to check`);
  if (has('new')) { const have = new Set(all.map(p => cleanUrl(p.url))), list = fresh.filter(f => !have.has(cleanUrl(f.url))); await mkdir(new URL('../incoming/', import.meta.url), { recursive: true }); await writeFile(new URL(`../incoming/${id}.json`, import.meta.url), JSON.stringify(list, null, 1)); console.log(`  ${list.length} products you do not list yet, saved to incoming/${id}.json`); }
}
if (has('write')) { await writeFile(file, JSON.stringify(all, null, 1)); console.log(`\nSaved ${changed} price changes.`); } else console.log('\nNothing saved. Add --write to keep the changes.');
