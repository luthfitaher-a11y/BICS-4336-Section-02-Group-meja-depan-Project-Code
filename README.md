# BloodChain — Blockchain Blood Bank System

> BICS 4336 Blockchain & Applications | Section 2 | Group Meja Depan 

A decentralized application (DApp) for managing the end-to-end lifecycle of blood donations using Ethereum blockchain technology. The system ensures immutable, transparent, and tamper-proof records of blood donations, inventory, and transfusions.

---

## Group Members

| No. | Name | Matric No. |
|-----|------|------------|
| 1 | Taher Muhammad Luthfirrahman | 2413807 |
| 2 | Musa Sugimoto | 2418135 |
| 3 | Muhammad Fauzi bin Abdul Rahim | 2412657 |
| 4 | Abdul Qayyum bin Muhammad Lazim | 2414181 |

---

## System Overview

BloodChain connects three types of users:

- **Donor** — registers personal info and submits blood donations
- **Admin (Blood Bank)** — confirms donations, approves blood requests, monitors inventory
- **Nurse** — checks blood availability and submits blood requests for patients

All critical blood pack data is stored immutably on the Ethereum blockchain via a Solidity smart contract. Non-critical donor info is stored in a local SQLite database.

---

## Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Frontend | HTML, CSS, JavaScript, Bootstrap | Bootstrap 5 |
| Backend | Node.js, Express.js | Node.js v20.20.2, Express 4.x |
| Blockchain | Solidity, Hardhat, Ethers.js | Solidity ^0.8.0, Hardhat 2.22.17, Ethers.js 6.x |
| Wallet | MetaMask | Latest browser extension |
| Database | sql.js (SQLite in-memory) | sql.js 1.x |
| Smart Contract Tools | @nomicfoundation/hardhat-toolbox | 4.0.0 |
| Deployment | Hardhat Local Network (Chain ID 31337) | — |

---

## Project Structure

```
blood-bank-blockchain/
├── backend/
│ ├── blockchain/
│ │ ├── contract.js # Ethers.js contract interface
│ │ └── contract-address.json # Deployed contract address
│ ├── db/
│ │ └── database.js # sql.js SQLite setup
│ ├── routes/
│ │ ├── blood.js # Blood pack & request routes
│ │ └── donor.js # Donor routes
│ └── server.js # Express server entry point
├── contracts/
│ └── BloodBank.sol # Solidity smart contract
├── frontend/
│ ├── donor.html # Donor portal
│ ├── nurse.html # Nurse portal
│ ├── admin.html # Admin dashboard
│ └── style.css # Shared styles
├── scripts/
│ └── deploy.js # Hardhat deployment script
└── hardhat.config.js # Hardhat configuration
```

---

## Prerequisites

Make sure you have the following installed:

