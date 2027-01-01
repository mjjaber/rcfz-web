// Affiliate links made by hand in a store's portal.
//   npm run links -- todo fms    make or refresh links/fms.csv (keeps links already filled in)
//   npm run links -- check fms   look at the filled-in links, change nothing
//   npm run links -- apply fms   check them, then put them on the site
// Add --allow-host=short.example when a portal gives short links on another address.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const at = f => new URL(`../${f}`, import.meta.url), [cmd, id, ...flags] = process.argv.slice(2);
const sellers = Object.fromEntries([...(await readFile(at('src/data/sellers.ts'), 'utf8')).matchAll(/^ {2}(\w+): \{ name.*?home: '([^']*)', link: '([^']*)'/gm)].map(m => [m[1], { home: m[2], link: m[3] }]));
if (!['todo', 'check', 'apply'].includes(cmd) || !sellers[id]) { console.error(`Use: npm run links -- todo|check|apply <store>\nStores: ${Object.keys(sellers).join(', ')}`); process.exit(1); }
const s = sellers[id], FILE = `links/${id}.csv`, items = JSON.parse(await readFile(at('src/data/products.json'), 'utf8')).filter(p => p.seller === id);
const host = u => new URL(u).hostname.replace(/^www\./, ''), path = u => decodeURI(new URL(u).pathname).replace(/\/$/, ''), auto = u => (s.link ? u + (u.includes('?') ? '&' : '?') + s.link : u);
const want = new Map(); for (const p of items) for (const u of new Set([p.url, ...(p.versions ?? []).map(v => v.url ?? p.url)])) if (!want.has(u)) want.set(u, `${p.brand} ${p.name}`);
/** Small CSV reader: quoted fields, doubled quotes, commas and line breaks inside quotes. */
const read = t => { const rows = [[]]; let c = '', q = false; t = t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x !== '"') c += x; else if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else if (x === '"') q = true; else if (x === ',') { rows.at(-1).push(c); c = ''; } else if (x === '\n') { rows.at(-1).push(c); c = ''; rows.push([]); } else c += x; } rows.at(-1).push(c); return rows.filter(r => r.some(Boolean)); };
const cell = v => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const got = new Map(), bad = [];
try { const [head, ...rows] = read(await readFile(at(FILE), 'utf8')), a = head.indexOf('product_link'), b = head.indexOf('affiliate_link'); if (a < 0 || b < 0) throw new Error(`${FILE} needs the columns product_link and affiliate_link`); for (const r of rows) { const u = (r[a] ?? '').trim(); if (got.has(u)) bad.push(`listed twice: ${u}`); got.set(u, (r[b] ?? '').trim()); } } catch (e) { if (e.code !== 'ENOENT') throw e; if (cmd !== 'todo') { console.error(`${FILE} is not there yet. Run: npm run links -- todo ${id}`); process.exit(1); } }

if (cmd === 'todo') {
  await mkdir(at('links/'), { recursive: true });
  await writeFile(at(FILE), ['product,product_link,affiliate_link', ...[...want].map(([u, n]) => [n, u, got.get(u) ?? ''].map(cell).join(','))].join('\n') + '\n');
  console.log(`${FILE}: ${want.size} products, ${[...want.keys()].filter(u => !got.get(u)).length} still need a link.`); process.exit(0);
}

const allowed = new Set([host(s.home), ...flags.filter(f => f.startsWith('--allow-host=')).map(f => f.slice(13).replace(/^www\./, ''))]), out = {}, seen = new Map(), codes = new Map(); let same = 0, blank = 0;
for (const [u, link] of got) {
  if (!want.has(u)) { bad.push(`not a product on the site: ${u}`); continue; }
  if (!link) { blank++; continue; }
  let l; try { l = new URL(link); } catch { bad.push(`not a link: ${link}`); continue; }
  if (l.protocol !== 'https:') { bad.push(`not https: ${link}`); continue; }
  if (!allowed.has(host(link))) { bad.push(`goes to ${host(link)}, not ${host(s.home)}: ${link}`); continue; }
  if (host(link) === host(u) && path(link) !== path(u)) { bad.push(`opens another product: ${u} -> ${link}`); continue; }
  if (host(link) === host(u) && ![...l.searchParams.keys()].some(k => !new URL(u).searchParams.has(k))) { bad.push(`has no referral code: ${link}`); continue; }
  if (seen.has(link)) { bad.push(`same link for two products: ${link}`); continue; } seen.set(link, u);
  const extra = [...l.searchParams].filter(([k]) => !new URL(u).searchParams.has(k)).map(([k, v]) => `${k}=${v}`).join('&') || '(own link for each product)'; codes.set(extra, (codes.get(extra) ?? 0) + 1);
  if (link === auto(u)) same++; else out[u] = link;
}
const missing = [...want.keys()].filter(u => !got.has(u)).length, diff = Object.keys(out).length;
console.log(`${id}: ${want.size} product links. ${same + diff} filled in and fine, ${blank + missing} empty, ${bad.length} with a problem.`);
console.log(`The site already adds: ${s.link || 'nothing'}. The portal gave: ${[...codes].map(([c, n]) => `${c} (${n})`).join(', ') || 'nothing yet'}.`);
if (bad.length) console.log(bad.join('\n'));
if (same && !diff && !bad.length) console.log('Every link is exactly what the site already uses. Nothing to change, and the empty ones do not need to be made by hand.');
if (codes.size === 1 && diff && !codes.has('(own link for each product)')) console.log(`Every link ends the same way. Changing "link" for ${id} in src/data/sellers.ts to '${[...codes.keys()][0]}' fixes all ${want.size} at once.`);
if (bad.length) process.exit(1);
if (cmd === 'apply') {
  const F = at('src/data/links.json'), all = JSON.parse(await readFile(F, 'utf8')); for (const u of want.keys()) delete all[u]; Object.assign(all, out);
  await writeFile(F, JSON.stringify(all, null, 1) + '\n'); console.log(`Saved. ${diff} products use their own link, the rest use the store code.`);
}
