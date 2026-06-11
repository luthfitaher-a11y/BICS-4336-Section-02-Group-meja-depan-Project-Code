const express = require("express");
const router = express.Router();
const contract = require("../blockchain/contract");
const db = require("../db/database");
const { v4: uuidv4 } = require("uuid");

// Original: register blood pack on blockchain (now called by admin confirm)
router.post("/register", async (req, res) => {
  try {
    const { bloodType, expiryDate, donorAddress } = req.body;
    const bloodId = "BLOOD-" + uuidv4().slice(0, 8).toUpperCase();
    const expiryTimestamp = Math.floor(new Date(expiryDate).getTime() / 1000);
    const tx = await contract.registerBloodPack(bloodId, bloodType, expiryTimestamp, donorAddress || "0x0000000000000000000000000000000000000000");
    await tx.wait();
    res.json({ success: true, bloodId, transactionHash: tx.hash, message: "Blood pack registered on blockchain" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// NEW: get all transactions for ledger
router.get("/transactions", (req, res) => {
  try {
    const rows = db.prepare("SELECT * FROM transactions ORDER BY created_at DESC").all();
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// NEW: admin confirms a pending donation → registers on blockchain + marks confirmed in DB
router.post("/confirm-donation/:pendingId", async (req, res) => {
  try {
    const { pendingId } = req.params;
    // Get the pending donation from DB
    const pending = db.prepare("SELECT * FROM pending_donations WHERE id = ?").get(pendingId);
    if (!pending) return res.status(404).json({ success: false, error: "Pending donation not found" });
    if (pending.status !== "pending") return res.status(400).json({ success: false, error: "Donation already processed" });

    // Register on blockchain
    const bloodId = "BLOOD-" + uuidv4().slice(0, 8).toUpperCase();
    const expiryTimestamp = Math.floor(new Date(pending.expiry_date).getTime() / 1000);
    const tx = await contract.registerBloodPack(
      bloodId,
      pending.blood_type,
      expiryTimestamp,
      pending.donor_address || "0x0000000000000000000000000000000000000000"
    );
    await tx.wait();

    // Mark as confirmed in DB
    db.prepare("UPDATE pending_donations SET status = 'confirmed' WHERE id = ?").run(pendingId);

    // Log transaction
    const txId = "TX-" + uuidv4().slice(0, 8).toUpperCase();
    db.prepare("INSERT INTO transactions (id, tx_hash, type, ref_id, blood_type) VALUES (?, ?, ?, ?, ?)").run(txId, tx.hash, "Donation", bloodId, pending.blood_type);

    res.json({
      success: true,
      bloodId,
      transactionHash: tx.hash,
      message: `Donation confirmed and blood pack ${bloodId} registered on blockchain`
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// NEW: nurse submits blood request → stored in DB as pending
router.post("/request", (req, res) => {
  try {
    const { patientId, patientName, ward, bloodType, units, urgency, nurseId, indication } = req.body;
    const id = "REQ-" + uuidv4().slice(0, 8).toUpperCase();
    db.prepare(`
      INSERT INTO blood_requests (id, patient_id, patient_name, ward, blood_type, units, urgency, nurse_id, indication, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `).run(id, patientId, patientName || "", ward, bloodType, units || 1, urgency, nurseId || "", indication || "");
    res.json({ success: true, requestId: id, message: "Blood request submitted for admin approval" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// NEW: get all blood requests (for nurse history view)
router.get("/requests/all", (req, res) => {
  try {
    const rows = db.prepare("SELECT * FROM blood_requests ORDER BY created_at DESC").all();
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// NEW: get all pending blood requests (for admin)
router.get("/requests/pending", (req, res) => {
  try {
    const rows = db.prepare("SELECT * FROM blood_requests WHERE status = 'pending' ORDER BY created_at DESC").all();
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// NEW: admin approves blood request → marks pack as used on blockchain
router.post("/approve/:requestId", async (req, res) => {
  try {
    const { requestId } = req.params;
    const request = db.prepare("SELECT * FROM blood_requests WHERE id = ?").get(requestId);
    if (!request) return res.status(404).json({ success: false, error: "Request not found" });
    if (request.status !== "pending") return res.status(400).json({ success: false, error: "Request already processed" });

    // Get an available blood pack of the requested type
    const availableIds = await contract.getAvailableByBloodType(request.blood_type);
    if (!availableIds || availableIds.length < request.units) {
      return res.status(400).json({ success: false, error: `Insufficient stock. Only ${availableIds ? availableIds.length : 0} unit(s) available.` });
    }

    // Mark packs as used on blockchain
    let lastTx = "";
    const usedPacks = [];
    for (let i = 0; i < request.units; i++) {
      const tx = await contract.useBloodPack(availableIds[i]);
      await tx.wait();
      lastTx = tx.hash;
      usedPacks.push(availableIds[i]);
    }

    // Update request in DB
    db.prepare("UPDATE blood_requests SET status = 'approved', blood_pack_id = ? WHERE id = ?").run(usedPacks.join(","), requestId);

    // Log transaction
    const txId = "TX-" + uuidv4().slice(0, 8).toUpperCase();
    db.prepare("INSERT INTO transactions (id, tx_hash, type, ref_id, blood_type) VALUES (?, ?, ?, ?, ?)").run(txId, lastTx, "Transfusion", usedPacks[0], request.blood_type);

    res.json({
      success: true,
      requestId,
      bloodPackIds: usedPacks,
      transactionHash: lastTx,
      message: `Request approved. ${request.units} unit(s) of ${request.blood_type} dispatched.`
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// NEW: admin rejects blood request
router.post("/reject-request/:requestId", (req, res) => {
  try {
    const { requestId } = req.params;
    db.prepare("UPDATE blood_requests SET status = 'rejected' WHERE id = ?").run(requestId);
    res.json({ success: true, message: "Request rejected" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Original routes below
router.post("/use/:bloodId", async (req, res) => {
  try {
    const { bloodId } = req.params;
    const tx = await contract.useBloodPack(bloodId);
    await tx.wait();
    res.json({ success: true, message: `Blood pack ${bloodId} marked as used`, transactionHash: tx.hash });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get("/available/:bloodType", async (req, res) => {
  try {
    const { bloodType } = req.params;
    const availableIds = await contract.getAvailableByBloodType(bloodType);
    const details = await Promise.all(availableIds.map(id => contract.bloodPacks(id)));
    const now = Math.floor(Date.now() / 1000);
    const sevenDays = 7 * 24 * 60 * 60;
    const result = details.map((pack, i) => ({
      bloodId: availableIds[i],
      bloodType: pack.bloodType,
      donationDate: Number(pack.donationDate) > 0 ? new Date(Number(pack.donationDate) * 1000).toISOString() : null,
      expiryDate: new Date(Number(pack.expiryDate) * 1000).toISOString(),
      status: pack.status,
      donorAddress: pack.donorAddress && pack.donorAddress !== '0x0000000000000000000000000000000000000000' ? pack.donorAddress : null,
      nearingExpiry: Number(pack.expiryDate) - now < sevenDays
    }));
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get("/inventory", async (req, res) => {
  try {
    const allIds = await contract.getAllBloodPackIds();
    const now = Math.floor(Date.now() / 1000);
    const sevenDays = 7 * 24 * 60 * 60;
    const inventory = {};
    const alerts = [];
    for (const id of allIds) {
      const pack = await contract.bloodPacks(id);
      const expiry = Number(pack.expiryDate);
      if (!inventory[pack.bloodType]) inventory[pack.bloodType] = { available: 0, used: 0 };
      if (pack.status === "available" && now < expiry) {
        inventory[pack.bloodType].available++;
        if (expiry - now < sevenDays) alerts.push({ type: "EXPIRY_WARNING", bloodId: id, bloodType: pack.bloodType, expiryDate: new Date(expiry * 1000).toISOString() });
      } else if (pack.status === "used") {
        inventory[pack.bloodType].used++;
      }
    }
    for (const [type, count] of Object.entries(inventory)) {
      if (count.available < 5) alerts.push({ type: "LOW_STOCK", bloodType: type, available: count.available });
    }
    res.json({ success: true, inventory, alerts });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get("/pack/:bloodId", async (req, res) => {
  try {
    const { bloodId } = req.params;
    const pack = await contract.bloodPacks(bloodId);
    if (!pack.bloodId || pack.bloodId === "") return res.status(404).json({ success: false, error: "Blood pack not found" });
    const now = Math.floor(Date.now() / 1000);
    const sevenDays = 7 * 24 * 60 * 60;
    const expiry = Number(pack.expiryDate);
    res.json({ success: true, data: { bloodId: pack.bloodId, bloodType: pack.bloodType, donationDate: new Date(Number(pack.donationDate) * 1000).toISOString(), expiryDate: new Date(expiry * 1000).toISOString(), status: pack.status, nearingExpiry: expiry - now < sevenDays } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
