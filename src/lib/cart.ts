export interface StoreItem { name: string; cents: number; image: string; slug?: string }
export interface Store { shipping: { flat: number; freeOver: number }; items: Record<string, StoreItem> }
export type Lines = Record<string, number>;
export const MAX_QTY = 10;
/** Keeps only things we sell, in sane amounts. Everything read from storage or the network goes through here. */
export function clean(raw: unknown, store: Store): Lines {
  const out: Lines = {}; if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) { const n = Math.floor(Number(v)); if (Object.hasOwn(store.items, k) && n > 0) out[k] = Math.min(n, MAX_QTY); }
  return out;
}
export function totals(lines: Lines, store: Store) {
  const sub = Object.entries(lines).reduce((s, [k, n]) => s + store.items[k].cents * n, 0), ship = !sub || sub >= store.shipping.freeOver * 100 ? 0 : Math.round(store.shipping.flat * 100);
  return { sub, ship, total: sub + ship, count: Object.values(lines).reduce((a, b) => a + b, 0) };
}
