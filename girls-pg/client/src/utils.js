import { SINGLE_SHARING_EXTRA } from "./config.js";

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const fmtMonth = (key) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
};

export const rupees = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

// Whole days from today until the date (negative = overdue)
export const daysUntil = (date) => {
  const a = new Date(date); a.setHours(0, 0, 0, 0);
  const b = new Date(); b.setHours(0, 0, 0, 0);
  return Math.round((a - b) / 86400000);
};

export function dueText(date) {
  const d = daysUntil(date);
  if (d < 0) return `Overdue by ${-d} day${d === -1 ? "" : "s"}`;
  if (d === 0) return "Due today";
  return `Due in ${d} day${d === 1 ? "" : "s"}`;
}

// room.rent is the double-sharing rent per person.
// Single sharing (private use of the room) costs double that, plus a fixed extra.
export const singlePrice = (room) => room.rent * 2 + SINGLE_SHARING_EXTRA;

export const priceFor = (room, sharing = "Double") =>
  sharing === "Single" && room.sharing !== "Single" ? singlePrice(room) : room.rent;

// A room can be taken as single sharing only while nobody else is staying in it
export const canBeSingle = (room) => room.availableBeds === room.totalBeds;
