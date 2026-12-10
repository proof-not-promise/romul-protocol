# ProductFactory

Source: `factory/contracts/ProductFactory.sol` · Compiler: solc 0.8.24, EVM Shanghai

## Purpose

One call of `create` makes a product: a new `ProductToken` with the whole supply minted to the factory, a product
token / ROMUL pair on the pair factory with its first liquidity, a staking contract registered through `Marketing`,
and the distribution of the whole supply in the same transaction: pair, reward budget of the staking, partner budget
in `Marketing` (when the product has a partner program), 0.5% to `Vault`, 0.5% to a one-year `VestingWallet` of the
treasury, an optional part to the caller and optional `VestingWallet` locks. The LP tokens of the first liquidity go
to `VestingWallet` locks and the rest to the zero address. The factory records each product, marks its token and its
pair as assets (`isAsset`), and keeps no token balance after `create`.

Until the treasury calls `open`, only accounts marked by the treasury with `setTeam` may call `create`. ERC-20 calls
go through OpenZeppelin 5.0.2 `SafeERC20`.

Role: factory.

## Frozen at creation

| Name | Type | Meaning | Value at deployment |
| --- | --- | --- | --- |
| romul | `address` immutable (constructor argument) | ROMUL token | At deployment, see manifest |
| dai | `address` immutable (constructor argument) | DAI token | At deployment, see manifest |
| basePair | `address` immutable (constructor argument) | ROMUL / DAI pair; the constructor requires `getPair(romul, dai) == basePair` on `pairFactory` | At deployment, see manifest |
| pairFactory | `address` immutable (constructor argument) | Pair factory where product pairs are found or created | At deployment, see manifest |
| marketing | `address` immutable (constructor argument) | `Marketing`; the constructor reads `treasury()` and `product(rootStaking)` from it | At deployment, see manifest |
| rootStaking | `address` immutable (constructor argument) | Staking used as key staking when `keyRomul` is set; the constructor requires `Marketing.product(rootStaking)` to return `isProduct = true` and `stakeToken() == romul` | At deployment, see manifest |
| vault | `address` immutable (constructor argument) | `Vault` that receives 0.5% of each supply; the constructor requires `Vault.marketing() == marketing` | At deployment |
| treasury | `address` immutable | Read once in the constructor from `Marketing.treasury()` | At deployment, see manifest |
| deployer | `address` immutable | `ProductDeployer` created by the constructor; its `factory` is this contract | At deployment, see manifest |
| `_romulFirst` | `bool` private immutable | `true` when `token0()` of `basePair` is `romul`; used to order the base pair reserves | At deployment |
| LOAD_BP | `uint256` constant | `2400`; factor of the coverage check | In code |
| MIN_REWARDS_BP | `uint256` constant | `2000`; the reward budget must be at least 20% of the supply | In code |
| CREATOR_K | `uint256` constant | `2`; factor of the creator share check | In code |
| PROTOCOL_BP | `uint256` constant | `100`; 1% of the supply, split into two halves of `supply * 50 / 10000` | In code |
| MIN_ENTRY_DAI | `uint256` constant | `100e18`; minimum DAI value of `romulAmount` at base pair reserves | In code |
| MAX_LOCKS | `uint256` constant | `10`; maximum length of `locks` and of `lpLocks` | In code |
| MAX_LOCK_YEARS | `uint256` constant | `5`; maximum `termYears` of a lock | In code |
| YEAR | `uint256` constant | `365 days` = `31536000` seconds | In code |
| MIN_SUPPLY | `uint256` constant | `1e6 * 1e18` token units | In code |
| MAX_SUPPLY | `uint256` constant | `1e12 * 1e18` token units | In code |
| MIN_RATE_BP | `uint256` constant | `25` basis points | In code |
| MAX_RATE_BP | `uint256` constant | `300` basis points | In code |
| BP | `uint256` private constant | `10_000` | In code |
| LEVELS | `uint256` private constant | `20` partner levels | In code |
| LADDER | `bytes` private constant | 20 values: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 25, 30, 35, 40, 50; with `keyRomul` the level thresholds are these values times `1000e18` | In code |
| TABLE0 | `bytes` private constant | Weekly multiplier table of profile 0: 291 values in basis points, first four `10000`, last `1500`, sum `1087688` | In code |
| TABLE1 | `bytes` private constant | Profile 1: 195 values, first four `10000`, last `1000`, sum `657466` | In code |
| TABLE2 | `bytes` private constant | Profile 2: 148 values, first four `10000`, last `500`, sum `442390` | In code |
| Default rates | hard-coded in `_defaultRate` | `rateBp` used when `Params.rateBp` is 0: profile 0 `150`, profile 1 `225`, profile 2 `300` | In code |
| Staking terms | hard-coded in `_launch` and `_rates` | `minWeeks = 2`, `maxWeeks = 50`; rate rows up to 4 weeks `rateBp * 12 / 15`, up to 15 weeks `rateBp * 13 / 15`, up to 30 weeks `rateBp * 14 / 15`, up to 50 weeks `rateBp` (integer division); `maxRateBp = rateBp`; `multiplierBp` = the profile table | In code |
| Treasury lock | hard-coded in `_distribute` | `VestingWallet` with beneficiary `treasury`, start = block time of `create`, duration `YEAR` | In code |
| Reserved symbols | hard-coded in `_checkForm` | `ROMUL`, `DAI`, `USDT`, `USDC` | In code |
| Reserved words | hard-coded in `_hasWord`, `_isCoin` | The letters `romul` in a row; the whole name or symbol equal (A-Z lowered) to `btc`, `eth`, `wbtc`, `weth`, `bitcoin`, `ethereum`, `ether`, `wrapped bitcoin`, `wrapped ether` | In code |

