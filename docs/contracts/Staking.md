# Staking

Source: `contracts/core/Staking.sol` · Compiler: solc 0.8.24, EVM Shanghai

## Purpose

The product template. A position locks an amount of the stake token for a term in weeks. The rate of the position is
fixed when it is opened: the rate of the term row of the rate table, multiplied by the multiplier of the current week
since `genesis`. Income in the reward token accrues linearly per second until the end of the term and can be claimed at
any time; the principal is returned by the same claim once the term has ended. There is no early exit, no owner and no
setter. A position can be opened only while the reward budget covers the whole income of all open positions.

Each open calls `Marketing.onOpen`; an open by an unregistered caller for itself with a non-zero parent first calls
`Marketing.joinFor`. `Marketing` creates every product through `StakingDeployer` and checks that its runtime code hash
equals `templateCodeHash`.

Role: core.

## Frozen at creation

The constructor takes one `Config c`. All values below are storage variables written only in the constructor; no
function changes them afterwards. Values come from the config of each product: at deployment, see manifest (for
products created later, the `registerProduct` call that created them).

| Name | Type | Meaning |
| --- | --- | --- |
| `stakeToken` | `address` | Token locked in positions and returned as principal |
| `rewardToken` | `address` | Token in which income is paid and the reward budget is held; may equal `stakeToken` |
| `marketing` | `address` | `Marketing` contract; set by `Marketing.registerProduct` to its own address |
| `genesis` | `uint256` | `block.timestamp` of the constructor |
| `maxRateBp` | `uint16` | Upper bound for every row rate, basis points per week |
| `minWeeks`, `maxWeeks` | `uint16` | Allowed term range in weeks, inclusive |
| `minAmount` | `uint256` | Smallest amount of a position, token units |
| rate table (`rateTable()`) | `RateRow[]` (`maxWeeks`, `rateBp`) | 1 to 4 rows; a term uses the first row with `maxWeeks >= termWeeks` |
| multipliers (`multipliers()`) | `uint16[]` | Multiplier in basis points for week 0, 1, 2, ... since `genesis`; the last value holds for all later weeks |
| `BP` | private constant | `10_000` |

Constructor checks, in code order:

1. `ZeroAddress` if `stakeToken`, `rewardToken` or `marketing` is the zero address.
2. `BadTerms` if `minWeeks == 0`, or `minWeeks > maxWeeks`, or `minAmount == 0`.
3. `BadRates` if the table is empty or has more than 4 rows, or `rates[0].maxWeeks < minWeeks`, or the last row's
   `maxWeeks != maxWeeks`; then `BadRates` if `maxRateBp == 0`; then, row by row, `BadRates` if a row's `maxWeeks` is
   not above the previous row's, or its `rateBp > maxRateBp`.
4. `BadCurve` if the multiplier list is empty or any value is above `10_000`.

Formulas used by the write and read functions (integer division rounds down unless stated):

- Position rate: `rateBp = rateForTerm(termWeeks) * multiplierAt((block.timestamp - genesis) / 1 weeks) / 10_000`,
  basis points per week.
- End: `start + termWeeks * 604800` seconds, rounded up to a multiple of 3600 seconds (full hour).
- Weekly income: `amount * rateBp / 10_000` token units per week.
- Income over an interval: `weekly * (to - from) / 604800`; total income of a position: the interval `start` to `end`.
- Claimable: the interval `lastClaim` to `min(block.timestamp, end)`.

## Mutable state

| State | Who changes it | Direction |
| --- | --- | --- |
| Positions (`position(id)`) | `open`, `openWithPermit` append; `claim`, `claimMany` update | Append only; per position `account`, `start`, `end`, `termWeeks`, `rateBp`, `amount` are fixed; `lastClaim` only up (to `min(now, end)`); `yieldPaid` only up; `returned` once, false to true |
| Position ids per account (`positionsOf`) | `open`, `openWithPermit` | Append only |
| `stakedOf(account)` | Open adds `amount`; claim subtracts the returned principal | Up and down |
| `totalStaked` | Same as `stakedOf` | Up and down |
| `rewardBudget` | `fundRewards` adds; claims subtract paid income | Up and down |
| `obligations` | Open adds the total income of the new position; claims subtract paid income | Up and down; stays `<= rewardBudget` |

