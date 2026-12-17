import { Router } from "express";
import Enquiry from "../models/Enquiry.js";
import protect, { adminOnly } from "../middleware/auth.js";

const router = Router();

// Public: a visitor sends an enquiry
router.post("/", async (req, res, next) => {
  try {
    const { room, name, phone, email, message } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ message: "Name and phone number are required" });
    }
    if (!/^[0-9+\-\s]{10,15}$/.test(phone)) {
      return res.status(400).json({ message: "Enter a valid phone number" });
    }
    const enquiry = await Enquiry.create({ room, name, phone, email, message });
    res.status(201).json({ message: "Enquiry sent. We will contact you soon.", id: enquiry._id });
  } catch (err) {
    next(err);
  }
});

// Admin only
router.get("/", protect, adminOnly, async (req, res, next) => {
  try {
    const enquiries = await Enquiry.find()
      .populate("room", "name sharing rent")
      .sort({ createdAt: -1 });
    res.json(enquiries);
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    const enquiry = await Enquiry.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );
    if (!enquiry) return res.status(404).json({ message: "Enquiry not found" });
    res.json(enquiry);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    await Enquiry.findByIdAndDelete(req.params.id);
    res.json({ message: "Enquiry deleted" });
  } catch (err) {
    next(err);
  }
});

export default router;
