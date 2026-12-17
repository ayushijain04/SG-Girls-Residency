import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import Brand from "../components/Brand.jsx";
import { useAuth, homeFor } from "../AuthContext.jsx";
import PasswordInput from "../components/PasswordInput.jsx";

const CHANNELS = [
  { value: "email", title: "Email", text: "Get a code in your inbox" },
  { value: "whatsapp", title: "WhatsApp", text: "Get a code on WhatsApp" },
];

export default function Signup() {
  const [step, setStep] = useState("details"); // details -> code
  const [form, setForm] = useState({ name: "", phone: "", email: "", password: "", confirm: "", channel: "email" });
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const { login } = useAuth();
  const navigate = useNavigate();

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Countdown before a new code can be requested
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode(e) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) return setError("The two passwords do not match");
    setLoading(true);
    try {
      const { confirm, ...data } = form;
      const res = await api.registerStart(data);
      setSentTo(res.sentTo);
      setStep("code");
      setCode("");
      setCooldown(60);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  async function verify(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const { token, user } = await api.registerVerify({ email: form.email, code });
      login(token, user);
      navigate(homeFor(user));
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  async function resend() {
    setError("");
    setInfo("");
    try {
      await api.registerResend({ email: form.email });
      setInfo("A new code has been sent.");
      setCooldown(60);
    } catch (err) {
      setError(err.message);
    }
  }

  const channelName = form.channel === "whatsapp" ? "WhatsApp" : "email";

  if (step === "code") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-blush px-5 py-12">
        <form onSubmit={verify} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6">
          <Link to="/" className="flex justify-center"><Brand size="h-12" /></Link>
        <h1 className="text-2xl font-bold text-plum">Enter your code</h1>
          <p className="text-sm text-gray-600">
            We sent a 6-digit code by {channelName} to <strong>{sentTo}</strong>. It is valid for 10 minutes.
          </p>
          <div>
            <label htmlFor="code" className="label">Verification code</label>
            <input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoFocus
              className="field text-center text-2xl tracking-[0.5em]"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          {info && <p role="status" className="text-sm text-plum-dark">{info}</p>}
          <button className="btn w-full" disabled={loading || code.length !== 6}>
            {loading ? "Checking..." : "Verify and create account"}
          </button>
          <div className="flex items-center justify-between text-sm">
            <button type="button" onClick={resend} disabled={cooldown > 0} className="font-medium text-rose hover:underline disabled:text-gray-400 disabled:no-underline">
              {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
            </button>
            <button type="button" onClick={() => { setStep("details"); setError(""); setInfo(""); }} className="text-gray-600 hover:underline">
              Change details
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-blush px-5 py-12">
      <form onSubmit={sendCode} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6">
        <Link to="/" className="flex justify-center"><Brand size="h-12" /></Link>
        <h1 className="text-2xl font-bold text-plum">Create your account</h1>
        <p className="text-sm text-gray-600">
          For girls staying at the PG. After you sign up, the owner assigns your room and rent, and then you can pay rent and raise complaints here.
        </p>
        <div>
          <label htmlFor="name" className="label">Full name</label>
          <input id="name" name="name" required autoComplete="name" className="field" value={form.name} onChange={update} />
        </div>
        <div>
          <label htmlFor="phone" className="label">Mobile number</label>
          <input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="10-digit WhatsApp number" className="field" value={form.phone} onChange={update} />
          <p className="mt-1 text-xs text-gray-500">Use your WhatsApp number. Rent reminders are sent to it on WhatsApp.</p>
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="field" value={form.email} onChange={update} />
        </div>
        <div>
          <label htmlFor="password" className="label">Password (at least 8 characters)</label>
          <PasswordInput id="password" name="password" minLength={8} required autoComplete="new-password" value={form.password} onChange={update} />
        </div>
        <div>
          <label htmlFor="confirm" className="label">Confirm password</label>
          <PasswordInput id="confirm" name="confirm" required autoComplete="new-password" value={form.confirm} onChange={update} />
        </div>

        <fieldset>
          <legend className="label">Send my verification code by</legend>
          <div className="grid grid-cols-2 gap-3">
            {CHANNELS.map((c) => (
              <label
                key={c.value}
                className={`cursor-pointer rounded-lg border p-3 text-sm ${form.channel === c.value ? "border-rose bg-blush" : "border-gray-300"}`}
              >
                <input type="radio" name="channel" value={c.value} checked={form.channel === c.value} onChange={update} className="sr-only" />
                <span className="block font-medium">{c.title}</span>
                <span className="block text-xs text-gray-600">{c.text}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button className="btn w-full" disabled={loading}>{loading ? "Sending code..." : "Send verification code"}</button>
        <p className="text-center text-sm">
          Already have an account? <Link to="/login" className="font-medium text-rose hover:underline">Log in</Link>
        </p>
      </form>
    </div>
  );
}
