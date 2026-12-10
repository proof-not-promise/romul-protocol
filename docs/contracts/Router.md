# Router

Source: `contracts/periphery/Router.sol` · Compiler: solc 0.8.24, EVM Shanghai · Base: OpenZeppelin 5.0.2 `SafeERC20` (library)

## Purpose

Swaps an exact input amount through the protocol pairs and an external adapter, and adds or removes liquidity of the
protocol pairs. A protocol pair is the base ROMUL/DAI pair or a pair of the pair factory that the product factory
confirms with `isAsset`. Tokens go from the caller straight to the first pool, between pools straight to the next
one, and from the last pool straight to the recipient; the router keeps no balance. A swap fee in basis points is taken
from the input and sent to the fee recipient.

The owner sets only the swap fees, the fee recipient and the adapter.

Role: periphery.

## Frozen at creation

| Name | Type | Meaning | Value at deployment |
| --- | --- | --- | --- |
| owner | `address` immutable (constructor argument, non-zero) | May call the five setting functions | at deployment, see manifest |
| factory | `address` immutable (constructor argument, non-zero) | UniswapV2Factory asked `getPair` | at deployment, see manifest |
| marketing | `address` immutable (constructor argument, non-zero) | Marketing contract asked `factory()` and `isPartner` | at deployment, see manifest |
| basePair | `address` immutable (constructor argument) | Must be non-zero and equal to `factory.getPair(token0, token1)` of its own tokens | at deployment, see manifest |
| romul | `address` immutable (constructor argument) | Must be `token0` or `token1` of `basePair` | at deployment, see manifest |
| dai | `address` immutable (derived) | The token of `basePair` that is not `romul` | Derived from `basePair` |
| feeRecipient | `address` (constructor argument, non-zero) | Initial fee recipient; changeable | at deployment, see manifest |
| MAX_FEE_BP | `uint16` public constant | `100` basis points, upper bound of every fee | In code |
| BP | `uint256` private constant | `10_000` | In code |
| FACTORY_GAS | `uint256` private constant | `30_000`, gas given to the `isAsset` static call | In code |
| Pair leg formula | hard-coded | `out = input * 997 * reserveOut / (reserveIn * 1000 + input * 997)` | In code |

Constructor reverts, in order: `ZeroAddress` (`owner_`, `factory_`, `marketing_` or `feeRecipient_` is zero);
`NotBasePair` (`basePair_` is zero); `NotBasePair` (`factory_.getPair(token0, token1)` of `basePair_` is not
`basePair_`); `NotRomul` (`romul_` is neither token of `basePair_`). `adapter` starts as the zero address and both
default fees start at 0.

## Mutable state

| State | Who changes it | Direction |
| --- | --- | --- |
| `feeRecipient` | owner, by `setFeeRecipient` | Freely, never the zero address |
| `adapter` | owner, by `setAdapter` | Freely, any address including zero |
| `defaultFeeBp[forPartners]` | owner, by `setDefaultFee` | Freely, 0 to 100 bp |
| Fee of (`tokenIn`, `tokenOut`, `forPartners`) (read by `feeBp`) | owner, by `setFee` and `clearFee` | Freely, 0 to 100 bp, or unset |
| Fee entry list (read by `feeEntries`) | owner, by `setFee` and `clearFee` | `setFee` appends a new entry or updates the bp of the existing one; `clearFee` removes the entry by moving the last entry into its place |