Constructor reverts, in code order: `ZeroAddress` if any of the seven arguments is the zero address; `BadBasePair`;
`BadRootStaking`; `BadVault`.

## Mutable state

| State | Who changes it | Direction |
| --- | --- | --- |
| `isOpen` | treasury by `open` | Once, from `false` to `true` |
| `isTeam[account]` | treasury by `setTeam` | Freely, at any time, also after `open` |
| `isAsset[asset]` | `create` | Only to `true`, for the new token and its pair; never cleared |
| `_symbols[keccak256(symbol)]` (read by `symbolTaken`) | `create` | Only to `true`; never cleared |
| `_tokens` (product list) | `create` | Append only, one token per product |
| `_products[token]` | `create` | Written once per token, in the transaction that creates it; never changed afterwards |

The factory has no function that moves tokens other than the transfers inside `create`. Tokens sent to the factory
from outside stay there.

## Write functions

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `setTeam(address account, bool enabled)` | `0x092545ce` | treasury | `isTeam[account] = enabled` | `TeamSet` | `NotTreasury` if `msg.sender != treasury` |
| `open()` | `0xfcfff16f` | treasury | `isOpen = true` | `Opened` | `NotTreasury` if `msg.sender != treasury`; `AlreadyOpen` if `isOpen` |
| `create((string name, string symbol, uint256 supply, uint256 minAmount, uint256 romulAmount, uint8 profile, uint16 rateBp, uint16 pairBp, uint16 handBp, (address recipient, uint16 bp, uint8 termYears)[] locks, uint16[20] shareBp, bool keyRomul, uint256[20] thresholds, uint16 lpBurnBp, (address recipient, uint16 bp, uint8 termYears)[] lpLocks, bool startChain) p)` | `0x84aa4a03` | anyone when `isOpen`; before that only accounts with `isTeam` | Creates the product token, pair, LP locks, staking, treasury lock and token locks; moves `romulAmount` ROMUL from the caller to the pair; sets `isAsset` for the token and the pair; marks the symbol; stores the product record; returns the token address | `ProductCreated`; see the list below for events of called contracts | See the list below |

Fields of `Params p`:

- `name`: token name, 1 to 32 bytes of A-Z, a-z, 0-9 and space, not starting or ending with a space.
- `symbol`: token symbol, 2 to 10 bytes of A-Z and 0-9.
- `supply`: whole supply in token units (18 decimals), from `MIN_SUPPLY` to `MAX_SUPPLY`.
- `minAmount`: minimum stake of the product staking, from `1e18` to `supply / 100_000`.
- `romulAmount`: ROMUL taken from the caller by `transferFrom` into the pair; the caller approves the factory first.
- `profile`: 0, 1 or 2; selects the multiplier table and the default rate.
- `rateBp`: top staking rate in basis points; 0 means the default rate of the profile; otherwise from 25 to 300.
- `pairBp`: part of the supply put into the pair, basis points, not 0.
- `handBp`: part of the supply sent to the caller, basis points, may be 0.
- `locks`: up to 10 token locks; each `VestingWallet` gets `supply * bp / 10000` for `termYears` (1 to 5) years from
  the block time; `recipient` 0 means the caller.
