import ownLinks from '../src/data/links.json';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEPTS, READY, allDepts, buyLink, codeFor, refurbished, cuts, deptList, loose, shop, sparesFor, deals, get, near, needs, needsText, photo, picks, products, shot, startOf, tile } from '../src/lib/catalog';
import { billFor, chargerFor, goText, leads, packsFor, plugOf, readyCost, wholeOf } from '../src/lib/kit';
import { sellers } from '../src/data/sellers';
import { guides } from '../src/data/guides';
import { merch } from '../src/data/merch';
import { site } from '../src/data/site';
const pub = (u: string) => existsSync(new URL(`../public${u}`, import.meta.url)), bad = (f: (p: (typeof products)[number]) => boolean) => products.filter(f).map(p => p.slug);

describe('every listing', () => {
  it('has its own address', () => expect(new Set(products.map(p => p.slug)).size).toBe(products.length));
  it('sits on a shelf that exists', () => expect(bad(p => !DEPTS[p.dept]?.types[p.type])).toEqual([]));
  it('has every photo it promises', () => expect(products.flatMap(p => [tile(p), ...p.photos.map((_, i) => photo(p, i + 1)), ...(p.action && p.action > 1 ? [shot(p)] : []), ...p.versions.filter(v => typeof v.photo === 'string').map(v => photo(p, v.photo)), ...(cuts[p.slug] ? [`/cut/${p.slug}.webp`, `/cut/${p.slug}-s.webp`] : [])]).filter(u => !pub(u))).toEqual([]));
  it('is cut out of its background for the fly-through, unless the photo does not allow it', () => { expect(shop.filter(p => cuts[p.slug]).length).toBeGreaterThan(shop.length * .85); expect(picks.filter(p => !cuts[p.slug])).toEqual([]); });
  it('points versions at photos that exist', () => expect(bad(p => p.versions.some(v => typeof v.photo === 'number' && !p.photos[v.photo - 1]))).toEqual([]));
  it('shows the lowest price that is in stock', () => expect(bad(p => { const live = p.versions.filter(v => v.stock); return live.length > 0 && Math.min(...live.map(v => v.price)) !== p.price; })).toEqual([]));
  it('has a believable price, or says it has none', () => { expect(bad(p => p.price !== null && !(p.price > (p.dept === 'parts' ? .5 : 2) && p.price < 12000))).toEqual([]); expect(bad(p => !!p.was && !!p.price && p.was <= p.price)).toEqual([]); expect(products.filter(p => p.price == null).length).toBeLessThan(20); });
  it('explains what is in the box with words we define', () => expect(bad(p => !!p.ready && !READY[p.ready])).toEqual([]));
  it('is described without dashes, shouting or empty text', () => expect(bad(p => p.blurb.length < 30 || /[—–!]/.test(p.blurb + p.specs.flat().join('')))).toEqual([]));
});

describe('getting paid', () => {
  const host = (u: string) => new URL(u).hostname.replace('www.', '');
  it('sends every link, version links included, to the right store with your code on it', () => {
    const wrong: string[] = []; for (const p of products) for (const u of [p.buy, ...p.versions.map(v => v.buy)]) { if (Object.values(ownLinks as Record<string, string>).includes(u)) continue; const s = p.seller, q = new URL(u).searchParams; if (host(u) !== host(s.home)) wrong.push(`${p.slug} goes to ${host(u)}`); for (const [k, v] of new URLSearchParams(s.link)) if (q.get(k) !== v || q.getAll(k).length !== 1) wrong.push(`${p.slug} lost ${k}`); } expect(wrong).toEqual([]);
  });
  it('uses the codes from the live site', () => { const of = (id: string) => new URLSearchParams(sellers[id].link); expect(of('fms').get('ref')).toBe('wleruxtt'); expect(of('hobbyking').get('ref')).toBe('nmi0zja'); expect(of('flywing').get('ref')).toBe('RCFLIGHTZONE'); expect(of('caddx').get('ref')).toBe('RCFLIGHTZONE'); expect(of('geprc').get('ref')).toBe('kqxqxwmj'); expect(of('enginediy').get('ref')).toBe('gjvbzwwy'); expect(of('betafpv').get('sca_ref')).toBe('11142823.PP6aML6XrN'); });
  it('only RadioMaster still earns nothing', () => expect([...new Set(products.filter(p => !p.earns).map(p => p.sellerId))]).toEqual(['radiomaster']));
  it('keeps an address that already has a query or an anchor', () => { const s = { ...sellers.fms, link: 'ref=ME' }; expect(buyLink(s, 'https://x.com/p')).toBe('https://x.com/p?ref=ME'); expect(buyLink(s, 'https://x.com/p?a=1#top')).toBe('https://x.com/p?a=1&ref=ME#top'); expect(buyLink({ ...s, link: '' }, 'https://x.com/p')).toBe('https://x.com/p'); expect(buyLink({ ...s, link: 'https://n.example/c?u={encodedUrl}' }, 'https://x.com/p?a=1')).toBe('https://n.example/c?u=https%3A%2F%2Fx.com%2Fp%3Fa%3D1'); });
});

