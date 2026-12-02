require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");

const app = express();

app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => ({
    folder: "expense-management",
    resource_type: "auto",
    public_id: `${Date.now()}-${file.originalname}`,
  }),
});

const upload = multer({ storage });

const ExpenseSchema = new mongoose.Schema(
  {
    username: String,
    date: String,
    visitDate: String,
    expenseType: String,
    complaintNo: String,
    mainfrom: String,
    mainto: String,
    dealerName: String,

    travelDetails: [
      {
        travelMode: String,
        fromLocation: String,
        toLocation: String,
        startReading: Number,
        endReading: Number,
        totalKm: Number,
        startMeterImage: String,
        endMeterImage: String,
        travelBill: String,
        fareAmount: Number,
      },
    ],
    hotelName: String,
    hotelBill: String,
    accommodationAmount: Number,
    foodBill: String,
    foodAmount: Number,
    courierCompany: String,
    courierBill: String,
    courierAmount: Number,
    miscDescription: String,
    miscBill: String,
    miscAmount: Number,
    totalExpense: Number,
    status: {
      type: String,
      default: "Pending"
    },

  },
  {
    timestamps: true,
  }
);

const Expense = mongoose.model("Expense", ExpenseSchema);

app.post(
  "/api/expenses",
  upload.any(),
  async (req, res) => {
    try {

      const files = req.files || [];

      let travelDetails = JSON.parse(
        req.body.travelDetails || "[]"
      );

      travelDetails = travelDetails.map((route, index) => {

        const startMeter = files.find(
          file =>
            file.fieldname ===
            `startMeterImage_${index}`
        );

        const endMeter = files.find(
          file =>
            file.fieldname ===
            `endMeterImage_${index}`
        );

        const travelBill = files.find(
          file =>
            file.fieldname ===
            `travelBill_${index}`
        );

        return {
          ...route,

          startMeterImage:
            startMeter?.path || "",

          endMeterImage:
            endMeter?.path || "",

          travelBill:
            travelBill?.path || "",
        };
      });

      const hotelBill =
        files.find(
          file => file.fieldname === "hotelBill"
        )?.path || "";

      const foodBill =
        files.find(
          file => file.fieldname === "foodBill"
        )?.path || "";

      const courierBill =
        files.find(
          file => file.fieldname === "courierBill"
        )?.path || "";

      const miscBill =
        files.find(
          file => file.fieldname === "miscBill"
        )?.path || "";


      const travelTotal = travelDetails.reduce(
        (sum, route) => {

          if (
            route.travelMode === "Bike" ||
            route.travelMode === "Car"
          ) {

            const km = Number(route.totalKm || 0);

            const rate =
              route.travelMode === "Bike"
                ? 3
                : 7;

            return sum + km * rate;
          }

          return (
            sum +
            Number(route.fareAmount || 0)
          );
        },
        0
      );

      const accommodationAmount = Number(
        req.body.accommodationAmount || 0
      );

      const foodAmount = Number(
        req.body.foodAmount || 0
      );

      const courierAmount = Number(
        req.body.courierAmount || 0
      );

      const miscAmount = Number(
        req.body.miscAmount || 0
      );

      const totalExpense =
        travelTotal +
        accommodationAmount +
        foodAmount +
        courierAmount +
        miscAmount;

      const expense = await Expense.create({
        username: req.body.username,
        date: req.body.date,
        visitDate: req.body.visitDate,
        expenseType: req.body.expenseType,
        complaintNo: req.body.complaintNo,
        mainfrom: req.body.mainfrom,
        mainto: req.body.mainto,
        dealerName: req.body.dealerName,

        travelDetails,

        hotelName: req.body.hotelName,
        hotelBill,
        accommodationAmount,

        foodBill,
        foodAmount,

        courierCompany:
          req.body.courierCompany,
        courierBill,
        courierAmount,

        miscDescription:
          req.body.miscDescription,
        miscBill,
        miscAmount,
        approved: {
          type: Boolean,
          default: false,
        },
        totalExpense,
      });

      res.status(201).json({
        success: true,
        message:
          "Expense Saved Successfully",
        data: expense,
      });

    } catch (error) {

      console.log(error);

      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

app.delete("/api/expenses/:id", async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Expense Deleted"
    });
  } catch (err) {
    res.status(500).json(err);
  }
});

