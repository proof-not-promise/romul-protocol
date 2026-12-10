// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title IProductFactory
/// @notice The factory confirms the products it created and their tokens and LP.
interface IProductFactory {
    function isAsset(address asset) external view returns (bool);
}
