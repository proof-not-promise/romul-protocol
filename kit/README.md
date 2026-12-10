# Kit

Frontend kit of Romul Protocol without pages: plain modules for reads and writes over the core contracts, the product
factory and the product lens, React hooks over them, and the network, wagmi and AppKit configuration.

To make a page for a product of the product factory on the kit, start with [GUIDE.md](GUIDE.md).

## Install

```
cd kit
npm install
npm run lint
npm run build
```

`npm install` takes the versions of `package-lock.json`. The ABIs of every contract the kit uses are kept in `src/abi/`
with the code, so the kit works without the rest of the repository: `npm run lint`, `npm run build` and
`npm run dev` (`src/App.jsx` with the wallet and network buttons only, at `http://localhost:3200`).

`npm run abi` needs the build of the contracts, `test/build/artifacts.json` (`cd test && npm install && node build.js`).
It writes the ABIs of `RomulToken`, `Marketing`, `Staking`, `Vault`, `Router`, `Lens`, `VaultLens`, `ProductLens`,
`ProductFactory`, `Multisig`, `VestingWallet`, `UniswapV2Pair` and `UniswapV3Adapter` to `src/abi/`; run it after the
contracts change.

## Build variables

| Variable | Meaning |
| --- | --- |
| `VITE_LENS_42161` | `Lens` address on Arbitrum One |
| `VITE_LENS_31337` | `Lens` address on the local chain |
| `VITE_PRODUCT_LENS_42161` | `ProductLens` address on Arbitrum One; without it the reads of the product lens answer `ProductLensNotSet` and everything else works |
| `VITE_PRODUCT_LENS_31337` | The same on the local chain |
| `VITE_APPKIT_PROJECT_ID` | Reown AppKit project id |

Every other address is read from `Lens.core()`, DAI from `Vault.dai()`, and the product factory from
`Lens.core().marketingFactory`; while the marketing contract has no factory, the reads and the write of the factory
answer `ProductFactoryNotSet`.

## Use in an interface

1. Alias `@kit` to `kit/src` and dedupe `react`, `react-dom`, `wagmi`, `viem`, `ethers`, `@tanstack/react-query`,
   `@reown/appkit` and `@reown/appkit-adapter-wagmi` in the bundler, so that the interface and the kit share one copy
   of each.
2. Wrap the interface in `WagmiProvider` with `wagmiConfig` from `@kit/config/wagmi` and `QueryClientProvider` with
   `queryKeyHashFn` from `wagmi/query`, and import `@kit/config/appkit` (see `src/main.jsx`).
3. Without React: `connect(runner, lens, productLens)` from `@kit/core` returns `romul`; `productLens` may be left
   out. Every read takes `romul` first, every write takes `{ romul, signer, onStatus }` first.

`romul` holds `runner`, `core` (the answer of `Lens.core()`), `addresses` and `contracts`:

| Key | `addresses` | `contracts` |
| --- | --- | --- |
| `lens`, `vaultLens` | `Lens`, `VaultLens` | `Lens`, `VaultLens` |
| `productLens` | `ProductLens` or `null` | `ProductLens` or `null` |
| `productFactory` | `ProductFactory` or `null` | `ProductFactory` or `null` |
| `token`, `marketing`, `staking`, `pair`, `router`, `vault` | ROMUL, `Marketing`, root staking, ROMUL/DAI pair, `Router`, `Vault` | The same contracts |
| `keyStaking`, `pairFactory`, `dai` | Key staking of the root, pair factory, DAI | none |

## Hooks: `src/hooks/`

Hooks that read take the connected address themselves where a read needs an account, and stay idle (no request)
until `romul` is connected and the listed arguments are given.

