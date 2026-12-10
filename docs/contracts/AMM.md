# AMM

Source: `contracts/amm/UniswapV2Factory.sol`, `contracts/amm/UniswapV2ERC20.sol`, `contracts/amm/UniswapV2Pair.sol` (with `contracts/amm/libraries/` and `contracts/amm/interfaces/`) · Compiler: solc 0.8.24, EVM Shanghai

## Purpose

Uniswap V2 core (`UniswapV2Factory`, `UniswapV2ERC20`, `UniswapV2Pair`, libraries `Math`, `SafeMath`, `UQ112x112`,
the interfaces) with these differences from the original source:

- Compiler: `pragma solidity 0.8.24` in every file instead of `=0.5.16` (contracts, libraries) and `>=0.5.0`
  (interfaces); an SPDX line `GPL-3.0-or-later` added; comments removed.
- LP token `name` is `Romul LP` and `symbol` is `ROMUL-LP` instead of `Uniswap V2` and `UNI-V2`, so
  `DOMAIN_SEPARATOR` is built from `Romul LP`.
- Syntax changes for 0.8: constructors without `public`; `chainid()` instead of `chainid` in the assembly of the
  `UniswapV2ERC20` constructor; `type(uint).max` instead of `uint(-1)` in `transferFrom`; `type(uint112).max` instead
  of `uint112(-1)` in `_update` of the pair.
- `_update` of the pair computes the elapsed time and adds to `price0CumulativeLast` and `price1CumulativeLast` inside
  an `unchecked` block. All other arithmetic is checked by the compiler, so an overflow or underflow in `SafeMath.add`,
  `sub` or `mul` reverts with panic `0x11` before the `ds-math-add-overflow`, `ds-math-sub-underflow` or
  `ds-math-mul-overflow` message can be produced.
- `UniswapV2Pair` inherits `UniswapV2ERC20` only (the original also lists `IUniswapV2Pair`). The events `Approval` and
  `Transfer` are declared only in `IUniswapV2ERC20`, and `PairCreated` only in `IUniswapV2Factory` (the original also
  declares them in the contracts).
- The pair creation code differs from the original, so the CREATE2 address of a pair for the same factory and tokens
  differs from the address computed with the original init code hash.

Role: AMM.

## Frozen at creation

### UniswapV2Factory

| Name | Type | Meaning | Value at deployment |
| --- | --- | --- | --- |
| `_feeToSetter` | `address` (constructor argument) | Initial `feeToSetter`; changeable | at deployment, see manifest |
| Pair code and salt | hard-coded | `type(UniswapV2Pair).creationCode` deployed with CREATE2, salt `keccak256(abi.encodePacked(token0, token1))` | In code |

### UniswapV2ERC20

| Name | Type | Meaning | Value at deployment |
| --- | --- | --- | --- |
| name, symbol, decimals | constants | `Romul LP`, `ROMUL-LP`, `18` | In code |
| PERMIT_TYPEHASH | `bytes32` constant | `0x6e71edae12b1b97f4d1f60370fef10105fa2faae0126114a169c64845d6126c9` | In code |
| DOMAIN_SEPARATOR | `bytes32` storage, written once in the constructor | EIP-712 domain: name `Romul LP`, version `1`, chain id at creation, the contract address | Chain id and address at deployment |

### UniswapV2Pair

| Name | Type | Meaning | Value at deployment |
| --- | --- | --- | --- |
| factory | `address` storage, written in the constructor | `msg.sender` of the constructor (the factory); no function changes it | The factory |
| token0, token1 | `address` storage | Written by `initialize`, which only the factory may call; the factory calls it once, in `createPair`, with `token0 < token1` | At pair creation |
| MINIMUM_LIQUIDITY | `uint256` constant | `1000` LP units minted to the zero address on the first mint | In code |
| Swap fee | hard-coded | 3/1000 of each input amount, in the `K` check of `swap` | In code |
| Protocol fee | hard-coded | When `feeTo` is non-zero and `kLast` is non-zero, LP `totalSupply * (rootK - rootKLast) / (rootK * 5 + rootKLast)` minted to `feeTo` on `mint` and `burn` when `rootK > rootKLast` | In code |

