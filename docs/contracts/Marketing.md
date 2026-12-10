# Marketing

Source: `contracts/core/Marketing.sol` · Compiler: solc 0.8.24, EVM Shanghai

## Purpose

Keeps the account registry and the partner income of every product. Each account is registered once with a parent
(the zero address for an account that starts a chain); the parent never changes. Products are `Staking` contracts
created here through `StakingDeployer`; each one must have the runtime code hash `templateCodeHash`. For every product
this contract keeps a partner budget in the product's reward token, funded by anyone through `fundMarketing`.

When a position is opened in a product, the product calls `onOpen`. For up to 20 ancestors of the account, the
contract grants a stream in the reward token to each ancestor that is a partner and holds enough in the key staking of
the product: a rate per week that runs until the end of the position. The whole income of these streams is reserved
from the budget first; if the free budget does not cover it, no stream is granted. Receivers collect accrued income
with `claim`.

Role: core.

## Frozen at creation

| Name | Kind | Value |
| --- | --- | --- |
| `creator` | immutable | `msg.sender` of the constructor; at deployment, see manifest |
| `treasury` | immutable, constructor argument | at deployment, see manifest |
| `templateCodeHash` | immutable, constructor argument | Runtime code hash every product must have; at deployment, see manifest |
| `stakingDeployer` | immutable, constructor argument | at deployment, see manifest |
| `BP` | private constant | `10_000` |
| `HOUR` | private constant | `3600` seconds |
| `WEEK` | private constant | `604800` seconds (7 days) |
| `HOURS_PER_WEEK` | private constant | `168` |
| `MAX_WEEKS_PER_SETTLE` | private constant | `60` |
| `MAX_OUTFLOW_BP` | private constant | `300` |
| `LEVELS` | private constant | `20` |

Constructor, in code order: `ZeroAddress` if `treasury_` is zero, `templateCodeHash_` is zero or `stakingDeployer_`
is zero; then it stores the four immutables and calls `StakingDeployer(stakingDeployer_).bind()` (which reverts with
`AlreadyBound` if the deployer is already bound).

Per product, fixed by `registerProduct` and never changed afterwards: `keyStaking` (the product itself when the
argument is zero), `rewardToken` (from the config), `shareBp[20]` (basis points of the position rate per level) and
`depthThreshold[20]` (amount the receiver must hold in the key staking per level, token units of its stake token).

## Mutable state

| State | Who changes it | Direction |
| --- | --- | --- |
| `isSealed` | `creator` by `seal` | Once, false to true |
| `factory` | `treasury` by `setFactory` | Once, from zero to a non-zero address |
| `isRegistered`, `parentOf` | `seedAccounts` (creator, before seal), `joinFor` (products, after seal), `startChain` (factory, after seal) | Once per account; never removed or changed |
| `isPartner` | Set at registration (`seedAccounts`: the given flag; `joinFor`, `startChain`: true); then `treasury` by `setPartner` | Freely, for registered accounts |
| `registeredCount` | Every registration | Only up, by one |
| `partnerCount` | Registration of a partner (up); `setPartner` when the flag changes (up or down) | Up and down |
| Downline lists (`childrenOf`, `downlineOf`) | Every registration | Append only: the new account is added to the level 1 list of its parent and to the level k list of its k-th ancestor, k up to 20 |
| Product list and records | `registerProduct` | Append only; a record is written once |
| `budget` of a product | `fundMarketing` | Only up |
| `reserved` of a product | `onOpen` when streams are granted | Only up |
| `paid` of a product | `claim` | Only up |
| Stream bucket per (product, receiver, level): `rate` (token units per week), `lastCalc` (timestamp) | `onOpen` raises `rate`; settling lowers `rate` at passed marks and moves `lastCalc` (`onOpen`, `claim`, `accrue`, `accrueLevel`) | `rate` up and down; `lastCalc` only up |
| Accrued amount per bucket | Settling adds; `claim` sets to zero when paid | Up, then to zero |
| Marks per bucket (end hour and rate drop) | `onOpen` | Only added; a drop per hour only up |
| `partnerPaidOf(account, staking)` | `claim` | Only up |

Settling a bucket to a target time `t` (used by `onOpen`, `claim`, `accrue`, `accrueLevel`):

1. If `lastCalc == 0`, `claim`, `accrue` and `onOpen` set `lastCalc` to `block.timestamp` and stop;
   `accrueLevel` does nothing.
