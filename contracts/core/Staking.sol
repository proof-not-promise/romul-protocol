// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Permit.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IStaking} from "../interfaces/IStaking.sol";
import {IMarketing} from "../interfaces/IMarketing.sol";

/// @title Staking
/// @notice Product template of Romul Protocol: stakes a token for a term at a rate fixed when the position is opened; no owner, no early exit.
contract Staking is IStaking {
    using SafeERC20 for IERC20;

    uint256 private constant BP = 10_000;

    address public stakeToken;
    address public rewardToken;
    address public marketing;
    uint256 public genesis;
    uint16 public maxRateBp;
    uint16 public minWeeks;
    uint16 public maxWeeks;
    uint256 public minAmount;

    RateRow[] private _rates;
    uint16[] private _multipliers;

    Position[] private _positions;
    mapping(address => uint256[]) private _positionsOf;
    mapping(address => uint256) public stakedOf;
    uint256 public rewardBudget;
    uint256 public obligations;
    uint256 public totalStaked;

    error ZeroAddress();
    error BadTerms();
    error BadRates();
    error BadCurve();
    error TermOutOfRange(uint16 termWeeks);
    error AmountTooSmall(uint256 amount);
    error UnknownPosition(uint256 id);
    error NotOwner();
    error InsufficientFunds();
    error NotRegistered(address account);

    constructor(Config memory c) {
        if (c.stakeToken == address(0) || c.rewardToken == address(0) || c.marketing == address(0)) revert ZeroAddress();
        if (c.minWeeks == 0 || c.minWeeks > c.maxWeeks || c.minAmount == 0) revert BadTerms();

        uint256 n = c.rates.length;
        if (n == 0 || n > 4 || c.rates[0].maxWeeks < c.minWeeks || c.rates[n - 1].maxWeeks != c.maxWeeks) revert BadRates();
        if (c.maxRateBp == 0) revert BadRates();
        for (uint256 i; i < n; ++i) {
            if (i > 0 && c.rates[i].maxWeeks <= c.rates[i - 1].maxWeeks) revert BadRates();
            if (c.rates[i].rateBp > c.maxRateBp) revert BadRates();
            _rates.push(c.rates[i]);
        }

        if (c.multiplierBp.length == 0) revert BadCurve();
        for (uint256 i; i < c.multiplierBp.length; ++i) {
            if (c.multiplierBp[i] > BP) revert BadCurve();
        }
        _multipliers = c.multiplierBp;

        stakeToken = c.stakeToken;
        rewardToken = c.rewardToken;
        marketing = c.marketing;
        genesis = block.timestamp;
        maxRateBp = c.maxRateBp;
        minWeeks = c.minWeeks;
        maxWeeks = c.maxWeeks;
        minAmount = c.minAmount;
    }

    function rateTable() external view returns (RateRow[] memory) {
        return _rates;
    }

    function multipliers() external view returns (uint16[] memory) {
        return _multipliers;
    }

    function rateForTerm(uint16 termWeeks) public view returns (uint16) {
        if (termWeeks < minWeeks || termWeeks > maxWeeks) revert TermOutOfRange(termWeeks);
        uint256 i;
        while (_rates[i].maxWeeks < termWeeks) ++i;
        return _rates[i].rateBp;
    }

    function multiplierAt(uint256 week) public view returns (uint16) {
        uint256 last = _multipliers.length - 1;
        return _multipliers[week < last ? week : last];
    }

    function positionsOf(address account, uint256 offset, uint256 limit) external view returns (uint256[] memory page, uint256 total) {
        uint256[] storage list = _positionsOf[account];
        total = list.length;
        if (offset >= total) return (new uint256[](0), total);
        uint256 n = total - offset < limit ? total - offset : limit;
        page = new uint256[](n);
        for (uint256 i; i < n; ++i) page[i] = list[offset + i];
    }

    function positionCount() external view returns (uint256) {
        return _positions.length;
    }

    function position(uint256 id) external view returns (Position memory) {
        return _position(id);
    }

    function claimable(uint256 id) external view returns (uint256) {
        return _claimable(_position(id), block.timestamp);
    }

    function open(address account, uint256 amount, uint16 termWeeks, address parent) external returns (uint256 id) {
        return _open(account, amount, termWeeks, parent);
    }

    function openWithPermit(
        address account,
        uint256 amount,
        uint16 termWeeks,
        address parent,
        uint256 deadline,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external returns (uint256 id) {
        try IERC20Permit(stakeToken).permit(msg.sender, address(this), amount, deadline, v, r, s) {} catch {}
        return _open(account, amount, termWeeks, parent);
    }

    function claim(uint256 id) external {
        uint256[] memory ids = new uint256[](1);
        ids[0] = id;
        _claim(ids);
    }

    function claimMany(uint256[] calldata ids) external {
        _claim(ids);
    }

    function fundRewards(uint256 amount) external {
        uint256 before = IERC20(rewardToken).balanceOf(address(this));
        IERC20(rewardToken).safeTransferFrom(msg.sender, address(this), amount);
        if (IERC20(rewardToken).balanceOf(address(this)) - before != amount) revert ShortTransfer();
        rewardBudget += amount;
        emit Funded(msg.sender, amount);
    }

    function _open(address account, uint256 amount, uint16 termWeeks, address parent) private returns (uint256 id) {
        if (account == address(0)) revert ZeroAddress();
        if (amount < minAmount) revert AmountTooSmall(amount);
        if (!IMarketing(marketing).isRegistered(account)) {
            if (account != msg.sender) revert NotRegistered(account);
            if (parent != address(0)) IMarketing(marketing).joinFor(account, parent);
        }
        uint16 rateBp = uint16(uint256(rateForTerm(termWeeks)) * multiplierAt((block.timestamp - genesis) / 1 weeks) / BP);
        uint64 start = uint64(block.timestamp);
        uint64 end = _endOf(start, termWeeks);
        id = _positions.length;
        _positions.push(Position(account, start, end, start, termWeeks, rateBp, false, amount, 0));
        _positionsOf[account].push(id);
        stakedOf[account] += amount;
        totalStaked += amount;
        uint256 yieldTotal = _totalYield(_positions[id]);
        if (obligations + yieldTotal > rewardBudget) revert InsufficientFunds();
        obligations += yieldTotal;
        uint256 before = IERC20(stakeToken).balanceOf(address(this));
        IERC20(stakeToken).safeTransferFrom(msg.sender, address(this), amount);
        if (IERC20(stakeToken).balanceOf(address(this)) - before != amount) revert ShortTransfer();
        emit Opened(id, account, msg.sender, amount, termWeeks, rateBp);
        IMarketing(marketing).onOpen(account, amount, rateBp, end);
    }

    function _claim(uint256[] memory ids) private {
        uint256 yieldTotal;
        uint256 principalTotal;

        for (uint256 i; i < ids.length; ++i) {
            uint256 id = ids[i];

            Position storage sp = _position(id);
            Position memory p = sp;
            if (p.account != msg.sender) revert NotOwner();

            uint256 owed = _claimable(p, block.timestamp);
            if (owed > 0) {
                sp.lastClaim = _nextClaimPoint(p, block.timestamp);
                sp.yieldPaid += owed;
                yieldTotal += owed;
                obligations -= owed;
                emit Claimed(id, p.account, owed);
            }

            uint256 principal = _principalDue(p, block.timestamp);
            if (principal > 0) {
                sp.returned = true;
                principalTotal += principal;

                stakedOf[p.account] -= principal;
                totalStaked -= principal;
                emit PrincipalReturned(id, p.account, principal);
            }
        }

        if (yieldTotal > 0) {
            rewardBudget -= yieldTotal;
            IERC20(rewardToken).safeTransfer(msg.sender, yieldTotal);
        }
        if (principalTotal > 0) IERC20(stakeToken).safeTransfer(msg.sender, principalTotal);
    }

    function _endOf(uint64 start, uint16 termWeeks) private pure returns (uint64) {
        uint256 raw = uint256(start) + uint256(termWeeks) * 1 weeks;
        uint256 rounded = ((raw + 1 hours - 1) / 1 hours) * 1 hours;
        return uint64(rounded);
    }

    function _weeklyRate(Position memory p) private pure returns (uint256) {
        return (p.amount * p.rateBp) / BP;
    }

    function _accrued(uint256 perWeek, uint64 from, uint64 to) private pure returns (uint256) {
        if (to <= from) return 0;
        return (perWeek * (uint256(to) - uint256(from))) / 1 weeks;
    }

    function _claimable(Position memory p, uint256 nowTs) private pure returns (uint256) {
        uint64 until = nowTs < p.end ? uint64(nowTs) : p.end;
        return _accrued(_weeklyRate(p), p.lastClaim, until);
    }

    function _nextClaimPoint(Position memory p, uint256 nowTs) private pure returns (uint64) {
        return nowTs < p.end ? uint64(nowTs) : p.end;
    }

    function _principalDue(Position memory p, uint256 nowTs) private pure returns (uint256) {
        if (p.returned) return 0;
        if (nowTs < p.end) return 0;
        return p.amount;
    }

    function _totalYield(Position memory p) private pure returns (uint256) {
        return _accrued(_weeklyRate(p), p.start, p.end);
    }

    function _position(uint256 id) private view returns (Position storage) {
        if (id >= _positions.length) revert UnknownPosition(id);
        return _positions[id];
    }
}