## Mutable state

### UniswapV2Factory

| State | Who changes it | Direction |
| --- | --- | --- |
| `feeTo` | `feeToSetter`, by `setFeeTo` | Freely, any address including zero |
| `feeToSetter` | `feeToSetter`, by `setFeeToSetter` | Freely, any address including zero |
| `getPair`, `allPairs` | anyone, by `createPair` | Append only; an entry is never changed |

### UniswapV2ERC20

| State | Who changes it | Direction |
| --- | --- | --- |
| `balanceOf`, `totalSupply` | holders by `transfer` and `transferFrom`; the pair by mint and burn | Freely |
| `allowance` | owners by `approve`, signers through `permit`, spenders by `transferFrom` | Freely; an allowance equal to `type(uint256).max` is not decreased by `transferFrom` |
| `nonces` | `permit` | Only up, by one per accepted permit |

### UniswapV2Pair

| State | Who changes it | Direction |
| --- | --- | --- |
| Reserves and `blockTimestampLast` (read by `getReserves`) | `mint`, `burn`, `swap`, `sync` | Freely; reserves set to the token balances of the pair |
| `price0CumulativeLast`, `price1CumulativeLast` | the same calls, when time has passed and both previous reserves are non-zero | Only up, modulo 2^256 (unchecked) |
| `kLast` | `mint`, `burn` | Set to `reserve0 * reserve1` after the call when `feeTo` is non-zero; set to 0 when `feeTo` is zero and `kLast` was non-zero |

## Write functions

### UniswapV2Factory

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `createPair(address tokenA, address tokenB)` | `0xc9c65396` | anyone | Sorts the tokens, deploys a pair with CREATE2, calls `initialize(token0, token1)`, records `getPair` in both directions, appends to `allPairs`; returns the pair | `PairCreated` | `UniswapV2: IDENTICAL_ADDRESSES`; `UniswapV2: ZERO_ADDRESS` (`token0` is zero); `UniswapV2: PAIR_EXISTS` |
| `setFeeTo(address _feeTo)` | `0xf46901ed` | `feeToSetter` | `feeTo = _feeTo` | none | `UniswapV2: FORBIDDEN` |
| `setFeeToSetter(address _feeToSetter)` | `0xa2e74af6` | `feeToSetter` | `feeToSetter = _feeToSetter` | none | `UniswapV2: FORBIDDEN` |

### UniswapV2ERC20

Listed once here; `UniswapV2Pair` has the same functions.

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `approve(address spender, uint256 value)` | `0x095ea7b3` | anyone | `allowance[caller][spender] = value`; returns `true` | `Approval` | none |
| `transfer(address to, uint256 value)` | `0xa9059cbb` | anyone | Moves `value` from the caller to `to` (the zero address included); returns `true` | `Transfer` | panic `0x11` (balance below `value`) |
| `transferFrom(address from, address to, uint256 value)` | `0x23b872dd` | anyone | Decreases `allowance[from][caller]` by `value` unless it is `type(uint256).max`; moves `value` from `from` to `to`; returns `true` | `Transfer` | panic `0x11` (allowance or balance below `value`) |
| `permit(address owner, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s)` | `0xd505accf` | anyone holding a signature of `owner` | Uses `nonces[owner]` and increments it; sets `allowance[owner][spender] = value` | `Approval` | `UniswapV2: EXPIRED` (`deadline < block.timestamp`); `UniswapV2: INVALID_SIGNATURE` (recovered address zero or not `owner`) |

### UniswapV2Pair

