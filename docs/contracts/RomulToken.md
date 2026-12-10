# RomulToken

Source: `contracts/core/RomulToken.sol` · Compiler: solc 0.8.24, EVM Shanghai · Base: OpenZeppelin 5.0.2 `ERC20`, `ERC20Permit` (with `EIP712`, `Nonces`)

## Purpose

The token ROMUL: OpenZeppelin 5.0.2 `ERC20` with `ERC20Permit` (EIP-2612 approvals by signature). The contract body is
only a constructor that mints `700_000_000e18` token units once to `recipient`. There is no mint or burn function after
the constructor, no owner, no pause, no fee and no transfer restriction.

Role: core.

## Frozen at creation

| Name | Kind | Value |
| --- | --- | --- |
| `recipient` | constructor argument, not stored | Receives the whole supply in the constructor; at deployment, see manifest |
| name | hard-coded string | `Romul` |
| symbol | hard-coded string | `ROMUL` |
| decimals | OpenZeppelin default | `18` |
| total supply | hard-coded in the constructor | `700_000_000e18` token units (`700000000000000000000000000`) |
| EIP-712 domain name, version | hard-coded (`ERC20Permit("Romul")`) | `Romul`, `1` |
| EIP-712 cached domain separator, chain id, contract address, hashed name and version, short-string name and version | immutables set in the constructor | at deployment, see manifest (name and version fixed: `Romul`, `1`) |
| `PERMIT_TYPEHASH` | private constant of `ERC20Permit` | `keccak256("Permit(address owner,address spender,uint256 value,uint256 nonce,uint256 deadline)")` |

## Mutable state

| State | Who changes it | Direction |
| --- | --- | --- |
| Balances | Holders by `transfer`, spenders by `transferFrom` | Freely between accounts; the sum stays equal to the total supply |
| Allowances | Owners by `approve`; anyone holding the owner's signature by `permit`; spenders by `transferFrom` | Freely; `transferFrom` does not decrease an allowance equal to `type(uint256).max` |
| Nonces | `permit` | Only up, by one per accepted `permit` |

The total supply is set once in the constructor and no function changes it afterwards.

## Write functions

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `transfer(address to, uint256 value)` | `0xa9059cbb` | anyone | Moves `value` from the caller to `to`; returns `true` | `Transfer` | `ERC20InvalidReceiver` (`to` is zero), `ERC20InsufficientBalance` (caller balance below `value`) |
| `approve(address spender, uint256 value)` | `0x095ea7b3` | anyone | Sets the allowance of `spender` over the caller's tokens to `value`; returns `true` | `Approval` | `ERC20InvalidSpender` (`spender` is zero) |
| `transferFrom(address from, address to, uint256 value)` | `0x23b872dd` | anyone with allowance from `from` | Spends the allowance (unless it is `type(uint256).max`), then moves `value` from `from` to `to`; returns `true` | `Transfer` (no `Approval`) | In order: `ERC20InsufficientAllowance` (allowance below `value` and not the maximum), `ERC20InvalidApprover` (`from` is zero), `ERC20InvalidReceiver` (`to` is zero), `ERC20InsufficientBalance` |
| `permit(address owner, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s)` | `0xd505accf` | anyone holding a signature of `owner` | Uses the next nonce of `owner`; sets the allowance of `spender` over `owner`'s tokens to `value` | `Approval` | In order: `ERC2612ExpiredSignature` (`block.timestamp > deadline`), `ECDSAInvalidSignatureS`, `ECDSAInvalidSignature`, `ERC2612InvalidSigner` (recovered signer is not `owner`), `ERC20InvalidSpender` |

## Read functions

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `name()` | `0x06fdde03` | `string` | `Romul` |
| `symbol()` | `0x95d89b41` | `string` | `ROMUL` |
| `decimals()` | `0x313ce567` | `uint8` | `18` |
| `totalSupply()` | `0x18160ddd` | `uint256` | `700000000000000000000000000` in every block |
| `balanceOf(address account)` | `0x70a08231` | `uint256` | Balance in token units |
| `allowance(address owner, address spender)` | `0xdd62ed3e` | `uint256` | Current allowance |
| `nonces(address owner)` | `0x7ecebe00` | `uint256` | Nonce the next `permit` of `owner` must be signed with |
| `DOMAIN_SEPARATOR()` | `0x3644e515` | `bytes32` | EIP-712 domain separator; the cached value when chain id and address equal those of deployment, otherwise rebuilt from the current chain id |
| `eip712Domain()` | `0x84b0196e` | `bytes1 fields, string name, string version, uint256 chainId, address verifyingContract, bytes32 salt, uint256[] extensions` | EIP-5267: `0x0f`, `Romul`, `1`, current chain id, this contract, zero salt, empty list |

