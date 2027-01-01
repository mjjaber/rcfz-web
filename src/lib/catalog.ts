import raw from '../data/products.json';
import { sellers, type Seller } from '../data/sellers';
import { sellPrice } from '../data/pricing';
import type { ModelSpec } from './types';

export interface Specs { wingspanMm?: number; lengthMm?: number; widthMm?: number; weightG?: number; scale?: string; channels?: number; channelsFull?: number; receiverChannels?: number; balancePlug?: boolean; balanceLead?: boolean; motor?: string; battery?: string; drive?: string; topSpeedMph?: number; topSpeedNote?: string; flaps?: boolean; retracts?: boolean; stabilization?: string; cells?: number; capacityMah?: number; cRating?: number; connector?: string; protocol?: string; maxCells?: number; watts?: number }
interface Raw { slug: string; name: string; fullName: string; brand: string; kind: 'plane' | 'car' | 'gear'; type: string; level: 1 | 2 | 3; space: string | null; price: number; priceChecked: string; priceNote?: string; seller: string; url: string; sku?: string | null; ready: string; batteryIncluded?: boolean; floats?: boolean; needs: string[]; specs: Specs; model: any; take: string; headsUp: string; cost?: number; map?: number; fixedPrice?: number; sources: string[] }
export interface Product extends Omit<Raw, 'seller'> { sellerId: string; seller: Seller; mode: 'affiliate' | 'store'; buyUrl: string; earns: boolean; show: number; profit?: number; render: string; thumb: string; set: string; strip: string; top?: string; side?: string; tile: string }

export const TYPES: Record<string, { one: string; many: string; kind: 'plane' | 'car' | 'gear' }> = {
  trainer: { one: 'Trainer', many: 'Trainers', kind: 'plane' }, 'bush-plane': { one: 'Bush plane', many: 'Bush planes', kind: 'plane' }, glider: { one: 'Glider', many: 'Gliders', kind: 'plane' }, warbird: { one: 'Warbird', many: 'Warbirds', kind: 'plane' }, jet: { one: 'Jet', many: 'Jets', kind: 'plane' }, aerobatic: { one: 'Aerobatic', many: 'Aerobatic', kind: 'plane' }, biplane: { one: 'Biplane', many: 'Biplanes', kind: 'plane' }, twin: { one: 'Twin', many: 'Twins', kind: 'plane' }, airliner: { one: 'Airliner', many: 'Airliners', kind: 'plane' }, seaplane: { one: 'Seaplane', many: 'Seaplanes', kind: 'plane' }, 'flying-wing': { one: 'Flying wing', many: 'Flying wings', kind: 'plane' },
  crawler: { one: 'Crawler', many: 'Crawlers', kind: 'car' }, 'monster-truck': { one: 'Monster truck', many: 'Monster trucks', kind: 'car' }, buggy: { one: 'Buggy', many: 'Buggies', kind: 'car' }, 'stadium-truck': { one: 'Stadium truck', many: 'Stadium trucks', kind: 'car' }, 'short-course': { one: 'Short course', many: 'Short course', kind: 'car' }, 'desert-truck': { one: 'Desert truck', many: 'Desert trucks', kind: 'car' }, 'street-car': { one: 'Street and drift', many: 'Street and drift', kind: 'car' },
  radio: { one: 'Radio', many: 'Radios', kind: 'gear' }, receiver: { one: 'Receiver', many: 'Receivers', kind: 'gear' }, battery: { one: 'Battery', many: 'Batteries', kind: 'gear' }, charger: { one: 'Charger', many: 'Chargers', kind: 'gear' }, accessory: { one: 'Accessory', many: 'Accessories', kind: 'gear' },
};
export const LEVELS = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' } as const;
export const READY: Record<string, { short: string; means: string }> = {
  RTF: { short: 'Ready to fly', means: 'Plane, radio, battery and charger are in the box.' }, 'RTF Basic': { short: 'Ready to fly, add battery', means: 'The radio is in the box. You add a battery and charger.' },
  'BNF Basic': { short: 'Bind and fly', means: 'Has a receiver inside. You add a matching radio, battery and charger.' }, PNP: { short: 'Plug and play', means: 'Motor and servos are fitted. You add a radio, receiver, battery and charger.' },
  ARF: { short: 'Almost ready', means: 'Airframe is built. You add electronics, radio and battery.' }, RTR: { short: 'Ready to run', means: 'Built and painted, with a radio.' }, Kit: { short: 'Build it yourself', means: 'A kit. You build it, then add electronics.' }, 'N/A': { short: '', means: '' },
};
/** Tile colour: a flat field that the model's own paint stands out against. */
const FIELDS = ['#ffc21a', '#2f8df0', '#e8532f', '#9ed3f7', '#0f3a86', '#f6e3c2'];
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const far = (a: string, b: string) => { const [x, y] = [rgb(a), rgb(b)]; return Math.hypot(...x.map((v, i) => v - y[i])); };
function field(r: Raw, i: number) { const l = r.model?.livery ?? r.model, paint: string[] = [l?.base, l?.trim].filter(Boolean); const ok = FIELDS.map(f => ({ f, d: Math.min(...paint.map(p => far(f, p)), 400) })).filter(x => x.d > 95); return (ok.length ? ok : FIELDS.map(f => ({ f })))[i % (ok.length || FIELDS.length)].f; }

