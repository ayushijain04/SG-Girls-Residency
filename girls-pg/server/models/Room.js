import mongoose from "mongoose";

const imageSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, required: true },
});

const roomSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sharing: { type: String, enum: ["Single", "Double", "Triple"], required: true },
    rent: { type: Number, required: true, min: 0 },
    type: { type: String, enum: ["AC", "Non-AC"], required: true },
    bathroom: { type: String, enum: ["Attached", "Common"], default: "Common" },
    totalBeds: { type: Number, required: true, min: 1 },
    availableBeds: { type: Number, required: true, min: 0 },
    facilities: [String],
    description: { type: String, default: "" },
    images: [imageSchema],
  },
  { timestamps: true }
);

// A room counts as available when at least one bed is free
roomSchema.virtual("isAvailable").get(function () {
  return this.availableBeds > 0;
});
roomSchema.set("toJSON", { virtuals: true });

export default mongoose.model("Room", roomSchema);