| Hook | Gives | Requests when |
| --- | --- | --- |
| `useNetwork()` | `address`, `isConnected`, `chainId`, `chain`, `walletChainId`, `supported`, `lens`, `productLens` | |
| `useRomul()` | `romul` of the chosen chain over a read-only provider | `lens` of the chain is set |
| `useRead(name, read, args, enabled = true, options = {})` | Any read `read(romul, ...args)` as a query with the key `['romul', chainId, lens, name, ...args]`; `options` go to `useQuery` (`staleTime`, `refetchInterval` and others) | `enabled` |
| `useSigner()` | Signer of the connected wallet | |
| `useSummary()` | `core`, `market`, `system` | always |
| `useAccountView(offset = 0, limit = 20, product)` | `account` of the connected address; `product` is the root staking unless given | connected |
| `useProducts(offset = 0, limit = 20)`, `useProduct(address)` | `products`, `product` | always; `address` |
| `useQuote(tokenIn, tokenOut, amountIn)`, `useEstimate(tokenIn, tokenOut, amountIn)` | `quote`, `estimate` for the connected address, or the zero address without a wallet | all three given |
| `usePositions(product, offset = 0, limit = 20)` | `positions` of the connected address | `product`, connected |
| `usePartner(product)` | `levels` and `claimableOf` of the connected address | `product`, connected |
| `useMarks(product, level, enabled = true)` | `marks` of one level (1 to 20) of the connected address | `enabled`, `product`, `level`, connected |
| `useDownlineCounts(maxDepth = 20, product)` | `downlineCounts` of the connected address; `product` is the root staking unless given | connected |
| `useDownline(product, level, offset = 0, limit = 20, enabled = true)` | `downlineAt` of the connected address: a page of accounts exactly `level` steps below | `enabled`, `product`, `level`, connected |
| `useVault(offset = 0, limit = 20)` | `vaultOf`, `cellsOf`, `receivedOf` of the connected address; `vaultHeld` | connected; `vaultHeld` always |
| `useValueDai(asset, amount)`, `useAccepts(asset)` | `valueDai`, `accepts` | the arguments given |
| `useTokenMeta(token)` | `tokenMeta`, never stale | `token` |
| `useBalance(token)`, `useAllowance(token, spender)` | `balanceOf` and `allowanceOf` of the connected address | the arguments given, connected |
| `useCatalog(extra = [], enabled = true)` | `catalog(romul, extra)`, stale after 5 minutes | `enabled` |
| `useTermRates(product, enabled = true)` | `termRates` | `product`, `enabled` |
| `useAllPositions(product)` | `allPositions` of the connected address | `product`, connected |
| `useLevelSums(product, counts)` | `levelSums` of the connected address; `counts` is the answer of `downlineCounts` | `product`, `counts`, connected |
| `useChainNow()` | `chainNow`, read again every minute | always |
| `useStakingStats(product)` | `stakingStats` | `product` |
| `useProductLensInfo()`, `useProductOf(product)`, `useProductPage(offset = 0, limit = 50)`, `useProductMarket(product)`, `useProductBalances(product)` | The reads of the product lens; `useProductBalances` for the connected address | the product lens is set and the arguments given |
| `useFactory()` | `info` (`factoryInfo`), `limits` (`factoryLimits`), `profiles`, `access` (`factoryAccess` of the connected address) | the factory is set; `access` connected |
| `useSymbolTaken(symbol)`, `useFactoryProducts(offset = 0, limit = 20)`, `useFactoryProduct(token)`, `useProductLocks(token)` | `symbolTaken`, `factoryProducts`, `factoryProductOf`, `productLocks` | the factory is set and the arguments given |
| `useLock(wallet, token)` | `lockOf` | `wallet` |
| `useRouterFees(offset = 0, limit = 50)`, `useFeeFor(tokenIn, tokenOut)` | `routerFees`; `feeFor` of the connected address | always; the tokens given, connected |
| `useSend()` | `run(write, ...args)` and the state of the last write: `status`, `hash`, `receipt` or `error` with the decoded revert; `ready`, `signer`, `romul`; reads are refreshed after it | |
| `useToken(token)` | `approve(spender, amount)`, `signPermit(spender, value, deadline)` | |
| `useStakingWrite(product)` | `open(account, amount, termWeeks, parent)`, `openWithPermit(account, amount, termWeeks, parent, deadline)`, `claim(id)`, `claimMany(ids)`, `fundRewards(amount)` | |
| `useMarketingWrite(product)` | `claim()`, `accrue(account)`, `fundMarketing(amount)` | |
| `useVaultWrite()` | `deposit(asset, amount)`, `credit(asset, accounts, amounts)`, `claim(asset)` | |
| `useSwap()` | `swap`, `swapWithPermit`, `addLiquidity`, `removeLiquidity`, `removeLiquidityWithPermit` with the arguments of the writes below without `w` | |
| `useVesting(wallet)` | `release(token)` | |
| `useFactoryWrite()` | `create(params)` | |
| `useWatch(products = [])` | Reads refreshed on new events of the core contracts, the product factory and the stakings in `products` | `romul` connected |
| `useInvalidate()` | A function that refreshes every read of the chain | |