describe('discount codes', () => {
  it('are never offered on a refurbished product', () => { const r = products.filter(refurbished); expect(r.length).toBe(6); expect(r.filter(p => codeFor(p))).toEqual([]); expect(codeFor(get('flywing-bell-412-470l'))?.text).toBe('MICHAELJ'); });
  it('reach product pages only through codeFor', () => { for (const f of ['components/Picks.astro', 'pages/top-picks.astro', 'pages/compare.js.ts']) expect(readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')).not.toContain('seller.code'); });
});

describe('spare parts', () => {
  const parts = products.filter(p => p.dept === 'parts');
  it('stay out of the menus and the all counts', () => { expect(parts.length).toBeGreaterThan(200); expect(shop.length + parts.length).toBe(products.length); expect(deptList).not.toContain('parts'); expect(allDepts).toContain('parts'); });
  it('always say what they fit, or that the store does not', () => expect(parts.filter(p => !p.specs.find(s => s[0] === 'Fits')?.[1]).map(p => p.slug)).toEqual([]));
  it('are never suggested as a battery or charger', () => { for (const p of shop) for (const k of billFor(p)?.kit ?? []) expect(k.p.dept).not.toBe('parts'); });
  it('are one click from the helicopter they belong to', () => { expect(sparesFor(get('flywing-fw450l-3d'))?.href).toBe('/parts/fw450/'); expect(sparesFor(get('flywing-bell-412-470l'))?.href).toBe('/parts/scale/'); expect(sparesFor(get('flywing-x-wing-fighter-fpv-set'))?.href).toBe('/parts/xwing/'); expect(sparesFor(get('fms-ranger-1220mm'))).toBeUndefined(); });
  it('and refurbished helicopters say so in their name', () => expect(products.filter(p => p.specs.some(s => s[0] === 'Condition' && s[1] === 'Refurbished')).map(p => /Refurbished$/.test(p.name))).toEqual(Array(6).fill(true)));
});

describe('advice', () => {
  it('has all 24 picks from the live site, in order', () => { expect(picks.length).toBe(24); expect(picks.map(p => p.pick!.order)).toEqual([...Array(24).keys()]); });
  it('suggests packs with the right cell count and nothing twice as big', () => { for (const p of products) for (const k of packsFor(p)) { expect(k.label.startsWith(`${p.battery!.cells}S`)).toBe(true); expect(k.p.stock).not.toBe(false); if (p.dept !== 'cars' && p.dept !== 'boats') expect(k.p.ground).toBeFalsy(); } });
  it('says what is missing from every box', () => { for (const p of products) if (!loose(p)) for (const v of [undefined, ...p.versions]) { const t = needsText(p, v); expect(t).toMatch(/^[A-Z].+\.$/); expect(t).not.toMatch(/\b(dC|uSB|aA|eSC|rTF)\b|undefined/); } });
  it('follows the version you choose', () => {
    const at = (s: string, label: string) => { const p = get(s), v = p.versions.find(x => x.label === label)!; expect(v, label).toBeTruthy(); return [needs(p, v), billFor(p, v)] as const; };
    expect(at('geprc-elegant50-v2', 'DJI O4 Pro camera')[0]).not.toMatch(/camera/i); expect(at('geprc-elegant50-v2', 'No camera (WTFPV)')[0]).toMatch(/camera/i); expect(at('flywing-bell-412-470l', 'PairReady, 3 batteries')).toEqual(['Radio (no charger listed)', null]); expect(at('rochobby-mashigan-1-10', 'RTR kit, battery and charger')).toEqual(['4 AA batteries for the radio', null]); expect(at('fms-ranger-1220mm', 'Green, RTF')).toEqual(['', null]);
  });
  it('only adds up a total when it can name everything left out', () => { for (const p of products) for (const v of [undefined, ...p.versions]) { const b = billFor(p, v); if (!b) continue; expect(b.note).toMatch(/^(Not counted: .+\.)?$/); expect(b.note).not.toMatch(/undefined/); const roles = b.kit.map(k => k.role); if (roles.includes('receiver')) expect(roles).toContain('radio'); if (roles.includes('radio')) { expect(roles).toContain('cells'); expect(b.note).not.toMatch(/\bradio\b|(?<!video )\breceiver\b(?! battery)/); } for (const k of b.kit) { expect(k.p.stock).not.toBe(false); expect(k.price).toBeGreaterThan(0); } if (b.total) expect(b.total).toBeCloseTo((v?.show ?? p.show)! + b.kit.reduce((n, k) => n + k.price, 0), 2); if (/motor|servo|covering/i.test(needs(p, v) ?? '')) expect(b.total).toBeNull(); if (b.total) expect(b.total).toBeGreaterThan((v?.show ?? p.show)!); } expect(billFor(get('h-king-b-17-flying-fortress-v2-1875mm'))!.kit.find(k => k.role === 'battery')!.name).toMatch(/^2 x/); });
  it('adds a radio, its cells and a receiver with enough channels to a plug-and-play plane', () => {
    const b = billFor(get('fms-red-tail-p-51d-v8-1450mm'))!; expect(b.kit.map(k => k.role)).toEqual(['radio', 'cells', 'receiver', 'battery', 'charger']); expect(b.kit[1].price).toBeGreaterThan(10);
    let n = 0; for (const p of products) { const k = billFor(p)?.kit.find(x => x.role === 'receiver'); if (!k) continue; n++; expect(+k.why.match(/^\d+/)![0], p.slug).toBeGreaterThanOrEqual(leads(p, p.add ?? '') ?? 8); } expect(n).toBeGreaterThan(50);
    expect(leads(get('h-king-turbo-bushmaster-v2-1830mm'))).toBe(6); expect(leads(get('avios-albatross-hu-16-coast-guard-1620mm'))).toBe(7);
  });
  it('offers the right plug, or says which adapter is missing', () => {
    let same = 0; for (const p of products) { const k = packsFor(p, 1)[0], want = plugOf(p), b = k && billFor(p); if (!k?.plug || !want || !b?.kit.some(x => x.role === 'battery')) continue; if (k.plug === want) same++; else { expect(b.note, p.slug).toContain(`${k.plug} to ${want} adapter`); expect(b.kit.find(x => x.role === 'battery')!.why).toContain(`the model takes ${want}`); } } expect(same).toBeGreaterThan(30);
    expect(packsFor(get('fms-land-rover-camel-trophy-fcx10'))[0].plug).toBe('XT60');
  });
  it('never suggests a pack too weak for the speed control, and says when one is small', () => { const k = packsFor(get('xfly-a-10-thunderbolt-ii-twin-50mm'))[0]; expect(k.p.slug).not.toMatch(/shorty/); expect(packsFor(get('fms-f-86-sabre-80mm'))[0].mah).toBeGreaterThanOrEqual(4000); });
  it('never puts an ExpressLRS radio on a model with another receiver', () => { for (const p of products) for (const v of p.versions) if (/SBUS|FrSky/i.test(v.label) && !/ELRS|ExpressLRS/i.test(v.label)) expect(billFor(p, v)?.kit.some(k => k.role === 'radio') ?? false, `${p.slug} ${v.label}`).toBe(false); });
  it('tells the truth on the tile', () => {
    for (const p of products) { const t = goText(p), c = readyCost(p); expect(!t, p.slug).toBe(c == null); if (/as it comes/.test(t)) expect((p.versions.length ? p.versions.filter(v => v.stock).map(v => needs(p, v)) : [needs(p)]).includes('')).toBe(true); }
    expect(goText(get('fms-red-tail-p-51d-v8-1450mm'))).toMatch(/^About \$\d+ with radio, battery and charger$/); expect(goText(get('fms-ranger-1220mm'))).toMatch(/^Ready-to-fly version \$/);
  });
  it('points to the complete version when that is cheaper than the parts', () => { const p = get('fms-ranger-1220mm'), w = wholeOf(p)!; expect(w.label).toMatch(/RTF/); expect(w.price).toBeLessThan(billFor(p, p.versions[startOf(p)])!.total!); });
  it('shows the version the channel flew', () => { for (const p of picks.filter(p => p.pick!.version)) expect(p.versions[startOf(p)].label).toBe(p.pick!.version); });
  it('suggests a charger only when one is missing', () => { for (const p of products) if (chargerFor(p)) expect(p.add).toMatch(/charger/i); });
  it('never offers a sold-out model as a stand-in', () => { for (const p of products) for (const q of near(p)) { expect(q.stock).not.toBe(false); expect(q.slug).not.toBe(p.slug); } });
  it('calls something a deal only when the store cut the price', () => { expect(deals.length).toBeGreaterThan(10); for (const p of deals) expect(p.was! > p.price!).toBe(true); });
  it('uses guide and merch photos that exist', () => { expect(guides.filter(g => !pub(g.photo))).toEqual([]); expect(merch.filter(m => !pub(`/merch/${m.n}.webp`))).toEqual([]); });
  it('knows when prices were checked', () => { expect(site.checked).toMatch(/^\d{4}-\d\d-\d\d$/); expect(() => get('nope')).toThrow(); });
});
