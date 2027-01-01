import type { Dept } from '../lib/types';
/** Famous machines that come in many sizes and makes. A page appears as soon as three models match. */
export interface Family { id: string; name: string; many: string; dept: Dept; line: string; find: RegExp; not?: RegExp }
export const families: Family[] = [
  { id: 'p-51-mustang', name: 'P-51 Mustang', many: 'Mustangs', dept: 'planes', line: 'The fighter with the range to fly escort to Berlin and back.', find: /P-?51|Mustang/i },
  { id: 'f4u-corsair', name: 'F4U Corsair', many: 'Corsairs', dept: 'planes', line: 'Bent wings, so that huge propeller could clear a carrier deck.', find: /F4U|Corsair/i },
  { id: 'spitfire', name: 'Spitfire', many: 'Spitfires', dept: 'planes', line: 'Elliptical wings, and the shape people draw when they draw a fighter.', find: /Spitfire/i },
  { id: 'piper-cub', name: 'Piper Cub', many: 'Cubs', dept: 'planes', line: 'It taught people to fly, then learned to land on mountains.', find: /\bCub\b/i },
  { id: 'f-18-hornet', name: 'F/A-18 Hornet', many: 'Hornets', dept: 'planes', line: 'Twin tails and a carrier deck attitude.', find: /F\/?A?-?18\b/i },
  { id: 't-28-trojan', name: 'T-28 Trojan', many: 'Trojans', dept: 'planes', line: 'It trained military pilots in real life, and it makes a good second plane.', find: /T-?28/i },
  { id: 'viper-jet', name: 'Viper', many: 'Vipers', dept: 'planes', line: 'One sport jet, in every fan size from pocket money to serious.', find: /\bViper\b/i },
  { id: 'tundra', name: 'Tundra', many: 'Tundras', dept: 'planes', line: 'Big tires, big flaps, very short runways.', find: /Tundra/i },
  { id: 'ranger', name: 'Ranger', many: 'Rangers', dept: 'planes', line: 'High wing, gentle manners. Pick a size.', find: /^Ranger \d/i },
  { id: 'huey', name: 'UH-1 Huey', many: 'Hueys', dept: 'helicopters', line: 'The one you hear before you see.', find: /Huey|UH-?1|Bell 204/i },
  { id: 'airwolf', name: 'Airwolf', many: 'Airwolf models', dept: 'helicopters', line: 'The Bell 222 from the TV show, still looking fast.', find: /Airwolf/i },
  { id: 'black-hawk', name: 'Black Hawk', many: 'Hawks', dept: 'helicopters', line: 'Black Hawks, Seahawks and Coast Guard Jayhawks. One family.', find: /Black ?Hawk|Sea ?hawk|Jayhawk|[UMHS]H-?60/i },
  { id: 'apache', name: 'AH-64 Apache', many: 'Apaches', dept: 'helicopters', line: 'Two seats, two engines and no interest in subtlety.', find: /Apache|AH-?64/i },
  { id: 'cobra', name: 'AH-1 Cobra', many: 'Cobras', dept: 'helicopters', line: 'Barely wider than its pilot.', find: /Cobra|AH-?1W?\b/i },
  { id: 'little-bird', name: 'Little Bird and MD 500', many: 'Little Birds', dept: 'helicopters', line: 'Small, egg-shaped and quick on the sticks.', find: /Little ?Bird|MD-?500|[AM]H-?6\b/i },
  { id: 'bell-206', name: 'Bell 206 JetRanger', many: 'JetRangers', dept: 'helicopters', line: 'News crews, police and flight schools all had one.', find: /Bell ?206|JetRanger/i },
  { id: 'bo-105', name: 'BO-105', many: 'BO-105s', dept: 'helicopters', line: 'The German twin that could fly loops.', find: /BO-?105/i },
  { id: 'ec-135', name: 'EC-135', many: 'EC-135s', dept: 'helicopters', line: 'Air ambulance looks, with the tail rotor tucked inside the fin.', find: /EC-?135/i },
  { id: 'as350', name: 'AS350', many: 'AS350s', dept: 'helicopters', line: 'The real one has landed on the top of Everest.', find: /AS-?350/i },
  { id: 'ford-bronco', name: 'Ford Bronco', many: 'Broncos', dept: 'cars', line: 'From a desk-size trail truck to one you need two hands to lift.', find: /Bronco/i },
  { id: 'land-cruiser', name: 'Toyota Land Cruiser', many: 'Land Cruisers', dept: 'cars', line: 'FJ40, FJ45, LC79 and LC80. All the square ones.', find: /Land Cruiser|FJ4\d|LC[78]\d/i },
  { id: 'land-rover', name: 'Land Rover', many: 'Land Rovers', dept: 'cars', line: 'Camel Trophy yellow, and proud of the mud.', find: /Land Rover|Defender D?\d|Camel Trophy/i },
  { id: 'jeep', name: 'Jeep', many: 'Jeeps', dept: 'cars', line: 'From the Willys to the Wrangler.', find: /Jeep|Wrangler|Willys/i },
  { id: 'f-100', name: 'Ford F-100', many: 'F-100s', dept: 'cars', line: 'The classic pickup, on trail tires and on monster tires.', find: /F-?100\b/i },
];
