# Affiliate links: how the two chats work together

**Goal:** every product on RC Flight Zone should open the store with the owner's affiliate link, so the owner earns a commission. We start with FMS, then do the other stores.

## Where things are

- Work happens on the branch `claude/intelligent-wright-uatozl`, not on `main`. This repo is public, so nothing private goes in it: no passwords, earnings, emails or payment details.
- The site is Astro. `npm install`, then `npm run dev` shows it, `npm test` checks it. The README explains the rest.
- `src/data/products.json` holds all 1,113 products (880 machines and gear, 233 spare parts). `src/data/sellers.ts` holds each store and its referral code.
- The site already builds every buy link as the product link plus the store's code. For FMS that is `?ref=wleruxtt` and GoAffPro's own `utm_` tags. The portal confirmed this code on 2027-01-01.

## Who does what

| | Chat on the owner's computer | Chat in the cloud |
|---|---|---|
| Does | Uses the owner's browser, makes links in the portal, fills in `links/<store>.csv` | Puts the links on the site, tests it, updates the preview |
| Changes | Only files in `links/` | Everything else |

The two chats cannot see each other. They share work through this branch: pull before you start, push when you finish, and write what you learned under "Notes" below.

## Steps for the chat on the computer

1. Open `links/fms.csv`. It has all 87 FMS products: `product`, `product_link`, `affiliate_link`. The last column holds the affiliate links.
2. In the portal's marketing tools, paste a `product_link`, generate, and copy the result into `affiliate_link` on the same row. Do the **first 3** only.
3. Run `npm run links -- check fms`. It compares them with what the site already uses.
   - **"Every link is exactly what the site already uses":** the code is right and the site is already correct for all 70. Tell the owner, and ask if they still want the other 67 made by hand.
   - **"Every link ends the same way":** the code is different, and one change fixes all 70. Tell the owner.
   - **"goes to another address" or "own link for each product":** each product does need its own link. Carry on with all 70.
4. When carrying on, save the file after every 10 rows so nothing is lost, and run the check again at the end. Fix any row it complains about.
5. Write down in Notes: the code the portal shows, the commission rate, how long a click counts, and if the coupon `$10RCFZ` is still active.
6. Commit only `links/`, then push. The owner then tells the cloud chat "the FMS links are in".

Products that give an error or no longer exist in the store: leave the link empty and list them in Notes.

## Steps for the chat in the cloud

Pull, `npm run links -- apply fms`, `npm test`, build, push, update the preview.

## The next store

`npm run links -- todo <store>` makes the same list for another store: `hobbyking`, `flywing`, `flywingusa`, `caddx`, `geprc`, `enginediy`, `betafpv`, `radiomaster`. RadioMaster has no code yet, so the owner has to join its program first.

## Notes

- FMS, read in the portal on 2027-01-01:
  - Referral code: `wleruxtt`. It is the code the site already uses.
  - Generated links: all 87 made, saved in the portal and put in `links/fms.csv`. All 87 end in `?ref=wleruxtt&utm_campaign=affiliate_promotions&utm_medium=affiliate&utm_source=goaffpro`.
  - Check result: "Every link is exactly what the site already uses." The one change to `link` for `fms` in `src/data/sellers.ts` is right for all 87, so nothing else needs to change on the site.
  - Commission: 5% standard. 9% on the store's "1:12 Scale Rc Car" collection. 10% on the ROCHOBBY 1:7 Ridge Racer U4 and the EAZYRC 1:18 Chevrolet Colorado Brushless. 0% on gift cards and Worry-Free Purchase.
  - How long a click counts: the portal shows no cookie length. Its general GoAffPro terms (dated March 2019) say the product must go in the cart within 24 hours of the click, and the order must be placed within 89 days. FMS may use a different setting, so ask them to confirm.
  - Coupons: the portal lists `$10RCFZ` ($10 off) and `RCFLIGHTZONE` (10% off). Neither was tried at checkout. The site used to say `$10RCFZ` was 10% off. That is corrected to $10.
  - Gear rows: all 17 (16 batteries and the simulator controller) were made on 2027-01-02, none failed. The portal counts 87 saved links. Its History shows only the latest 9, and its full list page (`https://fmsrcaffiliates.goaffpro.com/shop/wleruxtt`) gives the count but does not show the items.
  - Failed products: none. The portal made a link for every address. Nobody opened the 70 store pages to confirm each product is still for sale.
