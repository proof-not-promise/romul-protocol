# ProductDeployer

Source: `factory/contracts/ProductDeployer.sol` · Compiler: solc 0.8.24, EVM Shanghai

## Purpose

Creates contracts for `ProductFactory`: product tokens (`ProductToken`) and token locks (OpenZeppelin 5.0.2
`VestingWallet`). Only the account that deployed it, the factory, may call it. It has no owner, no settings, no other
state and holds no funds.

`ProductFactory` creates its `ProductDeployer` in its own constructor, so `factory` is the product factory.

Role: factory.

## Frozen at creation

| Name | Type | Meaning | Value at deployment |
| --- | --- | --- | --- |
| factory | `address` immutable | `msg.sender` of the constructor; the only allowed caller | The `ProductFactory` that created it; see manifest (`ProductFactory.deployer()`) |

The constructor takes no arguments and cannot revert.

## Mutable state

none. The contract has no storage variables.

## Write functions

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `issueToken(string name, string symbol, uint256 supply)` | `0x21755977` | `factory` | Deploys `new ProductToken(name, symbol, supply, msg.sender)`: the whole `supply` is minted to the factory; returns the token address | none of its own; the new token emits `Transfer` from the zero address to the factory | `NotFactory` if `msg.sender != factory` |
| `createLock(address beneficiary, uint64 start, uint64 duration)` | `0x174acd3f` | `factory` | Deploys `new VestingWallet(beneficiary, start, duration)`; returns its address | none of its own; the new wallet emits `OwnershipTransferred` to `beneficiary` | `NotFactory` if `msg.sender != factory`; the `VestingWallet` constructor reverts `OwnableInvalidOwner` if `beneficiary` is the zero address |

`ProductFactory` passes `beneficiary` as the treasury or as a lock recipient (the caller of `create` when the
recipient is 0), `start` as the block time and `duration` as `YEAR` (treasury lock) or `termYears * YEAR`.

## Read functions

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `factory()` | `0xc45a0155` | `address` | Immutable; the only allowed caller |

## Events

none.

## Errors

| Error | Condition |
| --- | --- |
| `NotFactory()` | `issueToken`, `createLock`: `msg.sender != factory` |

## Rights

none beyond the caller check: only `factory` may call `issueToken` and `createLock`. There is no owner and no
function to change `factory`.

## Interactions

- Called by `ProductFactory.create`: `issueToken` once per product, `createLock` for the treasury lock, each entry of
  `locks` and each entry of `lpLocks`.
- Deploys `ProductToken` (constructor `name`, `symbol`, `supply`, `recipient = factory`) and OpenZeppelin
  `VestingWallet` (constructor `beneficiary`, `start`, `duration`). It calls no other contract.

## How to verify

1. `factory()` equals the `ProductFactory` address, and `ProductFactory.deployer()` equals this address.
2. The runtime ABI has `issueToken`, `createLock` and `factory` only, and no owner or setter selector.
3. For a product `r = ProductFactory.productAt(i)`: the creation trace of `r.token`, `r.treasuryLock`, each of
   `r.tokenLocks` and each of `r.lpLocks` has this contract as creator.
