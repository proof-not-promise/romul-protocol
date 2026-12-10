# StakingDeployer

Source: `contracts/core/StakingDeployer.sol` · Compiler: solc 0.8.24, EVM Shanghai

## Purpose

Deploys `Staking` contracts (the product template) on request of one bound address. The first caller of `bind` becomes
that address; `Marketing` calls `bind` in its constructor. After that only the bound address can call `build`, which
creates a new `Staking` with `new Staking(c)` (opcode CREATE) and returns its address. The contract holds no funds and
has no owner and no settings.

Role: core.

## Frozen at creation

The contract has no constructor, no immutables and no constants. The creation code of `Staking` is part of its
bytecode, so every contract it creates has the same runtime code.

## Mutable state

| State | Who changes it | Direction |
| --- | --- | --- |
| `marketing` | The first caller of `bind` | Once: from the zero address to the caller; never changed afterwards |
| Account nonce of the contract | Each successful `build` (CREATE) | Only up, by one per created `Staking` |

## Write functions

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `bind()` | `0x62358aad` | anyone, once | Sets `marketing` to the caller | none | `AlreadyBound` (`marketing` is not the zero address) |
| `build((address stakeToken, address rewardToken, address marketing, (uint16 maxWeeks, uint16 rateBp)[] rates, uint16[] multiplierBp, uint16 maxRateBp, uint16 minWeeks, uint16 maxWeeks, uint256 minAmount) c)` | `0x3b25455d` | `marketing` | Creates a `Staking` with config `c`; returns its address | none from this contract | `NotMarketing` (caller is not `marketing`); the errors of the `Staking` constructor pass through (`ZeroAddress`, `BadTerms`, `BadRates`, `BadCurve`) |

## Read functions

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `marketing()` | `0x2d3e474a` | `address` | The bound address; zero before `bind` |

## Events

none. The contract declares no events.

## Errors

| Error | Condition |
| --- | --- |
| `AlreadyBound()` | `bind` when `marketing != address(0)` |
| `NotMarketing()` | `build` when `msg.sender != marketing` |

## Rights

The bound address (`marketing`) is the only caller of `build`. It can create `Staking` contracts with any config that
the `Staking` constructor accepts, and nothing else: the deployer has no other state, holds no tokens and has no
function that changes `marketing` again. The binding cannot be given up or moved.

`bind` is open to any caller until the first call. If an address other than `Marketing` calls it first, the
`Marketing` constructor, which calls `bind`, reverts with `AlreadyBound`.

## Interactions

| Direction | Contract | Functions |
| --- | --- | --- |
| Calls | `Staking` | Constructor, through `new Staking(c)` in `build` |
| Called by | `Marketing` | `bind` in the constructor; `build` in `registerProduct` |

## How to verify

1. `marketing()` equals the `Marketing` address in the manifest, and `Marketing.stakingDeployer()` equals this
   contract's address.
2. `eth_getTransactionCount` of this contract minus 1 equals `total` returned by `Marketing.products(0, 0)`: every
   CREATE comes from `Marketing.registerProduct`, which reverts as a whole when the product is not recorded.
3. For each address returned by `Marketing.products`, `eth_getCode` hashes to `Marketing.templateCodeHash()`.
4. The runtime code contains no function selector other than `0x62358aad`, `0x3b25455d`, `0x2d3e474a`.
