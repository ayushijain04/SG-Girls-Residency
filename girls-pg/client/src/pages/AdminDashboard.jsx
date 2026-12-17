import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.jsx";
import { MAX_PHOTOS, PG } from "../config.js";
import Logo from "../components/Logo.jsx";
import ResidentsPanel from "../components/admin/ResidentsPanel.jsx";
import ComplaintsPanel from "../components/admin/ComplaintsPanel.jsx";
import PaymentsPanel from "../components/admin/PaymentsPanel.jsx";

const STATUSES = ["New", "Contacted", "Booked", "Closed"];
const emptyRoom = {
  name: "", sharing: "Double", rent: "", type: "AC", bathroom: "Common",
  totalBeds: 2, availableBeds: 2, description: "",
};

export default function AdminDashboard() {
  const [tab, setTab] = useState("rooms");
  const [rooms, setRooms] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [error, setError] = useState("");
  const { logout } = useAuth();
  const navigate = useNavigate();

  const doLogout = () => { logout(); navigate("/login"); };

  // If the session expired, send the owner back to login
  const handle = (err) => {
    if (err.status === 401 || err.status === 403) return doLogout();
    setError(err.message);
  };

  const loadRooms = () => api.getRooms().then(setRooms).catch(handle);
  const loadEnquiries = () => api.getEnquiries().then(setEnquiries).catch(handle);
  const loadComplaints = () => api.getAllComplaints().then(setComplaints).catch(handle);

  useEffect(() => { loadRooms(); loadEnquiries(); loadComplaints(); }, []);

  const newEnquiries = enquiries.filter((e) => e.status === "New").length;
  const openComplaints = complaints.filter((c) => c.status === "Open").length;

  const tabs = [
    { id: "rooms", label: `Rooms (${rooms.length})` },
    { id: "residents", label: "Residents" },
    { id: "payments", label: "Rent payments" },
    { id: "complaints", label: `Complaints${openComplaints ? ` (${openComplaints} open)` : ""}` },
    { id: "enquiries", label: `Enquiries${newEnquiries ? ` (${newEnquiries} new)` : ""}` },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex items-center justify-between bg-plum px-5 py-3 text-white">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-white px-2 py-1"><Logo className="h-9" alt="" /></span>
          <div className="leading-tight">
            <p className="hidden font-display text-xl font-bold sm:block">{PG.name}</p>
            <h1 className="text-lg font-bold sm:text-xs sm:font-normal sm:text-white/80">Owner dashboard</h1>
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <Link to="/" className="hover:underline">View website</Link>
          <button onClick={doLogout} className="rounded bg-white/15 px-3 py-1.5 hover:bg-white/25">Log out</button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-6">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <TabButton key={t.id} active={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</TabButton>
          ))}
        </div>

        {error && <p role="alert" className="mt-4 text-red-600">{error}</p>}

        {tab === "rooms" && <RoomsPanel rooms={rooms} reload={loadRooms} onError={handle} />}
        {tab === "residents" && <ResidentsPanel rooms={rooms} reloadRooms={loadRooms} onError={handle} />}
        {tab === "payments" && <PaymentsPanel onError={handle} />}
        {tab === "complaints" && <ComplaintsPanel complaints={complaints} reload={loadComplaints} onError={handle} />}
        {tab === "enquiries" && <EnquiriesPanel enquiries={enquiries} reload={loadEnquiries} onError={handle} />}
      </div>
    </div>
  );
}

function TabButton({ active, children, ...props }) {
  return (
    <button
      {...props}
      className={`rounded-lg px-4 py-2 font-medium ${active ? "bg-rose text-white" : "bg-white text-ink hover:bg-blush"}`}
    >
      {children}
    </button>
  );
}

/* ---------- Rooms ---------- */

