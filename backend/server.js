const express = require("express");
const cors = require("cors");
const app = express();

app.use(cors());
app.use(express.json());

const { dbReady } = require("./db/database");

const bloodRoutes = require("./routes/blood");
const donorRoutes = require("./routes/donor");

app.use("/api/blood", bloodRoutes);
app.use("/api/donor", donorRoutes);

app.get("/api/health", (req, res) => {
  res.json({ status: "OK", message: "Blood Bank API is running" });
});

const PORT = 3000;

dbReady.then(() => {
  app.listen(PORT, () => {
    console.log(`Database ready.`);
    console.log(`Backend running on http://localhost:${PORT}`);
  });
}).catch((err) => {
  console.error("Failed to initialize database:", err);
  process.exit(1);
});
