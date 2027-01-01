/** The parts a model still needs, picked from our own listings, and what it costs with them. */
import { full, hasPack, money, needs, products, type Product } from './catalog';

type Version = Product['versions'][number];
type Role = 'radio' | 'cells' | 'receiver' | 'battery' | 'charger';
/** One thing to buy next to the model. `key` names a pack, `cells` says how big a pack a charger is for. */
export interface Part { role: Role; p: Product; name: string; why: string; price: number; buy: string; key?: string; cells?: number }
export interface Bill { kit: Part[]; total: number | null; note: string; full: boolean }

const spec = (q: Product, k: string) => q.specs.find(s => s[0] === k)?.[1] ?? '';
const num = (s: string) => +s.replace(/,/g, '');
const mAh = (n: number) => `${n.toLocaleString('en-US')} mAh`;
const list = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] ?? '');
const an = (s: string) => `${/^[XE]/.test(s) ? 'an' : 'a'} ${s}`;
const low = (t: string) => (/^([A-Z][a-z]+|A)\b(?!A)/.test(t) && !/^(Walksnail|FrSky|ExpressLRS|Nano)/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);

const PLUGS: [RegExp, string][] = [[/XT ?90/i, 'XT90'], [/XT ?60/i, 'XT60'], [/XT ?30/i, 'XT30'], [/\bEC5/i, 'EC5'], [/\bEC3/i, 'EC3'], [/T-(connector|plug)|Deans/i, 'T-plug'], [/QS8/i, 'QS8'], [/BT ?2\.0/i, 'BT2.0'], [/\bJST/i, 'JST']];
const plugsIn = (t: string) => PLUGS.filter(([r]) => r.test(t)).map(x => x[1]);

/** Things that do not stop a total from being useful: cells from any shop, and glue. They are always named in the note. */
const SMALL = /\bAAA?\b|\b(glue|adhesive|thread locker)\b/i;
const ONLY_AA = /^(\d+ |two |four |six |eight )?AAA? [^,]*$/i;

/** The plug a model takes, when its page names exactly one. */
export const plugOf = (p: Product): string | undefined => { const l = plugsIn([spec(p, 'Battery'), spec(p, 'Connector'), spec(p, 'Speed control'), p.add ?? ''].join(' ')); return l.length === 1 ? l[0] : undefined; };

/** The capacity a model asks for. `stated` is false when the store gives none and the size is our own estimate. */
export function asks(p: Product): { lo: number; hi: number; stated: boolean } | null {
  const b = p.battery; if (!b) return null; const said = `${spec(p, 'Battery')}`, parts = said.split(/,? or (?=(?:two )?\d{1,2}S\b)/i);
  for (const t of [...parts.filter(x => new RegExp(`\\b${b.cells}S`).test(x)), said]) {
    const r = t.match(/([\d,]{3,6})\s*(?:mAh)?\s*(?:to|or)\s*([\d,]{3,6})\s*mAh/i), one = t.match(/([\d,]{3,6})\s*mAh/i), lo = num((r ?? one)?.[1] ?? '0'), hi = num(r?.[2] ?? one?.[1] ?? '0');
    if (lo && (!b.mah || (b.mah >= lo * 0.98 && b.mah <= hi * 1.02))) return { lo, hi, stated: true };
  }
  return b.mah ? { lo: b.mah, hi: b.mah, stated: /mAh/i.test(said + (p.add ?? '')) } : null;
}

/** The current a pack has to deliver: the discharge rating the maker asks for, or else what the speed controls can pull together. */
function amps(p: Product): number {
  const c = +(spec(p, 'Battery').match(/(\d+)C or more/)?.[1] ?? 0), lo = asks(p)?.lo; if (c && lo) return (c * lo) / 1000; const t = spec(p, 'Speed control'), a = +(t.match(/(\d+)A\b/)?.[1] ?? 0); return a * (/^(two|2 x)/i.test(t) ? 2 : /^(four|4 x)/i.test(t) ? 4 : 1);
}

