# Integration

For applications and agents. Addresses of the core and of the lens are in the manifest; `core()` of the lens returns the
addresses of the router, the vault and `VaultLens`. Signatures and fields: [contracts/README.md](contracts/README.md).
Every Lens and VaultLens field equals a direct read of the core or arithmetic on such reads.

## Lens answers

| Call | Answer |
| --- | --- |
| `core()` | Addresses and constants of the core: token supply, marketing creator, factory and seal, root staking constants and terms, pair tokens, router settings, vault start and seal |
| `system()` | Registered accounts, partners, total staked, reward budget, obligations, position count |
| `stakingStats(address)` | The same fields for the product passed, without the registry counts |
| `account(address,address,uint256,uint256)` | For the product passed: registry entry, partner flag, ROMUL balance, stake, a page of positions with claimable income, vault weight, partner payouts |
| `market()` | ROMUL/DAI reserves, price, cumulative prices, LP supply |
| `quote(address,address,uint256,address)` | Output of a swap along the router route and the fee for that account; zero output when the route has an adapter leg |
| `products(uint256,uint256)` | A page of the product list |
| `budgetOf(address)` | Marketing budget of a product: budget, reserved, paid |
| `levels(address,address)`, `marks(address,address,uint8)` | Partner payouts by level for the product passed: rates and sums, the marked hours of a level's schedule |
| `downlineCounts(address,address,uint8)`, `downlineAt(address,address,uint8,uint256,uint256)`, `downlineStaked(address,address,uint8,uint256,uint256)` | Accounts below an account by level: counts, a page of accounts with their stake in the product passed, the stake sum of a page |

The first argument of the answers that depend on a product is the product's staking address; an address that is not a
registered product reverts `NotProduct()`, except `budgetOf(address)`, which returns zeros.

## VaultLens answers

| Call | Answer |
| --- | --- |
| `vaultOf(address,uint256,uint256)` | The account's share of the common pool for a page of assets |
| `cellsOf(address,uint256,uint256)` | The account's cell balances with DAI values |
| `vaultHeld(uint256,uint256)` | What the common pool holds, with DAI values |
| `receivedOf(address)` | What the account has in the root staking, valued in DAI |
| `valueDai(address,uint256)` | DAI value of an amount of an asset; zero for an asset it cannot value |

## Direct reads

| Contract | Reads |
| --- | --- |
| Staking | `position(uint256)`, `positionsOf(address,uint256,uint256)`, `claimable(uint256)`, `rewardBudget()`, `obligations()`, `rateForTerm(uint16)`, `multiplierAt(uint256)`, `genesis()` |
| Marketing | `isRegistered(address)`, `isPartner(address)`, `parentOf(address)`, `claimableOf(address,address)`, `factory()`, `downlineCount(address,uint8)`, `downlineOf(address,uint8,uint256,uint256)`, `marksOf(address,address,uint8)` |
| Vault | `claimableOf(address,address)`, `accepts(address)`, `start()` |
| Router | `feeFor(address,address,address)`, `protocolPair(address,address)`, `adapter()`, `feeBp(address,address,bool)`, `feeEntries(uint256,uint256)`, `defaultFeeBp(bool)`, `feeRecipient()`, `MAX_FEE_BP()` |

## Write functions

| Contract | Function | Who |
| --- | --- | --- |
| Staking | `open(address,uint256,uint16,address)`, `openWithPermit(address,uint256,uint16,address,uint256,uint8,bytes32,bytes32)` | Anyone |
| Staking | `claim(uint256)`, `claimMany(uint256[])` | Position holder; every position of the list |
| Staking | `fundRewards(uint256)` | Anyone |
| Marketing | `claim(address)` | Partner, for one product |
| Marketing | `accrue(address,address)`, `accrueLevel(address,address,uint8,uint64)`, `fundMarketing(address,uint256)` | Anyone |
| Router | `swapExactTokens(address,address,uint256,uint256,address,uint256)`, `swapExactTokensWithPermit(address,address,uint256,uint256,address,uint256,uint8,bytes32,bytes32)` | Anyone |
| Router | `addLiquidity(address,address,uint256,uint256,uint256,uint256,address,uint256)`, `removeLiquidity(address,address,uint256,uint256,uint256,address,uint256)`, `removeLiquidityWithPermit(address,address,uint256,uint256,uint256,address,uint256,uint8,bytes32,bytes32)` | Anyone, pairs of the protocol |
| Vault | `deposit(address,uint256)`, `credit(address,address[],uint256[])` | Anyone, accepted assets |
| Vault | `claim(address)` | Pool member or cell holder |