- `shareBp`: partner shares of the 20 levels, basis points; all 0 means no partner program.
- `keyRomul`: with a partner program, use `rootStaking` as key staking and the `LADDER` thresholds.
- `thresholds`: level thresholds of the partner program when `keyRomul` is false.
- `lpBurnBp`, `lpLocks`: split of the LP tokens; `lpBurnBp` plus the sum of `lpLocks[i].bp` must equal 10000.
- `startChain`: register the caller in `Marketing` as a partner without a parent when the caller is not registered.

Amounts computed by `create` (integer division, `BP = 10000`):

- `pairAmount = supply * pairBp / BP`, `handAmount = supply * handBp / BP`, `protocolHalf = supply * 50 / BP`.
- `rest = supply - pairAmount - handAmount - 2 * protocolHalf - sum(supply * locks[i].bp / BP)`.
- `shareSum = sum(shareBp[i])`; `rewards = rest * BP / (BP + shareSum)`; `partnerBudget = rest - rewards`.
- `rateBp` = `Params.rateBp`, or the profile default when it is 0.

Checks and reverts of `create`, in code order:

1. `NotTeam`: `!isOpen && !isTeam[msg.sender]`.
2. `BadName`: name length 0 or above 32 bytes, or first or last byte is a space, or any byte outside A-Z, a-z, 0-9,
   space.
3. `BadSymbol`: symbol length below 2 or above 10 bytes, or any byte outside A-Z, 0-9.
4. `ReservedSymbol`: symbol equals `ROMUL`, `DAI`, `USDT` or `USDC`.
5. `ReservedWord`: `!isTeam[msg.sender]` and (name contains the word, or symbol contains the word, or name is a coin
   name, or symbol is a coin name). The word check skips spaces, reads `I` and `1` as `l`, `0` as `o`, other A-Z as
   lower case, and matches `romul` in a row. The coin check lowers A-Z and compares the whole string with the list
   in Frozen at creation.
6. `SymbolTaken`: the symbol was used by an earlier product.
7. `BadSupply`: `supply < MIN_SUPPLY` or `supply > MAX_SUPPLY`.
8. `BadMinAmount`: `minAmount < 1e18` or `minAmount > supply / 100_000`.
9. `BadProfile`: `profile > 2`.
10. `BadRate`: `rateBp != 0` and (`rateBp < 25` or `rateBp > 300`).
11. `locks`: `TooManyLocks` if longer than 10; then for each lock in order `BadLockTerm` if `termYears == 0` or
    `termYears > 5`, `ZeroLockShare` if `bp == 0`.
12. `lpLocks`: the same three checks; then `BadLpShares` if `lpBurnBp + sum(lpLocks[i].bp) != 10000`.
13. `ZeroPairShare`: `pairBp == 0`.
14. `OverAllocated`: `100 + pairBp + handBp + sum(locks[i].bp) > 10000`.
15. Partner program (`top` = largest of `thresholds`):
    - `shareSum == 0`: `KeyWithoutProgram` if `keyRomul`; `ThresholdsNotZero` if `top != 0`. Effective thresholds
      are all 0.
    - `shareSum != 0` and `keyRomul`: `ThresholdsNotZero` if `top != 0`. Effective threshold of level `i + 1` is
      `LADDER[i] * 1000e18`.
    - `shareSum != 0` and not `keyRomul`: `ThresholdAboveSupply` if `top > supply / 10000`; then, level by level,
      `BadThreshold(level)` for the first threshold that is not 0 and below `minAmount` (`level` counts from 1).
      Effective thresholds are `thresholds`.
16. `EmptyBasePair`: a reserve of `basePair` is 0. `EntryTooSmall(daiValue)`:
    `daiValue = romulAmount * reserveDai / reserveRomul` (current reserves of `basePair`) is below `100e18`.
