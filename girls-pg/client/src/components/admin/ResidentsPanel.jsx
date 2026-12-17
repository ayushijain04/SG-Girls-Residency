import { useEffect, useState } from "react";
import { api } from "../../api.js";
import { fmtDate } from "../../utils.js";

export default function ResidentsPanel({ rooms, reloadRooms, onError }) {
  const [residents, setResidents] = useState([]);

  const load = () => api.getResidents().then(setResidents).catch(onError);
  useEffect(() => { load(); }, []);

  const reloadAll = async () => { await load(); await reloadRooms(); };

  const waiting = residents.filter((r) => r.isActive && !r.room);

  return (
    <div className="mt-6 space-y-4">
      <p className="max-w-prose text-sm text-gray-700">
        Girls sign up on the website. Here you assign each of them a room, her monthly rent and the day of the month
        rent is due. Free beds in the rooms update automatically, and she starts getting due date reminders.
      </p>
      {waiting.length > 0 && (
        <p className="rounded-lg bg-blush p-3 text-sm text-plum-dark">
          {waiting.length} new sign-up{waiting.length > 1 ? "s are" : " is"} waiting for a room.
        </p>
      )}
      {residents.map((r) => (
        <ResidentRow key={r._id} resident={r} rooms={rooms} reloadAll={reloadAll} onError={onError} />
      ))}
      {residents.length === 0 && <p className="text-gray-600">No residents have signed up yet.</p>}
    </div>
  );
}

function ResidentRow({ resident, rooms, reloadAll, onError }) {
  const [roomId, setRoomId] = useState(resident.room?._id || "");
  const [rent, setRent] = useState(resident.monthlyRent || "");
  const [dueDay, setDueDay] = useState(resident.dueDay || 5);
  const [saving, setSaving] = useState(false);

  const options = rooms.filter((r) => r.availableBeds > 0 || r._id === resident.room?._id);

  const pickRoom = (id) => {
    setRoomId(id);
    const room = rooms.find((r) => r._id === id);
    if (room && !rent) setRent(room.rent); // suggest the room's rent
  };

  async function save() {
    setSaving(true);
    try {
      await api.updateResident(resident._id, { roomId, monthlyRent: rent, dueDay });
      await reloadAll();
    } catch (err) { onError(err); }
    setSaving(false);
  }

  async function moveOut() {
    if (!confirm(`Mark ${resident.name} as moved out? Her bed will be freed and rent reminders will stop.`)) return;
    try {
      await api.updateResident(resident._id, { isActive: false });
      await reloadAll();
    } catch (err) { onError(err); }
  }

  return (
    <div className={`rounded-2xl bg-white p-5 ${resident.isActive ? "" : "opacity-60"}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold">
            {resident.name}
            {!resident.isActive && <span className="ml-2 text-sm font-normal text-gray-500">(moved out)</span>}
          </h3>
          <p className="text-sm text-gray-600">
            <a href={`tel:${resident.phone}`} className="text-rose hover:underline">{resident.phone}</a> / {resident.email}
          </p>
          <p className="text-xs text-gray-500">Signed up on {fmtDate(resident.createdAt)}</p>
        </div>
        {resident.isActive && resident.room && (
          <button onClick={moveOut} className="text-sm text-red-600 hover:underline">Mark as moved out</button>
        )}
      </div>

      {resident.isActive && (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="label">Room</label>
            <select className="field w-56" value={roomId} onChange={(e) => pickRoom(e.target.value)}>
              <option value="">Not assigned</option>
              {options.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name} ({r.sharing}, {r.availableBeds} free)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Monthly rent (₹)</label>
            <input type="number" min="0" className="field w-32" value={rent} onChange={(e) => setRent(e.target.value)} />
          </div>
          <div>
            <label className="label">Due day (1 to 28)</label>
            <input type="number" min="1" max="28" className="field w-28" value={dueDay} onChange={(e) => setDueDay(e.target.value)} />
          </div>
          <button onClick={save} className="btn" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
        </div>
      )}
    </div>
  );
}