## Write functions

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `open(address account, uint256 amount, uint16 termWeeks, address parent)` | `0x307e518f` | anyone; the caller pays, `account` owns the position | If `account` is not registered in `Marketing` and `account == msg.sender` and `parent` is not zero: `Marketing.joinFor(account, parent)`. Appends a position for `account` with the rate and end above; `stakedOf`, `totalStaked` up by `amount`; `obligations` up by the total income; pulls `amount` of the stake token from the caller; calls `Marketing.onOpen(account, amount, rateBp, end)`. Returns the id | `Opened` | In code order: `ZeroAddress` (`account` zero); `AmountTooSmall` (`amount < minAmount`); `NotRegistered` (`account` not registered in `Marketing` and `account != msg.sender`); errors of `Marketing.joinFor`; `TermOutOfRange`; `InsufficientFunds` (`obligations` + total income `> rewardBudget`); token and `SafeERC20` errors of the transfer; `ShortTransfer` (stake token balance of this contract rose by other than `amount`); panic 0x11 if the balance fell; errors of `Marketing.onOpen` |
| `openWithPermit(address account, uint256 amount, uint16 termWeeks, address parent, uint256 deadline, uint8 v, bytes32 r, bytes32 s)` | `0x826bbfcb` | anyone | First calls `permit(msg.sender, this, amount, deadline, v, r, s)` on the stake token inside `try`/`catch`: a failing permit is ignored. Then the same as `open` | `Opened` | Same as `open` |
| `claim(uint256 id)` | `0x379607f5` | the position's `account` | Same as `claimMany([id])` | `Claimed`, `PrincipalReturned` | Same as `claimMany` |
| `claimMany(uint256[] ids)` | `0x925489a8` | the `account` of every listed position | For each id in order: pays the claimable income (`lastClaim` moves to `min(now, end)`, `yieldPaid` and the running income total up, `obligations` down); if the end is reached and the principal is not yet returned, marks it returned and subtracts it from `stakedOf` and `totalStaked`. Then `rewardBudget` down by the income total and the income is sent in the reward token, and the principal total in the stake token, to the caller. A position with nothing due changes nothing and does not revert | `Claimed` per position with income; `PrincipalReturned` per position with principal | `UnknownPosition` (id not below `positionCount()`); `NotOwner` (`account != msg.sender`); token and `SafeERC20` errors of the transfers |
| `fundRewards(uint256 amount)` | `0x93707a19` | anyone | Pulls `amount` of the reward token from the caller; `rewardBudget` up by `amount` | `Funded` | Token and `SafeERC20` errors of the transfer; `ShortTransfer` (reward token balance rose by other than `amount`); panic 0x11 if the balance fell |

## Read functions

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `stakeToken()` | `0x51ed6a30` | `address` | Frozen |
| `rewardToken()` | `0xf7c618c1` | `address` | Frozen |
| `marketing()` | `0x2d3e474a` | `address` | Frozen |
| `genesis()` | `0xa7f0b3de` | `uint256` | Creation timestamp, seconds |
| `maxRateBp()` | `0x26e9c137` | `uint16` | Basis points per week |
| `minWeeks()` | `0x415182b4` | `uint16` | Weeks |
| `maxWeeks()` | `0x2b4bce31` | `uint16` | Weeks |
| `minAmount()` | `0x9b2cb5d8` | `uint256` | Token units |
| `rateTable()` | `0x9408a54e` | `(uint16 maxWeeks, uint16 rateBp)[]` | The rate table |
| `multipliers()` | `0x9d7d6667` | `uint16[]` | The multiplier list, basis points |
| `rateForTerm(uint16 termWeeks)` | `0x019c1a71` | `uint16` | `rateBp` of the first row with `maxWeeks >= termWeeks`, before the multiplier; reverts `TermOutOfRange` if `termWeeks < minWeeks` or `termWeeks > maxWeeks` |
| `multiplierAt(uint256 week)` | `0x5355dded` | `uint16` | Multiplier at index `week`, or the last one if `week` is past the end of the list |
| `stakedOf(address account)` | `0xaf500ba3` | `uint256` | Sum of amounts of `account`'s positions whose principal is not yet returned |
| `positionsOf(address account, uint256 offset, uint256 limit)` | `0xdc9d54ef` | `uint256[] page, uint256 total` | Position ids of `account` from `offset`, at most `limit`; `total` is the full count; empty page if `offset >= total` |
| `position(uint256 id)` | `0xf7a95a9e` | `(address account, uint64 start, uint64 end, uint64 lastClaim, uint16 termWeeks, uint16 rateBp, bool returned, uint256 amount, uint256 yieldPaid)` | Reverts `UnknownPosition` if `id >= positionCount()` |
| `claimable(uint256 id)` | `0xd1d58b25` | `uint256` | Income claimable now, reward token units; reverts `UnknownPosition` like `position` |
| `positionCount()` | `0xe7702d05` | `uint256` | Number of positions ever opened; ids run from 0 |
| `rewardBudget()` | `0x044c9060` | `uint256` | Reward tokens funded and not yet paid |
| `obligations()` | `0x9050b560` | `uint256` | Sum of the total income computed at open over all positions, minus income paid; includes rounding remainders of fully claimed positions |
| `totalStaked()` | `0x817b1cd2` | `uint256` | Sum of principals not yet returned |

## Events

| Signature | Emitted when | Fields |
| --- | --- | --- |
| `Opened(uint256 indexed id, address indexed account, address indexed payer, uint256 amount, uint16 termWeeks, uint16 rateBp)` | A position is opened, before the `onOpen` call | Position id, owner, caller who paid, amount in stake token units, term in weeks, rate in basis points per week |
| `Claimed(uint256 indexed id, address indexed account, uint256 amount)` | A claim pays income of a position (amount above 0) | Position id, owner, income in reward token units |
| `PrincipalReturned(uint256 indexed id, address indexed account, uint256 amount)` | A claim returns the principal of an ended position | Position id, owner, amount in stake token units |
| `Funded(address indexed from, uint256 amount)` | `fundRewards` | Caller, amount in reward token units |