function RoomsPanel({ rooms, reload, onError }) {
  const [form, setForm] = useState(emptyRoom);
  const [files, setFiles] = useState([]);
  const [fileMsg, setFileMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function pickFiles(e) {
    const chosen = [...e.target.files];
    if (chosen.length > MAX_PHOTOS) {
      setFileMsg(`Choose at most ${MAX_PHOTOS} photos.`);
      setFiles([]);
      e.target.value = "";
      return;
    }
    setFileMsg("");
    setFiles(chosen);
  }

  async function addRoom(e) {
    e.preventDefault();
    if (Number(form.availableBeds) > Number(form.totalBeds)) {
      return onError(new Error("Beds available cannot be more than total beds"));
    }
    setSaving(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => data.append(k, v));
      files.forEach((f) => data.append("images", f));
      await api.createRoom(data);
      setForm(emptyRoom);
      setFiles([]);
      setFileMsg("");
      e.target.reset();
      reload();
    } catch (err) { onError(err); }
    setSaving(false);
  }

  return (
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[320px_1fr]">
      <form onSubmit={addRoom} className="space-y-3 rounded-2xl bg-white p-5">
        <h2 className="text-xl font-bold">Add a new room</h2>
        <Input label="Room name" name="name" value={form.name} onChange={update} required />
        <div className="grid grid-cols-2 gap-3">
          <Select label="Sharing" name="sharing" value={form.sharing} onChange={update} options={["Single", "Double", "Triple"]} />
          <Select label="Room type" name="type" value={form.type} onChange={update} options={["AC", "Non-AC"]} />
          <Input label="Monthly rent (₹)" name="rent" type="number" min="0" value={form.rent} onChange={update} required />
          <Select label="Bathroom" name="bathroom" value={form.bathroom} onChange={update} options={["Attached", "Common"]} />
          <Input label="Total beds" name="totalBeds" type="number" min="1" value={form.totalBeds} onChange={update} required />
          <Input label="Beds available" name="availableBeds" type="number" min="0" value={form.availableBeds} onChange={update} required />
        </div>
        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" name="description" rows="2" className="field" value={form.description} onChange={update} />
        </div>
        <div>
          <label className="label" htmlFor="photos">Photos (up to {MAX_PHOTOS})</label>
          <input id="photos" type="file" accept="image/*" multiple onChange={pickFiles} />
          {fileMsg && <p role="alert" className="mt-1 text-sm text-red-600">{fileMsg}</p>}
          {files.length > 0 && <p className="mt-1 text-xs text-gray-600">{files.length} of {MAX_PHOTOS} selected</p>}
        </div>
        <button className="btn w-full" disabled={saving}>{saving ? "Saving..." : "Add room"}</button>
      </form>

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
        {rooms.map((r) => <RoomRow key={r._id} room={r} reload={reload} onError={onError} />)}
        {rooms.length === 0 && <p className="col-span-full text-gray-600">No rooms yet. Add your first room using the form.</p>}
      </div>
    </div>
  );
}

function RoomRow({ room, reload, onError }) {
  const [editing, setEditing] = useState(false);

  const setBeds = (n) =>
    api.updateRoom(room._id, { availableBeds: n }).then(reload).catch(onError);

  const remove = () => {
    if (confirm(`Delete ${room.name}? Its photos will be removed too.`)) {
      api.deleteRoom(room._id).then(reload).catch(onError);
    }
  };

  const addPhotos = (e) => {
    const chosen = [...e.target.files];
    const allowed = MAX_PHOTOS - room.images.length;
    e.target.value = "";
    if (chosen.length > allowed) {
      return onError(new Error(`${room.name} can take ${allowed} more photo${allowed === 1 ? "" : "s"} (maximum ${MAX_PHOTOS} per room).`));
    }
    const data = new FormData();
    chosen.forEach((f) => data.append("images", f));
    api.addImages(room._id, data).then(reload).catch(onError);
  };

  const removePhoto = (imageId) => api.deleteImage(room._id, imageId).then(reload).catch(onError);

  return (
    <div className="rounded-xl bg-white p-3">
      <div className="flex items-start justify-between gap-1">
        <h3 className="truncate text-sm font-bold">{room.name}</h3>
        <div className="flex shrink-0 gap-2 text-xs">
          <button onClick={() => setEditing(true)} className="font-medium text-plum hover:underline">Edit</button>
          <button onClick={remove} className="text-red-600 hover:underline">Delete</button>
        </div>
      </div>
      <p className="text-xs leading-snug text-gray-600">
        {room.sharing}, {room.type}, {room.bathroom.toLowerCase()} bath
      </p>
      <p className="mt-1 text-sm font-semibold">₹{room.rent.toLocaleString("en-IN")}<span className="text-xs font-normal text-gray-500"> /month</span></p>

      <div className="mt-1.5 flex items-center justify-between text-xs">
        <span>Beds free</span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setBeds(room.availableBeds - 1)}
            disabled={room.availableBeds <= 0}
            aria-label="One bed taken"
            className="h-5 w-5 rounded border border-gray-300 leading-none disabled:opacity-40"
          >−</button>
          <span className="w-8 text-center font-medium">{room.availableBeds}/{room.totalBeds}</span>
          <button
            onClick={() => setBeds(room.availableBeds + 1)}
            disabled={room.availableBeds >= room.totalBeds}
            aria-label="One bed freed"
            className="h-5 w-5 rounded border border-gray-300 leading-none disabled:opacity-40"
          >+</button>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {room.images.map((img) => (
          <div key={img._id} className="relative">
            <img src={img.url} alt="" className="h-8 w-10 rounded object-cover" />
            <button
              onClick={() => removePhoto(img._id)}
              aria-label="Delete photo"
              className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-red-600 text-[9px] leading-none text-white"
            >
              ✕
            </button>
          </div>
        ))}
        {room.images.length < MAX_PHOTOS && (
          <label className="flex h-8 w-10 cursor-pointer items-center justify-center rounded border border-dashed border-plum text-center text-[9px] leading-tight text-plum">
            + Photo
            <input type="file" accept="image/*" multiple className="hidden" onChange={addPhotos} />
          </label>
        )}
      </div>

      {editing && (
        <EditRoomModal
          room={room}
          onClose={() => setEditing(false)}
          onSaved={() => { setEditing(false); reload(); }}
        />
      )}
    </div>
  );
}

