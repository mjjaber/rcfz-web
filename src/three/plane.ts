import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { loftBody, loftSurface, hinged, sectionAt, stationAt, type Section, type Surface, type Station } from './loft';
import { bodyTexture, wingTexture, type Livery } from './livery';

/** All lengths are fractions of the span (1) or body length, so any real product scales by two numbers. */
export interface PlaneShape {
  body: Section[];
  wing: { y: number; z: number; stations: Station[]; round?: number; ail?: [number, number] };
  tail?: { y: number; z: number; half: number; stations: Station[]; round?: number };
  fins: { x?: number; y: number; z: number; height: number; cant?: number; stations: Station[]; round?: number }[];
  canopy?: { s: Section[]; y: number };
  windows?: boolean;
  props?: { x: number; y: number; z: number; dia: number; blades: number; spinner: number }[];
  pods?: { x: number; y: number; z: number; len: number; d: number; fan?: boolean; spike?: boolean }[];
  /** Tail booms: an engine nacelle that thins into a tube. Length is a fraction of body length. */
  booms?: { x: number; y: number; z: number; len: number; d: number }[];
  /** Open round jet intake in the nose, in place of a cowl with cylinders. */
  noseIntake?: boolean; tipTanks?: number;
  exhaust?: { x: number; y: number; d: number }[];
  intakes?: { x: number; y: number; z: number; w: number; h: number; len: number }[];
  gear?: 'taildragger' | 'tricycle' | 'floats' | 'none';
  gearUp?: boolean;
  bigTires?: boolean;
  struts?: boolean;
  upperWing?: number;
  store?: boolean; pylon?: boolean; tipFloats?: boolean;
}

const S = (t: number, chord: number, le: number, y = 0, th = 0.12): Station => ({ t, chord, le, y, th });
const B = (z: number, w: number, h: number, y = 0, n = 2): Section => ({ z, w, h, y, n });

const fin = (h: number, z: number, y = 0.03, sweep = 0.1, root = 0.17, tip = 0.1) =>
  ({ y, z, height: h, stations: [S(0, root, 0, 0, 0.09), S(1, tip, sweep, 0, 0.08)], round: 0.22 });
const tailp = (half: number, z: number, y = 0.02, root = 0.14, tip = 0.1, sweep = 0.03) =>
  ({ y, z, half, stations: [S(0, root, 0, 0, 0.09), S(1, tip, sweep, 0, 0.08)], round: 0.16 });

