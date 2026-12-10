# Invariants

What never changes in Romul Protocol, and how to check it from the state of the chain. Written from the code of this
repository and the contract references in `docs/contracts/`; values fixed at deployment are not written here: see the
manifest.

Each invariant has a number, one statement, a check and a line saying whether the attestation script checks it. Numbers:
`T` token, `M` marketing contract, `S` staking, `W` vesting wallet, `G` treasury wallet, `A` pair and pair factory.
Within a contract the invariants are grouped: frozen at creation, rights, money. The order of contracts is the reading order of `docs/contracts/README.md`.

## How to run the check

```
cd test
npm install
node build.js
node attest.js --rpc <url> --manifest <file>
```

`test/attest.js` reads only state: `eth_chainId`, `eth_getBlockByNumber` (the latest block, once), then `eth_getCode`
and `eth_call` at that block. It needs no key and sends no transaction. The number of reads grows with the number of
products and vesting wallets, not with the number of positions or accounts. The RPC must serve the state of that block
for the whole run; a node that drops state of recent blocks needs an archive endpoint. Block time in the checks is the
time of that block. It prints one line per invariant and instance (number, `PASS` or
`FAIL`, observed values), then a total, and exits with a non-zero code on any `FAIL`.

Rules the checks follow:

- **State, not history.** The script does not read logs.
- **Code.** The runtime code at an address equals the build artifact of `test/build.js` byte for byte, except inside
  immutable windows: the 32-byte ranges the compiler lists in `immutableReferences` of the build, where it writes
  immutable values at deployment. Each window must hold the value of the immutable it belongs to, as its getter returns
  it (for the token, the EIP-712 value of that immutable made from its name, version, chain id and address); the
  values are checked against the manifest by the next invariants. With equal code, what the build ABI says about a contract holds for the address.
- **Same in every block.** Immutables and values the code writes only once are the same in every block once they
  equal the manifest in one; the script reads one block.
- **Trust boundary.** The treasury wallet is the beneficiary of every vesting wallet of the manifest and may hand the
  role to a recipient. It spends what the schedules release at its own policy; the cap is the speed of release: by any
  date the treasury has received from its vesting wallets no more than what their schedules have vested (W-1, W-2,
  T-2), whatever it spends it on. ROMUL added to a vesting wallet raises what it vests and so speeds its schedule up. A
  product's terms (curve, key staking, rates within the ceiling) are the factory's economics, and the core does not
  judge them. What is left of the product fund and of the distribution on the treasury balance is a named trust point:
  `docs/TRUST.md`, Product fund and distribution.

## Manifest

A JSON file with the network, the deployed addresses and the expected values: `manifest.json` at the root of the
repository.

| Field | Meaning |
| --- | --- |
| `chainId` | Network; the script stops when the RPC reports another chain |
| `creator`, `treasury` | Deployer of the marketing contract, rights holder until its seal; address of the treasury wallet |
| `token` | ROMUL address |
| `sections` | Amounts of the supply sections, all seven required (T-2): `rootRewards`, `ecosystemReserve`, `lpStakingProgram`, `liquidityVesting`, `distributionVesting`, `team`, `directMarketing` |
| `dai` | DAI address |
| `stakingDeployer` | Address of the staking deployer bound to the marketing contract |
| `marketing` | Address; treasury; product factory (`null` = not written yet) |
| `rootStaking` | Address and every constructor value: tokens (each must equal the ROMUL address), marketing contract, genesis, rate table, curve, bounds |
| `pairFactory` | Address, fee receiver |
| `pair` | ROMUL–DAI pair address |
| `vestings` | Per vesting wallet: name (unique), section or token, address, start, duration. The section is one of `ecosystemReserve`, `lpStakingProgram`, `liquidityVesting`, `distributionVesting`, `team`, `directMarketing`; each of them has at least one wallet, a section may have several (T-2). A wallet of another token has `token`, the address of that token, and `amount` instead of a section: T-2 does not count it, W-1 and W-2 check it, A-6 checks its amount |
| `burnedLp` | Per product pair whose starting LP were burned in full: name, token, pair, token and ROMUL amounts put in at creation (A-6) |
| `multisig` | Treasury wallet: address |
| `lens` | Lens address, for applications and agents; not checked |

