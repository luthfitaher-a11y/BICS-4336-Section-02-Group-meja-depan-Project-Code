const { ethers } = require("ethers");
const contractAddress = require("./contract-address.json");
const contractABI = require("../../artifacts/contracts/BloodBank.sol/BloodBank.json");

const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");

const privateKey = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const signer = new ethers.Wallet(privateKey, provider);

const contract = new ethers.Contract(
  contractAddress.address,
  contractABI.abi,
  signer
);

module.exports = contract;