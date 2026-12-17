import { useEffect, useState } from "react";
import { api } from "../../api.js";
import { fmtDate, fmtMonth, rupees, daysUntil } from "../../utils.js";

export default function PaymentsPanel({ onError }) {
  const [payments, setPayments] = useState([]);
  const [filter, setFilter] = useState("Pending");
  const [message, setMessage] = useState("");

  const load = () => api.getAllPayments(filter === "All" ? "" : filter).then(setPayments).catch(onError);
  useEffect(() => { load(); }, [filter]);

  async function markPaid(p) {
    if (!confirm(`Record ${rupees(p.amount)} from ${p.resident?.name} as paid?`)) return;
    try { await api.markPaid(p._id); load(); } catch (err) { onError(err); }
  }

  async function runJobs() {
    try {
      const res = await api.runRentJobs();
      setMessage(res.message);
      load();
    } catch (err) { onError(err); }
  }

  const pendingTotal = payments.filter((p) => p.status === "Pending").reduce((s, p) => s + p.amount, 0);
  const overdueCount = payments.filter((p) => p.status === "Pending" && daysUntil(p.dueDate) < 0).length;

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {["Pending", "Paid", "All"].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`rounded-full px-4 py-1.5 text-sm ${filter === s ? "bg-plum text-white" : "bg-white hover:bg-blush"}`}
            >
              {s}
            </button>
          ))}
        </div>
        <button onClick={runJobs} className="btn-outline">Create dues and send reminders now</button>
      </div>
      {message && <p role="status" className="mt-3 text-sm text-plum-dark">{message}</p>}

      {filter !== "Paid" && (
        <p className="mt-4 text-sm text-gray-700">
          Pending: <strong>{rupees(pendingTotal)}</strong>
          {overdueCount > 0 && <span className="text-red-700"> ({overdueCount} overdue)</span>}
        </p>
      )}

      <div className="mt-4 space-y-3">
        {payments.map((p) => {
          const late = p.status === "Pending" && daysUntil(p.dueDate) < 0;
          return (
            <div key={p._id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5">
              <div>
                <h3 className="font-bold">{p.resident?.name || "Former resident"}{p.room && `, ${p.room.name}`}</h3>
                <p className="text-sm text-gray-600">
                  {fmtMonth(p.month)} / due {fmtDate(p.dueDate)}
                  {p.resident?.phone && <> / <a href={`tel:${p.resident.phone}`} className="text-rose hover:underline">{p.resident.phone}</a></>}
                </p>
                {p.status === "Paid" && (
                  <p className="text-xs text-gray-500">Paid on {fmtDate(p.paidOn)} via {p.method}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <p className="text-lg font-semibold">{rupees(p.amount)}</p>
                {p.status === "Paid" ? (
                  <span className="rounded-full bg-sage px-3 py-1 text-xs font-medium text-plum-dark">Paid</span>
                ) : (
                  <>
                    {late && <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">Overdue</span>}
                    <button onClick={() => markPaid(p)} className="btn">Mark as paid</button>
                  </>
                )}
              </div>
            </div>
          );
        })}
        {payments.length === 0 && <p className="text-gray-600">Nothing here yet.</p>}
      </div>
    </div>
  );
}