2. If `t <= lastCalc`, nothing changes.
3. The settle stops at `t`, unless the week index of `t` (`t / 3600 / 168`) is more than 60 above the week index `w` of
   `lastCalc`; then it stops at `(w + 61) * 168 * 3600`.
4. From `lastCalc` to the stop time, marks are passed in time order: the bucket accrues
   `rate * (mark - cursor) / 604800` (rounded down), then `rate` drops by the mark's drop; after the last mark it
   accrues to the stop time. `lastCalc` becomes the stop time.

A receiver is blocked at level `L` of a product when it is not a partner, or when `stakedOf(receiver)` in the key
staking is below `depthThreshold[L - 1]`.

## Write functions

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `seedAccounts(address[] accounts, address[] parents, bool[] partners)` | `0x46ea36fa` | `creator`, before seal | For each index in order: `isPartner[account] = partners[i]`, then registration of `account` with `parents[i]` (zero for a root); `registeredCount` up, `partnerCount` up for a partner, downline lists appended | `Registered` per account | `NotCreator`; `AlreadySealed`; `LengthMismatch` (`parents` or `partners` length differs from `accounts`); per account in order: `ZeroAddress` (account zero), `AlreadyRegistered`, `UnknownParent` (parent non-zero and not registered) |
| `seal()` | `0x3fb27b85` | `creator`, before seal | `isSealed = true` | none | `NotCreator`; `AlreadySealed` |
| `joinFor(address account, address parent)` | `0x36b38037` | a registered product | Registers `account` under `parent` as a partner; counters and downline lists as above | `Registered` | `NotProduct` (caller is not a registered product); `NotSealed`; `ZeroAddress` (account zero); `AlreadyRegistered`; `UnknownParent` (parent not registered); `ParentNotPartner` |
| `startChain(address account)` | `0x8d6c5276` | `factory` | Registers `account` with parent zero as a partner | `Registered` | `NotFactory` (caller is not `factory`); `NotSealed`; `ZeroAddress` (account zero); `AlreadyRegistered` |
| `setPartner(address account, bool enabled)` | `0x21acf659` | `treasury` | `isPartner[account] = enabled`; `partnerCount` up or down by one if the flag changes | none | `NotTreasury`; `NotRegistered` (account not registered) |
| `setFactory(address factory_)` | `0x5bb47808` | `treasury`, once | `factory = factory_` | none | `NotTreasury`; `FactoryAlreadySet` (`factory` non-zero); `ZeroAddress` (`factory_` zero) |
| `registerProduct((address stakeToken, address rewardToken, address marketing, (uint16 maxWeeks, uint16 rateBp)[] rates, uint16[] multiplierBp, uint16 maxRateBp, uint16 minWeeks, uint16 maxWeeks, uint256 minAmount) config, address keyStaking, uint16[20] shareBp, uint256[20] depthThreshold)` | `0xf4846872` | before seal: `creator`; after seal: `factory` | Copies `config` with `marketing` replaced by this contract, creates the product by `StakingDeployer.build`, records it (key staking, reward token, shares, thresholds) and appends it to the product list. Returns the product address | none | In order: `NotFactory` (caller is not `factory` when sealed, or not `creator` when not sealed); `NotProduct` (`keyStaking` non-zero and not a registered product); for index 1 to 19: `BadShares` (`shareBp[i] > shareBp[i-1]`), `BadThresholds` (`depthThreshold[i] < depthThreshold[i-1]`); `BadShares` (sum of `shareBp` above `10_000`); `OutflowTooHigh` (`maxRateBp * (10_000 + sum) > 300 * 10_000`); errors of the `Staking` constructor pass through; `NotTemplate` (code hash of the new contract differs from `templateCodeHash`) |
| `fundMarketing(address staking, uint256 amount)` | `0x7925b567` | anyone | Pulls `amount` of the product's reward token from the caller; product `budget` up by `amount` | `Funded` | `NotProduct`; `NoPartnerShares` (`shareBp[0] == 0`); token and `SafeERC20` errors of the transfer; `ShortTransfer` (this contract's reward token balance rose by other than `amount`); panic 0x11 if the balance fell |
| `onOpen(address account, uint256 amount, uint32 rateBp, uint64 end)` | `0x470a212a` | a registered product (the calling product is the one credited) | For each ancestor at index `i` (level `i + 1`, parent first, up to 20) with `shareBp[i] > 0` that is not blocked: `rate = amount * rateBp * shareBp[i] / 10^8` token units per week, need `= ceil(rate * (end - block.timestamp) / 604800)`. If the sum of needs is 0 or above `budget - reserved`: returns with no change. Otherwise `reserved` up by the sum, and for each level with `rate > 0`: the bucket is settled until `lastCalc >= block.timestamp`, its `rate` rises by `rate`, and a mark at hour `end / 3600` with drop `rate` is added | `Streamed` per granted level | `NotProduct`; `SafeCastOverflowedUintDowncast` (a level rate above `2^128 - 1`) |
| `claim(address staking)` | `0x1e83409a` | anyone, for the caller's own buckets | For level 1 to 20: settles the caller's bucket to now (step 3 above limits one call to about 61 weeks); if the accrued amount is above 0 and the caller is not blocked at that level, it is set to zero and added to the payment. Accrued amounts of blocked levels stay. If the payment is above 0: product `paid` and `partnerPaidOf(caller, staking)` up by it, and it is sent in the reward token to the caller | `Claimed` (payment above 0) | `NotProduct`; token and `SafeERC20` errors of the transfer |
| `accrue(address account, address staking)` | `0xb9be44ac` | anyone | Settles the buckets of `account` at levels 1 to 20 to now | none | `NotProduct` |
| `accrueLevel(address account, address staking, uint8 level, uint64 until)` | `0x59f2aaef` | anyone | If the bucket has `lastCalc != 0`: settles it to `min(until, block.timestamp)` | none | `NotProduct`; `BadLevel` (`level == 0` or `level > 20`) |

