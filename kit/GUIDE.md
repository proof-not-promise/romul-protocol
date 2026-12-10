# Guide: a page for your product on the kit

For a developer who has created a product through the product factory (`factory/`) and now makes a frontend for
it. The guide says what to take and in what order; the exact signatures and return values are in the reference
[README.md](README.md):

- [Install](README.md#install) and [Build variables](README.md#build-variables)
- [Use in an interface](README.md#use-in-an-interface): alias, providers, `romul`
- [Hooks](README.md#hooks-srchooks), [Reads](README.md#reads-srccorereadjs),
  [Writes](README.md#writes-srccorewritejs)
- [Layout](README.md#layout) and [Check](README.md#check)

## 1. What the kit does and what is yours

The kit takes on:

| Part | Where |
| --- | --- |
| Wallet | Reown AppKit and wagmi configured for the networks of the kit: `@kit/config/appkit`, `@kit/config/wagmi`; the `<appkit-button />` element |
| Network | `CHAINS` of `@kit/config/chains`: Arbitrum One (42161) and `Local` (31337, `http://127.0.0.1:8545`); `useNetwork()` gives the chosen chain, its `Lens` and `ProductLens` and whether the wallet is on a supported network |
| Addresses | One build variable per network, the `Lens` address; every other address comes from `Lens.core()` through `connect` (`useRomul()`); the product lens has its own variable |
| Reads | Functions of `@kit/core` and hooks of `@kit/hooks` over them, cached by React Query and refreshed after each write and on new events (`useWatch`) |
| Writes | Functions of `@kit/core` that sign through the connected wallet with a gas estimate and report the status `signing`, `pending`, `confirmed` or `failed` (`useSend` and the write hooks) |
| Refusals | A reverted call or write is decoded by name and arguments from the ABIs of the kit: `decodeError(error)`; a failed write carries it in `error.revert` |

Yours: the pages, the texts, the design, and which of the reads and writes to call.

## 2. Taking the kit into your project

Checked layout: a Vite and React project with a copy of `kit/src` at `kit/src` inside it.

1. Copy the folder `kit/src` of this repository into your project. It holds the ABIs, so it needs nothing else from
   the repository.
2. Install in your project the `dependencies` of `kit/package.json` (`@reown/appkit`, `@reown/appkit-adapter-wagmi`,
   `@tanstack/react-query`, `ethers`, `react`, `react-dom`, `viem`, `wagmi`) at the same versions, and `vite` with
   `@vitejs/plugin-react` from its `devDependencies`. Copying `kit/package-lock.json` as your lock file keeps the
   versions the kit was checked with; then `npm install`.
3. In `vite.config.js`, alias `@kit` to the copy and dedupe the shared packages, so that your code and the kit use
   one copy of each:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@kit': fileURLToPath(new URL('./kit/src', import.meta.url)) },
    dedupe: ['react', 'react-dom', 'wagmi', 'viem', 'ethers', '@tanstack/react-query', '@reown/appkit', '@reown/appkit-adapter-wagmi']
  },
  optimizeDeps: {
    include: ['wagmi', 'viem', '@reown/appkit', '@reown/appkit-adapter-wagmi']
  }
})
```

4. Wrap the page in the providers and import the AppKit configuration once (`examples/product/src/main.jsx`):

```jsx
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryKeyHashFn: hashFn,
      retry: false,
      staleTime: 30_000,
      refetchOnWindowFocus: false
    }
  }
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </WagmiProvider>
  </React.StrictMode>
)
```

   with `wagmiConfig` from `@kit/config/wagmi`, `hashFn` from `wagmi/query` and `import '@kit/config/appkit'`.
5. Set the build variables in `.env.local` of your project: `VITE_LENS_<chain id>` and `VITE_PRODUCT_LENS_<chain id>`
   for each network you serve, `VITE_APPKIT_PROJECT_ID`, and your own variable for the product (the example uses
   `VITE_PRODUCT_STAKING`). The full list is in [Build variables](README.md#build-variables).

With this layout `npx vite` serves the page and `npx vite build` builds it. Without React, `connect` and the plain
functions of `@kit/core` work alone: see [Use in an interface](README.md#use-in-an-interface).

## 3. Showing your product

A product of the factory is addressed by its staking contract. The factory gives it as `staking` of the event
`ProductCreated` and of the record `productOf(token)` (`useFactoryProduct(token)`, `createdProduct(romul, receipt)`).
Everything below takes that address, `PRODUCT` in the example.

| Step | Hook or function | What the page shows or does |
| --- | --- | --- |
| Product and terms | `useProductOf(PRODUCT)` (`ProductView` of the product lens) | Name, symbol, decimals, least amount, `minWeeks` to `maxWeeks`, the rate table, the current week and its curve value, staked, reward budget, obligations, the partner shares and budget |
| Reward token | `useTokenMeta(view.rewardToken)` | Symbol and decimals of the income |
| Rate of a term | `useTermRates(PRODUCT)` | The rate in bp a week of each term at the current curve value: the rate a position opened now gets |
| Balance | `useProductBalances(PRODUCT)` | `tokenBalance` of the connected address |
| Account | `useAccountView(0, 1, PRODUCT)` | `isRegistered`, `isPartner`, `depth`, `partnerPaid` of the connected address in the product |
| Parent | `resolveParent(romul, address, account.isRegistered, parent)` | The parent to pass to the opening: the partner of the link for a new address, otherwise the zero address |
| Opening | `useStakingWrite(PRODUCT).openWithPermit(address, amount, termWeeks, parent, deadline)` | One permit signature and one transaction; `deadline` from `useChainNow()` |
| Positions | `usePositions(PRODUCT, 0, 20)` | `rows` (`id`, `amount`, `termWeeks`, `rateBp`, `start`, `returned`, `claimable`) and `total` |
| Claim | `useStakingWrite(PRODUCT).claim(id)` | Pays the income of the position and, once the term is over, returns the principal |
| Refresh | `useWatch([PRODUCT])` | Reads refreshed on new events of the product staking |

The opening of the example:

```jsx
const submit = async (event) => {
  event.preventDefault()
  const parent = await resolveParent(romul, address, account.isRegistered, parentInLink)
  const receipt = await staking.openWithPermit(address, value, term, parent, BigInt(now + 3600)).catch(() => null)
  if (receipt) setAmount('')
}
```

The write hooks give `status` and `error`; a refused write shows its decoded name, for example
`Refused: ERC20InsufficientBalance` for an amount above the balance. The reference lists the other ways to open
(`approve` with `useToken(token)` and then `open`) in [Writes](README.md#writes-srccorewritejs).

## 4. The example

`kit/examples/product/` is one page of one product: the wallet button, the terms, the amount and term form, the
opening, the list of positions with their claim, and the partner block. It uses only the hooks and functions of the
kit; the product is set in one place, `src/product.js`, from `VITE_PRODUCT_STAKING`. Its files are listed in
[examples/product/README.md](examples/product/README.md).

Run it from `kit/`:

```
npm run example
```

It serves the page at `http://localhost:3300` with the alias `@kit` to `kit/src` (`examples/product/vite.config.js`;
`npm run example -- --port <port>` takes another port). `npx vite build --config examples/product/vite.config.js`
builds it to `examples/product/dist`.

