export const SPACE: Record<string, string> = { yard: 'Backyard', park: 'Park-size space', field: 'Club field', water: 'Calm water', bash: 'Dirt lot or open ground', trail: 'Trails and rocks', street: 'Smooth pavement', indoors: 'Indoors' };
export const KINDS = { plane: { one: 'plane', many: 'Planes', path: 'planes' }, car: { one: 'car', many: 'Cars and trucks', path: 'cars' }, gear: { one: 'gear', many: 'Gear', path: 'gear' } } as const;
export const brandSlug = (b: string) => b.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
