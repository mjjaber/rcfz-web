# RC Fly Design

The website for rcflydesign.com: 200 RC planes, cars and gear, a plane you can fly on the front page, and a 3D model of every product.

It runs on [Astro](https://astro.build) and builds to plain files, so it is fast and can be hosted almost anywhere.

## Start getting paid

Every button already goes to the right product page. You earn nothing until your own link codes are in.

1. Open [`src/data/sellers.ts`](src/data/sellers.ts). Each store lists its program, its rate and its sign-up address.
2. Join the programs. Start with Motion RC, Horizon Hobby, Hobby Zone and FMS, because most of the listings point there.
3. Each program's dashboard gives you a link format. Paste it into `link`, using `{url}` or `{encodedUrl}` where the product address goes:

   ```ts
   motionrc: { ..., link: '{url}?ref=YOURCODE' }
   horizon:  { ..., link: 'https://your-network-link/?url={encodedUrl}' }
   ```

4. Every listing from that store updates, and the page starts telling shoppers you earn a commission. US rules require that, so leave it in.

Before you go live, also fill in `email` and `legalName` in [`src/data/site.ts`](src/data/site.ts).

## Sell something yourself, with your own markup

Do this only for a store that has given you a dealer or dropship account.

1. In `src/data/sellers.ts`, change that store's `mode` from `'affiliate'` to `'store'`.
2. Set your profit in [`src/data/pricing.ts`](src/data/pricing.ts). It starts at 15% or $20, whichever is more, plus the card fee.
3. In [`src/data/products.json`](src/data/products.json), add what you really pay as `cost`, and the brand's minimum advertised price as `map` if it has one. Your price never goes below `map`.
4. Put your Stripe secret key on the server, never in a file: `npx wrangler secret put STRIPE_SECRET_KEY`

"Add to cart", the cart, checkout and the policy pages then switch on for that store. Read `src/pages/shipping-returns.astro` first, because those promises become yours.

## Keep prices fresh

```
npm run prices                         # show what has changed
npm run prices -- --write              # save it
npm run prices -- --seller horizon --feed horizon.csv --write
```

The first two read the public product data of the stores that publish it. The third reads the product feed from an affiliate dashboard, which is how to do Horizon, Tower and AMain. Price jumps over 35% are held back for you to check.

`npm run prices -- --seller motionrc --new` lists everything a store sells that you do not have yet.

## Add a product

1. Copy a similar entry in `src/data/products.json` and change the facts. Write your own description.
2. Pick a `model`: a body shape from `src/three/plane.ts` or `src/three/car.ts`, and its colors.
3. `npm run render -- your-product-slug` draws its pictures. With `npm run dev` running, `npm run og -- your-product-slug` draws its link preview.

The front page picks are in `src/data/featured.ts`.

**Pictures and text.** The FMS, Motion RC and Horizon websites all forbid copying their photos and descriptions without permission. That is why every picture here is our own 3D model and every description is original. Many affiliate and dealer programs do give you permission to use their photos. Get it in writing first.

## Run it

```
npm install
npm run dev       # http://localhost:4321
npm test          # prices, links, parts matching, checkout, flight
npm run check     # type check
npm run build     # the finished site, in dist/
```

`npm run render` and `npm run og` also need Playwright with Chromium.

## Put it online

`dist/` works on any static host while every store is in affiliate mode. For checkout, use Cloudflare Workers, which `wrangler.jsonc` is set up for:

```
npm run build && npx wrangler deploy
```

Then add `rcflydesign.com` to the Worker in the Cloudflare dashboard.

## What is where

| | |
|---|---|
| `src/data/` | Products, stores, prices, guides. Most changes happen here. |
| `src/pages/`, `src/components/` | Pages and their parts |
| `src/three/` | The 3D models, the flying scene and the truck jump |
| `src/lib/fit.ts` | Works out which battery, charger and radio fit each model |
| `src/lib/match.ts` | The match finder |
| `worker/` | Stripe checkout |
| `public/renders/` | Product pictures, made by `npm run render` |
