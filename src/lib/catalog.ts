import raw from '../data/products.json';
import cutData from '../data/cuts.json';
import { sellers, type Seller } from '../data/sellers';
import { sellPrice } from '../data/pricing';
import { site } from '../data/site';
import type { Dept, Raw, Slim, Version } from './types';
export type { Dept } from './types';

export const DEPTS: Record<Dept, { title: string; one: string; intro: string; types: Record<string, string> }> = {
  planes: { title: 'Planes', one: 'plane', intro: 'Warbirds, jets, trainers, gliders and balsa kits.', types: { trainer: 'Trainers', warbird: 'Warbirds', jet: 'Jets', sport: 'Aerobatic', bush: 'Bush planes', glider: 'Gliders', biplane: 'Biplanes', seaplane: 'Seaplanes', wing: 'Wings and FPV', big: 'Big multi-engine' } },
  helicopters: { title: 'Helicopters', one: 'helicopter', intro: 'GPS scale machines that hold their own hover, small starters and 3D stunt helis.', types: { scale: 'Scale', starter: 'Starters', stunt: '3D stunt' } },
  drones: { title: 'Drones', one: 'drone', intro: 'FPV drones for freestyle, filming, long range and flying round the living room.', types: { freestyle: 'Freestyle', cinewhoop: 'Filming', longrange: 'Long range', whoop: 'Tiny whoops', kit: 'Complete kits' } },
  cars: { title: 'Cars and trucks', one: 'car or truck', intro: 'Scale crawlers, monster trucks, drift cars and racers.', types: { crawler: 'Crawlers', truck: 'Trucks', drift: 'Drift', racer: 'Racers', military: 'Military' } },
  boats: { title: 'Boats', one: 'boat', intro: 'Brushless speedboats, a hydrofoil and a sailboat.', types: { speedboat: 'Speedboats', sailboat: 'Sailboats', scale: 'Scale' } },
  gear: { title: 'Gear', one: 'piece of gear', intro: 'Radios, goggles, cameras, batteries and chargers.', types: { radio: 'Radios', module: 'Modules', goggles: 'Goggles', video: 'Cameras and video', battery: 'Batteries', charger: 'Chargers', extra: 'Extras' } },
};
export const deptList = Object.keys(DEPTS) as Dept[];
export const LEVELS: Record<number, string> = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' };
export const READY: Record<string, { short: string; means: string }> = {
  RTF: { short: 'Ready to fly', means: 'Comes with its radio, battery and charger.' }, RTR: { short: 'Ready to run', means: 'Built and painted, with its radio.' },
  RS: { short: 'Add a battery', means: 'Built, with its radio. You add the battery and charger.' }, PNP: { short: 'Plug and play', means: 'Motor and servos are fitted. You add a radio, receiver, battery and charger.' },
  BNF: { short: 'Bind and fly', means: 'Has a receiver inside. You add a matching radio, battery and charger, plus goggles for an FPV drone.' }, ARF: { short: 'Almost ready', means: 'The airframe is built. You add the power system and radio gear.' }, Kit: { short: 'Build it yourself', means: 'A kit. You build it, then add the electronics.' },
};

export interface Product extends Omit<Raw, 'seller' | 'versions'> { sellerId: string; seller: Seller; mode: 'affiliate' | 'store'; buy: string; earns: boolean; show: number | null; from: boolean; profit?: number; versions: (Version & { buy: string; show: number })[]; typeName: string }