app.get("/api/expenses", async (req, res) => {
  try {
    const expenses = await Expense.find().sort({
      createdAt: -1,
    });

    res.json(expenses);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

app.patch(
  "/api/expenses/:id/status",
  async (req, res) => {

    try {

      const expense =
        await Expense.findByIdAndUpdate(
          req.params.id,
          {
            status: req.body.status
          },
          {
            new: true
          }
        );


      res.json({
        success: true,
        data: expense
      });


    } catch (error) {

      res.status(500).json({
        success: false,
        message: error.message
      });

    }

  }
);

app.listen(process.env.PORT || 5000, () => {
  console.log("Server Running");
});


// const express = require("express");
// const mongoose = require("mongoose");
// const cors = require("cors");
// require("dotenv").config();

// const app = express();
// app.use(cors());
// app.use(express.json());

// // ✅ MongoDB Connection
// mongoose
//   .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/expensesdb", {
//     useNewUrlParser: true,
//     useUnifiedTopology: true,
//   })
//   .then(() => console.log("✅ MongoDB Connected"))
//   .catch((err) => console.error("❌ MongoDB Error:", err));

// // ✅ Expense Schema
// const expenseSchema = new mongoose.Schema(
//   {
//     expenseId: { type: String, required: true },
//     date: { type: Date, required: true },
//     category: {
//       type: String,
//       enum: ["Travel", "Meal", "Hotel", "Material"],
//       required: true,
//     },
//     paymentMode: { type: String, enum: ["Cash", "Bank", "UPI"], required: true },
//     paidBy: { type: String, required: true },
//     approvalStatus: {
//       type: String,
//       enum: ["Pending", "Approved", "Rejected"],
//       default: "Pending",
//     },
//     remarks: { type: String },

//     // ✅ Category-specific fields
//     from: { type: String },
//     to: { type: String },
//     stay: { type: String },
//     quantity: { type: Number },
//     amount: { type: Number, required: true },
//   },
//   { timestamps: true }
// );

// const Expense = mongoose.model("Expense", expenseSchema);

// // ✅ Get all expenses
// app.get("/api/expenses", async (req, res) => {
//   try {
//     const expenses = await Expense.find().sort({ createdAt: -1 });
//     res.json(expenses);
//   } catch (err) {
//     console.error("Error fetching expenses:", err);
//     res.status(500).json({ error: "Failed to fetch expenses" });
//   }
// });

// // ✅ Create new expense
// app.post("/api/expenses", async (req, res) => {
//   try {
//     const {
//       expenseId,
//       date,
//       category,
//       paymentMode,
//       paidBy,
//       approvalStatus,
//       remarks,
//       from,
//       to,
//       stay,
//       quantity,
//       amount,
//     } = req.body;

//     const expense = new Expense({
//       expenseId,
//       date,
//       category,
//       paymentMode,
//       paidBy,
//       approvalStatus,
//       remarks,
//       from,
//       to,
//       stay,
//       quantity,
//       amount,
//     });

//     await expense.save();
//     res.json(expense);
//   } catch (err) {
//     console.error("Error saving expense:", err);
//     res.status(400).json({ error: err.message });
//   }
// });

// // ✅ Update expense
// app.put("/api/expenses/:id", async (req, res) => {
//   try {
//     const updated = await Expense.findByIdAndUpdate(req.params.id, req.body, {
//       new: true,
//       runValidators: true,
//     });
//     if (!updated) return res.status(404).json({ error: "Expense not found" });
//     res.json(updated);
//   } catch (err) {
//     console.error("Error updating expense:", err);
//     res.status(400).json({ error: err.message });
//   }
// });

// // ✅ Delete expense
// app.delete("/api/expenses/:id", async (req, res) => {
//   try {
//     const deleted = await Expense.findByIdAndDelete(req.params.id);
//     if (!deleted) return res.status(404).json({ error: "Expense not found" });
//     res.json({ message: "Deleted Successfully" });
//   } catch (err) {
//     console.error("Error deleting expense:", err);
//     res.status(400).json({ error: err.message });
//   }
// });

// // ✅ Start server
// const PORT = process.env.PORT || 5001;
// app.listen(PORT, () =>
//   console.log(`🚀 Server running on http://localhost:${PORT}`)
// );
