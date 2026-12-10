# Vault

Source: `contracts/containers/Vault.sol` · Compiler: solc 0.8.24, EVM Shanghai · Base: OpenZeppelin 5.0.2 `SafeERC20` (library)

## Purpose

Holds accepted ERC-20 assets in two kinds of balances. The common pool: an amount sent with `deposit` is shared among
the seeded accounts in proportion to their weight; weights are written by the creator before sealing and never change
after. Personal cells: an amount sent with `credit` is written to the cell of each named registered account. Only the
holder takes either part out, with `claim`, from the timestamp `start` on. No function sends assets anywhere else.

Accepted assets: DAI, ROMUL, the ROMUL/DAI pair of the pair factory, and every address the product factory confirms
with `isAsset` once the factory address is set.

Role: container.

## Frozen at creation

| Name | Type | Meaning | Value at deployment |
| --- | --- | --- | --- |
| creator | `address` immutable | `msg.sender` of the constructor; may seed weights and seal | at deployment, see manifest |
| treasury | `address` immutable (constructor argument, non-zero) | May set the product factory address once | at deployment, see manifest |
| marketing | `address` immutable (constructor argument, non-zero) | Marketing contract asked `isPartner` and `isRegistered` | at deployment, see manifest |
| pairFactory | `address` immutable (constructor argument, non-zero) | Pair factory asked `getPair(romul, dai)` | at deployment, see manifest |
| romul | `address` immutable (constructor argument, non-zero) | ROMUL token | at deployment, see manifest |
| dai | `address` immutable (constructor argument, non-zero) | DAI token | at deployment, see manifest |
| start | `uint256` immutable (constructor argument, not checked) | Timestamp in seconds from which `claim` works | at deployment |
| SCALE | `uint256` private constant | `1e18`, scale of `accPerWeight` | In code |

The constructor reverts with `ZeroAddress` when `marketing_`, `pairFactory_`, `romul_`, `dai_` or `treasury_` is the
zero address.

## Mutable state

| State | Who changes it | Direction |
| --- | --- | --- |
| `isSealed` | creator, by `seal` | Once, from `false` to `true` |
| `weightOf[account]`, `totalWeight` | creator, by `seedAccounts`, only before sealing | Each account once, from 0 to a non-zero weight; `totalWeight` only up; both frozen after sealing |
| `factory` | treasury, by `setFactory` | Once, from the zero address to a non-zero address |
| `accPerWeight[asset]` | anyone, by `deposit` | Only up |
| carry of `asset` (private) | anyone, by `deposit` | Freely: the remainder of the last division, below `totalWeight` |
| `heldOf[asset]` | `deposit` (up by the amount), `claim` (down by the share part paid) | Freely |
| `claimedOf[account][asset]` | `claim` by `account` | Only up |
| asset list (read by `assets`) | `deposit` | Append only: an asset is added on its first deposit |
| `cellOf[account][asset]` | `credit` (up), `claim` by `account` (to 0) | Freely |
| `cellTotal[asset]` | `credit` (up by the credited total), `claim` (down by the cell paid) | Freely |
| `cellClaimedOf[account][asset]` | `claim` by `account` | Only up |
| cell asset list of `account` (read by `cellAssetsOf`) | `credit` | Append only: an asset is added when it is credited to `account` while both `cellOf` and `cellClaimedOf` of that pair are 0 |

