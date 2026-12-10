// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IMarketing} from "../interfaces/IMarketing.sol";
import {IStaking} from "../interfaces/IStaking.sol";
import {IUniswapV2Pair} from "../amm/interfaces/IUniswapV2Pair.sol";
import {IUniswapV2Factory} from "../amm/interfaces/IUniswapV2Factory.sol";
import {IVault} from "../interfaces/IVault.sol";

/// @title VaultLens
/// @notice Read-only part of the lens for the vault: accounts, what is held, DAI value; created by the lens.
contract VaultLens {
    struct VaultView {
        uint256 weight;
        uint256 shareBp;
        address[] assets;
        uint256[] amounts;
        uint256[] valuesDai;
    }

    struct Received {
        uint256 positionsDai;
    }

    uint256 private constant BP = 10_000;

    address public immutable staking;
    address public immutable marketingContract;
    address public immutable pair;
    address public immutable vault;

    constructor(address staking_, address marketing_, address pair_, address vault_) {
        staking = staking_;
        marketingContract = marketing_;
        pair = pair_;
        vault = vault_;
    }

    function vaultOf(address who, uint256 offset, uint256 limit) external view returns (VaultView memory v, uint256 total) {
        IVault s = IVault(vault);
        v.weight = s.weightOf(who);
        uint256 weights = s.totalWeight();
        v.shareBp = weights == 0 ? 0 : v.weight * BP / weights;
        (v.assets, total) = s.assets(offset, limit);
        v.amounts = new uint256[](v.assets.length);
        v.valuesDai = new uint256[](v.assets.length);
        for (uint256 i; i < v.assets.length; ++i) {
            v.amounts[i] = s.claimableOf(who, v.assets[i]) - s.cellOf(who, v.assets[i]);
            v.valuesDai[i] = valueDai(v.assets[i], v.amounts[i]);
        }
    }

    function cellsOf(address who, uint256 offset, uint256 limit)
        external
        view
        returns (address[] memory assets, uint256[] memory amounts, uint256[] memory valuesDai, uint256 total)
    {
        IVault s = IVault(vault);
        (assets, total) = s.cellAssetsOf(who, offset, limit);
        amounts = new uint256[](assets.length);
        valuesDai = new uint256[](assets.length);
        for (uint256 i; i < assets.length; ++i) {
            amounts[i] = s.cellOf(who, assets[i]);
            valuesDai[i] = valueDai(assets[i], amounts[i]);
        }
    }

    function vaultHeld(uint256 offset, uint256 limit)
        external
        view
        returns (address[] memory assets, uint256[] memory held, uint256[] memory valuesDai, uint256 total)
    {
        IVault s = IVault(vault);
        (assets, total) = s.assets(offset, limit);
        held = new uint256[](assets.length);
        valuesDai = new uint256[](assets.length);
        for (uint256 i; i < assets.length; ++i) {
            held[i] = s.heldOf(assets[i]);
            valuesDai[i] = valueDai(assets[i], held[i]);
        }
    }

    function receivedOf(address who) external view returns (Received memory r) {
        IStaking l = IStaking(staking);
        r.positionsDai = valueDai(l.stakeToken(), l.stakedOf(who));
    }

    function valueDai(address asset, uint256 amount) public view returns (uint256) {
        if (amount == 0) return 0;
        IVault s = IVault(vault);
        address dai = s.dai();
        address romul = s.romul();
        if (asset == dai) return amount;
        if (asset == romul) return _romulToDai(romul, amount);
        IUniswapV2Factory f = IUniswapV2Factory(s.pairFactory());
        (bool lp, uint256 value) = _lpValueDai(f, asset, amount);
        if (lp) return value;
        address p = f.getPair(asset, romul);
        if (p == address(0)) return 0;
        (uint256 rAsset, uint256 rRomul) = _reserves(p, asset);
        return rAsset == 0 ? 0 : _romulToDai(romul, amount * rRomul / rAsset);
    }

    function _lpValueDai(IUniswapV2Factory f, address asset, uint256 amount) private view returns (bool lp, uint256 value) {
        if (asset.code.length == 0) return (false, 0);
        (bool ok0, bytes memory d0) = asset.staticcall(abi.encodeCall(IUniswapV2Pair.token0, ()));
        (bool ok1, bytes memory d1) = asset.staticcall(abi.encodeCall(IUniswapV2Pair.token1, ()));
        if (!ok0 || !ok1 || d0.length != 32 || d1.length != 32) return (false, 0);
        address t0 = abi.decode(d0, (address));
        address t1 = abi.decode(d1, (address));
        if (f.getPair(t0, t1) != asset) return (false, 0);
        uint256 supply = IUniswapV2Pair(asset).totalSupply();
        if (supply == 0) return (true, 0);
        (uint112 r0, uint112 r1,) = IUniswapV2Pair(asset).getReserves();
        lp = true;
        value = valueDai(t0, uint256(r0) * amount / supply) + valueDai(t1, uint256(r1) * amount / supply);
    }

    function _romulToDai(address romul, uint256 amount) private view returns (uint256) {
        (uint256 rRomul, uint256 rDai) = _reserves(pair, romul);
        return rRomul == 0 ? 0 : amount * rDai / rRomul;
    }

    function _reserves(address p, address side) private view returns (uint256 rSide, uint256 rOther) {
        (uint112 r0, uint112 r1,) = IUniswapV2Pair(p).getReserves();
        (rSide, rOther) = IUniswapV2Pair(p).token0() == side ? (uint256(r0), uint256(r1)) : (uint256(r1), uint256(r0));
    }
}