## Write functions

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `swapExactTokens(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address to, uint256 deadline)` | `0x243a8c09` | anyone | `fee = amountIn * feeFor(tokenIn, tokenOut, caller) / 10_000`; `amountIn - fee` of `tokenIn` pulled from the caller to the first pool of the route; `fee` pulled from the caller to `feeRecipient` when non-zero; the route is run (see below); returns `amountOut`, the growth of `to`'s balance of `tokenOut` | `Swapped` | In order: `Expired` (`block.timestamp > deadline`); `ZeroAmount` (`amountIn` 0); `ZeroAddress` (`to` zero); `IdenticalTokens`; `AdapterNotSet` (the route needs the adapter and `adapter` is zero); `BadRecipient(to)` (`to` is the router, the adapter or any pool of the route); `SafeERC20FailedOperation`, `AddressEmptyCode`, `FailedInnerCall` or the token's own revert on the transfers; `ZeroAmount` (a pair leg computes 0 output); reverts of a pair or of the adapter; `InsufficientOutput(amountOut, minOut)` |
| `swapExactTokensWithPermit(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address to, uint256 deadline, uint8 v, bytes32 r, bytes32 s)` | `0x76058fca` | anyone | First calls `tokenIn.permit(caller, router, amountIn, deadline, v, r, s)` and ignores a revert of `permit`. If `tokenIn` has no code, the call reverts with no revert data before the swap; then the same as `swapExactTokens` | `Swapped` (and the token's `Approval` when the permit succeeds) | A revert with no data (`tokenIn` has no code); then as `swapExactTokens` |
| `addLiquidity(address tokenA, address tokenB, uint256 amountADesired, uint256 amountBDesired, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline)` | `0xe8e33700` | anyone | Amounts: when both reserves are 0, the desired amounts with no minimum check; otherwise `amountBOptimal = amountADesired * reserveB / reserveA`, used with `amountADesired` if not above `amountBDesired`, else `amountAOptimal = amountBDesired * reserveA / reserveB` used with `amountBDesired`. Both amounts pulled from the caller to the pair, then `pair.mint(to)` | `LiquidityAdded` | In order: `Expired`; `ZeroAddress` (`to` zero); `NotProtocolPair` (`protocolPair(tokenA, tokenB)` is zero); `BadRecipient(to)` (`to` is the router or the pair); `ZeroAmount` (the amount being quoted is 0 while reserves are non-zero); `InsufficientAmountB(amountBOptimal, amountBMin)` or `InsufficientAmountA(amountAOptimal, amountAMin)`; `SafeERC20FailedOperation`, `AddressEmptyCode`, `FailedInnerCall` or the token's own revert; pair reverts (`UniswapV2: INSUFFICIENT_LIQUIDITY_MINTED`, `UniswapV2: LOCKED`, `UniswapV2: OVERFLOW`, panic 0x11) |
| `removeLiquidity(address tokenA, address tokenB, uint256 liquidity, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline)` | `0xbaa2abde` | anyone | `liquidity` LP tokens pulled from the caller to the pair, then `pair.burn(to)` sends both tokens to `to` | `LiquidityRemoved` | In order: `Expired`; `ZeroAddress` (`to` zero); `NotProtocolPair`; `BadRecipient(to)` (`to` is the router or the pair); LP `transferFrom` failure (panic 0x11 of the pair for short allowance or balance); pair reverts (`UniswapV2: INSUFFICIENT_LIQUIDITY_BURNED`, `UniswapV2: TRANSFER_FAILED`, `UniswapV2: LOCKED`); `InsufficientAmountA(amountA, amountAMin)`; `InsufficientAmountB(amountB, amountBMin)` |
| `removeLiquidityWithPermit(address tokenA, address tokenB, uint256 liquidity, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline, uint8 v, bytes32 r, bytes32 s)` | `0x325d8779` | anyone | Looks up the pair, calls `pair.permit(caller, router, liquidity, deadline, v, r, s)` and ignores a failure, then the same as `removeLiquidity` | `LiquidityRemoved` (and the pair's `Approval` when the permit succeeds) | `NotProtocolPair` first, then as `removeLiquidity` |
| `setFee(address tokenIn, address tokenOut, bool forPartners, uint16 bp)` | `0x0d2aa086` | owner | Sets the fee of the triple to `bp`; adds or updates its entry in the fee list | none | `NotOwner`; `FeeTooHigh(bp)` (`bp > 100`) |
| `clearFee(address tokenIn, address tokenOut, bool forPartners)` | `0x069ca487` | owner | Unsets the fee of the triple and removes its entry; nothing else when it was not set | none | `NotOwner` |
| `setDefaultFee(bool forPartners, uint16 bp)` | `0x23ef59b5` | owner | `defaultFeeBp[forPartners] = bp` | none | `NotOwner`; `FeeTooHigh(bp)` (`bp > 100`) |
| `setFeeRecipient(address recipient)` | `0xe74b981b` | owner | `feeRecipient = recipient` | none | `NotOwner`; `ZeroAddress` |
| `setAdapter(address adapter_)` | `0xab1da79c` | owner | `adapter = adapter_`; no check of the value | none | `NotOwner` |

Route of a swap. Each token gets a level: DAI (`dai`), ROMUL (`romul`), PRODUCT (`protocolPair(token, romul)` is
non-zero), EXTERNAL (any other token). The levels stand in the order EXTERNAL, DAI, ROMUL, PRODUCT. The path goes from
the level of `tokenIn` to the level of `tokenOut` through `dai` and `romul` for the levels between them; two tokens of
the same level go through `dai` (both EXTERNAL) or `romul` (both PRODUCT). A leg with an EXTERNAL token as its input
token or output token goes through `adapter`; a leg from or to a PRODUCT token uses that token's pair with `romul`;
the DAI to ROMUL leg uses `basePair`. A pair leg sends `out` computed with the formula above from
`input = pair balance - reserve` and calls `pair.swap`. An adapter leg calls
`adapter.swap(tokenIn, tokenOut, amount, minOut or 0, next)`, with `minOut` only on the last leg. The final check is
on the balance of `to`.

## Read functions

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `MAX_FEE_BP()` | `0x6eb3abe0` | `uint16` | `100` |
| `owner()`<br>`factory()`<br>`marketing()`<br>`basePair()`<br>`romul()`<br>`dai()` | `0x8da5cb5b`<br>`0xc45a0155`<br>`0x2d3e474a`<br>`0x5930919b`<br>`0xf66fdc64`<br>`0xf4b9fa75` | `address` each | Immutables |
| `feeRecipient()` | `0x46904840` | `address` | |
| `adapter()` | `0x03eadcfc` | `address` | Zero means swaps that need an external leg revert with `AdapterNotSet` |
| `defaultFeeBp(bool forPartners)` | `0xbdf48057` | `uint16` | Fee in bp used when no fee is set for the triple |
| `feeBp(address tokenIn, address tokenOut, bool forPartners)` | `0x030e21cf` | `bool isSet`, `uint16 bp` | `(false, 0)` when not set |
| `feeFor(address tokenIn, address tokenOut, address account)` | `0x0ed1d600` | `uint16` | Uses `forPartners = Marketing.isPartner(account)`; the set fee of the triple, else `defaultFeeBp[forPartners]` |
| `feeEntries(uint256 offset, uint256 limit)` | `0x7ea72d25` | `(address tokenIn, address tokenOut, bool forPartners, uint16 bp)[] page`, `uint256 total` | Set fees; `page` has `min(limit, total - offset)` items, empty when `offset >= total`; order changes on `clearFee` |
| `protocolPair(address tokenA, address tokenB)` | `0xf3914b89` | `address pair` | `factory.getPair(tokenA, tokenB)`; returned as is when zero or `basePair`; otherwise zero when `Marketing.factory()` is zero, else the pair only if a static call of `isAsset(pair)` on that factory with 30,000 gas succeeds and returns exactly 32 bytes equal to 1, otherwise zero |

## Events

| Signature | Emitted when | Fields |
| --- | --- | --- |
| `Swapped(address indexed sender, address indexed tokenIn, address indexed tokenOut, uint256 amountIn, uint256 fee, uint256 amountOut, address to)` | `swapExactTokens`, `swapExactTokensWithPermit` | Caller, input token, output token, input amount including the fee, fee, amount received by `to`, recipient |
| `LiquidityAdded(address indexed pair, address indexed to, uint256 amountA, uint256 amountB, uint256 liquidity)` | `addLiquidity` | Pair, LP recipient, amounts of `tokenA` and `tokenB` sent, LP minted |
| `LiquidityRemoved(address indexed pair, address indexed to, uint256 liquidity, uint256 amountA, uint256 amountB)` | `removeLiquidity`, `removeLiquidityWithPermit` | Pair, token recipient, LP burned, amounts of `tokenA` and `tokenB` received |

## Errors

| Error | Condition |
| --- | --- |
| `NotOwner()` | A setting function called by other than `owner` |
| `ZeroAddress()` | Constructor: `owner_`, `factory_`, `marketing_` or `feeRecipient_` is zero; `setFeeRecipient(0)`; a swap or liquidity call with `to` zero |
| `NotBasePair()` | Constructor: `basePair_` is zero, or `factory_.getPair(token0, token1)` is not `basePair_` |
| `NotRomul()` | Constructor: `romul_` is not a token of `basePair_` |
| `IdenticalTokens()` | Swap with `tokenIn == tokenOut` |
| `FeeTooHigh(uint16 bp)` | `setFee` or `setDefaultFee` with `bp > 100` |
| `Expired()` | Swap or liquidity call with `block.timestamp > deadline` |
| `ZeroAmount()` | Swap with `amountIn` 0; a pair leg computes 0 output; `addLiquidity` quotes an amount of 0 against non-zero reserves |
| `AdapterNotSet()` | The route has an external leg and `adapter` is zero |
| `InsufficientOutput(uint256 amountOut, uint256 minOut)` | Swap: growth of `to`'s balance of `tokenOut` is below `minOut` |
| `BadRecipient(address to)` | Swap: `to` is the router, the adapter or a pool of the route; liquidity: `to` is the router or the pair |
| `NotProtocolPair()` | Liquidity call: `protocolPair(tokenA, tokenB)` is zero |
| `InsufficientAmountA(uint256 amountA, uint256 amountAMin)` | `addLiquidity`: `amountAOptimal < amountAMin`; remove: `amountA < amountAMin` |
| `InsufficientAmountB(uint256 amountB, uint256 amountBMin)` | `addLiquidity`: `amountBOptimal < amountBMin`; remove: `amountB < amountBMin` |
| `SafeERC20FailedOperation(address token)` | A token `transferFrom` returned `false` |
| `AddressEmptyCode(address target)` | A token call returned no data and the token address has no code |
| `FailedInnerCall()` | A token call reverted without revert data |
| `AddressInsufficientBalance(address account)` | Not reachable: the token calls of `SafeERC20` send no ether |

## Rights

owner (immutable; no function changes or gives it up):
- may set a fee per (`tokenIn`, `tokenOut`, `forPartners`) and the two default fees, each 0 to 100 bp;
- may set `feeRecipient` (non-zero) and `adapter` (any address; zero turns external legs off).

The owner cannot move tokens, change `factory`, `marketing`, `basePair`, `romul`, `dai`, which pairs count as protocol
pairs, or the pair leg formula. The router only pulls tokens from the caller of the current call. The adapter set by
the owner receives the input of every external leg; the `minOut` check on the balance of `to` applies to every route.
Tokens sent to the router by a plain transfer stay there: no function moves them.

## Interactions

Calls:
- UniswapV2Factory (`factory`): `getPair`.
- UniswapV2Pair: `token0`, `token1` (constructor and amounts), `getReserves`, `mint`, `burn`, `swap`, `permit`, and as
  an ERC-20 `transferFrom`.
- Marketing: `factory()` (in `protocolPair`), `isPartner(account)` (in `feeFor`).
- Product factory (`Marketing.factory()`): `isAsset(pair)`, static call with 30,000 gas.
- Adapter (`IRouterAdapter`): `swap(tokenIn, tokenOut, amountIn, minOut, to)`.
- ERC-20 tokens: `transferFrom`, `balanceOf`, `permit`.

Called by:
- Accounts: swaps and liquidity.
- UniswapV3Adapter: static call of `adapter()` on its caller.
- Lens: `owner`, `feeRecipient`, `adapter`, `defaultFeeBp`, `feeFor`, `romul`, `dai`, `protocolPair`.
- ProductLens: `romul`, `dai`, `basePair`, `protocolPair`.

## How to verify

The router address is returned by `core()` of the lens, whose address is in the manifest. The attestation script does
not check the router: these steps are done by hand or by an agent.

1. `owner()`, `factory()`, `marketing()`, `basePair()`, `romul()`: equal to the manifest; `dai()` is the token of
   `basePair()` (`token0()` or `token1()`) that is not `romul()`.
2. `UniswapV2Factory(factory()).getPair(romul(), dai())` equals `basePair()`; `protocolPair(romul(), dai())` equals
   `basePair()`.
3. `MAX_FEE_BP()`: `100`. `defaultFeeBp(true)` and `defaultFeeBp(false)`: each at most `100`.
4. `feeEntries(0, total)`: every `bp` at most `100`; for each entry `feeBp(tokenIn, tokenOut, forPartners)` returns
   `(true, bp)`.
5. `feeRecipient()`: non-zero; the treasury sets it (`docs/TRUST.md`). `adapter()`: zero or the adapter the treasury set.
6. For a product token: `protocolPair(token, romul())` equals the pair recorded by the product factory.
7. The runtime ABI has no function that changes `owner` and none that transfers tokens held by the router.
