const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Schema matching your exact fields + Username
const PjpSchema = new mongoose.Schema({
  username: { type: String, required: true },
  date: { type: String, required: true },
  day: { type: String, required: true },
  areaTown: { type: String, required: true },
  outletDealerName: { type: String, required: true },
  visitObjective: { 
    type: String, 
    enum: [
      'Order Booking', 'New Outlet Opening', 'Collection', 
      'Product Display / Merchandising', 'Scheme Communication', 
      'Stock Check', 'Complaint Resolution', 'Relationship Building', 
      'Market Survey', 'Competitor Activity'
    ], 
    required: true 
  },
  plannedCalls: { type: Number, required: true },
//   actualCalls: { type: Number, required: true },
  remarks: { type: String, default: '' }
}, { timestamps: true });

const Pjp = mongoose.model('PjpRecord', PjpSchema);

// MongoDB Atlas Connection Setup
const mongoURI = process.env.MONGO_URI || "mongodb+srv://<username>:<password>@cluster0.mongodb.net/pjpDatabase?retryWrites=true&w=majority";
mongoose.connect(mongoURI)
  .then(() => console.log('Connected to MongoDB Atlas'))
  .catch(err => console.error('Database connection error:', err));

// API Endpoints

// 1. Fetch all records
app.get('/api/pjp', async (req, res) => {
  try {
    const records = await Pjp.find().sort({ createdAt: -1 });
    res.status(200).json(records);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Insert a new record
app.post('/api/pjp', async (req, res) => {
  try {
    const newRecord = new Pjp(req.body);
    await newRecord.save();
    res.status(201).json({ message: 'PJP log added successfully!' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// 3. Update an existing record
app.put('/api/pjp/:id', async (req, res) => {
  try {
    const updatedRecord = await Pjp.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!updatedRecord) return res.status(404).json({ error: 'Record not found' });
    res.status(200).json({ message: 'PJP log updated successfully!', updatedRecord });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// 4. Delete a record
app.delete('/api/pjp/:id', async (req, res) => {
  try {
    const deletedRecord = await Pjp.findByIdAndDelete(req.params.id);
    if (!deletedRecord) return res.status(404).json({ error: 'Record not found' });
    res.status(200).json({ message: 'PJP log deleted successfully!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Run server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend listening on port ${PORT}`));
