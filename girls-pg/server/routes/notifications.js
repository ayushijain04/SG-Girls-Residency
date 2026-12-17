import { Router } from "express";
import Notification from "../models/Notification.js";
import protect from "../middleware/auth.js";

const router = Router();
router.use(protect);

router.get("/mine", async (req, res, next) => {
  try {
    const items = await Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(50);
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.patch("/read-all", async (req, res, next) => {
  try {
    await Notification.updateMany({ user: req.user.id, read: false }, { read: true });
    res.json({ message: "All marked as read" });
  } catch (err) {
    next(err);
  }
});

export default router;
