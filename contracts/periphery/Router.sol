// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Permit.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IUniswapV2Factory} from "../amm/interfaces/IUniswapV2Factory.sol";
import {IUniswapV2Pair} from "../amm/interfaces/IUniswapV2Pair.sol";
import {IRouter, IRouterAdapter} from "../interfaces/IRouter.sol";
import {IMarketing} from "../interfaces/IMarketing.sol";
import {IProductFactory} from "../interfaces/IProductFactory.sol";

/// @title Router
/// @notice Replaceable periphery: swaps and liquidity moves without holding funds; the owner sets only fees, the fee recipient and the adapter.
contract Router is IRouter {
    using SafeERC20 for IERC20;

    uint16 public constant MAX_FEE_BP = 100;
    uint256 private constant BP = 10_000;
    uint256 private constant FACTORY_GAS = 30_000;
    uint256 private constant EXTERNAL = 0;
    uint256 private constant DAI = 1;
    uint256 private constant ROMUL = 2;
    uint256 private constant PRODUCT = 3;

    address public immutable owner;
    address public immutable factory;
    address public immutable marketing;
    address public immutable basePair;
    address public immutable romul;
    address public immutable dai;
    address public feeRecipient;
    address public adapter;
    mapping(bool => uint16) public defaultFeeBp;
    mapping(address => mapping(address => mapping(bool => uint256))) private _fees;
    mapping(address => mapping(address => mapping(bool => uint256))) private _feeIndex;
    FeeEntry[] private _feeList;

    error NotOwner();
    error ZeroAddress();
    error NotBasePair();
    error NotRomul();
    error IdenticalTokens();
    error FeeTooHigh(uint16 bp);
    error Expired();
    error ZeroAmount();
    error AdapterNotSet();
    error InsufficientOutput(uint256 amountOut, uint256 minOut);
    error BadRecipient(address to);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(address owner_, address factory_, address marketing_, address feeRecipient_, address basePair_, address romul_) {
        if (owner_ == address(0) || factory_ == address(0) || marketing_ == address(0) || feeRecipient_ == address(0)) revert ZeroAddress();
        if (basePair_ == address(0)) revert NotBasePair();
        address token0 = IUniswapV2Pair(basePair_).token0();
        address token1 = IUniswapV2Pair(basePair_).token1();
        if (IUniswapV2Factory(factory_).getPair(token0, token1) != basePair_) revert NotBasePair();
        if (romul_ != token0 && romul_ != token1) revert NotRomul();
        owner = owner_;
        factory = factory_;
        marketing = marketing_;
        feeRecipient = feeRecipient_;
        basePair = basePair_;
        romul = romul_;
        dai = romul_ == token0 ? token1 : token0;
    }

    function protocolPair(address tokenA, address tokenB) public view returns (address pair) {
        pair = IUniswapV2Factory(factory).getPair(tokenA, tokenB);
        if (pair == address(0) || pair == basePair) return pair;
        address productFactory = IMarketing(marketing).factory();
        if (productFactory == address(0)) return address(0);
        bytes memory query = abi.encodeCall(IProductFactory.isAsset, (pair));
        bool confirmed;
        assembly ("memory-safe") {
            let ok := staticcall(FACTORY_GAS, productFactory, add(query, 32), mload(query), 0, 32)
            confirmed := and(ok, and(eq(returndatasize(), 32), eq(mload(0), 1)))
        }
        if (!confirmed) return address(0);
    }

    function feeBp(address tokenIn, address tokenOut, bool forPartners) external view returns (bool isSet, uint16 bp) {
        uint256 stored = _fees[tokenIn][tokenOut][forPartners];
        return stored == 0 ? (false, 0) : (true, uint16(stored - 1));
    }

    function feeFor(address tokenIn, address tokenOut, address account) public view returns (uint16) {
        bool forPartners = IMarketing(marketing).isPartner(account);
        uint256 stored = _fees[tokenIn][tokenOut][forPartners];
        return stored == 0 ? defaultFeeBp[forPartners] : uint16(stored - 1);
    }

    function feeEntries(uint256 offset, uint256 limit) external view returns (FeeEntry[] memory page, uint256 total) {
        total = _feeList.length;
        if (offset >= total) return (new FeeEntry[](0), total);
        uint256 n = total - offset < limit ? total - offset : limit;
        page = new FeeEntry[](n);
        for (uint256 i; i < n; ++i) page[i] = _feeList[offset + i];
    }

    function swapExactTokens(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address to, uint256 deadline)
        external
        returns (uint256 amountOut)
    {
        return _swap(tokenIn, tokenOut, amountIn, minOut, to, deadline);
    }

    function swapExactTokensWithPermit(
        address tokenIn,
        address tokenOut,
        uint256 amountIn,
        uint256 minOut,
        address to,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external returns (uint256 amountOut) {
        try IERC20Permit(tokenIn).permit(msg.sender, address(this), amountIn, deadline, v, r, s) {} catch {}
        return _swap(tokenIn, tokenOut, amountIn, minOut, to, deadline);
    }

    function addLiquidity(
        address tokenA,
        address tokenB,
        uint256 amountADesired,
        uint256 amountBDesired,
        uint256 amountAMin,
        uint256 amountBMin,
        address to,
        uint256 deadline
    ) external returns (uint256 amountA, uint256 amountB, uint256 liquidity) {
        if (block.timestamp > deadline) revert Expired();
        if (to == address(0)) revert ZeroAddress();
        address pair = _liquidityPair(tokenA, tokenB);
        if (to == address(this) || to == pair) revert BadRecipient(to);
        (amountA, amountB) = _addAmounts(pair, tokenA, amountADesired, amountBDesired, amountAMin, amountBMin);
        IERC20(tokenA).safeTransferFrom(msg.sender, pair, amountA);
        IERC20(tokenB).safeTransferFrom(msg.sender, pair, amountB);
        liquidity = IUniswapV2Pair(pair).mint(to);
        emit LiquidityAdded(pair, to, amountA, amountB, liquidity);
    }

    function removeLiquidity(
        address tokenA,
        address tokenB,
        uint256 liquidity,
        uint256 amountAMin,
        uint256 amountBMin,
        address to,
        uint256 deadline
    ) external returns (uint256 amountA, uint256 amountB) {
        return _removeLiquidity(tokenA, tokenB, liquidity, amountAMin, amountBMin, to, deadline);
    }

    function removeLiquidityWithPermit(
        address tokenA,
        address tokenB,
        uint256 liquidity,
        uint256 amountAMin,
        uint256 amountBMin,
        address to,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external returns (uint256 amountA, uint256 amountB) {
        address pair = _liquidityPair(tokenA, tokenB);
        try IUniswapV2Pair(pair).permit(msg.sender, address(this), liquidity, deadline, v, r, s) {} catch {}
        return _removeLiquidity(tokenA, tokenB, liquidity, amountAMin, amountBMin, to, deadline);
    }

    function setFee(address tokenIn, address tokenOut, bool forPartners, uint16 bp) external onlyOwner {
        if (bp > MAX_FEE_BP) revert FeeTooHigh(bp);
        _fees[tokenIn][tokenOut][forPartners] = uint256(bp) + 1;
        uint256 index = _feeIndex[tokenIn][tokenOut][forPartners];
        if (index == 0) {
            _feeList.push(FeeEntry(tokenIn, tokenOut, forPartners, bp));
            _feeIndex[tokenIn][tokenOut][forPartners] = _feeList.length;
        } else {
            _feeList[index - 1].bp = bp;
        }
    }

    function clearFee(address tokenIn, address tokenOut, bool forPartners) external onlyOwner {
        delete _fees[tokenIn][tokenOut][forPartners];
        uint256 index = _feeIndex[tokenIn][tokenOut][forPartners];
        if (index == 0) return;
        uint256 last = _feeList.length;
        if (index != last) {
            FeeEntry memory moved = _feeList[last - 1];
            _feeList[index - 1] = moved;
            _feeIndex[moved.tokenIn][moved.tokenOut][moved.forPartners] = index;
        }
        _feeList.pop();
        delete _feeIndex[tokenIn][tokenOut][forPartners];
    }

    function setDefaultFee(bool forPartners, uint16 bp) external onlyOwner {
        if (bp > MAX_FEE_BP) revert FeeTooHigh(bp);
        defaultFeeBp[forPartners] = bp;
    }

    function setFeeRecipient(address recipient) external onlyOwner {
        if (recipient == address(0)) revert ZeroAddress();
        feeRecipient = recipient;
    }

    function setAdapter(address adapter_) external onlyOwner {
        adapter = adapter_;
    }

    function _swap(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address to, uint256 deadline)
        private
        returns (uint256 amountOut)
    {
        if (block.timestamp > deadline) revert Expired();
        if (amountIn == 0) revert ZeroAmount();
        if (to == address(0)) revert ZeroAddress();
        if (tokenIn == tokenOut) revert IdenticalTokens();
        (address[] memory path, address[] memory places, bool[] memory external_) = _route(tokenIn, tokenOut);
        if (to == address(this) || to == adapter) revert BadRecipient(to);
        for (uint256 i; i < places.length; ++i) if (to == places[i]) revert BadRecipient(to);
        uint256 fee = amountIn * feeFor(tokenIn, tokenOut, msg.sender) / BP;
        uint256 before = IERC20(tokenOut).balanceOf(to);
        IERC20(tokenIn).safeTransferFrom(msg.sender, places[0], amountIn - fee);
        if (fee > 0) IERC20(tokenIn).safeTransferFrom(msg.sender, feeRecipient, fee);
        _run(path, places, external_, amountIn - fee, minOut, to);
        amountOut = IERC20(tokenOut).balanceOf(to) - before;
        if (amountOut < minOut) revert InsufficientOutput(amountOut, minOut);
        emit Swapped(msg.sender, tokenIn, tokenOut, amountIn, fee, amountOut, to);
    }

    function _run(address[] memory path, address[] memory places, bool[] memory external_, uint256 amount, uint256 minOut, address to)
        private
    {
        uint256 legs = places.length;
        for (uint256 i; i < legs; ++i) {
            bool last = i + 1 == legs;
            address next = last ? to : places[i + 1];
            if (external_[i]) {
                amount = IRouterAdapter(places[i]).swap(path[i], path[i + 1], amount, last ? minOut : 0, next);
            } else {
                amount = _swapPair(places[i], path[i], next);
            }
        }
    }

    function _route(address tokenIn, address tokenOut)
        private
        view
        returns (address[] memory path, address[] memory places, bool[] memory external_)
    {
        (uint256 a, address pairIn) = _step(tokenIn);
        (uint256 b, address pairOut) = _step(tokenOut);
        address[4] memory nodes;
        uint256 n;
        nodes[n++] = tokenIn;
        if (a == b) {
            nodes[n++] = a == EXTERNAL ? dai : romul;
        } else {
            for (uint256 level = a; level != b;) {
                level = level < b ? level + 1 : level - 1;
                if (level != b) nodes[n++] = level == DAI ? dai : romul;
            }
        }
        nodes[n++] = tokenOut;
        path = new address[](n);
        places = new address[](n - 1);
        external_ = new bool[](n - 1);
        for (uint256 i; i < n; ++i) path[i] = nodes[i];
        for (uint256 i; i + 1 < n; ++i) {
            address x = path[i];
            address y = path[i + 1];
            if ((x == tokenIn && a == EXTERNAL) || (y == tokenOut && b == EXTERNAL)) {
                if (adapter == address(0)) revert AdapterNotSet();
                places[i] = adapter;
                external_[i] = true;
            } else if (x == tokenIn && a == PRODUCT) {
                places[i] = pairIn;
            } else if (y == tokenOut && b == PRODUCT) {
                places[i] = pairOut;
            } else {
                places[i] = basePair;
            }
        }
    }

    function _step(address token) private view returns (uint256 level, address pair) {
        if (token == dai) return (DAI, address(0));
        if (token == romul) return (ROMUL, address(0));
        pair = protocolPair(token, romul);
        level = pair == address(0) ? EXTERNAL : PRODUCT;
    }

    function _removeLiquidity(
        address tokenA,
        address tokenB,
        uint256 liquidity,
        uint256 amountAMin,
        uint256 amountBMin,
        address to,
        uint256 deadline
    ) private returns (uint256 amountA, uint256 amountB) {
        if (block.timestamp > deadline) revert Expired();
        if (to == address(0)) revert ZeroAddress();
        address pair = _liquidityPair(tokenA, tokenB);
        if (to == address(this) || to == pair) revert BadRecipient(to);
        IERC20(pair).safeTransferFrom(msg.sender, pair, liquidity);
        (uint256 amount0, uint256 amount1) = IUniswapV2Pair(pair).burn(to);
        (amountA, amountB) = IUniswapV2Pair(pair).token0() == tokenA ? (amount0, amount1) : (amount1, amount0);
        if (amountA < amountAMin) revert InsufficientAmountA(amountA, amountAMin);
        if (amountB < amountBMin) revert InsufficientAmountB(amountB, amountBMin);
        emit LiquidityRemoved(pair, to, liquidity, amountA, amountB);
    }

    function _addAmounts(
        address pair,
        address tokenA,
        uint256 amountADesired,
        uint256 amountBDesired,
        uint256 amountAMin,
        uint256 amountBMin
    ) private view returns (uint256 amountA, uint256 amountB) {
        (uint256 reserveA, uint256 reserveB) = _reserves(pair, tokenA);
        if (reserveA == 0 && reserveB == 0) return (amountADesired, amountBDesired);
        uint256 amountBOptimal = _quote(amountADesired, reserveA, reserveB);
        if (amountBOptimal <= amountBDesired) {
            if (amountBOptimal < amountBMin) revert InsufficientAmountB(amountBOptimal, amountBMin);
            return (amountADesired, amountBOptimal);
        }
        uint256 amountAOptimal = _quote(amountBDesired, reserveB, reserveA);
        if (amountAOptimal < amountAMin) revert InsufficientAmountA(amountAOptimal, amountAMin);
        return (amountAOptimal, amountBDesired);
    }

    function _liquidityPair(address tokenA, address tokenB) private view returns (address pair) {
        pair = protocolPair(tokenA, tokenB);
        if (pair == address(0)) revert NotProtocolPair();
    }

    function _reserves(address pair, address tokenA) private view returns (uint256 reserveA, uint256 reserveB) {
        (uint112 r0, uint112 r1,) = IUniswapV2Pair(pair).getReserves();
        (reserveA, reserveB) = IUniswapV2Pair(pair).token0() == tokenA ? (uint256(r0), uint256(r1)) : (uint256(r1), uint256(r0));
    }

    function _quote(uint256 amountA, uint256 reserveA, uint256 reserveB) private pure returns (uint256) {
        if (amountA == 0) revert ZeroAmount();
        return amountA * reserveB / reserveA;
    }

    function _swapPair(address pair, address tokenIn, address to) private returns (uint256 out) {
        (uint112 r0, uint112 r1,) = IUniswapV2Pair(pair).getReserves();
        bool zeroIn = IUniswapV2Pair(pair).token0() == tokenIn;
        (uint256 reserveIn, uint256 reserveOut) = zeroIn ? (uint256(r0), uint256(r1)) : (uint256(r1), uint256(r0));
        uint256 input = IERC20(tokenIn).balanceOf(pair) - reserveIn;
        uint256 inputWithFee = input * 997;
        out = inputWithFee * reserveOut / (reserveIn * 1000 + inputWithFee);
        if (out == 0) revert ZeroAmount();
        (uint256 out0, uint256 out1) = zeroIn ? (uint256(0), out) : (out, uint256(0));
        IUniswapV2Pair(pair).swap(out0, out1, to, new bytes(0));
    }
}