export const SHAPES: Record<string, PlaneShape> = {
  mustang: {
    body: [B(0, 0.005, 0.005, 0), B(0.006, 0.062, 0.066), B(0.1, 0.102, 0.128, -0.004, 2.3), B(0.3, 0.112, 0.162, -0.012, 2.4), B(0.46, 0.112, 0.2, -0.026, 2.4), B(0.6, 0.1, 0.19, -0.02, 2.3), B(0.72, 0.078, 0.125, 0.004, 2.1), B(0.88, 0.046, 0.088, 0.016), B(1, 0.012, 0.05, 0.024)],
    wing: { y: -0.05, z: 0.28, round: 0.05, ail: [0.56, 0.93], stations: [S(0, 0.235, -0.012, 0, 0.13), S(0.2, 0.208, 0.01, 0.011, 0.13), S(1, 0.105, 0.05, 0.05, 0.11)] },
    tail: tailp(0.18, 0.85, 0.025, 0.12, 0.085, 0.02), fins: [fin(0.13, 0.83, 0.05, 0.07, 0.16, 0.085)],
    canopy: { y: 0.045, s: [B(0.33, 0.01, 0.005), B(0.38, 0.07, 0.07, 0.014), B(0.45, 0.08, 0.1, 0.022), B(0.55, 0.07, 0.085, 0.012), B(0.66, 0.01, 0.01, -0.01)] },
    props: [{ x: 0, y: 0, z: 0, dia: 0.27, blades: 4, spinner: 0.064 }], gear: 'taildragger', gearUp: true,
  },
  corsair: {
    body: [B(0, 0.1, 0.1), B(0.004, 0.135, 0.135), B(0.05, 0.152, 0.155), B(0.16, 0.15, 0.158), B(0.4, 0.125, 0.16, -0.004, 2.2), B(0.6, 0.1, 0.14, 0), B(0.8, 0.066, 0.098, 0.008), B(1, 0.012, 0.03, 0.02)],
    wing: { y: -0.035, z: 0.2, round: 0.14, ail: [0.55, 0.9], stations: [S(0, 0.23, 0, 0, 0.14), S(0.08, 0.23, 0, 0, 0.14), S(0.3, 0.215, 0.0, -0.052, 0.14), S(0.34, 0.212, 0.002, -0.052, 0.13), S(1, 0.13, 0.045, 0.045, 0.1)] },
    tail: tailp(0.19, 0.82, 0.02, 0.13, 0.09, 0.02), fins: [fin(0.13, 0.8, 0.045, 0.05, 0.14, 0.08)],
    canopy: { y: 0.055, s: [B(0.34, 0.01, 0.005), B(0.38, 0.065, 0.07, 0.012), B(0.44, 0.07, 0.085, 0.014), B(0.52, 0.06, 0.05, 0.004), B(0.58, 0.01, 0.01, -0.01)] },
    props: [{ x: 0, y: 0, z: -0.02, dia: 0.3, blades: 3, spinner: 0.045 }], gear: 'taildragger',
  },
  spitfire: {
    body: [B(0, 0.005, 0.005), B(0.006, 0.06, 0.062), B(0.1, 0.095, 0.125, -0.006, 2.3), B(0.3, 0.1, 0.15, -0.008, 2.4), B(0.5, 0.098, 0.155, -0.004, 2.2), B(0.72, 0.066, 0.105, 0.004), B(1, 0.012, 0.035, 0.018)],
    wing: { y: -0.05, z: 0.27, round: 0.55, ail: [0.5, 0.84], stations: [S(0, 0.235, 0, 0, 0.13), S(0.45, 0.22, 0.006, 0.025, 0.12), S(1, 0.15, 0.03, 0.058, 0.09)] },
    tail: { ...tailp(0.16, 0.84, 0.02, 0.13, 0.1, 0.015), round: 0.5 }, fins: [{ ...fin(0.12, 0.83, 0.035, 0.05, 0.14, 0.09), round: 0.45 }],
    canopy: { y: 0.045, s: [B(0.36, 0.01, 0.005), B(0.4, 0.062, 0.07, 0.01), B(0.46, 0.066, 0.082, 0.014), B(0.55, 0.055, 0.05, 0.004), B(0.64, 0.01, 0.01, -0.01)] },
    props: [{ x: 0, y: 0, z: 0, dia: 0.28, blades: 4, spinner: 0.062 }], gear: 'taildragger', gearUp: true,
  },
  radial: {
    body: [B(0, 0.1, 0.1), B(0.004, 0.138, 0.138), B(0.05, 0.155, 0.16), B(0.18, 0.152, 0.17, -0.004), B(0.42, 0.13, 0.185, -0.004, 2.3), B(0.62, 0.1, 0.16, 0.002, 2.2), B(0.82, 0.06, 0.098, 0.012), B(1, 0.012, 0.035, 0.02)],
    wing: { y: -0.055, z: 0.24, round: 0.16, ail: [0.52, 0.9], stations: [S(0, 0.24, 0, 0, 0.14), S(0.22, 0.225, 0.004, 0.008, 0.13), S(1, 0.13, 0.04, 0.055, 0.1)] },
    tail: tailp(0.19, 0.84, 0.02, 0.13, 0.095, 0.02), fins: [fin(0.14, 0.81, 0.05, 0.06, 0.17, 0.085)],
    canopy: { y: 0.06, s: [B(0.3, 0.01, 0.005), B(0.35, 0.075, 0.07, 0.014), B(0.44, 0.08, 0.09, 0.018), B(0.58, 0.07, 0.07, 0.008), B(0.68, 0.01, 0.01, -0.01)] },
    props: [{ x: 0, y: 0, z: -0.015, dia: 0.29, blades: 4, spinner: 0.045 }], gear: 'taildragger',
  },
  cub: {
    body: [B(0, 0.03, 0.03), B(0.006, 0.075, 0.08), B(0.06, 0.1, 0.115, -0.006, 2.6), B(0.2, 0.108, 0.15, -0.008, 3.4), B(0.28, 0.11, 0.19, 0.012, 4), B(0.46, 0.108, 0.19, 0.012, 4), B(0.62, 0.08, 0.13, 0.004, 3.4), B(0.85, 0.042, 0.075, 0.008, 2.8), B(1, 0.012, 0.04, 0.014)],
    wing: { y: 0.108, z: 0.215, round: 0.1, ail: [0.5, 0.94], stations: [S(0, 0.168, 0, 0, 0.14), S(1, 0.164, 0, 0.022, 0.13)] },
    tail: { ...tailp(0.17, 0.86, 0.02, 0.125, 0.08, 0.035), round: 0.5 }, fins: [{ ...fin(0.11, 0.85, 0.03, 0.06, 0.15, 0.09), round: 0.55 }],
    windows: true, props: [{ x: 0, y: 0, z: 0, dia: 0.235, blades: 2, spinner: 0.04 }], gear: 'taildragger', struts: true,
  },
  bush: {
    body: [B(0, 0.03, 0.03), B(0.006, 0.085, 0.085), B(0.07, 0.108, 0.12, -0.004, 2.8), B(0.2, 0.115, 0.155, -0.006, 3.6), B(0.28, 0.118, 0.205, 0.014, 4.2), B(0.48, 0.115, 0.2, 0.012, 4.2), B(0.64, 0.082, 0.13, 0.006, 3.4), B(0.86, 0.045, 0.078, 0.012, 2.8), B(1, 0.014, 0.045, 0.018)],
    wing: { y: 0.114, z: 0.21, round: 0.08, ail: [0.52, 0.94], stations: [S(0, 0.185, 0, 0, 0.14), S(1, 0.178, 0, 0.02, 0.13)] },
    tail: { ...tailp(0.18, 0.85, 0.022, 0.14, 0.1, 0.03), round: 0.3 }, fins: [{ ...fin(0.13, 0.83, 0.035, 0.08, 0.18, 0.1), round: 0.35 }],
    windows: true, props: [{ x: 0, y: 0, z: 0, dia: 0.25, blades: 2, spinner: 0.05 }], gear: 'taildragger', bigTires: true, struts: true,
  },
  trainer: {
    body: [B(0, 0.03, 0.03), B(0.006, 0.07, 0.07), B(0.08, 0.1, 0.11, -0.006, 2.8), B(0.2, 0.108, 0.145, -0.006, 3.6), B(0.3, 0.11, 0.185, 0.012, 4), B(0.48, 0.106, 0.18, 0.01, 4), B(0.64, 0.072, 0.11, 0.008, 3.2), B(0.86, 0.04, 0.066, 0.016, 2.8), B(1, 0.014, 0.04, 0.022)],
    wing: { y: 0.1, z: 0.235, round: 0.06, ail: [0.5, 0.92], stations: [S(0, 0.17, 0, 0, 0.14), S(0.5, 0.17, 0, 0.016, 0.14), S(1, 0.13, 0.012, 0.05, 0.12)] },
    tail: tailp(0.18, 0.86, 0.03, 0.12, 0.09, 0.025), fins: [fin(0.14, 0.84, 0.035, 0.07, 0.16, 0.085)],
    windows: true, props: [{ x: 0, y: 0, z: 0, dia: 0.22, blades: 2, spinner: 0.05 }], gear: 'tricycle', struts: true,
  },
  aerobat: {
    body: [B(0, 0.03, 0.03), B(0.006, 0.085, 0.085), B(0.08, 0.13, 0.125, -0.002, 2.4), B(0.26, 0.125, 0.16, 0, 2.6), B(0.5, 0.108, 0.17, 0.004, 2.6), B(0.72, 0.07, 0.13, 0.008, 2.6), B(0.92, 0.03, 0.09, 0.01, 2.6), B(1, 0.012, 0.07, 0.01, 2.4)],
    wing: { y: -0.01, z: 0.25, round: 0.03, ail: [0.16, 0.96], stations: [S(0, 0.27, 0, 0, 0.13), S(1, 0.15, 0.085, 0, 0.12)] },
    tail: tailp(0.2, 0.84, 0.014, 0.17, 0.12, 0.04), fins: [fin(0.17, 0.82, 0.03, 0.1, 0.22, 0.12)],
    canopy: { y: 0.05, s: [B(0.3, 0.01, 0.005), B(0.36, 0.075, 0.07, 0.014), B(0.46, 0.082, 0.09, 0.018), B(0.6, 0.07, 0.07, 0.01), B(0.74, 0.01, 0.01, 0)] },
    props: [{ x: 0, y: 0, z: 0, dia: 0.3, blades: 2, spinner: 0.07 }], gear: 'taildragger',
  },
  glider: {
    body: [B(0, 0.005, 0.005), B(0.02, 0.03, 0.034), B(0.1, 0.052, 0.064, 0, 2.2), B(0.26, 0.058, 0.078, 0.002, 2.2), B(0.4, 0.046, 0.06, 0.006), B(0.55, 0.026, 0.032, 0.012), B(0.9, 0.017, 0.022, 0.014), B(1, 0.006, 0.014, 0.015)],
    wing: { y: 0.026, z: 0.31, round: 0.08, ail: [0.6, 0.95], stations: [S(0, 0.086, 0, 0, 0.12), S(0.6, 0.076, 0.004, 0.018, 0.11), S(1, 0.042, 0.02, 0.05, 0.1)] },
    tail: { ...tailp(0.1, 0.9, 0.088, 0.055, 0.036, 0.012), round: 0.2 }, fins: [{ ...fin(0.085, 0.885, 0.012, 0.035, 0.09, 0.055), round: 0.1 }],
    canopy: { y: 0.016, s: [B(0.05, 0.01, 0.005), B(0.1, 0.036, 0.034, 0.008), B(0.19, 0.046, 0.05, 0.014), B(0.3, 0.01, 0.01, 0.012)] },
    props: [{ x: 0, y: 0, z: 0, dia: 0.13, blades: 2, spinner: 0.03 }], gear: 'none',
  },
  biplane: {
    body: [B(0, 0.1, 0.1), B(0.004, 0.145, 0.145), B(0.06, 0.165, 0.168), B(0.2, 0.158, 0.175, 0, 2.3), B(0.45, 0.135, 0.18, 0.002, 2.5), B(0.7, 0.086, 0.13, 0.008, 2.5), B(1, 0.014, 0.05, 0.016, 2.2)],
    wing: { y: -0.06, z: 0.25, round: 0.28, ail: [0.5, 0.86], stations: [S(0, 0.19, 0, 0, 0.12), S(1, 0.175, 0.01, 0.03, 0.11)] },
    tail: { ...tailp(0.19, 0.84, 0.02, 0.14, 0.1, 0.03), round: 0.45 }, fins: [{ ...fin(0.14, 0.82, 0.04, 0.06, 0.16, 0.1), round: 0.55 }],
    props: [{ x: 0, y: 0, z: -0.015, dia: 0.33, blades: 2, spinner: 0.05 }], gear: 'taildragger', upperWing: 0.19,
  },
  sportjet: {
    body: [B(0, 0.004, 0.004, -0.004), B(0.02, 0.022, 0.024, -0.004), B(0.15, 0.085, 0.09, 0, 2.2), B(0.32, 0.12, 0.135, 0.004, 2.5), B(0.48, 0.145, 0.15, 0.002, 2.8), B(0.66, 0.135, 0.145, 0.002, 2.6), B(0.86, 0.1, 0.108, 0.004, 2.1), B(0.985, 0.08, 0.082, 0.004), B(1, 0.072, 0.074, 0.004)],
    wing: { y: -0.022, z: 0.39, round: 0.05, ail: [0.5, 0.92], stations: [S(0, 0.34, -0.02, 0, 0.09), S(0.24, 0.27, 0.05, 0.004, 0.1), S(1, 0.12, 0.155, 0.022, 0.09)] },
    tail: tailp(0.21, 0.83, 0.012, 0.17, 0.095, 0.08), fins: [fin(0.2, 0.74, 0.05, 0.15, 0.26, 0.11)],
    canopy: { y: 0.032, s: [B(0.17, 0.008, 0.005), B(0.24, 0.06, 0.06, 0.012), B(0.34, 0.078, 0.092, 0.024), B(0.45, 0.07, 0.07, 0.018), B(0.56, 0.01, 0.01, 0.014)] },
    intakes: [{ x: 0.082, y: 0.0, z: 0.42, w: 0.05, h: 0.085, len: 0.2 }, { x: -0.082, y: 0.0, z: 0.42, w: 0.05, h: 0.085, len: 0.2 }],
    exhaust: [{ x: 0, y: 0.004, d: 0.072 }], gear: 'tricycle',
  },
  fighter: {
    body: [B(0, 0.004, 0.004, -0.006), B(0.03, 0.026, 0.024, -0.006), B(0.18, 0.085, 0.085, 0, 2.2), B(0.34, 0.125, 0.125, 0.0, 2.6), B(0.5, 0.18, 0.13, -0.004, 3), B(0.74, 0.175, 0.12, -0.002, 3), B(0.92, 0.12, 0.1, 0, 2.3), B(1, 0.09, 0.085, 0)],
    wing: { y: -0.004, z: 0.36, round: 0.02, ail: [0.45, 0.94], stations: [S(0, 0.5, -0.1, 0, 0.05), S(0.16, 0.42, 0.0, 0, 0.055), S(1, 0.11, 0.3, 0, 0.05)] },
    tail: tailp(0.27, 0.86, -0.006, 0.2, 0.08, 0.11), fins: [{ ...fin(0.24, 0.72, 0.04, 0.2, 0.3, 0.11), round: 0.04 }],
    canopy: { y: 0.03, s: [B(0.16, 0.008, 0.005), B(0.22, 0.05, 0.055, 0.012), B(0.3, 0.066, 0.09, 0.022), B(0.4, 0.06, 0.07, 0.018), B(0.5, 0.01, 0.01, 0.014)] },
    intakes: [{ x: 0, y: -0.075, z: 0.36, w: 0.11, h: 0.06, len: 0.34 }],
    exhaust: [{ x: 0, y: 0, d: 0.086 }], gear: 'tricycle', gearUp: true, store: true,
  },
  twinfin: {
    body: [B(0, 0.004, 0.004, -0.006), B(0.03, 0.028, 0.024, -0.006), B(0.18, 0.09, 0.085, 0, 2.3), B(0.34, 0.15, 0.12, 0, 3), B(0.5, 0.24, 0.12, -0.004, 3.6), B(0.76, 0.25, 0.11, -0.002, 3.6), B(0.94, 0.2, 0.085, 0, 3), B(1, 0.18, 0.07, 0, 3)],
    wing: { y: -0.002, z: 0.34, round: 0.02, ail: [0.5, 0.94], stations: [S(0, 0.52, -0.06, 0, 0.045), S(0.24, 0.42, 0.05, 0, 0.05), S(1, 0.12, 0.3, 0, 0.05)] },
    tail: tailp(0.28, 0.87, -0.002, 0.2, 0.09, 0.1),
    fins: [1, -1].map(s => ({ ...fin(0.19, 0.72, 0.035, 0.14, 0.24, 0.1), x: 0.08 * s, cant: 0.38 * s, round: 0.04 })),
    canopy: { y: 0.03, s: [B(0.15, 0.008, 0.005), B(0.21, 0.056, 0.05, 0.012), B(0.29, 0.07, 0.082, 0.02), B(0.38, 0.062, 0.062, 0.016), B(0.48, 0.01, 0.01, 0.014)] },
    intakes: [1, -1].map(s => ({ x: 0.1 * s, y: -0.006, z: 0.36, w: 0.06, h: 0.075, len: 0.26 })),
    exhaust: [{ x: 0.05, y: 0, d: 0.066 }, { x: -0.05, y: 0, d: 0.066 }], gear: 'tricycle', gearUp: true,
  },
  warthog: {
    body: [B(0, 0.01, 0.01, -0.006), B(0.02, 0.05, 0.05, -0.006), B(0.12, 0.085, 0.1, 0, 2.4), B(0.3, 0.09, 0.12, 0.004, 2.8), B(0.6, 0.085, 0.11, 0.004, 2.8), B(0.85, 0.05, 0.07, 0.01, 2.4), B(1, 0.012, 0.03, 0.014)],
    wing: { y: -0.03, z: 0.34, round: 0.04, ail: [0.6, 0.95], stations: [S(0, 0.185, 0, 0, 0.14), S(0.3, 0.185, 0, 0, 0.14), S(1, 0.12, 0.03, 0.04, 0.12)] },
    tail: tailp(0.165, 0.88, 0.012, 0.115, 0.11, 0.002),
    fins: [1, -1].map(s => ({ ...fin(0.13, 0.86, -0.01, 0.03, 0.15, 0.1), x: 0.163 * s, round: 0.1 })),
    canopy: { y: 0.035, s: [B(0.1, 0.01, 0.005), B(0.15, 0.055, 0.06, 0.012), B(0.21, 0.06, 0.08, 0.018), B(0.3, 0.01, 0.01, 0.012)] },
    pods: [1, -1].map(s => ({ x: 0.085 * s, y: 0.085, z: 0.56, len: 0.21, d: 0.086, fan: true })), gear: 'tricycle',
  },
  twin: {
    body: [B(0, 0.01, 0.01, -0.01), B(0.02, 0.04, 0.045, -0.01), B(0.12, 0.085, 0.1, -0.002, 2.6), B(0.26, 0.095, 0.135, 0.004, 3.2), B(0.6, 0.095, 0.13, 0.004, 3.2), B(0.82, 0.055, 0.08, 0.018, 2.6), B(1, 0.012, 0.03, 0.03)],
    wing: { y: 0.068, z: 0.3, round: 0.06, ail: [0.55, 0.95], stations: [S(0, 0.13, 0, 0, 0.14), S(0.35, 0.13, 0, 0.006, 0.14), S(1, 0.095, 0.014, 0.03, 0.12)] },
    tail: tailp(0.17, 0.88, 0.04, 0.1, 0.075, 0.02), fins: [fin(0.16, 0.82, 0.045, 0.09, 0.18, 0.08)],
    windows: true, props: [1, -1].map(s => ({ x: 0.17 * s, y: 0.06, z: 0.2, dia: 0.17, blades: 3, spinner: 0.036 })),
    pods: [1, -1].map(s => ({ x: 0.17 * s, y: 0.058, z: 0.2, len: 0.2, d: 0.058 })), gear: 'tricycle',
  },
  airliner: {
    body: [B(0, 0.006, 0.006, -0.012), B(0.02, 0.05, 0.05, -0.01), B(0.07, 0.096, 0.1, -0.002), B(0.14, 0.112, 0.118), B(0.66, 0.112, 0.118), B(0.84, 0.07, 0.08, 0.018), B(1, 0.012, 0.02, 0.042)],
    wing: { y: -0.036, z: 0.33, round: 0.03, ail: [0.68, 0.93], stations: [S(0, 0.27, -0.02, 0, 0.12), S(0.32, 0.16, 0.085, 0.014, 0.11), S(1, 0.055, 0.27, 0.062, 0.09)] },
    tail: tailp(0.19, 0.87, 0.03, 0.12, 0.045, 0.1), fins: [{ ...fin(0.19, 0.79, 0.045, 0.16, 0.2, 0.07), round: 0.05 }],
    pods: [1, -1].map(s => ({ x: 0.17 * s, y: -0.07, z: 0.37, len: 0.13, d: 0.066, fan: true })), gear: 'tricycle',
  },
  seaplane: {
    body: [B(0, 0.01, 0.01, -0.008), B(0.02, 0.05, 0.05, -0.012), B(0.14, 0.098, 0.12, -0.012, 2.8), B(0.3, 0.105, 0.165, -0.004, 3.2), B(0.46, 0.1, 0.16, 0, 3), B(0.6, 0.06, 0.09, 0.02, 2.6), B(0.86, 0.034, 0.055, 0.034, 2.4), B(1, 0.012, 0.03, 0.04)],
    wing: { y: 0.09, z: 0.26, round: 0.1, ail: [0.55, 0.94], stations: [S(0, 0.17, 0, 0, 0.14), S(1, 0.15, 0.006, 0.026, 0.12)] },
    tail: tailp(0.17, 0.88, 0.05, 0.12, 0.09, 0.02), fins: [fin(0.15, 0.84, 0.05, 0.07, 0.18, 0.1)],
    windows: true, props: [{ x: 0, y: 0, z: 0, dia: 0.24, blades: 3, spinner: 0.05 }], gear: 'floats', struts: true,
  },
  stealth: {
    body: [B(0, 0.01, 0.006), B(0.1, 0.05, 0.02), B(0.3, 0.1, 0.045, 0.004, 2.2), B(0.6, 0.12, 0.05, 0.004, 2.4), B(0.9, 0.06, 0.02, 0.002), B(1, 0.01, 0.006)],
    wing: { y: 0, z: 0.0, round: 0.01, ail: [0.5, 0.95], stations: [S(0, 0.395, 0.0, 0, 0.1), S(0.16, 0.25, 0.05, 0, 0.1), S(0.34, 0.26, 0.11, 0, 0.08), S(0.5, 0.13, 0.163, 0, 0.09), S(0.96, 0.1, 0.312, 0, 0.08), S(1, 0.03, 0.345, 0, 0.08)] },
    fins: [], canopy: { y: 0.016, s: [B(0.16, 0.008, 0.004), B(0.22, 0.04, 0.02, 0.006), B(0.3, 0.046, 0.022, 0.006), B(0.4, 0.008, 0.005, 0.006)] },
    intakes: [1, -1].map(s => ({ x: 0.075 * s, y: 0.02, z: 0.27, w: 0.05, h: 0.03, len: 0.3 })), gear: 'tricycle', gearUp: true,
  },
  catalina: {
    body: [B(0, 0.02, 0.02, 0), B(0.02, 0.06, 0.065, -0.002), B(0.14, 0.1, 0.13, -0.006, 2.6), B(0.3, 0.106, 0.15, -0.006, 2.8), B(0.5, 0.095, 0.135, 0.004, 2.6), B(0.72, 0.055, 0.08, 0.026, 2.4), B(1, 0.012, 0.05, 0.05)],
    wing: { y: 0.12, z: 0.25, round: 0.05, ail: [0.6, 0.95], stations: [S(0, 0.16, 0, 0, 0.14), S(0.3, 0.16, 0, 0, 0.14), S(1, 0.085, 0.03, 0.012, 0.12)] },
    tail: { ...tailp(0.16, 0.87, 0.1, 0.11, 0.075, 0.02), round: 0.25 }, fins: [{ ...fin(0.16, 0.82, 0.03, 0.07, 0.19, 0.09), round: 0.3 }],
    canopy: { y: 0.055, s: [B(0.12, 0.01, 0.005), B(0.17, 0.06, 0.045, 0.01), B(0.24, 0.064, 0.05, 0.012), B(0.31, 0.01, 0.01, 0.01)] },
    props: [1, -1].map(s => ({ x: 0.085 * s, y: 0.135, z: 0.2, dia: 0.15, blades: 3, spinner: 0.024 })), pods: [1, -1].map(s => ({ x: 0.085 * s, y: 0.132, z: 0.2, len: 0.2, d: 0.056 })), pylon: true, struts: true, tipFloats: true, gear: 'none',
  },
  pusher: {
    body: [B(0, 0.02, 0.02, -0.008), B(0.03, 0.06, 0.06, -0.008), B(0.16, 0.095, 0.115, -0.004, 3), B(0.3, 0.1, 0.165, 0.008, 3.8), B(0.44, 0.096, 0.16, 0.008, 3.6), B(0.56, 0.05, 0.06, 0.006, 2.8), B(0.9, 0.032, 0.042, 0.014, 2.4), B(1, 0.014, 0.03, 0.02)],
    wing: { y: 0.094, z: 0.26, round: 0.08, ail: [0.5, 0.93], stations: [S(0, 0.185, 0, 0, 0.14), S(1, 0.15, 0.014, 0.035, 0.12)] },
    tail: tailp(0.19, 0.86, 0.02, 0.14, 0.1, 0.03), fins: [fin(0.15, 0.83, 0.03, 0.08, 0.18, 0.1)],
    windows: true, props: [{ x: 0, y: 0.135, z: 0.505, dia: 0.19, blades: 2, spinner: 0.02 }], pods: [{ x: 0, y: 0.132, z: 0.33, len: 0.155, d: 0.045 }], gear: 'tricycle',
  },
  /** P-38: gondola between two engine booms. */
  lightning: {
    body: [B(0, 0.008, 0.008), B(0.015, 0.03, 0.034), B(0.1, 0.07, 0.085, 0, 2.2), B(0.24, 0.08, 0.108, 0.002, 2.4), B(0.38, 0.074, 0.1, 0.004, 2.3), B(0.52, 0.04, 0.05, 0.002), B(0.6, 0.006, 0.008, 0)],
    wing: { y: -0.012, z: 0.27, round: 0.3, ail: [0.6, 0.94], stations: [S(0, 0.19, 0, 0, 0.13), S(0.31, 0.172, 0.008, 0.012, 0.13), S(1, 0.07, 0.05, 0.05, 0.1)] },
    tail: { ...tailp(0.2, 0.89, 0.022, 0.085, 0.07, 0.012), round: 0.35 }, fins: [1, -1].map(s => ({ ...fin(0.09, 0.86, 0.01, 0.035, 0.13, 0.07), x: 0.154 * s, round: 0.55 })),
    canopy: { y: 0.04, s: [B(0.17, 0.01, 0.005), B(0.21, 0.05, 0.05, 0.01), B(0.27, 0.056, 0.064, 0.014), B(0.34, 0.05, 0.05, 0.008), B(0.42, 0.01, 0.01, 0)] },
    booms: [1, -1].map(s => ({ x: 0.154 * s, y: 0.004, z: 0.13, len: 0.85, d: 0.068 })), props: [1, -1].map(s => ({ x: 0.154 * s, y: 0.004, z: 0.13, dia: 0.21, blades: 3, spinner: 0.048 })), gear: 'tricycle', gearUp: true,
  },
  /** OV-10: high wing, big glasshouse, tail bridged across the tops of two fins. */
  bronco: {
    body: [B(0, 0.01, 0.01, -0.02), B(0.02, 0.045, 0.05, -0.02), B(0.1, 0.072, 0.09, -0.01, 2.5), B(0.22, 0.078, 0.125, 0.004, 2.8), B(0.42, 0.078, 0.13, 0.004, 3), B(0.56, 0.064, 0.1, 0.01, 2.8), B(0.64, 0.02, 0.03, 0.02)],
    wing: { y: 0.07, z: 0.36, round: 0.04, ail: [0.56, 0.95], stations: [S(0, 0.17, 0, 0, 0.14), S(1, 0.17, 0, 0, 0.13)] },
    tail: { ...tailp(0.19, 0.91, 0.17, 0.1, 0.1, 0), round: 0.02 }, fins: [1, -1].map(s => ({ ...fin(0.145, 0.86, 0.03, 0.06, 0.16, 0.1), x: 0.188 * s, round: 0.04 })),
    canopy: { y: 0.045, s: [B(0.1, 0.01, 0.005), B(0.15, 0.07, 0.075, 0.008), B(0.22, 0.082, 0.1, 0.014), B(0.32, 0.08, 0.095, 0.012), B(0.38, 0.05, 0.05, 0.01)] },
    booms: [1, -1].map(s => ({ x: 0.188 * s, y: 0.04, z: 0.25, len: 0.74, d: 0.062 })), props: [1, -1].map(s => ({ x: 0.188 * s, y: 0.04, z: 0.25, dia: 0.2, blades: 3, spinner: 0.045 })), gear: 'tricycle',
  },
  /** P-61: two booms with a deep crew pod between them. */
  blackwidow: {
    body: [B(0, 0.02, 0.02), B(0.02, 0.055, 0.06), B(0.12, 0.085, 0.105, 0, 2.3), B(0.28, 0.09, 0.135, 0.006, 2.5), B(0.48, 0.084, 0.13, 0.008, 2.5), B(0.62, 0.056, 0.085, 0.006), B(0.72, 0.01, 0.015, 0.006)],
    wing: { y: 0.005, z: 0.25, round: 0.18, ail: [0.6, 0.94], stations: [S(0, 0.2, 0, 0, 0.14), S(0.28, 0.185, 0.006, 0, 0.14), S(1, 0.085, 0.04, 0.04, 0.11)] },
    tail: tailp(0.135, 0.89, 0.03, 0.1, 0.1, 0), fins: [1, -1].map(s => ({ ...fin(0.12, 0.84, 0.012, 0.05, 0.15, 0.085), x: 0.135 * s, round: 0.45 })),
    canopy: { y: 0.055, s: [B(0.14, 0.01, 0.005), B(0.18, 0.05, 0.05, 0.01), B(0.25, 0.058, 0.07, 0.014), B(0.36, 0.054, 0.066, 0.016), B(0.46, 0.01, 0.01, 0.01)] },
    booms: [1, -1].map(s => ({ x: 0.135 * s, y: -0.004, z: 0.17, len: 0.82, d: 0.08 })), props: [1, -1].map(s => ({ x: 0.135 * s, y: -0.004, z: 0.17, dia: 0.19, blades: 4, spinner: 0.034 })), gear: 'tricycle',
  },
  /** B-25: twin-tailed bomber with a glazed nose. */
  mitchell: {
    body: [B(0, 0.02, 0.02, -0.006), B(0.015, 0.05, 0.05, -0.006), B(0.1, 0.07, 0.085, -0.002, 2.4), B(0.2, 0.072, 0.112, 0.004, 2.8), B(0.52, 0.07, 0.108, 0.004, 2.8), B(0.8, 0.046, 0.074, 0.014, 2.4), B(1, 0.016, 0.03, 0.02)],
    wing: { y: -0.012, z: 0.27, round: 0.14, ail: [0.6, 0.94], stations: [S(0, 0.17, 0, 0, 0.14), S(0.28, 0.155, 0.006, 0.018, 0.14), S(1, 0.075, 0.03, 0.012, 0.11)] },
    tail: tailp(0.155, 0.87, 0.03, 0.1, 0.085, 0.006), fins: [1, -1].map(s => ({ ...fin(0.11, 0.855, -0.006, 0.03, 0.12, 0.08), x: 0.153 * s, round: 0.4 })),
    canopy: { y: 0.05, s: [B(0.13, 0.01, 0.005), B(0.17, 0.05, 0.04, 0.008), B(0.22, 0.056, 0.05, 0.01), B(0.29, 0.01, 0.01, 0.008)] },
    pods: [1, -1].map(s => ({ x: 0.14 * s, y: 0.004, z: 0.17, len: 0.27, d: 0.07 })), props: [1, -1].map(s => ({ x: 0.14 * s, y: 0.004, z: 0.17, dia: 0.185, blades: 3, spinner: 0.03 })), gear: 'tricycle',
  },
  beech18: {
    body: [B(0, 0.01, 0.01, -0.012), B(0.02, 0.05, 0.05, -0.012), B(0.14, 0.085, 0.1, -0.004, 2.3), B(0.28, 0.098, 0.135, 0.004, 2.6), B(0.52, 0.094, 0.13, 0.004, 2.6), B(0.8, 0.05, 0.075, 0.01), B(1, 0.012, 0.03, 0.016)],
    wing: { y: -0.045, z: 0.28, round: 0.3, ail: [0.6, 0.93], stations: [S(0, 0.2, 0, 0, 0.14), S(0.3, 0.18, 0.006, 0.008, 0.14), S(1, 0.08, 0.05, 0.05, 0.1)] },
    tail: tailp(0.15, 0.87, 0.02, 0.11, 0.09, 0.006), fins: [1, -1].map(s => ({ ...fin(0.115, 0.85, -0.022, 0.03, 0.13, 0.09), x: 0.148 * s, round: 0.6 })),
    canopy: { y: 0.042, s: [B(0.18, 0.01, 0.005), B(0.215, 0.066, 0.045, 0.008), B(0.26, 0.078, 0.056, 0.012), B(0.3, 0.05, 0.03, 0.02)] },
    pods: [1, -1].map(s => ({ x: 0.155 * s, y: -0.028, z: 0.17, len: 0.25, d: 0.078 })), props: [1, -1].map(s => ({ x: 0.155 * s, y: -0.028, z: 0.17, dia: 0.19, blades: 2, spinner: 0.03 })), gear: 'taildragger',
  },
  /** SR-71: long chined nose, delta wing, engines halfway out. */
  blackbird: {
    body: [B(0, 0.004, 0.003), B(0.05, 0.05, 0.03, 0, 1.8), B(0.15, 0.11, 0.062, 0.002, 1.7), B(0.3, 0.145, 0.085, 0.004, 1.7), B(0.5, 0.15, 0.09, 0.004, 1.9), B(0.8, 0.12, 0.07, 0.002, 2), B(1, 0.01, 0.01, 0)],
    wing: { y: -0.004, z: 0.5, round: 0.02, ail: [0.62, 0.95], stations: [S(0, 0.84, -0.06, 0, 0.03), S(0.3, 0.68, 0.1, 0, 0.034), S(0.62, 0.43, 0.34, 0, 0.04), S(1, 0.12, 0.64, -0.006, 0.05)] },
    fins: [1, -1].map(s => ({ ...fin(0.15, 0.76, 0.03, 0.12, 0.3, 0.13), x: 0.235 * s, cant: -0.26 * s, round: 0.04 })),
    canopy: { y: 0.02, s: [B(0.12, 0.008, 0.004), B(0.15, 0.036, 0.03, 0.006), B(0.19, 0.04, 0.036, 0.008), B(0.25, 0.008, 0.006, 0.012)] },
    pods: [1, -1].map(s => ({ x: 0.235 * s, y: 0.002, z: 0.56, len: 0.72, d: 0.098, spike: true })), gear: 'tricycle', gearUp: true,
  },
  sabre: {
    body: [B(0, 0.075, 0.072, -0.01), B(0.006, 0.09, 0.086, -0.01), B(0.12, 0.115, 0.125, -0.004, 2.1), B(0.34, 0.132, 0.16, 0, 2.3), B(0.58, 0.126, 0.156, 0.002, 2.2), B(0.82, 0.096, 0.115, 0.006), B(1, 0.07, 0.074, 0.008)],
    wing: { y: -0.042, z: 0.3, round: 0.04, ail: [0.55, 0.94], stations: [S(0, 0.27, 0, 0, 0.1), S(1, 0.14, 0.33, 0.032, 0.09)] },
    tail: tailp(0.17, 0.84, 0.03, 0.13, 0.065, 0.11), fins: [fin(0.19, 0.74, 0.045, 0.16, 0.25, 0.1)],
    canopy: { y: 0.05, s: [B(0.17, 0.008, 0.005), B(0.23, 0.066, 0.066, 0.01), B(0.31, 0.078, 0.09, 0.018), B(0.41, 0.064, 0.064, 0.014), B(0.5, 0.01, 0.01, 0.01)] },
    noseIntake: true, exhaust: [{ x: 0, y: 0.008, d: 0.068 }], gear: 'tricycle',
  },
  /** T-33 and L-39: straight wing, side intakes, tanks on the tips. */
  tiptank: {
    body: [B(0, 0.004, 0.004, -0.01), B(0.03, 0.036, 0.036, -0.01), B(0.16, 0.085, 0.092, -0.002, 2.1), B(0.34, 0.115, 0.14, 0.002, 2.3), B(0.52, 0.12, 0.15, 0.002, 2.4), B(0.8, 0.088, 0.108, 0.006), B(1, 0.064, 0.066, 0.01)],
    wing: { y: -0.035, z: 0.37, round: 0.02, ail: [0.5, 0.9], stations: [S(0, 0.235, 0, 0, 0.12), S(1, 0.11, 0.05, 0.035, 0.11)] },
    tail: tailp(0.18, 0.84, 0.03, 0.125, 0.07, 0.03), fins: [fin(0.17, 0.79, 0.045, 0.09, 0.19, 0.095)],
    canopy: { y: 0.042, s: [B(0.17, 0.008, 0.005), B(0.23, 0.062, 0.062, 0.01), B(0.32, 0.074, 0.088, 0.02), B(0.43, 0.068, 0.078, 0.02), B(0.53, 0.01, 0.01, 0.012)] },
    intakes: [1, -1].map(s => ({ x: 0.064 * s, y: 0.008, z: 0.4, w: 0.04, h: 0.075, len: 0.2 })), exhaust: [{ x: 0, y: 0.01, d: 0.062 }], tipTanks: 0.3, gear: 'tricycle',
  },
  turboprop: {
    body: [B(0, 0.01, 0.01), B(0.008, 0.055, 0.056), B(0.12, 0.084, 0.095, -0.004, 2.2), B(0.3, 0.098, 0.13, 0, 2.5), B(0.5, 0.098, 0.15, 0.006, 2.6), B(0.7, 0.07, 0.11, 0.012, 2.3), B(1, 0.012, 0.045, 0.026)],
    wing: { y: -0.042, z: 0.33, round: 0.03, ail: [0.52, 0.94], stations: [S(0, 0.21, 0, 0, 0.13), S(1, 0.1, 0.06, 0.05, 0.11)] },
    tail: tailp(0.18, 0.86, 0.03, 0.125, 0.075, 0.04), fins: [fin(0.17, 0.8, 0.045, 0.12, 0.22, 0.09)],
    canopy: { y: 0.05, s: [B(0.25, 0.008, 0.005), B(0.31, 0.066, 0.064, 0.008), B(0.4, 0.078, 0.092, 0.018), B(0.54, 0.072, 0.082, 0.022), B(0.66, 0.01, 0.01, 0.01)] },
    props: [{ x: 0, y: 0, z: 0, dia: 0.26, blades: 5, spinner: 0.06 }], gear: 'tricycle',
  },
  wing: {
    body: [B(0, 0.01, 0.01), B(0.06, 0.07, 0.05), B(0.3, 0.1, 0.085, 0.004, 2.4), B(0.7, 0.09, 0.07, 0.004, 2.4), B(1, 0.04, 0.03, 0.004)],
    wing: { y: 0, z: 0.08, round: 0.02, ail: [0.3, 0.94], stations: [S(0, 0.36, 0, 0, 0.1), S(1, 0.16, 0.26, 0.01, 0.09)] },
    fins: [1, -1].map(s => ({ ...fin(0.1, 0.72, -0.02, 0.05, 0.16, 0.08), x: 0.498 * s, round: 0.1 })), gear: 'none',
  },
};
SHAPES.trojan = { ...SHAPES.radial, gear: 'tricycle', props: [{ x: 0, y: 0, z: -0.015, dia: 0.27, blades: 3, spinner: 0.045 }], canopy: { y: 0.062, s: [B(0.24, 0.01, 0.005), B(0.3, 0.078, 0.08, 0.014), B(0.4, 0.084, 0.1, 0.02), B(0.54, 0.078, 0.09, 0.016), B(0.66, 0.01, 0.01, -0.01)] } };
SHAPES.delta = { ...SHAPES.fighter, tail: undefined, store: false, wing: { y: -0.012, z: 0.4, round: 0.02, ail: [0.3, 0.94], stations: [S(0, 0.78, -0.02, 0, 0.04), S(1, 0.06, 0.66, 0, 0.05)] }, intakes: [1, -1].map(s => ({ x: 0.075 * s, y: 0.002, z: 0.34, w: 0.05, h: 0.075, len: 0.24 })) };

