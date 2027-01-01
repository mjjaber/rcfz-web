/** Photos are real product photos already in the shop. `flat` marks a white studio background. */
export interface GuideInfo { slug: string; title: string; blurb: string; photo: string; alt: string; w: number; h: number; flat?: boolean; pos?: string }
export const guides: GuideInfo[] = [
  { slug: 'first-plane', title: 'Your first plane', blurb: 'What to buy, where to fly it, and how to bring it home in one piece.', photo: '/photos/fms-ranger-1800mm-2.webp', alt: 'An FMS Ranger 1800 trainer climbing out', w: 900, h: 600 },
  { slug: 'first-rc-car', title: 'Your first RC car', blurb: 'Crawler, truck or drift car. Pick by the ground you have.', photo: '/photos/mnrc-mn82-toyota-lc79-pickup-2.webp', alt: 'An MN82 pickup crawling over a rock by a river', w: 1000, h: 563 },
  { slug: 'whats-in-the-box', title: 'What RTF, BNF and PNP mean', blurb: 'Three letters decide whether you can fly today or still need $150 of parts.', photo: '/photos/mo-fly-p-51d-mustang-685mm-with-camera-6.webp', alt: 'A Mo-Fly P-51D with its radio, battery, wheels and tools laid out', w: 1000, h: 733, flat: true },
  { slug: 'faa-rules', title: 'FAA rules for RC planes', blurb: 'A free test, a $5 registration for anything over 0.55 lb, and a 400-foot ceiling.', photo: '/photos/h-king-kitfox-1100-1250mm-3.webp', alt: 'An H-King Kitfox flying low over a field', w: 1000, h: 733, pos: '50% 40%' },
  { slug: 'lipo-batteries', title: 'LiPo batteries without drama', blurb: 'How to read the label, charge it, store it, and know when it is done.', photo: '/photos/turnigy-graphene-6s-lipo-packs-3.webp', alt: 'A Turnigy Graphene 6S 3000 mAh pack', w: 1000, h: 733, flat: true },
];
