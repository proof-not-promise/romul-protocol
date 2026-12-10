# Product page example

One page for one product of the product factory, made only of the hooks and functions of the kit: the wallet button,
the terms of the product, a form with the amount and the term, the opening of a position, the list of positions of the
connected address with their claim, and the partner block, shown only to an address with the partner flag. How to take
the kit into your own project and what each part of the page reads is in [../../GUIDE.md](../../GUIDE.md).

## Files

| File | What it is |
| --- | --- |
| `src/product.js` | The one place of the product: `PRODUCT` is the staking address of the product from `VITE_PRODUCT_STAKING` |
| `src/App.jsx` | The page |
| `src/main.jsx` | Providers: `WagmiProvider` with `wagmiConfig` of the kit, `QueryClientProvider`, AppKit of the kit |
| `index.html` | The page shell and its styles |
| `vite.config.js` | The alias `@kit` to `kit/src`, dedupe, port 3300 |
| `.eslintrc.cjs` | Node environment for `vite.config.js`; the rest is linted by the rules of the kit |

## Build variables

Read from `.env.local` in this folder.

| Variable | Meaning |
| --- | --- |
| `VITE_PRODUCT_STAKING` | Staking address of the product: `staking` of the `ProductCreated` event of the factory, or `staking` of the factory record `productOf(token)` |
| `VITE_LENS_42161`, `VITE_LENS_31337` | `Lens` address of the network |
| `VITE_PRODUCT_LENS_42161`, `VITE_PRODUCT_LENS_31337` | `ProductLens` address of the network; the page reads the product through it |
| `VITE_APPKIT_PROJECT_ID` | Reown AppKit project id |

## Run

From `kit/`, after `npm install`:

```
npm run example
```

The page is at `http://localhost:3300`.

## What to change

- `VITE_PRODUCT_STAKING` (or `src/product.js`): your product.
- `index.html` and the markup of `src/App.jsx`: your design and texts.
- `vite.config.js`: the path of `@kit` when the page lives outside `kit/`.

The reads, the writes and the decoding of refusals stay in the kit; the page only calls them.