export interface PlaneOpts {
  shape: string; livery: Livery;
  /** Real dimensions; only the ratio is used here. */
  spanMm?: number; lengthMm?: number;
  gear?: 'up' | 'down';
}
export interface PlaneModel {
  root: THREE.Group;
  props: THREE.Object3D[];
  setControls(aileron: number, elevator: number, rudder: number): void;
  spin(dt: number, throttle: number): void;
  parts: THREE.Object3D[];
  span: number; length: number;
}

const phys = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28, metalness: 0, ...o });

/** Build a model. Span is 1 unit; nose points to -Z. */
export function buildPlane(o: PlaneOpts): PlaneModel {
  const sh = SHAPES[o.shape] ?? SHAPES.trainer, l = o.livery;
  const L = THREE.MathUtils.clamp(o.spanMm && o.lengthMm ? o.lengthMm / o.spanMm : 0.84, 0.4, 1.9);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const parts: THREE.Object3D[] = [], props: THREE.Object3D[] = [];
  const Z = (f: number) => (f - 0.5) * L;
  // Body sections are authored against span, so divide by L where loftBody multiplies by it.
  const asBody = (s: Section[], y = 0) => s.map(q => ({ ...q, w: q.w / L, h: q.h / L, y: ((q.y ?? 0) + y) / L }));
  const bodyS = asBody(sh.body);

  const mBody = phys({ map: bodyTexture(l) }), mWing = phys({ map: wingTexture(l, 'wing') });
  const mTail = phys({ map: wingTexture(l, 'tail') }), mFin = phys({ map: wingTexture(l, 'fin'), side: THREE.DoubleSide });
  const glass = phys({ color: '#16324f', roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.82 });
  const dark = phys({ color: '#1b1e24', roughness: 0.65, clearcoat: 0.1 }), metal = phys({ color: '#c9ced6', metalness: 0.75, roughness: 0.3 });
  const trim = phys({ color: l.nose ?? l.accent }), rubber = new THREE.MeshStandardMaterial({ color: '#17181b', roughness: 0.9 });

  const fus = new THREE.Mesh(loftBody(bodyS, L), mBody); body.add(fus); parts.push(fus);
  if (sh.noseIntake) {
    const q = sh.body[0], lip = new THREE.Mesh(new THREE.TorusGeometry(q.w * 0.46, 0.006, 10, 36), metal), mouth = new THREE.Mesh(new THREE.CircleGeometry(q.w * 0.45, 32), dark); mouth.rotation.y = Math.PI; lip.position.set(0, q.y ?? 0, Z(0)); mouth.position.set(0, q.y ?? 0, Z(0) - 0.001); body.add(lip, mouth);
  } else if (sh.body[0].w > 0.06) {
    // Radial cowl: dark mouth with a ring of cylinders.
    const r = sh.body[1].w * 0.44, mouth = new THREE.Mesh(new THREE.CircleGeometry(r, 32), dark); mouth.rotation.y = Math.PI; mouth.position.z = Z(0) - 0.001; body.add(mouth);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.15, r * 0.15, r * 0.5, 10), metal); m.position.set(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, Z(0) - 0.002); m.rotation.z = a + Math.PI / 2; m.scale.z = 0.5; body.add(m); }
  }

  const wingS: Surface = { half: 0.5, stations: sh.wing.stations, round: sh.wing.round, both: true };
  const ail = sh.wing.ail ?? [0.5, 0.9], cuts = [{ t0: ail[0], t1: ail[1], c: 0.75 }];
  const hinges: { ail: THREE.Object3D[][]; ele: THREE.Object3D[]; rud: THREE.Object3D[] } = { ail: [[], []], ele: [], rud: [] };
  const mkWing = (y: number, dz = 0) => {
    const w = new THREE.Group(); w.position.set(0, y, Z(sh.wing.z) + dz);
    w.add(new THREE.Mesh(loftSurface(wingS, { cuts, steps: 46 }), mWing));
    const r = hinged(wingS, ail[0], ail[1], 0.75, mWing), q = hinged(wingS, -ail[1], -ail[0], 0.75, mWing);
    w.add(r.outer, q.outer); hinges.ail[0].push(r.hinge); hinges.ail[1].push(q.hinge);
    body.add(w); parts.push(w); return w;
  };
  mkWing(sh.wing.y);
  if (sh.upperWing) {
    mkWing(sh.wing.y + sh.upperWing, -0.045);
    for (const s of [1, -1]) for (const dz of [0.02, 0.12]) {
      const a = new THREE.Mesh(new RoundedBoxGeometry(0.006, sh.upperWing, 0.014, 2, 0.003), trim); a.position.set(0.34 * s, sh.wing.y + sh.upperWing / 2 + 0.012, Z(sh.wing.z) + dz); a.rotation.x = -0.24; body.add(a);
      const b = new THREE.Mesh(new RoundedBoxGeometry(0.006, sh.upperWing * 0.5, 0.01, 2, 0.003), trim); b.position.set(0.045 * s, sh.wing.y + sh.upperWing * 0.78, Z(sh.wing.z) + dz - 0.02); b.rotation.z = -0.2 * s; body.add(b);
    }
  }
  if (sh.tail) {
    const s: Surface = { half: sh.tail.half, stations: sh.tail.stations, round: sh.tail.round, both: true };
    const w = new THREE.Group(); w.position.set(0, sh.tail.y, Z(sh.tail.z));
    w.add(new THREE.Mesh(loftSurface(s, { cuts: [{ t0: 0.12, t1: 0.94, c: 0.62 }], steps: 20 }), mTail));
    for (const [a, b] of [[0.12, 0.94], [-0.94, -0.12]]) { const h = hinged(s, a, b, 0.62, mTail); w.add(h.outer); hinges.ele.push(h.hinge); }
    body.add(w); parts.push(w);
  }
  for (const f of sh.fins) {
    const s: Surface = { half: f.height, stations: f.stations, round: f.round, both: false };
    const w = new THREE.Group(); w.position.set(f.x ?? 0, f.y, Z(f.z)); w.rotation.z = Math.PI / 2 - (f.cant ?? 0);
    w.add(new THREE.Mesh(loftSurface(s, { from: 0, to: 1, cuts: [{ t0: 0.06, t1: 0.9, c: 0.64 }], steps: 16 }), mFin));
    const h = hinged(s, 0.06, 0.9, 0.64, mFin); w.add(h.outer); hinges.rud.push(h.hinge);
    body.add(w); parts.push(w);
  }
  if (sh.canopy) body.add(new THREE.Mesh(loftBody(asBody(sh.canopy.s, sh.canopy.y), L, 36, 28), glass));
  if (sh.windows) cabinWindows(body, sh, bodyS, L, glass);

  for (const p of sh.intakes ?? []) {
    const len = p.len * L, g = new RoundedBoxGeometry(p.w, p.h, len, 5, Math.min(p.w, p.h) * 0.42), m = new THREE.Mesh(g, phys({ color: l.scheme === 'jet' || l.scheme === 'camo' ? l.base : l.trim }));
    m.position.set(p.x, p.y, Z(p.z) + len / 2); body.add(m);
    const mouth = new THREE.Mesh(new RoundedBoxGeometry(p.w * 0.78, p.h * 0.78, 0.01, 4, Math.min(p.w, p.h) * 0.3), dark); mouth.position.set(p.x, p.y, Z(p.z) - 0.001); body.add(mouth);
  }
  for (const e of sh.exhaust ?? []) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(e.d * 0.5, e.d * 0.56, 0.05, 32, 1, true), phys({ color: '#4c515b', metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(e.x, e.y, Z(1) + 0.01); body.add(m);
    const q = new THREE.Mesh(new THREE.CircleGeometry(e.d * 0.48, 32), dark); q.position.set(e.x, e.y, Z(1) + 0.008); body.add(q);
  }
  for (const p of sh.pods ?? []) {
    const len = p.len, r = p.d;
    const s = p.spike ? [B(0, r * 0.7, r * 0.7), B(0.03, r * 0.84, r * 0.84), B(0.25, r, r), B(0.75, r, r), B(1, r * 0.72, r * 0.72)] : p.fan ? [B(0, r * 0.84, r * 0.84), B(0.05, r, r), B(0.4, r * 1.04, r * 1.04), B(0.85, r * 0.78, r * 0.78), B(1, r * 0.6, r * 0.6)] : [B(0, r * 0.3, r * 0.3), B(0.03, r * 0.85, r * 0.85), B(0.3, r, r * 1.08), B(0.7, r * 0.8, r * 0.9), B(1, r * 0.1, r * 0.14)];
    const m = new THREE.Mesh(loftBody(s.map(q => ({ ...q, w: q.w / len, h: q.h / len })), len, 30, 28), phys({ color: p.fan ? (l.scheme === 'airliner' ? l.trim : l.base) : l.base })); m.position.set(p.x, p.y, Z(p.z) + len / 2); body.add(m);
    if (p.spike) { const c = new THREE.Mesh(new THREE.ConeGeometry(r * 0.28, r * 1.1, 28), dark); c.rotation.x = -Math.PI / 2; c.position.set(p.x, p.y, Z(p.z) - r * 0.36); const q = new THREE.Mesh(new THREE.CircleGeometry(r * 0.34, 28), dark); q.position.set(p.x, p.y, Z(p.z) + len + 0.002); body.add(c, q); }
    if (p.fan) {
      const f = fan(r * 0.39, metal, dark); f.position.set(p.x, p.y, Z(p.z) + 0.004); body.add(f); props.push(f.children[1]);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(r * 0.42, r * 0.035, 8, 32), metal); lip.position.set(p.x, p.y, Z(p.z) + 0.001); body.add(lip);
      const low = p.y < 0, py = new THREE.Mesh(new RoundedBoxGeometry(0.014, low ? 0.04 : p.y * 0.9, len * 0.6, 2, 0.005), mBody2(l)); py.position.set(p.x * (low ? 1 : 0.62), low ? sh.wing.y - 0.012 : p.y * 0.62, Z(p.z) + len * (low ? 0.68 : 0.55)); if (!low) py.rotation.z = -0.9 * Math.sign(p.x); body.add(py);
    }
  }
  for (const p of sh.booms ?? []) {
    const len = p.len * L, d = p.d, s = [B(0, d * 0.62, d * 0.62), B(0.02, d * 0.86, d * 0.9), B(0.1, d, d * 1.2, -d * 0.06), B(0.34, d * 0.9, d * 1.1, -d * 0.04), B(0.55, d * 0.6, d * 0.72), B(0.86, d * 0.44, d * 0.52, d * 0.08), B(1, d * 0.12, d * 0.3, d * 0.14)];
    const m = new THREE.Mesh(loftBody(s.map(q => ({ ...q, w: q.w / len, h: q.h / len, y: (q.y ?? 0) / len })), len, 44, 28), mBody2(l)); m.position.set(p.x, p.y, Z(p.z) + len / 2); body.add(m); parts.push(m);
  }
  if (sh.tipTanks) for (const s of [1, -1]) {
    const len = sh.tipTanks, d = 0.042, t = sh.wing.stations[sh.wing.stations.length - 1], m = new THREE.Mesh(loftBody([B(0, d * 0.05, d * 0.05), B(0.06, d * 0.5, d * 0.5), B(0.25, d, d), B(0.65, d * 0.95, d * 0.95), B(1, d * 0.06, d * 0.06)].map(q => ({ ...q, w: q.w / len, h: q.h / len })), len, 32, 24), trim); m.position.set(0.495 * s, sh.wing.y + (t.y ?? 0), Z(sh.wing.z) + t.le + t.chord / 2); body.add(m);
  }
  for (const p of sh.props ?? []) {
    const g = prop(p.dia, p.blades, p.spinner, phys({ color: l.nose ?? l.trim }), dark); g.position.set(p.x, p.y, Z(p.z)); body.add(g); props.push(g.userData.rotor);
  }
  gear(body, sh, L, Z, { rubber, metal, trim, dark, float: phys({ color: l.base }) }, o.gear);
  if (sh.struts) for (const s of [1, -1]) for (const dz of [0.045, 0.12]) {
    strut(body, new THREE.Vector3(0.05 * s, -0.062, Z(sh.wing.z) + dz), new THREE.Vector3(0.27 * s, sh.wing.y + 0.004, Z(sh.wing.z) + dz), 0.0045, trim);
  }
  if (sh.pylon) { const p = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.1, 0.11, 4, 0.02), mBody2(l)); p.position.set(0, 0.085, Z(sh.wing.z) + 0.08); body.add(p); }
  if (sh.tipFloats) for (const s of [1, -1]) { const len = 0.12, q = new THREE.Mesh(loftBody([B(0, 0.01, 0.01, 0.006), B(0.15, 0.028, 0.03), B(0.5, 0.03, 0.034), B(1, 0.006, 0.008, 0.008)].map(k => ({ ...k, w: k.w / len, h: k.h / len, y: (k.y ?? 0) / len })), len, 24, 20), mBody2(l)); q.position.set(0.36 * s, 0.03, Z(sh.wing.z) + 0.08); body.add(q); strut(body, new THREE.Vector3(0.36 * s, 0.035, Z(sh.wing.z) + 0.07), new THREE.Vector3(0.36 * s, sh.wing.y, Z(sh.wing.z) + 0.07), 0.004, metal); }
  if (sh.store) for (const s of [1, -1]) {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.14, 4, 12), phys({ color: '#f4f4f2' })); m.rotation.x = Math.PI / 2; m.position.set(0.5 * s, sh.wing.y, Z(sh.wing.z) + 0.36); body.add(m);
  }

  root.traverse(c => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = m.receiveShadow = true; } });
  return {
    root, props, parts, span: 1, length: L,
    setControls(a, e, r) {
      // Positive aileron = roll right: right aileron up, left down. Positive elevator = nose up: trailing edge up.
      hinges.ail[0].forEach(h => (h.rotation.x = -a * 0.45)); hinges.ail[1].forEach(h => (h.rotation.x = a * 0.45));
      hinges.ele.forEach(h => (h.rotation.x = -e * 0.45)); hinges.rud.forEach(h => (h.rotation.x = -r * 0.5));
    },
    spin(dt, thr) { for (const p of props) p.rotation.z -= dt * (14 + thr * 46); },
  };
}