## RomulToken

### Frozen at creation

#### T-1 The runtime code is the build
Check: the code at the token address equals `RomulToken` of the build outside immutable windows.
Script: yes (T-1).

With this code it holds that: the token has no function to mint, burn, pause or own it; the whole supply,
700 000 000 ROMUL, is minted once, in the constructor, to one recipient; its name is `Romul`, its symbol `ROMUL`, its
decimals 18; the permit domain is the name `Romul`, the version `1`, the chain id of the network and the token address.

### Money

#### T-2 The sections of the supply are on chain
Check: the manifest has the seven sections, its vesting wallets have unique names and each has either a known section
or a token other than ROMUL, and every section but `rootRewards` has at least one wallet (Manifest, above), else `FAIL`;
for each
vested section of the manifest, the sum over its vesting wallets of the ROMUL balance plus
`released(address token)` for ROMUL is at least that section (`ecosystemReserve`, `lpStakingProgram`, `liquidityVesting`,
`distributionVesting`, `team`, `directMarketing`). `rootRewards` is put into the reward budget of the root staking at
deployment and spent by payouts: it is not held and T-2 does not compare it; that the reward budget covers the promised
income is S-3. The liquidity in the pair, the 3 000 000 ROMUL of liquidity sent to the treasury and the positions of the
distribution are handed over at deployment, not held, and are not sections of T-2.
Script: yes (T-2).

## Marketing

The partner program: the registry, product terms, marketing budgets and streams, used by factory products; the
root product registers with zero terms.

### Frozen at creation

#### M-1 The runtime code is the build
Check: the code at the marketing address equals `Marketing` of the build outside immutable windows; `stakingDeployer()`
equals the staking deployer of the manifest, its code equals `StakingDeployer` of the build and its `marketing()` is the
marketing contract.
Script: yes (M-1).

With this code it holds that: a parent given at a join (`joinFor(address account, address parent)`) is a partner, or the
join reverts `ParentNotPartner`; the product list only grows, and every product is a staking the marketing contract
deployed through its staking deployer from the template, with the template code hash, or the registration reverts
`NotTemplate`; the staking deployer builds only for the marketing contract; budget, reserved and paid of a product are
only ever increased, with paid ≤ reserved ≤ budget; the factory address is written at most once; once
`accrue(address account, address staking)` has brought every level of a product to the current time,
`claimableOf(address account, address staking)` is what `claim(address staking)` pays.

#### M-2 Rights holders are those published
Check: `creator()` equals `creator` of the manifest and `treasury()` equals `treasury` of the marketing contract in the
manifest. What each of them may do, and what the factory may do once written: `docs/TRUST.md`.
Script: yes (M-2).

### Rights

#### M-3 The registry is sealed
Check: `isSealed()` returns true: seeding and product registration by the creator have ended.
Script: yes (M-3).

#### M-4 The factory is the one published
Check: `factory()` equals the factory of the manifest, or the zero address when the manifest has `null`.
Script: yes (M-4).

### Money

#### M-5 The balance covers every budget less what was paid
Check: for each reward token of the listed products (`rewardToken()` of each staking), `balanceOf(address account)` of
the marketing contract is at least the sum over those products of budget − paid from `budgetOf(address staking)`.
Script: yes (M-5).

#### M-6 The template code hash is the build's
Check: `templateCodeHash()` equals the hash of the build's `Staking` runtime code.
Script: yes (M-6).

## Staking

Checked for the root staking of the manifest.

### Frozen at creation

#### S-1 The runtime code is the build
Check: the code at the staking address equals `Staking` of the build outside immutable windows.
Script: yes (S-1).

With this code it holds that: the staking has five write functions, `open`, `openWithPermit`, `claim`, `claimMany` and
`fundRewards`, and no owner; the rate of a position is the rate of its term times the curve multiplier of the week of
its opening, frozen in the position; income accrues by the second from the opening to the end of the position, the
opening plus the term rounded up to a whole hour, and the principal returns from that end; `totalStaked()` is the
principal of the positions not yet returned; `obligations()` is the income of all positions over their terms less what
was paid; an opening whose whole income does not fit in `rewardBudget()` less `obligations()` reverts
`InsufficientFunds`, so `obligations()` never exceeds `rewardBudget()`; a failure of the report of an opening to the
marketing contract reverts the opening.

