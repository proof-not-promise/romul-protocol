# ABI index

Generated from the build `test/build/artifacts.json` (`cd test && node build.js`); do not edit by hand.

A selector is the first 4 bytes of the keccak-256 hash of the canonical signature; for an event, `topic0` is the full hash. Public constants and immutables also appear among the read functions.

- [RomulToken](#romultoken)
- [Marketing](#marketing)
- [Staking](#staking)
- [StakingDeployer](#stakingdeployer)
- [Vault](#vault)
- [Router](#router)
- [UniswapV3Adapter](#uniswapv3adapter)
- [Multisig](#multisig)
- [Lens](#lens)
- [VaultLens](#vaultlens)
- [ProductFactory](#productfactory)
- [ProductDeployer](#productdeployer)
- [ProductToken](#producttoken)
- [ProductLens](#productlens)
- [Third-party code](#third-party-code)

## RomulToken

Source: `contracts/core/RomulToken.sol`. Write functions 4, read functions 9, events 3, errors 14; no `receive` or `fallback`.

Constructor: `constructor(address recipient)`

### Write

| selector | signature |
| --- | --- |
| `0x095ea7b3` | `approve(address spender, uint256 value) returns (bool)` |
| `0xd505accf` | `permit(address owner, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s)` |
| `0xa9059cbb` | `transfer(address to, uint256 value) returns (bool)` |
| `0x23b872dd` | `transferFrom(address from, address to, uint256 value) returns (bool)` |

### Read

| selector | signature |
| --- | --- |
| `0x3644e515` | `DOMAIN_SEPARATOR() view returns (bytes32)` |
| `0xdd62ed3e` | `allowance(address owner, address spender) view returns (uint256)` |
| `0x70a08231` | `balanceOf(address account) view returns (uint256)` |
| `0x313ce567` | `decimals() view returns (uint8)` |
| `0x84b0196e` | `eip712Domain() view returns (bytes1 fields, string name, string version, uint256 chainId, address verifyingContract, bytes32 salt, uint256[] extensions)` |
| `0x06fdde03` | `name() view returns (string)` |
| `0x7ecebe00` | `nonces(address owner) view returns (uint256)` |
| `0x95d89b41` | `symbol() view returns (string)` |
| `0x18160ddd` | `totalSupply() view returns (uint256)` |

### Events

| topic0 | event |
| --- | --- |
| `0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925` | `Approval(address indexed owner, address indexed spender, uint256 value)` |
| `0x0a6387c9ea3628b88a633bb4f3b151770f70085117a15f9bf3787cda53f13d31` | `EIP712DomainChanged()` |
| `0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef` | `Transfer(address indexed from, address indexed to, uint256 value)` |

### Errors

| selector | error |
| --- | --- |
| `0xf645eedf` | `ECDSAInvalidSignature()` |
| `0xfce698f7` | `ECDSAInvalidSignatureLength(uint256 length)` |
| `0xd78bce0c` | `ECDSAInvalidSignatureS(bytes32 s)` |
| `0xfb8f41b2` | `ERC20InsufficientAllowance(address spender, uint256 allowance, uint256 needed)` |
| `0xe450d38c` | `ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)` |
| `0xe602df05` | `ERC20InvalidApprover(address approver)` |
| `0xec442f05` | `ERC20InvalidReceiver(address receiver)` |
| `0x96c6fd1e` | `ERC20InvalidSender(address sender)` |
| `0x94280d62` | `ERC20InvalidSpender(address spender)` |
| `0x62791302` | `ERC2612ExpiredSignature(uint256 deadline)` |
| `0x4b800e46` | `ERC2612InvalidSigner(address signer, address owner)` |
| `0x752d88c0` | `InvalidAccountNonce(address account, uint256 currentNonce)` |
| `0xb3512b0c` | `InvalidShortString()` |
| `0x305a27a9` | `StringTooLong(string str)` |

### Constants and immutables

_none_

## Marketing

Source: `contracts/core/Marketing.sol`. Write functions 12, read functions 24, events 4, errors 25; no `receive` or `fallback`.

Constructor: `constructor(address treasury_, bytes32 templateCodeHash_, address stakingDeployer_)`

### Write

| selector | signature |
| --- | --- |
| `0xb9be44ac` | `accrue(address account, address staking)` |
| `0x59f2aaef` | `accrueLevel(address account, address staking, uint8 level, uint64 until)` |
| `0x1e83409a` | `claim(address staking)` |
| `0x7925b567` | `fundMarketing(address staking, uint256 amount)` |
| `0x36b38037` | `joinFor(address account, address parent)` |
| `0x470a212a` | `onOpen(address account, uint256 amount, uint32 rateBp, uint64 end)` |
| `0xf4846872` | `registerProduct((address stakeToken, address rewardToken, address marketing, (uint16 maxWeeks, uint16 rateBp)[] rates, uint16[] multiplierBp, uint16 maxRateBp, uint16 minWeeks, uint16 maxWeeks, uint256 minAmount) config, address keyStaking, uint16[20] shareBp, uint256[20] depthThreshold) returns (address staking)` |
| `0x3fb27b85` | `seal()` |
| `0x46ea36fa` | `seedAccounts(address[] accounts, address[] parents, bool[] partners)` |
| `0x5bb47808` | `setFactory(address factory_)` |
| `0x21acf659` | `setPartner(address account, bool enabled)` |
| `0x8d6c5276` | `startChain(address account)` |

### Read

| selector | signature |
| --- | --- |
| `0x12707451` | `ancestors(address account, uint8 depth) view returns (address[] chain)` |
| `0x7865e71f` | `budgetOf(address staking) view returns (uint256 budget, uint256 reserved, uint256 paid)` |
| `0x0a20bb3c` | `childCount(address account) view returns (uint256)` |
| `0x2880c66b` | `childrenOf(address account, uint256 offset, uint256 limit) view returns (address[] page, uint256 total)` |
| `0x3319fdb0` | `claimableOf(address account, address staking) view returns (uint256 total)` |
| `0x02d05d3f` | `creator() view returns (address)` |
| `0x8a4fceff` | `downlineCount(address account, uint8 level) view returns (uint256 total)` |
| `0xe3aa0d96` | `downlineOf(address account, uint8 level, uint256 offset, uint256 limit) view returns (address[] page, uint256 total)` |
| `0xc45a0155` | `factory() view returns (address)` |
| `0x8c0f9aac` | `isPartner(address) view returns (bool)` |
| `0xc3c5a547` | `isRegistered(address) view returns (bool)` |
| `0x631f9852` | `isSealed() view returns (bool)` |
| `0xe6d5d1a2` | `levelsOf(address account, address staking) view returns ((uint256 rate, uint256 claimable, bool open, uint256 opensAt, uint256 expected, uint256 settledAt)[20] rows)` |
| `0x554ff84d` | `marksOf(address account, address staking, uint8 level) view returns (uint256[] markHours, uint256[] drops)` |
| `0xee08388e` | `parentOf(address) view returns (address)` |
| `0xe79d0860` | `partnerCount() view returns (uint256)` |
| `0x41e5900f` | `partnerPaidOf(address, address) view returns (uint256)` |
| `0x17f7dad8` | `product(address staking) view returns (bool isProduct, address keyStaking, uint16[20] shareBp, uint256[20] depthThreshold)` |
| `0xb0f51c13` | `productToken(address staking) view returns (address)` |
| `0xa590fbdb` | `products(uint256 offset, uint256 limit) view returns (address[] page, uint256 total)` |
| `0x210ff9bb` | `registeredCount() view returns (uint256)` |
| `0x41063f87` | `stakingDeployer() view returns (address)` |
| `0x4cdb8c12` | `templateCodeHash() view returns (bytes32)` |
| `0x61d027b3` | `treasury() view returns (address)` |

### Events

| topic0 | event |
| --- | --- |
| `0xf7a40077ff7a04c7e61f6f26fb13774259ddf1b6bce9ecf26a8276cdd3992683` | `Claimed(address indexed account, address indexed staking, uint256 amount)` |
| `0x3b5083eec1a1116c56de5d6841cff8efc6a0aec9850e836ec509d6ce024ea561` | `Funded(address indexed staking, address indexed from, uint256 amount)` |
| `0x0a31ee9d46a828884b81003c8498156ea6aa15b9b54bdd0ef0b533d9eba57e55` | `Registered(address indexed account, address indexed parent)` |
| `0x7e23eb19683ac34a10a929f3f6d712aa045717629d85dcf39eeaf2996480cdba` | `Streamed(address indexed ancestor, address indexed account, address indexed staking, uint8 level, uint256 rate, uint32 endHour)` |

### Errors

| selector | error |
| --- | --- |
| `0x9996b315` | `AddressEmptyCode(address target)` |
| `0xcd786059` | `AddressInsufficientBalance(address account)` |
| `0x45ed80e9` | `AlreadyRegistered(address account)` |
| `0x423311c0` | `AlreadySealed()` |
| `0x76c80a56` | `BadLevel()` |
| `0x7eb01706` | `BadShares()` |
| `0x0fc88ead` | `BadThresholds()` |
| `0x154c51b8` | `FactoryAlreadySet()` |
| `0x1425ea42` | `FailedInnerCall()` |
| `0xff633a38` | `LengthMismatch()` |
| `0xbc75ceed` | `NoPartnerShares(address staking)` |
| `0x93687c0b` | `NotCreator()` |
| `0x32cc7236` | `NotFactory()` |
| `0x7a719987` | `NotProduct()` |
| `0xbfc6c337` | `NotRegistered(address account)` |
| `0xc1f31ec9` | `NotSealed()` |
| `0xe8bc1df2` | `NotTemplate(address staking)` |
| `0xb90cdbb1` | `NotTreasury()` |
| `0xd9c6516a` | `OutflowTooHigh()` |
| `0x8c3566fa` | `ParentNotPartner(address parent)` |
| `0x6dfcc650` | `SafeCastOverflowedUintDowncast(uint8 bits, uint256 value)` |
| `0x5274afe7` | `SafeERC20FailedOperation(address token)` |
| `0x791aad89` | `ShortTransfer()` |
| `0xb3b994c6` | `UnknownParent(address parent)` |
| `0xd92e233d` | `ZeroAddress()` |

### Constants and immutables

| kind | visibility | type | name | value |
| --- | --- | --- | --- | --- |
| constant | private | `uint256` | `BP` | `10_000` |
| constant | private | `uint32` | `HOUR` | `1 hours` |
| constant | private | `uint32` | `WEEK` | `7 days` |
| constant | private | `uint32` | `HOURS_PER_WEEK` | `168` |
| constant | private | `uint32` | `MAX_WEEKS_PER_SETTLE` | `60` |
| constant | private | `uint256` | `MAX_OUTFLOW_BP` | `300` |
| constant | private | `uint256` | `LEVELS` | `20` |
| immutable | public | `address` | `creator` | set in the constructor |
| immutable | public | `address` | `treasury` | set in the constructor |
| immutable | public | `bytes32` | `templateCodeHash` | set in the constructor |
| immutable | public | `address` | `stakingDeployer` | set in the constructor |

## Staking

Source: `contracts/core/Staking.sol`. Write functions 5, read functions 20, events 4, errors 15; no `receive` or `fallback`.

Constructor: `constructor((address stakeToken, address rewardToken, address marketing, (uint16 maxWeeks, uint16 rateBp)[] rates, uint16[] multiplierBp, uint16 maxRateBp, uint16 minWeeks, uint16 maxWeeks, uint256 minAmount) c)`

### Write

| selector | signature |
| --- | --- |
| `0x379607f5` | `claim(uint256 id)` |
| `0x925489a8` | `claimMany(uint256[] ids)` |
| `0x93707a19` | `fundRewards(uint256 amount)` |
| `0x307e518f` | `open(address account, uint256 amount, uint16 termWeeks, address parent) returns (uint256 id)` |
| `0x826bbfcb` | `openWithPermit(address account, uint256 amount, uint16 termWeeks, address parent, uint256 deadline, uint8 v, bytes32 r, bytes32 s) returns (uint256 id)` |

### Read

| selector | signature |
| --- | --- |
| `0xd1d58b25` | `claimable(uint256 id) view returns (uint256)` |
| `0xa7f0b3de` | `genesis() view returns (uint256)` |
| `0x2d3e474a` | `marketing() view returns (address)` |
| `0x26e9c137` | `maxRateBp() view returns (uint16)` |
| `0x2b4bce31` | `maxWeeks() view returns (uint16)` |
| `0x9b2cb5d8` | `minAmount() view returns (uint256)` |
| `0x415182b4` | `minWeeks() view returns (uint16)` |
| `0x5355dded` | `multiplierAt(uint256 week) view returns (uint16)` |
| `0x9d7d6667` | `multipliers() view returns (uint16[])` |
| `0x9050b560` | `obligations() view returns (uint256)` |
| `0xf7a95a9e` | `position(uint256 id) view returns ((address account, uint64 start, uint64 end, uint64 lastClaim, uint16 termWeeks, uint16 rateBp, bool returned, uint256 amount, uint256 yieldPaid))` |
| `0xe7702d05` | `positionCount() view returns (uint256)` |
| `0xdc9d54ef` | `positionsOf(address account, uint256 offset, uint256 limit) view returns (uint256[] page, uint256 total)` |
| `0x019c1a71` | `rateForTerm(uint16 termWeeks) view returns (uint16)` |
| `0x9408a54e` | `rateTable() view returns ((uint16 maxWeeks, uint16 rateBp)[])` |
| `0x044c9060` | `rewardBudget() view returns (uint256)` |
| `0xf7c618c1` | `rewardToken() view returns (address)` |
| `0x51ed6a30` | `stakeToken() view returns (address)` |
| `0xaf500ba3` | `stakedOf(address) view returns (uint256)` |
| `0x817b1cd2` | `totalStaked() view returns (uint256)` |

### Events

| topic0 | event |
| --- | --- |
| `0x4ec90e965519d92681267467f775ada5bd214aa92c0dc93d90a5e880ce9ed026` | `Claimed(uint256 indexed id, address indexed account, uint256 amount)` |
| `0x5af8184bef8e4b45eb9f6ed7734d04da38ced226495548f46e0c8ff8d7d9a524` | `Funded(address indexed from, uint256 amount)` |
| `0x94857e3f859210b1235c53676cc308dbc03cf1b5b6ef7d7c6c1e3961caf678f0` | `Opened(uint256 indexed id, address indexed account, address indexed payer, uint256 amount, uint16 termWeeks, uint16 rateBp)` |
| `0x7d5c40f48c857199ce2d7d739b0eaf52f95e3d89c4feff3cc37a0014a43fa5aa` | `PrincipalReturned(uint256 indexed id, address indexed account, uint256 amount)` |

### Errors

| selector | error |
| --- | --- |
| `0x9996b315` | `AddressEmptyCode(address target)` |
| `0xcd786059` | `AddressInsufficientBalance(address account)` |
| `0xe2fae90a` | `AmountTooSmall(uint256 amount)` |
| `0x9f4d8ad5` | `BadCurve()` |
| `0xcf10cdf4` | `BadRates()` |
| `0x8dc59921` | `BadTerms()` |
| `0x1425ea42` | `FailedInnerCall()` |
| `0x356680b7` | `InsufficientFunds()` |
| `0x30cd7471` | `NotOwner()` |
| `0xbfc6c337` | `NotRegistered(address account)` |
| `0x5274afe7` | `SafeERC20FailedOperation(address token)` |
| `0x791aad89` | `ShortTransfer()` |
| `0x12c78fae` | `TermOutOfRange(uint16 termWeeks)` |
| `0xa2016c11` | `UnknownPosition(uint256 id)` |
| `0xd92e233d` | `ZeroAddress()` |

### Constants and immutables

| kind | visibility | type | name | value |
| --- | --- | --- | --- | --- |
| constant | private | `uint256` | `BP` | `10_000` |

## StakingDeployer

Source: `contracts/core/StakingDeployer.sol`. Write functions 2, read functions 1, events 0, errors 2; no `receive` or `fallback`.

Constructor: _none_

### Write

| selector | signature |
| --- | --- |
| `0x62358aad` | `bind()` |
| `0x3b25455d` | `build((address stakeToken, address rewardToken, address marketing, (uint16 maxWeeks, uint16 rateBp)[] rates, uint16[] multiplierBp, uint16 maxRateBp, uint16 minWeeks, uint16 maxWeeks, uint256 minAmount) c) returns (address)` |

### Read

| selector | signature |
| --- | --- |
| `0x2d3e474a` | `marketing() view returns (address)` |

### Events

_none_

### Errors

| selector | error |
| --- | --- |
| `0x682a9065` | `AlreadyBound()` |
| `0x956dbec6` | `NotMarketing()` |

### Constants and immutables

_none_

## Vault

Source: `contracts/containers/Vault.sol`. Write functions 6, read functions 21, events 3, errors 20; no `receive` or `fallback`.

Constructor: `constructor(address marketing_, address pairFactory_, address romul_, address dai_, uint256 start_, address treasury_)`

### Write

| selector | signature |
| --- | --- |
| `0x1e83409a` | `claim(address asset)` |
| `0xe863aa4f` | `credit(address asset, address[] accounts, uint256[] amounts)` |
| `0x47e7ef24` | `deposit(address asset, uint256 amount)` |
| `0x3fb27b85` | `seal()` |
| `0x7db24824` | `seedAccounts(address[] accounts, uint256[] weights)` |
| `0x5bb47808` | `setFactory(address factory_)` |

### Read

| selector | signature |
| --- | --- |
| `0x50bfd7b5` | `accPerWeight(address) view returns (uint256)` |
| `0x2e71c74a` | `accepts(address asset) view returns (bool)` |
| `0x5c6bb69a` | `assets(uint256 offset, uint256 limit) view returns (address[] page, uint256 total)` |
| `0xb9f289d1` | `cellAssetsOf(address account, uint256 offset, uint256 limit) view returns (address[] page, uint256 total)` |
| `0xa2da3c44` | `cellClaimedOf(address, address) view returns (uint256)` |
| `0x934010a0` | `cellOf(address, address) view returns (uint256)` |
| `0x07a054e9` | `cellTotal(address) view returns (uint256)` |
| `0x3319fdb0` | `claimableOf(address account, address asset) view returns (uint256)` |
| `0x9cf00275` | `claimedOf(address, address) view returns (uint256)` |
| `0x02d05d3f` | `creator() view returns (address)` |
| `0xf4b9fa75` | `dai() view returns (address)` |
| `0xc45a0155` | `factory() view returns (address)` |
| `0xd2ac2d8a` | `heldOf(address) view returns (uint256)` |
| `0x631f9852` | `isSealed() view returns (bool)` |
| `0x2d3e474a` | `marketing() view returns (address)` |
| `0xe14f870d` | `pairFactory() view returns (address)` |
| `0xf66fdc64` | `romul() view returns (address)` |
| `0xbe9a6555` | `start() view returns (uint256)` |
| `0x96c82e57` | `totalWeight() view returns (uint256)` |
| `0x61d027b3` | `treasury() view returns (address)` |
| `0xdd4bc101` | `weightOf(address) view returns (uint256)` |

### Events

| topic0 | event |
| --- | --- |
| `0x474b676872b832a32b60b6ff2df36847e8fd775f466e7cf289d1a0ab7aaffe4e` | `Claimed(address indexed account, address indexed asset, uint256 amount, bool fromCell)` |
| `0x1907a5e23e790823ae0885a18155e6f856207e11b03dd9da0e561f62122358a1` | `Credited(address indexed account, address indexed asset, uint256 amount, address indexed from)` |
| `0xb4e1304f97b5093610f51b33ddab6622388422e2dac138b0d32f93dcfbd39edf` | `Deposited(address indexed asset, uint256 amount, address indexed from)` |

### Errors

| selector | error |
| --- | --- |
| `0x9996b315` | `AddressEmptyCode(address target)` |
| `0xcd786059` | `AddressInsufficientBalance(address account)` |
| `0x423311c0` | `AlreadySealed()` |
| `0x238a2e9e` | `AlreadySeeded(address account)` |
| `0x154c51b8` | `FactoryAlreadySet()` |
| `0x1425ea42` | `FailedInnerCall()` |
| `0xff633a38` | `LengthMismatch()` |
| `0x44023105` | `NoWeight()` |
| `0x4b130ff2` | `NotAccepted(address asset)` |
| `0x93687c0b` | `NotCreator()` |
| `0xbfcc30a3` | `NotPartner(address account)` |
| `0xbfc6c337` | `NotRegistered(address account)` |
| `0xc1f31ec9` | `NotSealed()` |
| `0xb90cdbb1` | `NotTreasury()` |
| `0x5274afe7` | `SafeERC20FailedOperation(address token)` |
| `0x791aad89` | `ShortTransfer()` |
| `0x085de625` | `TooEarly()` |
| `0xd92e233d` | `ZeroAddress()` |
| `0x1f2a2005` | `ZeroAmount()` |
| `0x168cecf7` | `ZeroWeight(address account)` |

### Constants and immutables

| kind | visibility | type | name | value |
| --- | --- | --- | --- | --- |
| constant | private | `uint256` | `SCALE` | `1e18` |
| immutable | public | `address` | `creator` | set in the constructor |
| immutable | public | `address` | `treasury` | set in the constructor |
| immutable | public | `address` | `marketing` | set in the constructor |
| immutable | public | `address` | `pairFactory` | set in the constructor |
| immutable | public | `address` | `romul` | set in the constructor |
| immutable | public | `address` | `dai` | set in the constructor |
| immutable | public | `uint256` | `start` | set in the constructor |

## Router

Source: `contracts/periphery/Router.sol`. Write functions 10, read functions 14, events 3, errors 18; no `receive` or `fallback`.

Constructor: `constructor(address owner_, address factory_, address marketing_, address feeRecipient_, address basePair_, address romul_)`

### Write

| selector | signature |
| --- | --- |
| `0xe8e33700` | `addLiquidity(address tokenA, address tokenB, uint256 amountADesired, uint256 amountBDesired, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline) returns (uint256 amountA, uint256 amountB, uint256 liquidity)` |
| `0x069ca487` | `clearFee(address tokenIn, address tokenOut, bool forPartners)` |
| `0xbaa2abde` | `removeLiquidity(address tokenA, address tokenB, uint256 liquidity, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline) returns (uint256 amountA, uint256 amountB)` |
| `0x325d8779` | `removeLiquidityWithPermit(address tokenA, address tokenB, uint256 liquidity, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline, uint8 v, bytes32 r, bytes32 s) returns (uint256 amountA, uint256 amountB)` |
| `0xab1da79c` | `setAdapter(address adapter_)` |
| `0x23ef59b5` | `setDefaultFee(bool forPartners, uint16 bp)` |
| `0x0d2aa086` | `setFee(address tokenIn, address tokenOut, bool forPartners, uint16 bp)` |
| `0xe74b981b` | `setFeeRecipient(address recipient)` |
| `0x243a8c09` | `swapExactTokens(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address to, uint256 deadline) returns (uint256 amountOut)` |
| `0x76058fca` | `swapExactTokensWithPermit(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address to, uint256 deadline, uint8 v, bytes32 r, bytes32 s) returns (uint256 amountOut)` |

### Read

| selector | signature |
| --- | --- |
| `0x6eb3abe0` | `MAX_FEE_BP() view returns (uint16)` |
| `0x03eadcfc` | `adapter() view returns (address)` |
| `0x5930919b` | `basePair() view returns (address)` |
| `0xf4b9fa75` | `dai() view returns (address)` |
| `0xbdf48057` | `defaultFeeBp(bool) view returns (uint16)` |
| `0xc45a0155` | `factory() view returns (address)` |
| `0x030e21cf` | `feeBp(address tokenIn, address tokenOut, bool forPartners) view returns (bool isSet, uint16 bp)` |
| `0x7ea72d25` | `feeEntries(uint256 offset, uint256 limit) view returns ((address tokenIn, address tokenOut, bool forPartners, uint16 bp)[] page, uint256 total)` |
| `0x0ed1d600` | `feeFor(address tokenIn, address tokenOut, address account) view returns (uint16)` |
| `0x46904840` | `feeRecipient() view returns (address)` |
| `0x2d3e474a` | `marketing() view returns (address)` |
| `0x8da5cb5b` | `owner() view returns (address)` |
| `0xf3914b89` | `protocolPair(address tokenA, address tokenB) view returns (address pair)` |
| `0xf66fdc64` | `romul() view returns (address)` |

### Events

| topic0 | event |
| --- | --- |
| `0x4a1a2a6176e9646d9e3157f7c2ab3c499f18337c0b0828cfb28e0a61de4a11f7` | `LiquidityAdded(address indexed pair, address indexed to, uint256 amountA, uint256 amountB, uint256 liquidity)` |
| `0xbc7d19d505c7ec4db83f3b51f19fb98c4c8a99922e7839d1ee608dfbee29501b` | `LiquidityRemoved(address indexed pair, address indexed to, uint256 liquidity, uint256 amountA, uint256 amountB)` |
| `0xfb0564cf003c57242862a25fa8a04b2bbeee971c23c8f44f06636e8f73127ead` | `Swapped(address indexed sender, address indexed tokenIn, address indexed tokenOut, uint256 amountIn, uint256 fee, uint256 amountOut, address to)` |

### Errors

| selector | error |
| --- | --- |
| `0xa091855e` | `AdapterNotSet()` |
| `0x9996b315` | `AddressEmptyCode(address target)` |
| `0xcd786059` | `AddressInsufficientBalance(address account)` |
| `0xf66e9048` | `BadRecipient(address to)` |
| `0x203d82d8` | `Expired()` |
| `0x1425ea42` | `FailedInnerCall()` |
| `0x8ea70c07` | `FeeTooHigh(uint16 bp)` |
| `0x5c6d7b73` | `IdenticalTokens()` |
| `0x9ae8017c` | `InsufficientAmountA(uint256 amountA, uint256 amountAMin)` |
| `0x356f5f64` | `InsufficientAmountB(uint256 amountB, uint256 amountBMin)` |
| `0x2c19b8b8` | `InsufficientOutput(uint256 amountOut, uint256 minOut)` |
| `0xde60f0b0` | `NotBasePair()` |
| `0x30cd7471` | `NotOwner()` |
| `0x38536c52` | `NotProtocolPair()` |
| `0x56b724b9` | `NotRomul()` |
| `0x5274afe7` | `SafeERC20FailedOperation(address token)` |
| `0xd92e233d` | `ZeroAddress()` |
| `0x1f2a2005` | `ZeroAmount()` |

### Constants and immutables

| kind | visibility | type | name | value |
| --- | --- | --- | --- | --- |
| constant | public | `uint16` | `MAX_FEE_BP` | `100` |
| constant | private | `uint256` | `BP` | `10_000` |
| constant | private | `uint256` | `FACTORY_GAS` | `30_000` |
| constant | private | `uint256` | `EXTERNAL` | `0` |
| constant | private | `uint256` | `DAI` | `1` |
| constant | private | `uint256` | `ROMUL` | `2` |
| constant | private | `uint256` | `PRODUCT` | `3` |
| immutable | public | `address` | `owner` | set in the constructor |
| immutable | public | `address` | `factory` | set in the constructor |
| immutable | public | `address` | `marketing` | set in the constructor |
| immutable | public | `address` | `basePair` | set in the constructor |
| immutable | public | `address` | `romul` | set in the constructor |
| immutable | public | `address` | `dai` | set in the constructor |

## UniswapV3Adapter

Source: `contracts/periphery/UniswapV3Adapter.sol`. Write functions 1, read functions 6, events 0, errors 8; no `receive` or `fallback`.

Constructor: `constructor(address swapRouter_, address dai_, address usdt_, address usdc_, uint24 usdtPoolFee_, uint24 usdcPoolFee_)`

### Write

| selector | signature |
| --- | --- |
| `0xd5bcb9b5` | `swap(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address to) returns (uint256 amountOut)` |

### Read

| selector | signature |
| --- | --- |
| `0xf4b9fa75` | `dai() view returns (address)` |
| `0xc31c9c07` | `swapRouter() view returns (address)` |
| `0x3e413bee` | `usdc() view returns (address)` |
| `0xcdad4fae` | `usdcPoolFee() view returns (uint24)` |
| `0x2f48ab7d` | `usdt() view returns (address)` |
| `0x674e43e7` | `usdtPoolFee() view returns (uint24)` |

### Events

_none_

### Errors

| selector | error |
| --- | --- |
| `0x9996b315` | `AddressEmptyCode(address target)` |
| `0xcd786059` | `AddressInsufficientBalance(address account)` |
| `0xf66e9048` | `BadRecipient(address to)` |
| `0x1425ea42` | `FailedInnerCall()` |
| `0x20aae256` | `PartialFill(uint256 spent, uint256 amountIn)` |
| `0x5274afe7` | `SafeERC20FailedOperation(address token)` |
| `0x90a2caf2` | `Unsupported()` |
| `0xd92e233d` | `ZeroAddress()` |

### Constants and immutables

| kind | visibility | type | name | value |
| --- | --- | --- | --- | --- |
| immutable | public | `address` | `swapRouter` | set in the constructor |
| immutable | public | `address` | `dai` | set in the constructor |
| immutable | public | `address` | `usdt` | set in the constructor |
| immutable | public | `address` | `usdc` | set in the constructor |
| immutable | public | `uint24` | `usdtPoolFee` | set in the constructor |
| immutable | public | `uint24` | `usdcPoolFee` | set in the constructor |

## Multisig

Source: `contracts/wallet/Multisig.sol`. Write functions 5, read functions 6, events 5, errors 14, also receive.

Constructor: `constructor(address[] owners_, uint256 threshold_)`

### Write

| selector | signature |
| --- | --- |
| `0xba0179b5` | `confirm(uint256 id)` |
| `0xfe0d94c1` | `execute(uint256 id)` |
| `0xa8f84259` | `propose(address[] to, uint256[] value, bytes[] data) returns (uint256 id)` |
| `0xe20056e6` | `replaceOwner(address old, address new_)` |
| `0x20c5429b` | `revoke(uint256 id)` |

### Read

| selector | signature |
| --- | --- |
| `0x4e831d7a` | `confirmedBy(uint256, address) view returns (bool)` |
| `0x2f54bf6e` | `isOwner(address) view returns (bool)` |
| `0xaffe39c1` | `owners() view returns (address[])` |
| `0x30326c17` | `proposal(uint256 id) view returns (address[] to, uint256[] value, bytes[] data, uint256 confirmations, bool executed)` |
| `0xda35c664` | `proposalCount() view returns (uint256)` |
| `0x42cde4e8` | `threshold() view returns (uint256)` |

### Events

| topic0 | event |
| --- | --- |
| `0x6f220d98c15dbd07fdc24781b682ea34f92411fc61b83c761dd927afbe02d3fd` | `Confirmed(uint256 indexed id, address indexed owner)` |
| `0x7271f8b3d48d26ccc839c0f424fe9e12fe4e058108b58c096c078659c7fbadf6` | `Executed(uint256 indexed id, address indexed executor)` |
| `0x0647e02c730b94c30d2e3d2002bcbc052266c1c2ae828a4bafa8a46f7bd415ba` | `OwnerReplaced(address indexed old, address indexed new_)` |
| `0xaa9a4d6243341331785569c732ffe9c81a3e9c2aafa58faab1afe4797668433f` | `Proposed(uint256 indexed id, address indexed proposer)` |
| `0x0819476e55ffbe23df64353d5f7898429609397cc93c44300b058b51648f7878` | `Revoked(uint256 indexed id, address indexed owner)` |

### Errors

| selector | error |
| --- | --- |
| `0x5f8a9c0b` | `AlreadyConfirmed()` |
| `0x0dc10197` | `AlreadyExecuted()` |
| `0x6f4c8c3c` | `BadOwners()` |
| `0xb891a4fb` | `BadThreshold()` |
| `0x5c0dee5d` | `CallFailed(uint256 index, bytes reason)` |
| `0x3db2a12a` | `Empty()` |
| `0xff633a38` | `LengthMismatch()` |
| `0xe471069a` | `NotConfirmed()` |
| `0xb9310b56` | `NotEnoughConfirmations()` |
| `0x30cd7471` | `NotOwner()` |
| `0x14d4a4e8` | `OnlySelf()` |
| `0x8fb02170` | `UnknownOwner()` |
| `0x5d5d3ca0` | `UnknownProposal()` |
| `0xd92e233d` | `ZeroAddress()` |

### Constants and immutables

| kind | visibility | type | name | value |
| --- | --- | --- | --- | --- |
| immutable | public | `uint256` | `threshold` | set in the constructor |

## Lens

Source: `contracts/periphery/Lens.sol`. Write functions 0, read functions 20, events 0, errors 1; no `receive` or `fallback`.

Constructor: `constructor(address token_, address marketing_, address staking_, address pair_, address router_, address vault_)`

### Write

_none_

### Read

| selector | signature |
| --- | --- |
| `0xded8749a` | `account(address product, address who, uint256 offset, uint256 limit) view returns ((bool isRegistered, address parent, bool isPartner, uint256 balance, uint256 staked, uint256 key, uint8 depth, (uint256 id, (address account, uint64 start, uint64 end, uint64 lastClaim, uint16 termWeeks, uint16 rateBp, bool returned, uint256 amount, uint256 yieldPaid) position, uint256 pending)[] positions, uint256 vaultWeight, uint256 children, uint256 partnerPaid, uint256 partnerClaimable) a, uint256 totalPositions)` |
| `0x7865e71f` | `budgetOf(address product) view returns (uint256 budget, uint256 reserved, uint256 paid)` |
| `0xf2f4eb26` | `core() view returns ((address token, address marketing, address staking, address pair, address router, address vault, address vaultLens, uint256 totalSupply, address marketingCreator, address marketingFactory, bool marketingSealed, uint256 partnerCount, address keyStaking, uint256 genesis, uint16 maxRateBp, uint16 minWeeks, uint16 maxWeeks, uint256 minAmount, (uint16 maxWeeks, uint16 rateBp)[] rates, uint16[] multipliers, uint16[20] shareBp, uint256[20] depthThreshold, address pairToken0, address pairToken1, address pairFactory, address routerOwner, address feeRecipient, address adapter, uint16 defaultFeeBpPartners, uint16 defaultFeeBpOthers, uint256 vaultStart, bool vaultSealed) c)` |
| `0x5311da56` | `downlineAt(address product, address who, uint8 level, uint256 offset, uint256 limit) view returns ((address account, uint256 staked, uint256 positions, uint256 children)[] rows, uint256 total)` |
| `0x93902c25` | `downlineCounts(address product, address who, uint8 maxDepth) view returns (uint256[] counts)` |
| `0x6595dd5b` | `downlineStaked(address product, address who, uint8 level, uint256 offset, uint256 limit) view returns (uint256)` |
| `0x501dc709` | `levels(address product, address who) view returns ((uint256 rate, uint256 claimable, bool open, uint256 opensAt, uint256 expected, uint256 settledAt)[20])` |
| `0x80f55605` | `market() view returns ((address otherToken, uint256 reserveToken, uint256 reserveOther, uint32 blockTimestampLast, uint256 price, uint256 price0CumulativeLast, uint256 price1CumulativeLast, uint256 lpTotalSupply) m)` |
| `0x7a06f9db` | `marketingContract() view returns (address)` |
| `0x70fd6a11` | `marks(address product, address who, uint8 level) view returns (uint256[] markHours, uint256[] drops)` |
| `0xa8aa1b31` | `pair() view returns (address)` |
| `0xa590fbdb` | `products(uint256 offset, uint256 limit) view returns (address[] page, uint256 total)` |
| `0xba89214b` | `quote(address tokenIn, address tokenOut, uint256 amountIn, address who) view returns (uint256 amountOut, uint16 feeBp)` |
| `0xf887ea40` | `router() view returns (address)` |
| `0x4cf088d9` | `staking() view returns (address)` |
| `0xceb0ca31` | `stakingStats(address product) view returns ((uint256 staked, uint256 rewardBudget, uint256 obligations, uint256 positionCount) s)` |
| `0x95bf75fd` | `system() view returns ((uint256 registered, uint256 partners, uint256 staked, uint256 rewardBudget, uint256 obligations, uint256 positionCount) s)` |
| `0xfc0c546a` | `token() view returns (address)` |
| `0xfbfa77cf` | `vault() view returns (address)` |
| `0x2ba727fb` | `vaultLens() view returns (address)` |

### Events

_none_

### Errors

| selector | error |
| --- | --- |
| `0x7a719987` | `NotProduct()` |

### Constants and immutables

| kind | visibility | type | name | value |
| --- | --- | --- | --- | --- |
| constant | private | `uint256` | `BP` | `10_000` |
| constant | private | `uint256` | `LEVELS` | `20` |
| immutable | public | `address` | `token` | set in the constructor |
| immutable | public | `address` | `marketingContract` | set in the constructor |
| immutable | public | `address` | `staking` | set in the constructor |
| immutable | public | `address` | `pair` | set in the constructor |
| immutable | public | `address` | `router` | set in the constructor |
| immutable | public | `address` | `vault` | set in the constructor |
| immutable | public | `VaultLens` | `vaultLens` | set in the constructor |

## VaultLens

Source: `contracts/periphery/VaultLens.sol`. Write functions 0, read functions 9, events 0, errors 0; no `receive` or `fallback`.

Constructor: `constructor(address staking_, address marketing_, address pair_, address vault_)`

### Write

_none_

### Read

| selector | signature |
| --- | --- |
| `0xdf8e3271` | `cellsOf(address who, uint256 offset, uint256 limit) view returns (address[] assets, uint256[] amounts, uint256[] valuesDai, uint256 total)` |
| `0x7a06f9db` | `marketingContract() view returns (address)` |
| `0xa8aa1b31` | `pair() view returns (address)` |
| `0x2e428864` | `receivedOf(address who) view returns ((uint256 positionsDai) r)` |
| `0x4cf088d9` | `staking() view returns (address)` |
| `0x6aca111f` | `valueDai(address asset, uint256 amount) view returns (uint256)` |
| `0xfbfa77cf` | `vault() view returns (address)` |
| `0x339c2684` | `vaultHeld(uint256 offset, uint256 limit) view returns (address[] assets, uint256[] held, uint256[] valuesDai, uint256 total)` |
| `0x54fe6b9c` | `vaultOf(address who, uint256 offset, uint256 limit) view returns ((uint256 weight, uint256 shareBp, address[] assets, uint256[] amounts, uint256[] valuesDai) v, uint256 total)` |

### Events

_none_

### Errors

_none_

### Constants and immutables

| kind | visibility | type | name | value |
| --- | --- | --- | --- | --- |
| constant | private | `uint256` | `BP` | `10_000` |
| immutable | public | `address` | `staking` | set in the constructor |
| immutable | public | `address` | `marketingContract` | set in the constructor |
| immutable | public | `address` | `pair` | set in the constructor |
| immutable | public | `address` | `vault` | set in the constructor |

## ProductFactory

Source: `factory/contracts/ProductFactory.sol`. Write functions 3, read functions 29, events 3, errors 37; no `receive` or `fallback`.

Constructor: `constructor(address romul_, address dai_, address basePair_, address pairFactory_, address marketing_, address rootStaking_, address vault_)`

### Write

| selector | signature |
| --- | --- |
| `0x84aa4a03` | `create((string name, string symbol, uint256 supply, uint256 minAmount, uint256 romulAmount, uint8 profile, uint16 rateBp, uint16 pairBp, uint16 handBp, (address recipient, uint16 bp, uint8 termYears)[] locks, uint16[20] shareBp, bool keyRomul, uint256[20] thresholds, uint16 lpBurnBp, (address recipient, uint16 bp, uint8 termYears)[] lpLocks, bool startChain) p) returns (address token)` |
| `0xfcfff16f` | `open()` |
| `0x092545ce` | `setTeam(address account, bool enabled)` |

### Read

| selector | signature |
| --- | --- |
| `0xa4814551` | `CREATOR_K() view returns (uint256)` |
| `0xe8f86e4f` | `LOAD_BP() view returns (uint256)` |
| `0xd3229343` | `MAX_LOCKS() view returns (uint256)` |
| `0x7eb73388` | `MAX_LOCK_YEARS() view returns (uint256)` |
| `0xa246dcbf` | `MAX_RATE_BP() view returns (uint256)` |
| `0x32cb6b0c` | `MAX_SUPPLY() view returns (uint256)` |
| `0xdca4bcb2` | `MIN_ENTRY_DAI() view returns (uint256)` |
| `0x07d79662` | `MIN_RATE_BP() view returns (uint256)` |
| `0xaada9a65` | `MIN_REWARDS_BP() view returns (uint256)` |
| `0x35917c64` | `MIN_SUPPLY() view returns (uint256)` |
| `0x85d239bf` | `PROTOCOL_BP() view returns (uint256)` |
| `0x83914540` | `YEAR() view returns (uint256)` |
| `0x5930919b` | `basePair() view returns (address)` |
| `0xf4b9fa75` | `dai() view returns (address)` |
| `0xd5f39488` | `deployer() view returns (address)` |
| `0xc87fa42a` | `isAsset(address) view returns (bool)` |
| `0x47535d7b` | `isOpen() view returns (bool)` |
| `0x24851914` | `isTeam(address) view returns (bool)` |
| `0x2d3e474a` | `marketing() view returns (address)` |
| `0xe14f870d` | `pairFactory() view returns (address)` |
| `0xcfd01db9` | `productAt(uint256 index) view returns ((address creator, address token, address pair, address staking, address treasuryLock, address[] tokenLocks, address[] lpLocks, uint16 rateBp, uint256 rewards, uint256 partnerBudget, uint256[20] thresholds, (string name, string symbol, uint256 supply, uint256 minAmount, uint256 romulAmount, uint8 profile, uint16 rateBp, uint16 pairBp, uint16 handBp, (address recipient, uint16 bp, uint8 termYears)[] locks, uint16[20] shareBp, bool keyRomul, uint256[20] thresholds, uint16 lpBurnBp, (address recipient, uint16 bp, uint8 termYears)[] lpLocks, bool startChain) params))` |
| `0xe0f6ef87` | `productCount() view returns (uint256)` |
| `0x9199607b` | `productOf(address token) view returns ((address creator, address token, address pair, address staking, address treasuryLock, address[] tokenLocks, address[] lpLocks, uint16 rateBp, uint256 rewards, uint256 partnerBudget, uint256[20] thresholds, (string name, string symbol, uint256 supply, uint256 minAmount, uint256 romulAmount, uint8 profile, uint16 rateBp, uint16 pairBp, uint16 handBp, (address recipient, uint16 bp, uint8 termYears)[] locks, uint16[20] shareBp, bool keyRomul, uint256[20] thresholds, uint16 lpBurnBp, (address recipient, uint16 bp, uint8 termYears)[] lpLocks, bool startChain) params))` |
| `0xef14e079` | `profile(uint8 id) pure returns (uint16[] multiplierBp, uint16 rateBp)` |
| `0xf66fdc64` | `romul() view returns (address)` |
| `0xe917f858` | `rootStaking() view returns (address)` |
| `0x41b488ce` | `symbolTaken(string symbol) view returns (bool)` |
| `0x61d027b3` | `treasury() view returns (address)` |
| `0xfbfa77cf` | `vault() view returns (address)` |

### Events

| topic0 | event |
| --- | --- |
| `0xd1dcd00534373f20882b79e6ab6875a5c358c5bd576448757ed50e63069ab518` | `Opened()` |
| `0x8e7e335c8b4531d81c51da64671af941191714f5bf1cb59ecaf5f7a3b9b39c7d` | `ProductCreated(address indexed creator, address indexed token, address pair, address staking)` |
| `0x963234866dd0e2d07b30b078599a5d1259133cd1ff41cf8715f02ee6510a6fb6` | `TeamSet(address indexed account, bool enabled)` |

### Errors

| selector | error |
| --- | --- |
| `0x9996b315` | `AddressEmptyCode(address target)` |
| `0xcd786059` | `AddressInsufficientBalance(address account)` |
| `0x965f8d94` | `AlreadyOpen()` |
| `0x16fe19b9` | `BadBasePair()` |
| `0xbb5da394` | `BadLockTerm()` |
| `0x20086434` | `BadLpShares()` |
| `0x6910cbb8` | `BadMinAmount()` |
| `0x153736cd` | `BadName()` |
| `0x339fc5f6` | `BadProfile()` |
| `0x491dee21` | `BadRate()` |
| `0x6be6b7da` | `BadRootStaking()` |
| `0xec4ebdaf` | `BadSupply()` |
| `0x73a289b0` | `BadSymbol()` |
| `0x78ea4895` | `BadThreshold(uint256 level)` |
| `0x5d1c3036` | `BadVault()` |
| `0xd4e2be19` | `CreatorShareTooHigh()` |
| `0xc30c730a` | `EmptyBasePair()` |
| `0xef535e76` | `EntryTooSmall(uint256 daiValue)` |
| `0x1425ea42` | `FailedInnerCall()` |
| `0x63cc04ee` | `KeyWithoutProgram()` |
| `0x09d16e81` | `NotCovered(uint256 rewards, uint256 required)` |
| `0xe9f3e974` | `NotTeam()` |
| `0xb90cdbb1` | `NotTreasury()` |
| `0x5088d84e` | `OverAllocated()` |
| `0x129deb28` | `PairInUse(address pair)` |
| `0x3a592ac4` | `ReservedSymbol()` |
| `0x6532bafa` | `ReservedWord()` |
| `0xac00b4dc` | `RewardsBelowFloor()` |
| `0x5274afe7` | `SafeERC20FailedOperation(address token)` |
| `0xf0c59927` | `SymbolTaken()` |
| `0x899bfca2` | `ThresholdAboveSupply()` |
| `0xf78b9862` | `ThresholdsNotZero()` |
| `0xf4db984e` | `TooManyLocks()` |
| `0x64a6d034` | `UnknownProduct()` |
| `0xd92e233d` | `ZeroAddress()` |
| `0x1e4f08a2` | `ZeroLockShare()` |
| `0x3dd0f3b7` | `ZeroPairShare()` |

### Constants and immutables

| kind | visibility | type | name | value |
| --- | --- | --- | --- | --- |
| constant | public | `uint256` | `LOAD_BP` | `2400` |
| constant | public | `uint256` | `MIN_REWARDS_BP` | `2000` |
| constant | public | `uint256` | `CREATOR_K` | `2` |
| constant | public | `uint256` | `PROTOCOL_BP` | `100` |
| constant | public | `uint256` | `MIN_ENTRY_DAI` | `100e18` |
| constant | public | `uint256` | `MAX_LOCKS` | `10` |
| constant | public | `uint256` | `MAX_LOCK_YEARS` | `5` |
| constant | public | `uint256` | `YEAR` | `365 days` |
| constant | public | `uint256` | `MIN_SUPPLY` | `1e6 * 1e18` |
| constant | public | `uint256` | `MAX_SUPPLY` | `1e12 * 1e18` |
| constant | public | `uint256` | `MIN_RATE_BP` | `25` |
| constant | public | `uint256` | `MAX_RATE_BP` | `300` |
| constant | private | `uint256` | `BP` | `10_000` |
| constant | private | `uint256` | `LEVELS` | `20` |
| constant | private | `bytes` | `LADDER` | `hex"0102030405060708090a0c0e101214191e232832"` |
| constant | private | `bytes` | `TABLE0` | `hex"271027102710271026ff26ee26dc26c926b526a0268b2675265e2646262d261325f825dc25be25a025812560253e251b24f724d124aa24812458242c23ff23d123a12370233d230822d2229a2260222521e821a92169212620e3209d2055200c1fc21f751f271ed71e861e331ddf1d891d311cd91c7f1c241bc71b6a1b0b1aac1a4b19ea1988192618c3186017fc1798173516d1166d160915a6154314e1147f141e13bd135e12ff12a2124511ea1190113810e0108a10360fe30f920f420ef40ea70e5d0e140dcc0d860d430d000cc00c810c440c090bcf0b970b610b2c0af90ac80a980a6a0a3d0a1109e809bf09980972094e092b090908e808c908ab088d08710856083c0823080b07f407de07c907b407a0078d077b076a07590749073a072b071d070f070206f506e906de06d306c806be06b406ab06a2069a0691068a0682067b0674066d06670661065b06560651064c06470642063e063906350631062e062a062706230620061d061a0618061506130610060e060c060a0608060606040602060105ff05fd05fc05fb05f905f805f705f605f405f305f205f105f005ef05ef05ee05ed05ec05ec05eb05ea05ea05e905e805e805e705e705e605e605e505e505e505e405e405e405e305e305e305e205e205e205e205e105e105e105e105e005e005e005e005e005e005df05df05df05df05df05df05df05de05de05de05de05de05de05de05de05de05de05de05de05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dc"` |
| constant | private | `bytes` | `TABLE1` | `hex"271027102710271026f326d526b42692266e2647261e25f225c425942560252a24f024b42474243123ea239f235122ff22a9225021f22190212a20c020511fdf1f691eee1e701dee1d681cde1c521bc21b2f1a9a1a02196818cd1830179216f3165415b51516147813db133f12a6120e117910e610560fc90f400eba0e380db90d3f0cc90c560be80b7e0b180ab60a5809fe09a80956090808be0877083407f407b7077e0747071406e306b5068a0661063a061505f305d305b40598057d0563054b05350520050c04fa04e804d804c904ba04ad04a00495048a047f0475046c0464045c0454044d04470441043b04360431042c04270423041f041c0419041504120410040d040b0408040604040402040103ff03fe03fc03fb03fa03f903f703f603f603f503f403f303f203f203f103f003f003ef03ef03ee03ee03ee03ed03ed03ed03ec03ec03ec03ec03eb03eb03eb03eb03eb03ea03ea03ea03ea03ea03ea03ea03e903e903e903e903e903e903e903e903e903e903e903e903e903e903e903e903e8"` |
| constant | private | `bytes` | `TABLE2` | `hex"271027102710271026e526b52682264b261025cf258a253f24ef2498243c23d9236f22fe22852206217e20ef20581fba1f141e661db11cf41c321b691a9a19c718ef1814173616561576149513b512d811fc112510510f830eba0df70d3b0c860bd80b320a9309fc096d08e6086607ee077d071306b0065305fd05ac0562051c04dc04a004690436040703db03b3038e036c034d0330031602fe02e702d302c002af029f029102830277026c02620258025002480241023a0234022f022a02250221021d021a021602130211020e020c020a020802060205020302020201020001ff01fe01fd01fc01fb01fb01fa01fa01f901f901f801f801f801f701f701f701f701f601f601f601f601f601f501f501f501f501f501f501f501f501f501f501f501f501f501f4"` |
| immutable | public | `address` | `romul` | set in the constructor |
| immutable | public | `address` | `dai` | set in the constructor |
| immutable | public | `address` | `basePair` | set in the constructor |
| immutable | public | `address` | `pairFactory` | set in the constructor |
| immutable | public | `address` | `marketing` | set in the constructor |
| immutable | public | `address` | `rootStaking` | set in the constructor |
| immutable | public | `address` | `vault` | set in the constructor |
| immutable | public | `address` | `treasury` | set in the constructor |
| immutable | public | `address` | `deployer` | set in the constructor |
| immutable | private | `bool` | `_romulFirst` | set in the constructor |

## ProductDeployer

Source: `factory/contracts/ProductDeployer.sol`. Write functions 2, read functions 1, events 0, errors 1; no `receive` or `fallback`.

Constructor: `constructor()`

### Write

| selector | signature |
| --- | --- |
| `0x174acd3f` | `createLock(address beneficiary, uint64 start, uint64 duration) returns (address)` |
| `0x21755977` | `issueToken(string name, string symbol, uint256 supply) returns (address)` |

### Read

| selector | signature |
| --- | --- |
| `0xc45a0155` | `factory() view returns (address)` |

### Events

_none_

### Errors

| selector | error |
| --- | --- |
| `0x32cc7236` | `NotFactory()` |

### Constants and immutables

| kind | visibility | type | name | value |
| --- | --- | --- | --- | --- |
| immutable | public | `address` | `factory` | set in the constructor |

## ProductToken

Source: `factory/contracts/ProductToken.sol`. Write functions 4, read functions 9, events 3, errors 14; no `receive` or `fallback`.

Constructor: `constructor(string name_, string symbol_, uint256 supply, address recipient)`

### Write

| selector | signature |
| --- | --- |
| `0x095ea7b3` | `approve(address spender, uint256 value) returns (bool)` |
| `0xd505accf` | `permit(address owner, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s)` |
| `0xa9059cbb` | `transfer(address to, uint256 value) returns (bool)` |
| `0x23b872dd` | `transferFrom(address from, address to, uint256 value) returns (bool)` |

### Read

| selector | signature |
| --- | --- |
| `0x3644e515` | `DOMAIN_SEPARATOR() view returns (bytes32)` |
| `0xdd62ed3e` | `allowance(address owner, address spender) view returns (uint256)` |
| `0x70a08231` | `balanceOf(address account) view returns (uint256)` |
| `0x313ce567` | `decimals() view returns (uint8)` |
| `0x84b0196e` | `eip712Domain() view returns (bytes1 fields, string name, string version, uint256 chainId, address verifyingContract, bytes32 salt, uint256[] extensions)` |
| `0x06fdde03` | `name() view returns (string)` |
| `0x7ecebe00` | `nonces(address owner) view returns (uint256)` |
| `0x95d89b41` | `symbol() view returns (string)` |
| `0x18160ddd` | `totalSupply() view returns (uint256)` |

### Events

| topic0 | event |
| --- | --- |
| `0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925` | `Approval(address indexed owner, address indexed spender, uint256 value)` |
| `0x0a6387c9ea3628b88a633bb4f3b151770f70085117a15f9bf3787cda53f13d31` | `EIP712DomainChanged()` |
| `0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef` | `Transfer(address indexed from, address indexed to, uint256 value)` |

### Errors

| selector | error |
| --- | --- |
| `0xf645eedf` | `ECDSAInvalidSignature()` |
| `0xfce698f7` | `ECDSAInvalidSignatureLength(uint256 length)` |
| `0xd78bce0c` | `ECDSAInvalidSignatureS(bytes32 s)` |
| `0xfb8f41b2` | `ERC20InsufficientAllowance(address spender, uint256 allowance, uint256 needed)` |
| `0xe450d38c` | `ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)` |
| `0xe602df05` | `ERC20InvalidApprover(address approver)` |
| `0xec442f05` | `ERC20InvalidReceiver(address receiver)` |
| `0x96c6fd1e` | `ERC20InvalidSender(address sender)` |
| `0x94280d62` | `ERC20InvalidSpender(address spender)` |
| `0x62791302` | `ERC2612ExpiredSignature(uint256 deadline)` |
| `0x4b800e46` | `ERC2612InvalidSigner(address signer, address owner)` |
| `0x752d88c0` | `InvalidAccountNonce(address account, uint256 currentNonce)` |
| `0xb3512b0c` | `InvalidShortString()` |
| `0x305a27a9` | `StringTooLong(string str)` |

### Constants and immutables

_none_

## ProductLens

Source: `factory/contracts/ProductLens.sol`. Write functions 0, read functions 7, events 0, errors 1; no `receive` or `fallback`.

Constructor: `constructor(address marketing_, address router_)`

### Write

_none_

### Read

| selector | signature |
| --- | --- |
| `0x69fc09b9` | `MAX_PAGE() view returns (uint256)` |
| `0x7a06f9db` | `marketingContract() view returns (address)` |
| `0x0816b509` | `productBalances(address product, address who) view returns ((uint256 tokenBalance, uint256 lpBalance, uint256 tokenAllowanceStaking, uint256 tokenAllowanceRouter, uint256 lpAllowanceRouter) b)` |
| `0x099481d2` | `productMarket(address product) view returns ((address pair, address otherToken, uint256 reserveToken, uint256 reserveOther, uint256 priceOther, uint256 priceDai, uint256 lpTotalSupply, uint32 blockTimestampLast, uint256 price0CumulativeLast, uint256 price1CumulativeLast) m)` |
| `0x9199607b` | `productOf(address product) view returns ((address staking, address stakeToken, address rewardToken, string name, string symbol, uint8 decimals, uint256 totalSupply, address pair, bool confirmed, address keyStaking, uint16[20] shareBp, uint256[20] depthThreshold, uint256 genesis, (uint16 maxWeeks, uint16 rateBp)[] rates, uint16 maxRateBp, uint16 minWeeks, uint16 maxWeeks, uint256 minAmount, uint256 week, uint16 multiplierBp, uint256 staked, uint256 rewardBudget, uint256 obligations, uint256 budget, uint256 reserved, uint256 paid) v)` |
| `0x8893cea8` | `productPage(uint256 offset, uint256 limit) view returns ((address staking, address stakeToken, address rewardToken, string name, string symbol, uint8 decimals, uint256 totalSupply, address pair, bool confirmed, address keyStaking, uint16[20] shareBp, uint256[20] depthThreshold, uint256 genesis, (uint16 maxWeeks, uint16 rateBp)[] rates, uint16 maxRateBp, uint16 minWeeks, uint16 maxWeeks, uint256 minAmount, uint256 week, uint16 multiplierBp, uint256 staked, uint256 rewardBudget, uint256 obligations, uint256 budget, uint256 reserved, uint256 paid)[] rows, uint256 total)` |
| `0xf887ea40` | `router() view returns (address)` |

### Events

_none_

### Errors

| selector | error |
| --- | --- |
| `0x7a719987` | `NotProduct()` |

### Constants and immutables

| kind | visibility | type | name | value |
| --- | --- | --- | --- | --- |
| constant | public | `uint256` | `MAX_PAGE` | `50` |
| constant | private | `uint256` | `FACTORY_GAS` | `30_000` |
| immutable | public | `address` | `marketingContract` | set in the constructor |
| immutable | public | `address` | `router` | set in the constructor |

## Third-party code

Uniswap V2 and OpenZeppelin are not itemised: only the list of build artifacts.

| contract | source | functions | events | errors |
| --- | --- | --- | --- | --- |
| `Ownable` | `@openzeppelin/contracts/access/Ownable.sol` | 3 | 1 | 2 |
| `VestingWallet` | `@openzeppelin/contracts/finance/VestingWallet.sol` | 14 | 3 | 6 |
| `IERC5267` | `@openzeppelin/contracts/interfaces/IERC5267.sol` | 1 | 1 | 0 |
| `IERC1155Errors` | `@openzeppelin/contracts/interfaces/draft-IERC6093.sol` | 0 | 0 | 7 |
| `IERC20Errors` | `@openzeppelin/contracts/interfaces/draft-IERC6093.sol` | 0 | 0 | 6 |
| `IERC721Errors` | `@openzeppelin/contracts/interfaces/draft-IERC6093.sol` | 0 | 0 | 8 |
| `ERC20` | `@openzeppelin/contracts/token/ERC20/ERC20.sol` | 9 | 2 | 6 |
| `IERC20` | `@openzeppelin/contracts/token/ERC20/IERC20.sol` | 6 | 2 | 0 |
| `ERC20Permit` | `@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol` | 13 | 3 | 14 |
| `IERC20Metadata` | `@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol` | 9 | 2 | 0 |
| `IERC20Permit` | `@openzeppelin/contracts/token/ERC20/extensions/IERC20Permit.sol` | 3 | 0 | 0 |
| `SafeERC20` | `@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol` | 0 | 0 | 2 |
| `Address` | `@openzeppelin/contracts/utils/Address.sol` | 0 | 0 | 3 |
| `Context` | `@openzeppelin/contracts/utils/Context.sol` | 0 | 0 | 0 |
| `Nonces` | `@openzeppelin/contracts/utils/Nonces.sol` | 1 | 0 | 1 |
| `ShortStrings` | `@openzeppelin/contracts/utils/ShortStrings.sol` | 0 | 0 | 2 |
| `StorageSlot` | `@openzeppelin/contracts/utils/StorageSlot.sol` | 0 | 0 | 0 |
| `Strings` | `@openzeppelin/contracts/utils/Strings.sol` | 0 | 0 | 1 |
| `ECDSA` | `@openzeppelin/contracts/utils/cryptography/ECDSA.sol` | 0 | 0 | 3 |
| `EIP712` | `@openzeppelin/contracts/utils/cryptography/EIP712.sol` | 1 | 1 | 2 |
| `MessageHashUtils` | `@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol` | 0 | 0 | 0 |
| `Math` | `@openzeppelin/contracts/utils/math/Math.sol` | 0 | 0 | 1 |
| `SafeCast` | `@openzeppelin/contracts/utils/math/SafeCast.sol` | 0 | 0 | 4 |
| `SignedMath` | `@openzeppelin/contracts/utils/math/SignedMath.sol` | 0 | 0 | 0 |
| `UniswapV2ERC20` | `contracts/amm/UniswapV2ERC20.sol` | 13 | 2 | 0 |
| `UniswapV2Factory` | `contracts/amm/UniswapV2Factory.sol` | 8 | 1 | 0 |
| `UniswapV2Pair` | `contracts/amm/UniswapV2Pair.sol` | 27 | 6 | 0 |
| `IERC20` | `contracts/amm/interfaces/IERC20.sol` | 9 | 2 | 0 |
| `IUniswapV2Callee` | `contracts/amm/interfaces/IUniswapV2Callee.sol` | 1 | 0 | 0 |
| `IUniswapV2ERC20` | `contracts/amm/interfaces/IUniswapV2ERC20.sol` | 13 | 2 | 0 |
| `IUniswapV2Factory` | `contracts/amm/interfaces/IUniswapV2Factory.sol` | 8 | 1 | 0 |
| `IUniswapV2Pair` | `contracts/amm/interfaces/IUniswapV2Pair.sol` | 27 | 6 | 0 |
| `Math` | `contracts/amm/libraries/Math.sol` | 0 | 0 | 0 |
| `SafeMath` | `contracts/amm/libraries/SafeMath.sol` | 0 | 0 | 0 |
| `UQ112x112` | `contracts/amm/libraries/UQ112x112.sol` | 0 | 0 | 0 |
