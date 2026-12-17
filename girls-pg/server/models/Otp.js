import mongoose from "mongoose";

/**
 * Short-lived records used for:
 *  - "signup": a verification code waiting to be confirmed (target = email)
 *  - "reset":  a password reset link token (target = user id)
 * Only hashes are stored, never the code or token itself.
 */
const otpSchema = new mongoose.Schema({
  purpose: { type: String, enum: ["signup", "reset"], required: true },
  target: { type: String, required: true },
  channel: { type: String, enum: ["email", "whatsapp"], default: "email" },
  codeHash: { type: String, required: true },
  payload: mongoose.Schema.Types.Mixed, // signup details waiting for verification
  attempts: { type: Number, default: 0 },
  lastSentAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
});

otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // MongoDB deletes expired records
otpSchema.index({ purpose: 1, target: 1 });

export default mongoose.model("Otp", otpSchema);
