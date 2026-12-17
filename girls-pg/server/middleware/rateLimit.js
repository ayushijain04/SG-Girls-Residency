import rateLimit from "express-rate-limit";

// Slows down guessing and code-spamming. Applied to login, sign-up and password routes.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again in a few minutes." },
});
