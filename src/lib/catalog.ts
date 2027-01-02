import raw from '../data/products.json';
import ownLinks from '../data/links.json';
import cutData from '../data/cuts.json';
import { sellers, type Seller } from '../data/sellers';
import { sellPrice } from '../data/pricing';
import { site } from '../data/site';
import { families as rawFamilies, type Family } from '../data/families';
import type { Dept, Raw, Slim, Version } from './types';
export type { Dept } from './types';
export type MainDept = Exclude<Dept, 'parts'>;

export const DEPTS: Record<Dept, { title: string; one: string; intro: string; types: Record<string, string> }> = {
  planes: { title: 'Planes', one: 'plane', intro: 'Warbirds, jets, trainers, gliders and balsa kits.', types: { trainer: 'Trainers', warbird: 'Warbirds', jet: 'Jets', sport: 'Aerobatic', bush: 'Bush planes', glider: 'Gliders', biplane: 'Biplanes', seaplane: 'Seaplanes', wing: 'Wings and FPV', big: 'Big multi-engine' } },
  helicopters: { title: 'Helicopters', one: 'helicopter', intro: 'GPS scale machines that hold their own hover, small starters and 3D stunt helis.', types: { scale: 'Scale', starter: 'Starters', stunt: '3D stunt' } },
  drones: { title: 'Drones', one: 'drone', intro: 'FPV drones for freestyle, filming, long range and flying round the living room.', types: { freestyle: 'Freestyle', cinewhoop: 'Filming', longrange: 'Long range', whoop: 'Tiny whoops', kit: 'Complete kits' } },
  cars: { title: 'Cars and trucks', one: 'car or truck', intro: 'Crawlers, monster trucks, drift cars, tanks, excavators and nitro buggies.', types: { crawler: 'Crawlers', truck: 'Trucks', drift: 'Drift', racer: 'Racers', gas: 'Gas and nitro', tank: 'Tanks', work: 'Diggers and big rigs', military: 'Military', mini: 'Tiny' } },
  boats: { title: 'Boats', one: 'boat', intro: 'Brushless speedboats, bait boats, a hydrofoil and a sailboat.', types: { speedboat: 'Speedboats', fishing: 'Bait boats', sailboat: 'Sailboats', scale: 'Scale' } },
  engines: { title: 'Engines', one: 'mini engine', intro: 'Working engines small enough to hold, from a one-cylinder farm engine to a V12.', types: { veight: 'V8 and V12', four: 'Fours and sixes', twin: 'Twins', single: 'Singles', hitmiss: 'Farm engines', steam: 'Steam', jetengine: 'Jet engines', stirling: 'Stirling', buildkit: 'Build your own', aero: 'Airplane engines' } },
  gear: { title: 'Gear', one: 'piece of gear', intro: 'Radios, goggles, cameras, batteries and the parts inside a drone.', types: { radio: 'Radios', receiver: 'Receivers', module: 'Modules', goggles: 'Goggles', video: 'Cameras and video', battery: 'Batteries', charger: 'Chargers', flight: 'Flight controllers', motor: 'Motors', frame: 'Frames and bodies', extra: 'Extras' } },
  parts: { title: 'Spare parts', one: 'spare part', intro: 'Blades, gears, canopies and screws for Flywing machines. Match the part code before you order.', types: { scale: '470 scale helicopters', fw450: 'FW450L', fw200: 'FW200', xwing: 'X-Wing Fighter', control: 'Flight controllers and GPS' } },
};
/** Spare parts have pages, filters and search like everything else, but stay out of the menus and the "all" counts, so screws never crowd out the machines. */
export const allDepts = Object.keys(DEPTS) as Dept[], deptList = allDepts.filter((d): d is MainDept => d !== 'parts');
/** Gear and spare parts: no skill level, no size, nothing else to add. */
export const loose = (p: { dept: Dept }) => p.dept === 'gear' || p.dept === 'parts';
export const LEVELS: Record<number, string> = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' };
export const READY: Record<string, { short: string; means: string }> = {
  RTF: { short: 'Ready to fly', means: 'Comes with its radio, battery and charger.' }, RTR: { short: 'Ready to run', means: 'Built and painted, with its radio.' },
  RTA: { short: 'Some assembly', means: 'Comes with its radio, battery and charger. You fit the inside parts into the body yourself.' },
  RS: { short: 'Add a battery', means: 'Built, with its radio. You add the battery and charger.' }, PNP: { short: 'Plug and play', means: 'Motor and servos are fitted. You add a radio, receiver, battery and charger.' },
  BNF: { short: 'Bind and fly', means: 'Has a receiver inside. You add a matching radio, battery and charger, plus goggles for an FPV drone.' }, ARF: { short: 'Almost ready', means: 'The airframe is built. You add the power system and radio gear.' }, Kit: { short: 'Build it yourself', means: 'A kit. You build it, then add the electronics.' }, Built: { short: 'Comes assembled', means: 'It comes assembled. Check the store page for what you need to start it.' },
};

