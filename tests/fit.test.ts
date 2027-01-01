import { describe, expect, it } from 'vitest';
import { packNeed, plugFamily, packsFor, chargersFor, radiosFor, receiversFor, radioSets, cost, allIn, checklist } from '../src/lib/fit';
import { products, planes, cars, gear, bySlug } from '../src/lib/catalog';
describe('reading battery lines', () => {
  it.each([
    ['4S 14.8V 2600mAh 25C LiPo, EC5', [4, 4], [2600, 2600], 'EC5', 1], ['3S 2200-3200mAh', [3, 3], [2200, 3200], null, 1], ['2S-4S LiPo', [2, 4], null, null, 1], ['14.8V 2600mAh 25C LiPo, EC5', [4, 4], [2600, 2600], 'EC5', 1],
    ['2 x 6S 5000mAh, EC5', [6, 6], [5000, 5000], 'EC5', 2], ['Two 3S 5000mAh, IC5', [3, 3], [5000, 5000], 'EC5', 2], ['6,000mAh 3S XT60', [3, 3], [6000, 6000], 'XT60', 1], ['2S, up to 165 x 51 x 48 mm', [2, 2], null, null, 1],
  ] as const)('%s', (line, cells, mah, plug, count) => expect(packNeed(line)).toEqual({ cells, mah, plug, count }));
  it('suggests nothing for old round-cell packs or blanks', () => { for (const l of ['7.2V NiMH stick pack', '8S: 2x 4S 5000mAh, or 1x 6S 5000mAh plus 1x 2S 5000mAh', '', undefined]) expect(packNeed(l)).toBeNull(); });
  it('knows which plugs mate', () => { expect(plugFamily('IC3')).toBe(plugFamily('EC3')); expect(plugFamily('IC5')).toBe(plugFamily('EC5')); expect(plugFamily('IC3')).not.toBe(plugFamily('IC5')); expect(plugFamily('Traxxas iD')).toBe('TRX'); });
});
describe('suggested parts', () => {
  const run = [...planes, ...cars];
  it('never offers a pack with the wrong cells or a plug that will not fit', () => { for (const p of run) { const n = packNeed(p.specs.battery, p.brand); for (const { p: g } of packsFor(p, gear)) { expect(g.specs.cells!, p.slug).toBeGreaterThanOrEqual(n!.cells![0]); expect(g.specs.cells!, p.slug).toBeLessThanOrEqual(n!.cells![1]); const plug = plugFamily(g.specs.connector); if (n!.plug && plug) expect(plug, p.slug).toBe(n!.plug); } } });
  it('keeps car packs on cars and plane packs on planes', () => { for (const p of run) for (const { p: g } of packsFor(p, gear)) expect(/car pack|traxxas/i.test(`${g.name} ${g.brand}`), p.slug).toBe(p.kind === 'car'); });
  it('only offers chargers that can charge a suggested pack', () => { for (const p of run) { const packs = packsFor(p, gear); for (const { p: c } of chargersFor(p, gear)) if (packs.length) expect(packs.some(k => k.p.specs.cells! <= c.specs.maxCells! && /spektrum/i.test(k.p.brand) === /spektrum/i.test(c.brand) && /traxxas/i.test(k.p.brand) === /traxxas/i.test(c.brand)), `${p.slug} ${c.slug}`).toBe(true); } });
  it('offers bind-and-fly planes only Spektrum radios with enough channels', () => { for (const p of planes.filter(p => /BNF/.test(p.ready))) for (const { p: g } of radiosFor(p, gear)) { expect(g.brand).toMatch(/spektrum/i); expect(g.specs.channels!).toBeGreaterThanOrEqual(p.specs.channels ?? 6); } });
  it('adds up a running total that is never under the sticker price', () => { let some = 0; for (const p of products) { const t = allIn(p, gear); if (t !== null) { expect(t, p.slug).toBeGreaterThanOrEqual(p.show); some++; } } expect(some).toBeGreaterThan(60); expect(allIn(gear[0], gear)).toBeNull(); });
  it('does not offer a bench charger when a USB plug is all you need', () => { for (const p of run) for (const c of checklist(p, gear)) if (/usb/i.test(c.need)) expect(c.picks, p.slug).toEqual([]); });
  it('covers every missing part with a heading', () => { for (const p of run) expect(checklist(p, gear).map(x => x.need)).toEqual(p.needs); });
  it('only pairs radios and receivers that talk to each other and have enough channels', () => { const fam = (x = '') => x.match(/DSM|ELRS|AFHDS/)?.[0]; for (const p of planes) for (const { radio, rx } of radioSets(p, gear)) { const need = p.specs.receiverChannels ?? p.specs.channels ?? 4; if (rx) { expect(fam(rx.specs.protocol), p.slug).toBe(fam(radio.specs.protocol)); expect(rx.specs.channels).toBeGreaterThanOrEqual(need); } else if (!/BNF/.test(p.ready)) expect(radio.specs.receiverChannels, p.slug).toBeGreaterThanOrEqual(need); } });
  it('every suggested receiver pairs with a suggested radio', () => { for (const p of planes) for (const r of receiversFor(p, gear)) expect(radiosFor(p, gear).some(x => r.why.includes(x.p.name)), p.slug).toBe(true); });
  it('every model has a running cost at or above its price', () => { for (const p of [...planes, ...cars]) expect(cost(p, gear)!.sum, p.slug).toBeGreaterThanOrEqual(p.show); });
  it('keeps packs without a balance plug away from lights that need one', () => { const p = bySlug.get('eflite-night-radian-2-0m')!; expect(packsFor(p, gear).every(x => x.p.specs.balanceLead !== false && !/smart/i.test(x.p.name))).toBe(true); });
  it('reads a plain JST plug', () => { expect(plugFamily('3S 1000mAh, JST')).toBe('JST'); expect(plugFamily('JST-XH')).toBe(null); });
});
