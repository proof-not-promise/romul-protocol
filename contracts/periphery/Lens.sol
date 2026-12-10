// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IMarketing} from "../interfaces/IMarketing.sol";
import {IStaking} from "../interfaces/IStaking.sol";
import {IRouter} from "../interfaces/IRouter.sol";
import {IUniswapV2Pair} from "../amm/interfaces/IUniswapV2Pair.sol";
import {IVault} from "../interfaces/IVault.sol";
import {VaultLens} from "./VaultLens.sol";

/// @title Lens
/// @notice Read-only aggregate answers over the core for machines and the interface; stores and writes nothing.
contract Lens {
    struct Core {
        address token;
        address marketing;
        address staking;
        address pair;
        address router;
        address vault;
        address vaultLens;
        uint256 totalSupply;
        address marketingCreator;
        address marketingFactory;
        bool marketingSealed;
        uint256 partnerCount;
        address keyStaking;
        uint256 genesis;
        uint16 maxRateBp;
        uint16 minWeeks;
        uint16 maxWeeks;
        uint256 minAmount;
        IStaking.RateRow[] rates;
        uint16[] multipliers;
        uint16[20] shareBp;
        uint256[20] depthThreshold;
        address pairToken0;
        address pairToken1;
        address pairFactory;
        address routerOwner;
        address feeRecipient;
        address adapter;
        uint16 defaultFeeBpPartners;
        uint16 defaultFeeBpOthers;
        uint256 vaultStart;
        bool vaultSealed;
    }

    struct PositionView {
        uint256 id;
        IStaking.Position position;
        uint256 pending;
    }

    struct Account {
        bool isRegistered;
        address parent;
        bool isPartner;
        uint256 balance;
        uint256 staked;
        uint256 key;
        uint8 depth;
        PositionView[] positions;
        uint256 vaultWeight;
        uint256 children;
        uint256 partnerPaid;
        uint256 partnerClaimable;
    }

    struct Market {
        address otherToken;
        uint256 reserveToken;
        uint256 reserveOther;
        uint32 blockTimestampLast;
        uint256 price;
        uint256 price0CumulativeLast;
        uint256 price1CumulativeLast;
        uint256 lpTotalSupply;
    }

    struct StakingStats {
        uint256 staked;
        uint256 rewardBudget;
        uint256 obligations;
        uint256 positionCount;
    }

    struct System {
        uint256 registered;
        uint256 partners;
        uint256 staked;
        uint256 rewardBudget;
        uint256 obligations;
        uint256 positionCount;
    }

    struct Member {
        address account;
        uint256 staked;
        uint256 positions;
        uint256 children;
    }

    uint256 private constant BP = 10_000;
    uint256 private constant LEVELS = 20;

    address public immutable token;
    address public immutable marketingContract;
    address public immutable staking;
    address public immutable pair;
    address public immutable router;
    address public immutable vault;
    VaultLens public immutable vaultLens;

    error NotProduct();

    constructor(address token_, address marketing_, address staking_, address pair_, address router_, address vault_) {
        token = token_;
        marketingContract = marketing_;
        staking = staking_;
        pair = pair_;
        router = router_;
        vault = vault_;
        vaultLens = new VaultLens(staking_, marketing_, pair_, vault_);
    }

    function core() external view returns (Core memory c) {
        IMarketing t = IMarketing(marketingContract);
        IStaking l = IStaking(staking);
        IRouter r = IRouter(router);
        c.token = token;
        c.marketing = marketingContract;
        c.staking = staking;
        c.pair = pair;
        c.router = router;
        c.vault = vault;
        c.vaultLens = address(vaultLens);
        c.totalSupply = IERC20(token).totalSupply();
        c.marketingCreator = t.creator();
        c.marketingFactory = t.factory();
        c.marketingSealed = t.isSealed();
        c.partnerCount = t.partnerCount();
        (, c.keyStaking, c.shareBp, c.depthThreshold) = t.product(staking);
        c.genesis = l.genesis();
        c.maxRateBp = l.maxRateBp();
        c.minWeeks = l.minWeeks();
        c.maxWeeks = l.maxWeeks();
        c.minAmount = l.minAmount();
        c.rates = l.rateTable();
        c.multipliers = l.multipliers();
        c.pairToken0 = IUniswapV2Pair(pair).token0();
        c.pairToken1 = IUniswapV2Pair(pair).token1();
        c.pairFactory = IUniswapV2Pair(pair).factory();
        c.routerOwner = r.owner();
        c.feeRecipient = r.feeRecipient();
        c.adapter = r.adapter();
        c.defaultFeeBpPartners = r.defaultFeeBp(true);
        c.defaultFeeBpOthers = r.defaultFeeBp(false);
        c.vaultStart = IVault(vault).start();
        c.vaultSealed = IVault(vault).isSealed();
    }

    function account(address product, address who, uint256 offset, uint256 limit)
        external
        view
        returns (Account memory a, uint256 totalPositions)
    {
        IMarketing t = IMarketing(marketingContract);
        IStaking l = IStaking(product);
        (bool isProduct, address keyStaking, uint16[20] memory shares, uint256[20] memory thresholds) = t.product(product);
        if (!isProduct) revert NotProduct();
        a.isRegistered = t.isRegistered(who);
        a.parent = t.parentOf(who);
        a.isPartner = t.isPartner(who);
        a.balance = IERC20(token).balanceOf(who);
        a.staked = l.stakedOf(who);
        a.key = IStaking(keyStaking).stakedOf(who);
        if (a.isPartner) while (a.depth < LEVELS && shares[a.depth] > 0 && a.key >= thresholds[a.depth]) ++a.depth;
        uint256[] memory ids;
        (ids, totalPositions) = l.positionsOf(who, offset, limit);
        a.positions = new PositionView[](ids.length);
        for (uint256 i; i < ids.length; ++i) {
            a.positions[i] = PositionView(ids[i], l.position(ids[i]), l.claimable(ids[i]));
        }
        a.vaultWeight = IVault(vault).weightOf(who);
        a.children = t.childCount(who);
        a.partnerPaid = t.partnerPaidOf(who, product);
        a.partnerClaimable = t.claimableOf(who, product);
    }

    function market() external view returns (Market memory m) {
        IUniswapV2Pair p = IUniswapV2Pair(pair);
        (uint112 r0, uint112 r1, uint32 last) = p.getReserves();
        bool tokenIs0 = p.token0() == token;
        m.otherToken = tokenIs0 ? p.token1() : p.token0();
        (m.reserveToken, m.reserveOther) = tokenIs0 ? (uint256(r0), uint256(r1)) : (uint256(r1), uint256(r0));
        m.blockTimestampLast = last;
        m.price = m.reserveToken == 0 ? 0 : m.reserveOther * 1e18 / m.reserveToken;
        m.price0CumulativeLast = p.price0CumulativeLast();
        m.price1CumulativeLast = p.price1CumulativeLast();
        m.lpTotalSupply = p.totalSupply();
    }

    function stakingStats(address product) external view returns (StakingStats memory s) {
        _checkProduct(product);
        IStaking l = IStaking(product);
        s.staked = l.totalStaked();
        s.rewardBudget = l.rewardBudget();
        s.obligations = l.obligations();
        s.positionCount = l.positionCount();
    }

    function system() external view returns (System memory s) {
        IStaking l = IStaking(staking);
        s.registered = IMarketing(marketingContract).registeredCount();
        s.partners = IMarketing(marketingContract).partnerCount();
        s.staked = l.totalStaked();
        s.rewardBudget = l.rewardBudget();
        s.obligations = l.obligations();
        s.positionCount = l.positionCount();
    }

    function downlineCounts(address product, address who, uint8 maxDepth) external view returns (uint256[] memory counts) {
        _checkProduct(product);
        if (maxDepth > LEVELS) maxDepth = uint8(LEVELS);
        counts = new uint256[](maxDepth);
        IMarketing t = IMarketing(marketingContract);
        for (uint8 level = 1; level <= maxDepth; ++level) counts[level - 1] = t.downlineCount(who, level);
    }

    function downlineAt(address product, address who, uint8 level, uint256 offset, uint256 limit)
        external
        view
        returns (Member[] memory rows, uint256 total)
    {
        _checkProduct(product);
        address[] memory page;
        (page, total) = IMarketing(marketingContract).downlineOf(who, level, offset, limit);
        rows = new Member[](page.length);
        for (uint256 i; i < page.length; ++i) rows[i] = _member(product, page[i]);
    }

    function downlineStaked(address product, address who, uint8 level, uint256 offset, uint256 limit)
        external
        view
        returns (uint256)
    {
        _checkProduct(product);
        return _staked(product, who, level, offset, limit);
    }

    function levels(address product, address who) external view returns (IMarketing.LevelView[20] memory) {
        _checkProduct(product);
        return IMarketing(marketingContract).levelsOf(who, product);
    }

    function marks(address product, address who, uint8 level)
        external
        view
        returns (uint256[] memory markHours, uint256[] memory drops)
    {
        _checkProduct(product);
        return IMarketing(marketingContract).marksOf(who, product, level);
    }

    function budgetOf(address product) external view returns (uint256 budget, uint256 reserved, uint256 paid) {
        return IMarketing(marketingContract).budgetOf(product);
    }

    function products(uint256 offset, uint256 limit) external view returns (address[] memory page, uint256 total) {
        return IMarketing(marketingContract).products(offset, limit);
    }

    function quote(address tokenIn, address tokenOut, uint256 amountIn, address who)
        external
        view
        returns (uint256 amountOut, uint16 feeBp)
    {
        IRouter r = IRouter(router);
        feeBp = r.feeFor(tokenIn, tokenOut, who);
        address[] memory path = _route(r, tokenIn, tokenOut);
        if (path.length == 0) return (0, feeBp);
        amountOut = amountIn - amountIn * feeBp / BP;
        for (uint256 i; i + 1 < path.length; ++i) {
            address p = r.protocolPair(path[i], path[i + 1]);
            (uint112 r0, uint112 r1,) = IUniswapV2Pair(p).getReserves();
            (uint256 reserveIn, uint256 reserveOut) =
                IUniswapV2Pair(p).token0() == path[i] ? (uint256(r0), uint256(r1)) : (uint256(r1), uint256(r0));
            uint256 withFee = amountOut * 997;
            amountOut = withFee * reserveOut / (reserveIn * 1000 + withFee);
        }
    }

    function _member(address product, address who) private view returns (Member memory m) {
        m.account = who;
        m.staked = IStaking(product).stakedOf(who);
        (, m.positions) = IStaking(product).positionsOf(who, 0, 0);
        m.children = IMarketing(marketingContract).childCount(who);
    }

    function _staked(address product, address who, uint8 level, uint256 offset, uint256 limit) private view returns (uint256 sum) {
        (address[] memory page,) = IMarketing(marketingContract).downlineOf(who, level, offset, limit);
        for (uint256 i; i < page.length; ++i) sum += IStaking(product).stakedOf(page[i]);
    }

    function _route(IRouter r, address tokenIn, address tokenOut) private view returns (address[] memory path) {
        address romul = r.romul();
        uint256 a = _step(r, romul, tokenIn);
        uint256 b = _step(r, romul, tokenOut);
        if (a == 0 || b == 0 || tokenIn == tokenOut) return path;
        address[4] memory nodes;
        uint256 n;
        nodes[n++] = tokenIn;
        if (a == b) {
            nodes[n++] = romul;
        } else {
            for (uint256 level = a; level != b;) {
                level = level < b ? level + 1 : level - 1;
                if (level != b) nodes[n++] = level == 1 ? r.dai() : romul;
            }
        }
        nodes[n++] = tokenOut;
        path = new address[](n);
        for (uint256 i; i < n; ++i) path[i] = nodes[i];
    }

    function _step(IRouter r, address romul, address t) private view returns (uint256) {
        if (t == r.dai()) return 1;
        if (t == romul) return 2;
        return r.protocolPair(t, romul) == address(0) ? 0 : 3;
    }

    function _checkProduct(address product) private view {
        (bool isProduct,,,) = IMarketing(marketingContract).product(product);
        if (!isProduct) revert NotProduct();
    }
}
