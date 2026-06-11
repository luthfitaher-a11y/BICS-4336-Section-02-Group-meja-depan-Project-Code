const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const addressFile = path.join(__dirname, "../backend/blockchain/contract-address.json");

  if (!fs.existsSync(addressFile)) {
    console.error("contract-address.json not found. Run deploy.js first.");
    process.exit(1);
  }

  const { address } = JSON.parse(fs.readFileSync(addressFile));
  const BloodBank = await hre.ethers.getContractAt("BloodBank", address);

  console.log("Seeding demo data...\n");


  const now = Math.floor(Date.now() / 1000);
  const day = 24 * 60 * 60;

  const seedData = [

    { type: "A+",  expiry: now + 42 * day },
    { type: "A+",  expiry: now + 38 * day },
    { type: "A+",  expiry: now + 30 * day },
    { type: "A-",  expiry: now + 40 * day },
    { type: "A-",  expiry: now + 35 * day },
    { type: "B+",  expiry: now + 42 * day },
    { type: "B+",  expiry: now + 42 * day },
    { type: "B+",  expiry: now + 28 * day },
    { type: "B-",  expiry: now + 42 * day },
    { type: "AB+", expiry: now + 42 * day },
    { type: "AB+", expiry: now + 20 * day },
    { type: "AB-", expiry: now + 42 * day },
    { type: "O+",  expiry: now + 42 * day },
    { type: "O+",  expiry: now + 42 * day },
    { type: "O+",  expiry: now + 42 * day },
    { type: "O+",  expiry: now + 15 * day },
    { type: "O-",  expiry: now + 42 * day },
    { type: "O-",  expiry: now + 42 * day },
   
    { type: "A+",  expiry: now + 5 * day },
    { type: "B-",  expiry: now + 3 * day },
    { type: "AB-", expiry: now + 6 * day },
  ];

  let count = 0;
  for (const item of seedData) {
    const bloodId = `SEED-${item.type.replace("+", "P").replace("-", "M")}-${String(count + 1).padStart(3, "0")}`;
    const tx = await BloodBank.registerBloodPack(
      bloodId,
      item.type,
      item.expiry,
      "0x0000000000000000000000000000000000000000"
    );
    await tx.wait();
    console.log(`✅ ${bloodId} (${item.type}) — expires in ${Math.round((item.expiry - now) / day)} days`);
    count++;
  }

  console.log(`\n🎉 Done! ${count} blood packs registered on blockchain.`);
  console.log("You can now open the frontend and see live inventory data.");
}

main().catch(console.error);