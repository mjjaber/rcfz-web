import type { PlaneOpts } from '../three/plane';
import type { CarOpts } from '../three/car';
import type { GearOpts } from '../three/gear';
export type ModelSpec = { kind: 'plane'; plane: PlaneOpts } | { kind: 'car'; car: CarOpts } | { kind: 'gear'; gear: GearOpts };