export interface Product extends Omit<Raw, 'seller' | 'versions'> { sellerId: string; seller: Seller; mode: 'affiliate' | 'store'; buy: string; earns: boolean; show: number | null; from: boolean; profit?: number; versions: (Version & { buy: string; show: number })[]; typeName: string }

/** Adds your referral code to a store address. */
export function buyLink(s: Seller, url: string): string {
  const made = (ownLinks as Record<string, string>)[url]; if (made) return made;
  if (!s.link) return url; if (s.link.includes('{encodedUrl}')) return s.link.replace('{encodedUrl}', encodeURIComponent(url));
  const [base, hash] = url.split('#'); return base + (base.includes('?') ? '&' : '?') + s.link + (hash ? '#' + hash : '');
}
export const products: Product[] = (raw as unknown as Raw[]).map(r => {
  const s = sellers[r.seller]; if (!s) throw new Error(`Unknown store "${r.seller}" on ${r.slug}`);
  const own = s.mode === 'store' && r.price != null, price = (p: number, cost?: number) => own ? sellPrice({ price: p, type: r.type, seller: r.seller, cost: cost ?? (p === r.price ? r.cost : undefined), map: r.map, fixedPrice: r.fixedPrice }).price : p;
  const versions = (r.versions ?? []).map(v => ({ ...v, show: price(v.price, v.cost), buy: buyLink(s, v.url ?? r.url) })), live = versions.filter(v => v.stock);
  return { ...r, sellerId: r.seller, seller: s, mode: own ? 'store' : 'affiliate', buy: buyLink(s, r.url), earns: !!s.link || r.url in ownLinks, show: r.price == null ? null : live.length ? Math.min(...live.map(v => v.show)) : price(r.price), from: new Set(live.map(v => v.show)).size > 1, profit: own ? sellPrice({ price: r.price!, type: r.type, seller: r.seller, cost: r.cost, map: r.map, fixedPrice: r.fixedPrice }).profit : undefined, was: own ? undefined : r.was, versions, typeName: DEPTS[r.dept].types[r.type] ?? r.type };
});
const index = new Map(products.map(p => [p.slug, p]));
export const get = (slug: string): Product => { const p = index.get(slug); if (!p) throw new Error(`No product called "${slug}"`); return p; };
export const refurbished = (p: { specs: [string, string][] }) => p.specs.some(s => s[0] === 'Condition' && s[1] === 'Refurbished');
/** The discount code that works on this product. Stores do not take codes on refurbished units. */
export const codeFor = (p: Product) => p.mode === 'affiliate' && !refurbished(p) ? p.seller.code : undefined;
/** Everything except spare parts. */
export const shop = products.filter(p => p.dept !== 'parts');
export const inDept = (d: Dept) => products.filter(p => p.dept === d);
export const picks = products.filter(p => p.pick).sort((a, b) => a.pick!.order - b.pick!.order);
export const deals = products.filter(p => p.was && p.show && p.stock !== false && p.was / p.show > 1.08).sort((a, b) => b.was! / b.show! - a.was! / a.show!);
export const hasStore = products.some(p => p.mode === 'store'), hasAffiliate = products.some(p => p.mode === 'affiliate');

