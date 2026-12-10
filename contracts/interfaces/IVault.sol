// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title IVault
/// @notice Vault of Romul Protocol: a common pool shared by weight and personal cells of registered accounts; only the holder claims.
interface IVault {
    event Deposited(address indexed asset, uint256 amount, address indexed from);
    event Credited(address indexed account, address indexed asset, uint256 amount, address indexed from);
    event Claimed(address indexed account, address indexed asset, uint256 amount, bool fromCell);

    function creator() external view returns (address);
    function treasury() external view returns (address);
    function marketing() external view returns (address);
    function pairFactory() external view returns (address);
    function romul() external view returns (address);
    function dai() external view returns (address);
    function start() external view returns (uint256);
    function factory() external view returns (address);
    function isSealed() external view returns (bool);
    function weightOf(address account) external view returns (uint256);
    function totalWeight() external view returns (uint256);
    function assets(uint256 offset, uint256 limit) external view returns (address[] memory page, uint256 total);
    function accPerWeight(address asset) external view returns (uint256);
    function heldOf(address asset) external view returns (uint256);
    function claimedOf(address account, address asset) external view returns (uint256);
    function cellOf(address account, address asset) external view returns (uint256);
    function cellTotal(address asset) external view returns (uint256);
    function cellClaimedOf(address account, address asset) external view returns (uint256);
    function cellAssetsOf(address account, uint256 offset, uint256 limit) external view returns (address[] memory page, uint256 total);
    function claimableOf(address account, address asset) external view returns (uint256);
    function accepts(address asset) external view returns (bool);

    function seedAccounts(address[] calldata accounts, uint256[] calldata weights) external;
    function seal() external;
    function setFactory(address factory_) external;
    function deposit(address asset, uint256 amount) external;
    function credit(address asset, address[] calldata accounts, uint256[] calldata amounts) external;
    function claim(address asset) external;
}
