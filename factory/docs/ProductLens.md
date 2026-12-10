# ProductLens

Source: `factory/contracts/ProductLens.sol` · Compiler: solc 0.8.24, EVM Shanghai

## Purpose

Read-only views over the products registered in `Marketing`: the terms and budgets of a product staking, the market
of its pair, and the balances and allowances of one account. Every product of `Marketing` is answered, whether or not
`ProductFactory` made it; the field `confirmed` tells whether the product factory marks the stake token as its asset.
The contract stores nothing after construction and has no write function.

Role: periphery.

## Frozen at creation

| Name | Type | Meaning | Value at deployment |
| --- | --- | --- | --- |
| marketingContract | `address` immutable (constructor argument) | `Marketing` that lists products and their budgets | At deployment, see manifest |
| router | `address` immutable (constructor argument) | `Router` that gives `romul`, `dai`, `basePair` and `protocolPair` | At deployment |
| MAX_PAGE | `uint256` constant | `50`; upper limit of `limit` in `productPage` | In code |
| FACTORY_GAS | `uint256` private constant | `30_000`; gas limit of the `isAsset` call to the product factory | In code |

The constructor checks neither argument.

## Mutable state

none. The contract has no storage variables.

## Write functions

none.

## Read functions

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `MAX_PAGE()` | `0x69fc09b9` | `uint256` | `50` |
| `marketingContract()` | `0x7a06f9db` | `address` | Immutable |
| `router()` | `0xf887ea40` | `address` | Immutable |
| `productOf(address product)` | `0x9199607b` | `ProductView` | `product` is a staking address; `NotProduct` if `Marketing.product(product)` returns `isProduct = false` |
| `productPage(uint256 offset, uint256 limit)` | `0x8893cea8` | `ProductView[] rows`, `uint256 total` | `limit` above 50 is cut to 50; `Marketing.products(offset, limit)` gives the page and `total`; one `ProductView` per staking of the page; an `offset` not below `total` gives an empty page |
| `productMarket(address product)` | `0x099481d2` | `ProductMarket` | `NotProduct` if not a product; when the stake token has no pair (see below), only `pair = 0` is returned and all other fields are 0 |
| `productBalances(address product, address who)` | `0x0816b509` | `ProductBalances` | `NotProduct` if not a product; LP fields are 0 when the stake token has no pair |

Pair of a stake token (`_pairOf`): `Router.basePair()` when the stake token is ROMUL (`Router.romul()`), else
`Router.protocolPair(stakeToken, romul)`, which returns 0 when the pair factory has no pair, and also returns 0 for a pair other than the base pair unless
`isAsset(pair)` on the product factory of the router's `Marketing` returns `true`.

Fields of `ProductView` (`productOf`, `productPage`):

- `staking`: the product address. `stakeToken`, `rewardToken`: `IStaking` reads.
- `name`, `symbol`, `decimals`, `totalSupply`: ERC-20 metadata reads of the stake token.
- `pair`: pair of the stake token, as above.
- `confirmed`: `false` when `Marketing.factory()` is 0; else `true` only when a `staticcall` with 30,000 gas of
  `isAsset(stakeToken)` on it succeeds and returns exactly 32 bytes equal to 1.
- `keyStaking`, `shareBp`, `depthThreshold`: from `Marketing.product(product)`.
- `genesis`, `rates` (`rateTable()`), `maxRateBp`, `minWeeks`, `maxWeeks`, `minAmount`: `IStaking` reads.
- `week`: `(block.timestamp - genesis) / 1 weeks`; `multiplierBp`: `multiplierAt(week)`.
- `staked` (`totalStaked()`), `rewardBudget`, `obligations`: `IStaking` reads.
- `budget`, `reserved`, `paid`: `Marketing.budgetOf(product)`.

Fields of `ProductMarket` (`productMarket`):

- `pair`: pair of the stake token, as above.
- `otherToken`: `Router.dai()` when the stake token is ROMUL, else ROMUL.
- `reserveToken`, `reserveOther`: reserves of the pair, ordered by `token0()`; `blockTimestampLast` from
  `getReserves()`.
- `priceOther`: `reserveOther * 1e18 / reserveToken`, 0 when `reserveToken` is 0.
- `priceDai`: when `otherToken` is ROMUL, `priceOther * reserveDai / reserveRomul` with the reserves of
  `Router.basePair()` (0 when `reserveRomul` is 0); else `priceOther`.
- `lpTotalSupply`, `price0CumulativeLast`, `price1CumulativeLast`: reads of the pair.

Fields of `ProductBalances` (`productBalances`):

- `tokenBalance`: stake token `balanceOf(who)`.
- `tokenAllowanceStaking`: stake token `allowance(who, product)`.
- `tokenAllowanceRouter`: stake token `allowance(who, router)`.
- `lpBalance`, `lpAllowanceRouter`: pair `balanceOf(who)` and `allowance(who, router)`; 0 when there is no pair.

## Events

none.

## Errors

| Error | Condition |
| --- | --- |
| `NotProduct()` | `productOf`, `productPage` (for each staking of the page), `productMarket`, `productBalances`: `Marketing.product(product)` returns `isProduct = false` |

Reverts of called contracts pass through unchanged, except the `isAsset` call of `confirmed`, whose failure gives
`false`.

## Rights

none: no owner and no privileged function.

## Interactions

Calls made by the lens (all `view`):

- `Marketing`: `product`, `products`, `factory`, `budgetOf`.
- Product staking (`IStaking`): `stakeToken`, `rewardToken`, `genesis`, `rateTable`, `maxRateBp`, `minWeeks`,
  `maxWeeks`, `minAmount`, `multiplierAt`, `totalStaked`, `rewardBudget`, `obligations`.
- Stake token: `name`, `symbol`, `decimals`, `totalSupply`, `balanceOf`, `allowance`.
- `Router`: `romul`, `dai`, `basePair`, `protocolPair`.
- Pairs (`IUniswapV2Pair`): `getReserves`, `token0`, `totalSupply`, `price0CumulativeLast`, `price1CumulativeLast`,
  `balanceOf`, `allowance`; `getReserves` and `token0` of the base pair for `priceDai`.
- Product factory (`Marketing.factory()`): `isAsset` by `staticcall` with 30,000 gas.

No contract of the protocol calls the lens.

## How to verify

1. `marketingContract()` equals the manifest; `router()` is the router of the deployment; `MAX_PAGE()` is 50.
2. `productPage(0, 50)` returns `total` equal to the second value of `Marketing.products(0, 0)`, and its rows in the
   order of `Marketing.products`.
3. For a product `s`: `productOf(s).stakeToken` equals `IStaking(s).stakeToken()`, `productOf(s).budget` equals the
   first value of `Marketing.budgetOf(s)`, and `productOf(s).confirmed` equals
   `ProductFactory(Marketing.factory()).isAsset(stakeToken)`.
4. For a product made by `ProductFactory`: `productMarket(r.staking).pair` equals `r.pair` of
   `ProductFactory.productOf(r.token)`, and `reserveToken`, `reserveOther` equal the pair reserves.
5. `productOf(a)` for an address `a` that is not a product reverts `NotProduct`.