/** Products cut out of their studio background: width, height, place on the sheet. */
export const cuts = cutData as unknown as Record<string, [number, number, number] | undefined>;
/** Each department's color, and the text color that reads on it. */
export const TONE: Record<Dept, [bg: string, ink: string]> = { planes: ['#6cc0fa', '#071b36'], helicopters: ['#0b4fa8', '#ffffff'], drones: ['#ffc233', '#071b36'], cars: ['#ff8a1f', '#071b36'], boats: ['#2fc4d0', '#071b36'], engines: ['#86d39a', '#071b36'], gear: ['#c3ddf2', '#071b36'], parts: ['#d5dfe8', '#071b36'] };
export const photo = (p: { slug: string }, n: number | string = 1) => `/photos/${p.slug}-${n}.webp`;
export const tile = (p: { slug: string }) => `/photos/${p.slug}-t.webp`, shot = (p: { slug: string }) => `/photos/${p.slug}-a.webp`;
export const money = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
export const checked = day(site.checked);
export const full = (p: Product) => p.name.toLowerCase().startsWith(p.brand.toLowerCase()) ? p.name : `${p.brand} ${p.name}`;
export const brandSlug = (b: string) => b.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const inches = (mm: number) => mm / 25.4;
/** 1450 becomes "4 ft 9 in". Under a foot it stays in inches. */
export const feet = (mm: number) => { const i = Math.round(inches(mm)); return i < 12 ? `${Math.round(inches(mm) * 10) / 10} in` : i % 12 ? `${Math.floor(i / 12)} ft ${i % 12} in` : `${i / 12} ft`; };
/** "43 in wingspan", said the way the department says it. */
export function sizeText(p: Product): string {
  if (p.dept === 'engines') return p.specs.find(s => s[0] === 'Displacement')?.[1] ?? ''; if (!p.size || loose(p)) return ''; const i = inches(p.size), n = i >= 10 ? Math.round(i) : Math.round(i * 10) / 10;
  if (p.dept === 'drones') return `${p.size} mm frame`; return `${n} in ${p.sizeOf ?? (p.dept === 'planes' ? 'wingspan' : p.dept === 'helicopters' ? 'rotor' : 'long')}`;
}
export const near = (p: Product, n = 8) => products.filter(q => q.slug !== p.slug && q.dept === p.dept && q.stock !== false).map(q => ({ q, d: (q.type === p.type ? 0 : 1.6) + Math.abs(q.level - p.level) * 0.6 + Math.abs(Math.log((q.show ?? 200) / (p.show ?? 200))) + (q.brand === p.brand ? 0 : 0.15) })).sort((a, b) => a.d - b.d).slice(0, n).map(x => x.q);

/** Famous machines with at least three models in the shop, biggest model first. */
export const families: (Family & { all: Product[]; from: number | null })[] = rawFamilies.map(f => { const all = products.filter(p => p.dept === f.dept && f.find.test(p.name) && !f.not?.test(p.name)).sort((a, b) => (b.size ?? 0) - (a.size ?? 0)), shown = all.filter(p => p.stock !== false && p.show != null).map(p => p.show!); return { ...f, all, from: shown.length ? Math.min(...shown) : null }; }).filter(f => f.all.length > 2);
/** Keeps model codes such as P-51D on one line. */
export const solid = (t: string) => t.replace(/\b([A-Z]{1,3}|F\/A)-(?=\d)/g, '$1-\u2060');
export const familyOf = (p: Product) => families.find(f => f.all.includes(p));
const weight = (l: Product[]) => l.reduce((n, p) => n + (p.dept === 'parts' ? 0.02 : p.dept === 'gear' ? 0.3 : 1), 0);
/** Brands with four or more listings get a page of their own. Machines count for more than spare packs and antennas. */
export const brandPages: { id: string; name: string; items: Product[]; main: Dept; kinds: string; from: number | null }[] = [...new Set(products.map(p => p.brand))].map(name => {
  const items = products.filter(p => p.brand === name), by = allDepts.map(d => [d, items.filter(p => p.dept === d).length] as const).filter(x => x[1]).sort((a, b) => b[1] - a[1]), prices = items.filter(p => p.stock !== false && p.show != null).map(p => p.show!);
  const say = ([d, n]: readonly [Dept, number]) => d === 'gear' ? `${n} ${n === 1 ? 'piece of gear' : 'pieces of gear'}` : d === 'parts' ? `${n} ${n === 1 ? 'spare part' : 'spare parts'}` : `${n} ${n === 1 ? { planes: 'plane', helicopters: 'helicopter', drones: 'drone', cars: 'car or truck', boats: 'boat', engines: 'engine' }[d] : d === 'cars' ? 'cars and trucks' : d}`, parts = by.map(say);
  return { id: brandSlug(name), name, items, main: (by.find(x => x[0] !== 'parts') ?? by[0])[0], kinds: parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0], from: prices.length ? Math.min(...prices) : null };
}).filter(b => b.items.length > 3).sort((a, b) => weight(b.items) - weight(a.items) || a.name.localeCompare(b.name));
/** Shelves cut by budget or skill, where a department has enough to fill one. */
export const cutsOf = (d: Dept): { id: string; title: string; intro: string; items: Product[] }[] => {
  const all = inDept(d).filter(p => p.stock !== false), name = DEPTS[d].title;
  return [...(d === 'gear' || d === 'parts' || d === 'engines' ? [] : [{ id: 'for-beginners', title: `${name} for beginners`, intro: 'Slow enough, stable enough and tough enough for a first go.', items: all.filter(p => p.level === 1) }]),
    ...[50, 100, 200, 300, 500, 1000].map(n => ({ id: `under-${n}`, title: `${name} under $${n.toLocaleString('en-US')}`, intro: `Every price was read from the store on ${checked}.`, items: all.filter(p => p.show != null && p.show < n) }))].filter(c => c.items.length > 5 && c.items.length < all.length * 0.9);
};