/** Adds your referral code to a store address. */
export function buyLink(s: Seller, url: string): string {
  if (!s.link) return url; if (s.link.includes('{encodedUrl}')) return s.link.replace('{encodedUrl}', encodeURIComponent(url));
  const [base, hash] = url.split('#'); return base + (base.includes('?') ? '&' : '?') + s.link + (hash ? '#' + hash : '');
}
export const products: Product[] = (raw as unknown as Raw[]).map(r => {
  const s = sellers[r.seller]; if (!s) throw new Error(`Unknown store "${r.seller}" on ${r.slug}`);
  const own = s.mode === 'store' && r.price != null, price = (p: number, cost?: number) => own ? sellPrice({ price: p, type: r.type, seller: r.seller, cost: cost ?? (p === r.price ? r.cost : undefined), map: r.map, fixedPrice: r.fixedPrice }).price : p;
  const versions = (r.versions ?? []).map(v => ({ ...v, show: price(v.price, v.cost), buy: buyLink(s, v.url ?? r.url) })), live = versions.filter(v => v.stock);
  return { ...r, sellerId: r.seller, seller: s, mode: own ? 'store' : 'affiliate', buy: buyLink(s, r.url), earns: !!s.link, show: r.price == null ? null : live.length ? Math.min(...live.map(v => v.show)) : price(r.price), from: new Set(live.map(v => v.show)).size > 1, profit: own ? sellPrice({ price: r.price!, type: r.type, seller: r.seller, cost: r.cost, map: r.map, fixedPrice: r.fixedPrice }).profit : undefined, was: own ? undefined : r.was, versions, typeName: DEPTS[r.dept].types[r.type] ?? r.type };
});
const index = new Map(products.map(p => [p.slug, p]));
export const get = (slug: string): Product => { const p = index.get(slug); if (!p) throw new Error(`No product called "${slug}"`); return p; };
export const inDept = (d: Dept) => products.filter(p => p.dept === d);
export const picks = products.filter(p => p.pick).sort((a, b) => a.pick!.order - b.pick!.order);
export const deals = products.filter(p => p.was && p.show && p.stock !== false && p.was / p.show > 1.08).sort((a, b) => b.was! / b.show! - a.was! / a.show!);
export const hasStore = products.some(p => p.mode === 'store'), hasAffiliate = products.some(p => p.mode === 'affiliate');

/** Products cut out of their studio background: width, height, place on the sheet. */
export const cuts = cutData as unknown as Record<string, [number, number, number] | undefined>;
/** Each department's color, and the text color that reads on it. */
export const TONE: Record<Dept, [bg: string, ink: string]> = { planes: ['#6cc0fa', '#071b36'], helicopters: ['#0b4fa8', '#ffffff'], drones: ['#ffc233', '#071b36'], cars: ['#ff8a1f', '#071b36'], boats: ['#2fc4d0', '#071b36'], gear: ['#c3ddf2', '#071b36'] };
export const photo = (p: { slug: string }, n: number | string = 1) => `/photos/${p.slug}-${n}.webp`;
export const tile = (p: { slug: string }) => `/photos/${p.slug}-t.webp`, shot = (p: { slug: string }) => `/photos/${p.slug}-a.webp`;
export const money = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
export const checked = day(site.checked);
export const full = (p: Product) => p.name.toLowerCase().startsWith(p.brand.toLowerCase()) ? p.name : `${p.brand} ${p.name}`;
export const brandSlug = (b: string) => b.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const inches = (mm: number) => mm / 25.4;
/** "43 in wingspan", said the way the department says it. */
export function sizeText(p: Product): string {
  if (!p.size || p.dept === 'gear') return ''; const i = inches(p.size), n = i >= 10 ? Math.round(i) : Math.round(i * 10) / 10;
  if (p.dept === 'drones') return `${p.size} mm frame`; return `${n} in ${p.dept === 'planes' ? 'wingspan' : p.dept === 'helicopters' ? 'rotor' : 'long'}`;
}
export const near = (p: Product, n = 8) => products.filter(q => q.slug !== p.slug && q.dept === p.dept && q.stock !== false).map(q => ({ q, d: (q.type === p.type ? 0 : 1.6) + Math.abs(q.level - p.level) * 0.6 + Math.abs(Math.log((q.show ?? 200) / (p.show ?? 200))) + (q.brand === p.brand ? 0 : 0.15) })).sort((a, b) => a.d - b.d).slice(0, n).map(x => x.q);

