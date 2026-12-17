import { useEffect, useState } from "react";
import { api } from "../api.js";
import { fmtDate, fmtMonth, rupees, daysUntil, dueText } from "../utils.js";

const CATEGORIES = ["Water", "Electricity", "Wi-Fi", "Food", "Cleaning", "Security", "Room maintenance", "Other"];

function loadRazorpay() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => reject(new Error("Could not open the payment window. Check your internet connection."));
    document.body.appendChild(s);
  });
}

export default function ResidentDashboard() {
  const [tab, setTab] = useState("rent");
  const [me, setMe] = useState(null);
  const [payments, setPayments] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState("");

  const loadAll = () => {
    api.me().then(setMe).catch((e) => setError(e.message));
    api.myPayments().then(setPayments).catch(() => {});
    api.myComplaints().then(setComplaints).catch(() => {});
    api.myNotifications().then(setNotifications).catch(() => {});
  };
  useEffect(loadAll, []);

  const unread = notifications.filter((n) => !n.read).length;

  async function openNotifications() {
    setTab("notifications");
    if (unread > 0) {
      await api.readAllNotifications().catch(() => {});
      // keep the "new" highlight for this visit, refresh the badge on next load
      setNotifications((list) => list.map((n) => ({ ...n, wasNew: !n.read, read: true })));
    }
  }

  if (!me) return <p className="p-10">{error || "Loading..."}</p>;

  const tabs = [
    { id: "rent", label: "Rent", onClick: () => setTab("rent") },
    { id: "complaints", label: "Complaints", onClick: () => setTab("complaints") },
    { id: "notifications", label: `Notifications${unread ? ` (${unread})` : ""}`, onClick: openNotifications },
  ];

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <h1 className="text-3xl font-bold text-plum">Hello, {me.name.split(" ")[0]}</h1>

      {me.room ? (
        <p className="mt-2 text-gray-700">
          {me.room.name} ({me.room.sharing} sharing, {me.room.type}). Rent {rupees(me.monthlyRent)} per month, due on day {me.dueDay} of each month.
        </p>
      ) : (
        <p className="mt-4 rounded-2xl bg-blush p-5 text-plum-dark">
          Your account is created. The owner will assign your room and rent soon. Once that is done, your rent
          details will appear here and you can raise complaints.
        </p>
      )}

      {me.phone && (
        <p className="mt-2 text-sm text-gray-600">Rent reminders are sent to {me.phone} on WhatsApp and to your dashboard.</p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={t.onClick}
            className={`rounded-lg px-4 py-2 font-medium ${tab === t.id ? "bg-rose text-white" : "bg-gray-100 hover:bg-blush"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "rent" && <RentTab payments={payments} reload={loadAll} me={me} />}
      {tab === "complaints" && <ComplaintsTab complaints={complaints} reload={loadAll} canRaise={Boolean(me.room)} />}
      {tab === "notifications" && <NotificationsTab items={notifications} />}
    </div>
  );
}

/* ---------- Rent ---------- */

function RentTab({ payments, reload, me }) {
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });

  const pending = payments.filter((p) => p.status === "Pending").sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  const next = pending[0];

  async function pay(p) {
    setMessage({ type: "", text: "" });
    setBusyId(p._id);
    try {
      const order = await api.createOrder(p._id);
      await loadRazorpay();

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "PG rent",
        description: `Rent for ${fmtMonth(p.month)}`,
        prefill: { name: me.name, email: me.email, contact: me.phone },
        theme: { color: "#5a2d5f" },
        handler: async (response) => {
          try {
            await api.verifyPayment(p._id, response);
            setMessage({ type: "success", text: "Payment received. Thank you!" });
            reload();
          } catch (err) {
            setMessage({ type: "error", text: err.message });
          }
          setBusyId(null);
        },
        modal: { ondismiss: () => setBusyId(null) },
      });
      rzp.open();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
      setBusyId(null);
    }
  }

  if (payments.length === 0) {
    return (
      <p className="mt-6 text-gray-600">
        No rent is due yet. Your rent will appear here a week before its due date, and we will remind you as it gets closer.
      </p>
    );
  }

  return (
    <div className="mt-6">
      {next && (
        <div className={`rounded-2xl p-5 ${daysUntil(next.dueDate) < 0 ? "bg-red-50" : "bg-sage"}`}>
          <p className="text-sm text-gray-700">Next rent</p>
          <p className="mt-1 text-2xl font-bold">{rupees(next.amount)}</p>
          <p className={`font-medium ${daysUntil(next.dueDate) < 0 ? "text-red-700" : "text-plum-dark"}`}>
            {fmtMonth(next.month)}: {dueText(next.dueDate)} ({fmtDate(next.dueDate)})
          </p>
          <button onClick={() => pay(next)} disabled={busyId === next._id} className="btn mt-4">
            {busyId === next._id ? "Opening payment..." : `Pay ${rupees(next.amount)} now`}
          </button>
        </div>
      )}
      {!next && <p className="rounded-2xl bg-sage p-5 font-medium text-plum-dark">All your rent is paid. Thank you!</p>}

      {message.text && (
        <p role={message.type === "error" ? "alert" : "status"} className={`mt-4 text-sm ${message.type === "error" ? "text-red-600" : "text-plum-dark"}`}>
          {message.text}
        </p>
      )}

      <h2 className="mt-8 text-xl font-bold">Rent history</h2>
      <div className="mt-3 space-y-2">
        {payments.map((p) => (
          <div key={p._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 p-4">
            <div>
              <p className="font-medium">{fmtMonth(p.month)}</p>
              <p className="text-sm text-gray-600">
                {p.status === "Paid" ? `Paid on ${fmtDate(p.paidOn)}` : `Due ${fmtDate(p.dueDate)}`}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <p className="font-semibold">{rupees(p.amount)}</p>
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${p.status === "Paid" ? "bg-sage text-plum-dark" : daysUntil(p.dueDate) < 0 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>
                {p.status === "Paid" ? "Paid" : daysUntil(p.dueDate) < 0 ? "Overdue" : "Pending"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Complaints ---------- */

const STATUS_STYLE = {
  Open: "bg-red-50 text-red-700",
  "In progress": "bg-amber-50 text-amber-800",
  Resolved: "bg-sage text-plum-dark",
};

function ComplaintsTab({ complaints, reload, canRaise }) {
  const [form, setForm] = useState({ category: "Water", description: "" });
  const [status, setStatus] = useState({ type: "", text: "" });
  const [sending, setSending] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setSending(true);
    setStatus({ type: "", text: "" });
    try {
      await api.createComplaint(form);
      setForm({ category: "Water", description: "" });
      setStatus({ type: "success", text: "Complaint sent to the owner." });
      reload();
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    }
    setSending(false);
  }

  return (
    <div className="mt-6">
      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-gray-200 p-5">
        <h2 className="text-xl font-bold">Raise a complaint</h2>
        {!canRaise && <p className="text-sm text-gray-600">You can raise complaints once the owner assigns your room.</p>}
        <div>
          <label htmlFor="category" className="label">What is it about?</label>
          <select id="category" className="field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="desc" className="label">Describe the problem</label>
          <textarea id="desc" rows="3" required maxLength={1000} className="field" value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <button className="btn" disabled={sending || !canRaise}>{sending ? "Sending..." : "Send complaint"}</button>
        {status.text && (
          <p role={status.type === "error" ? "alert" : "status"} className={`text-sm ${status.type === "error" ? "text-red-600" : "text-plum-dark"}`}>
            {status.text}
          </p>
        )}
      </form>

      <h2 className="mt-8 text-xl font-bold">Your complaints</h2>
      <div className="mt-3 space-y-3">
        {complaints.map((c) => (
          <div key={c._id} className="rounded-xl border border-gray-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{c.category}</p>
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLE[c.status]}`}>{c.status}</span>
            </div>
            <p className="mt-1 text-sm">{c.description}</p>
            <p className="mt-1 text-xs text-gray-500">Sent on {fmtDate(c.createdAt)}</p>
            {c.adminNote && <p className="mt-2 rounded-lg bg-blush p-2 text-sm">Owner: {c.adminNote}</p>}
          </div>
        ))}
        {complaints.length === 0 && <p className="text-gray-600">You have not raised any complaints.</p>}
      </div>
    </div>
  );
}

/* ---------- Notifications ---------- */

function NotificationsTab({ items }) {
  if (items.length === 0) return <p className="mt-6 text-gray-600">No notifications yet.</p>;
  return (
    <div className="mt-6 space-y-3">
      {items.map((n) => (
        <div
          key={n._id}
          className={`rounded-xl border p-4 ${n.wasNew || !n.read ? "border-rose bg-blush" : "border-gray-200"} ${n.type === "overdue" ? "border-red-300" : ""}`}
        >
          <p className="font-medium">{n.title}</p>
          <p className="mt-1 text-sm">{n.message}</p>
          <p className="mt-1 text-xs text-gray-500">{fmtDate(n.createdAt)}</p>
        </div>
      ))}
    </div>
  );
}
