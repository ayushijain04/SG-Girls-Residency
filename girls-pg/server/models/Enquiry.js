import mongoose from "mongoose";

const enquirySchema = new mongoose.Schema(
  {
    room: { type: mongoose.Schema.Types.ObjectId, ref: "Room" },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true },
    message: { type: String, default: "" },
    status: { type: String, enum: ["New", "Contacted", "Booked", "Closed"], default: "New" },
  },
  { timestamps: true }
);

export default mongoose.model("Enquiry", enquirySchema);