/** The version shown first: the one the channel flew, or else the cheapest in stock. */
export const startOf = (p: Product) => { const i = p.versions.findIndex(v => v.stock && v.label === p.pick?.version); return i >= 0 ? i : p.versions.findIndex(v => v.stock && v.show === p.show); };
type V = Product['versions'][number];
const hasPack = (p: Product, v?: V) => /RTF|RTR/.test(v?.ready ?? '') || (!v?.ready && /RTF|RTR/.test(p.ready ?? '')) || /\b[1-9] batter/.test(v?.label ?? '');
/** What you still have to buy for a version. Empty means nothing. Null means the store does not say. */
export function needs(p: Product, v?: V): string | null {
  if (v?.add !== undefined) return v.add; const base = p.add, mine = v?.ready && v.ready !== p.ready;
  if (mine && /RTF|RTR/.test(v.ready!)) { if (/no charger listed/i.test(base ?? '')) return 'A charger (the store does not list one)'; const aa = base?.match(/\d AAA? batteries/)?.[0]; return aa ? `${aa} for the radio` : ''; }
  if (mine && v.ready === 'PNP' && !base) return 'Radio. Check the store page for the battery and charger'; if (!base || !v) return base;
  let s = base; if (/camera|DJI O4|analog/i.test(v.label) && !/no camera/i.test(v.label)) s = s.replace(/^Camera and video transmitter, goggles/, 'Goggles').replace(/DJI O4 air unit, /, '');
  return /\b[1-9] batter/.test(v.label) ? s.replace(/^Radio and battery/, 'Radio') : s;
}
const low = (t: string) => (/^([A-Z][a-z]+|A)\b(?!A)/.test(t) && !/^AA/.test(t) && !/^(Walksnail|FrSky|ExpressLRS|Nano)/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
/** The same thing as a sentence. */
export function needsText(p: Product, v?: V): string {
  const a = needs(p, v), r = v?.ready ?? p.ready ?? '';
  if (a) return `You add: ${low(a)}.`; if (a === '') return /RTF|RTR/.test(r) ? 'Nothing else to buy. It comes with its radio, battery and charger.' : 'Nothing else to buy.';
  if (r === 'RTF') return 'Sold ready to fly. Check the store page for the battery, charger and any AA cells.'; if (r === 'RTR') return 'Sold ready to run. Check the store page for the battery, charger and any AA cells.'; if (READY[r]) return READY[r].means;
  return p.dept === 'drones' ? 'The store page does not say what is in the box. A drone like this normally needs goggles, a matching radio, batteries and a charger.' : 'The store page does not say what is in the box, so check before you buy.';
}
/** A real total: this version, a battery that fits it and a charger that can fill it. Nothing is left out without saying so. */
export function billFor(p: Product, v?: V): { kit: { p: Product; name: string; price: number }[]; total: number | null; note: string } | null {
  const a = needs(p, v); if (!a || hasPack(p, v)) return null; const pack = packsFor(p, 1)[0], charger = chargerFor(p), two = /\btwo \dS/i.test(a) ? 2 : 1; if (!pack && !charger) return null;
  const kit = [...(pack ? [{ p: pack.p, name: `${two > 1 ? '2 x ' : ''}${pack.p.brand} ${pack.p.name.replace(/ LiPo packs?.*| LiHV packs?.*| packs?,.*/i, '')}, ${(pack.v?.label.match(/[\d,]+ mAh/)?.[0] ?? pack.label.replace(/^\dS /, ''))}`, price: (pack.v?.show ?? pack.p.show!) * two }] : []), ...(charger ? [{ p: charger, name: full(charger), price: charger.show! }] : [])];
  const left = a.replace(/\([^)]*\)/g, '').replace(/\..*/, '').split(/,\s|\sand\s/).map(t => t.trim()).filter(Boolean).filter(t => !(charger && /charger/i.test(t)) && !(pack && /batter/i.test(t) && !/\bAAA?\b|receiver/i.test(t))).map(low); if (charger) left.push('a power supply for the charger');
  const open = /motor|engine|ESC|speed control|servo|propeller|covering|\bfan\b/i.test(a), base = v?.show ?? p.show, names = pack ? `${two > 1 ? 'two batteries' : 'a battery'}${charger ? ` and ${two > 1 ? 'a ' : ''}charger` : ''}` : 'a charger';
  return { kit, total: open || base == null ? null : Math.round((base + kit.reduce((n, k) => n + k.price, 0)) * 100) / 100, note: `With ${names}. Not counted: ${left.length > 1 ? `${left.slice(0, -1).join(', ')} and ${left.at(-1)}` : left[0]}.` };
}