## Write functions

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `seedAccounts(address[] accounts, uint256[] weights)` | `0x7db24824` | creator, before sealing | For each item: `weightOf[account] = weight`, `totalWeight += weight` | none | `NotCreator`; `AlreadySealed`; `LengthMismatch` (lengths differ); per item in order: `ZeroWeight(account)` (weight 0), `AlreadySeeded(account)` (weight already non-zero), `NotPartner(account)` (`Marketing.isPartner(account)` is false) |
| `seal()` | `0x3fb27b85` | creator, before sealing | `isSealed = true` | none | `NotCreator`; `AlreadySealed` |
| `setFactory(address factory_)` | `0x5bb47808` | treasury | `factory = factory_` | none | `NotTreasury`; `FactoryAlreadySet` (factory already non-zero); `ZeroAddress` (`factory_` is zero) |
| `deposit(address asset, uint256 amount)` | `0x47e7ef24` | anyone | Pulls `amount` of `asset` from the caller; adds `asset` to the asset list on its first deposit; `scaled = amount * 1e18 + carry`; `accPerWeight[asset] += scaled / totalWeight`; `carry = scaled % totalWeight`; `heldOf[asset] += amount` | `Deposited` | `NotSealed`; `NoWeight` (`totalWeight` is 0); `ZeroAmount`; `NotAccepted(asset)` (`accepts(asset)` is false); `SafeERC20FailedOperation`, `AddressEmptyCode`, `FailedInnerCall` or the token's own revert on `transferFrom`; `ShortTransfer` (the balance of the vault grew by other than `amount`); panic 0x11 if the balance fell |
| `credit(address asset, address[] accounts, uint256[] amounts)` | `0xe863aa4f` | anyone | For each item: `cellOf[account][asset] += amount`, the asset is added to the cell asset list of `account` if both `cellOf` and `cellClaimedOf` of the pair were 0; then `cellTotal[asset] += total` and the total is pulled from the caller in one transfer | `Credited` per item | `NotSealed`; `LengthMismatch` (`accounts` empty or lengths differ); `NotAccepted(asset)`; per item in order: `ZeroAmount`, `NotRegistered(account)` (`Marketing.isRegistered(account)` is false); then `SafeERC20FailedOperation`, `AddressEmptyCode`, `FailedInnerCall` or the token's own revert on `transferFrom`; `ShortTransfer` (the balance grew by other than the total); panic 0x11 if the balance fell |
| `claim(address asset)` | `0x1e83409a` | anyone, for the caller's own balances | Share part: `due = weightOf[caller] * accPerWeight[asset] / 1e18 - claimedOf[caller][asset]`; if non-zero, `claimedOf += due`, `heldOf -= due`, `due` sent to the caller. Cell part: `due = cellOf[caller][asset]`; if non-zero, `cellOf = 0`, `cellTotal -= due`, `cellClaimedOf += due`, `due` sent to the caller. With nothing due the call succeeds and changes nothing | `Claimed` with `fromCell = false` for the share part, `fromCell = true` for the cell part, each only when paid | `TooEarly` (`block.timestamp < start`); `SafeERC20FailedOperation`, `AddressEmptyCode`, `FailedInnerCall` or the token's own revert on `transfer` |

`claim` does not check `accepts`, `isSealed` or registration.

## Read functions

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `creator()`<br>`treasury()`<br>`marketing()`<br>`pairFactory()`<br>`romul()`<br>`dai()` | `0x02d05d3f`<br>`0x61d027b3`<br>`0x2d3e474a`<br>`0xe14f870d`<br>`0xf66fdc64`<br>`0xf4b9fa75` | `address` each | Immutables |
| `start()` | `0xbe9a6555` | `uint256` | Immutable; timestamp in seconds |
| `factory()` | `0xc45a0155` | `address` | Product factory; zero until `setFactory` |
| `isSealed()` | `0x631f9852` | `bool` | |
| `totalWeight()` | `0x96c82e57` | `uint256` | Sum of all seeded weights |
| `weightOf(address account)` | `0xdd4bc101` | `uint256` | Weight of `account`; 0 if not seeded |
| `accPerWeight(address asset)` | `0x50bfd7b5` | `uint256` | Deposited amount per weight unit, scaled by `1e18`, summed over all deposits |
| `heldOf(address asset)` | `0xd2ac2d8a` | `uint256` | Common pool amount deposited and not yet claimed |
| `claimedOf(address account, address asset)` | `0x9cf00275` | `uint256` | Share part already paid to `account` |
| `cellOf(address account, address asset)` | `0x934010a0` | `uint256` | Unclaimed cell amount |
| `cellTotal(address asset)` | `0x07a054e9` | `uint256` | Sum of unclaimed cells of `asset` |
| `cellClaimedOf(address account, address asset)` | `0xa2da3c44` | `uint256` | Cell amount already paid to `account` |
| `assets(uint256 offset, uint256 limit)` | `0x5c6bb69a` | `address[] page`, `uint256 total` | Assets ever deposited, in order of first deposit; `page` has `min(limit, total - offset)` items, empty when `offset >= total` |
| `cellAssetsOf(address account, uint256 offset, uint256 limit)` | `0xb9f289d1` | `address[] page`, `uint256 total` | Assets ever credited to `account`; same paging |
| `claimableOf(address account, address asset)` | `0x3319fdb0` | `uint256` | `weightOf * accPerWeight / 1e18 - claimedOf + cellOf`; does not check `start` |
| `accepts(address asset)` | `0x2e71c74a` | `bool` | `false` for the zero address; `true` for `dai` and `romul`; `true` if `asset == pairFactory.getPair(romul, dai)`; otherwise `factory != 0 && factory.isAsset(asset)` |

## Events

| Signature | Emitted when | Fields |
| --- | --- | --- |
| `Deposited(address indexed asset, uint256 amount, address indexed from)` | `deposit` | Asset, amount, caller |
| `Credited(address indexed account, address indexed asset, uint256 amount, address indexed from)` | `credit`, once per item | Cell holder, asset, amount, caller |
| `Claimed(address indexed account, address indexed asset, uint256 amount, bool fromCell)` | `claim`, once per paid part | Holder, asset, amount, `false` for the share part and `true` for the cell part |

