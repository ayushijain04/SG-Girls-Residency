import { useState } from "react";
import { api } from "../api.js";

export default function EnquiryForm({ roomId, roomName }) {
  const [form, setForm] = useState({ name: "", phone: "", email: "", message: "" });
  const [status, setStatus] = useState({ type: "idle", text: "" });

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setStatus({ type: "loading", text: "" });
    try {
      const res = await api.sendEnquiry({ ...form, room: roomId });
      setStatus({ type: "success", text: res.message });
      setForm({ name: "", phone: "", email: "", message: "" });
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-gray-200 p-5">
      <h3 className="text-xl font-bold">Enquire about {roomName || "this room"}</h3>

      <div>
        <label htmlFor="name" className="label">Your name</label>
        <input id="name" name="name" required className="field" value={form.name} onChange={update} />
      </div>
      <div>
        <label htmlFor="phone" className="label">Phone number</label>
        <input id="phone" name="phone" type="tel" required className="field" value={form.phone} onChange={update} />
      </div>
      <div>
        <label htmlFor="email" className="label">Email (optional)</label>
        <input id="email" name="email" type="email" className="field" value={form.email} onChange={update} />
      </div>
      <div>
        <label htmlFor="message" className="label">Message (optional)</label>
        <textarea id="message" name="message" rows="3" className="field" value={form.message} onChange={update} />
      </div>

      <button className="btn w-full" disabled={status.type === "loading"}>
        {status.type === "loading" ? "Sending..." : "Send enquiry"}
      </button>

      {status.type === "success" && <p role="status" className="text-sm text-plum-dark">{status.text}</p>}
      {status.type === "error" && <p role="alert" className="text-sm text-red-600">{status.text}</p>}
    </form>
  );
}
