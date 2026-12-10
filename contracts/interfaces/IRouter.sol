// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title IRouterAdapter
/// @notice External pool adapter.
interface IRouterAdapter {
    function swap(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address to) external returns (uint256 amountOut);
}

/// @title IRouter
/// @notice Swaps through our pairs or an external adapter; liquidity of our pairs.
interface IRouter {
    struct FeeEntry {
        address tokenIn;
        address tokenOut;
        bool forPartners;
        uint16 bp;
    }

    event Swapped(address indexed sender, address indexed tokenIn, address indexed tokenOut, uint256 amountIn, uint256 fee, uint256 amountOut, address to);
    event LiquidityAdded(address indexed pair, address indexed to, uint256 amountA, uint256 amountB, uint256 liquidity);
    event LiquidityRemoved(address indexed pair, address indexed to, uint256 liquidity, uint256 amountA, uint256 amountB);

    error NotProtocolPair();
    error InsufficientAmountA(uint256 amountA, uint256 amountAMin);
    error InsufficientAmountB(uint256 amountB, uint256 amountBMin);

    function MAX_FEE_BP() external view returns (uint16);
    function owner() external view returns (address);
    function factory() external view returns (address);
    function marketing() external view returns (address);
    function basePair() external view returns (address);
    function romul() external view returns (address);
    function dai() external view returns (address);
    function protocolPair(address tokenA, address tokenB) external view returns (address);
    function feeRecipient() external view returns (address);
    function adapter() external view returns (address);
    function defaultFeeBp(bool forPartners) external view returns (uint16);
    function feeBp(address tokenIn, address tokenOut, bool forPartners) external view returns (bool isSet, uint16 bp);
    function feeFor(address tokenIn, address tokenOut, address account) external view returns (uint16);
    function feeEntries(uint256 offset, uint256 limit) external view returns (FeeEntry[] memory page, uint256 total);

    function swapExactTokens(address tokenIn, address tokenOut, uint256 amountIn, uint256 minOut, address to, uint256 deadline)
        external
        returns (uint256 amountOut);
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
    ) external returns (uint256 amountOut);

    function addLiquidity(
        address tokenA,
        address tokenB,
        uint256 amountADesired,
        uint256 amountBDesired,
        uint256 amountAMin,
        uint256 amountBMin,
        address to,
        uint256 deadline
    ) external returns (uint256 amountA, uint256 amountB, uint256 liquidity);
    function removeLiquidity(
        address tokenA,
        address tokenB,
        uint256 liquidity,
        uint256 amountAMin,
        uint256 amountBMin,
        address to,
        uint256 deadline
    ) external returns (uint256 amountA, uint256 amountB);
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
    ) external returns (uint256 amountA, uint256 amountB);

    function setFee(address tokenIn, address tokenOut, bool forPartners, uint16 bp) external;
    function clearFee(address tokenIn, address tokenOut, bool forPartners) external;
    function setDefaultFee(bool forPartners, uint16 bp) external;
    function setFeeRecipient(address recipient) external;
    function setAdapter(address adapter_) external;
}
