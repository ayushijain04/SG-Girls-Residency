import { Router } from "express";
import Room from "../models/Room.js";
import protect, { adminOnly } from "../middleware/auth.js";
import { upload, uploadToCloudinary, deleteFromCloudinary, MAX_PHOTOS } from "../middleware/upload.js";

const router = Router();

/**
 * GET /api/rooms
 * Query: sharing=Single|Double|Triple, type=AC|Non-AC,
 *        minRent, maxRent (maxRent is exclusive), available=true
 */
router.get("/", async (req, res, next) => {
  try {
    const { sharing, type, minRent, maxRent, available } = req.query;
    const filter = {};

    if (sharing && sharing !== "Any") filter.sharing = sharing;
    if (type && type !== "Any") filter.type = type;
    if (minRent || maxRent) {
      filter.rent = {};
      if (minRent) filter.rent.$gte = Number(minRent);
      if (maxRent) filter.rent.$lt = Number(maxRent);
    }
    if (available === "true") filter.availableBeds = { $gt: 0 };

    const rooms = await Room.find(filter).sort({ rent: 1 });
    res.json(rooms);
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: "Room not found" });
    res.json(room);
  } catch (err) {
    next(err);
  }
});

// Admin form is multipart, so every field arrives as text
function parseRoomBody(body) {
  const data = { ...body };
  ["rent", "totalBeds", "availableBeds"].forEach((k) => {
    if (data[k] !== undefined && data[k] !== "") data[k] = Number(data[k]);
  });
  if (typeof data.facilities === "string") {
    data.facilities = data.facilities.split(",").map((f) => f.trim()).filter(Boolean);
  }
  return data;
}

router.post("/", protect, adminOnly, upload.array("images", MAX_PHOTOS), async (req, res, next) => {
  try {
    const data = parseRoomBody(req.body);
    const images = await Promise.all((req.files || []).map(uploadToCloudinary));
    const room = await Room.create({ ...data, images });
    res.status(201).json(room);
  } catch (err) {
    next(err);
  }
});

router.put("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    const room = await Room.findByIdAndUpdate(req.params.id, parseRoomBody(req.body), {
      new: true,
      runValidators: true,
    });
    if (!room) return res.status(404).json({ message: "Room not found" });
    res.json(room);
  } catch (err) {
    next(err);
  }
});

router.post("/:id/images", protect, adminOnly, upload.array("images", MAX_PHOTOS), async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: "Room not found" });
    if (room.images.length + (req.files || []).length > MAX_PHOTOS) {
      return res.status(400).json({ message: `A room can have at most ${MAX_PHOTOS} photos. Delete one to add another.` });
    }
    const uploaded = await Promise.all((req.files || []).map(uploadToCloudinary));
    room.images.push(...uploaded);
    await room.save();
    res.json(room);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id/images/:imageId", protect, adminOnly, async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: "Room not found" });
    const image = room.images.id(req.params.imageId);
    if (!image) return res.status(404).json({ message: "Photo not found" });
    await deleteFromCloudinary(image.publicId);
    image.deleteOne();
    await room.save();
    res.json(room);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: "Room not found" });
    await Promise.all(room.images.map((img) => deleteFromCloudinary(img.publicId)));
    await room.deleteOne();
    res.json({ message: "Room deleted" });
  } catch (err) {
    next(err);
  }
});

export default router;
