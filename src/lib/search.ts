/** Forgiving search. Spaces, hyphens, plurals and a few common nicknames should never cost someone a result. */
const SAME: Record<string, string[]> = { warthog: ['a-10'], lipo: ['battery', 'lipo'], battery: ['battery', 'batteries'],  transmitter: ['radio'], controller: ['radio', 'flight controller', 'speed controller'], fc: ['flight controller'], esc: ['esc', 'speed control'], fuselage: ['body', 'bodies'], shell: ['body', 'bodies'], locomotive: ['locomotive', 'loco'], train: ['locomotive', 'loco', 'train'], vtx: ['video transmitter'], boxer: ['boxer', 'flat twin', 'flat-four', 'flat four', 'flat-six'], jeep: ['willys', 'jeep'], remote: ['radio'], helicopter: ['helicopter'], heli: ['helicopter'], copter: ['helicopter'], quad: ['drone'], quadcopter: ['drone'], truck: ['truck', 'truggy'], rc: [''], rtf: ['ready to fly'], rtr: ['ready to run'], pnp: ['plug and play'], bnf: ['bind and fly'], plane: ['plane', 'trainer', 'warbird', 'jet', 'glider', 'aerobatic', 'twin', 'biplane'], airplane: ['plane', 'trainer', 'warbird', 'jet', 'glider', 'aerobatic', 'twin', 'biplane'], car: ['car', 'buggy', 'truck', 'truggy', 'crawler'], fpv: ['fpv', 'drone', 'goggles'] };
const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
export function finds(text: string, query: string): boolean {
  const t = text.toLowerCase(), words = t.split(/[^a-z0-9]+/), tight = squash(t), whole = squash(query); if (!whole || (whole.length > 2 && tight.includes(whole))) return true;
  return query.toLowerCase().split(/\s+/).filter(Boolean).every(raw => {
    const w = squash(raw); if (!w) return true; const forms = [w, ...(w.length > 3 && w.endsWith('ies') ? [w.slice(0, -3) + 'y'] : []), ...(w.length > 3 && w.endsWith('s') ? [w.slice(0, -1)] : [])];
    return forms.some(f => (f.length < 4 && /^[a-z]+$/.test(f) ? words.some(x => x.startsWith(f)) : f.length < 3 ? words.includes(f) || t.includes(raw.toLowerCase()) : tight.includes(f)) || (SAME[f] ?? []).some(x => t.includes(x)));
  });
}
/** "car" should open with cars, not with something that has carbon in its name. */
const SHELF: Record<string, string> = { plane: 'planes', airplane: 'planes', heli: 'helicopters', helicopter: 'helicopters', copter: 'helicopters', drone: 'drones', quad: 'drones', quadcopter: 'drones', car: 'cars', truck: 'cars', crawler: 'cars', boat: 'boats', tank: 'cars', excavator: 'cars', digger: 'cars', engine: 'engines', v8: 'engines', v12: 'engines', receiver: 'gear', battery: 'gear', batterie: 'gear', lipo: 'gear', charger: 'gear', radio: 'gear', transmitter: 'gear', goggle: 'gear', motor: 'gear', esc: 'gear', fc: 'gear', fuselage: 'gear', vtx: 'gear', stirling: 'engines', steam: 'engines', gear: 'gear' };
export const shelfOf = (query: string): string | undefined => query.toLowerCase().split(/\s+/).map(w => SHELF[w.replace(/s$/, '')]).find(Boolean);
/** "plane under 200" means a price, "under 1000mm" does not. Gives back the words without the price, and the limits. */
export function priceIn(query: string): { words: string; min: number; max: number } {
  let min = 0, max = Infinity; const num = '\\$?\\s*(\\d[\\d,]*)(?:\\.\\d+)?(?![\\d,.]|\\s*(?:mm|mah|cc|kv|cm|in|inch|inches|ft|feet|g|kg|lb|s|w|v|mw|channels?|ch)\\b)(?:\\s*(?:dollars|bucks|usd))?', n = (s: string) => +s.replace(/,/g, '');
  const words = query.replace(new RegExp(`(?:\\b(?:under|below|less than|up to|cheaper than|max)|<)\\s*${num}`, 'gi'), (_, a) => { max = n(a); return ' '; }).replace(new RegExp(`(?:\\b(?:over|above|more than|at least)|>)\\s*${num}`, 'gi'), (_, a) => { min = n(a); return ' '; }).replace(/\s+/g, ' ').trim();
  return { words, min, max };
}
