import { useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

interface LoginProps {
  onSwitchToRegister: () => void;
  initialNotice?: string | null;
}

export function Login({ onSwitchToRegister, initialNotice = null }: LoginProps) {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login({ username: username.trim(), password });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.detail || "Unable to sign in.");
      } else {
        setError("Unexpected error while signing in.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="sketch-card auth-notebook">
      <div className="auth-header">
        <p className="auth-kicker">Expense Analyst // Ledger</p>
        <h1 className="auth-title">Sign In</h1>
      </div>

      {initialNotice && <div className="sketch-notice">{initialNotice}</div>}
      {error && <div className="sketch-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="sketch-field">
          <label className="sketch-label" htmlFor="login-username">
            USERNAME
          </label>
          <input
            id="login-username"
            className="sketch-input"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
          />
        </div>

        <div className="sketch-field">
          <label className="sketch-label" htmlFor="login-password">
            PASSWORD
          </label>
          <input
            id="login-password"
            className="sketch-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>

        <button
          type="submit"
          className="sketch-btn sketch-btn-primary"
          style={{ width: "100%", marginTop: "0.5rem" }}
          disabled={loading}
        >
          {loading ? "Signing in..." : "Open Ledger ->"}
        </button>
      </form>

      <div className="auth-footer">
        <span>Need an account?</span>
        <button
          type="button"
          className="sketch-link-btn"
          onClick={onSwitchToRegister}
        >
          Create one
        </button>
      </div>
    </div>
  );
}