17. `NotCovered(rewards, required)`: with `L` = length of the profile table, `tableSum` = sum of its values,
    `horizon = L * 7`,
    `avg(a, T) = T <= horizon ? a * T / (2 * horizon) : a * (2 * T - horizon) / (2 * T)`,
    `locked = avg(protocolHalf, 365) + sum(avg(supply * locks[i].bp / BP, termYears * 365))`,
    `circ = supply - rewards - partnerBudget - locked`, `need = 2400 * circ * rateBp * tableSum`; reverts if
    `rewards * 1e12 < need`, with `required = ceil(need / 1e12)`.
18. `RewardsBelowFloor`: `rewards * 10000 < 2000 * supply`.
19. `CreatorShareTooHigh`: `handAmount * 60 + sum(supply * locks[i].bp / BP * (60 / termYears)) > 2 * 60 * pairAmount`
    (`60 / termYears` in integer division).
20. `PairInUse(pair)`: a pair of the token and ROMUL already exists on `pairFactory` and its LP `totalSupply()` is
    not 0. A missing pair is created.
21. Reverts of called contracts, passed through: ROMUL `transferFrom` from the caller (allowance or balance too
    small); `UniswapV2Pair.mint`; `Marketing.registerProduct` (`NotFactory` when `Marketing` is not sealed or its
    `factory` is not this contract; `BadShares` when a share is above the share of the level before or the shares sum
    above 10000; `BadThresholds` when an effective threshold is below the one of the level before; `OutflowTooHigh`
    when `rateBp * (10000 + shareSum) > 300 * 10000`; `NotTemplate(staking)` when the built staking's code hash is not
    `templateCodeHash`); `Vault.deposit` (`NotSealed`, `NoWeight`, `NotAccepted` when
    `Vault.factory()` is not this contract); `Marketing.startChain` (`NotFactory`, `NotSealed`).
22. `SafeERC20FailedOperation`, `AddressEmptyCode`, `FailedInnerCall`: from `SafeERC20`, see Errors.

Steps of `create` after the checks, in code order:

1. `ProductDeployer.issueToken(name, symbol, supply)`: new `ProductToken`, whole supply to the factory. The symbol is
   marked taken; `creator = msg.sender`.
2. Pair: `getPair(token, romul)`, or `createPair(token, romul)` when none. `pairAmount` of the token from the factory
   and `romulAmount` ROMUL from the caller go to the pair; `mint(factory)`. For each `lpLocks[i]`: new
   `VestingWallet` (recipient or caller, start = block time, duration `termYears * YEAR`) receives
   `lp * bp / 10000` LP. The LP left, if not 0, goes to the zero address.
3. `isAsset[token] = true`, `isAsset[pair] = true`.
4. `Marketing.registerProduct(config, keyRomul ? rootStaking : address(0), shareBp, effective thresholds)`; the
   factory approves and calls `Staking.fundRewards(rewards)`; when `shareSum != 0` it approves and calls
   `Marketing.fundMarketing(staking, partnerBudget)`.
5. Treasury lock: new `VestingWallet(treasury, block time, YEAR)` receives `protocolHalf`; `Vault.deposit(token,
   protocolHalf)`; `handAmount` to the caller when not 0; for each `locks[i]` a new `VestingWallet` (recipient or
   caller, start = block time, duration `termYears * YEAR`) receives `supply * bp / 10000`.
6. When `startChain` and `!Marketing.isRegistered(msg.sender)`: `Marketing.startChain(msg.sender)`.
7. The product record is stored, the token is appended to the list, `ProductCreated` is emitted.

Events of called contracts in `create`: `Transfer` of the token, ROMUL and the pair, `Approval` of the token, `PairCreated`
(new pair), `Mint` and `Sync` of the pair, `Funded` of the staking, `Funded` of `Marketing` (partner program),
`Deposited` of `Vault`, `Registered` of `Marketing` (`startChain`), `OwnershipTransferred` of each new
`VestingWallet`.

