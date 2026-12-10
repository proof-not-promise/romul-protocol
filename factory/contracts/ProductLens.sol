// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {IMarketing} from "../../contracts/interfaces/IMarketing.sol";
import {IStaking} from "../../contracts/interfaces/IStaking.sol";
import {IRouter} from "../../contracts/interfaces/IRouter.sol";
import {IProductFactory} from "../../contracts/interfaces/IProductFactory.sol";
import {IUniswapV2Pair} from "../../contracts/amm/interfaces/IUniswapV2Pair.sol";

/// @title ProductLens
/// @notice Read-only answers over every product of the marketing contract: terms, pair market and account balances; stores and writes nothing.
contract ProductLens {
    struct ProductView {
        address staking;
        address stakeToken;
        address rewardToken;
        string name;
        string symbol;
        uint8 decimals;
        uint256 totalSupply;
        address pair;
        bool confirmed;
        address keyStaking;
        uint16[20] shareBp;
        uint256[20] depthThreshold;
        uint256 genesis;
        IStaking.RateRow[] rates;
        uint16 maxRateBp;
        uint16 minWeeks;
        uint16 maxWeeks;
        uint256 minAmount;
        uint256 week;
        uint16 multiplierBp;
        uint256 staked;
        uint256 rewardBudget;
        uint256 obligations;
        uint256 budget;
        uint256 reserved;
        uint256 paid;
    }

    struct ProductMarket {
        address pair;
        address otherToken;
        uint256 reserveToken;
        uint256 reserveOther;
        uint256 priceOther;
        uint256 priceDai;
        uint256 lpTotalSupply;
        uint32 blockTimestampLast;
        uint256 price0CumulativeLast;
        uint256 price1CumulativeLast;
    }

    struct ProductBalances {
        uint256 tokenBalance;
        uint256 lpBalance;
        uint256 tokenAllowanceStaking;
        uint256 tokenAllowanceRouter;
        uint256 lpAllowanceRouter;
    }

    uint256 public constant MAX_PAGE = 50;
    uint256 private constant FACTORY_GAS = 30_000;

    address public immutable marketingContract;
    address public immutable router;

    error NotProduct();

    constructor(address marketing_, address router_) {
        marketingContract = marketing_;
        router = router_;
    }

    function productOf(address product) external view returns (ProductView memory v) {
        return _view(product);
    }

    function productPage(uint256 offset, uint256 limit) external view returns (ProductView[] memory rows, uint256 total) {
        if (limit > MAX_PAGE) limit = MAX_PAGE;
        address[] memory page;
        (page, total) = IMarketing(marketingContract).products(offset, limit);
        rows = new ProductView[](page.length);
        for (uint256 i; i < page.length; ++i) rows[i] = _view(page[i]);
    }

    function productMarket(address product) external view returns (ProductMarket memory m) {
        _checkProduct(product);
        address stakeToken = IStaking(product).stakeToken();
        IRouter r = IRouter(router);
        address romul = r.romul();
        m.pair = _pairOf(r, romul, stakeToken);
        if (m.pair == address(0)) return m;
        m.otherToken = stakeToken == romul ? r.dai() : romul;
        IUniswapV2Pair p = IUniswapV2Pair(m.pair);
        (uint112 r0, uint112 r1, uint32 last) = p.getReserves();
        (m.reserveToken, m.reserveOther) = p.token0() == stakeToken ? (uint256(r0), uint256(r1)) : (uint256(r1), uint256(r0));
        m.blockTimestampLast = last;
        m.priceOther = m.reserveToken == 0 ? 0 : m.reserveOther * 1e18 / m.reserveToken;
        m.priceDai = m.otherToken == romul ? _toDai(r, romul, m.priceOther) : m.priceOther;
        m.lpTotalSupply = p.totalSupply();
        m.price0CumulativeLast = p.price0CumulativeLast();
        m.price1CumulativeLast = p.price1CumulativeLast();
    }

    function productBalances(address product, address who) external view returns (ProductBalances memory b) {
        _checkProduct(product);
        IERC20 stakeToken = IERC20(IStaking(product).stakeToken());
        IRouter r = IRouter(router);
        b.tokenBalance = stakeToken.balanceOf(who);
        b.tokenAllowanceStaking = stakeToken.allowance(who, product);
        b.tokenAllowanceRouter = stakeToken.allowance(who, address(r));
        address pair = _pairOf(r, r.romul(), address(stakeToken));
        if (pair == address(0)) return b;
        b.lpBalance = IERC20(pair).balanceOf(who);
        b.lpAllowanceRouter = IERC20(pair).allowance(who, address(r));
    }

    function _view(address product) private view returns (ProductView memory v) {
        IMarketing t = IMarketing(marketingContract);
        bool isProduct;
        (isProduct, v.keyStaking, v.shareBp, v.depthThreshold) = t.product(product);
        if (!isProduct) revert NotProduct();
        IStaking l = IStaking(product);
        v.staking = product;
        v.stakeToken = l.stakeToken();
        v.rewardToken = l.rewardToken();
        IERC20Metadata token = IERC20Metadata(v.stakeToken);
        v.name = token.name();
        v.symbol = token.symbol();
        v.decimals = token.decimals();
        v.totalSupply = token.totalSupply();
        IRouter r = IRouter(router);
        v.pair = _pairOf(r, r.romul(), v.stakeToken);
        v.confirmed = _confirmed(t.factory(), v.stakeToken);
        v.genesis = l.genesis();
        v.rates = l.rateTable();
        v.maxRateBp = l.maxRateBp();
        v.minWeeks = l.minWeeks();
        v.maxWeeks = l.maxWeeks();
        v.minAmount = l.minAmount();
        v.week = (block.timestamp - v.genesis) / 1 weeks;
        v.multiplierBp = l.multiplierAt(v.week);
        v.staked = l.totalStaked();
        v.rewardBudget = l.rewardBudget();
        v.obligations = l.obligations();
        (v.budget, v.reserved, v.paid) = t.budgetOf(product);
    }

    function _pairOf(IRouter r, address romul, address stakeToken) private view returns (address) {
        return stakeToken == romul ? r.basePair() : r.protocolPair(stakeToken, romul);
    }

    function _toDai(IRouter r, address romul, uint256 priceRomul) private view returns (uint256) {
        IUniswapV2Pair base = IUniswapV2Pair(r.basePair());
        (uint112 r0, uint112 r1,) = base.getReserves();
        (uint256 reserveRomul, uint256 reserveDai) = base.token0() == romul ? (uint256(r0), uint256(r1)) : (uint256(r1), uint256(r0));
        return reserveRomul == 0 ? 0 : priceRomul * reserveDai / reserveRomul;
    }

    function _confirmed(address productFactory, address asset) private view returns (bool confirmed) {
        if (productFactory == address(0)) return false;
        bytes memory query = abi.encodeCall(IProductFactory.isAsset, (asset));
        assembly ("memory-safe") {
            let ok := staticcall(FACTORY_GAS, productFactory, add(query, 32), mload(query), 0, 32)
            confirmed := and(ok, and(eq(returndatasize(), 32), eq(mload(0), 1)))
        }
    }

    function _checkProduct(address product) private view {
        (bool isProduct,,,) = IMarketing(marketingContract).product(product);
        if (!isProduct) revert NotProduct();
    }
}
