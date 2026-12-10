// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

/// @title ROMUL
/// @notice The root token of Romul Protocol: open rails for verifiable products on Arbitrum One. 700,000,000 minted once; no owner, no mint, no burn, no pause. Documents and code: romul-protocol.eth
contract RomulToken is ERC20, ERC20Permit {
    constructor(address recipient) ERC20("Romul", "ROMUL") ERC20Permit("Romul") {
        _mint(recipient, 700_000_000e18);
    }
}
