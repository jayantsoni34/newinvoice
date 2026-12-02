const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ===============================
// 🔗 MongoDB Atlas Connection
// ===============================
const MONGODB_URI =
  "mongodb+srv://jayantsoni4382:js%40workdb@cluster0.jjjc03f.mongodb.net/attendanceDB?retryWrites=true&w=majority";

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log("✅ MongoDB Atlas Connected Successfully"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// ===============================
// 📦 Schema & Model
// ===============================
const ProductSchema = new mongoose.Schema(
  {
    series: String,
    model: String,
    capacity: String,
    warranty: Number,
    quantity: Number,
    basicPrice: Number,
    gst: Number,
    dbp: Number,
    mrp: Number,
  },
  { timestamps: true }
);

const Product = mongoose.model("Product", ProductSchema);

// ===============================
// 🚀 API Routes
// ===============================

// ➕ Create
app.post("/products", async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    console.error("❌ Create error:", err);
    res.status(500).json({ error: "Failed to save product" });
  }
});

// 📥 Read
app.get("/products", async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    console.error("❌ Fetch error:", err);
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

// ✏️ Update
app.put("/products/:id", async (req, res) => {
  try {
    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    console.error("❌ Update error:", err);
    res.status(500).json({ error: "Failed to update product" });
  }
});

// 🗑 Delete
app.delete("/products/:id", async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error("❌ Delete error:", err);
    res.status(500).json({ error: "Failed to delete product" });
  }
});

// ===============================
// 🌍 Start Server
// ===============================
const PORT = 5000;
app.listen(PORT, () =>
  console.log(`🚀 Server running at http://localhost:${PORT}`)
);
