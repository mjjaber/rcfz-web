import type { Product } from './catalog';

export interface PackNeed { cells: [number, number] | null; mah: [number, number] | null; plug: string | null; count: number }

const FAMILY: Record<string, string> = { EC3: 'EC3', IC3: 'EC3', EC5: 'EC5', IC5: 'EC5', XT60: 'XT60', XT30: 'XT30', XT90: 'XT90', PH: 'PH', JST: 'JST', TRX: 'TRX', DEANS: 'DEANS', IC2: 'IC2', EC2: 'IC2' };
export function plugFamily(s?: string | null): string | null {
  if (!s) return null; const t = s.toUpperCase();
  for (const k of ['EC2', 'IC2', 'EC3', 'IC3', 'EC5', 'IC5', 'XT60', 'XT30', 'XT90']) if (t.includes(k)) return FAMILY[k];
  if (/TRAXXAS|\bID\b/.test(t)) return 'TRX'; if (/DEANS|T-PLUG/.test(t)) return 'DEANS'; if (/RCY|\bJST\b(?!-?\s?(XH|PH))/.test(t)) return 'JST'; if (/\bPH\b/.test(t)) return 'PH'; return null;
}

/** Reads the pack a maker asks for, as written in the spec line. Returns null for NiMH-only or unreadable lines. */
export function packNeed(line?: string, brand = ''): PackNeed | null {
  if (!line) return null; const t = line.replace(/,(?=\d{3})/g, ''), count = /\btwo\b|\b2\s?x\s?(?=\d{1,2}S|\d{1,2}\.\d|LiPo)|\b2x\b|\bdual\b/i.test(t) ? 2 : 1;
  // Old-style 7.2 V trays take round-cell NiMH sticks. A square LiPo often will not fit, so suggest nothing.
  if (/\b7\.2\s?(V|to)/i.test(t) && !/\dS\b/.test(t)) return null;
  // Mixed sets such as "one 6S plus one 2S" need a person to read them.
  if (/\bplus\b/i.test(t)) return null;
  let cells: [number, number] | null = null; const s = [...t.matchAll(/(\d{1,2})\s?S\b/gi)].map(m => +m[1]).filter(n => n > 0 && n < 15), v = [...t.matchAll(/(\d{1,2}(?:\.\d)?)\s?V\b/gi)].map(m => Math.round(+m[1] / 3.7)).filter(n => n > 0 && n < 15), dash = t.match(/(\d{1,2})\s?-\s?(\d{1,2})\s?S\b/i);
  if (dash) s.push(+dash[1]); const all = s.length ? s : /nimh/i.test(t) ? [] : v; if (all.length) cells = [Math.min(...all), Math.max(...all)];
  const m = [...t.matchAll(/(\d{3,5})(?:\s?(?:-|to)\s?(\d{3,5}))?\s?mAh/gi)].flatMap(x => [+x[1], +(x[2] ?? x[1])]), mah: [number, number] | null = m.length ? [Math.min(...m), Math.max(...m)] : null;
  if (!cells) return null; return { cells, mah, plug: plugFamily(t) ?? (/traxxas/i.test(brand) ? 'TRX' : null), count };
}

export interface Pick { p: Product; why: string }
const byPrice = (a: Product, b: Product) => a.show - b.show;

export function packsFor(p: Product, gear: Product[]): Pick[] {
  const n = packNeed(p.specs.battery, p.brand); if (!n?.cells || (!n.mah && p.kind === 'plane')) return [];
  const carPack = (g: Product) => /car pack|traxxas/i.test(`${g.name} ${g.brand}`);
  return gear.filter(g => g.type === 'battery' && g.specs.cells && carPack(g) === (p.kind === 'car') && !(p.specs.balancePlug && (g.specs.balanceLead === false || /smart/i.test(g.name)))).flatMap(g => {
    const c = g.specs.cells!, m = g.specs.capacityMah ?? 0, plug = plugFamily(g.specs.connector); if (c < n.cells![0] || c > n.cells![1]) return [];
    if (n.mah ? m < n.mah[0] * (n.mah[0] === n.mah[1] ? 0.85 : 0.97) || m > n.mah[1] * (n.mah[0] === n.mah[1] ? 1.2 : 1.03) : m < 3000) return [];
    if (n.plug && plug && plug !== n.plug) return []; if (plug === 'TRX' && n.plug !== 'TRX') return [];
    const sure = n.plug && plug; return [{ p: g, why: `${c}S ${m} mAh.${n.count > 1 ? ' You need two.' : ''}${sure ? ' The plug matches.' : ' Check the plug before you buy.'}`, s: (sure ? 0 : 1) + (c === n.cells![1] ? 0 : 0.4) }];
  }).sort((a, b) => a.s - b.s || byPrice(a.p, b.p)).slice(0, 2).map(({ p, why }) => ({ p, why }));
}

