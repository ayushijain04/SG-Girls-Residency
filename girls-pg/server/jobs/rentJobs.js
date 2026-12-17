import cron from "node-cron";
import User from "../models/User.js";
import Payment from "../models/Payment.js";
import { ensureDues, daysUntil } from "../utils/rent.js";
import { notify } from "../utils/notify.js";

export async function ensureAllDues() {
  const residents = await User.find({ role: "resident", isActive: true, room: { $ne: null } });
  for (const r of residents) await ensureDues(r);
}

const fmtDate = (d) =>
  d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/**
 * Reminders go out 3 days before, 1 day before, on the due date,
 * and then every 3 days while the rent stays unpaid.
 */
export async function sendReminders() {
  const pending = await Payment.find({ status: "Pending" }).populate("resident");
  let sent = 0;

  for (const p of pending) {
    const user = p.resident;
    if (!user || !user.isActive) continue;

    const d = daysUntil(p.dueDate);
    const amount = `₹${p.amount.toLocaleString("en-IN")}`;
    let key = null, title = "", message = "", type = "reminder";

    if (d === 3 || d === 1) {
      key = `due-${d}`;
      title = "Rent due soon";
      message = `Your rent of ${amount} is due on ${fmtDate(p.dueDate)}. ${d} day${d > 1 ? "s" : ""} left.`;
    } else if (d === 0) {
      key = "due-0";
      title = "Rent is due today";
      message = `Your rent of ${amount} is due today. Please pay from your dashboard.`;
    } else if (d < 0 && Math.abs(d) % 3 === 0) {
      key = `overdue-${d}`;
      type = "overdue";
      title = "Rent overdue";
      message = `Your rent of ${amount} was due on ${fmtDate(p.dueDate)} and is ${Math.abs(d)} days late. Please pay as soon as you can.`;
    }

    if (!key || p.remindersSent.includes(key)) continue;

    await notify(user, {
      title,
      message,
      type,
      whatsapp: {
        name: user.name.split(" ")[0],
        amount: String(p.amount),
        date: fmtDate(p.dueDate),
        kind: d < 0 ? "overdue" : "due",
      },
    });
    p.remindersSent.push(key);
    await p.save();
    sent++;
  }
  return sent;
}

export async function runRentJobs() {
  await ensureAllDues();
  return sendReminders();
}

// Runs every day at 9:00 AM India time, and once when the server starts
export function startRentJobs() {
  const run = async () => {
    try {
      const sent = await runRentJobs();
      console.log(`Rent job finished: ${sent} reminder(s) sent`);
    } catch (err) {
      console.error("Rent job failed:", err);
    }
  };
  cron.schedule("0 9 * * *", run, { timezone: "Asia/Kolkata" });
  run();
}
