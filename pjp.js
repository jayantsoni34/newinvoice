// server.js
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

// --- Middleware ---
app.use(cors()); // Allows React frontend to communicate
app.use(express.json()); // Parses JSON payloads

// --- MongoDB Atlas Connection ---
// IMPORTANT: Replace this URI with your actual MongoDB Atlas connection string.
// It's best practice to put this in a .env file, e.g., MONGO_URI=mongodb+srv://...
const MONGO_URI = process.env.MONGO_URI || "mongodb+srv://jayantsoni4382:js%40workdb@cluster0.jjjc03f.mongodb.net/attendanceDB?retryWrites=true&w=majority";

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("✅ Connected to MongoDB Atlas"))
  .catch((err) => console.error("❌ MongoDB Connection Error:", err));

// --- Mongoose Schema & Model ---
// We embed the parties array directly into the Plan document.
// Inside your backend server.js -> PartySchema
const PartySchema = new mongoose.Schema({
  partyName: { type: String, required: true },
  plannedDate: { type: String },
  plannedDay: { type: String },
  targetAmount: { type: Number, default: 0 },
  status: { type: String, enum: ["Pending", "Completed"], default: "Pending" },
  visitedDate: { type: String },
  visitedDay: { type: String },
  actualSales: { type: Number, default: 0 },
  visitOutcome: { type: String, default: "" }, // <-- ADD THIS LINE
});

const PlanSchema = new mongoose.Schema(
  {
    salesmanName: { type: String, required: true },
    weekStart: { type: String },
    parties: [PartySchema], // Array of party objects
  },
  { timestamps: true }
);

const Plan = mongoose.model("Plan", PlanSchema);

// --- API ROUTES ---

// 1. GET all plans (Used by Manager Dashboard and Salesman View)
app.get("/api/plans", async (req, res) => {
  try {
    const plans = await Plan.find().sort({ createdAt: -1 });
    // Map _id to id for easier React usage
    const formattedPlans = plans.map((p) => ({ ...p.toObject(), id: p._id }));
    res.json(formattedPlans);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch plans" });
  }
});

// 2. POST a new plan (Used when creating a new PJP)
app.post("/api/plans", async (req, res) => {
  try {
    const newPlan = new Plan(req.body);
    const savedPlan = await newPlan.save();
    res.status(201).json({ ...savedPlan.toObject(), id: savedPlan._id });
  } catch (error) {
    res.status(400).json({ error: "Failed to create plan", details: error.message });
  }
});

// 3. PUT (Update) an existing plan (Used when editing plan or changing party status)
app.put("/api/plans/:id", async (req, res) => {
  try {
    const updatedPlan = await Plan.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!updatedPlan) return res.status(404).json({ error: "Plan not found" });
    res.json({ ...updatedPlan.toObject(), id: updatedPlan._id });
  } catch (error) {
    res.status(400).json({ error: "Failed to update plan" });
  }
});

// 4. DELETE a plan (Used when deleting a whole weekly plan)
app.delete("/api/plans/:id", async (req, res) => {
  try {
    const deletedPlan = await Plan.findByIdAndDelete(req.params.id);
    if (!deletedPlan) return res.status(404).json({ error: "Plan not found" });
    res.json({ message: "Plan deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete plan" });
  }
});

// --- Start Server ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});



// const express = require('express');
// const mongoose = require('mongoose');
// const cors = require('cors');
// require('dotenv').config();

// const app = express();

// // Middleware
// app.use(cors());
// app.use(express.json());

// // MongoDB Schema matching your exact fields + Username
// const PjpSchema = new mongoose.Schema({
//   username: { type: String, required: true },
//   date: { type: String, required: true },
//   day: { type: String, required: true },
//   areaTown: { type: String, required: true },
//   outletDealerName: { type: String, required: true },
//   visitObjective: { 
//     type: String, 
//     enum: [
//       'Order Booking', 'New Outlet Opening', 'Collection', 
//       'Product Display / Merchandising', 'Scheme Communication', 
//       'Stock Check', 'Complaint Resolution', 'Relationship Building', 
//       'Market Survey', 'Competitor Activity'
//     ], 
//     required: true 
//   },
//   plannedCalls: { type: Number, required: true },
// //   actualCalls: { type: Number, required: true },
//   remarks: { type: String, default: '' }
// }, { timestamps: true });

// const Pjp = mongoose.model('PjpRecord', PjpSchema);

// // MongoDB Atlas Connection Setup
// const mongoURI = process.env.MONGO_URI || "mongodb+srv://<username>:<password>@cluster0.mongodb.net/pjpDatabase?retryWrites=true&w=majority";
// mongoose.connect(mongoURI)
//   .then(() => console.log('Connected to MongoDB Atlas'))
//   .catch(err => console.error('Database connection error:', err));

// // API Endpoints

// // 1. Fetch all records
// app.get('/api/pjp', async (req, res) => {
//   try {
//     const records = await Pjp.find().sort({ createdAt: -1 });
//     res.status(200).json(records);
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });

// // 2. Insert a new record
// app.post('/api/pjp', async (req, res) => {
//   try {
//     const newRecord = new Pjp(req.body);
//     await newRecord.save();
//     res.status(201).json({ message: 'PJP log added successfully!' });
//   } catch (error) {
//     res.status(400).json({ error: error.message });
//   }
// });

// // 3. Update an existing record
// app.put('/api/pjp/:id', async (req, res) => {
//   try {
//     const updatedRecord = await Pjp.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
//     if (!updatedRecord) return res.status(404).json({ error: 'Record not found' });
//     res.status(200).json({ message: 'PJP log updated successfully!', updatedRecord });
//   } catch (error) {
//     res.status(400).json({ error: error.message });
//   }
// });

// // 4. Delete a record
// app.delete('/api/pjp/:id', async (req, res) => {
//   try {
//     const deletedRecord = await Pjp.findByIdAndDelete(req.params.id);
//     if (!deletedRecord) return res.status(404).json({ error: 'Record not found' });
//     res.status(200).json({ message: 'PJP log deleted successfully!' });
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// });

// // Run server
// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => console.log(`Backend listening on port ${PORT}`));
