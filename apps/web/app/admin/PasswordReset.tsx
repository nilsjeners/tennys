"use client";

import { useState } from "react";
import { authClient } from "./auth-client";

// Same Better Auth reset flow as the app; the email link lands on /admin?token=…
// (origin must be in trustedOrigins, convex/auth.ts).
export function ForgotForm({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  if (sent) {
    return (
      <>
        <p>Falls ein Konto mit dieser E-Mail existiert, ist ein Link zum Zurücksetzen unterwegs (1 Stunde gültig).</p>
        <button type="button" className="link" onClick={onBack}>
          Zurück zur Anmeldung
        </button>
      </>
    );
  }
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        // Always "sent": don't reveal whether the address has an account.
        await authClient.requestPasswordReset({ email: email.trim(), redirectTo: `${window.location.origin}/admin` }).catch(() => {});
        setBusy(false);
        setSent(true);
      }}
    >
      <label className="field">
        <span className="label">E-Mail</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
      </label>
      <button className="btn" type="submit" disabled={busy || !email.trim()}>
        Link senden
      </button>
      <p>
        <button type="button" className="link" onClick={onBack}>
          Zurück zur Anmeldung
        </button>
      </p>
    </form>
  );
}

export function ResetForm({ token, error }: { token?: string; error?: string }) {
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(error ? "Der Link ist abgelaufen oder ungültig. Fordere einen neuen an." : null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (done || !token) {
    return (
      <>
        <p role="status">{done ? "Passwort geändert. Du kannst dich jetzt anmelden." : msg}</p>
        <a className="link" href="/admin">
          Zur Anmeldung
        </a>
      </>
    );
  }
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMsg(null);
        const { error } = await authClient.resetPassword({ newPassword: password, token });
        setBusy(false);
        if (error) setMsg("Zurücksetzen fehlgeschlagen. Der Link ist evtl. abgelaufen.");
        else setDone(true);
      }}
    >
      <label className="field">
        <span className="label">Neues Passwort (mind. 8 Zeichen)</span>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required />
      </label>
      <button className="btn" type="submit" disabled={busy || password.length < 8}>
        Passwort speichern
      </button>
      {msg && <p className="error" role="alert">{msg}</p>}
    </form>
  );
}
