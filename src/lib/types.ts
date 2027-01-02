export type Dept = 'planes' | 'helicopters' | 'drones' | 'cars' | 'boats' | 'engines' | 'gear' | 'parts';
/** One photo: width, height, and whether its background is plain white. */
export type Photo = [number, number, boolean];
export interface Version { label: string; price: number; was?: number; stock: boolean; ready?: string; photo?: number | string; url?: string; ref: string; cost?: number; top?: boolean; /** What this version still needs, when the product's own line is wrong for it. */ add?: string }
export interface Raw {
  slug: string; name: string; brand: string; dept: Dept; type: string; level: 1 | 2 | 3; ready: string | null; add: string | null; blurb: string; specs: [string, string][]; seller: string; url: string;
  price: number | null; was?: number; stock: boolean | null; size?: number; battery?: { cells: number; mah?: number }; versions?: Version[]; photos: Photo[]; flat: boolean; action?: number; wow?: number;
  pick?: { note: string; page: string; order: number; /** The version the channel flew, when it is not the cheapest. */ version?: string }; /** A battery its maker rules out for aircraft, or sells for cars and boats only. */ ground?: boolean; rating?: [number, number]; top?: boolean;
  /** For your own store only: what you pay, the brand's minimum advertised price, or a price you set by hand. */
  cost?: number; map?: number; fixedPrice?: number;
  /** The version in the main photo, when it is not the first one at the lowest price. */ start?: string; /** What `size` measures, when it is not the usual thing for the department. */ sizeOf?: string;
  /** The store lists the radio, battery and charger, but not what powers the radio. */ unsaid?: boolean;
}
/** The small copy of the catalog that search and the finder load in the browser. */
export interface Slim { s: string; n: string; b: string; d: Dept; t: string; l: number; r: string | null; p: number | null; f: boolean; w?: number; a: boolean; x: string; z: boolean; q: boolean; m?: number; c?: [number, number, number] }