function EditRoomModal({ room, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: room.name,
    sharing: room.sharing,
    type: room.type,
    bathroom: room.bathroom,
    rent: room.rent,
    totalBeds: room.totalBeds,
    availableBeds: room.availableBeds,
    description: room.description || "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Close with the Escape key
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function save(e) {
    e.preventDefault();
    setError("");
    if (Number(form.availableBeds) > Number(form.totalBeds)) {
      return setError("Beds available cannot be more than total beds");
    }
    setSaving(true);
    try {
      await api.updateRoom(room._id, form);
      onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-label={`Edit ${room.name}`}
        onClick={(e) => e.stopPropagation()}
        onSubmit={save}
        className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl bg-white p-5"
      >
        <h2 className="text-xl font-bold">Edit {room.name}</h2>
        <Input id="edit-name" label="Room name" name="name" value={form.name} onChange={update} required />
        <div className="grid grid-cols-2 gap-3">
          <Select id="edit-sharing" label="Sharing" name="sharing" value={form.sharing} onChange={update} options={["Single", "Double", "Triple"]} />
          <Select id="edit-type" label="Room type" name="type" value={form.type} onChange={update} options={["AC", "Non-AC"]} />
          <Input id="edit-rent" label="Monthly rent (₹)" name="rent" type="number" min="0" value={form.rent} onChange={update} required />
          <Select id="edit-bathroom" label="Bathroom" name="bathroom" value={form.bathroom} onChange={update} options={["Attached", "Common"]} />
          <Input id="edit-total" label="Total beds" name="totalBeds" type="number" min="1" value={form.totalBeds} onChange={update} required />
          <Input id="edit-avail" label="Beds available" name="availableBeds" type="number" min="0" value={form.availableBeds} onChange={update} required />
        </div>
        <div>
          <label className="label" htmlFor="edit-description">Description</label>
          <textarea id="edit-description" name="description" rows="3" className="field" value={form.description} onChange={update} />
        </div>
        <p className="text-xs text-gray-500">Add or delete photos directly on the room card.</p>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
          <button className="btn" disabled={saving}>{saving ? "Saving..." : "Save changes"}</button>
        </div>
      </form>
    </div>
  );
}

/* ---------- Enquiries ---------- */

function EnquiriesPanel({ enquiries, reload, onError }) {
  const setStatus = (id, status) => api.updateEnquiry(id, status).then(reload).catch(onError);
  const remove = (id) => {
    if (confirm("Delete this enquiry?")) api.deleteEnquiry(id).then(reload).catch(onError);
  };

  if (enquiries.length === 0) return <p className="mt-6 text-gray-600">No enquiries yet.</p>;

  return (
    <div className="mt-6 space-y-3">
      {enquiries.map((q) => (
        <div key={q._id} className="rounded-2xl bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-bold">{q.name}</h3>
              <p className="text-sm">
                <a href={`tel:${q.phone}`} className="text-rose hover:underline">{q.phone}</a>
                {q.email && <span className="text-gray-600"> / {q.email}</span>}
              </p>
              <p className="mt-1 text-sm text-gray-600">
                {q.room ? `${q.room.name} (${q.room.sharing}, ₹${q.room.rent})` : "General enquiry"} on{" "}
                {new Date(q.createdAt).toLocaleDateString("en-IN")}
              </p>
              {q.message && <p className="mt-2 text-sm">{q.message}</p>}
            </div>
            <div className="flex items-center gap-3">
              <select
                aria-label="Enquiry status"
                className="field w-36"
                value={q.status}
                onChange={(e) => setStatus(q._id, e.target.value)}
              >
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <button onClick={() => remove(q._id)} className="text-sm text-red-600 hover:underline">Delete</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Small form helpers ---------- */

export function Input({ label, name, id, ...props }) {
  const fieldId = id || name;
  return (
    <div>
      <label className="label" htmlFor={fieldId}>{label}</label>
      <input id={fieldId} name={name} className="field" {...props} />
    </div>
  );
}

export function Select({ label, name, id, options, ...props }) {
  const fieldId = id || name;
  return (
    <div>
      <label className="label" htmlFor={fieldId}>{label}</label>
      <select id={fieldId} name={name} className="field" {...props}>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </div>
  );
}