## Read functions

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `LOAD_BP()` | `0xe8f86e4f` | `uint256` | `2400` |
| `MIN_REWARDS_BP()` | `0xaada9a65` | `uint256` | `2000` |
| `CREATOR_K()` | `0xa4814551` | `uint256` | `2` |
| `PROTOCOL_BP()` | `0x85d239bf` | `uint256` | `100` |
| `MIN_ENTRY_DAI()` | `0xdca4bcb2` | `uint256` | `100000000000000000000` |
| `MAX_LOCKS()` | `0xd3229343` | `uint256` | `10` |
| `MAX_LOCK_YEARS()` | `0x7eb73388` | `uint256` | `5` |
| `YEAR()` | `0x83914540` | `uint256` | `31536000` seconds |
| `MIN_SUPPLY()` | `0x35917c64` | `uint256` | `1000000000000000000000000` |
| `MAX_SUPPLY()` | `0x32cb6b0c` | `uint256` | `1000000000000000000000000000000` |
| `MIN_RATE_BP()` | `0x07d79662` | `uint256` | `25` |
| `MAX_RATE_BP()` | `0xa246dcbf` | `uint256` | `300` |
| `romul()` | `0xf66fdc64` | `address` | Immutable |
| `dai()` | `0xf4b9fa75` | `address` | Immutable |
| `basePair()` | `0x5930919b` | `address` | Immutable |
| `pairFactory()` | `0xe14f870d` | `address` | Immutable |
| `marketing()` | `0x2d3e474a` | `address` | Immutable |
| `rootStaking()` | `0xe917f858` | `address` | Immutable |
| `vault()` | `0xfbfa77cf` | `address` | Immutable |
| `treasury()` | `0x61d027b3` | `address` | Immutable; `Marketing.treasury()` at construction |
| `deployer()` | `0xd5f39488` | `address` | Immutable; the `ProductDeployer` of this factory |
| `isOpen()` | `0x47535d7b` | `bool` | `true` after `open` |
| `isTeam(address account)` | `0x24851914` | `bool` | Set by `setTeam` |
| `isAsset(address asset)` | `0xc87fa42a` | `bool` | `true` for each product token and product pair made here |
| `productCount()` | `0xe0f6ef87` | `uint256` | Number of products |
| `productAt(uint256 index)` | `0xcfd01db9` | `Product` record | Product number `index` in creation order; an index not below `productCount()` reverts with a Panic (array index), no custom error |
| `productOf(address token)` | `0x9199607b` | `Product` record | `UnknownProduct` if `token` was not made here |
| `symbolTaken(string symbol)` | `0x41b488ce` | `bool` | `true` if a product with exactly this symbol exists |
| `profile(uint8 id)` | `0xef14e079` | `uint16[] multiplierBp`, `uint16 rateBp` | `pure`; the multiplier table and the default rate of profile `id`; `BadProfile` if `id > 2` |

Fields of the `Product` record (`productAt`, `productOf`):

- `creator`: caller of `create`.
- `token`, `pair`, `staking`: the product token, its pair with ROMUL, its staking.
- `treasuryLock`: the one-year `VestingWallet` of the treasury.
- `tokenLocks`: `VestingWallet` addresses of `locks`, in input order.
- `lpLocks`: `VestingWallet` addresses of `lpLocks`, in input order.
- `rateBp`: effective top rate.
- `rewards`: amount funded to the staking reward budget by `create`.
- `partnerBudget`: `rest - rewards`; funded to `Marketing` only when `shareSum != 0` (it is 0 otherwise).
- `thresholds`: effective level thresholds passed to `Marketing`.
- `params`: copy of the `Params` given to `create` (with `thresholds` as given, all 0 under `keyRomul`).

## Events

| Signature | Emitted when | Fields |
| --- | --- | --- |
| `ProductCreated(address indexed creator, address indexed token, address pair, address staking)` | End of each `create` | Caller, product token, pair, staking |
| `TeamSet(address indexed account, bool enabled)` | `setTeam` | Account, new value |
| `Opened()` | `open` | none |

## Errors

