// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract BloodBank {

    struct BloodPack {
        string bloodId;
        string bloodType;
        uint256 donationDate;
        uint256 expiryDate;
        string status;
        address donorAddress;
        address adminAddress;
    }

    struct Donation {
        string donorId;
        string bloodId;
        string bloodType;
        uint256 timestamp;
        string healthCondition;
    }

    mapping(string => BloodPack) public bloodPacks;
    mapping(string => Donation) public donations;
    string[] public bloodPackIds;

    event BloodPackRegistered(string bloodId, string bloodType, uint256 expiryDate);
    event BloodPackUsed(string bloodId, uint256 timestamp);

    address public admin;

    constructor() {
        admin = msg.sender;
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }

    function registerBloodPack(
        string memory _bloodId,
        string memory _bloodType,
        uint256 _expiryDate,
        address _donorAddress
    ) public onlyAdmin {
        bloodPacks[_bloodId] = BloodPack({
            bloodId: _bloodId,
            bloodType: _bloodType,
            donationDate: block.timestamp,
            expiryDate: _expiryDate,
            status: "available",
            donorAddress: _donorAddress,
            adminAddress: msg.sender
        });

        bloodPackIds.push(_bloodId);
        emit BloodPackRegistered(_bloodId, _bloodType, _expiryDate);
    }

    function useBloodPack(string memory _bloodId) public onlyAdmin {
        require(
            keccak256(bytes(bloodPacks[_bloodId].status)) == keccak256(bytes("available")),
            "Blood pack not available"
        );
        require(
            block.timestamp < bloodPacks[_bloodId].expiryDate,
            "Blood pack has expired"
        );

        bloodPacks[_bloodId].status = "used";
        emit BloodPackUsed(_bloodId, block.timestamp);
    }

    function getAvailableByBloodType(string memory _bloodType)
        public view returns (string[] memory)
    {
        uint256 count = 0;
        for (uint256 i = 0; i < bloodPackIds.length; i++) {
            BloodPack memory pack = bloodPacks[bloodPackIds[i]];
            if (
                keccak256(bytes(pack.bloodType)) == keccak256(bytes(_bloodType)) &&
                keccak256(bytes(pack.status)) == keccak256(bytes("available")) &&
                block.timestamp < pack.expiryDate
            ) {
                count++;
            }
        }

        string[] memory result = new string[](count);
        uint256 idx = 0;
        for (uint256 i = 0; i < bloodPackIds.length; i++) {
            BloodPack memory pack = bloodPacks[bloodPackIds[i]];
            if (
                keccak256(bytes(pack.bloodType)) == keccak256(bytes(_bloodType)) &&
                keccak256(bytes(pack.status)) == keccak256(bytes("available")) &&
                block.timestamp < pack.expiryDate
            ) {
                result[idx] = bloodPackIds[i];
                idx++;
            }
        }
        return result;
    }

    function getAllBloodPackIds() public view returns (string[] memory) {
        return bloodPackIds;
    }
}