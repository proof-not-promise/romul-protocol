# VaultLens

Source: `contracts/periphery/VaultLens.sol` · Compiler: solc 0.8.24, EVM Shanghai

## Purpose

Read-only view of the Vault: the share part and the cells of an account, the common pool held per asset, and a value
of each amount in DAI from current pair reserves. It is deployed by the Lens constructor. It stores nothing after the
constructor and has no write function.

Role: periphery.

## Frozen at creation

| Name | Type | Meaning | Value at deployment |
| --- | --- | --- | --- |
| staking | `address` immutable (constructor argument) | Staking contract read by `receivedOf` | Passed by the Lens constructor, see manifest |
| marketingContract | `address` immutable (constructor argument) | Stored; no function of the contract reads it | Passed by the Lens constructor, see manifest |
| pair | `address` immutable (constructor argument) | Pair whose reserves convert ROMUL to DAI | Passed by the Lens constructor, see manifest |
| vault | `address` immutable (constructor argument) | Vault | Passed by the Lens constructor |
| BP | `uint256` private constant | `10_000` | In code |

No constructor argument is checked.

## Mutable state

none.

## Write functions

none.

## Read functions

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `staking()`<br>`marketingContract()`<br>`pair()`<br>`vault()` | `0x4cf088d9`<br>`0x7a06f9db`<br>`0xa8aa1b31`<br>`0xfbfa77cf` | `address` each | Immutables |
| `vaultOf(address who, uint256 offset, uint256 limit)` | `0x54fe6b9c` | `(uint256 weight, uint256 shareBp, address[] assets, uint256[] amounts, uint256[] valuesDai) v`, `uint256 total` | `weight = Vault.weightOf(who)`; `shareBp = weight * 10_000 / Vault.totalWeight()` (0 when the total is 0); `assets`, `total` = `Vault.assets(offset, limit)`; per asset `amount = Vault.claimableOf(who, asset) - Vault.cellOf(who, asset)` (the share part only) and its `valueDai` |
| `cellsOf(address who, uint256 offset, uint256 limit)` | `0xdf8e3271` | `address[] assets`, `uint256[] amounts`, `uint256[] valuesDai`, `uint256 total` | `assets`, `total` = `Vault.cellAssetsOf(who, offset, limit)`; per asset `amount = Vault.cellOf(who, asset)` and its `valueDai` |
| `vaultHeld(uint256 offset, uint256 limit)` | `0x339c2684` | `address[] assets`, `uint256[] held`, `uint256[] valuesDai`, `uint256 total` | `assets`, `total` = `Vault.assets(offset, limit)`; per asset `held = Vault.heldOf(asset)` and its `valueDai` |
| `receivedOf(address who)` | `0x2e428864` | `(uint256 positionsDai) r` | `valueDai(staking.stakeToken(), staking.stakedOf(who))` |
| `valueDai(address asset, uint256 amount)` | `0x6aca111f` | `uint256` | In order: 0 when `amount` is 0; `amount` when `asset` is `Vault.dai()`; when `asset` is `Vault.romul()`, `amount * reserveOther / reserveRomul` of `pair` (0 when the ROMUL reserve is 0); when `asset` is a pair of `Vault.pairFactory()` (it has code, `token0()` and `token1()` each return 32 bytes, and `getPair(token0, token1)` is `asset`): 0 when its `totalSupply` is 0, else the sum of `valueDai` of `reserve0 * amount / totalSupply` of `token0` and `reserve1 * amount / totalSupply` of `token1`; otherwise, when `getPair(asset, romul)` exists: `amount * reserveRomul / reserveAsset` of that pair converted from ROMUL as above (0 when the asset reserve is 0); otherwise 0 |

All values come from current reserves (`getReserves`) in the block of the call; no time average is used.

## Events

none.

## Errors

none.

## Rights

none: no owner, no privileged function, no state.

## Interactions

Calls (all view):
- Vault: `weightOf`, `totalWeight`, `assets`, `claimableOf`, `cellOf`, `cellAssetsOf`, `heldOf`, `dai`, `romul`,
  `pairFactory`.
- Staking (`staking`): `stakeToken`, `stakedOf`.
- UniswapV2Factory (`Vault.pairFactory()`): `getPair`.
- UniswapV2Pair (`pair` and other pairs): `getReserves`, `token0`, `token1`, `totalSupply`; static calls of `token0()`
  and `token1()` on any asset with code.

Called by: Lens creates it in its constructor and exposes its address as `Lens.vaultLens()`; off-chain readers.

## How to verify

1. `staking()`, `marketingContract()`, `pair()`, `vault()`: equal to the same four reads on the Lens that created it
   (`Lens.vaultLens()` is this address).
2. `valueDai(Vault.dai(), x)` returns `x`; `valueDai(Vault.romul(), x)` returns `x * reserveDai / reserveRomul` of
   `pair` in the same block.
3. For an account: each `amounts[i]` of `vaultOf` equals `Vault.claimableOf(who, asset) - Vault.cellOf(who, asset)`, and
   each `amounts[i]` of `cellsOf` equals `Vault.cellOf(who, asset)`.
4. The runtime ABI has no non-view function.