/** Chargers that suit a pack. Spektrum Smart packs and Traxxas iD packs each want their own brand's charger. */
const house = (g: Product) => (/spektrum/i.test(g.brand) ? 'spektrum' : /traxxas/i.test(g.brand) ? 'traxxas' : 'open');
const charges = (c: Product, pack: Product) => (c.specs.maxCells ?? 0) >= (pack.specs.cells ?? 99) && house(c) === house(pack);
export function chargersFor(p: Product, gear: Product[]): Pick[] {
  const n = packNeed(p.specs.battery, p.brand); if (!n?.cells) return []; const all = gear.filter(g => g.type === 'charger').sort(byPrice), packs = packsFor(p, gear).map(x => x.p);
  if (!packs.length && n.cells[1] < 2) return []; // single cells use small plugs and their own chargers
  if (!packs.length) return all.filter(g => house(g) === (n.plug === 'TRX' ? 'traxxas' : 'open') && (g.specs.maxCells ?? 0) >= n.cells![1]).slice(0, 1).map(g => ({ p: g, why: `Charges packs up to ${g.specs.maxCells}S.` }));
  const out: Pick[] = []; for (const k of packs) { const c = all.find(g => charges(g, k)); if (c && !out.some(o => o.p === c)) out.push({ p: c, why: packs.length > 1 && !packs.every(q => charges(c, q)) ? `Goes with the ${k.brand} ${k.specs.cells}S pack above.` : `Charges packs up to ${c.specs.maxCells}S.` }); } return out;
}

const family = (s = '') => (/DSM/i.test(s) ? 'dsm' : /ELRS|ExpressLRS/i.test(s) ? 'elrs' : /AFHDS/i.test(s) ? 'flysky' : 'other');
const TALK: Record<string, string> = { dsm: 'Spektrum', elrs: 'ExpressLRS', flysky: 'Flysky' };
/** Channels to shop for: everything the plane can do if we know it, else the maker's minimum, else what the list of needs says. Null when nobody states it. */
export function channelsFor(p: Product): number | null { const said = p.needs.map(n => n.match(/at least (\d+) channels/i)?.[1]).find(Boolean); return p.specs.channelsFull ?? p.specs.channels ?? (said ? +said : null); }
const uses = (p: Product) => (p.specs.channelsFull ? ` This plane flies on ${p.specs.channels} and needs ${p.specs.channelsFull} for everything.` : p.specs.channels ? ` This plane needs ${p.specs.channels}.` : '');

export interface RadioSet { radio: Product; rx: Product | null; cost: number }
/** Radios with a receiver that talks to them. `rx` is null when the plane or the radio's own box already has one that is big enough. */
export function radioSets(p: Product, gear: Product[]): RadioSet[] {
  if (p.kind !== 'plane') return []; const most = channelsFor(p) ?? 6, least = p.specs.channels ?? most;
  // Nobody here sells a nine-channel receiver, so step down to the biggest that still flies the plane.
  for (const ch of [most, 8, least]) { if (ch > most || ch < least) continue; const sets = setsAt(p, gear, ch); if (sets.length) return sets; } return [];
}
function setsAt(p: Product, gear: Product[], ch: number): RadioSet[] {
  const bound = /BNF/.test(p.ready), out = p.specs.receiverChannels ?? ch;
  return gear.filter(g => g.type === 'radio' && (g.specs.channels ?? 0) >= ch && (g.specs.channels ?? 0) > 3 && (!bound || family(g.specs.protocol) === 'dsm')).flatMap((radio): RadioSet[] => {
    if (bound || (radio.specs.receiverChannels ?? 0) >= out) return [{ radio, rx: null, cost: radio.show }];
    const rx = gear.filter(g => g.type === 'receiver' && (g.specs.channels ?? 0) >= out && family(g.specs.protocol) === family(radio.specs.protocol)).sort(byPrice)[0]; return rx ? [{ radio, rx, cost: radio.show + rx.show }] : [];
  }).sort((a, b) => a.cost - b.cost);
}
/** The two sets worth showing: the cheapest, and the cheapest that uses a different system. */
function shown(p: Product, gear: Product[]): RadioSet[] { const all = radioSets(p, gear), [first] = all; if (!first) return []; const other = all.find(s => family(s.radio.specs.protocol) !== family(first.radio.specs.protocol)) ?? all[Math.floor(all.length / 2)]; return other && other !== first ? [first, other] : [first]; }

