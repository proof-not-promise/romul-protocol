// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title Multisig
/// @notice Treasury wallet of Romul Protocol: three owners, every action needs two confirmations; owners change only by a decision of the wallet itself.
contract Multisig {
    struct Proposal {
        address[] to;
        uint256[] value;
        bytes[] data;
        bool executed;
    }

    uint256 public immutable threshold;
    address[] private _owners;
    mapping(address => bool) public isOwner;
    Proposal[] private _proposals;
    mapping(uint256 => mapping(address => bool)) public confirmedBy;

    event Proposed(uint256 indexed id, address indexed proposer);
    event Confirmed(uint256 indexed id, address indexed owner);
    event Revoked(uint256 indexed id, address indexed owner);
    event Executed(uint256 indexed id, address indexed executor);
    event OwnerReplaced(address indexed old, address indexed new_);

    error NotOwner();
    error BadOwners();
    error BadThreshold();
    error LengthMismatch();
    error Empty();
    error UnknownProposal();
    error AlreadyExecuted();
    error AlreadyConfirmed();
    error NotConfirmed();
    error NotEnoughConfirmations();
    error CallFailed(uint256 index, bytes reason);
    error OnlySelf();
    error UnknownOwner();
    error ZeroAddress();

    modifier onlyOwner() {
        if (!isOwner[msg.sender]) revert NotOwner();
        _;
    }

    constructor(address[] memory owners_, uint256 threshold_) {
        if (owners_.length == 0) revert BadOwners();
        for (uint256 i; i < owners_.length; ++i) {
            address owner = owners_[i];
            if (owner == address(0)) revert ZeroAddress();
            if (isOwner[owner]) revert BadOwners();
            isOwner[owner] = true;
            _owners.push(owner);
        }
        if (threshold_ == 0 || threshold_ > owners_.length) revert BadThreshold();
        threshold = threshold_;
    }

    receive() external payable {}

    function propose(address[] calldata to, uint256[] calldata value, bytes[] calldata data) external onlyOwner returns (uint256 id) {
        if (to.length == 0) revert Empty();
        if (to.length != value.length || to.length != data.length) revert LengthMismatch();
        id = _proposals.length;
        Proposal storage p = _proposals.push();
        for (uint256 i; i < to.length; ++i) {
            p.to.push(to[i]);
            p.value.push(value[i]);
            p.data.push(data[i]);
        }
        confirmedBy[id][msg.sender] = true;
        emit Proposed(id, msg.sender);
    }

    function confirm(uint256 id) external onlyOwner {
        Proposal storage p = _proposal(id);
        if (p.executed) revert AlreadyExecuted();
        if (confirmedBy[id][msg.sender]) revert AlreadyConfirmed();
        confirmedBy[id][msg.sender] = true;
        emit Confirmed(id, msg.sender);
    }

    function revoke(uint256 id) external onlyOwner {
        Proposal storage p = _proposal(id);
        if (p.executed) revert AlreadyExecuted();
        if (!confirmedBy[id][msg.sender]) revert NotConfirmed();
        confirmedBy[id][msg.sender] = false;
        emit Revoked(id, msg.sender);
    }

    function execute(uint256 id) external onlyOwner {
        Proposal storage p = _proposal(id);
        if (p.executed) revert AlreadyExecuted();
        if (_confirmations(id) < threshold) revert NotEnoughConfirmations();
        p.executed = true;
        for (uint256 i; i < p.to.length; ++i) {
            (bool ok, bytes memory reason) = p.to[i].call{value: p.value[i]}(p.data[i]);
            if (!ok) revert CallFailed(i, reason);
        }
        emit Executed(id, msg.sender);
    }

    function replaceOwner(address old, address new_) external {
        if (msg.sender != address(this)) revert OnlySelf();
        if (!isOwner[old]) revert UnknownOwner();
        if (new_ == address(0)) revert ZeroAddress();
        if (isOwner[new_]) revert BadOwners();
        for (uint256 i; i < _owners.length; ++i) {
            if (_owners[i] == old) {
                _owners[i] = new_;
                break;
            }
        }
        isOwner[old] = false;
        isOwner[new_] = true;
        emit OwnerReplaced(old, new_);
    }

    function owners() external view returns (address[] memory) {
        return _owners;
    }

    function proposalCount() external view returns (uint256) {
        return _proposals.length;
    }

    function _confirmations(uint256 id) private view returns (uint256 count) {
        for (uint256 i; i < _owners.length; ++i) {
            if (confirmedBy[id][_owners[i]]) ++count;
        }
    }

    function proposal(uint256 id)
        external
        view
        returns (address[] memory to, uint256[] memory value, bytes[] memory data, uint256 confirmations, bool executed)
    {
        Proposal storage p = _proposal(id);
        return (p.to, p.value, p.data, _confirmations(id), p.executed);
    }

    function _proposal(uint256 id) private view returns (Proposal storage) {
        if (id >= _proposals.length) revert UnknownProposal();
        return _proposals[id];
    }
}