export interface Pack { p: Product; v?: Version; mah: number; cells: number; plug?: string; off: number; pair: boolean; label: string; price: number; buy: string }
/** Battery packs that suit a model, best first: right cell count, right plug, inside the capacity it asks for, and strong enough. */
export function packsFor(p: Product, n = 3): Pack[] {
  const b = p.battery, want = asks(p); if (!b || p.dept === 'gear' || /(?<!not )included/i.test(spec(p, 'Battery')) || p.ready === 'RTF') return [];
  const air = p.dept !== 'cars' && p.dept !== 'boats', plug = plugOf(p), pull = amps(p), short = /shorty/i.test(`${spec(p, 'Battery')} ${p.add}`);
  const all = products.filter(q => q.type === 'battery' && q.stock !== false && !(air && q.ground)).flatMap(q => (q.versions.length ? q.versions.filter(v => v.stock) : [undefined]).map(v => {
    const t = v?.label ?? '', cells = +((t.match(/\b(\d)S\b/) ?? spec(q, 'Cells').match(/^(\d)S/))?.[1] ?? 0), mah = num((t.match(/([\d,]{3,6})\s*mAh/i) ?? spec(q, 'Capacity').match(/([\d,]{3,6})\s*mAh/i))?.[1] ?? '0'), c = +((t.match(/(\d+)C\b/) ?? spec(q, 'Discharge').match(/(\d+)C\b/))?.[1] ?? 0), own = plugsIn(t)[0] ?? plugsIn(spec(q, 'Connector'))[0];
    const off = !want || !mah ? 0 : mah < want.lo ? mah / want.lo - 1 : mah > want.hi ? mah / want.hi - 1 : 0, price = v?.show ?? q.show;
    return { p: q, v, mah, cells, plug: own, off, pair: /2-pack/i.test(q.name), label: `${cells}S ${mAh(mah)}`, price: price ?? 0, buy: v?.buy ?? q.buy, ok: cells === b.cells && mah > 0 && price != null && Math.abs(off) <= 0.25 && (!pull || !c || (mah / 1000) * c >= pull), bad: Math.abs(off) + (plug && own !== plug ? 0.5 : 0) + (!short && /shorty/i.test(t + q.name) ? (air ? 0.05 : 0.2) : 0) };
  })).filter(x => x.ok).sort((x, y) => x.bad - y.bad || x.price - y.price);
  return all.filter((x, i) => all.findIndex(y => y.p === x.p) === i).slice(0, n).map(({ ok: _ok, bad: _bad, ...x }) => x);
}

/** The cheapest charger in stock that handles the pack: enough cells, enough watts to fill it in about an hour, and its plug if any charger has it. */
export function chargerFor(p: Product, a: string | null = p.add ?? '', pack?: Pack): Product | undefined {
  // Single cells use tiny plugs these chargers do not have, so none is suggested.
  const b = p.battery; if (!b || b.cells < 2 || p.dept === 'gear' || !/charger/i.test(a ?? '')) return;
  const watts = b.cells * 4.2 * Math.max(pack?.mah ?? 0, b.mah ?? 2200) / 1000, plug = pack?.plug ?? plugOf(p), all = products.filter(q => q.type === 'charger' && q.stock !== false && q.show && +(spec(q, 'Cells').match(/to (\d)S/)?.[1] ?? 0) >= b.cells && +(spec(q, 'Power').match(/(\d+)W/)?.[1] ?? 0) >= watts).sort((x, y) => x.show! - y.show!);
  return (plug && all.find(q => plugsIn(spec(q, 'Connector')).includes(plug))) || all[0];
}

/** The cheapest full radio with ExpressLRS inside that flies planes as well as drones, and the cells it runs on. */
const RADIO = { slug: 'radiomaster-pocket-radio', version: /ELRS, FCC/, cells: 'radiomaster-18650-3200mah-radio-cell', pair: /^Two/ };
/** The most channels a plane can use, so its flaps and gear are never left without one. Undefined when its page does not say. */
export const leads = (p: Product, a = ''): number | undefined => { const l = (a.match(/(\d+)-channel radio/)?.[1] ?? spec(p, 'Channels').replace(/[\d.]+ ?GHz/gi, '')).match(/\d+/g)?.map(Number).filter(n => n < 19) ?? []; return l.length ? Math.max(...l) : undefined; };
/** Every ExpressLRS receiver we list that takes servo leads, one entry per version. */
const receivers = () => products.filter(q => q.type === 'receiver' && q.stock !== false && !/surface|ER\d+C\b|helicopter/i.test(q.name) && /ExpressLRS/.test(spec(q, 'Protocol')) && /\d PWM/.test(spec(q, 'Channels'))).flatMap(q => (q.versions.length ? q.versions.filter(v => v.stock && !(/\b(868|9\d\d)\s?MHz/i.test(v.label) && !/2\.4/.test(v.label))) : [undefined]).map(v => {
  const own = v?.label.match(/^(\S+), (\d+) channels/), ch = +(own?.[2] ?? spec(q, 'Channels').match(/^(\d+) PWM/)?.[1] ?? 0); return { q, ch, name: own ? `${q.brand} ${own[1]} receiver` : full(q), price: v?.show ?? q.show, buy: v?.buy ?? q.buy };
})).filter((x): x is typeof x & { price: number } => x.ch > 0 && x.price != null).sort((x, y) => x.price - y.price);