| Error | Condition |
| --- | --- |
| `ZeroAddress()` | Constructor: any argument is the zero address |
| `BadBasePair()` | Constructor: `IUniswapV2Factory(pairFactory).getPair(romul, dai) != basePair` |
| `BadRootStaking()` | Constructor: `Marketing.product(rootStaking)` returns `isProduct = false`, or `IStaking(rootStaking).stakeToken() != romul` |
| `BadVault()` | Constructor: `IVault(vault).marketing() != marketing` |
| `NotTreasury()` | `setTeam`, `open`: `msg.sender != treasury` |
| `AlreadyOpen()` | `open`: `isOpen` is already `true` |
| `NotTeam()` | `create`: `!isOpen && !isTeam[msg.sender]` |
| `BadName()` | `create`: name empty, longer than 32 bytes, first or last byte a space, or a byte outside A-Z, a-z, 0-9, space |
| `BadSymbol()` | `create`: symbol shorter than 2 or longer than 10 bytes, or a byte outside A-Z, 0-9 |
| `ReservedSymbol()` | `create`: symbol is `ROMUL`, `DAI`, `USDT` or `USDC` |
| `ReservedWord()` | `create`: caller not in `isTeam` and name or symbol contains `romul` (word check) or is a coin name |
| `SymbolTaken()` | `create`: symbol already used by a product of this factory |
| `BadSupply()` | `create`: `supply < MIN_SUPPLY` or `supply > MAX_SUPPLY` |
| `BadMinAmount()` | `create`: `minAmount < 1e18` or `minAmount > supply / 100_000` |
| `BadProfile()` | `create`: `profile > 2`; `profile(id)`: `id > 2` |
| `BadRate()` | `create`: `rateBp != 0` and outside 25 to 300 |
| `TooManyLocks()` | `create`: `locks` or `lpLocks` longer than `MAX_LOCKS` |
| `BadLockTerm()` | `create`: a lock of `locks` or `lpLocks` with `termYears == 0` or `termYears > MAX_LOCK_YEARS` |
| `ZeroLockShare()` | `create`: a lock of `locks` or `lpLocks` with `bp == 0` |
| `BadLpShares()` | `create`: `lpBurnBp + sum(lpLocks[i].bp) != 10000` |
| `ZeroPairShare()` | `create`: `pairBp == 0` |
| `OverAllocated()` | `create`: `PROTOCOL_BP + pairBp + handBp + sum(locks[i].bp) > 10000` |
| `KeyWithoutProgram()` | `create`: all `shareBp` are 0 and `keyRomul` is set |
| `ThresholdsNotZero()` | `create`: a threshold is not 0 while all `shareBp` are 0, or while `keyRomul` is set |
| `ThresholdAboveSupply()` | `create`: partner program without `keyRomul` and the largest threshold is above `supply / 10000` |
| `BadThreshold(uint256 level)` | `create`: partner program without `keyRomul` and the threshold of `level` (from 1) is not 0 and below `minAmount`; the first such level |
| `EmptyBasePair()` | `create`: a reserve of `basePair` is 0 |
| `EntryTooSmall(uint256 daiValue)` | `create`: `romulAmount * reserveDai / reserveRomul < MIN_ENTRY_DAI` |
| `NotCovered(uint256 rewards, uint256 required)` | `create`: `rewards * 1e12 < LOAD_BP * circ * rateBp * tableSum` (formula in Write functions) |
| `RewardsBelowFloor()` | `create`: `rewards * 10000 < MIN_REWARDS_BP * supply` |
| `CreatorShareTooHigh()` | `create`: weighted creator share above `CREATOR_K * 60 * pairAmount` (formula in Write functions) |
| `PairInUse(address pair)` | `create`: the token / ROMUL pair exists and its LP `totalSupply()` is not 0 |
| `UnknownProduct()` | `productOf`: no product with this token |
| `SafeERC20FailedOperation(address token)` | `SafeERC20`: a token call returned data that decodes to `false` |
| `AddressEmptyCode(address target)` | `SafeERC20` through `Address.functionCall`: the call succeeded with empty return data and `target` has no code |
| `FailedInnerCall()` | `SafeERC20` through `Address.functionCall`: the call failed with empty revert data |
| `AddressInsufficientBalance(address account)` | `Address.functionCallWithValue`: balance below the value sent; every call here sends value 0, so not reachable |

## Rights

The treasury (`treasury()`, read from `Marketing` at construction, immutable) holds `setTeam` and `open`.

- `setTeam` lets marked accounts call `create` before `open` and skips the reserved word check for them. It can be
  changed at any time.
- `open` lets anyone call `create`; it cannot be undone.
- The treasury cannot change any address, constant or product record, cannot move tokens, cannot pause and cannot
  stop `create` after `open`. The treasury role cannot be given up or moved: there is no function for it.

A product creator has no rights in the factory after `create`. Each `VestingWallet` made by `create` is owned by its
beneficiary (OpenZeppelin `Ownable`); the factory keeps no right over it.

## Interactions