const mBody2 = (l: Livery) => phys({ color: l.base });

function strut(to: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) {
  const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m);
  c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); to.add(c); return c;
}

function bladeGeometry(R: number, root: number) {
  const s: Surface = { half: R, both: false, round: 0.3, stations: [{ t: 0, chord: R * 0.12, le: -R * 0.06, th: 0.2 }, { t: root, chord: R * 0.15, le: -R * 0.08, th: 0.16 }, { t: 0.5, chord: R * 0.24, le: -R * 0.12, th: 0.1 }, { t: 1, chord: R * 0.15, le: -R * 0.07, th: 0.08 }] };
  return loftSurface(s, { from: 0.04, to: 1, steps: 12 });
}

function prop(dia: number, blades: number, spin: number, spinner: THREE.Material, dark: THREE.Material) {
  const g = new THREE.Group(), rotor = new THREE.Group(), R = dia / 2, bg = bladeGeometry(R, 0.2);
  for (let i = 0; i < blades; i++) { const b = new THREE.Mesh(bg, dark), h = new THREE.Group(); b.rotation.x = -1.15; h.rotation.z = (i / blades) * Math.PI * 2; h.add(b); rotor.add(h); }
  const sg = new THREE.LatheGeometry(Array.from({ length: 14 }, (_, i) => { const t = i / 13; return new THREE.Vector2(spin * 0.5 * Math.sqrt(1 - (1 - t) ** 2 * 0.999 || 0) * (t < 0.03 ? 0.2 : 1), (1 - t) * spin * 0.95); }), 28);
  const sm = new THREE.Mesh(sg, spinner); sm.rotation.x = -Math.PI / 2; sm.position.z = 0.004; rotor.add(sm);
  const disc = new THREE.Mesh(new THREE.RingGeometry(spin * 0.5, R, 48), new THREE.MeshBasicMaterial({ color: '#dfe7f2', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); disc.name = 'disc'; disc.position.z = -0.006; g.add(rotor, disc);
  rotor.position.z = -0.008; g.userData = { rotor, disc }; rotor.userData.disc = disc; rotor.userData.blades = rotor.children.slice(0, blades); return g;
}

function fan(r: number, metal: THREE.Material, dark: THREE.Material) {
  const g = new THREE.Group(), back = new THREE.Mesh(new THREE.CircleGeometry(r, 28), dark), rot = new THREE.Group(); back.rotation.y = Math.PI; back.position.z = 0.003;
  for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(r * 0.16, r * 0.8, 0.002), metal); const h = new THREE.Group(); b.position.y = r * 0.55; b.rotation.y = 0.6; h.rotation.z = (i / 12) * 6.283; h.add(b); rot.add(h); }
  const c = new THREE.Mesh(new THREE.ConeGeometry(r * 0.24, r * 0.5, 16), metal); c.rotation.x = -Math.PI / 2; rot.add(c); g.add(back, rot); return g;
}