## Reads: `src/core/read.js`

| Function | Contract and function | Returns |
| --- | --- | --- |
| `core(romul)` | `Lens.core()` | Addresses and constants of the core; the router defaults `defaultFeeBpPartners`, `defaultFeeBpOthers`, `feeRecipient` and `adapter` are among them |
| `market(romul)` | `Lens.market()` | ROMUL/DAI reserves, price, cumulative prices, LP supply |
| `system(romul)` | `Lens.system()` | Registered accounts, partners, total staked, reward budget, obligations, position count |
| `account(romul, who, offset, limit, product)` | `Lens.account(address product, address who, uint256 offset, uint256 limit)`; `product` is the root staking unless given | Fields of `Account` with `totalPositions` |
| `products(romul, offset, limit)` | `Lens.products(uint256 offset, uint256 limit)` | A page of protocol products and their total |
| `product(romul, address)` | Marketing `product(address staking)`, `productToken(address staking)`; `Lens.budgetOf(address product)`; Staking `stakeToken()`, `rewardToken()`, `genesis()`, `maxRateBp()`, `minWeeks()`, `maxWeeks()`, `minAmount()`, `rateTable()`, `multipliers()` | Program terms, reward token, marketing budget and staking constants of one protocol product |
| `quote(romul, tokenIn, tokenOut, amountIn, who)` | `Lens.quote(address tokenIn, address tokenOut, uint256 amountIn, address who)` | `amountOut` and `feeBp` |
| `route(romul, tokenIn, tokenOut)` | Router `romul()`, `dai()`, `adapter()`, `protocolPair(address tokenA, address tokenB)` | The route of the router: `path`, the tokens in order, and `legs`, each with `adapter` and `place` (the adapter or the pair); `null` for the same token or a route through an adapter that is not set |
| `estimate(romul, tokenIn, tokenOut, amountIn, who)` | `quote`, `route`; pair `token0()`, `getReserves()`; ERC-20 `decimals()` | `amountOut`, `feeBp`, `path` and `estimated`: the amount of `Lens.quote` when it is above zero; otherwise the fee once from the input, an adapter leg one to one by decimals, a pair leg by the reserves with 997/1000, and `estimated` set for a route with an adapter leg; `amountOut` is `null` without a route |
| `claimable(romul, product, id)` | Staking `claimable(uint256 id)` | Income of a position accrued and not yet paid |
| `positions(romul, product, who, offset, limit)` | Staking `positionsOf(address account, uint256 offset, uint256 limit)`, `position(uint256 id)`, `claimable(uint256 id)` | A page of positions with their claimable income, and the total |
| `allPositions(romul, product, who)` | `positions` by pages of 50 | Every position of `who` in `product` with its claimable income |
| `levels(romul, who, product)` | Marketing `levelsOf(address account, address staking)`; `Lens.levels(address product, address who)` gives the same rows | Twenty `LevelView` rows, level 1 first |
| `claimableOf(romul, who, product)` | Marketing `claimableOf(address account, address staking)` | Partner income accrued on the twenty levels of the product |
| `downlineCounts(romul, who, maxDepth, product)` | `Lens.downlineCounts(address product, address who, uint8 maxDepth)`; `product` is the root staking unless given | Number of accounts on each level below `who`; the counts do not depend on the product, the product is checked to be one |
| `downlineAt(romul, who, level, offset, limit, product)` | `Lens.downlineAt(address product, address who, uint8 level, uint256 offset, uint256 limit)`; `product` is the root staking unless given | A page of accounts exactly `level` steps below `who`, each with its stake in `product`, positions and direct invitees, and the level's total |
| `downlineStaked(romul, product, who, level, offset, limit)` | `Lens.downlineStaked(address product, address who, uint8 level, uint256 offset, uint256 limit)` | Stake in `product` of a page of the level; pages that cover the level add up to its sum |
| `levelSums(romul, product, who, counts, step)` | `downlineStaked` by pages of `step` (200 unless given) for each level of `counts` | The stake in `product` of each level below `who`, level 1 first |
| `marks(romul, product, who, level)` | `Lens.marks(address product, address who, uint8 level)` | Marked hours of the level's schedule with the drops at each |
| `stakingStats(romul, product)` | `Lens.stakingStats(address product)` | Total staked, reward budget, obligations and position count of `product` |
| `vaultOf(romul, who, offset, limit)` | `VaultLens.vaultOf(address who, uint256 offset, uint256 limit)` | Fields of `VaultView` with `total`: weight share in the common pool |
| `cellsOf(romul, who, offset, limit)` | `VaultLens.cellsOf(address who, uint256 offset, uint256 limit)` | The personal cell by asset, its DAI values, and the total |
| `vaultHeld(romul, offset, limit)` | `VaultLens.vaultHeld(uint256 offset, uint256 limit)` | What the vault holds by asset, its DAI values, and the total |
| `receivedOf(romul, who)` | `VaultLens.receivedOf(address who)` | One field `positionsDai`: principal of the open positions of `who` in the root staking, in DAI at the pair price |
| `valueDai(romul, asset, amount)` | `VaultLens.valueDai(address asset, uint256 amount)` | DAI value of an amount of an asset; zero for an asset it cannot value |
| `accepts(romul, asset)` | Vault `accepts(address asset)` | Whether the vault takes the asset: DAI, ROMUL, the ROMUL/DAI LP and the assets the product factory confirms |
| `routerFees(romul, offset, limit)` | Router `MAX_FEE_BP()`, `defaultFeeBp(bool)` for partners and for the rest, `feeRecipient()`, `feeEntries(uint256 offset, uint256 limit)` | `maxFeeBp`, `defaultFeeBpPartners`, `defaultFeeBpOthers`, `feeRecipient`, `entries` (each `tokenIn`, `tokenOut`, `forPartners`, `bp`) and their `total`; 50 entries unless given |
| `feeBp(romul, tokenIn, tokenOut, forPartners)` | Router `feeBp(address tokenIn, address tokenOut, bool forPartners)` | `isSet` and `bp` of one entry |
| `feeFor(romul, tokenIn, tokenOut, account)` | Router `feeFor(address tokenIn, address tokenOut, address account)` | The fee in bp a swap of `account` pays, without a quote |
| `tokenMeta(romul, token)` | ERC-20 `symbol()`, `decimals()`, kept for the session | `address`, `symbol`, `decimals` as a number |
| `balanceOf(romul, token, who)`, `allowanceOf(romul, token, owner, spender)` | ERC-20 `balanceOf(address)`, `allowance(address, address)` | The amount |
| `chainNow(romul)` | Latest block | Its time in seconds; the base of permit deadlines |
| `rateForTerm(romul, product, termWeeks)`, `multiplierAt(romul, product, week)` | Staking `rateForTerm(uint16 termWeeks)`, `multiplierAt(uint256 week)` | Rate of a term in bp a week; curve value of a week in bp |
| `termRates(romul, product)` | Latest block; Staking `multiplierAt(uint256 week)` for the current week from `genesis`, `rateForTerm(uint16 termWeeks)` for each term from `minWeeks` to `maxWeeks`; `product` is a staking address or an object with `address`, `genesis`, `minWeeks`, `maxWeeks` (a row of `catalog`) | `now`, `multiplier` and `terms`, each with `weeks` and `rateBp` = rate of the term times the multiplier / 10 000, rounded down |
| `resolveParent(romul, self, registered, parent)` | Marketing `isRegistered(address)`, `isPartner(address)` of `parent` | The parent to pass to `open`: `parent` when `self` is not `registered`, `parent` is not `self` and is a registered partner; otherwise the zero address, without a read |
| `catalog(romul, extra)` | With the product lens: `productPage` by pages of 50 and Staking `multipliers()`; without it: `Lens.products(0, 200)` and `product` with `tokenMeta`; the reward token by `tokenMeta` when it differs from the stake token | The root staking and the products of `extra` that are registered, without repeats, in that order; each with the fields of `product`, `stake` and `reward` (`tokenMeta` of the stake and reward tokens), `hasProgram` (a partner share above zero) and `isRoot`; through the product lens also its fields (`pair`, `confirmed`, `week`, `multiplierBp`, `staked` and the rest) |
| `productLensInfo(romul)` | `ProductLens.marketingContract()`, `router()`, `MAX_PAGE()` | The three values |
| `productOf(romul, product)` | `ProductLens.productOf(address product)` | `ProductView`: terms, budgets, token, pair and whether the factory confirms it |
| `productPage(romul, offset, limit)` | `ProductLens.productPage(uint256 offset, uint256 limit)` | `rows` of `ProductView` and `total`; at most 50 rows |
| `productMarket(romul, product)` | `ProductLens.productMarket(address product)` | Pair, other token, reserves, `priceOther`, `priceDai`, LP supply, cumulative prices |
| `productBalances(romul, product, who)` | `ProductLens.productBalances(address product, address who)` | Token and LP balances, allowances of the token to the product and the router, of the LP to the router |
| `factoryInfo(romul)` | ProductFactory `romul()`, `dai()`, `basePair()`, `pairFactory()`, `marketing()`, `rootStaking()`, `vault()`, `treasury()`, `deployer()`, `isOpen()`, `productCount()` | `address` of the factory and those values by name |
| `factoryLimits(romul)` | ProductFactory `MIN_SUPPLY()`, `MAX_SUPPLY()`, `MIN_RATE_BP()`, `MAX_RATE_BP()`, `MAX_LOCKS()`, `MAX_LOCK_YEARS()`, `PROTOCOL_BP()`, `MIN_ENTRY_DAI()`, `MIN_REWARDS_BP()`, `LOAD_BP()`, `CREATOR_K()`, `YEAR()` | The bounds and constants of the creation form by those names |
| `factoryAccess(romul, who)` | ProductFactory `isOpen()`, `isTeam(address)` | `isOpen`, `isTeam` and `canCreate` (either of them) |
| `profile(romul, id)` | ProductFactory `profile(uint8 id)` | `multiplierBp` (the curve, one value a week) and `rateBp` (the default rate) |
| `profiles(romul)` | `profile` from id 0 until it reverts `BadProfile` | Every profile with its `id` |
| `symbolTaken(romul, symbol)`, `isAsset(romul, asset)` | ProductFactory `symbolTaken(string)`, `isAsset(address)` | Whether a product of the factory has the symbol; whether the factory confirms the token or pair |
| `factoryProductCount(romul)`, `factoryProductAt(romul, index)`, `factoryProductOf(romul, token)` | ProductFactory `productCount()`, `productAt(uint256)`, `productOf(address token)` | The number of products; the record `Product` (creator, token, pair, staking, locks, applied rate, budgets, thresholds, `params`) |
| `factoryProducts(romul, offset, limit)` | `productCount()` and `productAt` for each index of the page | `page` of records and `total`, in order of creation |
| `lockOf(romul, wallet, token)` | VestingWallet `owner()`, `start()`, `duration()`, `end()`, `released(address)`, `releasable(address)`; without `token` the variants without an argument | `address`, `token`, `owner`, `start`, `duration`, `end`, `released`, `releasable` |
| `vestedAmount(romul, wallet, token, timestamp)` | VestingWallet `vestedAmount(address token, uint64 timestamp)`, or `vestedAmount(uint64)` without `token` | Amount vested by `timestamp` |
| `productLocks(romul, token)` | `factoryProductOf` and `lockOf` | `treasuryLock` and `tokenLocks` in the product token, `lpLocks` in the LP of its pair |

