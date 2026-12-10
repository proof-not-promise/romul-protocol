// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IStaking} from "./IStaking.sol";

/// @title IMarketing
/// @notice Marketing contract of Romul Protocol: deploys every product from the product template, keeps the account registry and the partner program budgets.
interface IMarketing {
    struct LevelView {
        uint256 rate;
        uint256 claimable;
        bool open;
        uint256 opensAt;
        uint256 expected;
        uint256 settledAt;
    }

    event Funded(address indexed staking, address indexed from, uint256 amount);
    event Claimed(address indexed account, address indexed staking, uint256 amount);
    event Registered(address indexed account, address indexed parent);
    event Streamed(address indexed ancestor, address indexed account, address indexed staking, uint8 level, uint256 rate, uint32 endHour);

    error ShortTransfer();

    function creator() external view returns (address);
    function treasury() external view returns (address);
    function templateCodeHash() external view returns (bytes32);
    function factory() external view returns (address);
    function isSealed() external view returns (bool);
    function parentOf(address account) external view returns (address);
    function isRegistered(address account) external view returns (bool);
    function isPartner(address account) external view returns (bool);
    function registeredCount() external view returns (uint256);
    function partnerCount() external view returns (uint256);
    function childCount(address account) external view returns (uint256);
    function childrenOf(address account, uint256 offset, uint256 limit) external view returns (address[] memory page, uint256 total);
    function ancestors(address account, uint8 depth) external view returns (address[] memory);
    function downlineCount(address account, uint8 level) external view returns (uint256);
    function downlineOf(address account, uint8 level, uint256 offset, uint256 limit) external view returns (address[] memory page, uint256 total);

    function products(uint256 offset, uint256 limit) external view returns (address[] memory page, uint256 total);
    function product(address staking)
        external
        view
        returns (bool isProduct, address keyStaking, uint16[20] memory shareBp, uint256[20] memory depthThreshold);
    function productToken(address staking) external view returns (address);
    function budgetOf(address staking) external view returns (uint256 budget, uint256 reserved, uint256 paid);
    function levelsOf(address account, address staking) external view returns (LevelView[20] memory rows);
    function marksOf(address account, address staking, uint8 level)
        external
        view
        returns (uint256[] memory markHours, uint256[] memory drops);
    function claimableOf(address account, address staking) external view returns (uint256);
    function partnerPaidOf(address account, address staking) external view returns (uint256);

    function seedAccounts(address[] calldata accounts, address[] calldata parents, bool[] calldata partners) external;
    function seal() external;
    function setPartner(address account, bool enabled) external;
    function setFactory(address factory_) external;
    function joinFor(address account, address parent) external;
    function startChain(address account) external;
    function registerProduct(IStaking.Config calldata config, address keyStaking, uint16[20] calldata shareBp, uint256[20] calldata depthThreshold)
        external
        returns (address staking);
    function fundMarketing(address staking, uint256 amount) external;
    function onOpen(address account, uint256 amount, uint32 rateBp, uint64 end) external;
    function claim(address staking) external;
    function accrue(address account, address staking) external;
    function accrueLevel(address account, address staking, uint8 level, uint64 until) external;
}