/** Glass panels laid on a boxy high-wing cabin. */
function cabinWindows(to: THREE.Object3D, sh: PlaneShape, s: Section[], L: number, glass: THREE.Material) {
  const at = (z: number, e: number, side: number) => {
    const c = sectionAt(s, z), a = e * Math.PI / 2, p = 2 / c.n;
    return new THREE.Vector3(side * (Math.pow(Math.cos(a), p) * c.w * 0.5 * L + 0.0022), (c.y + Math.pow(Math.sin(a), p) * c.h * 0.5) * L, (z - 0.5) * L);
  };
  const z0 = sh.wing.z - 0.005, panes: [number, number, number][] = [[z0 + 0.005, z0 + 0.1, 0], [z0 + 0.112, z0 + 0.205, 0], [z0 + 0.217, z0 + 0.29, 1]];
  for (const side of [1, -1]) for (const [a, b, k] of panes) {
    const pos: number[] = [], idx: number[] = [], N = 8;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const z = a + ((b - a) * i) / N, lo = 0.3 + (k ? 0.16 * (i / N) : 0), v = at(z, lo + (0.66 - lo) * (j / N), side); pos.push(v.x, v.y, v.z);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = i * (N + 1) + j, w = q + N + 1; side > 0 ? idx.push(q, q + 1, w, q + 1, w + 1, w) : idx.push(q, w, q + 1, q + 1, w, w + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); to.add(new THREE.Mesh(g, glass));
  }
  // Windscreen: a band over the front of the cabin, from cowl to wing.
  const pos: number[] = [], idx: number[] = [], N = 14, M = 8;
  for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) {
    const z = z0 - 0.065 + (0.062 * i) / M, e = -1 + (2 * j) / N, v = at(z, 1 - Math.abs(e) * 0.72, Math.sign(e) || 1); if (Math.abs(e) < 1e-6) v.x = 0; v.y += 0.002; v.z -= 0.002; pos.push(v.x, v.y, v.z);
  }
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const q = i * (N + 1) + j, w = q + N + 1; idx.push(q, w, q + 1, q + 1, w, w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = glass.clone(); m.side = THREE.DoubleSide; to.add(new THREE.Mesh(g, m));
}

