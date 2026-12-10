# Lens

Source: `contracts/periphery/Lens.sol` · Compiler: solc 0.8.24, EVM Shanghai

## Purpose

Read-only aggregator: each function collects values from Marketing, a product staking contract, the base pair, Router
and Vault into one answer. It stores nothing after the constructor and has no write function. The constructor deploys
one VaultLens with the same staking, marketing, pair and vault addresses.

Role: periphery.

## Frozen at creation

| Name | Type | Meaning | Value at deployment |
| --- | --- | --- | --- |
| token | `address` immutable (constructor argument) | Token whose `totalSupply` and balances the lens reads | at deployment, see manifest |
| marketingContract | `address` immutable (constructor argument) | Marketing contract | at deployment, see manifest |
| staking | `address` immutable (constructor argument) | Staking contract used by `core` and `system` | at deployment, see manifest |
| pair | `address` immutable (constructor argument) | Pair read by `core` and `market` | at deployment, see manifest |
| router | `address` immutable (constructor argument) | Router read by `core` and `quote` | at deployment |
| vault | `address` immutable (constructor argument) | Vault | at deployment |
| vaultLens | `VaultLens` immutable | Deployed by the constructor with `(staking_, marketing_, pair_, vault_)` | Created at deployment |
| BP | `uint256` private constant | `10_000` | In code |
| LEVELS | `uint256` private constant | `20` | In code |

No constructor argument is checked.

## Mutable state

none.

## Write functions

none.

## Read functions