/** The radio side: a radio, its cells and a receiver with enough channels. Only where the box needs exactly that. */
function radioParts(p: Product, a: string): Part[] {
  const both = p.dept === 'planes' && /radio( with [^,]+)?(, | and )receiver(,| and|$)/i.test(a), only = p.dept === 'drones' && /(^|, )(ELRS|ExpressLRS) radio/i.test(a); if (!both && !only) return [];
  const r = products.find(q => q.slug === RADIO.slug), v = r?.versions.find(x => x.stock && RADIO.version.test(x.label)), c = products.find(q => q.slug === RADIO.cells), two = c?.versions.find(x => x.stock && RADIO.pair.test(x.label)); if (!r || !v || !c || !two) return [];
  const uses = leads(p, a), rx = both ? receivers().find(x => x.ch >= (uses ?? 8)) : undefined; if (both && !rx) return [];
  return [{ role: 'radio', p: r, name: `${r.brand} Pocket, ExpressLRS`, why: 'Works with any ExpressLRS model you add later', price: v.show, buy: v.buy }, { role: 'cells', p: c, name: 'Two 18650 cells', why: 'What the radio runs on', price: two.show, buy: two.buy }, ...(rx ? [{ role: 'receiver' as const, p: rx.q, name: rx.name, why: uses ? `${rx.ch} channels, and this plane uses up to ${uses}` : `${rx.ch} channels. The store does not say how many this plane uses`, price: rx.price, buy: rx.buy }] : [])];
}

function packPart(p: Product, k: Pack, two: boolean): Part {
  const want = asks(p), plug = plugOf(p), trip = p.dept === 'cars' || p.dept === 'boats' ? 'runs' : 'flights', range = want && want.hi > want.lo ? `${want.lo.toLocaleString('en-US')} to ${mAh(want.hi)}` : want ? mAh(want.lo) : '';
  const fit = !want ? `${k.cells}S, the cell count it asks for` : !want.stated ? `${k.cells}S, a usual size for a model like this. The store gives no capacity` : Math.abs(k.off) < 0.04 ? (want.hi > want.lo ? `${k.cells}S, inside the ${range} it asks for` : `${k.cells}S, the size it asks for`) : k.off < 0 ? `${k.cells}S, smaller than the ${range} it asks for, so ${trip} are shorter` : `${k.cells}S, bigger than the ${range} it asks for, so measure the space first`;
  const many = two && !k.pair, name = k.p.name.replace(/ ?\(\d-pack\)/i, '').replace(/,? (?:\d-)?packs?\b.*$/i, '').replace(/,? ?[\d,]+ ?mAh\b/i, '').replace(/, (?:XT\d+|EC\d|JST|T)$/, '').replace(/ (LiPo|LiHV)$/i, '');
  return { role: 'battery', p: k.p, name: `${many ? '2 x ' : ''}${k.p.brand} ${name}, ${mAh(k.mah)}${k.pair ? ', pack of two' : ''}${k.plug ? `, ${k.plug}` : ''}`, why: `${fit}${plug && k.plug && plug !== k.plug ? `. Its plug is ${k.plug}, the model takes ${plug}` : ''}`, price: k.price * (many ? 2 : 1), buy: k.buy, key: `${k.p.slug}|${k.v?.label ?? ''}` };
}

