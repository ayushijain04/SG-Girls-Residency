import { Router } from "express";
import User from "../models/User.js";
import Room from "../models/Room.js";
import protect, { adminOnly } from "../middleware/auth.js";
import { ensureDues, firstDueDateFor } from "../utils/rent.js";
import { notify } from "../utils/notify.js";

const router = Router();
router.use(protect, adminOnly);

router.get("/", async (req, res, next) => {
  try {
    const residents = await User.find({ role: "resident" })
      .populate("room", "name sharing rent")
      .sort({ createdAt: -1 });
    res.json(residents);
  } catch (err) {
    next(err);
  }
});

// Give a free bed back to a room (never above its total beds)
const freeBed = (roomId) =>
  Room.updateOne({ _id: roomId, $expr: { $lt: ["$availableBeds", "$totalBeds"] } }, { $inc: { availableBeds: 1 } });

/**
 * Assign / change a resident's room, rent and due day, or mark her as moved out.
 * Body: { roomId, monthlyRent, dueDay, isActive }
 * Free beds in the rooms are updated automatically.
 */
router.patch("/:id", async (req, res, next) => {
  try {
    const resident = await User.findOne({ _id: req.params.id, role: "resident" });
    if (!resident) return res.status(404).json({ message: "Resident not found" });

    const { roomId, monthlyRent, dueDay, isActive } = req.body;
    let newlyAssigned = false;

    // Moving out: free her bed and stop rent
    if (isActive === false && resident.isActive) {
      if (resident.room) await freeBed(resident.room);
      resident.room = null;
      resident.isActive = false;
    }

    if (isActive !== false && roomId !== undefined) {
      const newId = roomId || null;
      const oldId = resident.room ? String(resident.room) : null;

      if (String(newId || "") !== String(oldId || "")) {
        let newRoom = null;
        if (newId) {
          newRoom = await Room.findOneAndUpdate(
            { _id: newId, availableBeds: { $gt: 0 } },
            { $inc: { availableBeds: -1 } }
          );
          if (!newRoom) return res.status(400).json({ message: "That room has no free beds" });
        }
        if (oldId) await freeBed(oldId);

        resident.room = newId;
        resident.isActive = true;
        newlyAssigned = Boolean(newId);
        if (newRoom && !resident.monthlyRent && !req.body.monthlyRent) resident.monthlyRent = newRoom.rent;
      }
    }

    if (monthlyRent !== undefined && monthlyRent !== "") resident.monthlyRent = Number(monthlyRent);
    if (dueDay !== undefined && dueDay !== "") {
      resident.dueDay = Math.min(28, Math.max(1, Number(dueDay)));
    }

    // Rent starts from the first due date after she is assigned a room
    if (resident.room && resident.isActive && !resident.firstDueDate) {
      resident.firstDueDate = firstDueDateFor(resident.dueDay);
    }

    await resident.save();
    await ensureDues(resident);

    if (newlyAssigned) {
      await notify(resident, {
        title: "Room assigned",
        message: "Your room has been assigned. You can now see your rent details and raise complaints from your dashboard.",
        type: "info",
      });
    }

    const updated = await User.findById(resident._id).populate("room", "name sharing rent");
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

export default router;
