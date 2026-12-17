import { useState } from "react";
import { api } from "../../api.js";
import { fmtDate } from "../../utils.js";

const STATUS_STYLE = {
  Open: "bg-red-50 text-red-700",
  "In progress": "bg-amber-50 text-amber-800",
  Resolved: "bg-sage text-plum-dark",
};

export default function ComplaintsPanel({ complaints, reload, onError }) {
  const [filter, setFilter] = useState("Open");
  const shown = filter === "All" ? complaints : complaints.filter((c) => c.status === filter);

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-2">
        {["Open", "In progress", "Resolved", "All"].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-full px-4 py-1.5 text-sm ${filter === s ? "bg-plum text-white" : "bg-white hover:bg-blush"}`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {shown.map((c) => <ComplaintRow key={c._id} complaint={c} reload={reload} onError={onError} />)}
        {shown.length === 0 && <p className="text-gray-600">No complaints here.</p>}
      </div>
    </div>
  );
}

function ComplaintRow({ complaint, reload, onError }) {
  const [status, setStatus] = useState(complaint.status);
  const [note, setNote] = useState(complaint.adminNote || "");

  async function save() {
    try {
      await api.updateComplaint(complaint._id, { status, adminNote: note });
      reload();
    } catch (err) { onError(err); }
  }

  return (
    <div className="rounded-2xl bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-bold">
            {complaint.category}
            <span className={`ml-2 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[complaint.status]}`}>
              {complaint.status}
            </span>
          </h3>
          <p className="text-sm text-gray-600">
            {complaint.resident?.name || "Former resident"}
            {complaint.room && `, ${complaint.room.name}`}
            {complaint.resident?.phone && (
              <> / <a href={`tel:${complaint.resident.phone}`} className="text-rose hover:underline">{complaint.resident.phone}</a></>
            )}
            {" "}on {fmtDate(complaint.createdAt)}
          </p>
        </div>
      </div>
      <p className="mt-3 text-sm">{complaint.description}</p>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="label">Status</label>
          <select className="field w-40" value={status} onChange={(e) => setStatus(e.target.value)}>
            {["Open", "In progress", "Resolved"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="min-w-[220px] flex-1">
          <label className="label">Note for the resident (optional)</label>
          <input className="field" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <button onClick={save} className="btn">Update</button>
      </div>
    </div>
  );
}
