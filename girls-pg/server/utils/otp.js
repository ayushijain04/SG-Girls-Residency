import crypto from "crypto";

export const OTP_TTL_MS = 10 * 60 * 1000;        // codes work for 10 minutes
export const RESET_TTL_MS = 30 * 60 * 1000;      // reset links work for 30 minutes
export const RESEND_COOLDOWN_MS = 60 * 1000;     // wait 1 minute between codes
export const MAX_ATTEMPTS = 5;                   // wrong guesses allowed per code

export const generateOtp = () => String(crypto.randomInt(100000, 1000000));
export const generateToken = () => crypto.randomBytes(32).toString("hex");

export const hashSecret = (value) =>
  crypto.createHash("sha256").update(`${value}:${process.env.JWT_SECRET}`).digest("hex");

export function safeEqual(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