/** Battery packs that suit a model: same cell count, closest capacity the series comes in. */
export function packsFor(p: Product, n = 3): { p: Product; v?: Product['versions'][number]; label: string }[] {
  const b = p.battery; if (!b || p.dept === 'gear' || /included/i.test(p.specs.find(s => s[0] === 'Battery')?.[1] ?? '') || p.ready === 'RTF') return [];
  const air = p.dept !== 'cars' && p.dept !== 'boats', mahOf = (t: string) => +(t.replace(/,/g, '').match(/(\d{3,5})\s*mAh/i)?.[1] ?? 0);
  return products.filter(q => q.type === 'battery' && q.stock !== false && !(air && q.ground) && new RegExp(`\\b${b.cells}S\\b`).test(q.name + ' ' + q.specs.map(s => s[1]).join(' '))).flatMap(q => { const all = q.versions.length ? q.versions.filter(v => v.stock).map(v => ({ v, mah: mahOf(v.label) })) : [{ v: undefined, mah: mahOf(q.name + ' ' + JSON.stringify(q.specs)) }]; const best = all.filter(x => x.mah).sort((x, y) => (b.mah ? Math.abs(x.mah - b.mah) - Math.abs(y.mah - b.mah) : x.mah - y.mah))[0]; return best && (!b.mah || (best.mah / b.mah > 0.8 && best.mah / b.mah < 1.25)) ? [{ p: q, v: best.v, mah: best.mah, label: `${b.cells}S ${best.mah.toLocaleString('en-US')} mAh` }] : []; })
    .sort((x, y) => (b.mah ? Math.abs(x.mah - b.mah) - Math.abs(y.mah - b.mah) : 0) || (x.v?.show ?? x.p.show!) - (y.v?.show ?? y.p.show!)).slice(0, n);
}
/** The cheapest charger in stock that handles the pack: enough cells, and enough watts to fill it in about an hour. */
export function chargerFor(p: Product): Product | undefined {
  const b = p.battery; if (!b || p.dept === 'gear' || !/charger/i.test(p.add ?? '')) return; const spec = (q: Product, k: string) => q.specs.find(s => s[0] === k)?.[1] ?? '', watts = b.cells * 4.2 * (b.mah ?? 2200) / 1000;
  return products.filter(q => q.type === 'charger' && q.stock !== false && q.show && +(spec(q, 'Cells').match(/to (\d)S/)?.[1] ?? 0) >= b.cells && +(spec(q, 'Power').match(/(\d+)W/)?.[1] ?? 0) >= watts).sort((x, y) => x.show! - y.show!)[0];
}
export const slim = (): Slim[] => products.map(p => ({ s: p.slug, n: p.name, b: p.brand, d: p.dept, t: p.type, l: p.level, r: p.ready, p: p.show, f: p.from, w: p.was, a: !!p.action && p.action > 1, x: `${p.dept} ${DEPTS[p.dept].one} ${p.typeName} ${p.dept === 'gear' ? '' : LEVELS[p.level]} ${READY[p.ready ?? '']?.short ?? ''} ${p.versions.map(v => v.label).join(' ')} ${p.specs.filter(s => /scale|battery|channels/i.test(s[0])).map(s => s[1]).join(' ')}`.toLowerCase(), z: p.flat, q: p.stock !== false, m: p.size, c: cuts[p.slug] }));
