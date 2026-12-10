// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IStaking} from "../interfaces/IStaking.sol";
import {Staking} from "./Staking.sol";

/// @title StakingDeployer
/// @notice Deployer bound to the marketing contract of Romul Protocol: deploys products from the product template for the marketing contract only; no owner, no settings, no funds.
contract StakingDeployer {
    address public marketing;

    error AlreadyBound();
    error NotMarketing();

    function bind() external {
        if (marketing != address(0)) revert AlreadyBound();
        marketing = msg.sender;
    }

    function build(IStaking.Config calldata c) external returns (address) {
        if (msg.sender != marketing) revert NotMarketing();
        return address(new Staking(c));
    }
}