- Flywing (flywingrc.com), read in the portal on 2027-01-01:
  - Portal: `https://flywing.goaffpro.com` (GoAffPro, the same system as FMS). The account opens normally and makes links, so it looks active. The portal shows no status label.
  - Referral code: `RCFLIGHTZONE`. It is the code the site already uses.
  - Generated links, finished on 2027-01-02: all 278 made, saved in the portal and put in `links/flywing.csv`. All end in `?ref=RCFLIGHTZONE`, with no `utm_` tags, unlike FMS. Failed products: none.
  - Check result: "Every link is exactly what the site already uses." Nothing to change on the site.
  - Portal count: the portal lists 279 saved links. 278 are ours. The other is an older flywingusa.com EC-135 link that was already there. The History on the Marketing Tools page shows only the latest 9. The arrow next to "History" opens the full list: `https://flywing.goaffpro.com/shop/RCFLIGHTZONE`.
  - Commission: 3% on every product. The portal lists no exceptions.
  - How long a click counts: the portal shows no cookie length. Its general GoAffPro terms are the same March 2019 text as for FMS: in the cart within 24 hours, ordered within 89 days.
  - Coupon: the portal lists `MICHAELJ` but does not say how much it takes off. The site says 10% off. That was not tried at checkout.
  - The portal's own short link uses `flywingrc.shop`. The plain `flywingrc.shop` address forwards to `flywingrc.com`, so keep using `flywingrc.com`.
- Flywing USA (flywingusa.com), 12 products: **it is not confirmed that these links earn anything.**
  - It is a separate Shopify store from flywingrc.com. The Flywing portal names only flywingrc.com.
  - The GoAffPro tracking script loads on the flywingrc.com home page. It was not found on the flywingusa.com home page, and no other affiliate tool was seen there. Tracking could still happen in a way the page does not show.
  - The portal will make a flywingusa.com link, but it only adds the code to the address. That does not prove the store tracks it.
  - The owner needs to ask Flywing whether `RCFLIGHTZONE` and `MICHAELJ` count on flywingusa.com. No portal for that store was found.
- Flywing items to add, read from the store on 2027-01-01: `links/flywing-items.json` has all 265 flywingrc.com items that were not on the site. The owner asked for everything, including small parts.
  - 10 of them are the same part listed twice by the store. Those have `duplicate_of` filled in. 10 items are out of stock.
  - Left out: the new AW-109, BELL-204 and BELL-206 ACE helicopters and the FY-RC02 transmitter. Their pages say they are not yet available in the owner's region.
  - Nothing was added from flywingusa.com, because tracking there is not confirmed.
- CaddxFPV (caddxfpv.com), read in the portal on 2027-01-02:
  - Portal: `https://caddxfpv.goaffpro.com` (GoAffPro, the same system as FMS and Flywing). The account opens normally and makes links.
  - Referral code: `RCFLIGHTZONE`. It is the code the site already uses.
  - Generated links: all 60 made, saved in the portal and put in `links/caddx.csv`. All end in `?ref=RCFLIGHTZONE`, with no `utm_` tags. Failed products: none.
  - The portal counts 62 saved links: our 60, an older `www.` copy of the Goggles X + Gofilm 20 link, and a second copy of the Protos RTF kit link.
  - Commission: the portal shows 10% beside the referral link.
- GEPRC (geprc.com), read in the portal on 2027-01-02:
  - Portal: `https://geprcfpv.goaffpro.com` (GoAffPro). The account opens normally and makes links.
  - Referral code: `kqxqxwmj`. It is the code the site already uses.
  - Generated links: all 124 made, saved in the portal and put in `links/geprc.csv`. All end in `?ref=kqxqxwmj`, with no `utm_` tags. Failed products: none.
  - The portal counts 126 saved links: our 124 and 2 older copies. Its full list page shows only 78 of them. The other 48 were checked by generating each link again in the portal. All 48 were the same.
  - Commission: the portal shows 5% beside the referral link.
  - Coupon: the portal lists `rcflightzone`, 5% off. On 2027-01-02 the owner chose to show it on the site. To do that, add `code` for `geprc` in `src/data/sellers.ts`. It was not tried at checkout.
- BetaFPV (betafpv.com), read in the portal on 2027-01-02:
  - Portal: `https://af.secomapp.com/betafpv` (UpPromote). Use this address. The owner was signed in there and signed out at `https://af.uppromote.com/betafpv`. The login has an "I am human" check.
  - Steps: Dashboard, "Get product link", paste the product link, "Generate", then "Copy & save". The saved list shows 5 links per page.
  - Generated links: all 54 made and saved in the portal. Failed products: none. The portal lists 55: our 54 and 1 older link.
  - Referral code: the `sca_ref` in the portal links is the one the site already uses. The portal also adds `utm_source=socialmedia&utm_medium=socialmedia&utm_campaign=affiliate-michael-jaber`. All 54 links in `links/betafpv.csv` end that way.
  - On 2027-01-02 the owner chose to use the full portal links, with the `utm_` tags. The site still has to be switched: change `link` for `betafpv` in `src/data/sellers.ts` to the full ending.