"Product" below is a staking contract registered in Marketing; functions marked "checks product" revert with
`NotProduct` when `Marketing.product(product)` returns `isProduct = false`. Any revert of a called contract is passed
through.

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `token()`<br>`marketingContract()`<br>`staking()`<br>`pair()`<br>`router()`<br>`vault()`<br>`vaultLens()` | `0xfc0c546a`<br>`0x7a06f9db`<br>`0x4cf088d9`<br>`0xa8aa1b31`<br>`0xf887ea40`<br>`0xfbfa77cf`<br>`0x2ba727fb` | `address` each | Immutables |
| `core()` | `0xf2f4eb26` | `Core c` | The seven addresses above; `token.totalSupply()`; Marketing `creator`, `factory`, `isSealed`, `partnerCount`; from `Marketing.product(staking)`: `keyStaking`, `shareBp[20]`, `depthThreshold[20]`; from `staking`: `genesis`, `maxRateBp`, `minWeeks`, `maxWeeks`, `minAmount`, `rateTable()` as `rates`, `multipliers()`; `pair` `token0`, `token1`, `factory`; Router `owner`, `feeRecipient`, `adapter`, `defaultFeeBp(true)`, `defaultFeeBp(false)`; Vault `start`, `isSealed` |
| `account(address product, address who, uint256 offset, uint256 limit)` | `0xded8749a` | `Account a`, `uint256 totalPositions` | Checks product. `isRegistered`, `parent`, `isPartner` from Marketing; `balance` = `token.balanceOf(who)` (the lens token, not the product's stake token); `staked` = `product.stakedOf(who)`; `key` = `keyStaking.stakedOf(who)`; `depth`: 0 for a non-partner, else the count of levels from level 1 on while `shareBp[depth] > 0` and `key >= depthThreshold[depth]`, at most 20; `positions`: a page of `product.positionsOf(who, offset, limit)` with `position(id)` and `claimable(id)` each; `vaultWeight` = `Vault.weightOf(who)`; `children` = `Marketing.childCount(who)`; `partnerPaid` = `Marketing.partnerPaidOf(who, product)`; `partnerClaimable` = `Marketing.claimableOf(who, product)` |
| `market()` | `0x80f55605` | `Market m` | From `pair`: `otherToken` (the token that is not `token`), `reserveToken`, `reserveOther`, `blockTimestampLast`, `price = reserveOther * 1e18 / reserveToken` (0 when `reserveToken` is 0; raw units), `price0CumulativeLast`, `price1CumulativeLast`, `lpTotalSupply` |
| `stakingStats(address product)` | `0xceb0ca31` | `StakingStats s` | Checks product. `totalStaked`, `rewardBudget`, `obligations`, `positionCount` of `product` |
| `system()` | `0x95bf75fd` | `System s` | `registeredCount` and `partnerCount` of Marketing; `totalStaked`, `rewardBudget`, `obligations`, `positionCount` of `staking` only |
| `downlineCounts(address product, address who, uint8 maxDepth)` | `0x93902c25` | `uint256[] counts` | Checks product. `maxDepth` capped at 20; `counts[level - 1] = Marketing.downlineCount(who, level)` for levels 1 to `maxDepth`; the counts do not depend on `product` |
| `downlineAt(address product, address who, uint8 level, uint256 offset, uint256 limit)` | `0x5311da56` | `(address account, uint256 staked, uint256 positions, uint256 children)[] rows`, `uint256 total` | Checks product. A page of `Marketing.downlineOf(who, level, offset, limit)`; per member: `product.stakedOf`, the number of its positions in `product`, `Marketing.childCount` |
| `downlineStaked(address product, address who, uint8 level, uint256 offset, uint256 limit)` | `0x6595dd5b` | `uint256` | Checks product. Sum of `product.stakedOf` over the same page |
| `levels(address product, address who)` | `0x501dc709` | `(uint256 rate, uint256 claimable, bool open, uint256 opensAt, uint256 expected, uint256 settledAt)[20]` | Checks product. `Marketing.levelsOf(who, product)` |
| `marks(address product, address who, uint8 level)` | `0x70fd6a11` | `uint256[] markHours`, `uint256[] drops` | Checks product. `Marketing.marksOf(who, product, level)` |
| `budgetOf(address product)` | `0x7865e71f` | `uint256 budget`, `uint256 reserved`, `uint256 paid` | `Marketing.budgetOf(product)`; does not check product (all 0 for an unknown address) |
| `products(uint256 offset, uint256 limit)` | `0xa590fbdb` | `address[] page`, `uint256 total` | `Marketing.products(offset, limit)` |
| `quote(address tokenIn, address tokenOut, uint256 amountIn, address who)` | `0xba89214b` | `uint256 amountOut`, `uint16 feeBp` | `feeBp = Router.feeFor(tokenIn, tokenOut, who)`. Path built like the Router route for DAI, ROMUL and product tokens; when either token is external (neither `Router.dai()`, `Router.romul()` nor a token with `Router.protocolPair(token, romul)`) or `tokenIn == tokenOut`, returns `(0, feeBp)`. Otherwise `amountIn - amountIn * feeBp / 10_000` run through each pair with `out = in * 997 * reserveOut / (reserveIn * 1000 + in * 997)` on current reserves |

## Events

none.

## Errors

| Error | Condition |
| --- | --- |
| `NotProduct()` | `account`, `stakingStats`, `downlineCounts`, `downlineAt`, `downlineStaked`, `levels`, `marks`: `Marketing.product(product)` returns `isProduct = false` |

## Rights

none: no owner, no privileged function, no state.

## Interactions

Calls (all view):
- Marketing: `creator`, `factory`, `isSealed`, `partnerCount`, `registeredCount`, `product`, `isRegistered`,
  `parentOf`, `isPartner`, `childCount`, `partnerPaidOf`, `claimableOf`, `downlineCount`, `downlineOf`, `levelsOf`,
  `marksOf`, `budgetOf`, `products`.
- Staking (`staking` and any product): `genesis`, `maxRateBp`, `minWeeks`, `maxWeeks`, `minAmount`, `rateTable`,
  `multipliers`, `stakedOf`, `positionsOf`, `position`, `claimable`, `totalStaked`, `rewardBudget`, `obligations`,
  `positionCount`.
- UniswapV2Pair: `getReserves`, `token0`, `token1`, `factory`, `price0CumulativeLast`, `price1CumulativeLast`,
  `totalSupply`.
- Router: `owner`, `feeRecipient`, `adapter`, `defaultFeeBp`, `feeFor`, `romul`, `dai`, `protocolPair`.
- Vault: `start`, `isSealed`, `weightOf`.
- `token`: `totalSupply`, `balanceOf`.
- Creates VaultLens in the constructor.

Called by: off-chain readers; no contract of the repository calls it.

## How to verify

1. `token()`, `marketingContract()`, `staking()`, `pair()`: equal to the manifest; `router()` and `vault()`: the router
   and the vault of the deployment.
2. `vaultLens()`: a VaultLens whose `staking()`, `marketingContract()`, `pair()`, `vault()` equal the four values of
   this lens, created in the deployment transaction of the lens.
3. `core()`: each field equals the direct read named in the table above in the same block.
4. `account(product, who, 0, n)`: `staked`, `key`, `vaultWeight` equal `product.stakedOf(who)`,
   `keyStaking.stakedOf(who)`, `Vault.weightOf(who)`.
5. `quote(dai, romul, x, who)`: equals the output of `Router.swapExactTokens(dai, romul, x, ...)` sent by `who` in the same
   state, when the balances of `basePair` equal its reserves.
6. The runtime ABI has no non-view function.
