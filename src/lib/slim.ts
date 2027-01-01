import { products, gear, TYPES } from './catalog';
import { cost } from './fit';
import type { Slim } from './match';
const SAY: Record<string, string> = { aerobatic: 'an aerobatic plane', twin: 'a twin-engine plane', airliner: 'an airliner', 'short-course': 'a short course truck', 'street-car': 'a street car' };
/** The small copy of the catalog the match finder carries into the browser. */
export const slim: Slim[] = products.filter(p => p.kind !== 'gear').map(p => { const c = cost(p, gear)!; return { slug: p.slug, name: p.name, brand: p.brand, kind: p.kind as 'plane' | 'car', type: p.type, typeName: SAY[p.type] ?? `a ${TYPES[p.type].one.toLowerCase()}`, level: p.level, space: p.space, ready: p.ready, price: p.show, total: c.sum, listed: c.listed, ...(p.floats ? { floats: true } : {}), tile: p.tile, render: p.render, strip: p.strip, steady: !!p.specs.stabilization && !/^no/i.test(p.specs.stabilization), seller: p.seller.name }; });
