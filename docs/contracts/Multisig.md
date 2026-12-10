# Multisig

Source: `contracts/wallet/Multisig.sol` · Compiler: solc 0.8.24, EVM Shanghai

## Purpose

A wallet with a fixed number of owners and a fixed threshold. An owner proposes a batch of calls (target, ether value,
call data); owners confirm or revoke; once the confirmations of current owners reach the threshold, any owner executes
the batch, all calls or none. An owner can be replaced only by a call of the wallet to itself, that is by an executed
proposal. The number of owners and the threshold never change. The wallet accepts ether.

Role: wallet.

## Frozen at creation

| Name | Type | Meaning | Value at deployment |
| --- | --- | --- | --- |
| owners_ | `address[]` (constructor argument) | Initial owners: non-empty, no zero address, no repeats | at deployment, see manifest |
| threshold | `uint256` immutable (constructor argument) | Confirmations needed to execute: from 1 to the number of owners | at deployment, see manifest |
| number of owners | length of `owners_` | `replaceOwner` swaps one owner for another; no function adds or removes one | at deployment, see manifest |

Constructor reverts: `BadOwners` (empty list); then per owner in order `ZeroAddress` (zero address), `BadOwners`
(repeat); then `BadThreshold` (threshold 0 or above the number of owners).

## Mutable state

| State | Who changes it | Direction |
| --- | --- | --- |
| Owner list and `isOwner` | the wallet itself, by `replaceOwner` | Freely, one for one; the new owner takes the list position of the old one |
| Proposals | owners, by `propose` | Append only; ids `0, 1, 2, ...`; content never changes |
| `executed` of a proposal | `execute` | Once, from `false` to `true` |
| `confirmedBy[id][owner]` | owners, by `propose` (proposer), `confirm`, `revoke` | Freely while the proposal is not executed; frozen after |
| Ether balance | anyone sends ether (`receive`); executed proposals spend it | Freely |

## Write functions

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `propose(address[] to, uint256[] value, bytes[] data)` | `0xa8f84259` | an owner | Stores a new proposal with id = previous `proposalCount()`; records the proposer's confirmation; returns the id | `Proposed` (no `Confirmed` for the proposer) | `NotOwner`; `Empty` (`to` empty); `LengthMismatch` (`value` or `data` length differs from `to`) |
| `confirm(uint256 id)` | `0xba0179b5` | an owner | `confirmedBy[id][caller] = true` | `Confirmed` | `NotOwner`; `UnknownProposal` (`id >= proposalCount()`); `AlreadyExecuted`; `AlreadyConfirmed` |
| `revoke(uint256 id)` | `0x20c5429b` | an owner | `confirmedBy[id][caller] = false` | `Revoked` | `NotOwner`; `UnknownProposal`; `AlreadyExecuted`; `NotConfirmed` (the caller has no confirmation on it) |
| `execute(uint256 id)` | `0xfe0d94c1` | an owner (its own confirmation is not required) | Marks the proposal executed, then calls each `to[i]` with `value[i]` wei and `data[i]` in order | `Executed` | `NotOwner`; `UnknownProposal`; `AlreadyExecuted`; `NotEnoughConfirmations` (confirmations of the current owners below `threshold`); `CallFailed(i, reason)` (call `i` failed; the whole execution is undone and the proposal stays unexecuted) |
| `replaceOwner(address old, address new_)` | `0xe20056e6` | the wallet itself (a call inside `execute`) | `new_` takes the place of `old` in the owner list; `isOwner[old] = false`, `isOwner[new_] = true` | `OwnerReplaced` | `OnlySelf` (caller is not the wallet); `UnknownOwner` (`old` is not an owner); `ZeroAddress` (`new_` is zero); `BadOwners` (`new_` is already an owner) |

The wallet also has `receive()`: it accepts ether from anyone with empty call data; no event.

