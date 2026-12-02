const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const compression = require("compression");
const NodeCache = require("node-cache");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(compression());

const cache = new NodeCache({ stdTTL: 300 });

// ===============================
// MongoDB Connection
// ===============================

let isConnected = false;

async function connectDB() {
  if (isConnected) return;

  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      maxPoolSize: 10,
    });

    isConnected = true;

    console.log("✅ MongoDB Connected Successfully");
  } catch (err) {
    console.error("❌ MongoDB Connection Error:", err);
    throw err;
  }
}

// Connect DB before every request
app.use(async (req, res, next) => {
  await connectDB();
  next();
});

// ===============================
// Schema & Model
// ===============================

const selfieSchema = new mongoose.Schema({
  username: String,
  name: String,
  address: String,
  number: String,
  From: String,
  To: String,
  Location: String,
  MobileNo: String,
  epnbd: String,
  inv: String,
  bat: String,
  pan: String,
  Inverter: String,
  Battery: String,
  Panel: String,
  Mode: String,
  km: String,
  visitOutcome: String,
  Amount: String,
  remarks: String,
  morningMeter: String,
  eveningMeter: String,
  date: String,
  location: {
    latitude: Number,
    longitude: Number,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

selfieSchema.index({ username: 1 });
selfieSchema.index({ date: 1 });
selfieSchema.index({ timestamp: -1 });

const Selfie =
  mongoose.models.Selfie ||
  mongoose.model("Selfie", selfieSchema);

// ===============================
// Routes
// ===============================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "API Running Successfully 🚀",
  });
});

app.post("/api/selfie", async (req, res) => {
  try {
    const selfie = new Selfie(req.body);
    const saved = await selfie.save();

    cache.flushAll();

    res.status(201).json(saved);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "Error saving data",
    });
  }
});

app.get("/api/selfies", async (req, res) => {
  try {
    const { username, month } = req.query;

    const cacheKey = `selfies_${username || "all"}_${month || "all"}`;

    if (cache.has(cacheKey)) {
      return res.json(cache.get(cacheKey));
    }

    const query = {};

    if (username) {
      query.username = username;
    }

    if (month) {
      const start = new Date(`${month}-01T00:00:00Z`);
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);

      query.timestamp = {
        $gte: start,
        $lt: end,
      };
    }

    const data = await Selfie.find(query)
      .select(
        "username name address From To Location MobileNo epnbd inv bat pan Inverter Battery Panel Mode km Amount remarks date location timestamp visitOutcome morningMeter eveningMeter"
      )
      .sort({ timestamp: -1 })
      .lean();

    cache.set(cacheKey, data);

    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "Error fetching data",
    });
  }
});

app.delete("/api/selfie/:id", async (req, res) => {
  try {
    await Selfie.findByIdAndDelete(req.params.id);

    cache.flushAll();

    res.json({
      message: "Deleted successfully",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: "Error deleting entry",
    });
  }
});

// IMPORTANT FOR VERCEL
module.exports = app;