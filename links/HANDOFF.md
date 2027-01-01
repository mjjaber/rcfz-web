# Affiliate links: how the two chats work together

**Goal:** every product on RC Flight Zone should open the store with the owner's affiliate link, so the owner earns a commission. We start with FMS, then do the other stores.

## Where things are

- Work happens on the branch `claude/intelligent-wright-uatozl`, not on `main`. This repo is public, so nothing private goes in it: no passwords, earnings, emails or payment details.
- The site is Astro. `npm install`, then `npm run dev` shows it, `npm test` checks it. The README explains the rest.
- `src/data/products.json` holds all 845 products. `src/data/sellers.ts` holds each store and its referral code.
- The site already builds every buy link as the product link plus the store's code. For FMS that is `?ref=wleruxtt` and GoAffPro's own `utm_` tags. The portal confirmed this code on 2027-01-01.

## Who does what

| | Chat on the owner's computer | Chat in the cloud |
|---|---|---|
| Does | Uses the owner's browser, makes links in the portal, fills in `links/<store>.csv` | Puts the links on the site, tests it, updates the preview |
| Changes | Only files in `links/` | Everything else |

The two chats cannot see each other. They share work through this branch: pull before you start, push when you finish, and write what you learned under "Notes" below.

## Steps for the chat on the computer

1. Open `links/fms.csv`. It has all 70 FMS products: `product`, `product_link`, `affiliate_link`. The last column is empty.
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
  - Generated links: first 3 made, saved in the portal and put in `links/fms.csv`. All 3 end in `?ref=wleruxtt&utm_campaign=affiliate_promotions&utm_medium=affiliate&utm_source=goaffpro`. The `utm_` parts are the only difference from the site's links.
  - Check result: "Every link ends the same way." One change to `link` for `fms` in `src/data/sellers.ts` covers all 70. Done: the site now uses this exact format on all 70, so the other 67 do not need to be made by hand.
  - Commission: 5% standard. 9% on the store's "1:12 Scale Rc Car" collection. 10% on the ROCHOBBY 1:7 Ridge Racer U4 and the EAZYRC 1:18 Chevrolet Colorado Brushless. 0% on gift cards and Worry-Free Purchase.
  - How long a click counts: the portal shows no cookie length. Its general GoAffPro terms (dated March 2019) say the product must go in the cart within 24 hours of the click, and the order must be placed within 89 days. FMS may use a different setting, so ask them to confirm.
  - Coupons: the portal lists `$10RCFZ` ($10 off) and `RCFLIGHTZONE` (10% off). Neither was tried at checkout. The site used to say `$10RCFZ` was 10% off. That is corrected to $10.
  - Failed products: none of the first 3. The other 67 have not been tried.
