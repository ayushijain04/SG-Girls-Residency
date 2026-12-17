import Payment from "../models/Payment.js";

export const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

export const monthKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

// Whole days from today until the date (negative = overdue)
export const daysUntil = (date) =>
  Math.round((startOfDay(date) - startOfDay(new Date())) / 86400000);

// First rent date: this month's due day if it hasn't passed, otherwise next month's
export function firstDueDateFor(dueDay, from = new Date()) {
  let d = new Date(from.getFullYear(), from.getMonth(), dueDay);
  if (startOfDay(d) < startOfDay(from)) d = new Date(from.getFullYear(), from.getMonth() + 1, dueDay);
  return d;
}

/**
 * Creates the rent record for every month from the resident's first due date.
 * A month's record appears 7 days before its due date, so residents can pay early.
 */
export async function ensureDues(resident) {
  if (!resident.isActive || !resident.room || !resident.monthlyRent || !resident.firstDueDate) return;

  const today = startOfDay(new Date());
  const y0 = resident.firstDueDate.getFullYear();
  const m0 = resident.firstDueDate.getMonth();

  for (let i = 0; i < 36; i++) {
    const due = new Date(y0, m0 + i, resident.dueDay);
    if (startOfDay(due) - today > 7 * 86400000) break;

    await Payment.updateOne(
      { resident: resident._id, month: monthKey(due) },
      {
        $setOnInsert: {
          room: resident.room,
          amount: resident.monthlyRent,
          dueDate: due,
          status: "Pending",
        },
      },
      { upsert: true }
    );
  }
}