## Writes: `src/core/write.js`

| Function | Contract and function |
| --- | --- |
| `approve(w, token, spender, amount)` | ERC-20 `approve(address spender, uint256 value)` |
| `signPermit(w, token, spender, value, deadline)` | EIP-2612 permit signature by the signer; no transaction |
| `open(w, product, account, amount, termWeeks, parent)` | Staking `open(address account, uint256 amount, uint16 termWeeks, address parent)` |
| `openWithPermit(w, product, account, amount, termWeeks, parent, deadline)` | Staking `openWithPermit(address account, uint256 amount, uint16 termWeeks, address parent, uint256 deadline, uint8 v, bytes32 r, bytes32 s)`; the module signs the permit for the stake token |
| `claimPosition(w, product, id)` | Staking `claim(uint256 id)` |
| `claimMany(w, product, ids)` | Staking `claimMany(uint256[] ids)` |
| `fundRewards(w, product, amount)` | Staking `fundRewards(uint256 amount)` |
| `claimPartner(w, product)` | Marketing `claim(address staking)` |
| `accrue(w, account, product)` | Marketing `accrue(address account, address staking)` |
| `fundMarketing(w, product, amount)` | Marketing `fundMarketing(address staking, uint256 amount)` |
| `deposit(w, asset, amount)` | Vault `deposit(address asset, uint256 amount)` |
| `credit(w, asset, accounts, amounts)` | Vault `credit(address asset, address[] accounts, uint256[] amounts)` |
| `claimVault(w, asset)` | Vault `claim(address asset)` |
| `swap(w, tokenIn, tokenOut, amountIn, minOut, to, deadline)` | Router `swapExactTokens(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address to, uint256 deadline)` |
| `swapWithPermit(w, tokenIn, tokenOut, amountIn, minOut, to, deadline)` | Router `swapExactTokensWithPermit(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address to, uint256 deadline, uint8 v, bytes32 r, bytes32 s)`; the module signs the permit for `tokenIn` |
| `addLiquidity(w, tokenA, tokenB, amountADesired, amountBDesired, amountAMin, amountBMin, to, deadline)` | Router `addLiquidity(address tokenA, address tokenB, uint256 amountADesired, uint256 amountBDesired, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline)` |
| `removeLiquidity(w, tokenA, tokenB, liquidity, amountAMin, amountBMin, to, deadline)` | Router `removeLiquidity(address tokenA, address tokenB, uint256 liquidity, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline)` |
| `removeLiquidityWithPermit(w, tokenA, tokenB, liquidity, amountAMin, amountBMin, to, deadline)` | Router `removeLiquidityWithPermit(address tokenA, address tokenB, uint256 liquidity, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline, uint8 v, bytes32 r, bytes32 s)`; the module signs the permit for the LP token of the pair |
| `release(w, wallet, token)` | VestingWallet `release(address token)`, or `release()` without a token |
| `createProduct(w, params)` | ProductFactory `create(Params p)`; `params` is an object with the fields of `Params` (`name`, `symbol`, `supply`, `minAmount`, `romulAmount`, `profile`, `rateBp`, `pairBp`, `handBp`, `locks`, `shareBp`, `keyRomul`, `thresholds`, `lpBurnBp`, `lpLocks`, `startChain`; a lock is `recipient`, `bp`, `termYears`). The factory has no permit form: the caller approves the factory for `romulAmount` of ROMUL first with `approve` |

