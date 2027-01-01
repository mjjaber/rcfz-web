/**
 * WHERE THE MONEY SETTINGS LIVE.
 *
 * Each store is in one of two modes:
 *
 *   affiliate  The button sends the shopper to the store. The store ships, handles returns, and pays you a commission.
 *              Join the program at `signup`, then paste the link format from its dashboard into `link`.
 *              Use {url} for the product address, or {encodedUrl} if the format puts the address inside another one.
 *                e.g.  '{url}?ref=YOURCODE'      or      'https://network.example/click?id=123&url={encodedUrl}'
 *              While `link` is empty the button still works, but you earn nothing from it.
 *
 *   store      You sell it. Your price (see pricing.ts) is shown, the shopper pays you, and you place the order with the
 *              supplier. Only switch a store to this once you hold a dealer or dropship account with them.
 */
export type Mode = 'affiliate' | 'store';
export interface Seller {
  name: string; home: string; mode: Mode; link: string;
  /** Published terms, for your own reference. Checked January 2027. */
  program: string | null; signup: string | null; rate: string | null;
}

export const sellers: Record<string, Seller> = {
  fms: { name: 'FMS Hobby', home: 'https://www.fmshobby.com/', mode: 'affiliate', link: '', program: 'FMS affiliate portal (GoAffPro)', signup: 'https://fmsrcaffiliates.goaffpro.com/', rate: 'Up to 5%' },
  motionrc: { name: 'Motion RC', home: 'https://www.motionrc.com/', mode: 'affiliate', link: '', program: 'Motion RC affiliate program', signup: 'https://affiliate.motionrc.com/', rate: '10% on a new customer\'s first order, 30 days' },
  horizon: { name: 'Horizon Hobby', home: 'https://www.horizonhobby.com/', mode: 'affiliate', link: '', program: 'AvantLink', signup: 'https://www.horizonhobby.com/affiliate/', rate: 'Up to 6%, up to 45 days' },
  hobbyzone: { name: 'Hobby Zone', home: 'https://www.hobbyzone.com/', mode: 'affiliate', link: '', program: 'Hobby Zone affiliate program', signup: 'https://www.hobbyzone.com/affiliate-program/sign-up', rate: '4 to 6%, 30 days' },
  redcat: { name: 'Redcat Racing', home: 'https://www.redcatracing.com/', mode: 'affiliate', link: '', program: 'Redcat affiliate program (GoAffPro)', signup: 'https://redcatracing.goaffpro.com/create-account', rate: '5%, 15 days, paid ads banned' },
  rlaarlo: { name: 'Rlaarlo', home: 'https://www.rlaarlo.com/', mode: 'affiliate', link: '', program: 'Rlaarlo affiliate program (GoAffPro)', signup: 'https://rlaarlo.goaffpro.com/', rate: 'Up to 8%' },
  amain: { name: 'AMain Hobbies', home: 'https://www.amainhobbies.com/', mode: 'affiliate', link: '', program: 'AMain affiliate program', signup: 'https://www.amainhobbies.com/become-an-affiliate/i755', rate: '5 to 7%, up to 15 days, full daily product feed' },
  radiomaster: { name: 'RadioMaster', home: 'https://radiomasterrc.com/', mode: 'affiliate', link: '', program: 'UpPromote', signup: 'https://af.uppromote.com/radiomasterrc/register', rate: '3%, 15 days' },
  tower: { name: 'Tower Hobbies', home: 'https://www.towerhobbies.com/', mode: 'affiliate', link: '', program: 'AvantLink', signup: 'https://www.towerhobbies.com/affiliate-program/', rate: 'Up to 6%, up to 45 days' },
  hobbytown: { name: 'HobbyTown', home: 'https://www.hobbytown.com/', mode: 'affiliate', link: '', program: 'AMain and HobbyTown affiliate program', signup: 'https://www.amainhobbies.com/become-an-affiliate/i755', rate: '5 to 7%, up to 15 days' },
  amazon: { name: 'Amazon', home: 'https://www.amazon.com/', mode: 'affiliate', link: '', program: 'Amazon Associates', signup: 'https://affiliate-program.amazon.com/', rate: 'About 3%, 24 hours' },
  // No affiliate program found for these. Links work but earn nothing. AMain stocks most of them and does pay.
  traxxas: { name: 'Traxxas', home: 'https://traxxas.com/', mode: 'affiliate', link: '', program: null, signup: null, rate: null },
  rc4wd: { name: 'RC4WD', home: 'https://store.rc4wd.com/', mode: 'affiliate', link: '', program: null, signup: null, rate: null },
  associated: { name: 'Team Associated', home: 'https://www.associatedelectrics.com/', mode: 'affiliate', link: '', program: null, signup: null, rate: null },
  dynam: { name: 'Dynam RC', home: 'https://www.dynamrc.com/', mode: 'affiliate', link: '', program: null, signup: null, rate: null },
  banana: { name: 'Banana Hobby', home: 'https://www.bananahobby.com/', mode: 'affiliate', link: '', program: null, signup: null, rate: null },
  kyosho: { name: 'Kyosho America', home: 'https://kyoshoamerica.com/', mode: 'affiliate', link: '', program: null, signup: null, rate: null },
  absolute: { name: 'Absolute Hobbyz', home: 'https://www.absolutehobbyz.com/', mode: 'affiliate', link: '', program: null, signup: null, rate: null },
  hubhobby: { name: 'Hub Hobby', home: 'https://www.hubhobby.com/', mode: 'affiliate', link: '', program: null, signup: null, rate: null },
  helidirect: { name: 'HeliDirect', home: 'https://www.helidirect.com/', mode: 'affiliate', link: '', program: null, signup: null, rate: null },
  racedayquads: { name: 'RaceDayQuads', home: 'https://www.racedayquads.com/', mode: 'affiliate', link: '', program: null, signup: null, rate: null },
  cen: { name: 'CEN Racing USA', home: 'https://cenracingusa.com/', mode: 'affiliate', link: '', program: null, signup: null, rate: null },
};