All functions below except `initialize` run under the pair's lock and revert with `UniswapV2: LOCKED` when entered
again during the same call.

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `initialize(address _token0, address _token1)` | `0x485cc955` | `factory` | `token0 = _token0`, `token1 = _token1` | none | `UniswapV2: FORBIDDEN` |
| `mint(address to)` | `0x6a627842` | anyone | `amount0`, `amount1` = token balances minus reserves; protocol fee minted first; first mint: `liquidity = sqrt(amount0 * amount1) - 1000` and 1000 LP to the zero address; later: `min(amount0 * totalSupply / reserve0, amount1 * totalSupply / reserve1)`; `liquidity` LP to `to`; reserves updated | `Transfer` (each mint), `Sync`, `Mint` | panic `0x11` (a balance below its reserve, or first mint with `sqrt` below 1000); `UniswapV2: INSUFFICIENT_LIQUIDITY_MINTED`; `UniswapV2: OVERFLOW` (a balance above `type(uint112).max`) |
| `burn(address to)` | `0x89afcb44` | anyone | Burns the LP held by the pair itself; protocol fee minted first; sends `liquidity * balance / totalSupply` of each token to `to`; reserves updated | `Transfer`, `Sync`, `Burn` | panic `0x12` (`totalSupply` is 0); `UniswapV2: INSUFFICIENT_LIQUIDITY_BURNED` (an amount is 0); `UniswapV2: TRANSFER_FAILED`; `UniswapV2: OVERFLOW` |
| `swap(uint256 amount0Out, uint256 amount1Out, address to, bytes data)` | `0x022c0d9f` | anyone | Sends the out amounts to `to`; calls `to.uniswapV2Call(caller, amount0Out, amount1Out, data)` when `data` is not empty; in amounts = balances above `reserve - out`; requires `(balance0 * 1000 - amount0In * 3) * (balance1 * 1000 - amount1In * 3) >= reserve0 * reserve1 * 1000^2`; reserves updated | `Sync`, `Swap` | In order: `UniswapV2: INSUFFICIENT_OUTPUT_AMOUNT` (both outs 0); `UniswapV2: INSUFFICIENT_LIQUIDITY` (an out not below its reserve); `UniswapV2: INVALID_TO` (`to` is `token0` or `token1`); `UniswapV2: TRANSFER_FAILED`; reverts of `uniswapV2Call`; `UniswapV2: INSUFFICIENT_INPUT_AMOUNT`; `UniswapV2: K`; `UniswapV2: OVERFLOW` |
| `skim(address to)` | `0xbc25cf77` | anyone | Sends `balance - reserve` of each token to `to` | none | panic `0x11` (a balance below its reserve); `UniswapV2: TRANSFER_FAILED` |
| `sync()` | `0xfff6cae9` | anyone | Sets the reserves to the token balances | `Sync` | `UniswapV2: OVERFLOW` |

## Read functions

### UniswapV2Factory

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `feeTo()` | `0x017e7e58` | `address` | Receiver of the protocol fee; zero turns it off |
| `feeToSetter()` | `0x094b7415` | `address` | |
| `getPair(address tokenA, address tokenB)` | `0xe6a43905` | `address` | Pair of the two tokens in either order; zero if none |
| `allPairs(uint256 index)` | `0x1e3dd18b` | `address` | Pairs in order of creation |
| `allPairsLength()` | `0x574f2ba3` | `uint256` | |

### UniswapV2ERC20

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `name()`<br>`symbol()`<br>`decimals()` | `0x06fdde03`<br>`0x95d89b41`<br>`0x313ce567` | `string`, `string`, `uint8` | `Romul LP`, `ROMUL-LP`, `18` |
| `totalSupply()`<br>`balanceOf(address owner)`<br>`allowance(address owner, address spender)` | `0x18160ddd`<br>`0x70a08231`<br>`0xdd62ed3e` | `uint256` each | LP units with 18 decimals |
| `DOMAIN_SEPARATOR()` | `0x3644e515` | `bytes32` | Fixed at creation |
| `PERMIT_TYPEHASH()` | `0x30adf81f` | `bytes32` | `0x6e71edae12b1b97f4d1f60370fef10105fa2faae0126114a169c64845d6126c9` |
| `nonces(address owner)` | `0x7ecebe00` | `uint256` | Next nonce a `permit` of `owner` must be signed with |

