import type { Product } from './catalog';

export interface PackNeed { cells: [number, number] | null; mah: [number, number] | null; plug: string | null; count: number }

const FAMILY: Record<string, string> = { EC3: 'EC3', IC3: 'EC3', EC5: 'EC5', IC5: 'EC5', XT60: 'XT60', XT30: 'XT30', XT90: 'XT90', PH: 'PH', JST: 'JST', TRX: 'TRX', DEANS: 'DEANS', IC2: 'IC2', EC2: 'IC2' };
export function plugFamily(s?: string | null): string | null {
  if (!s) return null; const t = s.toUpperCase();
  for (const k of ['EC2', 'IC2', 'EC3', 'IC3', 'EC5', 'IC5', 'XT60', 'XT30', 'XT90']) if (t.includes(k)) return FAMILY[k];
  if (/TRAXXAS|\bID\b/.test(t)) return 'TRX'; if (/DEANS|T-PLUG/.test(t)) return 'DEANS'; if (/RCY/.test(t)) return 'JST'; if (/\bPH\b/.test(t)) return 'PH'; return null;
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
  return gear.filter(g => g.type === 'battery' && g.specs.cells && carPack(g) === (p.kind === 'car')).flatMap(g => {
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

export function radiosFor(p: Product, gear: Product[]): Pick[] {
  if (p.kind !== 'plane') return []; const ch = p.specs.channels ?? 6, spek = /BNF/.test(p.ready);
  const ok = gear.filter(g => g.type === 'radio' && (g.specs.channels ?? 0) >= ch && (!spek || /spektrum/i.test(g.brand)) && (g.specs.channels ?? 0) > 3).sort(byPrice);
  const out = ok.slice(0, 1); if (ok.length > 2) out.push(ok[Math.floor(ok.length / 2)]);
  return out.map(g => ({ p: g, why: `${g.specs.channels} channels. This plane uses ${ch}.` }));
}

export function receiversFor(p: Product, gear: Product[]): Pick[] {
  if (p.ready !== 'PNP' && p.ready !== 'ARF') return []; const ch = p.specs.channels ?? 6;
  return gear.filter(g => g.type === 'receiver' && (g.specs.channels ?? 0) >= ch).sort(byPrice).slice(0, 2).map(g => ({ p: g, why: /spektrum/i.test(g.brand) ? 'Pairs with a Spektrum radio.' : `Pairs with an ExpressLRS radio.` }));
}

/** Everything the box leaves out, each with parts that fit. */
export function checklist(p: Product, gear: Product[]) {
  return p.needs.map(need => ({ need, picks: /radio/i.test(need) ? radiosFor(p, gear) : /receiver/i.test(need) ? receiversFor(p, gear) : /charger/i.test(need) && !/usb/i.test(need) ? chargersFor(p, gear) : /batter/i.test(need) ? packsFor(p, gear) : [] }));
}

const family = (s = '') => (/DSM/i.test(s) ? 'dsm' : /ELRS|ExpressLRS/i.test(s) ? 'elrs' : /AFHDS/i.test(s) ? 'flysky' : 'other');
/** Cheapest radio, plus a receiver that talks to it unless the radio comes with one. */
function radioSet(ch: number, gear: Product[]): number | null {
  const all = gear.filter(g => g.type === 'radio' && (g.specs.channels ?? 0) >= ch).map(r => { if (/with receiver/i.test(r.name)) return r.show; const rx = gear.filter(g => g.type === 'receiver' && (g.specs.channels ?? 0) >= ch && family(g.specs.protocol) === family(r.specs.protocol)).sort(byPrice)[0]; return rx ? r.show + rx.show : Infinity; });
  const best = Math.min(...all, Infinity); return Number.isFinite(best) ? best : null;
}
/** What it costs to be running, using the cheapest parts here that fit. Null when a needed part isn't in the shop. */
export function allIn(p: Product, gear: Product[]): number | null {
  if (p.kind === 'gear') return null; let sum = p.show, set = false, paid = false;
  for (const need of p.needs) {
    if (/\bAAA?\b|transmitter cells/i.test(need)) continue;
    if (/radio|receiver/i.test(need)) { if (set) continue; if (p.kind !== 'plane') return null; set = true; const spek = /BNF/.test(p.ready), r = spek ? radiosFor(p, gear)[0]?.p.show : radioSet(p.specs.channels ?? 6, gear); if (!r) return null; sum += r; }
    else if (/usb/i.test(need)) continue;
    else if (/batter/i.test(need)) {
      const packs = packsFor(p, gear).map(x => x.p), n = packNeed(p.specs.battery, p.brand)?.count ?? 1, wantsCharger = p.needs.some(x => /^charger/i.test(x)), sums = packs.map(k => { const c = wantsCharger ? gear.filter(g => g.type === 'charger' && charges(g, k)).sort(byPrice)[0] : null; return wantsCharger && !c ? Infinity : k.show * n + (c?.show ?? 0); });
      const best = Math.min(...sums, Infinity); if (!Number.isFinite(best)) return null; sum += best; paid = true;
    }
    else if (/charger/i.test(need)) { if (paid || p.needs.some(x => /batter/i.test(x))) continue; const c = chargersFor(p, gear)[0]; if (!c) return null; sum += c.p.show; }
    else return null;
  }
  return Math.round(sum * 100) / 100;
}