export const buyLink = (s: Seller, url: string) => (s.link ? s.link.replace('{encodedUrl}', encodeURIComponent(url)).replace('{url}', url) : url);

export const products: Product[] = (raw as unknown as Raw[]).map((r, i) => {
  const s = sellers[r.seller]; if (!s) throw new Error(`Unknown seller "${r.seller}" on ${r.slug}`);
  const ours = s.mode === 'store' ? sellPrice({ ...r, seller: r.seller }) : null;
  return { ...r, sellerId: r.seller, seller: s, mode: s.mode, buyUrl: buyLink(s, r.url), earns: !!s.link, show: ours?.price ?? r.price, profit: ours?.profit, render: `/renders/${r.slug}.webp`, thumb: `/renders/${r.slug}-320.webp`, set: `/renders/${r.slug}-320.webp 320w, /renders/${r.slug}-640.webp 640w, /renders/${r.slug}.webp 1200w`, strip: `/renders/${r.slug}-strip.webp`, top: r.kind === 'plane' && r.specs.wingspanMm ? `/renders/${r.slug}-top.webp` : undefined, side: r.kind === 'car' && r.specs.lengthMm ? `/renders/${r.slug}-side.webp` : undefined, tile: field(r, i) };
});
export const bySlug = new Map(products.map(p => [p.slug, p]));
export const planes = products.filter(p => p.kind === 'plane'), cars = products.filter(p => p.kind === 'car'), gear = products.filter(p => p.kind === 'gear');
export const hasStore = products.some(p => p.mode === 'store'), hasAffiliate = products.some(p => p.mode === 'affiliate');
/** True once at least one store has your link code in sellers.ts. */
export const anyEarn = products.some(p => p.earns), amazonEarns = !!sellers.amazon?.link;
export const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
export const money = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const inches = (mm: number) => Math.round(mm / 2.54) / 10;
export const pounds = (g: number) => (g < 454 ? `${Math.round(g / 28.35 * 10) / 10} oz` : `${Math.round(g / 45.36) / 10} lb`);
export const modelOf = (p: Product): ModelSpec => p.kind === 'gear' ? { kind: 'gear', gear: p.model } : p.kind === 'plane' ? { kind: 'plane', plane: { ...p.model, spanMm: p.specs.wingspanMm, lengthMm: p.specs.lengthMm } } : { kind: 'car', car: p.model };
export const near = (p: Product, n = 4) => products.filter(q => q.slug !== p.slug && q.kind === p.kind).map(q => ({ q, d: (q.type === p.type ? 0 : 2) + Math.abs(q.level - p.level) * 0.8 + Math.abs(Math.log(q.show / p.show)) })).sort((a, b) => a.d - b.d).slice(0, n).map(x => x.q);
