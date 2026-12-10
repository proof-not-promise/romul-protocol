// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {SafeCast} from "@openzeppelin/contracts/utils/math/SafeCast.sol";
import {IMarketing} from "../interfaces/IMarketing.sol";
import {IStaking} from "../interfaces/IStaking.sol";
import {StakingDeployer} from "./StakingDeployer.sol";

/// @title Marketing
/// @notice Marketing contract of Romul Protocol: deploys every product from the product template, keeps the account registry and the partner program budgets.
contract Marketing is IMarketing {
    using SafeERC20 for IERC20;

    struct Bucket {
        uint128 rate;
        uint32 lastCalc;
    }

    struct Walk {
        uint128 rate;
        uint256 acc;
        uint32 cursor;
    }

    struct Product {
        bool registered;
        address keyStaking;
        address rewardToken;
        uint16[20] shareBp;
        uint256[20] depthThreshold;
        uint256 budget;
        uint256 reserved;
        uint256 paid;
    }

    uint256 private constant BP = 10_000;
    uint32 private constant HOUR = 1 hours;
    uint32 private constant WEEK = 7 days;
    uint32 private constant HOURS_PER_WEEK = 168;
    uint32 private constant MAX_WEEKS_PER_SETTLE = 60;
    uint256 private constant MAX_OUTFLOW_BP = 300;
    uint256 private constant LEVELS = 20;

    address public immutable creator;
    address public immutable treasury;
    bytes32 public immutable templateCodeHash;
    address public immutable stakingDeployer;
    address public factory;
    bool public isSealed;
    uint256 public registeredCount;
    uint256 public partnerCount;

    mapping(address => address) public parentOf;
    mapping(address => bool) public isRegistered;
    mapping(address => bool) public isPartner;
    mapping(address => address[][20]) private _downline;

    address[] private _productList;
    mapping(address => Product) private _products;
    mapping(address => mapping(address => mapping(uint8 => Bucket))) private _buckets;
    mapping(address => mapping(address => mapping(uint8 => uint256))) private _bucketAccrued;
    mapping(address => mapping(address => mapping(uint8 => mapping(uint32 => uint256)))) private _markWeeks;
    mapping(address => mapping(address => mapping(uint8 => mapping(uint32 => uint128)))) private _markDelta;
    mapping(address => mapping(address => uint256)) public partnerPaidOf;

    error NotCreator();
    error NotTreasury();
    error NotFactory();
    error NotProduct();
    error NoPartnerShares(address staking);
    error AlreadySealed();
    error NotSealed();
    error LengthMismatch();
    error ZeroAddress();
    error UnknownParent(address parent);
    error ParentNotPartner(address parent);
    error AlreadyRegistered(address account);
    error NotRegistered(address account);
    error FactoryAlreadySet();
    error BadShares();
    error BadThresholds();
    error OutflowTooHigh();
    error NotTemplate(address staking);
    error BadLevel();

    modifier onlyCreator() {
        if (msg.sender != creator) revert NotCreator();
        _;
    }

    modifier beforeSeal() {
        if (isSealed) revert AlreadySealed();
        _;
    }

    modifier onlyProduct() {
        if (!_products[msg.sender].registered) revert NotProduct();
        _;
    }

    constructor(address treasury_, bytes32 templateCodeHash_, address stakingDeployer_) {
        if (treasury_ == address(0)) revert ZeroAddress();
        if (templateCodeHash_ == bytes32(0)) revert ZeroAddress();
        if (stakingDeployer_ == address(0)) revert ZeroAddress();
        creator = msg.sender;
        treasury = treasury_;
        templateCodeHash = templateCodeHash_;
        stakingDeployer = stakingDeployer_;
        StakingDeployer(stakingDeployer_).bind();
    }

    function seedAccounts(address[] calldata accounts, address[] calldata parents, bool[] calldata partners) external onlyCreator beforeSeal {
        if (parents.length != accounts.length || partners.length != accounts.length) revert LengthMismatch();
        for (uint256 i; i < accounts.length; ++i) {
            address account = accounts[i];
            address parent = parents[i];
            if (account == address(0)) revert ZeroAddress();
            if (isRegistered[account]) revert AlreadyRegistered(account);
            if (parent != address(0) && !isRegistered[parent]) revert UnknownParent(parent);
            isPartner[account] = partners[i];
            _record(account, parent);
        }
    }

    function seal() external onlyCreator beforeSeal {
        isSealed = true;
    }

    function joinFor(address account, address parent) external onlyProduct {
        if (!isSealed) revert NotSealed();
        if (account == address(0)) revert ZeroAddress();
        if (isRegistered[account]) revert AlreadyRegistered(account);
        if (!isRegistered[parent]) revert UnknownParent(parent);
        if (!isPartner[parent]) revert ParentNotPartner(parent);
        isPartner[account] = true;
        _record(account, parent);
    }

    function startChain(address account) external {
        if (msg.sender != factory) revert NotFactory();
        if (!isSealed) revert NotSealed();
        if (account == address(0)) revert ZeroAddress();
        if (isRegistered[account]) revert AlreadyRegistered(account);
        isPartner[account] = true;
        _record(account, address(0));
    }

    function setPartner(address account, bool enabled) external {
        if (msg.sender != treasury) revert NotTreasury();
        if (!isRegistered[account]) revert NotRegistered(account);
        if (isPartner[account] != enabled) {
            if (enabled) partnerCount += 1;
            else partnerCount -= 1;
        }
        isPartner[account] = enabled;
    }

    function setFactory(address factory_) external {
        if (msg.sender != treasury) revert NotTreasury();
        if (factory != address(0)) revert FactoryAlreadySet();
        if (factory_ == address(0)) revert ZeroAddress();
        factory = factory_;
    }

    function childCount(address account) external view returns (uint256) {
        return _downline[account][0].length;
    }

    function childrenOf(address account, uint256 offset, uint256 limit) external view returns (address[] memory page, uint256 total) {
        return _page(_downline[account][0], offset, limit);
    }

    function downlineCount(address account, uint8 level) external view returns (uint256 total) {
        (, total) = downlineOf(account, level, 0, 0);
    }

    function downlineOf(address account, uint8 level, uint256 offset, uint256 limit)
        public
        view
        returns (address[] memory page, uint256 total)
    {
        if (level == 0 || level > LEVELS) return (page, 0);
        return _page(_downline[account][level - 1], offset, limit);
    }

    function ancestors(address account, uint8 depth) public view returns (address[] memory chain) {
        uint256 n;
        for (address p = parentOf[account]; n < depth && p != address(0); p = parentOf[p]) ++n;
        chain = new address[](n);
        address q = parentOf[account];
        for (uint256 i; i < n; ++i) {
            chain[i] = q;
            q = parentOf[q];
        }
    }

    function registerProduct(IStaking.Config calldata config, address keyStaking, uint16[20] calldata shareBp, uint256[20] calldata depthThreshold)
        external
        returns (address staking)
    {
        if (isSealed ? msg.sender != factory : msg.sender != creator) revert NotFactory();
        if (keyStaking != address(0) && !_products[keyStaking].registered) revert NotProduct();
        uint256 shareSum;
        for (uint256 i; i < LEVELS; ++i) {
            if (i > 0 && shareBp[i] > shareBp[i - 1]) revert BadShares();
            if (i > 0 && depthThreshold[i] < depthThreshold[i - 1]) revert BadThresholds();
            shareSum += shareBp[i];
        }
        if (shareSum > BP) revert BadShares();
        if (uint256(config.maxRateBp) * (BP + shareSum) > MAX_OUTFLOW_BP * BP) revert OutflowTooHigh();
        IStaking.Config memory c = config;
        c.marketing = address(this);
        staking = StakingDeployer(stakingDeployer).build(c);
        if (staking.codehash != templateCodeHash) revert NotTemplate(staking);
        Product storage p = _products[staking];
        p.registered = true;
        p.keyStaking = keyStaking == address(0) ? staking : keyStaking;
        p.rewardToken = c.rewardToken;
        p.shareBp = shareBp;
        p.depthThreshold = depthThreshold;
        _productList.push(staking);
    }

    function fundMarketing(address staking, uint256 amount) external {
        Product storage p = _products[staking];
        if (!p.registered) revert NotProduct();
        if (p.shareBp[0] == 0) revert NoPartnerShares(staking);
        uint256 before = IERC20(p.rewardToken).balanceOf(address(this));
        IERC20(p.rewardToken).safeTransferFrom(msg.sender, address(this), amount);
        if (IERC20(p.rewardToken).balanceOf(address(this)) - before != amount) revert ShortTransfer();
        p.budget += amount;
        emit Funded(staking, msg.sender, amount);
    }

    function productToken(address staking) external view returns (address) {
        return _products[staking].rewardToken;
    }

    function products(uint256 offset, uint256 limit) external view returns (address[] memory page, uint256 total) {
        return _page(_productList, offset, limit);
    }

    function product(address staking)
        external
        view
        returns (bool isProduct, address keyStaking, uint16[20] memory shareBp, uint256[20] memory depthThreshold)
    {
        Product storage p = _products[staking];
        return (p.registered, p.keyStaking, p.shareBp, p.depthThreshold);
    }

    function budgetOf(address staking) external view returns (uint256 budget, uint256 reserved, uint256 paid) {
        Product storage p = _products[staking];
        return (p.budget, p.reserved, p.paid);
    }

    function onOpen(address account, uint256 amount, uint32 rateBp, uint64 end) external onlyProduct {
        Product storage p = _products[msg.sender];
        address[] memory chain = ancestors(account, uint8(LEVELS));
        uint128[20] memory rates;
        uint256 sum;
        for (uint256 i; i < chain.length; ++i) {
            if (p.shareBp[i] == 0) continue;
            if (_blocked(p, chain[i], i)) continue;
            rates[i] = SafeCast.toUint128(amount * rateBp * p.shareBp[i] / (BP * BP));
            sum += _ceilDiv(uint256(rates[i]) * (end - block.timestamp), WEEK);
        }
        if (sum == 0 || sum > p.budget - p.reserved) return;
        p.reserved += sum;
        for (uint256 i; i < chain.length; ++i) {
            if (rates[i] == 0) continue;
            _grant(msg.sender, chain[i], account, uint8(i + 1), rates[i], uint32(end));
        }
    }

    function claim(address staking) external {
        Product storage p = _products[staking];
        if (!p.registered) revert NotProduct();
        uint256 amount;
        for (uint8 level = 1; level <= LEVELS; ++level) {
            _settle(staking, msg.sender, level);

            uint256 pending = _bucketAccrued[staking][msg.sender][level];
            if (pending == 0) continue;

            if (_blocked(p, msg.sender, level - 1)) continue;

            _bucketAccrued[staking][msg.sender][level] = 0;
            amount += pending;
        }

        if (amount > 0) {
            p.paid += amount;
            partnerPaidOf[msg.sender][staking] += amount;
            IERC20(p.rewardToken).safeTransfer(msg.sender, amount);
            emit Claimed(msg.sender, staking, amount);
        }
    }

    function accrue(address account, address staking) external {
        if (!_products[staking].registered) revert NotProduct();
        for (uint8 level = 1; level <= LEVELS; ++level) _settle(staking, account, level);
    }

    function accrueLevel(address account, address staking, uint8 level, uint64 until) external {
        if (!_products[staking].registered) revert NotProduct();
        if (level == 0 || level > LEVELS) revert BadLevel();
        if (_buckets[staking][account][level].lastCalc == 0) return;
        _settleTo(staking, account, level, until < block.timestamp ? uint32(until) : uint32(block.timestamp));
    }

    function levelsOf(address account, address staking) external view returns (LevelView[20] memory rows) {
        Product storage p = _products[staking];
        if (!p.registered) return rows;
        uint256 key = IStaking(p.keyStaking).stakedOf(account);
        for (uint8 level = 1; level <= LEVELS; ++level) {
            (uint128 rate, uint256 pending) = _peek(staking, account, level);
            bool open = key >= p.depthThreshold[level - 1];
            rows[level - 1] = LevelView(
                rate,
                pending,
                open,
                open ? 0 : p.depthThreshold[level - 1],
                _expectedFrom(staking, account, level, rate),
                _buckets[staking][account][level].lastCalc
            );
        }
    }

    function marksOf(address account, address staking, uint8 level)
        external
        view
        returns (uint256[] memory markHours, uint256[] memory drops)
    {
        if (level == 0 || level > LEVELS) return (markHours, drops);
        if (!_products[staking].registered) return (markHours, drops);
        return _marks(_markWeeks[staking][account][level], _markDelta[staking][account][level], _horizon(staking));
    }

    function _marks(mapping(uint32 => uint256) storage markWeeks, mapping(uint32 => uint128) storage markDelta, uint32 horizon)
        private
        view
        returns (uint256[] memory markHours, uint256[] memory drops)
    {
        uint32 nowHour = uint32(block.timestamp) / HOUR;

        uint32 wkFrom = nowHour / HOURS_PER_WEEK;
        uint32 wkTo = (horizon / HOUR) / HOURS_PER_WEEK;

        uint256 n = 0;
        for (uint8 pass = 0; pass < 2; pass++) {
            if (pass == 1) {
                markHours = new uint256[](n);
                drops = new uint256[](n);
                n = 0;
            }
            for (uint32 wk = wkFrom; wk <= wkTo; wk++) {
                uint256 bits = markWeeks[wk];
                if (bits == 0) continue;

                for (uint32 h = 0; h < HOURS_PER_WEEK; h++) {
                    if (bits & (uint256(1) << h) == 0) continue;

                    uint32 hourAbs = wk * HOURS_PER_WEEK + h;
                    if (hourAbs <= nowHour) continue;
                    if (hourAbs * HOUR > horizon) break;

                    if (pass == 1) {
                        markHours[n] = hourAbs;
                        drops[n] = markDelta[hourAbs];
                    }
                    n++;
                }
            }
        }
    }

    function claimableOf(address account, address staking) external view returns (uint256 total) {
        Product storage p = _products[staking];
        if (!p.registered) return 0;
        for (uint8 level = 1; level <= LEVELS; ++level) {
            if (_blocked(p, account, level - 1)) continue;
            (, uint256 pending) = _peek(staking, account, level);
            total += pending;
        }
    }

    function _record(address account, address parent) private {
        isRegistered[account] = true;
        parentOf[account] = parent;
        registeredCount += 1;
        if (isPartner[account]) partnerCount += 1;
        _downline[parent][0].push(account);
        address p = parentOf[parent];
        for (uint256 i = 1; i < LEVELS && p != address(0); ++i) {
            _downline[p][i].push(account);
            p = parentOf[p];
        }
        emit Registered(account, parent);
    }

    function _page(address[] storage list, uint256 offset, uint256 limit) private view returns (address[] memory page, uint256 total) {
        total = list.length;
        if (offset >= total) return (new address[](0), total);
        uint256 n = total - offset < limit ? total - offset : limit;
        page = new address[](n);
        for (uint256 i; i < n; ++i) page[i] = list[offset + i];
    }

    function _blocked(Product storage p, address account, uint256 i) private view returns (bool) {
        return !isPartner[account] || IStaking(p.keyStaking).stakedOf(account) < p.depthThreshold[i];
    }

    function _grant(address staking, address to, address from, uint8 level, uint128 rate, uint32 endTime) private {
        Bucket storage b = _buckets[staking][to][level];
        do _settle(staking, to, level); while (b.lastCalc < block.timestamp);
        b.rate += rate;

        uint32 markHour = endTime / HOUR;
        _markDelta[staking][to][level][markHour] += rate;
        _markWeeks[staking][to][level][markHour / HOURS_PER_WEEK] |= (uint256(1) << (markHour % HOURS_PER_WEEK));

        emit Streamed(to, from, staking, level, rate, markHour);
    }

    function _settle(address staking, address who, uint8 level) private {
        Bucket storage b = _buckets[staking][who][level];

        if (b.lastCalc == 0) { b.lastCalc = uint32(block.timestamp); return; }

        _settleTo(staking, who, level, uint32(block.timestamp));
    }

    function _settleTo(address staking, address who, uint8 level, uint32 target) private {
        Bucket storage b = _buckets[staking][who][level];

        if (target <= b.lastCalc) return;

        uint32 until = _capSettle(b.lastCalc, target);

        Walk memory w = _walkMarks(staking, who, level, b.rate, b.lastCalc, until);

        b.rate = w.rate;
        b.lastCalc = until;
        if (w.acc > 0) _bucketAccrued[staking][who][level] += w.acc;
    }

    function _capSettle(uint32 from, uint32 nowTs) private pure returns (uint32) {
        uint32 fromWeek = (from / HOUR) / HOURS_PER_WEEK;
        uint32 nowWeek = (nowTs / HOUR) / HOURS_PER_WEEK;
        if (nowWeek - fromWeek <= MAX_WEEKS_PER_SETTLE) return nowTs;
        return ((fromWeek + MAX_WEEKS_PER_SETTLE + 1) * HOURS_PER_WEEK) * HOUR;
    }

    function _walkMarks(address staking, address who, uint8 level, uint128 rate0, uint32 from, uint32 until)
        private
        view
        returns (Walk memory w)
    {
        w.rate = rate0;
        w.cursor = from;

        uint32 wkFrom = (from / HOUR) / HOURS_PER_WEEK;
        uint32 wkTo = (until / HOUR) / HOURS_PER_WEEK;

        for (uint32 wk = wkFrom; wk <= wkTo; wk++) {
            uint256 bits = _markWeeks[staking][who][level][wk];
            if (bits == 0) continue;

            for (uint32 h = 0; h < HOURS_PER_WEEK; h++) {
                if (bits & (uint256(1) << h) == 0) continue;

                uint32 markTime = (wk * HOURS_PER_WEEK + h) * HOUR;
                if (markTime <= w.cursor) continue;
                if (markTime > until) break;

                w.acc += _accrued(w.rate, w.cursor, markTime);
                uint128 drop = _markDelta[staking][who][level][wk * HOURS_PER_WEEK + h];
                w.rate -= drop;
                w.cursor = markTime;
            }
        }

        w.acc += _accrued(w.rate, w.cursor, until);
        w.cursor = until;
    }

    function _horizon(address staking) private view returns (uint32) {
        uint256 raw = ((uint256(block.timestamp) + uint256(IStaking(staking).maxWeeks()) * WEEK + HOUR - 1) / HOUR) * HOUR;
        return raw > type(uint32).max ? type(uint32).max : uint32(raw);
    }

    function _expectedFrom(address staking, address who, uint8 level, uint128 rate)
        private
        view
        returns (uint256 sum)
    {
        if (rate == 0) return 0;

        uint32 cursor = uint32(block.timestamp);
        uint32 horizon = _horizon(staking);

        uint32 wkFrom = (cursor / HOUR) / HOURS_PER_WEEK;
        uint32 wkTo = (horizon / HOUR) / HOURS_PER_WEEK;

        for (uint32 wk = wkFrom; wk <= wkTo; wk++) {
            uint256 bits = _markWeeks[staking][who][level][wk];
            if (bits == 0) continue;

            for (uint32 h = 0; h < HOURS_PER_WEEK; h++) {
                if (bits & (uint256(1) << h) == 0) continue;

                uint32 markTime = (wk * HOURS_PER_WEEK + h) * HOUR;
                if (markTime <= cursor) continue;
                if (markTime > horizon) return sum;

                sum += _accrued(rate, cursor, markTime);
                uint128 drop = _markDelta[staking][who][level][wk * HOURS_PER_WEEK + h];
                rate -= drop;
                cursor = markTime;

                if (rate == 0) return sum;
            }
        }
    }

    function _peek(address staking, address who, uint8 level) private view returns (uint128 rate, uint256 pending) {
        Bucket memory b = _buckets[staking][who][level];
        pending = _bucketAccrued[staking][who][level];
        rate = b.rate;

        if (b.lastCalc == 0 || block.timestamp <= b.lastCalc) return (rate, pending);

        Walk memory w = _walkMarks(staking, who, level, b.rate, b.lastCalc, uint32(block.timestamp));
        return (w.rate, pending + w.acc);
    }

    function _accrued(uint256 perWeek, uint32 from, uint32 to) private pure returns (uint256) {
        if (to <= from) return 0;
        return (perWeek * (uint256(to) - uint256(from))) / WEEK;
    }

    function _ceilDiv(uint256 a, uint256 b) private pure returns (uint256) {
        return a == 0 ? 0 : (a - 1) / b + 1;
    }
}
