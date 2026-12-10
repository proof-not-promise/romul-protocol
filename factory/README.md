# Product factory

The contracts of the product factory are in `contracts/`. The references in `docs/` are written from their code, one
per contract, each with the same ten sections (Purpose, Frozen at creation, Mutable state, Write functions, Read
functions, Events, Errors, Rights, Interactions, How to verify).

The rules of `create` in numbers are in [docs/RULES.md](docs/RULES.md): how the supply and the starting LP are split, the reward
floor, the coverage and creator share rules, the three profiles, the bounds, the partner program with the common cap
on payouts, name and symbol, access.

Reading order:

1. [ProductFactory](docs/ProductFactory.md): creates a product token, its pair with ROMUL and its staking, and hands out
   the whole supply in one call.
2. [ProductDeployer](docs/ProductDeployer.md): deploys product tokens and `VestingWallet` locks for the factory only.
3. [ProductToken](docs/ProductToken.md): ERC-20 with permit of one product; the whole supply minted once to the factory.
4. [ProductLens](docs/ProductLens.md): read-only views of product terms, pair market and account balances.