- [Node.js v20](https://nodejs.org) — v20.20.2 recommended (use nvm: `nvm install 20 && nvm use 20`)
- npm — comes with Node.js (v10.x or above)
- [MetaMask browser extension](https://metamask.io) — latest version
- [VS Code](https://code.visualstudio.com) with Live Server extension
- [Git](https://git-scm.com)
- nvm for Windows — [download here](https://github.com/coreybutler/nvm-windows/releases/latest/download/nvm-setup.exe)

---

## How to Run the System

### Step 1 — Clone the repository

```bash
git clone https://github.com/luthfitaher-a11y/BICS-4336-Section-02-Group-meja-depan-Project-Code.git
cd BICS-4336-Section-02-Group-meja-depan-Project-Code
```

### Step 2 — Install root dependencies

```bash
npm init -y
npm install --save-dev hardhat@2.22.17 @nomicfoundation/hardhat-toolbox@4.0.0 --legacy-peer-deps
npm install --save-dev "@nomicfoundation/hardhat-chai-matchers@^2.0.0" "@nomicfoundation/hardhat-ethers@^3.0.0" "@nomicfoundation/hardhat-network-helpers@^1.0.0" "@nomicfoundation/hardhat-verify@^2.0.0" "@typechain/ethers-v6@^0.5.0" "@typechain/hardhat@^9.0.0" "@types/chai@^4.2.0" "@types/mocha@>=9.1.0" "chai@^4.2.0" "ethers@^6.4.0" "hardhat-gas-reporter@^1.0.8" "solidity-coverage@^0.8.1" "ts-node@>=8.0.0" "typechain@^8.3.0" "typescript@>=4.5.0" --legacy-peer-deps
```

### Step 3 — Install backend dependencies

```bash
cd backend
npm install
cd ..
```

### Step 4 — Compile the smart contract

```bash
npx hardhat compile
```

### Step 5 — Start Hardhat local blockchain (Terminal 1)

```bash
npx hardhat node
```

> Keep this terminal open. Note the private keys shown — you will need one for MetaMask.

### Step 6 — Deploy the smart contract (Terminal 2)

```bash
npx hardhat run scripts/deploy.js --network localhost
```

> The contract address is automatically saved to `backend/blockchain/contract-address.json`.

### Step 7 — Start the backend server (Terminal 3)

```bash
cd backend
node server.js
```

> You should see: `Database ready.` and `Backend running on http://localhost:3000`

### Step 8 — Configure MetaMask

1. Open MetaMask → Settings → Developer Tools → **Delete activity and nonce data**
2. Add Hardhat network manually:
 - Network name: `Hardhat Localhost`
 - RPC URL: `http://127.0.0.1:8545`
 - Chain ID: `31337`
 - Currency symbol: `ETH`
3. Import a test account:
 - MetaMask → Account selector → Import account
 - Paste this private key: `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`

### Step 9 — Open the frontend

- In VS Code, right-click `frontend/donor.html` → **Open with Live Server**
- Click **Connect Wallet** in the top right nav
- Navigate between Donor, Nurse, and Admin pages using the nav links

---

## System Workflow

```
Donor submits donation
 ↓
Pending donation stored in DB
 ↓
Admin confirms → Blood pack registered on blockchain
 ↓
Inventory updated with real blockchain data
 ↓
Nurse submits blood request
 ↓
Pending request stored in DB
 ↓
Admin approves → Blood pack marked as used on blockchain
 ↓
Transaction logged in ledger
```

---

## Key Features

- **Blockchain immutability** — blood pack records cannot be altered once confirmed
- **MetaMask integration** — secure wallet-based authentication
- **Regulatory alerts** — automatic low stock and expiry warnings
- **Live inventory** — real-time blood stock levels from blockchain
- **Transaction ledger** — permanent audit trail of all blockchain transactions
- **Admin approval workflow** — all donations and requests require admin confirmation
- **Donor tracking** — donors can track the status of their blood packs

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/donor/register` | Register donor personal info |
| POST | `/api/donor/donate` | Submit pending donation |
| GET | `/api/donor/pending` | Get pending donations (admin) |
| POST | `/api/blood/confirm-donation/:id` | Admin confirms donation → blockchain |
| POST | `/api/blood/request` | Nurse submits blood request |
| GET | `/api/blood/requests/pending` | Get pending requests (admin) |
| POST | `/api/blood/approve/:id` | Admin approves request → blockchain |
| GET | `/api/blood/inventory` | Get live inventory + alerts |
| GET | `/api/blood/available/:type` | Get available packs by blood type |
| GET | `/api/blood/transactions` | Get transaction ledger |
| GET | `/api/health` | API health check |

---

## Notes

- The system uses a **local Hardhat testnet** — not real ETH or mainnet
- All test accounts have 10,000 test ETH and are publicly known — do not use on mainnet
- The database (`backend/db/bloodbank.db`) persists between sessions
- Restarting Hardhat node resets the blockchain — redeploy the contract after each restart