#### S-2 The constants are those published
Check: `stakeToken()` and `rewardToken()` equal the ROMUL address and `marketing()` the marketing contract of the manifest;
these, `genesis()`, `maxRateBp()`, `minWeeks()`, `maxWeeks()`, `minAmount()`, `rateTable()` and `multipliers()` equal the manifest.
Script: yes (S-2).

### Money

#### S-3 The balance covers principal and reward budget, and the reward budget covers the promised income
Check: `obligations()` is at most `rewardBudget()`; when `stakeToken()` and `rewardToken()` are one token, its
`balanceOf(address account)` for the staking is at least `totalStaked()` + `rewardBudget()`; otherwise the stake token
balance is at least `totalStaked()` and the reward token balance at least `rewardBudget()`.
Script: yes (S-3).

## VestingWallet

Checked for every vesting wallet of the manifest, for ROMUL: those of liquidity, distribution, team, direct marketing,
the Ecosystem Reserve and the LP staking program; for LP of the ROMUL/DAI pair: the pair LP vesting of the treasury, whose
amount is A-6. The checks read the code, the start and the duration, not the balance, so a wallet whose schedule has
ended still passes.

### Frozen at creation

#### W-1 The runtime code is the build
Check: the code at the wallet address equals `VestingWallet` of the build (OpenZeppelin 5.0.2) outside immutable
windows.
Script: yes (W-1).

With this code it holds that: the wallet follows the OpenZeppelin schedule: nothing vests before `start()`, the
amount vests linearly over `duration()`, and `releasable(address token)` is what has vested less what was released;
every change of the beneficiary emits `OwnershipTransferred`.

#### W-2 Start and duration are those published
Check: `start()` and `duration()` equal the manifest.
Script: yes (W-2).

## Multisig

The treasury wallet of the manifest.

### Frozen at creation

#### G-1 The runtime code is the build
Check: the code at the wallet address equals `Multisig` of the build outside immutable windows; the window holds
`threshold()`.
Script: yes (G-1).

With this code it holds that: owners change only through the wallet itself, by
`replaceOwner(address old, address new_)`, which only the wallet may call; nothing writes the threshold.

## AMM

### Frozen at creation

#### A-1 The pair factory code is the build
Check: the code at the factory address equals `UniswapV2Factory` of the build.
Script: yes (A-1).

#### A-2 The pair code is the build
Check: the code at the pair address equals `UniswapV2Pair` of the build.
Script: yes (A-2).

With this code it holds that: the selectors of the pair and the pair factory are those of Uniswap V2
(`@uniswap/v2-core@1.0.1`); a pair, once created, is never removed from `allPairs`; the LP token is named `Romul LP`,
symbol `ROMUL-LP`.

#### A-3 The ROMUL–DAI pair is ours
Check: `getPair(address,address)` of ROMUL and DAI returns the pair of the manifest; the pair's `factory()` is the
factory; `token0()` and `token1()` are ROMUL and DAI, lower address first. On Arbitrum One (chain id 42161) `dai` of
the manifest is 0xDA10009cBd5D07dd0CeCc66161FC93D7c9000da1, the DAI of that network; on another chain this part is not
checked, and the output says so.
Script: yes (A-3).

### Rights

#### A-4 Nobody can change the fee receiver
Check: `feeToSetter()` returns the zero address.
Script: yes (A-4).

#### A-5 The protocol fee goes to the treasury
Check: `feeTo()` equals the treasury fee receiver of the manifest; with A-4 it is final.
Script: yes (A-5).

### Money

#### A-6 Locked and burned LP are on chain
Check: for each vesting wallet of the manifest with a `token`, its balance of that token plus `released(address token)`
for it is at least its `amount`; a wallet whose schedule has ended still passes, since what it released is counted. For
each pair of `burnedLp`, `getPair(address,address)` of ROMUL and its token returns that pair, and the pair's
`balanceOf(address)` for the zero address is at least the integer square root of `tokenAmount` times `romulAmount`:
the LP the pair minted for its starting liquidity, the minimum liquidity included. Nobody holds a key to the zero
address, so these LP never leave it and the starting ROMUL stays in the pair's reserves, apart from what swaps move.
Script: yes (A-6).