### UniswapV2Pair

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `MINIMUM_LIQUIDITY()` | `0xba9a7a56` | `uint256` | `1000` |
| `factory()`<br>`token0()`<br>`token1()` | `0xc45a0155`<br>`0x0dfe1681`<br>`0xd21220a7` | `address` each | |
| `getReserves()` | `0x0902f1ac` | `uint112 _reserve0`, `uint112 _reserve1`, `uint32 _blockTimestampLast` | `_blockTimestampLast` is `block.timestamp % 2^32` of the last update |
| `price0CumulativeLast()`<br>`price1CumulativeLast()` | `0x5909c0d5`<br>`0x5a3d5493` | `uint256` each | Sums of `reserve1 / reserve0` and `reserve0 / reserve1` in UQ112x112 times seconds elapsed |
| `kLast()` | `0x7464fc3d` | `uint256` | `reserve0 * reserve1` after the last mint or burn while the protocol fee was on |

## Events

### UniswapV2Factory

| Signature | Emitted when | Fields |
| --- | --- | --- |
| `PairCreated(address indexed token0, address indexed token1, address pair, uint256)` | `createPair` | Sorted tokens, pair, and an unnamed field: `allPairs.length` after the append |

### UniswapV2ERC20

| Signature | Emitted when | Fields |
| --- | --- | --- |
| `Approval(address indexed owner, address indexed spender, uint256 value)` | `approve`, `permit` | Owner, spender, new allowance |
| `Transfer(address indexed from, address indexed to, uint256 value)` | `transfer`, `transferFrom`; mint (`from` zero) and burn (`to` zero) of the pair | Sender, receiver, amount |

### UniswapV2Pair

| Signature | Emitted when | Fields |
| --- | --- | --- |
| `Mint(address indexed sender, uint256 amount0, uint256 amount1)` | `mint` | Caller, token amounts added |
| `Burn(address indexed sender, uint256 amount0, uint256 amount1, address indexed to)` | `burn` | Caller, token amounts sent, receiver |
| `Swap(address indexed sender, uint256 amount0In, uint256 amount1In, uint256 amount0Out, uint256 amount1Out, address indexed to)` | `swap` | Caller, in amounts, out amounts, receiver |
| `Sync(uint112 reserve0, uint112 reserve1)` | Every reserve update: `mint`, `burn`, `swap`, `sync` | New reserves |

## Errors

The three contracts have no custom errors in their ABI. They revert with the strings below and, for checked
arithmetic, with panic `0x11` (overflow or underflow) or `0x12` (division by zero).

### UniswapV2Factory

| Error | Condition |
| --- | --- |
| UniswapV2: IDENTICAL_ADDRESSES | `createPair` with `tokenA == tokenB` |
| UniswapV2: ZERO_ADDRESS | `createPair`: the smaller address is zero |
| UniswapV2: PAIR_EXISTS | `createPair`: `getPair[token0][token1]` already set |
| UniswapV2: FORBIDDEN | `setFeeTo` or `setFeeToSetter` called by other than `feeToSetter` |

### UniswapV2ERC20

| Error | Condition |
| --- | --- |
| UniswapV2: EXPIRED | `permit` with `deadline < block.timestamp` |
| UniswapV2: INVALID_SIGNATURE | `permit`: `ecrecover` returns zero or an address other than `owner` |
| panic 0x11 | `transfer` or `transferFrom` above the balance, `transferFrom` above a finite allowance |

### UniswapV2Pair

