import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import Brand from "../components/Brand.jsx";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.forgotPassword(email);
      setMessage(res.message);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-blush px-5 py-12">
      <div className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6">
        <Link to="/" className="flex justify-center"><Brand size="h-12" /></Link>
        <h1 className="text-2xl font-bold text-plum">Forgot your password?</h1>

        {message ? (
          <>
            <p role="status" className="text-sm text-gray-700">{message}</p>
            <p className="text-sm text-gray-600">Check your spam folder if you do not see it in a few minutes.</p>
            <Link to="/login" className="btn w-full">Back to log in</Link>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-gray-600">Enter the email you signed up with and we will send you a link to choose a new password.</p>
            <div>
              <label htmlFor="email" className="label">Email</label>
              <input id="email" type="email" required autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <button className="btn w-full" disabled={loading}>{loading ? "Sending..." : "Send reset link"}</button>
            <p className="text-center text-sm">
              <Link to="/login" className="font-medium text-rose hover:underline">Back to log in</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