## Errors

| Error | Condition |
| --- | --- |
| `ZeroAddress()` | Constructor: `stakeToken`, `rewardToken` or `marketing` is zero; open: `account` is zero |
| `BadTerms()` | Constructor: `minWeeks == 0`, `minWeeks > maxWeeks` or `minAmount == 0` |
| `BadRates()` | Constructor: rate table empty or longer than 4, first row `maxWeeks < minWeeks`, last row `maxWeeks != maxWeeks`, `maxRateBp == 0`, row `maxWeeks` not strictly increasing, or a row `rateBp > maxRateBp` |
| `BadCurve()` | Constructor: multiplier list empty or a value above `10_000` |
| `TermOutOfRange(uint16 termWeeks)` | `termWeeks < minWeeks` or `termWeeks > maxWeeks` (open, `rateForTerm`) |
| `AmountTooSmall(uint256 amount)` | Open with `amount < minAmount` |
| `UnknownPosition(uint256 id)` | `id >= positionCount()` (claim, `position`, `claimable`) |
| `NotOwner()` | Claim of a position whose `account` is not the caller |
| `InsufficientFunds()` | Open when `obligations` plus the total income of the new position is above `rewardBudget` |
| `NotRegistered(address account)` | Open for an `account` not registered in `Marketing` when the caller is not `account` |
| `ShortTransfer()` | The token balance of this contract rose by other than the amount pulled (open: stake token; `fundRewards`: reward token); panic 0x11 if the balance fell |
| `SafeERC20FailedOperation(address token)` | A token `transfer` or `transferFrom` returned data that decodes to `false` |
| `FailedInnerCall()` | A token call reverted without revert data (revert data, when present, is passed through) |
| `AddressEmptyCode(address target)` | A token call succeeded with empty return data and the token address has no code |
| `AddressInsufficientBalance(address account)` | Not reachable: raised when a call sends more native currency than this contract holds; all token calls send 0 |

## Rights

none. There is no owner and no privileged function. Only the `account` of a position can claim it, and the claim pays
to that account. `fundRewards` and `open` are open to anyone and only add tokens and positions. No function moves
tokens out other than claims, so `rewardBudget - obligations` has no way out of the contract. `Marketing` has no
function that changes a `Staking`; the `Staking` calls `Marketing`, and a revert there reverts the open.

## Interactions

| Direction | Contract | Functions |
| --- | --- | --- |
| Calls | Stake token (ERC-20) | `balanceOf`, `transferFrom` (through `SafeERC20`) in open; `permit` in `openWithPermit`; `transfer` in claim |
| Calls | Reward token (ERC-20) | `balanceOf`, `transferFrom` in `fundRewards`; `transfer` in claim |
| Calls | `Marketing` | `isRegistered`, `joinFor` (open of an unregistered caller with a parent), `onOpen` (every open) |
| Created by | `StakingDeployer` | `build`, called by `Marketing.registerProduct` |
| Called by | `ProductFactory` | `fundRewards` after `registerProduct`; `stakeToken` |
| Called by | `Marketing` | `stakedOf` of the key staking (`onOpen`, `claim`, `levelsOf`, `claimableOf`); `maxWeeks` (`levelsOf`, `marksOf`) |
| Read by | `Lens`, `ProductLens`, `VaultLens` | Read functions only |

Token calls go through OpenZeppelin 5.0.2 `SafeERC20` (internal library).

## How to verify

1. `eth_getCode` of the product hashes to `Marketing.templateCodeHash()`, and `Marketing.product(staking)` returns
   `isProduct = true`.
2. `stakeToken()`, `rewardToken()`, `marketing()`, `minWeeks()`, `maxWeeks()`, `minAmount()`, `maxRateBp()`,
   `rateTable()`, `multipliers()` equal the config of the `registerProduct` call that created the product (for products
   made at deployment, see manifest), with `marketing()` equal to the `Marketing` address; `genesis()` equals the
   timestamp of the creating block.
3. `obligations() <= rewardBudget()`.
4. If `stakeToken() != rewardToken()`: stake token `balanceOf(staking) >= totalStaked()` and reward token
   `balanceOf(staking) >= rewardBudget()`. If they are equal: `balanceOf(staking) >= totalStaked() + rewardBudget()`.
5. `positionCount()` equals the number of `Opened` logs; for each id, `position(id)` matches its `Opened` log
   (`account`, `amount`, `termWeeks`, `rateBp`) and `end` is a multiple of 3600.
6. `totalStaked()` equals the sum of `amount` over positions with `returned = false`; `stakedOf(a)` equals the same sum
   over the positions of `a`.
7. For any position, `claimable(id)` equals `(amount * rateBp / 10000) * (min(now, end) - lastClaim) / 604800`.