| Error | Condition |
| --- | --- |
| UniswapV2: LOCKED | Re-entry into `mint`, `burn`, `swap`, `skim` or `sync` during one of them |
| UniswapV2: FORBIDDEN | `initialize` called by other than `factory` |
| UniswapV2: OVERFLOW | A new reserve above `type(uint112).max` |
| UniswapV2: INSUFFICIENT_LIQUIDITY_MINTED | `mint` computes 0 liquidity |
| UniswapV2: INSUFFICIENT_LIQUIDITY_BURNED | `burn` computes 0 for a token |
| UniswapV2: INSUFFICIENT_OUTPUT_AMOUNT | `swap` with both out amounts 0 |
| UniswapV2: INSUFFICIENT_LIQUIDITY | `swap`: an out amount not below its reserve |
| UniswapV2: INVALID_TO | `swap` to `token0` or `token1` |
| UniswapV2: INSUFFICIENT_INPUT_AMOUNT | `swap`: no input arrived |
| UniswapV2: K | `swap`: the fee-adjusted product of balances is below `reserve0 * reserve1 * 1000^2` |
| UniswapV2: TRANSFER_FAILED | A token `transfer` failed or returned `false` |
| panic 0x11 | First `mint` with `sqrt(amount0 * amount1)` below 1000; a token balance below its reserve in `mint` or `skim` |
| panic 0x12 | `burn` while `totalSupply` is 0 |

## Rights

- `feeToSetter` of the factory: `setFeeTo` (turns the protocol fee on or off and chooses its receiver) and
  `setFeeToSetter` (hands the role over; setting zero gives it up for good). It cannot touch reserves, balances or
  existing pairs other than through `feeTo`, which only receives the LP minted by the protocol fee formula.
- `factory` of a pair: `initialize`; the factory code calls it only in `createPair`.
- No owner, pause or withdrawal function in any of the three contracts.

## Interactions

Calls:
- UniswapV2Factory: deploys `UniswapV2Pair` (CREATE2) and calls `initialize`.
- UniswapV2Pair: `token0` and `token1` (`balanceOf`, `transfer`), `factory.feeTo()`, `to.uniswapV2Call(...)` in
  `swap` when `data` is not empty.

Called by:
- Router: factory `getPair`; pair `token0`, `token1`, `getReserves`, `mint`, `burn`, `swap`, `permit`, `transferFrom`.
- ProductFactory: factory `getPair`, `createPair`; base pair `token0` (constructor), `getReserves` (entry check); product
  pair `totalSupply`, `mint`, LP `transfer`.
- Vault: factory `getPair`.
- Lens: pair `getReserves`, `token0`, `token1`, `factory`, `totalSupply`, `price0CumulativeLast`,
  `price1CumulativeLast`.
- VaultLens: factory `getPair`; pair `getReserves`, `token0`, `token1`, `totalSupply`.
- ProductLens: pair `getReserves`, `token0`, `totalSupply`, `price0CumulativeLast`, `price1CumulativeLast`,
  `balanceOf`, `allowance`.

## How to verify

1. Factory: `feeTo()` and `feeToSetter()` equal the manifest; for each `i < allPairsLength()`, the pair `p = allPairs(i)`
   has `getPair(p.token0(), p.token1()) == p` and `p.factory()` equal to the factory.
2. Pair: `token0() < token1()`; `name()`, `symbol()`, `decimals()`: `Romul LP`, `ROMUL-LP`, `18`;
   `MINIMUM_LIQUIDITY()`: `1000`; `PERMIT_TYPEHASH()` as above.
3. `DOMAIN_SEPARATOR()` equals
   `keccak256(abi.encode(keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"), keccak256("Romul LP"), keccak256("1"), chainId, pair))`.
4. Code: with the build of `test/build.js`, `keccak256` of the pair creation code is
   `0xcbac230057df01b33ebf8e74a388d65467e978aff923193d426c88de95995cce`; every pair address equals
   `CREATE2(factory, keccak256(abi.encodePacked(token0, token1)), that hash)`, and its runtime code hash is
   `0xc479e78499e12e66d169fb9571e7b6ef381a0cc3d85134a8cfa6febae18ef15e`.
5. For a pair with `totalSupply() > 0`: `balanceOf(0x0000000000000000000000000000000000000000)` is at least `1000`;
   `getReserves()` is not above the pair's balances of `token0` and `token1`.
