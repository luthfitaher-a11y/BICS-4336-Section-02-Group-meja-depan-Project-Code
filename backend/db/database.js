const initSqlJs = require("sql.js");
const path = require("path");
const fs = require("fs");

const DB_PATH = path.join(__dirname, "bloodbank.db");
let db = null;

function saveDb() {
  if (!db) return;
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

const dbReady = initSqlJs().then((SQL) => {
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`CREATE TABLE IF NOT EXISTS donors (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    age INTEGER,
    gender TEXT,
    contact TEXT,
    blood_type TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );`);

  db.run(`CREATE TABLE IF NOT EXISTS nurses (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    hospital TEXT,
    contact TEXT
  );`);

  db.run(`CREATE TABLE IF NOT EXISTS pending_donations (
    id TEXT PRIMARY KEY,
    donor_id TEXT,
    donor_name TEXT,
    blood_type TEXT,
    volume TEXT,
    donation_date TEXT,
    centre TEXT,
    donor_address TEXT,
    expiry_date TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );`);

  db.run(`CREATE TABLE IF NOT EXISTS blood_requests (
    id TEXT PRIMARY KEY,
    patient_id TEXT,
    patient_name TEXT,
    ward TEXT,
    blood_type TEXT,
    units INTEGER,
    urgency TEXT,
    nurse_id TEXT,
    indication TEXT,
    status TEXT DEFAULT 'pending',
    blood_pack_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );`);

  db.run(`CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    tx_hash TEXT,
    type TEXT,
    ref_id TEXT,
    blood_type TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );`);

  saveDb();
  return module.exports;
});

module.exports = {
  prepare: (sql) => ({
    run: (...params) => {
      if (!db) throw new Error("Database not ready yet");
      db.run(sql, params);
      saveDb();
    },
    all: (...params) => {
      if (!db) throw new Error("Database not ready yet");
      const stmt = db.prepare(sql);
      const rows = [];
      while (stmt.step()) rows.push(stmt.getAsObject());
      stmt.free();
      return rows;
    },
    get: (...params) => {
      if (!db) throw new Error("Database not ready yet");
      const stmt = db.prepare(sql);
      stmt.bind(params);
      const row = stmt.step() ? stmt.getAsObject() : null;
      stmt.free();
      return row;
    }
  }),
  exec: (sql) => {
    if (!db) throw new Error("Database not ready yet");
    db.run(sql);
    saveDb();
  },
  dbReady
};
