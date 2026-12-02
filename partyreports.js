/**
 * =====================================================================
 * INVOICE BACKEND — Single-file Node.js + Express + MongoDB Atlas
 * =====================================================================
 * Endpoints:
 *   POST   /api/invoices        -> Save a new invoice
 *   GET    /api/invoices        -> List all invoices
 *   GET    /api/invoices/:id    -> Get one invoice
 *   DELETE /api/invoices/:id    -> Delete one invoice
 *   GET    /                    -> Health check
 * =====================================================================
 */

require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

/* =====================================================================
 * 1. MONGOOSE SCHEMAS
 * ===================================================================== */

// Section 1 — Invoice header: [{ field: "Consignee / Buyer", value: "PRASHANT SOLAR POWER" }, ...]
const HeaderFieldSchema = new mongoose.Schema(
  {
    field: { type: String, required: true },
    value: { type: String, default: '' }
  },
  { _id: false }
);

// Section 2 — Item rows: each row stored as an array of cell strings
const ItemRowSchema = new mongoose.Schema(
  {
    cells: { type: [String], default: [] }
  },
  { _id: false }
);

// Combined Invoice document
const InvoiceSchema = new mongoose.Schema(
  {
    // ---------- SECTION 1: Invoice header ----------
    invoiceHeader: { type: [HeaderFieldSchema], default: [] },

    // Important extracted fields (denormalized for quick queries)
    importantFields: {
      consignee: { type: String, default: '' },
      address: { type: String, default: '' },
      district: { type: String, default: '' },
      state: { type: String, default: '' },
      pinCode: { type: String, default: '' },
      gstin: { type: String, default: '' },
      invoiceNo: { type: String, default: '' },
      invoiceDate: { type: String, default: '' }
    },

    // ---------- SECTION 2: Item table ----------
    itemHeaders: { type: [String], default: [] },
    itemRows: { type: [ItemRowSchema], default: [] },

    // Aggregated inventory summary (optional, computed on client)
    inventorySummary: [
      {
        productName: { type: String },
        totalQuantity: { type: Number }
      }
    ],

    // Raw OCR text (kept for reference / re-parsing)
    rawOcrText: { type: String, default: '' },
    rawItemText: { type: String, default: '' }
  },
  { timestamps: true }
);

const Invoice = mongoose.model('Invoice', InvoiceSchema);

/* =====================================================================
 * 2. ROUTES
 * ===================================================================== */

// ---------- POST /api/invoices — save ----------
app.post('/api/invoices', async (req, res) => {
  try {
    const {
      invoiceHeader,
      importantFields,
      itemHeaders,
      itemRows,
      inventorySummary,
      rawOcrText,
      rawItemText
    } = req.body;

    // Basic validation
    if (!invoiceHeader || !Array.isArray(invoiceHeader) || invoiceHeader.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'invoiceHeader is required (non-empty array).'
      });
    }

    if (!itemHeaders || !Array.isArray(itemHeaders) || itemHeaders.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'itemHeaders is required (non-empty array).'
      });
    }

    const doc = await Invoice.create({
      invoiceHeader,
      importantFields: importantFields || {},
      itemHeaders,
      itemRows: (itemRows || []).map(cells => ({
        cells: Array.isArray(cells) ? cells : []
      })),
      inventorySummary: inventorySummary || [],
      rawOcrText: rawOcrText || '',
      rawItemText: rawItemText || ''
    });

    res.status(201).json({
      success: true,
      message: 'Invoice saved successfully.',
      data: doc
    });
  } catch (err) {
    console.error('❌ Save error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ---------- GET /api/invoices — list ----------
app.get('/api/invoices', async (req, res) => {
  try {
    const list = await Invoice.find().sort({ createdAt: -1 }).limit(200);
    res.json({ success: true, count: list.length, data: list });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ---------- GET /api/invoices/:id — one ----------
app.get('/api/invoices/:id', async (req, res) => {
  try {
    const doc = await Invoice.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, error: 'Invoice not found' });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ---------- DELETE /api/invoices/:id ----------
app.delete('/api/invoices/:id', async (req, res) => {
  try {
    const doc = await Invoice.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ success: false, error: 'Invoice not found' });
    res.json({ success: true, message: 'Invoice deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ---------- Health check ----------
app.get('/', (_req, res) => {
  res.json({ status: 'ok', service: 'Invoice API', time: new Date().toISOString() });
});

/* =====================================================================
 * 3. CONNECT TO MONGODB ATLAS & START SERVER
 * ===================================================================== */

const PORT = process.env.PORT || 5000;

if (!process.env.MONGO_URI) {
  console.error('❌ MONGO_URI is missing in .env file');
  process.exit(1);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB Atlas connected');
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`   POST   http://localhost:${PORT}/api/invoices`);
      console.log(`   GET    http://localhost:${PORT}/api/invoices`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });