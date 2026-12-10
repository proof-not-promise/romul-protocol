# UniswapV3Adapter

Source: `contracts/periphery/UniswapV3Adapter.sol` · Compiler: solc 0.8.24, EVM Shanghai · Base: OpenZeppelin 5.0.2 `SafeERC20` (library)

## Purpose

Swaps DAI with USDT or with USDC in one Uniswap V3 pool each, through `exactInputSingle` of a SwapRouter02. It spends
the input that is already at its own address and sends the output straight to the given recipient. It has no owner, no
settings and no storage.

Role: periphery.

## Frozen at creation

| Name | Type | Meaning | Value at deployment |
| --- | --- | --- | --- |
| swapRouter | `address` immutable (constructor argument, non-zero) | Uniswap V3 SwapRouter02 called with `exactInputSingle` | at deployment, see manifest |
| dai | `address` immutable (constructor argument, non-zero) | One side of every supported swap | at deployment, see manifest |
| usdt | `address` immutable (constructor argument, non-zero) | Supported other side | at deployment, see manifest |
| usdc | `address` immutable (constructor argument, non-zero) | Supported other side | at deployment, see manifest |
| usdtPoolFee | `uint24` immutable (constructor argument, not checked) | Fee tier of the DAI/USDT pool | at deployment, see manifest |
| usdcPoolFee | `uint24` immutable (constructor argument, not checked) | Fee tier of the DAI/USDC pool | at deployment, see manifest |
| sqrtPriceLimitX96 | hard-coded | `0` in every `exactInputSingle` call | In code |

The constructor reverts with `ZeroAddress` when `swapRouter_`, `dai_`, `usdt_` or `usdc_` is the zero address.

## Mutable state

none. Each `swap` sets the allowance of the adapter's `tokenIn` toward `swapRouter` to `amountIn` (state of the token).

## Write functions

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `swap(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address to)` | `0xd5bcb9b5` | anyone | The other side is `tokenOut` when `tokenIn == dai`, `tokenIn` when `tokenOut == dai`; pool fee `usdtPoolFee` when it is `usdt`, `usdcPoolFee` when it is `usdc`. Approves `amountIn` of `tokenIn` to `swapRouter` (`forceApprove`), calls `exactInputSingle(tokenIn, tokenOut, poolFee, to, amountIn, minOut, 0)` and returns its `amountOut`. The input is taken from the adapter's own balance | none of its own | In order: `Unsupported` (the pair of tokens is not DAI with USDT or DAI with USDC); `BadRecipient(to)` (`to` is `address(1)` or `address(2)`, or `to` is the adapter itself and a static call of `adapter()` on the caller does not return exactly 32 bytes equal to this adapter); `SafeERC20FailedOperation`, `AddressEmptyCode`, `FailedInnerCall` or the token's own revert on `approve`; reverts of `swapRouter` (for example when the output is below `minOut`, or the adapter holds less than `amountIn`); `PartialFill(spent, amountIn)` (the adapter's balance of `tokenIn` fell by other than `amountIn`) |

## Read functions

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `swapRouter()`<br>`dai()`<br>`usdt()`<br>`usdc()` | `0xc31c9c07`<br>`0xf4b9fa75`<br>`0x2f48ab7d`<br>`0x3e413bee` | `address` each | Immutables |
| `usdtPoolFee()`<br>`usdcPoolFee()` | `0x674e43e7`<br>`0xcdad4fae` | `uint24` each | Immutables |

## Events

none.

## Errors

| Error | Condition |
| --- | --- |
| `ZeroAddress()` | Constructor: `swapRouter_`, `dai_`, `usdt_` or `usdc_` is zero |
| `Unsupported()` | `swap` with a token pair other than DAI/USDT or DAI/USDC in either direction |
| `BadRecipient(address to)` | `swap` with `to` equal to `address(1)` or `address(2)`, or equal to the adapter when the caller's `adapter()` is not this adapter |
| `PartialFill(uint256 spent, uint256 amountIn)` | `swap`: the decrease of the adapter's `tokenIn` balance is not `amountIn` |
| `SafeERC20FailedOperation(address token)` | `forceApprove`: the first `approve(swapRouter, amountIn)` failed, and then `approve(swapRouter, 0)` or the repeated `approve(swapRouter, amountIn)` returned `false` |
| `AddressEmptyCode(address target)` | `forceApprove`: one of those two repeated calls returned no data and the token address has no code |
| `FailedInnerCall()` | `forceApprove`: one of those two repeated calls reverted without revert data |
| `AddressInsufficientBalance(address account)` | Not reachable: the token calls of `SafeERC20` send no ether |

## Rights

none: no owner and no privileged function. `swap` is open to any caller and spends whatever balance of `tokenIn` the
adapter holds at that moment.

## Interactions

Calls:
- SwapRouter02 (`swapRouter`): `exactInputSingle`.
- `tokenIn`: `balanceOf`, `approve`.
- The caller: static call of `adapter()` when `to` is the adapter.

Called by:
- Router: in an external leg the router first sends the input to `Router.adapter()` and then calls `swap` on it, with
  `to` set to the next pool, to the adapter itself for the next external leg, or to the final recipient.
- Any account.

## How to verify

1. `swapRouter()`, `dai()`, `usdt()`, `usdc()`, `usdtPoolFee()`, `usdcPoolFee()`: equal to the manifest.
2. `Router.adapter()` equals this adapter's address, and `Router.dai()` equals `dai()`.
3. `IERC20(dai()).balanceOf(adapter)`, `IERC20(usdt()).balanceOf(adapter)`, `IERC20(usdc()).balanceOf(adapter)`: 0
   between transactions, unless tokens were sent to it by a plain transfer or by a `swap` whose caller names this
   adapter in `adapter()` and sets `to` to the adapter.
4. The runtime ABI has no owner, setter or event.
