# Contract references

The files of this folder are references written from the code of the contracts, one per contract (one for the three
AMM contracts). Each has the same ten sections: Purpose, Frozen at creation, Mutable state, Write functions, Read
functions, Events, Errors, Rights, Interactions, How to verify.

Reading order:

1. [RomulToken](RomulToken.md): the ROMUL token, ERC-20 with permit, fixed supply minted once.
2. [Marketing](Marketing.md): account registry, product records and partner income streams per product.
3. [Staking](Staking.md): the product template, positions for a term at a rate fixed at open.
4. [StakingDeployer](StakingDeployer.md): creates `Staking` contracts for the bound `Marketing` only.
5. [Vault](Vault.md): common pool shared by weight and personal cells of registered accounts.
6. [VestingWallet](VestingWallet.md): OpenZeppelin 5.0.2 `VestingWallet` as compiled in the build.
7. [Router](Router.md): swaps and liquidity moves without holding funds; owner sets fees, fee recipient and adapter.
8. [UniswapV3Adapter](UniswapV3Adapter.md): router adapter swapping DAI with USDT or USDC in one Uniswap V3 pool each.
9. [Multisig](Multisig.md): treasury wallet; number of owners and confirmation threshold fixed at creation (see manifest).
10. [Lens](Lens.md): read-only aggregate answers over the core.
11. [VaultLens](VaultLens.md): read-only answers for the vault, created by the lens.
12. [AMM](AMM.md): `UniswapV2Factory`, `UniswapV2ERC20` and `UniswapV2Pair`.
