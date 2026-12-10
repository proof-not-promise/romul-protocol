# Architecture

How the contracts are connected. Reasons and wording: white paper, Sections 2 to 5 and 9. Functions:
[contracts/README.md](contracts/README.md). Figures: [EMISSION.md](EMISSION.md). Rights: [TRUST.md](TRUST.md).

## Principles

- Rules are frozen at creation: staking constants, product terms and vesting schedules are constructor values or are
  written once.
- State is read directly from the contracts; Lens and VaultLens only combine direct reads. Lens takes the product as
  an argument and does not walk the registry: the marketing contract keeps, for every account, the accounts at each of
  20 levels below it, written once at entry, and Lens reads them by pages.
- Changes go one way: nobody can withdraw a budget, the product list and the registry only grow, one-time rights expire
  once used.

## Token and pair

- ROMUL token: no owner, no mint, burn or pause. Root staking stakes and pays in it.
- Pair factory and pair: Uniswap V2 core ported to Solidity 0.8.24 ([contracts/AMM.md](contracts/AMM.md)). The pair
  factory created the ROMUL/DAI pair. The fee recipient is the treasury; its setter is the zero address.
- Router: owned by the treasury. Swaps in one call along the chain external stables ↔ DAI ↔ ROMUL ↔ product tokens:
  pair legs through the ROMUL/DAI pair and pairs the product factory confirms, stable legs through the adapter; adds and removes liquidity of protocol pairs. Reads the partner flag from the marketing contract
  for the fee tier. Holds no funds between calls and has no rights in the core, so it can be replaced.

## Positions, products and the account registry

- Product template: one source code; each protocol product is a separate instance with its own constants.
- Marketing contract: deploys every product from the template through the staking deployer and refuses a contract
  whose code hash differs. Keeps the product list, the product terms, one marketing budget per product and the account
  registry.
- Staking deployer: bound to the marketing contract by its constructor (`bind`), builds products only for it; the
  marketing contract names it in `stakingDeployer()`.
- On opening, a staking contract calls the marketing contract: to add a new account under a partner, and to report
  the position. The report is called directly; its failure reverts the opening. It reserves all partner streams of the
  opening together, or none when the free partner budget is short; the position opens either way. An opening reverts
  `InsufficientFunds` when its whole income does not fit in `rewardBudget()` less `obligations()`, so `obligations()`
  never exceeds `rewardBudget()` (S-3).
- Root staking: the first product, registered by the creator before the seal.
- Registry: initial entries written by the creator, then sealed. After the seal, entries come only from registered
  products and from the product factory.

## Supply, treasury and rights

- Vesting contracts: unmodified OpenZeppelin VestingWallet; release to their beneficiaries by schedule.
- Treasury: multisig wallet with three signers and a threshold of two. Beneficiary of every vesting contract of the
  deployment, the pair LP vesting included, owner of the router, pair fee recipient. Writes the partner flag and the
  product factory address.
- Vault: common pool split by weights written before its seal; personal cells credited only to accounts registered in
  the marketing contract. Accepts assets by a fixed rule plus assets the product factory confirms.
- Creator: rights only until the seals of the marketing contract and the vault; afterwards one of the signers.

## Product factory

Deployed after the core: [factory/README.md](../factory/README.md). The core already fixes what it may do.

| The core grants the factory | The core requires of the factory |
| --- | --- |
| Register products in the marketing contract, after the seal | Its address is written once by the treasury into the marketing contract and the vault |
| Add a product creator's account to the registry at the root level, with the partner flag | The account is not yet registered |
| Confirm assets: the vault accepts them, the router routes swaps through confirmed pairs | Answer the asset query; the router gives the query a fixed gas allowance and treats any other answer as not confirmed |
| | Each product is deployed by the marketing contract through the staking deployer from the template, within the outflow ceiling on rates and shares |

The factory has no rights over budgets, the token, staking contracts or the vault balance.
