import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    resident: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    room: { type: mongoose.Schema.Types.ObjectId, ref: "Room" },
    month: { type: String, required: true }, // e.g. "2026-12"
    amount: { type: Number, required: true },
    dueDate: { type: Date, required: true },
    status: { type: String, enum: ["Pending", "Paid"], default: "Pending" },
    paidOn: Date,
    method: String, // Razorpay, Cash, UPI (manual)...
    transactionId: String,
    razorpayOrderId: String,
    remindersSent: [String], // so each reminder goes out only once
  },
  { timestamps: true }
);

// One rent record per resident per month
paymentSchema.index({ resident: 1, month: 1 }, { unique: true });

export default mongoose.model("Payment", paymentSchema);