Calls made by the factory:

- Constructor: `IUniswapV2Factory(pairFactory).getPair(romul, dai)`; `Marketing.product(rootStaking)`;
  `IStaking(rootStaking).stakeToken()`; `Vault.marketing()`; `Marketing.treasury()`;
  `IUniswapV2Pair(basePair).token0()`; creates `ProductDeployer`.
- `create`: `ProductDeployer.issueToken`, `ProductDeployer.createLock`; `IUniswapV2Factory.getPair`,
  `createPair`; `IUniswapV2Pair.totalSupply`, `mint`, `transfer` (LP); `IUniswapV2Pair(basePair).getReserves`;
  `ProductToken.transfer`, `approve`; ROMUL `transferFrom` (caller to pair); `Marketing.registerProduct`,
  `fundMarketing`, `isRegistered`, `startChain`; `Staking.fundRewards`; `Vault.deposit`.

Calls made to the factory:

- `Vault.accepts(asset)` calls `isAsset(asset)` on `Vault.factory()`.
- `Router.protocolPair` calls `isAsset(pair)` on `Marketing.factory()` with a 30,000 gas limit.
- `ProductLens` calls `isAsset(token)` on `Marketing.factory()` with a 30,000 gas limit.
- `Marketing.registerProduct` (after seal) and `Marketing.startChain` accept only `Marketing.factory()` as caller.
- `ProductDeployer.issueToken` and `createLock` accept only this factory as caller.

## How to verify

1. `romul()`, `dai()`, `basePair()`, `pairFactory()`, `marketing()`, `rootStaking()`, `vault()`: equal to the
   manifest; `IUniswapV2Factory(pairFactory()).getPair(romul(), dai())` equals `basePair()`.
2. `treasury()` equals `Marketing(marketing()).treasury()`; `Vault(vault()).marketing()` equals `marketing()`.
3. `ProductDeployer(deployer()).factory()` equals the factory address.
4. Constants: `LOAD_BP()` 2400, `MIN_REWARDS_BP()` 2000, `CREATOR_K()` 2, `PROTOCOL_BP()` 100, `MIN_ENTRY_DAI()`
   `100000000000000000000`, `MAX_LOCKS()` 10, `MAX_LOCK_YEARS()` 5, `YEAR()` 31536000, `MIN_SUPPLY()`
   `1000000000000000000000000`, `MAX_SUPPLY()` `1000000000000000000000000000000`, `MIN_RATE_BP()` 25,
   `MAX_RATE_BP()` 300.
5. `profile(0)`, `profile(1)`, `profile(2)`: tables of 291, 195 and 148 values; rates 150, 225, 300; `profile(3)`
   reverts `BadProfile`.
6. `Marketing(marketing()).factory()` and `Vault(vault()).factory()` both equal the factory address (`create` needs
   both).
7. `isOpen()`; `isTeam(account)` for the accounts in the `TeamSet` logs, last value per account.
8. For each `i < productCount()`, `r = productAt(i)`:
   - `isAsset(r.token)` and `isAsset(r.pair)` are `true`; `symbolTaken(r.params.symbol)` is `true`;
     `productOf(r.token)` equals `r`.
   - `IUniswapV2Factory(pairFactory()).getPair(r.token, romul())` equals `r.pair`.
   - `ProductToken(r.token).totalSupply()` equals `r.params.supply`; `ProductToken(r.token).balanceOf(factory)` is 0
     unless tokens were sent to the factory from outside.
   - `Marketing.product(r.staking)` returns `isProduct = true`, `shareBp = r.params.shareBp`,
     `depthThreshold = r.thresholds`, and `keyStaking = rootStaking()` when `r.params.keyRomul`, else `r.staking`.
   - `Staking(r.staking).stakeToken()` and `rewardToken()` equal `r.token`; `maxRateBp()` equals `r.rateBp`;
     `minWeeks()` 2; `maxWeeks()` 50; `minAmount()` equals `r.params.minAmount`.
   - `VestingWallet(r.treasuryLock).owner()` equals `treasury()` and `duration()` is 31536000; each
     `VestingWallet` in `r.tokenLocks` and `r.lpLocks` has `duration()` equal to `termYears * 31536000` of the
     matching input lock.
9. The `ProductCreated` logs of the factory number `productCount()`, in the order of `productAt`.
