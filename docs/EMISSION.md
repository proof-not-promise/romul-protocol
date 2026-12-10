# Emission

Supply, allocations and root staking constants. The economics are explained in the white paper, Section 6. Addresses
are in the manifest.

## Allocations

Total supply: 700,000,000 ROMUL, minted once (T-1). All of it was allocated at deployment. The table shows the distribution
as of block 531,576,009 of Arbitrum One, 9 December 2026; the protocol launched on 2 December 2026.

| Allocation | ROMUL | Share | Where it sits and how it leaves |
| --- | --- | --- | --- |
| Ecosystem Reserve | 241,000,000 | 34.4% | To the treasury by vesting: three-year lock-up, then linear over 10 years |
| Root staking reward budget | 200,000,000 | 28.6% | In the staking contract since deployment; paid out only as position income |
| Liquidity | 63,000,000 | 9% | 5,000,000 into the ROMUL/DAI pair; 3,000,000 to the treasury; 55,000,000 to the treasury, vested over 4 years |
| LP staking program | 60,000,000 | 8.6% | To the treasury by vesting in one release six months after launch; moved by the treasury into the lock of the LP staking program; a trust point |
| Product fund | 60,000,000 | 8.6% | 40,000,000 into the ROMUL/GAME pair, its starting LP burned (A-6); 12,000,000 into the game budget; 8,000,000 on the treasury's balance, a trust point |
| Team | 30,000,000 | 4.3% | Six vesting contracts to the treasury, which may hand each beneficiary role to a recipient: 1-year lock-up, then linear over 3 years |
| Direct marketing | 25,000,000 | 3.6% | A vesting contract to the treasury, which may hand the beneficiary role to a recipient: 1-year lock-up, then linear over 2 years |
| Distribution | 21,000,000 | 3% | 10,333,898 at deployment as ROMUL in vault cells and as root staking positions; 1,766,102 handed out after deployment; 5,000,000 to the treasury by vesting in one release three months after launch; 3,900,000 on the treasury's balance, a trust point |

The amounts held in vesting contracts are checked on chain against the manifest (T-2); the reward budget of the root
staking is spent by payouts, and S-3 checks that it covers the promised income. Each
vesting contract is an unmodified OpenZeppelin 5.0.2 VestingWallet; start and duration are in the manifest (W-2).

## Starting pair

| Item | Value |
| --- | --- |
| Price | 0.01 DAI per ROMUL |
| ROMUL | 5,000,000 |
| DAI | 50,000, set at deployment |
| LP tokens | To the treasury; 300,000 of its LP are in the pair LP vesting (A-6) |

## Distribution

Of the 21,000,000 ROMUL, 10,333,898 were handed out at deployment: credited in ROMUL to vault cells and opened as
ordinary root staking positions. 1,766,102 were handed out after deployment. The rest, 5,000,000 by vesting and
3,900,000 on its balance, is with the treasury, which pays it to stakers through vault cells in proportion to the ROMUL
in their positions. These payouts are a commitment of the treasury and are not enforced by code.

## Root staking constants

Written at creation and never changed (S-2).

| Constant | Value |
| --- | --- |
| Stake token and reward token | ROMUL |
| Terms | 2 to 50 whole weeks |
| Minimum amount | 100 ROMUL |
| Rate by term, per week | up to 4 weeks 1.2%; up to 15 weeks 1.3%; up to 30 weeks 1.4%; up to 50 weeks 1.5% |
| Maximum rate | 1.5% a week |
| Curve | 100% for weeks 0 to 3 after launch, then logistic decline with midpoint at week 72 and steepness 0.045 |
| Curve floor | 15% of the full rate: 0.18% to 0.22% a week (the rate is rounded down to a whole basis point) |
| Accrual | By the second from the opening to the end, the opening plus the term rounded up to a whole hour; the rate is fixed when the position is opened |

The full curve table is `multipliers()` of the staking contract and `rootStaking.multiplierBp` in the manifest.

## Treasury

| Receives | Source |
| --- | --- |
| Ecosystem Reserve releases | Ecosystem Reserve vesting |
| LP staking program release | LP staking program vesting, 60,000,000 in one release six months after launch |
| Liquidity releases | Liquidity vesting, 55,000,000 over 4 years |
| ROMUL/DAI LP releases | Pair LP vesting, 300,000 LP linear over 90 days from the LP staking program release (A-6) |
| Distribution releases | Distribution vesting |
| 3,000,000 ROMUL liquidity, 8,000,000 ROMUL of the product fund and 3,900,000 ROMUL of the distribution | At launch |
| Starting pair LP tokens | At deployment |
| One sixth of the 0.3% swap fee of every pair, as LP tokens | Pair factory `feeTo()` (A-5) |
| Router service fee | Router `feeRecipient()` |

Commitments of the treasury, not enforced by code: pay the distribution through vault cells on the published
schedule; spend the Ecosystem Reserve on product pairs, grants and marketing, and on top-ups of the root staking reward
budget; move the LP staking program release into the lock of the LP staking program; keep the 8,000,000 ROMUL left
of the product fund for other projects; 40,000,000 of the fund went into the GAME pair and 12,000,000 into the game
budget at launch.

## Vault

| Part | Rule |
| --- | --- |
| Common pool | Shared by weight among the accounts written at deployment; weights were written at deployment and do not change after the seal. Anyone can deposit an accepted asset; each deposit is split by weight. |
| Personal cells | One per registered account and asset. Anyone can credit an accepted asset; only the cell holder claims it. |
| Accepted assets | DAI, ROMUL, ROMUL/DAI LP and, once the factory address is written, assets the factory confirms. |
| Claims | From the vault start date, `start()`. The balance covers the common pool and all cells. |