## Read functions

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `threshold()` | `0x42cde4e8` | `uint256` | Immutable |
| `owners()` | `0xaffe39c1` | `address[]` | Current owners in list order |
| `isOwner(address account)` | `0x2f54bf6e` | `bool` | |
| `proposalCount()` | `0xda35c664` | `uint256` | Number of proposals ever made |
| `proposal(uint256 id)` | `0x30326c17` | `address[] to`, `uint256[] value`, `bytes[] data`, `uint256 confirmations`, `bool executed` | `confirmations` counts the current owners with `confirmedBy[id][owner]` true; reverts `UnknownProposal` when `id >= proposalCount()` |
| `confirmedBy(uint256 id, address owner)` | `0x4e831d7a` | `bool` | Raw flag; a flag of a replaced owner stays but is not counted |

## Events

| Signature | Emitted when | Fields |
| --- | --- | --- |
| `Proposed(uint256 indexed id, address indexed proposer)` | `propose` | Proposal id, proposer |
| `Confirmed(uint256 indexed id, address indexed owner)` | `confirm` | Proposal id, owner |
| `Revoked(uint256 indexed id, address indexed owner)` | `revoke` | Proposal id, owner |
| `Executed(uint256 indexed id, address indexed executor)` | `execute`, after all calls succeeded | Proposal id, executing owner |
| `OwnerReplaced(address indexed old, address indexed new_)` | `replaceOwner` | Removed owner, new owner |

## Errors

| Error | Condition |
| --- | --- |
| `NotOwner()` | `propose`, `confirm`, `revoke` or `execute` called by an address that is not an owner |
| `BadOwners()` | Constructor: empty owner list or a repeated owner; `replaceOwner`: `new_` is already an owner |
| `BadThreshold()` | Constructor: threshold 0 or above the number of owners |
| `LengthMismatch()` | `propose`: `value` or `data` length differs from `to` length |
| `Empty()` | `propose` with no calls |
| `UnknownProposal()` | `confirm`, `revoke`, `execute`, `proposal` with `id >= proposalCount()` |
| `AlreadyExecuted()` | `confirm`, `revoke` or `execute` of an executed proposal |
| `AlreadyConfirmed()` | `confirm` by an owner whose confirmation is already recorded |
| `NotConfirmed()` | `revoke` by an owner with no confirmation recorded |
| `NotEnoughConfirmations()` | `execute` with fewer than `threshold` confirmations of current owners |
| `CallFailed(uint256 index, bytes reason)` | `execute`: call number `index` returned failure; `reason` is its return data |
| `OnlySelf()` | `replaceOwner` called by other than the wallet |
| `UnknownOwner()` | `replaceOwner`: `old` is not an owner |
| `ZeroAddress()` | Constructor: an owner is zero; `replaceOwner`: `new_` is zero |

## Rights

- Owners: propose, confirm, revoke and execute. `threshold` confirmations of current owners let any owner make the
  wallet call any address with any data and any ether value from the wallet balance.
- Owner replacement: only through an executed proposal that calls `replaceOwner`. The threshold and the number of
  owners cannot change. There is no function to give up control of the wallet; a proposal has no expiry and no cancel
  function other than revoking confirmations.

## Interactions

Calls: any target named in an executed proposal, with its value and data.

Called by: owners; any sender of ether. Other contracts give rights to an address fixed at their deployment, for
example `treasury` in Marketing (`setPartner`, `setFactory`) and Vault (`setFactory`), `treasury` of ProductFactory (`setTeam`, `open`), the beneficiary of the treasury
lock created by ProductFactory, `owner` of Router and `feeToSetter` of UniswapV2Factory. Whether this wallet is that
address: at deployment, see manifest.

## How to verify

1. `owners()` and `threshold()`: equal to the manifest; `isOwner(a)` is true for each listed owner.
2. All `OwnerReplaced` events since deployment explain every difference between the initial owner list and
   `owners()`; the length of `owners()` never changes.
3. `proposalCount()`; for each id, `proposal(id)` shows the calls, the confirmations of current owners and whether it
   was executed, and the `Proposed`, `Confirmed`, `Revoked`, `Executed` events match.
4. `Marketing.treasury()`, `Vault.treasury()`, `ProductFactory.treasury()`, `Router.owner()`, `UniswapV2Factory.feeToSetter()`: compare with this
   wallet's address and the manifest.
