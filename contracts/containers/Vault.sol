// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IVault} from "../interfaces/IVault.sol";
import {IMarketing} from "../interfaces/IMarketing.sol";
import {IProductFactory} from "../interfaces/IProductFactory.sol";
import {IUniswapV2Factory} from "../amm/interfaces/IUniswapV2Factory.sol";

/// @title Vault
/// @notice Vault of Romul Protocol: a common pool shared by weight and personal cells of registered accounts; only the holder claims.
contract Vault is IVault {
    using SafeERC20 for IERC20;

    uint256 private constant SCALE = 1e18;

    address public immutable creator;
    address public immutable treasury;
    address public immutable marketing;
    address public immutable pairFactory;
    address public immutable romul;
    address public immutable dai;
    uint256 public immutable start;
    address public factory;
    bool public isSealed;

    uint256 public totalWeight;
    mapping(address => uint256) public weightOf;
    mapping(address => uint256) public accPerWeight;
    mapping(address => uint256) public heldOf;
    mapping(address => mapping(address => uint256)) public claimedOf;
    address[] private _assets;
    mapping(address => bool) private _listed;
    mapping(address => mapping(address => uint256)) public cellOf;
    mapping(address => uint256) public cellTotal;
    mapping(address => mapping(address => uint256)) public cellClaimedOf;
    mapping(address => address[]) private _cellAssets;
    mapping(address => uint256) private _carry;

    error ZeroAddress();
    error NotCreator();
    error NotTreasury();
    error AlreadySealed();
    error NotSealed();
    error LengthMismatch();
    error ZeroWeight(address account);
    error AlreadySeeded(address account);
    error NotPartner(address account);
    error NoWeight();
    error ZeroAmount();
    error NotAccepted(address asset);
    error TooEarly();
    error FactoryAlreadySet();
    error NotRegistered(address account);
    error ShortTransfer();

    modifier onlyCreator() {
        if (msg.sender != creator) revert NotCreator();
        _;
    }

    modifier beforeSeal() {
        if (isSealed) revert AlreadySealed();
        _;
    }

    constructor(address marketing_, address pairFactory_, address romul_, address dai_, uint256 start_, address treasury_) {
        if (
            marketing_ == address(0) || pairFactory_ == address(0) || romul_ == address(0) || dai_ == address(0)
                || treasury_ == address(0)
        ) revert ZeroAddress();
        creator = msg.sender;
        treasury = treasury_;
        marketing = marketing_;
        pairFactory = pairFactory_;
        romul = romul_;
        dai = dai_;
        start = start_;
    }

    function seedAccounts(address[] calldata accounts, uint256[] calldata weights) external onlyCreator beforeSeal {
        if (accounts.length != weights.length) revert LengthMismatch();
        for (uint256 i; i < accounts.length; ++i) {
            address account = accounts[i];
            uint256 weight = weights[i];
            if (weight == 0) revert ZeroWeight(account);
            if (weightOf[account] != 0) revert AlreadySeeded(account);
            if (!IMarketing(marketing).isPartner(account)) revert NotPartner(account);
            weightOf[account] = weight;
            totalWeight += weight;
        }
    }

    function seal() external onlyCreator beforeSeal {
        isSealed = true;
    }

    function setFactory(address factory_) external {
        if (msg.sender != treasury) revert NotTreasury();
        if (factory != address(0)) revert FactoryAlreadySet();
        if (factory_ == address(0)) revert ZeroAddress();
        factory = factory_;
    }

    function deposit(address asset, uint256 amount) external {
        if (!isSealed) revert NotSealed();
        uint256 weight = totalWeight;
        if (weight == 0) revert NoWeight();
        if (amount == 0) revert ZeroAmount();
        if (!accepts(asset)) revert NotAccepted(asset);
        uint256 before = IERC20(asset).balanceOf(address(this));
        IERC20(asset).safeTransferFrom(msg.sender, address(this), amount);
        if (IERC20(asset).balanceOf(address(this)) - before != amount) revert ShortTransfer();
        if (!_listed[asset]) {
            _listed[asset] = true;
            _assets.push(asset);
        }
        uint256 scaled = amount * SCALE + _carry[asset];
        accPerWeight[asset] += scaled / weight;
        _carry[asset] = scaled % weight;
        heldOf[asset] += amount;
        emit Deposited(asset, amount, msg.sender);
    }

    function credit(address asset, address[] calldata accounts, uint256[] calldata amounts) external {
        if (!isSealed) revert NotSealed();
        if (accounts.length == 0 || accounts.length != amounts.length) revert LengthMismatch();
        if (!accepts(asset)) revert NotAccepted(asset);
        uint256 total;
        for (uint256 i; i < accounts.length; ++i) {
            address account = accounts[i];
            uint256 amount = amounts[i];
            if (amount == 0) revert ZeroAmount();
            if (!IMarketing(marketing).isRegistered(account)) revert NotRegistered(account);
            if (cellOf[account][asset] == 0 && cellClaimedOf[account][asset] == 0) _cellAssets[account].push(asset);
            cellOf[account][asset] += amount;
            total += amount;
            emit Credited(account, asset, amount, msg.sender);
        }
        cellTotal[asset] += total;
        uint256 before = IERC20(asset).balanceOf(address(this));
        IERC20(asset).safeTransferFrom(msg.sender, address(this), total);
        if (IERC20(asset).balanceOf(address(this)) - before != total) revert ShortTransfer();
    }

    function claim(address asset) external {
        if (block.timestamp < start) revert TooEarly();
        _claimShare(asset);
        _claimCell(asset);
    }

    function _claimShare(address asset) private {
        uint256 due = weightOf[msg.sender] * accPerWeight[asset] / SCALE - claimedOf[msg.sender][asset];
        if (due == 0) return;
        claimedOf[msg.sender][asset] += due;
        heldOf[asset] -= due;
        IERC20(asset).safeTransfer(msg.sender, due);
        emit Claimed(msg.sender, asset, due, false);
    }

    function _claimCell(address asset) private {
        uint256 due = cellOf[msg.sender][asset];
        if (due == 0) return;
        cellOf[msg.sender][asset] = 0;
        cellTotal[asset] -= due;
        cellClaimedOf[msg.sender][asset] += due;
        IERC20(asset).safeTransfer(msg.sender, due);
        emit Claimed(msg.sender, asset, due, true);
    }

    function assets(uint256 offset, uint256 limit) external view returns (address[] memory page, uint256 total) {
        return _page(_assets, offset, limit);
    }

    function cellAssetsOf(address account, uint256 offset, uint256 limit) external view returns (address[] memory page, uint256 total) {
        return _page(_cellAssets[account], offset, limit);
    }

    function claimableOf(address account, address asset) external view returns (uint256) {
        return weightOf[account] * accPerWeight[asset] / SCALE - claimedOf[account][asset] + cellOf[account][asset];
    }

    function _page(address[] storage list, uint256 offset, uint256 limit) private view returns (address[] memory page, uint256 total) {
        total = list.length;
        if (offset >= total) return (new address[](0), total);
        uint256 n = total - offset < limit ? total - offset : limit;
        page = new address[](n);
        for (uint256 i; i < n; ++i) page[i] = list[offset + i];
    }

    function accepts(address asset) public view returns (bool) {
        if (asset == address(0)) return false;
        if (asset == dai || asset == romul) return true;
        if (asset == IUniswapV2Factory(pairFactory).getPair(romul, dai)) return true;
        return factory != address(0) && IProductFactory(factory).isAsset(asset);
    }
}
