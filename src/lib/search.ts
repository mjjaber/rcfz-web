/** Forgiving search. Spaces, hyphens, plurals and a few common nicknames should never cost someone a result. */
const SAME: Record<string, string[]> = { warthog: ['a-10'], lipo: ['battery', 'lipo'], transmitter: ['radio'], controller: ['radio'], remote: ['radio'], helicopter: ['helicopter'], heli: ['helicopter'], copter: ['helicopter'], quad: ['drone'], quadcopter: ['drone'], truck: ['truck', 'truggy'], rc: [''], rtf: ['ready to fly'], rtr: ['ready to run'], pnp: ['plug and play'], bnf: ['bind and fly'], plane: ['plane', 'trainer', 'warbird', 'jet', 'glider', 'aerobatic', 'twin', 'biplane'], airplane: ['plane', 'trainer', 'warbird', 'jet', 'glider', 'aerobatic', 'twin', 'biplane'], car: ['car', 'buggy', 'truck', 'truggy', 'crawler'], fpv: ['fpv', 'drone', 'goggles'] };
const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
export function finds(text: string, query: string): boolean {
  const t = text.toLowerCase(), tight = squash(t), whole = squash(query); if (!whole || (whole.length > 2 && tight.includes(whole))) return true;
  return query.toLowerCase().split(/\s+/).filter(Boolean).every(raw => {
    const w = squash(raw); if (!w) return true; const forms = [w, ...(w.length > 3 && w.endsWith('ies') ? [w.slice(0, -3) + 'y'] : []), ...(w.length > 3 && w.endsWith('s') ? [w.slice(0, -1)] : [])];
    return forms.some(f => (f.length < 3 ? t.split(/[^a-z0-9]+/).includes(f) || t.includes(raw.toLowerCase()) : tight.includes(f)) || (SAME[f] ?? []).some(x => t.includes(x)));
  });
}
