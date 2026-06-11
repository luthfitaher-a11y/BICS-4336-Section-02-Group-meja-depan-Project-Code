const express = require("express");
const router = express.Router();
const db = require("../db/database");
const { v4: uuidv4 } = require("uuid");

// Original: register donor personal info in SQLite
router.post("/register", (req, res) => {
  try {
    const { name, age, gender, contact, bloodType } = req.body;
    const id = "DONOR-" + uuidv4().slice(0, 8).toUpperCase();
    db.prepare(`INSERT INTO donors (id, name, age, gender, contact, blood_type) VALUES (?, ?, ?, ?, ?, ?)`).run(id, name, age, gender, contact, bloodType);
    res.json({ success: true, donorId: id, message: "Donor registered" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// NEW: donor submits donation — goes to pending_donations (admin must confirm)
router.post("/donate", (req, res) => {
  try {
    const { donorId, donorName, bloodType, volume, donationDate, centre, donorAddress, expiryDate } = req.body;
    const id = "PEND-" + uuidv4().slice(0, 8).toUpperCase();
    db.prepare(`
      INSERT INTO pending_donations (id, donor_id, donor_name, blood_type, volume, donation_date, centre, donor_address, expiry_date, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `).run(id, donorId || "", donorName, bloodType, volume, donationDate, centre, donorAddress, expiryDate);
    res.json({ success: true, pendingId: id, message: "Donation submitted for admin confirmation" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// NEW: get all donations (all statuses) for donor history view
router.get("/pending/all", (req, res) => {
  try {
    const rows = db.prepare("SELECT * FROM pending_donations ORDER BY created_at DESC").all();
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// NEW: get all pending donations (for admin)
router.get("/pending", (req, res) => {
  try {
    const rows = db.prepare("SELECT * FROM pending_donations WHERE status = 'pending' ORDER BY created_at DESC").all();
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// NEW: admin rejects a pending donation
router.post("/reject/:id", (req, res) => {
  try {
    const { id } = req.params;
    db.prepare("UPDATE pending_donations SET status = 'rejected' WHERE id = ?").run(id);
    res.json({ success: true, message: "Donation rejected" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get("/all", (req, res) => {
  try {
    const donors = db.prepare("SELECT * FROM donors").all();
    res.json({ success: true, data: donors });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