function wheel(r: number, w: number, rubber: THREE.Material, hub: THREE.Material) {
  const g = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(r * 0.68, r * 0.34, 14, 30), rubber); t.scale.z = w / (r * 0.68); t.rotation.y = Math.PI / 2;
  const h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w * 0.8, 24), hub); h.rotation.z = Math.PI / 2; g.add(t, h); return g;
}

function gear(to: THREE.Object3D, sh: PlaneShape, L: number, Z: (f: number) => number, m: Record<string, THREE.Material>, force?: 'up' | 'down') {
  if (!sh.gear || sh.gear === 'none') return;
  if ((sh.gearUp && force !== 'down') || force === 'up') return;
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), low = Math.min(...sh.body.map(b => (b.y ?? 0) - b.h / 2));
  if (sh.gear === 'floats') {
    for (const s of [1, -1]) {
      const len = 0.62 * L / 0.84, f = [B(0, 0.02, 0.02, 0.022), B(0.06, 0.05, 0.045, 0.01), B(0.3, 0.062, 0.066, 0, 3), B(0.54, 0.06, 0.064, 0, 3), B(0.56, 0.056, 0.05, 0.006, 3), B(0.95, 0.03, 0.022, 0.018), B(1, 0.01, 0.01, 0.02)];
      const q = new THREE.Mesh(loftBody(f.map(k => ({ ...k, w: k.w / len, h: k.h / len, y: (k.y ?? 0) / len })), len, 40, 24), m.float); q.position.set(0.13 * s, low - 0.095, Z(0.42)); to.add(q);
      for (const z of [0.26, 0.5]) { strut(to, V(0.13 * s, low - 0.07, Z(z)), V(0.035 * s, low + 0.03, Z(z)), 0.005, m.metal); }
    }
    for (const z of [0.26, 0.5]) strut(to, V(-0.13, low - 0.08, Z(z)), V(0.13, low - 0.08, Z(z)), 0.004, m.metal);
    return;
  }
  const r = sh.bigTires ? 0.06 : 0.034, w = sh.bigTires ? 0.04 : 0.018, tri = sh.gear === 'tricycle', mz = tri ? 0.5 : sh.wing.y > 0.05 ? 0.235 : sh.wing.z + 0.05, tr = sh.props?.length ? 0.095 : 0.075, y = low - tr + r * 0.3, high = sh.wing.y > 0.05, x = high ? 0.1 : 0.14;
  const wy = sh.wing.y + stationAt({ half: 0.5, stations: sh.wing.stations }, x / 0.5).y;
  for (const s of [1, -1]) {
    const q = wheel(r, w, m.rubber, m.metal); q.position.set(x * s, y, Z(mz)); to.add(q);
    strut(to, V(x * s * 0.94, y, Z(mz)), high ? V(x * s * 0.35, low + 0.03, Z(mz)) : V(x * s * 0.94, wy + 0.004, Z(mz)), 0.006, m.metal);
  }
  if (tri) { const q = wheel(r * 0.9, w, m.rubber, m.metal); q.position.set(0, y, Z(0.14)); to.add(q); strut(to, V(0.0, y + 0.002, Z(0.14)), V(0, low + 0.05, Z(0.14)), 0.006, m.metal); }
  else { const e = sh.body[sh.body.length - 1], q = wheel(0.013, 0.009, m.rubber, m.metal), ty = (e.y ?? 0) - 0.052; q.position.set(0, ty, Z(0.965)); to.add(q); strut(to, V(0, ty, Z(0.965)), V(0, (e.y ?? 0), Z(0.94)), 0.0035, m.metal); }
}
