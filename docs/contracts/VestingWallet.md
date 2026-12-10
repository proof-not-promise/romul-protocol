# VestingWallet

Source: `@openzeppelin/contracts/finance/VestingWallet.sol` (OpenZeppelin 5.0.2, used unchanged; file in `test/node_modules`) · Compiler: solc 0.8.24, EVM Shanghai · Base: OpenZeppelin 5.0.2 `Ownable`, `Context`, `SafeERC20` and `Address` (libraries)

## Purpose

Holds ether and ERC-20 tokens and releases them to its owner on a linear schedule from `start` to `start + duration`.
For each asset the vested amount at a time is computed over the current balance plus the amount already released, so
an amount sent later follows the same schedule as if it had been there from the start. Anyone may call `release`; the
assets always go to the current owner. The owner is the beneficiary given at creation and can be transferred or
renounced.

In this repository the wallet is created only by `ProductDeployer.createLock`, for the locks of ProductFactory.

Role: factory.

## Frozen at creation

| Name | Type | Meaning | Value at deployment |
| --- | --- | --- | --- |
| beneficiary | `address` (constructor argument) | Initial owner; zero reverts with `OwnableInvalidOwner` | Set per lock by ProductFactory, see below |
| start | `uint64` private immutable (constructor argument) | Schedule start, timestamp in seconds | Set per lock by ProductFactory, see below |
| duration | `uint64` private immutable (constructor argument) | Schedule length in seconds; 0 releases everything at `start` | Set per lock by ProductFactory, see below |

Values used by the repository code (`ProductFactory` through `ProductDeployer.createLock(beneficiary, start, duration)`):

| Lock | beneficiary | start | duration |
| --- | --- | --- | --- |
| Treasury lock of a product | `treasury` of ProductFactory (`Marketing.treasury()`) | `block.timestamp` of product creation | `365 days` (`YEAR`) |
| Token lock and LP lock of a product | `recipient` of the lock entry, or the caller of ProductFactory when it is the zero address | `block.timestamp` of product creation | `termYears * 365 days`, `termYears` from 1 to `MAX_LOCK_YEARS` = 5 |

The constructor is `payable` and emits `OwnershipTransferred(0, beneficiary)`.

## Mutable state

| State | Who changes it | Direction |
| --- | --- | --- |
| owner | the owner, by `transferOwnership` or `renounceOwnership` | Freely; to zero only by `renounceOwnership`, after which no owner function works |
| ether released (`released()`) | anyone, by `release()` | Only up |
| token released (`released(token)`) | anyone, by `release(token)` | Only up, per token |
| ether and token balances | anyone sends; `release` sends to the owner | Freely |

## Write functions

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `release()` | `0x86d1a69f` | anyone | `amount = releasable()`; ether released `+= amount`; sends `amount` wei to `owner()` | `EtherReleased` (also with amount 0) | `FailedInnerCall` (the ether transfer to the owner failed); `AddressInsufficientBalance` (balance below `amount`, not reachable since `releasable()` is not above the balance) |
| `release(address token)` | `0x19165587` | anyone | `amount = releasable(token)`; token released `+= amount`; transfers `amount` of `token` to `owner()` | `ERC20Released` (also with amount 0) | `SafeERC20FailedOperation` (transfer returned `false`); `AddressEmptyCode` (no data returned and `token` has no code); `FailedInnerCall` (transfer reverted without data); the token's own revert (for example a transfer to the zero address after `renounceOwnership`) |
| `transferOwnership(address newOwner)` | `0xf2fde38b` | owner | `owner = newOwner` | `OwnershipTransferred` | `OwnableUnauthorizedAccount(caller)`; `OwnableInvalidOwner(0)` (`newOwner` is zero) |
| `renounceOwnership()` | `0x715018a6` | owner | `owner = 0` | `OwnershipTransferred` | `OwnableUnauthorizedAccount(caller)` |

The wallet also has `receive()`: it accepts ether from anyone; no event.

