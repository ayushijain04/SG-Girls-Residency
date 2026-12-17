import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import Brand from "../components/Brand.jsx";
import { useAuth, homeFor } from "../AuthContext.jsx";
import PasswordInput from "../components/PasswordInput.jsx";

export default function Login() {
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { token, user } = await api.login(form);
      login(token, user);
      navigate(homeFor(user));
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-blush px-5 py-12">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6">
        <Link to="/" className="flex justify-center"><Brand size="h-12" /></Link>
        <h1 className="text-2xl font-bold text-plum">Log in</h1>
        <p className="text-sm text-gray-600">For residents and the PG owner.</p>
        <div>
          <label htmlFor="identifier" className="label">Email or mobile number</label>
          <input id="identifier" required autoComplete="username" className="field" value={form.identifier}
            onChange={(e) => setForm({ ...form, identifier: e.target.value })} />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="label">Password</label>
            <Link to="/forgot-password" className="mb-1 text-sm font-medium text-rose hover:underline">Forgot password?</Link>
          </div>
          <PasswordInput id="password" required autoComplete="current-password" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button className="btn w-full" disabled={loading}>{loading ? "Logging in..." : "Log in"}</button>
        <p className="text-center text-sm">
          Staying with us and new here? <Link to="/signup" className="font-medium text-rose hover:underline">Create an account</Link>
        </p>
      </form>
    </div>
  );
}