## Read functions

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `creator()` | `0x02d05d3f` | `address` | Immutable |
| `treasury()` | `0x61d027b3` | `address` | Immutable |
| `templateCodeHash()` | `0x4cdb8c12` | `bytes32` | Immutable |
| `stakingDeployer()` | `0x41063f87` | `address` | Immutable |
| `factory()` | `0xc45a0155` | `address` | Zero until `setFactory` |
| `isSealed()` | `0x631f9852` | `bool` | |
| `registeredCount()` | `0x210ff9bb` | `uint256` | Number of registrations |
| `partnerCount()` | `0xe79d0860` | `uint256` | Number of registered accounts with `isPartner` true |
| `parentOf(address account)` | `0xee08388e` | `address` | Zero for a root or an unregistered account |
| `isRegistered(address account)` | `0xc3c5a547` | `bool` | |
| `isPartner(address account)` | `0x8c0f9aac` | `bool` | |
| `partnerPaidOf(address account, address staking)` | `0x41e5900f` | `uint256` | Total paid to `account` by `claim` of `staking`, reward token units |
| `childCount(address account)` | `0x0a20bb3c` | `uint256` | Length of the level 1 list; for the zero address, the number of roots |
| `childrenOf(address account, uint256 offset, uint256 limit)` | `0x2880c66b` | `address[] page, uint256 total` | Level 1 list from `offset`, at most `limit`, in registration order; empty page if `offset >= total` |
| `downlineCount(address account, uint8 level)` | `0x8a4fceff` | `uint256` | Length of the level `level` list; 0 if `level` is 0 or above 20 |
| `downlineOf(address account, uint8 level, uint256 offset, uint256 limit)` | `0xe3aa0d96` | `address[] page, uint256 total` | Accounts whose `level`-th ancestor is `account`, paged as above; empty page and 0 if `level` is 0 or above 20 |
| `ancestors(address account, uint8 depth)` | `0x12707451` | `address[]` | Parent first, up to `depth` entries, stops at a root |
| `products(uint256 offset, uint256 limit)` | `0xa590fbdb` | `address[] page, uint256 total` | Product list in creation order, paged as above |
| `product(address staking)` | `0x17f7dad8` | `bool isProduct, address keyStaking, uint16[20] shareBp, uint256[20] depthThreshold` | All zero for an address that is not a product |
| `productToken(address staking)` | `0xb0f51c13` | `address` | Reward token of the product; zero if not a product |
| `budgetOf(address staking)` | `0x7865e71f` | `uint256 budget, uint256 reserved, uint256 paid` | Reward token units |
| `levelsOf(address account, address staking)` | `0xe6d5d1a2` | `(uint256 rate, uint256 claimable, bool open, uint256 opensAt, uint256 expected, uint256 settledAt)[20]` | Row `L - 1` for level `L`; all zero if not a product. `rate`: bucket rate after the marks up to now, token units per week. `claimable`: accrued plus accrual from `lastCalc` to now, without the 61-week limit and without the blocked check. `open`: `stakedOf(account)` in the key staking `>= depthThreshold[L - 1]` (the partner flag is not read). `opensAt`: 0 if `open`, else `depthThreshold[L - 1]` (an amount, not a time). `expected`: income from now at the current rate, dropping at each future mark up to the horizon. `settledAt`: `lastCalc` |
| `marksOf(address account, address staking, uint8 level)` | `0x554ff84d` | `uint256[] markHours, uint256[] drops` | Future marks of the bucket: hour indices (timestamp / 3600) above the current hour and with `hour * 3600 <= horizon`, ascending, with their rate drops in token units per week. Empty if `level` is 0 or above 20, or not a product |
| `claimableOf(address account, address staking)` | `0x3319fdb0` | `uint256` | Sum of `claimable` over the levels where `account` is not blocked; 0 if not a product |

