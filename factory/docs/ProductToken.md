# ProductToken

Source: `factory/contracts/ProductToken.sol` · Compiler: solc 0.8.24, EVM Shanghai · Base: OpenZeppelin 5.0.2 `ERC20`, `ERC20Permit`

## Purpose

The token of one product: OpenZeppelin `ERC20` with `ERC20Permit` (EIP-2612 approvals by signature), nothing added.
The whole supply is minted once, in the constructor, to one recipient. There is no mint or burn function, no owner,
no pause, no fee and no restriction on transfers.

Each token is deployed by `ProductDeployer.issueToken` during `ProductFactory.create`, with the factory as recipient;
the factory hands the whole supply out in the same transaction.

Role: factory.

## Frozen at creation

| Name | Type | Meaning | Value at deployment |
| --- | --- | --- | --- |
| name_ | `string` (constructor argument) | Token name and EIP-712 domain name | At creation; `ProductFactory.productOf(token).params.name`, see manifest for products made at deployment |
| symbol_ | `string` (constructor argument) | Token symbol | At creation; `ProductFactory.productOf(token).params.symbol` |
| supply | `uint256` (constructor argument) | Whole supply in token units, minted once; not stored apart from `totalSupply` | At creation; `ProductFactory.productOf(token).params.supply` |
| recipient | `address` (constructor argument) | Receives the whole supply; not stored | The `ProductFactory` (`ProductDeployer` passes its caller) |
| decimals | `uint8` | OpenZeppelin default, 18 | In code |
| EIP-712 domain | name = `name_`, version `1`, chain id, contract address | Domain of `permit` signatures; a name of 32 bytes or more is kept in storage instead of an immutable (OpenZeppelin `ShortStrings` fallback) | Name at creation; version in code; chain id and address at creation |

When `ProductFactory` creates the token, the name is 1 to 32 bytes and the symbol 2 to 10 bytes (checks of
`ProductFactory.create`); the token itself checks nothing.

## Mutable state

| State | Who changes it | Direction |
| --- | --- | --- |
| Balances | Holders by `transfer`, spenders by `transferFrom` | Freely between holders; the sum stays equal to the total supply |
| Allowances | Owners by `approve`, signers through `permit`, spenders by `transferFrom` | Freely; an allowance equal to the maximum `uint256` is not decreased by `transferFrom` |
| Nonces | `permit` | Only up, by one per accepted permit |

Total supply never changes after the constructor.

## Write functions

| Signature | Selector | Who may call | What changes | Events | Reverts |
| --- | --- | --- | --- | --- | --- |
| `transfer(address to, uint256 value)` | `0xa9059cbb` | anyone | Moves `value` from the caller to `to`; returns `true` | `Transfer` | `ERC20InvalidReceiver` if `to` is the zero address; `ERC20InsufficientBalance` if the caller holds less than `value` |
| `approve(address spender, uint256 value)` | `0x095ea7b3` | anyone | Sets the allowance of `spender` over the caller's tokens to `value`; returns `true` | `Approval` | `ERC20InvalidSpender` if `spender` is the zero address |
| `transferFrom(address from, address to, uint256 value)` | `0x23b872dd` | anyone with allowance from `from` | Decreases the allowance (unless it is the maximum `uint256`), then moves `value` from `from` to `to`; returns `true` | `Transfer` (no `Approval` on the decrease) | `ERC20InsufficientAllowance` if the allowance is below `value`; `ERC20InvalidApprover` if `from` is the zero address (value 0); `ERC20InvalidReceiver` if `to` is the zero address; `ERC20InsufficientBalance` if `from` holds less than `value` |
| `permit(address owner, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s)` | `0xd505accf` | anyone holding a signature of `owner` | Uses the next nonce of `owner`; sets the allowance of `spender` over `owner`'s tokens to `value` | `Approval` | `ERC2612ExpiredSignature` if `block.timestamp > deadline`; `ECDSAInvalidSignatureS` if `s` is in the upper half order; `ECDSAInvalidSignature` if `ecrecover` returns the zero address; `ERC2612InvalidSigner` if the recovered signer is not `owner`; `ERC20InvalidSpender` if `spender` is the zero address |

## Read functions

