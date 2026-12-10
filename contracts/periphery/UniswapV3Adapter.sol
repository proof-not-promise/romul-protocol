// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IRouter, IRouterAdapter} from "../interfaces/IRouter.sol";

/// @title ISwapRouter02
/// @notice The exact-input single-pool swap of the Uniswap V3 SwapRouter02.
interface ISwapRouter02 {
    struct ExactInputSingleParams {
        address tokenIn;
        address tokenOut;
        uint24 fee;
        address recipient;
        uint256 amountIn;
        uint256 amountOutMinimum;
        uint160 sqrtPriceLimitX96;
    }

    function exactInputSingle(ExactInputSingleParams calldata params) external payable returns (uint256 amountOut);
}

/// @title UniswapV3Adapter
/// @notice Router adapter with no owner and no settings: swaps DAI with USDT or USDC in one Uniswap V3 pool each and holds nothing between calls.
contract UniswapV3Adapter is IRouterAdapter {
    using SafeERC20 for IERC20;

    address public immutable swapRouter;
    address public immutable dai;
    address public immutable usdt;
    address public immutable usdc;
    uint24 public immutable usdtPoolFee;
    uint24 public immutable usdcPoolFee;

    error ZeroAddress();
    error Unsupported();
    error BadRecipient(address to);
    error PartialFill(uint256 spent, uint256 amountIn);

    constructor(address swapRouter_, address dai_, address usdt_, address usdc_, uint24 usdtPoolFee_, uint24 usdcPoolFee_) {
        if (swapRouter_ == address(0) || dai_ == address(0) || usdt_ == address(0) || usdc_ == address(0)) revert ZeroAddress();
        swapRouter = swapRouter_;
        dai = dai_;
        usdt = usdt_;
        usdc = usdc_;
        usdtPoolFee = usdtPoolFee_;
        usdcPoolFee = usdcPoolFee_;
    }

    function swap(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address to) external returns (uint256 amountOut) {
        address stable = tokenIn == dai ? tokenOut : tokenOut == dai ? tokenIn : address(0);
        uint24 poolFee;
        if (stable == usdt) poolFee = usdtPoolFee;
        else if (stable == usdc) poolFee = usdcPoolFee;
        else revert Unsupported();
        if (to == address(1) || to == address(2) || (to == address(this) && !_namedByCaller())) revert BadRecipient(to);
        uint256 before = IERC20(tokenIn).balanceOf(address(this));
        IERC20(tokenIn).forceApprove(swapRouter, amountIn);
        amountOut = ISwapRouter02(swapRouter).exactInputSingle(
            ISwapRouter02.ExactInputSingleParams(tokenIn, tokenOut, poolFee, to, amountIn, minOut, 0)
        );
        uint256 left = IERC20(tokenIn).balanceOf(address(this));
        uint256 spent = before > left ? before - left : 0;
        if (spent != amountIn) revert PartialFill(spent, amountIn);
    }

    function _namedByCaller() private view returns (bool) {
        (bool ok, bytes memory answer) = msg.sender.staticcall(abi.encodeCall(IRouter.adapter, ()));
        return ok && answer.length == 32 && abi.decode(answer, (address)) == address(this);
    }
}
