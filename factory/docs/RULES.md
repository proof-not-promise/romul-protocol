# Product rules

What the product factory checks in `create`, in numbers, with the names of the constants and errors of
`factory/contracts/ProductFactory.sol`. Nothing else is checked by the factory. The marketing contract adds its own
checks when it registers the product; they are listed in `ProductFactory.md`, Write functions. bp is 1/10,000. Token
amounts are in token units with 18 decimals; "tokens" means whole tokens of `1e18` units.

## Supply of the product token

The whole supply is minted once to the factory and leaves it in the same transaction:

| Part | Amount | Where it goes | Constant, error |
| --- | --- | --- | --- |
| Protocol | `PROTOCOL_BP` = 100 bp, 1% | Half, `supply * 50 / 10000`, into a lock of the treasury for 1 year (`YEAR` = 365 days); the other half deposited to the common pool of the vault | `PROTOCOL_BP` |
| Pair | `supply * pairBp / 10000` | Into the pair with ROMUL | `ZeroPairShare` when `pairBp` is 0 |
| Rewards | From the rest, see below | Reward budget of the product (`fundRewards`) | `RewardsBelowFloor`, `NotCovered` |
| Partner program budget | From the rest, see below | Marketing budget of the product in the marketing contract (`fundMarketing`) | - |
| Creator, hand | `supply * handBp / 10000` | To the caller | `CreatorShareTooHigh` |
| Creator, locks | `supply * bp / 10000` for each lock | Into a lock of its recipient (zero = the caller) for `termYears` years | `TooManyLocks`, `BadLockTerm`, `ZeroLockShare`, `CreatorShareTooHigh` |

Allocation: `PROTOCOL_BP + pairBp + handBp + sum of lock bp` is at most 10,000, else `OverAllocated`.

The rest, in token units, with every amount above rounded down:
`rest = supply - pair - hand - 2 * (supply * 50 / 10000) - sum of lock amounts`. It is split between rewards and the
partner program budget by the sum of the shares of the program, `shareSum` (bp, the sum of the 20 shares):

- `rewards = rest * 10000 / (10000 + shareSum)`, rounded down;
- `partnerBudget = rest - rewards`; zero without a program.

The parts add up to the supply exactly.

## Starting LP

The pair mints LP for the pair amount of the token and `romulAmount` of ROMUL; at its first mint the pair itself sends
1000 LP units to the zero address. A pair of the token with ROMUL that already has LP is refused, `PairInUse(pair)`.
Of the LP minted to the factory:

| Part | Amount | Where it goes | Constant, error |
| --- | --- | --- | --- |
| LP locks | `lp * bp / 10000` for each lock | Into a lock of its recipient (zero = the caller) for `termYears` years | `TooManyLocks`, `BadLockTerm`, `ZeroLockShare` |
| Burned | `lpBurnBp`, with all rounding | To the zero address | - |

`lpBurnBp + sum of LP lock bp` is exactly 10,000, else `BadLpShares`.

## Reward floor

`rewards * 10000 >= MIN_REWARDS_BP * supply`, `MIN_REWARDS_BP` = 2000: the reward budget is at least 20% of the
supply, else `RewardsBelowFloor`.

## Coverage

As in the code, in integers:

`rewards * 1e12 >= LOAD_BP * circ * rateBp * tableSum`, else `NotCovered(rewards, required)`, where `required` is
`LOAD_BP * circ * rateBp * tableSum / 1e12` rounded up.

| Value | Meaning |
| --- | --- |
| `LOAD_BP` | 2400 bp, 24%: the load |
| `rateBp` | Applied top rate of the product, bp a week |
| `tableSum` | Sum of the curve table of the profile, bp (Profiles below) |
| `circ` | `supply - rewards - partnerBudget - locked`, token units |
| `locked` | `lockedAvg(supply * 50 / 10000, 365, H)` for the treasury lock plus `lockedAvg(lock amount, termYears * 365, H)` for each creator's token lock; LP locks are not counted |
| `H` | Horizon, days: length of the profile's table in weeks times 7 |
| `lockedAvg(a, T, H)` | `a * T / (2 * H)` when `T <= H`, else `a * (2 * T - H) / (2 * T)`, rounded down: the average over the horizon of the amount still held by a lock of `T` days that releases linearly |

Read in fractions: `rewards >= 0.24 * circ * (rateBp / 10000) * (tableSum / 10000)`. `tableSum / 10000` is the
number of weeks at the full rate that the curve of the profile adds up to.

## Creator share

As in the code: `handAmount * 60 + sum of (lock amount * (60 / termYears)) <= CREATOR_K * 60 * pairAmount`, `CREATOR_K` = 2,
else `CreatorShareTooHigh`. `60 / termYears` is exact for 1 to 5 years (60, 30, 20, 15, 12), so the rule is
`hand + sum of (lock amount / termYears) <= 2 * pair`: a lock of `n` years counts as `1 / n` of its amount.

## Profiles

The creator picks a profile with `profile` (0, 1 or 2, else `BadProfile`); the curve cannot be changed. `profile(id)` of
the factory returns the table and the default rate.

| Profile | Curve: center week, steepness, floor bp | Table length, weeks | `tableSum`, bp | `H`, days | Default rate, bp a week | Rate rows at the default rate, bp a week |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 72, 0.045, 1500 | 291 | 1087688 | 2037 | 150 | 120, 130, 140, 150 |
| 1 | 48, 0.0675, 1000 | 195 | 657466 | 1365 | 225 | 180, 195, 210, 225 |
| 2 | 36, 0.09, 500 | 148 | 442390 | 1036 | 300 | 240, 260, 280, 300 |

