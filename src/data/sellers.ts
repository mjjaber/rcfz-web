/**
 * THE STORES, AND HOW YOU GET PAID.
 * link  Your referral code. It is added to every link to that store. For networks that wrap the link (AvantLink and
 *       similar), paste the whole address with {encodedUrl} where the product address goes.
 * mode  'affiliate' sends the shopper to the store and you earn a commission.
 *       'store' sells the item in your own cart with your markup on top (see pricing.ts). Only use it for a store
 *       that has agreed to ship your orders.
 */
export interface Seller { name: string; home: string; link: string; mode: 'affiliate' | 'store'; code?: { text: string; off: string }; about: string }
export const sellers: Record<string, Seller> = {
  fms: { name: 'FMS', home: 'https://www.fmshobby.com/', link: 'ref=wleruxtt&utm_campaign=affiliate_promotions&utm_medium=affiliate&utm_source=goaffpro', mode: 'affiliate', code: { text: '$10RCFZ', off: '$10 off' }, about: 'Foam warbirds, ducted-fan jets, trainers and scale crawlers.' },
  flywing: { name: 'Flywing', home: 'https://flywingrc.com/', link: 'ref=RCFLIGHTZONE', mode: 'affiliate', code: { text: 'MICHAELJ', off: '10% off' }, about: 'GPS scale helicopters that hover on their own.' },
  flywingusa: { name: 'Flywing USA', home: 'https://flywingusa.com/', link: 'ref=RCFLIGHTZONE', mode: 'affiliate', code: { text: 'MICHAELJ', off: '10% off' }, about: 'The same helicopters, sold from the US store.' },
  hobbyking: { name: 'HobbyKing', home: 'https://hobbyking.com/en_us/', link: 'ref=nmi0zja&utm_source=tapfiliate&utm_medium=referral&utm_campaign=nmi0zja', mode: 'affiliate', about: 'Durafly, Avios, H-King, XFly, balsa kits, crawlers, boats and Turnigy batteries.' },
  geprc: { name: 'GEPRC', home: 'https://geprc.com/', link: 'ref=kqxqxwmj', mode: 'affiliate', code: { text: 'rcflightzone', off: '5% off' }, about: 'FPV drones, from palm-size filming rigs to long range.' },
  caddx: { name: 'CaddxFPV', home: 'https://caddxfpv.com/', link: 'ref=RCFLIGHTZONE', mode: 'affiliate', about: 'Walksnail goggles, cameras and video links.' },
  betafpv: { name: 'BetaFPV', home: 'https://betafpv.com/', link: 'sca_ref=11142823.PP6aML6XrN&utm_source=socialmedia&utm_medium=socialmedia&utm_campaign=affiliate-michael-jaber', mode: 'affiliate', about: 'Tiny whoops and first FPV kits.' },
  enginediy: { name: 'EngineDIY', home: 'https://www.enginediy.com/', link: 'ref=gjvbzwwy', mode: 'affiliate', about: 'Working mini engines, tanks, diggers, crawlers and scale helicopters.' },
  /** No code yet. Join at https://af.uppromote.com/radiomasterrc/register and paste it into link. */
  radiomaster: { name: 'RadioMaster', home: 'https://radiomasterrc.com/', link: '', mode: 'affiliate', about: 'Radios and ExpressLRS modules.' },
};
