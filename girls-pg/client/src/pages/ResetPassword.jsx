import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import Brand from "../components/Brand.jsx";
import PasswordInput from "../components/PasswordInput.jsx";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token");

  const [form, setForm] = useState({ password: "", confirm: "" });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) return setError("The two passwords do not match");
    setLoading(true);
    try {
      await api.resetPassword({ token, password: form.password });
      setDone(true);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-blush px-5 py-12">
      <div className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6">
        <Link to="/" className="flex justify-center"><Brand size="h-12" /></Link>
        <h1 className="text-2xl font-bold text-plum">Choose a new password</h1>

        {!token ? (
          <>
            <p role="alert" className="text-sm text-red-600">This reset link is not complete. Please use the link from your email, or ask for a new one.</p>
            <Link to="/forgot-password" className="btn w-full">Get a new link</Link>
          </>
        ) : done ? (
          <>
            <p role="status" className="text-sm text-gray-700">Your password has been changed. You can log in now.</p>
            <Link to="/login" className="btn w-full">Log in</Link>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="password" className="label">New password (at least 8 characters)</label>
              <PasswordInput id="password" minLength={8} required autoComplete="new-password" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div>
              <label htmlFor="confirm" className="label">Confirm new password</label>
              <PasswordInput id="confirm" required autoComplete="new-password" value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
            </div>
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error} {error.includes("expired") && <Link to="/forgot-password" className="underline">Get a new link</Link>}
              </p>
            )}
            <button className="btn w-full" disabled={loading}>{loading ? "Saving..." : "Change password"}</button>
          </form>
        )}
      </div>
    </div>
  );
}
