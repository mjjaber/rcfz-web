/** Saved models, kept in the visitor's own browser. */
const KEY = 'rcfz-hangar';
export const saved = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch { return mem; } };
let mem: string[] = [];
export const write = (l: string[]) => { mem = l.slice(0, 40); try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* private window: lasts for this page */ } paint(); dispatchEvent(new CustomEvent('hangar')); };
export const flip = (s: string) => { const l = saved(); write(l.includes(s) ? l.filter(x => x !== s) : [s, ...l]); return !l.includes(s); };
export const paint = (r: ParentNode = document) => { const l = new Set(saved()); r.querySelectorAll<HTMLElement>('[data-keep]').forEach(b => b.setAttribute('aria-pressed', String(l.has(b.dataset.keep!)))); document.querySelectorAll<HTMLElement>('[data-hangar-n]').forEach(n => { n.textContent = String(l.size); n.hidden = !l.size; }); };