The tables are stored in the code of the factory. Each table is built from its curve: 10000 bp for weeks 0
to 3, then `round(floor + (10000 - floor) * L(w) / L(3))` with `L(w) = 1 / (1 + exp(steepness * (w - center)))`, up to
the first week whose value equals the floor; the last value holds after the end of the table. The table of profile 0 is
the curve of the root staking.

Terms of every product: 2 to 50 weeks. Rate rows from the top rate `r`, rounded down: up to 4 weeks `r * 12 / 15`; up
to 15 weeks `r * 13 / 15`; up to 30 weeks `r * 14 / 15`; up to 50 weeks `r`. At the least own rate, 25, the rows are
20, 21, 23, 25.

## Bounds

| Item | Bound | Constant, error |
| --- | --- | --- |
| Supply | 1,000,000 to 1,000,000,000,000 tokens | `MIN_SUPPLY`, `MAX_SUPPLY`, `BadSupply` |
| Least position (`minAmount`) | 1 token to `supply / 100000` | `BadMinAmount` |
| Rate (`rateBp`) | 0 = the profile's default; else 25 to 300 bp a week | `MIN_RATE_BP`, `MAX_RATE_BP`, `BadRate` |
| Token locks | At most 10; term 1 to 5 years of 365 days; share above 0 | `MAX_LOCKS`, `MAX_LOCK_YEARS`, `YEAR`, `TooManyLocks`, `BadLockTerm`, `ZeroLockShare` |
| LP locks | At most 10; term 1 to 5 years of 365 days; share above 0 | as token locks |
| Pair share (`pairBp`) | Above 0 | `ZeroPairShare` |
| Entry | `romulAmount * reserveDai / reserveRomul` of the base pair (ROMUL/DAI) at the block of `create` is at least 100 DAI | `MIN_ENTRY_DAI`, `EntryTooSmall(daiValue)`; `EmptyBasePair` when a reserve is zero |

## Partner program

The creator sets the 20 shares, `shareBp`, level 1 first, in bp of the income of a position. All shares zero means no
program: then `keyRomul` must be false (`KeyWithoutProgram`), all `thresholds` zero (`ThresholdsNotZero`), and the
partner program budget is zero.

With a program, the key decides whose stake opens a level:

| Key | Key staking | Thresholds | Errors |
| --- | --- | --- | --- |
| ROMUL (`keyRomul` true) | The root staking | Set by the factory; the `thresholds` given must be all zero. Levels 1 to 20, ROMUL: 1,000; 2,000; 3,000; 4,000; 5,000; 6,000; 7,000; 8,000; 9,000; 10,000; 12,000; 14,000; 16,000; 18,000; 20,000; 25,000; 30,000; 35,000; 40,000; 50,000 | `ThresholdsNotZero` |
| Own token (`keyRomul` false) | The product itself | The `thresholds` given, in product token units: each zero or at least `minAmount`; the largest at most `supply / 10000` | `BadThreshold(level)`, `ThresholdAboveSupply` |

A common cap on payouts: the rate together with the partner program payouts never exceeds 3% a week,
`rateBp * (10000 + shareSum) / 10000` is at most 300 bp. This is a rule of the core, checked by the marketing contract
when it registers the product (`OutflowTooHigh`, the whole `create` reverts); it applies to every product, the root
staking included. Any rate and shares within the cap are allowed: at the rate of 300 bp no shares are possible; with
shares summing to 6,600 bp (66%) the rate is at most 180 bp.

## Name and symbol

| Item | Rule | Error |
| --- | --- | --- |
| Name | 1 to 32 bytes from `A`-`Z`, `a`-`z`, `0`-`9` and space; not starting or ending with a space | `BadName` |
| Symbol | 2 to 10 bytes from `A`-`Z` and `0`-`9` | `BadSymbol` |
| Reserved symbols | `ROMUL`, `DAI`, `USDT`, `USDC`, for every caller | `ReservedSymbol` |
| Word romul | Refused in the name and in the symbol, for a caller not on the team list | `ReservedWord` |
| Coin names | `btc`, `eth`, `wbtc`, `weth`, `bitcoin`, `ethereum`, `ether`, `wrapped bitcoin`, `wrapped ether`: refused as the whole name or the whole symbol, for a caller not on the team list | `ReservedWord` |
| Unique symbol | No two products of the factory have the same symbol; `symbolTaken(symbol)` tells | `SymbolTaken` |

The word rule reads the bytes from left to right: spaces are skipped; `I` and `1` read as `l`, `0` reads as `o`, other
capital letters as their small letters; the word is found when five bytes in a row read `romul`, alone or inside
another word. Refused, for example: `Romul`, `R O M U L`, `R0MUL`, `ROMU1`, `RomuI`, `ROMROMUL`. Not refused: `Romu`,
`Romui` (small `i`), `R0MU7`. Addresses on the team list are exempt from this rule before and after `open`; the
reserved symbols apply to them too, and are checked first.

The coin names rule compares the whole name and the whole symbol with each string of the list; capital letters read
as their small letters, nothing else is changed: no parts of words, no skipped spaces, no digits read as letters.
Refused, for example: `Bitcoin`, `BITCOIN`, `Wrapped Ether`, `BTC`, `WETH`. Not refused: `Ethernal`, `Method`,
`Bitcoin Cash`, `B T C`, `Wrapped Ether 2`, `BTCX`, `ETH2`. Addresses on the team list are exempt from this rule before
and after `open`, as from the word rule.

## Access

| Stage | Who may create | Kept by |
| --- | --- | --- |
| Before `open` | Addresses on the team list only, else `NotTeam` | Treasury, `setTeam(account, enabled)`, any time |
| After `open` | Anyone | Treasury, `open()`, once (`AlreadyOpen`); cannot be undone |

The creator of a product has no right over it after `create`.