export function radiosFor(p: Product, gear: Product[]): Pick[] {
  return shown(p, gear).map(({ radio: g, rx }) => ({ p: g, why: `${g.specs.channels} channels.${uses(p)}${rx ? ` Goes with the ${rx.name.replace(/ receiver$/i, '')} receiver below.` : /BNF/.test(p.ready) ? '' : ` A ${g.specs.receiverChannels}-channel receiver is in its box.`}` }));
}

export function receiversFor(p: Product, gear: Product[]): Pick[] {
  if (p.ready !== 'PNP' && p.ready !== 'ARF') return [];
  return shown(p, gear).flatMap(({ radio, rx }) => (rx ? [{ p: rx, why: `Pairs with the ${radio.name} above. Other ${TALK[family(rx.specs.protocol)]} radios work too.` }] : []));
}

/** Everything the box leaves out, each with parts that fit. */
export function checklist(p: Product, gear: Product[]) {
  return p.needs.map(need => ({ need, picks: /^batter|flight pack/i.test(need) ? packsFor(p, gear) : /radio/i.test(need) ? radiosFor(p, gear) : /receiver/i.test(need) ? receiversFor(p, gear) : /charger/i.test(need) && !/usb/i.test(need) ? chargersFor(p, gear) : /batter/i.test(need) ? packsFor(p, gear) : [] }));
}

/** A fair guess at a pack we do not stock: about a dollar per watt-hour, with a floor. */
function guessPack(p: Product) { const n = packNeed(p.specs.battery, p.brand), cells = n?.cells?.[0] ?? 2, mah = n?.mah?.[0] ?? (p.kind === 'car' ? (cells > 2 ? 5000 : 3000) : cells > 4 ? 4000 : cells > 2 ? 2200 : 800); return Math.max(12, Math.round((cells * 3.7 * mah) / 1000)) * (n?.count ?? 1); }

export interface Cost { /** Model plus everything it needs. */ sum: number; /** Every part is one we list. When false, part of the sum is a guess. */ listed: boolean; /** The maker states the battery plug and it matches. */ plug: boolean }
/** What it costs to be running, using the cheapest parts here that fit. Parts we do not list are guessed, and marked. */
export function cost(p: Product, gear: Product[]): Cost | null {
  if (p.kind === 'gear') return null; let sum = p.show, set = false, paid = false, listed = true, plug = true; const guess = (n: number) => { sum += n; listed = false; };
  const cheapest = (cells: number) => gear.filter(g => g.type === 'charger' && house(g) === 'open' && (g.specs.maxCells ?? 0) >= cells).sort(byPrice)[0]?.show ?? 60;
  for (const need of p.needs) {
    if (/\bAAA?\b|transmitter cells/i.test(need) || /usb/i.test(need)) continue;
    if (/^batter|flight pack|two matching/i.test(need)) {
      const packs = packsFor(p, gear), n = packNeed(p.specs.battery, p.brand), wants = p.needs.some(x => /^charger/i.test(x)), sums = packs.map(({ p: k, why }) => { const c = wants ? gear.filter(g => g.type === 'charger' && charges(g, k)).sort(byPrice)[0] : null; return { ok: /plug matches/.test(why), t: wants && !c ? Infinity : k.show * (n?.count ?? 1) + (c?.show ?? 0) }; }).filter(x => Number.isFinite(x.t)).sort((a, b) => +b.ok - +a.ok || a.t - b.t);
      if (sums.length) { sum += sums[0].t; plug = sums[0].ok; } else guess(guessPack(p) + (wants ? cheapest(n?.cells?.[1] ?? 2) : 0)); paid = true;
    }
    else if (/radio|receiver|transmitter/i.test(need)) { if (set) continue; set = true; const r = radioSets(p, gear)[0]; if (r) sum += r.cost; else guess(p.kind === 'car' ? 60 : 180); }
    else if (/charger/i.test(need)) { if (paid || p.needs.some(x => /^batter|two matching/i.test(x))) continue; const c = chargersFor(p, gear)[0]; if (c) sum += c.p.show; else guess(cheapest(packNeed(p.specs.battery, p.brand)?.cells?.[1] ?? 2)); }
    else if (!/tools/i.test(need)) guess(/paint/i.test(need) ? 20 : 40);
  }
  return { sum: Math.round(sum * 100) / 100, listed, plug };
}
/** The total when every part is listed here, else null. */
export function allIn(p: Product, gear: Product[]): number | null { const c = cost(p, gear); return c?.listed ? c.sum : null; }
