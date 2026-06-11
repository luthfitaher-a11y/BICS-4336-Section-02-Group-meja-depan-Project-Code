const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const BloodBank = await hre.ethers.getContractFactory("BloodBank");
  const bloodBank = await BloodBank.deploy();
  await bloodBank.waitForDeployment();

  const address = await bloodBank.getAddress();
  console.log("BloodBank deployed to:", address);

  const outputPath = path.join(__dirname, "../backend/blockchain/contract-address.json");
  fs.writeFileSync(outputPath, JSON.stringify({ address }, null, 2));
  console.log("Contract address saved to backend/blockchain/contract-address.json");
}

main().catch(console.error);