/** The version shown first: the one the channel flew, or else the cheapest in stock. */
/** The version a page opens on: the channel's pick, then the one in the main photo, then the cheapest. Mode 2 (throttle on the left) is what US pilots use. */
export const startOf = (p: Product) => { const at = (f: (v: Product['versions'][number]) => boolean) => p.versions.findIndex(v => v.stock && f(v)), list = [at(v => v.label === p.pick?.version), at(v => v.label === p.start), at(v => v.show === p.show && !/Mode 1/.test(v.label)), at(v => v.show === p.show)]; return list.find(i => i >= 0) ?? -1; };
type V = Product['versions'][number];
/** The box already holds a battery. */
export const hasPack = (p: Product, v?: V) => /RTF|RTR/.test(v?.ready ?? '') || (!v?.ready && /RTF|RTR/.test(p.ready ?? '')) || /\b[1-9] batter/.test(v?.label ?? '');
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
  if (a) return `You add: ${low(a)}.`; if (a === '') return r === 'RTA' ? READY.RTA.means : p.unsaid ? 'Comes with its radio, battery and charger. The store does not say what the radio runs on.' : /RTF|RTR/.test(r) ? 'Nothing else to buy. It comes with its radio, battery and charger.' : 'Nothing else to buy.';
  if (p.dept === 'engines' && r === 'Kit') return 'A kit. You put it together. Check the store page for what you need to start it.'; if (r === 'RTF') return 'Sold ready to fly. Check the store page for the battery, charger and any AA cells.'; if (r === 'RTR') return 'Sold ready to run. Check the store page for the battery, charger and any AA cells.'; if (READY[r]) return READY[r].means;
  return p.dept === 'drones' ? 'The store page does not say what is in the box. A drone like this normally needs goggles, a matching radio, batteries and a charger.' : 'The store page does not say what is in the box, so check before you buy.';
}
/** The shelf of spare parts for a machine, when we list one. */
export const sparesFor = (p: Product): { href: string; n: number; name: string } | undefined => {
  if (p.brand !== 'Flywing' || loose(p)) return; const t = /x-wing/i.test(p.name) ? 'xwing' : /FW450/i.test(p.name) ? 'fw450' : /FW200/i.test(p.name) ? 'fw200' : p.type === 'scale' && /470|V4/.test(p.name) ? 'scale' : ''; if (!t) return;
  return { href: `/parts/${t}/`, n: products.filter(q => q.dept === 'parts' && q.type === t).length, name: t === 'scale' ? "Flywing's 470 scale helicopters" : `the ${DEPTS.parts.types[t]}` };
};
/** What people call these shelves when they search. */
const ALSO: Record<string, string> = { motor: 'drone motors', flight: 'drone stack', frame: 'drone fuselage', stirling: 'hot air', steam: 'steam' };
export const slim = (): Slim[] => products.map(p => ({ s: p.slug, n: p.name, b: p.brand, d: p.dept, t: p.type, l: p.level, r: p.ready, p: p.show, f: p.from, w: p.was, a: !!p.action && p.action > 1, x: `${familyOf(p) ? `${familyOf(p)!.name} ` : ''}${p.dept} ${DEPTS[p.dept].one} ${p.typeName} ${ALSO[p.type] ?? ''} ${loose(p) ? '' : LEVELS[p.level]} ${READY[p.ready ?? '']?.short ?? ''} ${p.versions.map(v => v.label).join(' ')} ${p.specs.filter(s => /scale|battery|channels|part code|^fits/i.test(s[0])).map(s => s[1]).join(' ')}`.toLowerCase(), z: p.flat, q: p.stock !== false, m: p.size, c: cuts[p.slug] }));
