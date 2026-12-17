import { Router } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Otp from "../models/Otp.js";
import protect from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimit.js";
import { sendEmail, explainError } from "../utils/notify.js";
import { sendOtpWhatsApp } from "../utils/whatsapp.js";
import { normalizePhone, maskEmail, maskPhone } from "../utils/phone.js";
import {
  generateOtp, generateToken, hashSecret, safeEqual,
  OTP_TTL_MS, RESET_TTL_MS, RESEND_COOLDOWN_MS, MAX_ATTEMPTS,
} from "../utils/otp.js";

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PG_NAME = () => process.env.PG_NAME || "Your PG";

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });

function deliverOtp({ channel, email, phone, code }) {
  if (channel === "whatsapp") return sendOtpWhatsApp(phone, code);
  return sendEmail({
    to: email,
    subject: `${code} is your ${PG_NAME()} verification code`,
    text: `Your verification code is ${code}.\n\nIt is valid for 10 minutes. If you did not try to sign up, you can ignore this email.`,
  });
}

const waitSeconds = (otp) =>
  Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - otp.lastSentAt.getTime())) / 1000);

/* ---------------- Sign up: step 1, send the code ---------------- */

router.post("/register/start", authLimiter, async (req, res, next) => {
  try {
    const name = (req.body.name || "").trim();
    const email = (req.body.email || "").trim().toLowerCase();
    const phone = normalizePhone(req.body.phone);
    const password = req.body.password || "";
    const channel = req.body.channel === "whatsapp" ? "whatsapp" : "email";

    if (!name || !email || !req.body.phone || !password) {
      return res.status(400).json({ message: "Please fill in all the fields" });
    }
    if (!EMAIL_RE.test(email)) return res.status(400).json({ message: "Enter a valid email address" });
    if (!phone) return res.status(400).json({ message: "Enter a valid mobile number" });
    if (password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters" });

    const existing = await User.findOne({ $or: [{ email }, { phone }] });
    if (existing) {
      return res.status(409).json({
        message: existing.email === email
          ? "An account with this email already exists. Try logging in."
          : "An account with this mobile number already exists. Try logging in.",
      });
    }

    const prev = await Otp.findOne({ purpose: "signup", target: email });
    if (prev && waitSeconds(prev) > 0) {
      return res.status(429).json({ message: `Please wait ${waitSeconds(prev)} seconds before asking for another code` });
    }

    const code = generateOtp();
    await Otp.findOneAndUpdate(
      { purpose: "signup", target: email },
      {
        channel,
        codeHash: hashSecret(code),
        payload: { name, phone, passwordHash: await bcrypt.hash(password, 10) },
        attempts: 0,
        lastSentAt: new Date(),
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
      },
      { upsert: true, setDefaultsOnInsert: true }
    );

    try {
      await deliverOtp({ channel, email, phone, code });
    } catch (err) {
      console.error("Could not send OTP:", err.message);
      await Otp.deleteOne({ purpose: "signup", target: email });
      // While developing, show the real reason on the page to make problems easy to fix
      const reason = process.env.NODE_ENV === "production" ? "" : ` Reason: ${explainError(err)}`;
      return res.status(502).json({
        message: (channel === "whatsapp"
          ? "We could not send the WhatsApp message. Check that this number is on WhatsApp, or choose email instead."
          : "We could not send the email. Please try again, or choose WhatsApp.") + reason,
      });
    }

    res.json({
      message: "Code sent",
      channel,
      sentTo: channel === "whatsapp" ? maskPhone(phone) : maskEmail(email),
    });
  } catch (err) {
    next(err);
  }
});

/* ---------------- Sign up: step 2, check the code ---------------- */

router.post("/register/verify", authLimiter, async (req, res, next) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const code = String(req.body.code || "").trim();

    const otp = await Otp.findOne({ purpose: "signup", target: email });
    if (!otp || otp.expiresAt < new Date()) {
      return res.status(400).json({ message: "This code has expired. Please start again." });
    }

    if (!safeEqual(hashSecret(code), otp.codeHash)) {
      otp.attempts += 1;
      const left = MAX_ATTEMPTS - otp.attempts;
      if (left <= 0) {
        await otp.deleteOne();
        return res.status(429).json({ message: "Too many wrong codes. Please start again." });
      }
      await otp.save();
      return res.status(400).json({ message: `Incorrect code. ${left} ${left === 1 ? "try" : "tries"} left.` });
    }

    const { name, phone, passwordHash } = otp.payload;
    if (await User.findOne({ $or: [{ email }, { phone }] })) {
      await otp.deleteOne();
      return res.status(409).json({ message: "An account with these details already exists. Try logging in." });
    }

    const user = new User({
      name, email, phone,
      password: passwordHash,
      role: "resident",
      emailVerified: otp.channel === "email",
      phoneVerified: otp.channel === "whatsapp",
    });
    user.$locals.skipHash = true;
    await user.save();
    await otp.deleteOne();

    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    next(err);
  }
});