## Sequences

Open a position:
1. Read `minWeeks()`, `maxWeeks()`, `minAmount()` and the rate: `rateForTerm(uint16)` times `multiplierAt(uint256)` for the current week from `genesis()`. An opening whose whole income does not fit in `rewardBudget()` less `obligations()` reverts `InsufficientFunds()`.
2. Approve the staking contract for the amount, or sign a permit.
3. Call `open(address,uint256,uint16,address)`. A new account opening for itself passes a partner as the last argument to enter the registry, or the zero address. A position for another account requires that account to be registered.
4. The opening reports to the marketing contract in the same call; a failure of the report reverts the opening. The report reserves the partner streams of the opening from the product's marketing budget, all together, or none when the free budget is short; the position opens either way.
   An opening that enters the registry also writes the account into the lists by level of up to 20 accounts above it,
   with the gas of the opening itself; estimate the gas of each opening rather than reuse one limit.

Claim:
1. Read `claimable(uint256)`.
2. The holder calls `claim(uint256)`. All accrued income is paid; from the end of the position, the opening plus the term rounded up to a whole hour, the principal comes back in the same call.

Claim several positions:
1. Read `positionsOf(address,uint256,uint256)` and `claimable(uint256)`.
2. The holder calls `claimMany(uint256[])` with the ids: each is claimed as by `claim(uint256)`, in list order, in one
   transaction; one failing id reverts the whole call.

Read the structure below an account:
1. `downlineCounts(address,address,uint8)` of the Lens gives the number of accounts at each level, read ready from
   the marketing contract; it gives no stake sums.
2. `downlineAt(address,address,uint8,uint256,uint256)` gives the accounts of a level by pages with each account's stake
   in the product, positions and direct invitees.
3. `downlineStaked(address,address,uint8,uint256,uint256)` gives the stake sum of a page; the stake of a level is the
   total over pages that cover the number of accounts from step 1.
4. The events `Registered` and `Streamed` of the marketing contract give the same structure and the streams over time.

Swap:
1. Read `quote(address,address,uint256,address)` of the Lens, or `protocolPair(address,address)` and `feeFor(address,address,address)` of the router.
2. Approve the router, or sign a permit.
3. Call `swapExactTokens(address,address,uint256,uint256,address,uint256)` with a minimum output and a deadline. The swap goes in one call along the chain external stables ↔ DAI ↔ ROMUL ↔ product tokens: pair legs through pairs of the protocol, stable legs through the adapter.

Add liquidity:
1. Read `protocolPair(address,address)` of the router; zero means no liquidity route. Read `getReserves()` of the pair; an empty pair takes both amounts as given, otherwise the side above the reserve ratio is cut.
2. Approve the router for both tokens.
3. Call `addLiquidity(address,address,uint256,uint256,uint256,uint256,address,uint256)` with desired amounts, minimums and a deadline. The tokens go from the caller to the pair and the pair mints LP to `to` in the same call; no fee is taken.

Remove liquidity:
1. Read `protocolPair(address,address)`, then `balanceOf(address)`, `totalSupply()` and `getReserves()` of the pair for the expected amounts.
2. Approve the router for the LP, or sign a permit of the pair's LP token.
3. Call `removeLiquidity(address,address,uint256,uint256,uint256,address,uint256)`, or `removeLiquidityWithPermit(address,address,uint256,uint256,uint256,address,uint256,uint8,bytes32,bytes32)`, with minimums and a deadline. The LP go from the caller to the pair and the pair pays both tokens to `to` in the same call; no fee is taken.

Router fee settings:
1. `feeEntries(uint256,uint256)` lists the entries that are set, each with the input token, the output token, the
   partner flag and the fee in bp; `feeBp(address,address,bool)` reads one entry and whether it is set.
2. Where no entry is set, `defaultFeeBp(bool)` applies, for partners and for the rest; `MAX_FEE_BP()` is the ceiling of
   every fee; `feeRecipient()` receives the fees.
3. `feeFor(address,address,address)` gives the fee one account pays for a direction without a quote; `quote` of the
   Lens gives the same fee with the output.

Claim from the vault:
1. Read `claimableOf(address,address)` of the vault, or `vaultOf` and `cellsOf` of VaultLens.
2. After `start()`, call `claim(address)` for each asset. One call pays both the pool share and the cell.