To make it yours: set `VITE_PRODUCT_STAKING` and the addresses in `examples/product/.env.local`, replace the styles of
`index.html` and the markup and texts of `src/App.jsx`, and, when the page moves out of `kit/`, set the path of `@kit`
as in section 2.

## 5. The partner program of the product

The creator turns the program on in the factory with non-zero `shareBp` (`factory/docs/RULES.md`, Partner program).
The page sees it in `view.shareBp` of `useProductOf` (any share above zero), or `hasProgram` of a `catalog` row.

| Read | Gives |
| --- | --- |
| `useAccountView(0, 1, PRODUCT)` | `isPartner`, `depth` (open levels), `partnerPaid`, `partnerClaimable` |
| `usePartner(PRODUCT)` | `levels` (twenty rows: `rate`, `claimable`, `open`, `opensAt`, `expected`, `settledAt` in seconds) and `claimableOf` |
| `useDownlineCounts(20, PRODUCT)`, `useDownline(PRODUCT, level)`, `useLevelSums(PRODUCT, counts)` | The accounts below the address by level and their stake |
| `useMarketingWrite(PRODUCT).claim()` | Pays the partner income of the product |

Rule of the interface: the partner blocks are shown only to an address whose `isPartner` is true. To every other
address they are not shown at all: no empty block, no placeholder, no hint. In the example the block is a separate
component rendered only under that condition, so its reads run only for a partner:

```jsx
function PartnerGate({ view }) {
  const { data: account } = useAccountView(0, 1, PRODUCT)
  if (!hasProgram(view) || !account?.isPartner) return null
  return <Partner view={view} account={account} />
}
```

A partner shares a link with `?parent=<address>`; a new address that opens its first position through it passes that
address as `parent` (see `resolveParent`), joins under the partner and gets the partner flag itself.

## 6. What is required and what is not

Required: the configuration (`@kit/config/wagmi`, `@kit/config/appkit`), the `Lens` address of each network, and the
reads and writes of section 3. The example also needs the `ProductLens` address, because it reads the product with
`useProductOf`.

Not required, take them only when the page needs them:

| Part | Hooks |
| --- | --- |
| Swap | `useQuote`, `useEstimate`, `useRouterFees`, `useFeeFor`, `useSwap` |
| Vault | `useVault`, `useValueDai`, `useAccepts`, `useVaultWrite` |
| Statistics | `useSummary`, `useProducts`, `useStakingStats`, `useCatalog` |
| Factory | `useFactory`, `useSymbolTaken`, `useFactoryProducts`, `useFactoryProduct`, `useProductLocks`, `useLock`, `useFactoryWrite`, `useVesting` |

Keep `kit/src` whole: a hook makes requests only when a page calls it, so the parts you do not call cost nothing at
run time.

## 7. Before Arbitrum One

`npm run lint` checks the example with the kit. For Arbitrum One, set `VITE_LENS_42161`, `VITE_PRODUCT_LENS_42161`,
`VITE_APPKIT_PROJECT_ID` and the staking address of your product, then build.
