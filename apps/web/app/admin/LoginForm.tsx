"use client";

import { useState } from "react";
import { authClient } from "./auth-client";

// Email + password only: social sign-in would redirect to the Convex site host,
// not back to this admin page. Access is checked server-side (users.roles "admin").
export function LoginForm({ onForgot }: { onForgot: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const { error } = await authClient.signIn.email({ email: email.trim(), password });
        if (error) setError("Anmeldung fehlgeschlagen. E-Mail oder Passwort falsch.");
        setBusy(false);
      }}
    >
      <label className="field">
        <span className="label">E-Mail</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
      </label>
      <label className="field">
        <span className="label">Passwort</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
      </label>
      <button className="btn" type="submit" disabled={busy || !email.trim() || !password}>
        Anmelden
      </button>
      {error && <p className="error" role="alert">{error}</p>}
      <p>
        <button type="button" className="link" onClick={onForgot}>
          Passwort vergessen?
        </button>
      </p>
    </form>
  );
}
