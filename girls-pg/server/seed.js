import "dotenv/config";
import mongoose from "mongoose";
import User from "./models/User.js";
import Room from "./models/Room.js";

const sampleRooms = [
  { name: "Room 101", sharing: "Double", rent: 4500, type: "AC", bathroom: "Attached", totalBeds: 2, availableBeds: 1, facilities: ["Wi-Fi", "Wardrobe", "Study table"] },
  { name: "Room 102", sharing: "Double", rent: 3800, type: "Non-AC", bathroom: "Common", totalBeds: 2, availableBeds: 2, facilities: ["Wi-Fi", "Wardrobe"] },
  { name: "Room 103", sharing: "Single", rent: 7500, type: "AC", bathroom: "Attached", totalBeds: 1, availableBeds: 1, facilities: ["Wi-Fi", "Wardrobe", "Study table", "Balcony"] },
  { name: "Room 104", sharing: "Double", rent: 5500, type: "AC", bathroom: "Attached", totalBeds: 2, availableBeds: 1, facilities: ["Wi-Fi", "Wardrobe", "Study table"] },
  { name: "Room 105", sharing: "Double", rent: 4200, type: "Non-AC", bathroom: "Common", totalBeds: 2, availableBeds: 0, facilities: ["Wi-Fi"] },
  { name: "Room 106", sharing: "Triple", rent: 3200, type: "Non-AC", bathroom: "Common", totalBeds: 3, availableBeds: 2, facilities: ["Wi-Fi", "Wardrobe"] },
];

await mongoose.connect(process.env.MONGO_URI);

const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!email || !password) {
  console.error("ADMIN_EMAIL and ADMIN_PASSWORD must be set in server/.env");
  process.exit(1);
}

// Create the owner, or reset the password if the account already exists
let owner = await User.findOne({ email });
if (owner) {
  owner.password = password; // hashed automatically when saved
  owner.role = "admin";
  await owner.save();
  console.log(`Owner account updated. Log in with ${email} and the password from your .env`);
} else {
  await User.create({ name: "Owner", email, password, role: "admin" });
  console.log(`Owner account created. Log in with ${email} and the password from your .env`);
}

if ((await Room.countDocuments()) === 0) {
  await Room.insertMany(sampleRooms);
  console.log("Sample rooms added");
}

await mongoose.disconnect();
