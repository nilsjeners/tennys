"use client";

import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { useConvexAuth } from "convex/react";
import { useState } from "react";
import { convex } from "../ConvexClientProvider";
import { Logo } from "../Logo";
import { authClient } from "./auth-client";
import { LoginForm } from "./LoginForm";
import { ForgotForm, ResetForm } from "./PasswordReset";
import { Dashboard } from "./Dashboard";
import { Reports } from "./Reports";

type ResetProps = { resetToken?: string; resetError?: string };

export function AdminApp(props: ResetProps) {
  return (
    // better-auth 1.6.20 / @convex-dev/better-auth 0.12.x type drift, same cast as apps/native
    <ConvexBetterAuthProvider client={convex} authClient={authClient as never}>
      <Gate {...props} />
    </ConvexBetterAuthProvider>
  );
}

function Gate({ resetToken, resetError }: ResetProps) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const [forgot, setForgot] = useState(false);
  const reset = resetToken || resetError;
  if (isAuthenticated && !reset) return <Admin />;
  return (
    <main className="login-wrap">
      <div className="login">
        <div className="login-head">
          <Logo size={44} />
          <div>
            <h1 className="display">Admin</h1>
            <p>Tennys Verwaltung</p>
          </div>
        </div>
        {reset ? (
          <ResetForm token={resetToken} error={resetError} />
        ) : isLoading ? (
          <p>…</p>
        ) : forgot ? (
          <ForgotForm onBack={() => setForgot(false)} />
        ) : (
          <LoginForm onForgot={() => setForgot(true)} />
        )}
      </div>
    </main>
  );
}

function Admin() {
  const [tab, setTab] = useState<"dashboard" | "reports">("dashboard");
  return (
    <main className="admin">
      <header className="admin-head">
        <h1 className="display">{tab === "dashboard" ? "Dashboard" : "Meldungen"}</h1>
        <nav className="admin-nav">
          <button className="link" aria-pressed={tab === "dashboard"} onClick={() => setTab("dashboard")}>
            Dashboard
          </button>
          <button className="link" aria-pressed={tab === "reports"} onClick={() => setTab("reports")}>
            Meldungen
          </button>
          <button className="link" onClick={() => void authClient.signOut()}>
            Abmelden
          </button>
        </nav>
      </header>
      {tab === "dashboard" ? <Dashboard onReports={() => setTab("reports")} /> : <Reports />}
    </main>
  );
}