## Errors

| Error | Condition |
| --- | --- |
| `ZeroAddress()` | Constructor: `marketing_`, `pairFactory_`, `romul_`, `dai_` or `treasury_` is zero; `setFactory` with `factory_` zero |
| `NotCreator()` | `seedAccounts` or `seal` called by other than `creator` |
| `NotTreasury()` | `setFactory` called by other than `treasury` |
| `AlreadySealed()` | `seedAccounts` or `seal` after `seal` |
| `NotSealed()` | `deposit` or `credit` before `seal` |
| `LengthMismatch()` | `seedAccounts`: array lengths differ; `credit`: `accounts` empty or lengths differ |
| `ZeroWeight(address account)` | `seedAccounts`: weight 0 |
| `AlreadySeeded(address account)` | `seedAccounts`: `weightOf[account]` already non-zero (also a repeat inside one call) |
| `NotPartner(address account)` | `seedAccounts`: `Marketing.isPartner(account)` is false |
| `NoWeight()` | `deposit` while `totalWeight` is 0 |
| `ZeroAmount()` | `deposit` with `amount` 0; `credit` with an item amount 0 |
| `NotAccepted(address asset)` | `deposit` or `credit` when `accepts(asset)` is false |
| `TooEarly()` | `claim` while `block.timestamp < start` |
| `FactoryAlreadySet()` | `setFactory` when `factory` is already non-zero |
| `NotRegistered(address account)` | `credit`: `Marketing.isRegistered(account)` is false |
| `ShortTransfer()` | `deposit` or `credit`: the vault balance of the asset grew by other than the amount pulled (a balance that fell reverts with panic 0x11 instead) |
| `SafeERC20FailedOperation(address token)` | A token `transfer` or `transferFrom` returned `false` |
| `AddressEmptyCode(address target)` | A token call returned no data and the token address has no code |
| `FailedInnerCall()` | A token call reverted without revert data |
| `AddressInsufficientBalance(address account)` | Not reachable: the token calls of `SafeERC20` send no ether |

## Rights

- creator: `seedAccounts` and `seal`, only before sealing. After `seal` the creator has no function. The creator cannot
  move assets. The address is immutable and cannot be handed over.
- treasury: `setFactory`, once. The chosen factory decides through `isAsset` which further assets `accepts` admits.
  After that the treasury has no function. The address is immutable.
- No one can withdraw, pause, change weights after sealing, or move an asset except a holder claiming its own share
  and cell. Tokens sent to the vault by a plain transfer are not counted in `heldOf` or any cell and no function sends
  them out.

## Interactions

Calls:
- Marketing: `isPartner(account)` in `seedAccounts`, `isRegistered(account)` in `credit`.
- UniswapV2Factory (`pairFactory`): `getPair(romul, dai)` in `accepts`.
- Product factory (`factory`): `isAsset(asset)` in `accepts`, only when `factory` is set.
- The asset token: `balanceOf`, `transferFrom` (`deposit`, `credit`), `transfer` (`claim`).

Called by:
- ProductFactory: `deposit(token, amount)` when a product is created (after `forceApprove` to the vault); its
  constructor reads `marketing()`.
- Lens: `start()`, `isSealed()`, `weightOf(who)`.
- VaultLens: `weightOf`, `totalWeight`, `assets`, `claimableOf`, `cellOf`, `cellAssetsOf`, `heldOf`, `dai`, `romul`,
  `pairFactory`.
- Accounts: `deposit`, `credit`, `claim`.

## How to verify

The vault address is returned by `core()` of the lens, whose address is in the manifest. The attestation script does not
check the vault: these steps are done by hand or by an agent.

1. `creator()`, `treasury()`, `marketing()`, `pairFactory()`, `romul()`, `dai()`: equal to the manifest; `start()` is the
   start of claims set at deployment.
2. `isSealed()`: `true`. `totalWeight()`: equal to the sum of `weightOf(account)` over the seeded accounts, and each of
   them has `Marketing.isPartner(account)` true at the seeding block.
3. `factory()`: the zero address or the product factory of the manifest; once non-zero it stays the same in every
   later block.
4. `accepts(dai())`, `accepts(romul())`, `accepts(UniswapV2Factory(pairFactory()).getPair(romul(), dai()))`: `true`;
   `accepts(0x0000000000000000000000000000000000000000)`: `false`.
5. For each asset of `assets(0, total)`: `heldOf(asset) + cellTotal(asset)` is not above
   `IERC20(asset).balanceOf(vault)`.
6. For any account and asset: `claimableOf(account, asset)` equals
   `weightOf(account) * accPerWeight(asset) / 1e18 - claimedOf(account, asset) + cellOf(account, asset)`.
7. The runtime ABI has no function that transfers an asset other than `claim`, and no owner or pause selector.