`createdProduct(romul, receipt)` reads `ProductCreated` of the factory from the receipt of `createProduct`: `creator`,
`token`, `pair` and `staking`, or `null`.

Every write goes through `send`: status `signing`, `pending`, `confirmed` or `failed`; the gas limit is the estimate plus
20%; a revert is decoded by name and arguments from the ABIs of `src/abi/`, the errors of the product factory and the
product lens included (`decodeError(error)` gives `name`, `args`, `data`, `message`; a failed write throws `TxError`
with it in `revert`).

`watch(romul, onEvents, products)` reads, on every new block, the logs of the ROMUL token, `Marketing`, the root
staking, `Vault`, `Router`, the ROMUL/DAI pair, the product factory when it is set, and the stakings listed in
`products` (staking addresses the interface passes; without the list the products are not followed), and passes them
decoded: `address`, `name`, `args`, `blockNumber`, `transactionHash`. It returns the function that stops it.

## Layout

- `src/abi/` ABIs of the contracts, written by `npm run abi`
- `src/core/` plain modules: `connect`, the read and write functions, `send`, `watch`, revert decoding
- `src/hooks/` React hooks over `src/core/`
- `src/config/` networks, wagmi, AppKit
- `src/main.jsx`, `src/App.jsx` providers and the wallet and network buttons
- `scripts/abi.js` ABIs from the build of `test/`
- `examples/` example pages on the kit: `examples/product/` one page of a product of the factory, run by `npm run example`

## Check

`npm run lint`.
