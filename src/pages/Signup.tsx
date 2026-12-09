import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Compass, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signup(name, email, password);
      navigate("/dashboard", { replace: true });
    } catch (err: any) {
      setError(err.message || "Could not create your account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-sand-100 flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-10 h-10 rounded-xl bg-secondary-500 flex items-center justify-center mb-3">
            <Compass className="w-5 h-5 text-sand-100" />
          </div>
          <h1 className="font-display text-xl font-semibold text-secondary-800">Create your account</h1>
          <p className="text-sm text-secondary-500 mt-1">Two minutes, then your first itinerary.</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-sand-300 p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 bg-primary-50 border border-primary-200 text-primary-700 text-sm rounded-xl px-3 py-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-sand-100 text-secondary-800 placeholder:text-secondary-400 border border-sand-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-sand-100 text-secondary-800 placeholder:text-secondary-400 border border-sand-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-secondary-600 mb-1.5">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-sand-100 text-secondary-800 placeholder:text-secondary-400 border border-sand-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
              placeholder="At least 8 characters"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-primary-500 hover:bg-primary-600 disabled:opacity-60 text-white font-semibold text-sm py-3 rounded-xl transition-colors"
          >
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="text-center text-sm text-secondary-500 mt-5">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-700">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
