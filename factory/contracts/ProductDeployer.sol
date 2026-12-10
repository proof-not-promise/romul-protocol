// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {VestingWallet} from "@openzeppelin/contracts/finance/VestingWallet.sol";
import {ProductToken} from "./ProductToken.sol";

/// @title ProductDeployer
/// @notice Deployer bound to the product factory of Romul Protocol: issues product tokens and locks for the factory only; no owner, no settings, no state, no funds.
contract ProductDeployer {
    address public immutable factory;

    error NotFactory();

    constructor() {
        factory = msg.sender;
    }

    function issueToken(string calldata name, string calldata symbol, uint256 supply) external returns (address) {
        if (msg.sender != factory) revert NotFactory();
        return address(new ProductToken(name, symbol, supply, msg.sender));
    }

    function createLock(address beneficiary, uint64 start, uint64 duration) external returns (address) {
        if (msg.sender != factory) revert NotFactory();
        return address(new VestingWallet(beneficiary, start, duration));
    }
}
