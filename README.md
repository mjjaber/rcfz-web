# RC Flight Zone

The website for rcflightzone.com: 880 RC planes, helicopters, drones, cars, boats, mini engines and gear, plus 233 spare parts, all with the photos from the stores that sell them, and your referral code on every link.

It runs on [Astro](https://astro.build) and builds to plain files, so it is fast and can be hosted almost anywhere.

## How you get paid

Your codes are already in, copied from the old site. They live in [`src/data/sellers.ts`](src/data/sellers.ts), one line per store:

| Store | Code on every link | Discount code shown |
| --- | --- | --- |
| FMS | `ref=wleruxtt` | `$10RCFZ` |
| Flywing, Flywing USA | `ref=RCFLIGHTZONE` | `MICHAELJ` |
| HobbyKing | `ref=nmi0zja` | |
| CaddxFPV | `ref=RCFLIGHTZONE` | |
| GEPRC | `ref=kqxqxwmj` | `rcflightzone` |
| EngineDIY | `ref=gjvbzwwy` | |
| BetaFPV | `sca_ref=11142823.PP6aML6XrN` plus the portal's `utm_` tags | |
| RadioMaster | none yet | |

A portal can also give a separate link for each product. Those go in `links/<store>.csv`, and `npm run links` checks them and puts them on the site. See `links/HANDOFF.md`.

**RadioMaster pays you nothing today.** Join at <https://af.uppromote.com/radiomasterrc/register>, then paste the code into `link`. All 68 of their listings update.

`npm test` checks that every link, version links included, goes to the right store with the right code.

## Change something

| To change | Open |
| --- | --- |
| A product, its text, its price | [`src/data/products.json`](src/data/products.json), one product per line |
| Email, follower numbers, social links | [`src/data/site.ts`](src/data/site.ts) |
| Store codes and discounts | [`src/data/sellers.ts`](src/data/sellers.ts) |
| Merch | [`src/data/merch.ts`](src/data/merch.ts) |
| The big photos on the opening screen, and the row of products under them | the `acts` and `row` lists in [`src/components/Hero.astro`](src/components/Hero.astro) |

Add your YouTube, TikTok, Instagram and Facebook links in `site.ts` and they appear in the footer.

Famous machines (every P-51, every Huey) are listed in [`src/data/families.ts`](src/data/families.ts). A page appears by itself once three models match.

## The "what gets it flying" list

Every plane, helicopter, car and boat page adds up what the box leaves out: radio, radio cells, receiver, battery and charger, picked from your own listings. Each one is another link that pays you. The rules are in [`src/lib/kit.ts`](src/lib/kit.ts). It picks the cheapest receiver with enough channels, then a pack with the right cells, plug and strength, then a charger that can fill it. Anything it cannot name is listed under "Not counted", and there is no total when a big part is missing. When the store sells a complete version for less than the parts, the page says so and offers it. The radio it suggests is set in `RADIO` in the same file.

A visitor can untick what they already own. Their radio and charger stay unticked on other models those fit.

## Pages that build themselves

- A brand gets its own page once you list four of its products (`/brands/`).
- Shelves such as "Planes under $200" and "Helicopters for beginners" come from `cutsOf` in [`src/lib/catalog.ts`](src/lib/catalog.ts).
- The search box understands "helicopter under $100" and jumps to shelves, brands and guides.
- `start` on a product picks the version its page opens on, so the color matches the main photo.

Photos sit in `public/photos` (`<product>-1.webp` and up). Products cut out of their background sit in `public/cut`. They belong to the makers and stores. Affiliate programs usually let partners use product photos, but check each program's terms.

## Keep prices fresh

```sh
npm run prices          # every store
npm run prices geprc    # one store
```

This reads the stores' own data and updates prices and stock. FMS and HobbyKing often answer with a bot check. The script respects that, leaves their prices alone and tells you. Ask their affiliate teams for a product feed.

## Sell something yourself, with your own markup

Do this only for a store that has given you a dealer or dropship account.

1. In `src/data/sellers.ts`, change that store's `mode` from `'affiliate'` to `'store'`.
2. Set your profit in [`src/data/pricing.ts`](src/data/pricing.ts). It starts at 15% or $20, whichever is more, plus the card fee.
3. In `products.json`, add what you really pay as `cost`, and the brand's minimum advertised price as `map` if it has one. Your price never goes below `map`.
4. Fill in `legalName` in `src/data/site.ts`. The site will not build without it once you take money.
5. Put your Stripe secret key on the server, never in a file: `npx wrangler secret put STRIPE_SECRET_KEY`

Buy buttons for that store turn into "Add to cart", and a cart, checkout, shipping and returns page switch on. Stripe emails you each order. You place it with the supplier.

## Run it

```sh
npm install
npm run dev        # http://localhost:4321
npm test
npm run build      # writes dist/
npx wrangler deploy
```

`wrangler deploy` puts it on Cloudflare. Any host that serves static files works too, as long as you are not using the cart.
