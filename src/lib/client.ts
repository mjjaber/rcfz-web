import type { Slim } from './types';
/** Where the site lives, so the same build works at a domain root or in a preview folder. */
export const root = typeof document === 'undefined' ? '/' : document.documentElement.dataset.root ?? '/';
let load: Promise<Slim[]> | null = null, tries = 0;
/** Pages search can jump to. Search still works when this fails to load. */
export type Place = [name: string, path: string, holds: string, more: string];
let spots: Promise<Place[]> | null = null;
export const places = (): Promise<Place[]> => (spots ??= import(/* @vite-ignore */ new URL(`${root}places.js`, location.href).href).then(m => m.default as Place[]).catch(() => { spots = null; return []; }));

/** The small catalog, fetched once and only when something needs it. */
export const catalog = (): Promise<Slim[]> => (load ??= import(/* @vite-ignore */ new URL(`${root}catalog.js${tries ? `?try=${tries}` : ''}`, location.href).href).then(m => m.default as Slim[]).catch(e => { load = null; tries++; throw e; }));
export const money = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