router.post("/register/resend", authLimiter, async (req, res, next) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const otp = await Otp.findOne({ purpose: "signup", target: email });
    if (!otp) return res.status(400).json({ message: "Please start the sign-up again." });
    if (waitSeconds(otp) > 0) {
      return res.status(429).json({ message: `Please wait ${waitSeconds(otp)} seconds before asking for another code` });
    }

    const code = generateOtp();
    otp.codeHash = hashSecret(code);
    otp.attempts = 0;
    otp.lastSentAt = new Date();
    otp.expiresAt = new Date(Date.now() + OTP_TTL_MS);

    try {
      await deliverOtp({ channel: otp.channel, email, phone: otp.payload.phone, code });
    } catch (err) {
      console.error("Could not resend OTP:", err.message);
      return res.status(502).json({ message: "We could not send the code. Please try again." });
    }
    await otp.save();
    res.json({ message: "A new code has been sent" });
  } catch (err) {
    next(err);
  }
});

/* ---------------- Log in (email or mobile number) ---------------- */

router.post("/login", authLimiter, async (req, res, next) => {
  try {
    const id = String(req.body.identifier ?? req.body.email ?? "").trim();
    const password = req.body.password || "";

    const query = id.includes("@")
      ? { email: id.toLowerCase() }
      : { phone: { $in: [id, normalizePhone(id)].filter(Boolean) } };

    const user = id ? await User.findOne(query) : null;
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Incorrect email, mobile number or password" });
    }
    res.json({ token: signToken(user), user });
  } catch (err) {
    next(err);
  }
});

/* ---------------- Forgot password (link sent by email) ---------------- */

const GENERIC_RESET_MESSAGE =
  "If an account exists with that email, we have sent a link to reset the password. It is valid for 30 minutes.";

router.post("/forgot", authLimiter, async (req, res, next) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const user = EMAIL_RE.test(email) ? await User.findOne({ email }) : null;

    // Always answer the same way, so nobody can use this to find out who has an account
    if (user) {
      const target = String(user._id);
      const prev = await Otp.findOne({ purpose: "reset", target });
      if (!prev || waitSeconds(prev) <= 0) {
        const token = generateToken();
        await Otp.findOneAndUpdate(
          { purpose: "reset", target },
          {
            channel: "email",
            codeHash: hashSecret(token),
            attempts: 0,
            lastSentAt: new Date(),
            expiresAt: new Date(Date.now() + RESET_TTL_MS),
          },
          { upsert: true, setDefaultsOnInsert: true }
        );

        const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim().replace(/\/+$/, "");
        const link = `${clientUrl}/reset-password?token=${token}`;
        try {
          await sendEmail({
            to: email,
            subject: `Reset your ${PG_NAME()} password`,
            text: `Hi ${user.name.split(" ")[0]},\n\nUse this link to choose a new password (valid for 30 minutes):\n${link}\n\nIf you did not ask for this, you can ignore this email. Your password will not change.`,
            html: `<p>Hi ${user.name.split(" ")[0]},</p><p>Use the button below to choose a new password. The link is valid for 30 minutes.</p><p><a href="${link}" style="background:#c4476f;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Reset password</a></p><p>Or copy this link: ${link}</p><p>If you did not ask for this, you can ignore this email. Your password will not change.</p>`,
          });
        } catch (err) {
          console.error("Could not send reset email:", err.message);
        }
      }
    }
    res.json({ message: GENERIC_RESET_MESSAGE });
  } catch (err) {
    next(err);
  }
});

router.post("/reset", authLimiter, async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (!token || !password || password.length < 8) {
      return res.status(400).json({ message: "Choose a password of at least 8 characters" });
    }

    const otp = await Otp.findOne({
      purpose: "reset",
      codeHash: hashSecret(String(token)),
      expiresAt: { $gt: new Date() },
    });
    if (!otp) {
      return res.status(400).json({ message: "This reset link is invalid or has expired. Please ask for a new one." });
    }

    const user = await User.findById(otp.target);
    if (!user) return res.status(400).json({ message: "Account not found" });

    user.password = password; // hashed when saved
    await user.save();
    await Otp.deleteMany({ purpose: "reset", target: otp.target });

    sendEmail({
      to: user.email,
      subject: `Your ${PG_NAME()} password was changed`,
      text: "Your password was just changed. If this was not you, please contact the PG owner right away.",
    }).catch((err) => console.error("Could not send confirmation:", err.message));

    res.json({ message: "Your password has been changed. You can log in now." });
  } catch (err) {
    next(err);
  }
});

router.get("/me", protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate("room", "name sharing rent type bathroom");
    if (!user) return res.status(401).json({ message: "Account not found" });
    res.json(user);
  } catch (err) {
    next(err);
  }
});

export default router;