## Read functions

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `owner()` | `0x8da5cb5b` | `address` | Receiver of every release |
| `start()` | `0xbe9a6555` | `uint256` | Immutable start |
| `duration()` | `0x0fb5a6b4` | `uint256` | Immutable duration in seconds |
| `end()` | `0xefbe1c1c` | `uint256` | `start() + duration()` |
| `released()` | `0x96132521` | `uint256` | Ether released so far, in wei |
| `released(address token)` | `0x9852595c` | `uint256` | Amount of `token` released so far |
| `releasable()` | `0xfbccedae` | `uint256` | `vestedAmount(block.timestamp) - released()` |
| `releasable(address token)` | `0xa3f8eace` | `uint256` | `vestedAmount(token, block.timestamp) - released(token)` |
| `vestedAmount(uint64 timestamp)` | `0x0a17b06b` | `uint256` | Schedule over `total = ether balance + released()`: 0 before `start`; `total` from `end` on; otherwise `total * (timestamp - start) / duration` |
| `vestedAmount(address token, uint64 timestamp)` | `0x810ec23b` | `uint256` | The same over `total = token.balanceOf(wallet) + released(token)` |

## Events

| Signature | Emitted when | Fields |
| --- | --- | --- |
| `EtherReleased(uint256 amount)` | `release()` | Wei sent to the owner |
| `ERC20Released(address indexed token, uint256 amount)` | `release(token)` | Token, amount sent to the owner |
| `OwnershipTransferred(address indexed previousOwner, address indexed newOwner)` | Constructor (from zero to the beneficiary), `transferOwnership`, `renounceOwnership` | Old owner, new owner |

## Errors

| Error | Condition |
| --- | --- |
| `OwnableUnauthorizedAccount(address account)` | `transferOwnership` or `renounceOwnership` called by other than the owner |
| `OwnableInvalidOwner(address owner)` | Constructor with `beneficiary` zero; `transferOwnership(0)` |
| `SafeERC20FailedOperation(address token)` | `release(token)`: the token `transfer` returned `false` |
| `AddressEmptyCode(address target)` | `release(token)`: the call returned no data and `token` has no code |
| `FailedInnerCall()` | `release()`: the ether transfer to the owner failed; `release(token)`: the token call reverted without revert data |
| `AddressInsufficientBalance(address account)` | `release()`: wallet balance below the amount; not reachable because `releasable()` never exceeds the balance |

## Rights

owner: receives every release; may transfer ownership to any non-zero address or renounce it. Renouncing leaves the
owner at zero: releases then send ether to the zero address and call `transfer` of the token with the zero address as
receiver. No one can change `start`, `duration` or the schedule, or take assets out other than by `release` to the
owner.

## Interactions

Calls: `owner()` with an ether transfer (`release()`); `token.transfer` (`release(token)`); `token.balanceOf`
(`vestedAmount`, `releasable`, `release`).

Called by: ProductDeployer creates it (`createLock`, only for ProductFactory); ProductFactory, at product creation, transfers
to the treasury lock the amount `protocolHalf` of the product token, to each token lock `supply * bp / 10_000` of the
product token and to each LP lock `lp * bp / 10_000` of the minted LP tokens, and records the addresses as
`treasuryLock`, `tokenLocks` and `lpLocks` of the product. Anyone may call `release`.

## How to verify

1. For each lock address recorded by ProductFactory for a product: `owner()`, `start()`, `duration()` match the table
   above (treasury lock: `owner()` is the treasury and `duration()` is `31536000`; other locks: `duration()` is
   `31536000` times the term in years, 1 to 5).
2. `start()` equals the timestamp of the block in which the product was created.
3. `released(token)` only grows from block to block; `releasable(token)` is 0 while `block.timestamp < start()`, and
   equals `token.balanceOf(lock)` from `end()` on.
4. The `OwnershipTransferred` events of the lock show every owner since creation.
5. The runtime bytecode equals the build of `@openzeppelin/contracts/finance/VestingWallet.sol` 5.0.2 by
   `test/build.js`, with the two immutables `_start` and `_duration` of this lock filled in.
