export const site = {
  name: 'RC Flight Zone', domain: 'rcflightzone.com', url: 'https://rcflightzone.com',
  email: 'contact@rcflightzone.com',
  /** Shown in the policies and needed before you take money yourself. */
  legalName: null as string | null,
  merch: 'https://rc-flight-zone.printify.me/',
  followers: '350,000', views: '300 million',
  /** The day prices and stock were last read from the stores. `npm run prices` updates it. */
  checked: '2027-01-01',
  /** Paste your profile links here and they appear in the footer. */
  social: { youtube: '', tiktok: '', instagram: '', facebook: '' } as Record<string, string>,
};
