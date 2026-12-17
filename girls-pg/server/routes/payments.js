import { Router } from "express";
import Payment from "../models/Payment.js";
import User from "../models/User.js";
import protect, { adminOnly, residentOnly } from "../middleware/auth.js";
import { ensureDues } from "../utils/rent.js";
import { notify } from "../utils/notify.js";
import { createOrder, verifySignature, razorpayConfigured } from "../utils/razorpay.js";
import { runRentJobs } from "../jobs/rentJobs.js";

const router = Router();

/* ---------- Resident ---------- */

router.get("/mine", protect, residentOnly, async (req, res, next) => {
  try {
    const me = await User.findById(req.user.id);
    if (me) await ensureDues(me); // make sure the latest due exists
    res.json(await Payment.find({ resident: req.user.id }).sort({ dueDate: -1 }));
  } catch (err) {
    next(err);
  }
});

// Step 1 of paying online: create a Razorpay order for this rent
router.post("/:id/order", protect, residentOnly, async (req, res, next) => {
  try {
    const payment = await Payment.findOne({ _id: req.params.id, resident: req.user.id });
    if (!payment) return res.status(404).json({ message: "Rent record not found" });
    if (payment.status === "Paid") return res.status(400).json({ message: "This rent is already paid" });
    if (!razorpayConfigured()) {
      return res.status(503).json({
        message: "Online payment is not set up yet. Please pay the owner directly and ask them to mark it as paid.",
      });
    }

    const order = await createOrder(payment.amount, String(payment._id)); // amount comes from our database
    payment.razorpayOrderId = order.id;
    await payment.save();

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    next(err);
  }
});

// Step 2: Razorpay sends back a signature. We check it before marking the rent as paid.
router.post("/:id/verify", protect, residentOnly, async (req, res, next) => {
  try {
    const { razorpay_payment_id, razorpay_signature } = req.body;
    const payment = await Payment.findOne({ _id: req.params.id, resident: req.user.id });
    if (!payment || !payment.razorpayOrderId) {
      return res.status(404).json({ message: "Payment not found" });
    }
    if (!verifySignature(payment.razorpayOrderId, razorpay_payment_id, razorpay_signature)) {
      return res.status(400).json({ message: "Payment could not be verified. If money was deducted, contact the owner." });
    }

    payment.status = "Paid";
    payment.paidOn = new Date();
    payment.method = "Razorpay";
    payment.transactionId = razorpay_payment_id;
    await payment.save();

    const me = await User.findById(req.user.id);
    await notify(me, {
      title: "Payment received",
      message: `We received your rent of ₹${payment.amount.toLocaleString("en-IN")} for ${payment.month}. Thank you!`,
      type: "payment",
    });
    res.json(payment);
  } catch (err) {
    next(err);
  }
});

/* ---------- Owner ---------- */

router.get("/", protect, adminOnly, async (req, res, next) => {
  try {
    const filter = req.query.status ? { status: req.query.status } : {};
    const payments = await Payment.find(filter)
      .populate("resident", "name phone")
      .populate("room", "name")
      .sort({ dueDate: -1 })
      .limit(300);
    res.json(payments);
  } catch (err) {
    next(err);
  }
});

// For rent paid in cash or by direct UPI transfer
router.patch("/:id/mark-paid", protect, adminOnly, async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) return res.status(404).json({ message: "Rent record not found" });
    if (payment.status === "Paid") return res.json(payment);

    payment.status = "Paid";
    payment.paidOn = new Date();
    payment.method = req.body.method || "Cash / UPI (marked by owner)";
    await payment.save();

    const resident = await User.findById(payment.resident);
    if (resident) {
      await notify(resident, {
        title: "Payment received",
        message: `The owner has recorded your rent of ₹${payment.amount.toLocaleString("en-IN")} for ${payment.month} as paid.`,
        type: "payment",
      });
    }
    res.json(payment);
  } catch (err) {
    next(err);
  }
});

// Create any missing dues and send reminders right now (the same job that runs daily)
router.post("/run-jobs", protect, adminOnly, async (req, res, next) => {
  try {
    const sent = await runRentJobs();
    res.json({ message: `Dues updated. ${sent} reminder(s) sent.` });
  } catch (err) {
    next(err);
  }
});

export default router;
