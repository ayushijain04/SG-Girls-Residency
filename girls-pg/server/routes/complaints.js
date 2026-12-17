import { Router } from "express";
import Complaint, { COMPLAINT_CATEGORIES } from "../models/Complaint.js";
import User from "../models/User.js";
import protect, { adminOnly, residentOnly } from "../middleware/auth.js";
import { notify } from "../utils/notify.js";

const router = Router();

// Resident raises a complaint
router.post("/", protect, residentOnly, async (req, res, next) => {
  try {
    const { category, description } = req.body;
    if (!COMPLAINT_CATEGORIES.includes(category) || !description?.trim()) {
      return res.status(400).json({ message: "Choose a category and describe the problem" });
    }
    const me = await User.findById(req.user.id);
    if (!me?.room) {
      return res.status(400).json({ message: "You can raise a complaint once the owner has assigned your room" });
    }
    const complaint = await Complaint.create({
      resident: me._id,
      room: me.room,
      category,
      description,
    });
    res.status(201).json(complaint);
  } catch (err) {
    next(err);
  }
});

router.get("/mine", protect, residentOnly, async (req, res, next) => {
  try {
    res.json(await Complaint.find({ resident: req.user.id }).sort({ createdAt: -1 }));
  } catch (err) {
    next(err);
  }
});

// Owner: all complaints
router.get("/", protect, adminOnly, async (req, res, next) => {
  try {
    const complaints = await Complaint.find()
      .populate("resident", "name phone")
      .populate("room", "name")
      .sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    next(err);
  }
});

// Owner: update status and leave a note. The resident is notified.
router.patch("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    const { status, adminNote } = req.body;
    const complaint = await Complaint.findById(req.params.id).populate("resident");
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    const statusChanged = status && status !== complaint.status;
    if (status) complaint.status = status;
    if (adminNote !== undefined) complaint.adminNote = adminNote;
    await complaint.save();

    if (statusChanged && complaint.resident) {
      await notify(complaint.resident, {
        title: `Complaint ${complaint.status.toLowerCase()}`,
        message: `Your ${complaint.category.toLowerCase()} complaint is now "${complaint.status}".${
          complaint.adminNote ? ` Note from the owner: ${complaint.adminNote}` : ""
        }`,
        type: "complaint",
      });
    }
    res.json(complaint);
  } catch (err) {
    next(err);
  }
});

export default router;
