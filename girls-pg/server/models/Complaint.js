import mongoose from "mongoose";

export const COMPLAINT_CATEGORIES = [
  "Water", "Electricity", "Wi-Fi", "Food", "Cleaning", "Security", "Room maintenance", "Other",
];

const complaintSchema = new mongoose.Schema(
  {
    resident: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    room: { type: mongoose.Schema.Types.ObjectId, ref: "Room" },
    category: { type: String, enum: COMPLAINT_CATEGORIES, required: true },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, enum: ["Open", "In progress", "Resolved"], default: "Open" },
    adminNote: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("Complaint", complaintSchema);