Horizon in `levelsOf` and `marksOf`: `block.timestamp + maxWeeks() * 604800` of the product, rounded up to a full hour,
capped at `2^32 - 1`.

## Events

| Signature | Emitted when | Fields |
| --- | --- | --- |
| `Registered(address indexed account, address indexed parent)` | Each registration (`seedAccounts`, `joinFor`, `startChain`) | Account, parent (zero for a root) |
| `Funded(address indexed staking, address indexed from, uint256 amount)` | `fundMarketing` | Product, caller, amount in reward token units |
| `Streamed(address indexed ancestor, address indexed account, address indexed staking, uint8 level, uint256 rate, uint32 endHour)` | `onOpen`, per granted level | Receiver, account that opened the position, product, level 1 to 20, rate in token units per week, end hour (`end / 3600`) |
| `Claimed(address indexed account, address indexed staking, uint256 amount)` | `claim` with a payment above 0 | Receiver, product, amount in reward token units |

## Errors

| Error | Condition |
| --- | --- |
| `NotCreator()` | `seedAccounts` or `seal` with `msg.sender != creator` |
| `NotTreasury()` | `setPartner` or `setFactory` with `msg.sender != treasury` |
| `NotFactory()` | `startChain` with `msg.sender != factory`; `registerProduct` when sealed and `msg.sender != factory`, or not sealed and `msg.sender != creator` |
| `NotProduct()` | `joinFor` or `onOpen` from a caller that is not a registered product; `registerProduct` with a non-zero `keyStaking` that is not a registered product; `fundMarketing`, `claim`, `accrue`, `accrueLevel` with `staking` not a registered product |
| `NoPartnerShares(address staking)` | `fundMarketing` when `shareBp[0] == 0` |
| `AlreadySealed()` | `seedAccounts` or `seal` when `isSealed` |
| `NotSealed()` | `joinFor` or `startChain` when not `isSealed` |
| `LengthMismatch()` | `seedAccounts` with `parents` or `partners` of a length other than `accounts` |
| `ZeroAddress()` | Constructor: `treasury_`, `templateCodeHash_` or `stakingDeployer_` zero; `seedAccounts`, `joinFor`, `startChain` with a zero account; `setFactory` with zero `factory_` |
| `UnknownParent(address parent)` | `seedAccounts` with a non-zero parent that is not registered; `joinFor` with a parent that is not registered |
| `ParentNotPartner(address parent)` | `joinFor` with a parent whose `isPartner` is false |
| `AlreadyRegistered(address account)` | `seedAccounts`, `joinFor`, `startChain` for a registered account |
| `NotRegistered(address account)` | `setPartner` for an account that is not registered |
| `FactoryAlreadySet()` | `setFactory` when `factory` is non-zero |
| `BadShares()` | `registerProduct`: a share above the share of the level before it, or the sum of shares above `10_000` |
| `BadThresholds()` | `registerProduct`: a threshold below the threshold of the level before it |
| `OutflowTooHigh()` | `registerProduct`: `maxRateBp * (10_000 + sum of shares) > 3_000_000` |
| `NotTemplate(address staking)` | `registerProduct`: the code hash of the created contract differs from `templateCodeHash` |
| `BadLevel()` | `accrueLevel` with `level == 0` or `level > 20` |
| `ShortTransfer()` | `fundMarketing` when this contract's reward token balance rose by other than `amount` (a balance that fell reverts with panic 0x11 instead) |
| `SafeCastOverflowedUintDowncast(uint8 bits, uint256 value)` | `onOpen` when a level rate does not fit in `uint128` |
| `SafeERC20FailedOperation(address token)` | A reward token `transfer` or `transferFrom` returned data that decodes to `false` |
| `FailedInnerCall()` | A reward token call reverted without revert data (revert data, when present, is passed through) |
| `AddressEmptyCode(address target)` | A reward token call succeeded with empty return data and the token address has no code |
| `AddressInsufficientBalance(address account)` | Not reachable: raised when a call sends more native currency than this contract holds; all token calls send 0 |

