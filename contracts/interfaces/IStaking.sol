// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title IStaking
/// @notice Product template of Romul Protocol: stakes a token for a term at a rate fixed when the position is opened; no owner, no early exit.
interface IStaking {
    struct RateRow {
        uint16 maxWeeks;
        uint16 rateBp;
    }

    struct Position {
        address account;
        uint64 start;
        uint64 end;
        uint64 lastClaim;
        uint16 termWeeks;
        uint16 rateBp;
        bool returned;
        uint256 amount;
        uint256 yieldPaid;
    }

    struct Config {
        address stakeToken;
        address rewardToken;
        address marketing;
        RateRow[] rates;
        uint16[] multiplierBp;
        uint16 maxRateBp;
        uint16 minWeeks;
        uint16 maxWeeks;
        uint256 minAmount;
    }

    event Opened(uint256 indexed id, address indexed account, address indexed payer, uint256 amount, uint16 termWeeks, uint16 rateBp);
    event Claimed(uint256 indexed id, address indexed account, uint256 amount);
    event PrincipalReturned(uint256 indexed id, address indexed account, uint256 amount);
    event Funded(address indexed from, uint256 amount);

    error ShortTransfer();

    function stakeToken() external view returns (address);
    function rewardToken() external view returns (address);
    function marketing() external view returns (address);
    function genesis() external view returns (uint256);
    function minWeeks() external view returns (uint16);
    function maxWeeks() external view returns (uint16);
    function minAmount() external view returns (uint256);
    function maxRateBp() external view returns (uint16);
    function rateTable() external view returns (RateRow[] memory);
    function multipliers() external view returns (uint16[] memory);
    function rateForTerm(uint16 termWeeks) external view returns (uint16);
    function multiplierAt(uint256 week) external view returns (uint16);

    function stakedOf(address account) external view returns (uint256);
    function positionsOf(address account, uint256 offset, uint256 limit) external view returns (uint256[] memory page, uint256 total);
    function position(uint256 id) external view returns (Position memory);
    function claimable(uint256 id) external view returns (uint256);
    function rewardBudget() external view returns (uint256);
    function obligations() external view returns (uint256);
    function totalStaked() external view returns (uint256);
    function positionCount() external view returns (uint256);

    function open(address account, uint256 amount, uint16 termWeeks, address parent) external returns (uint256 id);
    function openWithPermit(
        address account,
        uint256 amount,
        uint16 termWeeks,
        address parent,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external returns (uint256 id);
    function claim(uint256 id) external;
    function claimMany(uint256[] calldata ids) external;
    function fundRewards(uint256 amount) external;
}