| Signature | Selector | Returns | Notes |
| --- | --- | --- | --- |
| `name()` | `0x06fdde03` | `string` | `name_` |
| `symbol()` | `0x95d89b41` | `string` | `symbol_` |
| `decimals()` | `0x313ce567` | `uint8` | `18` |
| `totalSupply()` | `0x18160ddd` | `uint256` | `supply`; constant after the constructor |
| `balanceOf(address account)` | `0x70a08231` | `uint256` | Token units |
| `allowance(address owner, address spender)` | `0xdd62ed3e` | `uint256` | Token units |
| `nonces(address owner)` | `0x7ecebe00` | `uint256` | Next nonce a `permit` of `owner` must be signed with |
| `DOMAIN_SEPARATOR()` | `0x3644e515` | `bytes32` | EIP-712 domain separator; cached value while the chain id and address are those of creation, rebuilt otherwise |
| `eip712Domain()` | `0x84b0196e` | `bytes1 fields`, `string name`, `string version`, `uint256 chainId`, `address verifyingContract`, `bytes32 salt`, `uint256[] extensions` | EIP-5267: `fields` `0x0f`, `name_`, `1`, current chain id, this address, zero salt, empty extensions |

## Events

| Signature | Emitted when | Fields |
| --- | --- | --- |
| `Transfer(address indexed from, address indexed to, uint256 value)` | Every balance move; once in the constructor with `from` = zero address and `to` = recipient | Sender, receiver, amount |
| `Approval(address indexed owner, address indexed spender, uint256 value)` | `approve`, `permit` | Owner, spender, new allowance |
| `EIP712DomainChanged()` | Never emitted by this code (declared in the EIP-5267 interface) | none |

## Errors

| Error | Condition |
| --- | --- |
| `ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)` | Transfer of more than `sender` holds |
| `ERC20InsufficientAllowance(address spender, uint256 allowance, uint256 needed)` | `transferFrom` with an allowance below `needed` that is not the maximum `uint256` |
| `ERC20InvalidReceiver(address receiver)` | Transfer to the zero address; mint to the zero address in the constructor (the factory is never zero) |
| `ERC20InvalidSender(address sender)` | Transfer from the zero address; not reachable through the external functions |
| `ERC20InvalidSpender(address spender)` | `approve` or `permit` with `spender` = zero address |
| `ERC20InvalidApprover(address approver)` | `transferFrom` with `from` = zero address and `value` = 0 (the allowance spend approves on behalf of the zero address) |
| `ERC2612ExpiredSignature(uint256 deadline)` | `permit`: `block.timestamp > deadline` |
| `ERC2612InvalidSigner(address signer, address owner)` | `permit`: recovered signer is not `owner` |
| `ECDSAInvalidSignature()` | `permit`: `ecrecover` returns the zero address |
| `ECDSAInvalidSignatureS(bytes32 s)` | `permit`: `s` above `0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0` |
| `ECDSAInvalidSignatureLength(uint256 length)` | Signature given as bytes of a wrong length; not reachable: `permit` takes `v`, `r`, `s` |
| `InvalidAccountNonce(address account, uint256 currentNonce)` | Checked nonce use (`_useCheckedNonce`); not reachable: `permit` uses the unchecked nonce |
| `StringTooLong(string str)` | `ShortStrings.toShortString` of more than 31 bytes; not reachable: longer names go to the storage fallback |
| `InvalidShortString()` | `ShortStrings.byteLength` above 31; not reachable for the values stored by the constructor |

## Rights

none: no owner and no privileged function; check: the runtime ABI has no `owner`, `mint` or `burn` selector, and
`totalSupply()` returns the same value in every block.

## Interactions

none. The token calls no other contract. `ProductDeployer.issueToken` deploys it; `ProductFactory`, the pair,
the product staking, `Marketing` and `Vault` call its ERC-20 functions.

## How to verify

1. `totalSupply()` equals `ProductFactory.productOf(token).params.supply`, the same in every block.
2. `name()`, `symbol()`, `decimals()`: `params.name`, `params.symbol`, `18`.
3. The first `Transfer` log of the token has `from` = zero address, `to` = the `ProductFactory`, `value` =
   `totalSupply()`.
4. `eip712Domain()` returns `name()` as name and `1` as version; `DOMAIN_SEPARATOR()` matches the EIP-712 hash of
   that domain with the current chain id and the token address.
5. The runtime ABI contains no `mint`, `burn`, `owner` or `pause` selector.