## Rights

| Holder | Functions | Reach | Can it be given up |
| --- | --- | --- | --- |
| `creator` (immutable) | `seedAccounts`, `seal`, `registerProduct` | Only while not sealed: registers accounts with any registered or zero parent and any partner flag, and creates products | Yes, by `seal`, which cannot be undone; after it the creator has no function. Not transferable |
| `treasury` (immutable) | `setPartner`, `setFactory` | `setPartner`: the partner flag of any registered account at any time, which decides whether it can be a parent in `joinFor`, whether new streams are granted to it, and whether its accrued amounts can be claimed (they stay accrued while blocked). The same flag is read by `Router` and `Vault`. `setFactory`: once | No function gives up or moves this role. It cannot change parents, product records, budgets or buckets, and cannot move tokens |
| `factory` (set once by `treasury`) | `startChain`, `registerProduct` after seal | Registers new root partners and creates products | Not changeable after it is set |
| Registered products | `joinFor`, `onOpen` | Registers an account under a partner parent; grants streams from the calling product's own budget | Not removable |

No function moves reward tokens out of the contract other than `claim`, which pays a receiver its own accrued income.
`budget - reserved`, and the part of `reserved` not paid out, have no other way out.

## Interactions

| Direction | Contract | Functions |
| --- | --- | --- |
| Calls | `StakingDeployer` | `bind` (constructor), `build` (`registerProduct`) |
| Calls | Reward token of a product (ERC-20) | `balanceOf`, `transferFrom` (`fundMarketing`), `transfer` (`claim`), through `SafeERC20` |
| Calls | Key staking of a product (`Staking`) | `stakedOf` (`onOpen`, `claim`, `levelsOf`, `claimableOf`) |
| Calls | Product (`Staking`) | `maxWeeks` (`levelsOf`, `marksOf`) |
| Called by | `Staking` | `isRegistered`, `joinFor`, `onOpen` |
| Called by | `ProductFactory` | `product`, `treasury`, `isRegistered`, `startChain`, `registerProduct`, `fundMarketing` |
| Called by | `Router` | `factory`, `isPartner` |
| Called by | `Vault` | `isPartner`, `isRegistered` |
| Read by | `Lens`, `ProductLens` | Read functions only |

## How to verify

1. `creator()`, `treasury()`, `stakingDeployer()`, `templateCodeHash()` equal the manifest;
   `StakingDeployer.marketing()` equals this contract.
2. `templateCodeHash()` equals `keccak256` of the `deployedBytecode` of `contracts/core/Staking.sol:Staking` in
   `test/build/artifacts.json`.
3. `isSealed()` is true and `factory()` equals the `ProductFactory` address in the manifest.
4. For every address in `products(0, total)`: `product(staking).isProduct` is true, `eth_getCode` hashes to
   `templateCodeHash()`, and `Staking.marketing()` of it equals this contract.
5. For every product: `budgetOf(staking)` gives `paid <= reserved <= budget`; for each reward token, its
   `balanceOf(Marketing)` is at least the sum of `budget - paid` over the products with that token.
6. `registeredCount()` equals the number of `Registered` logs; for each, `isRegistered(account)` is true and
   `parentOf(account)` equals the logged parent.
7. `partnerCount()` equals the number of registered accounts with `isPartner` true.
8. For a product and receiver, `claimableOf` equals the sum of `levelsOf(...).claimable` over the levels where the
   receiver is a partner and `open` is true.
