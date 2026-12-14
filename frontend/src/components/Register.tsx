import { useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import { registerUser } from "../api/auth";

interface RegisterProps {
  onRegistered: (username: string) => void;
  onSwitchToLogin: () => void;
}

export function Register({ onRegistered, onSwitchToLogin }: RegisterProps) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await registerUser({
        username: username.trim(),
        email: email.trim(),
        password,
      });
      onRegistered(username.trim());
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;
        setError(
          typeof detail === "string"
            ? detail
            : "Registration failed. Check your details."
        );
      } else {
        setError("Unexpected error during registration.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="sketch-card auth-notebook">
      <div className="auth-header">
        <p className="auth-kicker">Expense Analyst // New Entry</p>
        <h1 className="auth-title">Create Account</h1>
      </div>

      {error && <div className="sketch-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="sketch-field">
          <label className="sketch-label" htmlFor="reg-username">
            USERNAME
          </label>
          <input
            id="reg-username"
            className="sketch-input"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
          />
        </div>

        <div className="sketch-field">
          <label className="sketch-label" htmlFor="reg-email">
            EMAIL
          </label>
          <input
            id="reg-email"
            className="sketch-input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>

        <div className="sketch-field">
          <label className="sketch-label" htmlFor="reg-password">
            PASSWORD
          </label>
          <input
            id="reg-password"
            className="sketch-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
          />
        </div>

        <button
          type="submit"
          className="sketch-btn sketch-btn-primary"
          style={{ width: "100%", marginTop: "0.5rem" }}
          disabled={loading}
        >
          {loading ? "Creating..." : "Create Account ->"}
        </button>
      </form>

      <div className="auth-footer">
        <span>Already have a ledger?</span>
        <button
          type="button"
          className="sketch-link-btn"
          onClick={onSwitchToLogin}
        >
          Sign in
        </button>
      </div>
    </div>
  );
}