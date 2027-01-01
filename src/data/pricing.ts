/**
 * YOUR PROFIT. Used only for stores in `store` mode (see sellers.ts).
 * The selling price is the highest of:
 *   cost + markup %      cost + minimum profit      the brand's minimum advertised price, if you record one
 * with the card fee added on top, rounded up to a .99 ending.
 */
export interface Rule { markup: number; minProfit: number }
export const CARD = { percent: 0.029, fixed: 0.3 };

export const rules: { base: Rule; bySeller: Record<string, Partial<Rule>>; byType: Record<string, Partial<Rule>> } = {
  base: { markup: 0.15, minProfit: 20 },
  bySeller: {},
  /** Small items carry bigger margins in this hobby. */
  byType: { battery: { markup: 0.3, minProfit: 6 }, charger: { markup: 0.25, minProfit: 8 }, receiver: { markup: 0.25, minProfit: 6 }, accessory: { markup: 0.35, minProfit: 4 } },
};

export interface Priceable { price: number; type: string; seller: string; /** What you pay the supplier. */ cost?: number; /** Minimum advertised price. */ map?: number; /** A price you set by hand. Wins over everything except `map`. */ fixedPrice?: number }

const up99 = (n: number) => Math.ceil(Math.round((n + 0.01) * 100) / 100) - 0.01;

export function sellPrice(p: Priceable, r = rules): { price: number; cost: number; cardFee: number; profit: number } {
  const rule = { ...r.base, ...r.byType[p.type], ...r.bySeller[p.seller] }, cost = p.cost ?? p.price;
  if (!(cost > 0) || !Number.isFinite(cost)) throw new Error(`Bad cost for ${p.seller}: ${cost}`);
  const net = Math.max(cost * (1 + rule.markup), cost + rule.minProfit), gross = (net + CARD.fixed) / (1 - CARD.percent);
  const price = Math.round(Math.max(p.fixedPrice ?? up99(gross), p.map ?? 0) * 100) / 100, cardFee = Math.round((price * CARD.percent + CARD.fixed) * 100) / 100;
  return { price, cost, cardFee, profit: Math.round((price - cost - cardFee) * 100) / 100 };
}

/** Shipping you charge on your own orders, in dollars. Big jets can cost far more to ship, so build that into `cost`. */
export const SHIPPING = { flat: 14.99, freeOver: 150 };
