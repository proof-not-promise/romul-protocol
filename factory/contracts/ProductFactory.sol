// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IProductFactory} from "../../contracts/interfaces/IProductFactory.sol";
import {IStaking} from "../../contracts/interfaces/IStaking.sol";
import {IMarketing} from "../../contracts/interfaces/IMarketing.sol";
import {IVault} from "../../contracts/interfaces/IVault.sol";
import {IUniswapV2Factory} from "../../contracts/amm/interfaces/IUniswapV2Factory.sol";
import {IUniswapV2Pair} from "../../contracts/amm/interfaces/IUniswapV2Pair.sol";
import {ProductDeployer} from "./ProductDeployer.sol";

/// @title ProductFactory
/// @notice Product factory of Romul Protocol: one call makes a product token, its pair with ROMUL and its staking, and hands out the whole supply; the factory keeps no rights and no balances.
contract ProductFactory is IProductFactory {
    using SafeERC20 for IERC20;

    struct Lock {
        address recipient;
        uint16 bp;
        uint8 termYears;
    }

    struct Params {
        string name;
        string symbol;
        uint256 supply;
        uint256 minAmount;
        uint256 romulAmount;
        uint8 profile;
        uint16 rateBp;
        uint16 pairBp;
        uint16 handBp;
        Lock[] locks;
        uint16[20] shareBp;
        bool keyRomul;
        uint256[20] thresholds;
        uint16 lpBurnBp;
        Lock[] lpLocks;
        bool startChain;
    }

    struct Product {
        address creator;
        address token;
        address pair;
        address staking;
        address treasuryLock;
        address[] tokenLocks;
        address[] lpLocks;
        uint16 rateBp;
        uint256 rewards;
        uint256 partnerBudget;
        uint256[20] thresholds;
        Params params;
    }

    struct Plan {
        uint256 pairAmount;
        uint256 handAmount;
        uint256 protocolHalf;
        uint256 rewards;
        uint256 partnerBudget;
        uint256 shareSum;
        uint16 rateBp;
        uint16[] table;
        uint256 tableSum;
        uint256[20] thresholds;
    }

    uint256 public constant LOAD_BP = 2400;
    uint256 public constant MIN_REWARDS_BP = 2000;
    uint256 public constant CREATOR_K = 2;
    uint256 public constant PROTOCOL_BP = 100;
    uint256 public constant MIN_ENTRY_DAI = 100e18;
    uint256 public constant MAX_LOCKS = 10;
    uint256 public constant MAX_LOCK_YEARS = 5;
    uint256 public constant YEAR = 365 days;
    uint256 public constant MIN_SUPPLY = 1e6 * 1e18;
    uint256 public constant MAX_SUPPLY = 1e12 * 1e18;
    uint256 public constant MIN_RATE_BP = 25;
    uint256 public constant MAX_RATE_BP = 300;
    uint256 private constant BP = 10_000;
    uint256 private constant LEVELS = 20;
    bytes private constant LADDER = hex"0102030405060708090a0c0e101214191e232832";
    bytes private constant TABLE0 = hex"271027102710271026ff26ee26dc26c926b526a0268b2675265e2646262d261325f825dc25be25a025812560253e251b24f724d124aa24812458242c23ff23d123a12370233d230822d2229a2260222521e821a92169212620e3209d2055200c1fc21f751f271ed71e861e331ddf1d891d311cd91c7f1c241bc71b6a1b0b1aac1a4b19ea1988192618c3186017fc1798173516d1166d160915a6154314e1147f141e13bd135e12ff12a2124511ea1190113810e0108a10360fe30f920f420ef40ea70e5d0e140dcc0d860d430d000cc00c810c440c090bcf0b970b610b2c0af90ac80a980a6a0a3d0a1109e809bf09980972094e092b090908e808c908ab088d08710856083c0823080b07f407de07c907b407a0078d077b076a07590749073a072b071d070f070206f506e906de06d306c806be06b406ab06a2069a0691068a0682067b0674066d06670661065b06560651064c06470642063e063906350631062e062a062706230620061d061a0618061506130610060e060c060a0608060606040602060105ff05fd05fc05fb05f905f805f705f605f405f305f205f105f005ef05ef05ee05ed05ec05ec05eb05ea05ea05e905e805e805e705e705e605e605e505e505e505e405e405e405e305e305e305e205e205e205e205e105e105e105e105e005e005e005e005e005e005df05df05df05df05df05df05df05de05de05de05de05de05de05de05de05de05de05de05de05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dd05dc";
    bytes private constant TABLE1 = hex"271027102710271026f326d526b42692266e2647261e25f225c425942560252a24f024b42474243123ea239f235122ff22a9225021f22190212a20c020511fdf1f691eee1e701dee1d681cde1c521bc21b2f1a9a1a02196818cd1830179216f3165415b51516147813db133f12a6120e117910e610560fc90f400eba0e380db90d3f0cc90c560be80b7e0b180ab60a5809fe09a80956090808be0877083407f407b7077e0747071406e306b5068a0661063a061505f305d305b40598057d0563054b05350520050c04fa04e804d804c904ba04ad04a00495048a047f0475046c0464045c0454044d04470441043b04360431042c04270423041f041c0419041504120410040d040b0408040604040402040103ff03fe03fc03fb03fa03f903f703f603f603f503f403f303f203f203f103f003f003ef03ef03ee03ee03ee03ed03ed03ed03ec03ec03ec03ec03eb03eb03eb03eb03eb03ea03ea03ea03ea03ea03ea03ea03e903e903e903e903e903e903e903e903e903e903e903e903e903e903e903e903e8";
    bytes private constant TABLE2 = hex"271027102710271026e526b52682264b261025cf258a253f24ef2498243c23d9236f22fe22852206217e20ef20581fba1f141e661db11cf41c321b691a9a19c718ef1814173616561576149513b512d811fc112510510f830eba0df70d3b0c860bd80b320a9309fc096d08e6086607ee077d071306b0065305fd05ac0562051c04dc04a004690436040703db03b3038e036c034d0330031602fe02e702d302c002af029f029102830277026c02620258025002480241023a0234022f022a02250221021d021a021602130211020e020c020a020802060205020302020201020001ff01fe01fd01fc01fb01fb01fa01fa01f901f901f801f801f801f701f701f701f701f601f601f601f601f601f501f501f501f501f501f501f501f501f501f501f501f501f501f4";

    address public immutable romul;
    address public immutable dai;
    address public immutable basePair;
    address public immutable pairFactory;
    address public immutable marketing;
    address public immutable rootStaking;
    address public immutable vault;
    address public immutable treasury;
    address public immutable deployer;
    bool private immutable _romulFirst;

    bool public isOpen;
    mapping(address => bool) public isTeam;
    mapping(address => bool) public isAsset;
    mapping(bytes32 => bool) private _symbols;
    address[] private _tokens;
    mapping(address => Product) private _products;

    event ProductCreated(address indexed creator, address indexed token, address pair, address staking);
    event TeamSet(address indexed account, bool enabled);
    event Opened();

    error ZeroAddress();
    error BadBasePair();
    error BadRootStaking();
    error BadVault();
    error NotTreasury();
    error NotTeam();
    error AlreadyOpen();
    error BadName();
    error BadSymbol();
    error ReservedSymbol();
    error ReservedWord();
    error SymbolTaken();
    error BadSupply();
    error BadMinAmount();
    error BadProfile();
    error BadRate();
    error TooManyLocks();
    error BadLockTerm();
    error ZeroLockShare();
    error BadLpShares();
    error OverAllocated();
    error ThresholdsNotZero();
    error KeyWithoutProgram();
    error BadThreshold(uint256 level);
    error ThresholdAboveSupply();
    error ZeroPairShare();
    error EmptyBasePair();
    error EntryTooSmall(uint256 daiValue);
    error NotCovered(uint256 rewards, uint256 required);
    error RewardsBelowFloor();
    error CreatorShareTooHigh();
    error PairInUse(address pair);
    error UnknownProduct();

    constructor(
        address romul_,
        address dai_,
        address basePair_,
        address pairFactory_,
        address marketing_,
        address rootStaking_,
        address vault_
    ) {
        if (
            romul_ == address(0) || dai_ == address(0) || basePair_ == address(0) || pairFactory_ == address(0)
                || marketing_ == address(0) || rootStaking_ == address(0) || vault_ == address(0)
        ) revert ZeroAddress();
        if (IUniswapV2Factory(pairFactory_).getPair(romul_, dai_) != basePair_) revert BadBasePair();
        (bool isProduct,,,) = IMarketing(marketing_).product(rootStaking_);
        if (!isProduct || IStaking(rootStaking_).stakeToken() != romul_) revert BadRootStaking();
        if (IVault(vault_).marketing() != marketing_) revert BadVault();
        romul = romul_;
        dai = dai_;
        basePair = basePair_;
        pairFactory = pairFactory_;
        marketing = marketing_;
        rootStaking = rootStaking_;
        vault = vault_;
        treasury = IMarketing(marketing_).treasury();
        _romulFirst = IUniswapV2Pair(basePair_).token0() == romul_;
        deployer = address(new ProductDeployer());
    }

    function setTeam(address account, bool enabled) external {
        if (msg.sender != treasury) revert NotTreasury();
        isTeam[account] = enabled;
        emit TeamSet(account, enabled);
    }

    function open() external {
        if (msg.sender != treasury) revert NotTreasury();
        if (isOpen) revert AlreadyOpen();
        isOpen = true;
        emit Opened();
    }

    function create(Params calldata p) external returns (address token) {
        if (!isOpen && !isTeam[msg.sender]) revert NotTeam();
        Plan memory s = _plan(p);
        token = ProductDeployer(deployer).issueToken(p.name, p.symbol, p.supply);
        _symbols[keccak256(bytes(p.symbol))] = true;
        Product storage r = _products[token];
        r.creator = msg.sender;
        r.token = token;
        _launch(r, p, s);
        _distribute(r, p, s);
        if (p.startChain && !IMarketing(marketing).isRegistered(msg.sender)) IMarketing(marketing).startChain(msg.sender);
        r.rateBp = s.rateBp;
        r.rewards = s.rewards;
        r.partnerBudget = s.partnerBudget;
        r.thresholds = s.thresholds;
        r.params = p;
        _tokens.push(token);
        emit ProductCreated(msg.sender, token, r.pair, r.staking);
    }

    function productCount() external view returns (uint256) {
        return _tokens.length;
    }

    function productAt(uint256 index) external view returns (Product memory) {
        return _products[_tokens[index]];
    }

    function productOf(address token) external view returns (Product memory) {
        if (_products[token].token == address(0)) revert UnknownProduct();
        return _products[token];
    }

    function symbolTaken(string calldata symbol) external view returns (bool) {
        return _symbols[keccak256(bytes(symbol))];
    }

    function profile(uint8 id) external pure returns (uint16[] memory multiplierBp, uint16 rateBp) {
        if (id > 2) revert BadProfile();
        (multiplierBp,) = _table(id);
        rateBp = _defaultRate(id);
    }

    function _launch(Product storage r, Params calldata p, Plan memory s) private {
        address token = r.token;
        address pair = IUniswapV2Factory(pairFactory).getPair(token, romul);
        if (pair == address(0)) pair = IUniswapV2Factory(pairFactory).createPair(token, romul);
        else if (IUniswapV2Pair(pair).totalSupply() != 0) revert PairInUse(pair);
        r.pair = pair;
        IERC20(token).safeTransfer(pair, s.pairAmount);
        IERC20(romul).safeTransferFrom(msg.sender, pair, p.romulAmount);
        uint256 lp = IUniswapV2Pair(pair).mint(address(this));
        uint256 left = lp;
        for (uint256 i; i < p.lpLocks.length; ++i) {
            uint256 amount = lp * p.lpLocks[i].bp / BP;
            address wallet = _wallet(p.lpLocks[i]);
            r.lpLocks.push(wallet);
            IERC20(pair).safeTransfer(wallet, amount);
            left -= amount;
        }
        if (left != 0) IERC20(pair).safeTransfer(address(0), left);
        isAsset[token] = true;
        isAsset[pair] = true;
        IStaking.Config memory c;
        c.stakeToken = token;
        c.rewardToken = token;
        c.marketing = marketing;
        c.rates = _rates(s.rateBp);
        c.multiplierBp = s.table;
        c.maxRateBp = s.rateBp;
        c.minWeeks = 2;
        c.maxWeeks = 50;
        c.minAmount = p.minAmount;
        address staking = IMarketing(marketing).registerProduct(c, p.keyRomul ? rootStaking : address(0), p.shareBp, s.thresholds);
        r.staking = staking;
        IERC20(token).forceApprove(staking, s.rewards);
        IStaking(staking).fundRewards(s.rewards);
        if (s.shareSum != 0) {
            IERC20(token).forceApprove(marketing, s.partnerBudget);
            IMarketing(marketing).fundMarketing(staking, s.partnerBudget);
        }
    }

    function _distribute(Product storage r, Params calldata p, Plan memory s) private {
        IERC20 token = IERC20(r.token);
        address lock = ProductDeployer(deployer).createLock(treasury, uint64(block.timestamp), uint64(YEAR));
        r.treasuryLock = lock;
        token.safeTransfer(lock, s.protocolHalf);
        token.forceApprove(vault, s.protocolHalf);
        IVault(vault).deposit(address(token), s.protocolHalf);
        if (s.handAmount != 0) token.safeTransfer(msg.sender, s.handAmount);
        for (uint256 i; i < p.locks.length; ++i) {
            address wallet = _wallet(p.locks[i]);
            r.tokenLocks.push(wallet);
            token.safeTransfer(wallet, p.supply * p.locks[i].bp / BP);
        }
    }

    function _wallet(Lock calldata l) private returns (address) {
        address recipient = l.recipient == address(0) ? msg.sender : l.recipient;
        return ProductDeployer(deployer).createLock(recipient, uint64(block.timestamp), uint64(l.termYears * YEAR));
    }

    function _plan(Params calldata p) private view returns (Plan memory s) {
        _checkForm(p);
        s.rateBp = p.rateBp == 0 ? _defaultRate(p.profile) : p.rateBp;
        (s.table, s.tableSum) = _table(p.profile);
        uint256 lockBp = _checkLocks(p.locks);
        if (p.lpBurnBp + _checkLocks(p.lpLocks) != BP) revert BadLpShares();
        if (p.pairBp == 0) revert ZeroPairShare();
        if (PROTOCOL_BP + p.pairBp + p.handBp + lockBp > BP) revert OverAllocated();
        uint256 supply = p.supply;
        s.pairAmount = supply * p.pairBp / BP;
        s.handAmount = supply * p.handBp / BP;
        s.protocolHalf = supply * (PROTOCOL_BP / 2) / BP;
        uint256 rest = supply - s.pairAmount - s.handAmount - 2 * s.protocolHalf;
        for (uint256 i; i < p.locks.length; ++i) rest -= supply * p.locks[i].bp / BP;
        _checkProgram(p, s);
        s.rewards = rest * BP / (BP + s.shareSum);
        s.partnerBudget = rest - s.rewards;
        _checkEntry(p.romulAmount);
        _checkCoverage(p, s);
        if (s.rewards * BP < MIN_REWARDS_BP * supply) revert RewardsBelowFloor();
        uint256 creatorShare = s.handAmount * 60;
        for (uint256 i; i < p.locks.length; ++i) creatorShare += supply * p.locks[i].bp / BP * (60 / p.locks[i].termYears);
        if (creatorShare > CREATOR_K * 60 * s.pairAmount) revert CreatorShareTooHigh();
    }

    function _checkForm(Params calldata p) private view {
        bytes calldata name = bytes(p.name);
        if (name.length == 0 || name.length > 32 || name[0] == " " || name[name.length - 1] == " ") revert BadName();
        for (uint256 i; i < name.length; ++i) {
            bytes1 ch = name[i];
            if (!((ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z") || (ch >= "0" && ch <= "9") || ch == " ")) revert BadName();
        }
        bytes calldata symbol = bytes(p.symbol);
        if (symbol.length < 2 || symbol.length > 10) revert BadSymbol();
        for (uint256 i; i < symbol.length; ++i) {
            bytes1 ch = symbol[i];
            if (!((ch >= "A" && ch <= "Z") || (ch >= "0" && ch <= "9"))) revert BadSymbol();
        }
        bytes32 h = keccak256(symbol);
        if (h == keccak256("ROMUL") || h == keccak256("DAI") || h == keccak256("USDT") || h == keccak256("USDC")) revert ReservedSymbol();
        if (!isTeam[msg.sender] && (_hasWord(name) || _hasWord(symbol) || _isCoin(name) || _isCoin(symbol))) revert ReservedWord();
        if (_symbols[h]) revert SymbolTaken();
        if (p.supply < MIN_SUPPLY || p.supply > MAX_SUPPLY) revert BadSupply();
        if (p.minAmount < 1e18 || p.minAmount > p.supply / 100_000) revert BadMinAmount();
        if (p.profile > 2) revert BadProfile();
        if (p.rateBp != 0 && (p.rateBp < MIN_RATE_BP || p.rateBp > MAX_RATE_BP)) revert BadRate();
    }

    function _hasWord(bytes calldata s) private pure returns (bool) {
        bytes5 word = "romul";
        uint256 k;
        for (uint256 i; i < s.length; ++i) {
            bytes1 ch = s[i];
            if (ch == " ") continue;
            if (ch == "I" || ch == "1") ch = "l";
            else if (ch >= "A" && ch <= "Z") ch = bytes1(uint8(ch) + 32);
            else if (ch == "0") ch = "o";
            if (ch == word[k]) {
                if (++k == 5) return true;
            } else {
                k = ch == "r" ? 1 : 0;
            }
        }
        return false;
    }

    function _isCoin(bytes calldata s) private pure returns (bool) {
        bytes memory b = new bytes(s.length);
        for (uint256 i; i < s.length; ++i) {
            bytes1 ch = s[i];
            b[i] = ch >= "A" && ch <= "Z" ? bytes1(uint8(ch) + 32) : ch;
        }
        bytes32 h = keccak256(b);
        return h == keccak256("btc") || h == keccak256("eth") || h == keccak256("wbtc") || h == keccak256("weth")
            || h == keccak256("bitcoin") || h == keccak256("ethereum") || h == keccak256("ether")
            || h == keccak256("wrapped bitcoin") || h == keccak256("wrapped ether");
    }

    function _checkLocks(Lock[] calldata locks) private pure returns (uint256 sum) {
        if (locks.length > MAX_LOCKS) revert TooManyLocks();
        for (uint256 i; i < locks.length; ++i) {
            if (locks[i].termYears == 0 || locks[i].termYears > MAX_LOCK_YEARS) revert BadLockTerm();
            if (locks[i].bp == 0) revert ZeroLockShare();
            sum += locks[i].bp;
        }
    }

    function _checkProgram(Params calldata p, Plan memory s) private pure {
        uint256 top;
        for (uint256 i; i < LEVELS; ++i) {
            s.shareSum += p.shareBp[i];
            if (p.thresholds[i] > top) top = p.thresholds[i];
        }
        if (s.shareSum == 0) {
            if (p.keyRomul) revert KeyWithoutProgram();
            if (top != 0) revert ThresholdsNotZero();
        } else if (p.keyRomul) {
            if (top != 0) revert ThresholdsNotZero();
            for (uint256 i; i < LEVELS; ++i) s.thresholds[i] = uint256(uint8(LADDER[i])) * 1000e18;
        } else {
            if (top > p.supply / BP) revert ThresholdAboveSupply();
            for (uint256 i; i < LEVELS; ++i) {
                uint256 t = p.thresholds[i];
                if (t != 0 && t < p.minAmount) revert BadThreshold(i + 1);
                s.thresholds[i] = t;
            }
        }
    }

    function _checkEntry(uint256 romulAmount) private view {
        (uint256 r0, uint256 r1,) = IUniswapV2Pair(basePair).getReserves();
        (uint256 rRomul, uint256 rDai) = _romulFirst ? (r0, r1) : (r1, r0);
        if (rRomul == 0 || rDai == 0) revert EmptyBasePair();
        uint256 value = romulAmount * rDai / rRomul;
        if (value < MIN_ENTRY_DAI) revert EntryTooSmall(value);
    }

    function _checkCoverage(Params calldata p, Plan memory s) private pure {
        uint256 horizon = s.table.length * 7;
        uint256 locked = _lockedAvg(s.protocolHalf, 365, horizon);
        for (uint256 i; i < p.locks.length; ++i) {
            locked += _lockedAvg(p.supply * p.locks[i].bp / BP, uint256(p.locks[i].termYears) * 365, horizon);
        }
        uint256 circ = p.supply - s.rewards - s.partnerBudget - locked;
        uint256 need = LOAD_BP * circ * s.rateBp * s.tableSum;
        if (s.rewards * 1e12 < need) revert NotCovered(s.rewards, (need + 1e12 - 1) / 1e12);
    }

    function _lockedAvg(uint256 amount, uint256 term, uint256 horizon) private pure returns (uint256) {
        return term <= horizon ? amount * term / (2 * horizon) : amount * (2 * term - horizon) / (2 * term);
    }

    function _rates(uint16 top) private pure returns (IStaking.RateRow[] memory rows) {
        rows = new IStaking.RateRow[](4);
        rows[0] = IStaking.RateRow(4, uint16(uint256(top) * 12 / 15));
        rows[1] = IStaking.RateRow(15, uint16(uint256(top) * 13 / 15));
        rows[2] = IStaking.RateRow(30, uint16(uint256(top) * 14 / 15));
        rows[3] = IStaking.RateRow(50, top);
    }

    function _defaultRate(uint8 id) private pure returns (uint16) {
        return id == 0 ? 150 : id == 1 ? 225 : 300;
    }

    function _table(uint8 id) private pure returns (uint16[] memory t, uint256 sum) {
        bytes memory b = id == 0 ? TABLE0 : id == 1 ? TABLE1 : TABLE2;
        t = new uint16[](b.length / 2);
        for (uint256 i; i < t.length; ++i) {
            uint16 v = (uint16(uint8(b[2 * i])) << 8) | uint16(uint8(b[2 * i + 1]));
            t[i] = v;
            sum += v;
        }
    }
}
