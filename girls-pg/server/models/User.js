import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["admin", "resident"], default: "resident" },

    // Resident-only fields, filled in by the owner
    room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", default: null },
    monthlyRent: { type: Number, default: 0 },
    dueDay: { type: Number, min: 1, max: 28, default: 5 }, // day of month rent is due
    firstDueDate: Date,
    isActive: { type: Boolean, default: true }, // false once she moves out

    emailVerified: { type: Boolean, default: false },
    phoneVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  if (this.$locals.skipHash) return; // password was already hashed (signup after OTP)
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.password;
    return ret;
  },
});

export default mongoose.model("User", userSchema);
