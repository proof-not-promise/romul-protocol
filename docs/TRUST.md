# Trust

Every right in the protocol, how long it lasts and how to check it on chain. The reasoning is in the white paper,
Sections 5 and 7. Invariant numbers refer to [INVARIANTS.md](../INVARIANTS.md).

**Launch period.** The time from deployment until the treasury writes the product factory address into the marketing
contract and the vault. It ends with that write.

## Rights

| Who | Right | Until | How to check |
| --- | --- | --- | --- |
| Creator | Writes the initial registry entries, the vault weights and registers the root product | The seal of the marketing contract and of the vault | `creator()`, `isSealed()` on both contracts; the marketing contract: M-2, M-3; the vault is read on chain and not checked by the script |
| Treasury signers, two of three | Set and clear the partner flag on a registered account | No end | `isPartner(address)`, `partnerCount()` of the marketing contract |
| Treasury signers, two of three | Write the product factory address into the marketing contract and into the vault, once each | The write | `factory()` of the marketing contract (M-4) and of the vault (read on chain, not checked by the script) |
| Treasury signers, two of three | Router settings: fee by direction of a pair of tokens and tier, default fee by tier (at most 1%), fee recipient, adapter | No end; the router can be replaced | `owner()`, `feeBp(address,address,bool)`, `defaultFeeBp(bool)`, `feeRecipient()`, `adapter()` of the router |
| Treasury signers, two of three | Beneficiary role of the vesting contracts whose beneficiary is the treasury: transfer or renounce | No end | `owner()` of each vesting contract |
| Treasury signers, two of three | Replace a signer | No end; number of signers and threshold are fixed | `owners()`, `threshold()` of the treasury (G-1) |
| Product factory | Register products, add a product creator's account to the registry with the partner flag, confirm assets for the vault and the router | No end, from its write | `factory()` of the marketing contract (M-1, M-4, M-6) and of the vault |
| Registered product | Add an account to the registry under a partner, with the partner flag, when the account, not yet registered, opens a position for itself; at an opening, reserve the partner streams of the opening from its own marketing budget (all together, or none when the free budget is short; the position opens either way) | No end | `products(uint256,uint256)`, `product(address)`, `budgetOf(address)` of the marketing contract (M-1) |
| Beneficiary of another vesting contract | Transfer or renounce the role | No end | `owner()` of the vesting contract |
| Pair fee recipient setter | Change the recipient of the protocol share of pair fees | Ended: handed to the zero address | `feeToSetter()`, `feeTo()` of the pair factory (A-4, A-5) |
| First caller of `bind` of the staking deployer | Become the only address that builds products through it | Ended: the marketing contract, in its constructor | `stakingDeployer()` of the marketing contract, `marketing()` of the staking deployer (M-1) |

Nobody has rights over the token or a staking contract, and nobody can withdraw a reward budget or a marketing budget
(T-1, S-1, S-3, M-5). Nobody can withdraw the vault balance either: this follows from the vault code
(`docs/contracts/Vault.md`) and is not checked by the script.

## Trust points

In the order of the white paper, Section 7.

| Assumption | What is trusted | How to check on chain |
| --- | --- | --- |
| Treasury | Any two signers configure the router, take over vesting roles and write the factory address once. Spending of the Ecosystem Reserve and other funds, and the distribution schedule, are commitments of the treasury. | Releases received are bounded by the vesting schedules: `released(address)` and `vestedAmount(address,uint64)` of each vesting contract (W-1, W-2, T-2). Router fee cap: `MAX_FEE_BP()`. Cells accept only registered accounts: `isRegistered(address)`. |
| Product fund and distribution | 8,000,000 ROMUL left of the product fund and 3,900,000 ROMUL of the distribution on the treasury balance, not bounded by any schedule. Spending them on products and on the distribution is a commitment of the treasury. | Token `balanceOf(address)` of the treasury. |
| LP staking program | 60,000,000 ROMUL released to the treasury in one release six months after launch; moving them into the lock of the LP staking program is a commitment of the treasury. | `released(address)` of the LP staking program vesting contract and token `balanceOf(address)` of the treasury (W-2, T-2). |
| Initial data | The initial registry entries and the vault weights, written before the seal. | Read vault `weightOf(address)` and `totalWeight()`; after the seal (`isSealed()`) they do not change. Their origin cannot be proven. |
| Off-chain data control | The treasury sets and clears the partner flag. The flag decides which partner rights an account has; where it applies is in `docs/contracts/Marketing.md` (Rights) and `docs/contracts/Router.md`. It does not touch budgets or position income. | `isPartner(address)`, `partnerCount()`; `feeFor(address,address,address)` of the router. The flag emits no event of its own; a change shows in the logs as an `Executed(uint256,address)` of the treasury. |
| Arbitrum sequencer | Which transactions enter a block and in what order. | No protocol contract has influence over it. |
| Code at the addresses | The deployed code matches the repository. | `node attest.js --rpc <url> --manifest <file>` in `test/`, byte-for-byte check of the code (T-1, M-1, S-1, W-1, G-1, A-1, A-2). |