/** A real total: this version and everything it still needs that we can name. Whatever is left out is listed in the note. */
export function billFor(model: Product, v?: Version): Bill | null {
  const a = needs(model, v); if (!a) return null;
  // "4S battery" in this version's own list wins over the cell count of the model as a whole.
  const said = [...new Set([...a.matchAll(/\b(\d)S\b/g)].map(m => +m[1]))], b = model.battery, p = b && said.length === 1 && said[0] !== b.cells ? { ...model, battery: { ...b, cells: said[0] } } : model;
  const pack = hasPack(p, v) ? undefined : packsFor(p, 1)[0], charger = chargerFor(p, a, pack), radio = radioParts(p, a); if (!pack && !charger && !radio.length) return null;
  const kit: Part[] = [...radio, ...(pack ? [packPart(p, pack, /\btwo \dS/i.test(a))] : []), ...(charger ? [{ role: 'charger' as const, p: charger, name: full(charger), why: `Fills a ${p.battery!.cells}S pack in about an hour`, price: charger.show!, buy: charger.buy, cells: p.battery!.cells }] : [])];
  const left = a.replace(/\([^)]*\)/g, '').replace(/,? such as [^,.]*/g, '').replace(/ {2,}/g, ' ').replace(/\..*/, '').split(/,\s|\sand\s/).map(t => t.trim()).filter(Boolean).filter(t => !(charger && /charger/i.test(t)) && !(pack && /batter/i.test(t) && !/\bAAA?\b|receiver/i.test(t)) && !(radio.length && ((/radio( with .+)?$/i.test(t) && !/\bAAA?\b/.test(t)) || /^receiver$/i.test(t)))).map(low), whole = left.every(t => SMALL.test(t));
  const plug = plugOf(p), feed = charger ? spec(charger, 'Input') : '', from = pack?.plug ?? plug;
  if (pack?.plug && plug && plug !== pack.plug) left.push(`${an(pack.plug)} to ${plug} adapter`);
  if (charger && from && !plugsIn(spec(charger, 'Connector')).includes(from)) left.push(`${an(from)} charging lead`);
  if (charger && !/\bAC\b/.test(feed + spec(charger, 'Power'))) left.push(/USB-C/.test(feed) ? 'a USB-C power adapter for the charger' : 'a DC power supply for the charger');
  const open = /motor|engine|ESC|speed control|servo|propeller|covering|\bfan\b/i.test(a), base = v?.show ?? p.show;
  return { kit, full: whole, total: open || base == null ? null : Math.round((base + kit.reduce((n, k) => n + k.price, 0)) * 100) / 100, note: left.length ? `Not counted: ${list(left)}.` : '' };
}

/** The cheapest honest way to get a model going: one version, its price with every part we can name, and how to say it. */
interface Way { cost: number; say: string }
const going = new Map<string, Way | null>();
function way(p: Product): Way | null {
  if (!going.has(p.slug)) {
    const to = p.dept === 'cars' ? 'drive' : p.dept === 'boats' ? 'sail' : 'fly', dear = (n: number) => n > (p.show ?? 0) * 1.001;
    const ways = p.dept === 'gear' || p.dept === 'engines' || p.stock === false ? [] : (p.versions.length ? p.versions.filter(v => v.stock) : [undefined]).map((v): Way | null => {
      const a = needs(p, v), base = v?.show ?? p.show; if (a == null || base == null) return null;
      if (a === '') return { cost: base, say: dear(base) ? `Ready-to-${to} version ${money(base)}` : p.ready === 'RTA' ? 'All in the box, some assembly' : p.unsaid ? 'Radio, battery and charger included' : `Ready to ${to} as it comes` };
      if (ONLY_AA.test(a)) { const add = `ust add ${a.match(/^(?:(?:\d+|two|four|six|eight) )?AAA? batteries/i)?.[0].replace(/^(?=[A-Z][a-z])./, c => c.toLowerCase()) ?? 'AA batteries'}`; return { cost: base, say: dear(base) ? `${money(base)} version, j${add}` : `J${add}` }; }
      const b = billFor(p, v); if (!b?.full || b.total == null) return null; const has = new Set(b.kit.map(k => k.role));
      return { cost: b.total, say: `About $${Math.round(b.total).toLocaleString('en-US')} with ${list((['radio', 'battery', 'charger'] as const).filter(r => has.has(r)))}` };
    }).filter((x): x is Way => !!x).sort((x, y) => x.cost - y.cost);
    going.set(p.slug, ways[0] ?? null);
  }
  return going.get(p.slug)!;
}
/** Null when we cannot name every part. */
export const readyCost = (p: Product): number | null => way(p)?.cost ?? null;
/** Said on tiles and in the comparison. */
export const goText = (p: Product): string => way(p)?.say ?? '';

/** The cheapest version in stock that needs nothing, or only AA cells. Often cheaper than buying the parts one by one. */
export function wholeOf(p: Product, like = ''): { i: number; label: string; price: number; but: string } | null {
  const same = (t: string) => { let n = 0; while (n < t.length && t[n] === like[n]) n++; return n; };
  const l = p.versions.map((v, i) => ({ i, v, a: needs(p, v) })).filter(x => x.v.stock && x.v.show != null && (x.a === '' || (x.a != null && ONLY_AA.test(x.a)))).sort((x, y) => x.v.show - y.v.show || same(y.v.label) - same(x.v.label))[0];
  return l ? { i: l.i, label: l.v.label, price: l.v.show, but: l.a ? ` except ${l.a.replace(/ for the .*/, '')}` : '' } : null;
}
