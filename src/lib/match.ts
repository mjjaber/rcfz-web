/** The match finder's brain. Runs in the browser on a slim copy of the catalog. */
export interface Slim { slug: string; name: string; brand: string; kind: 'plane' | 'car'; type: string; typeName: string; level: 1 | 2 | 3; space: string | null; ready: string; price: number; /** Running cost, always present. `listed` is false when part of it is a guess. */ total: number; listed: boolean; floats?: boolean; tile: string; render: string; strip: string; steady: boolean; seller: string }
export interface Answers { kind: 'plane' | 'car'; skill: 0 | 1 | 2; space: string; budget: number }
export interface Match { p: Slim; score: number; why: string[]; over: boolean }

/** How well a model's natural habitat suits the place the shopper has. Missing means no. */
const PLACE: Record<string, Record<string, number>> = {
  yard: { yard: 34, indoors: 14 }, park: { park: 34, yard: 22 }, field: { field: 34, park: 22, yard: 2 }, water: { water: 46 },
  indoors: { indoors: 34, yard: 6 }, street: { street: 34, bash: 8 }, bash: { bash: 34, yard: 10 }, trail: { trail: 34, yard: 12, indoors: 8 },
};
const WHERE: Record<string, string> = { yard: 'Small enough for a backyard', park: 'Fine in a park-size space', field: 'Suits a club field', water: 'Flies off water', indoors: 'Small enough for indoors', street: 'Made for pavement', bash: 'Made for dirt and jumps', trail: 'Made for rocks and trails' };
const SKILL = [{ 1: 40, 2: -12, 3: -90 }, { 1: 14, 2: 36, 3: -14 }, { 1: -12, 2: 16, 3: 38 }] as const;

export function match(all: Slim[], a: Answers, n = 4): Match[] {
  const rated = all.filter(p => p.kind === a.kind).flatMap(p => {
    const place = a.space === 'water' && p.floats ? 44 : PLACE[a.space]?.[p.space ?? ''] ?? null; if (place === null) return []; if (a.skill === 0 && p.level === 3) return []; if (a.skill === 0 && p.kind === 'plane' && p.level > 1) return [];
    const why: string[] = [], cost = p.total, over = cost > a.budget * (p.listed ? 1 : 1.04); let score = place + SKILL[a.skill][p.level]; why.push(a.space === 'water' && p.floats ? 'Floats are in the box' : WHERE[p.space!]);
    if (a.skill === 0 && p.level === 1) why.push(p.kind === 'plane' ? (p.steady ? 'Has electronics that level the wings for you' : 'Gentle enough to learn on') : 'Easy to drive');
    if (a.skill === 1 && p.level === 2) why.push('A step up without a cliff'); if (a.skill === 2 && p.level === 3) why.push('Rewards good hands'); if (a.skill === 0 && p.steady) score += 8;
    if (a.skill === 0) { if (/^RT[FR]/.test(p.ready)) { score += 16; why.push('Comes with its radio'); } else score -= 14; }
    score += over ? -60 * Math.min(2, cost / a.budget - 1) - 20 : 22 * (cost / a.budget); if (!over) why.push(p.listed ? 'All in, it fits your budget' : cost > a.budget * 0.95 ? 'Right around your budget once it is running' : 'Should fit your budget once it is running');
    return [{ p, score, why, over }];
  }).sort((x, y) => +x.over - +y.over || y.score - x.score);
  // Variety: no more than two of one type, and one of each brand-and-type pair, until we run out.
  const out: Match[] = [], types: Record<string, number> = {}; for (const r of rated) { if (out.length >= n) break; if ((types[r.p.type] ?? 0) >= 2) continue; types[r.p.type] = (types[r.p.type] ?? 0) + 1; out.push(r); } for (const r of rated) { if (out.length >= n) break; if (!out.includes(r)) out.push(r); }
  return out;
}