## Events

| Signature | Emitted when | Fields |
| --- | --- | --- |
| `Transfer(address indexed from, address indexed to, uint256 value)` | Every balance move; once in the constructor with `from` = zero address | Sender, receiver, amount in token units |
| `Approval(address indexed owner, address indexed spender, uint256 value)` | `approve`, `permit` | Owner, spender, new allowance |
| `EIP712DomainChanged()` | Never: declared by the EIP-5267 interface, no code path emits it | none |

## Errors

| Error | Condition |
| --- | --- |
| `ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)` | Balance of `sender` is below the amount moved |
| `ERC20InvalidSender(address sender)` | Transfer from the zero address; not reachable through the external functions (`transferFrom` with zero `from` reverts earlier with `ERC20InsufficientAllowance` or `ERC20InvalidApprover`) |
| `ERC20InvalidReceiver(address receiver)` | Transfer to the zero address; also the constructor mint when `recipient` is zero |
| `ERC20InsufficientAllowance(address spender, uint256 allowance, uint256 needed)` | `transferFrom` when the allowance is not `type(uint256).max` and is below `value` |
| `ERC20InvalidApprover(address approver)` | Allowance written for the zero address as owner: `transferFrom` with `from` = zero address (reachable with `value` = 0) |
| `ERC20InvalidSpender(address spender)` | `approve` or `permit` with `spender` = zero address |
| `ERC2612ExpiredSignature(uint256 deadline)` | `permit` with `block.timestamp > deadline` |
| `ERC2612InvalidSigner(address signer, address owner)` | `permit` signature recovers to an address other than `owner` |
| `ECDSAInvalidSignature()` | `permit` signature recovers to the zero address (for example `v` not 27 or 28) |
| `ECDSAInvalidSignatureS(bytes32 s)` | `permit` with `s` above `0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0` |
| `ECDSAInvalidSignatureLength(uint256 length)` | Not reachable: raised only by the `bytes` signature form of `ECDSA.recover`, which the token does not use |
| `InvalidAccountNonce(address account, uint256 currentNonce)` | Not reachable: raised only by `Nonces._useCheckedNonce`, which the token does not use |
| `InvalidShortString()` | Not reachable: raised when a stored short string is longer than 31 bytes; `Romul` and `1` are shorter |
| `StringTooLong(string str)` | Not reachable: raised by `ShortStrings.toShortString` for more than 31 bytes; the EIP-712 constructor uses the fallback form |

## Rights

none. The contract has no owner and no privileged function. Every write function acts only on the caller's own balance,
on an allowance given to the caller, or on an allowance signed by the owner.

## Interactions

The token calls no other contract.

It is called as an ERC-20 by any contract that holds or moves it. In this repository:

| Caller | Token functions called |
| --- | --- |
| `Staking` | When ROMUL is the stake or reward token of a product: `balanceOf`, `transferFrom`, `transfer`, and `permit` inside `openWithPermit` |
| `Marketing` | When ROMUL is the reward token of a product: `balanceOf`, `transferFrom`, `transfer` |
| `UniswapV2Pair` | Pairs holding ROMUL: `balanceOf`, `transfer` |
| `Router` | `permit`, `transferFrom`, `balanceOf` |
| `Vault` | `balanceOf`, `transferFrom`, `transfer` |
| `ProductFactory` | `transferFrom` |
| `Lens`, `ProductLens`, `VaultLens` | Read only (view calls) |

## How to verify

1. `totalSupply()` returns `700000000000000000000000000`; the same value in any later block.
2. `name()`, `symbol()`, `decimals()` return `Romul`, `ROMUL`, `18`.
3. The first `Transfer` log of the contract has `from` = zero address, `to` = the recipient in the manifest and
   `value` = `700000000000000000000000000`.
4. The runtime code contains no function selector other than the thirteen listed above (no `mint`, `burn`, `owner`, `pause`).
5. `eip712Domain()` returns `0x0f`, `Romul`, `1`, the chain id and the token address; `DOMAIN_SEPARATOR()` equals the
   EIP-712 hash of that domain.
6. `eth_getCode` of the token equals the `deployedBytecode` of `contracts/core/RomulToken.sol:RomulToken` in
   `test/build/artifacts.json` except for the immutable positions (cached domain separator, chain id, address, hashed
   name and version, short strings).
