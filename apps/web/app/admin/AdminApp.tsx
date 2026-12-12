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
import { Texts } from "./Texts";
import { UserDetail } from "./UserDetail";
import { Users } from "./Users";
import type { Id } from "@repo/backend/convex/_generated/dataModel";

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

const TABS = {
  dashboard: "Dashboard",
  users: "Nutzer:innen",
  texts: "Texte",
  emails: "E-Mails",
  reports: "Meldungen",
} as const;
type Tab = keyof typeof TABS;

function Admin() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [userId, setUserId] = useState<Id<"users"> | null>(null);
  return (
    <main className="admin">
      <header className="admin-head">
        <h1 className="display">{TABS[tab]}</h1>
        <nav className="admin-nav">
          {(Object.keys(TABS) as Tab[]).map((t) => (
            <button key={t} className="link" aria-pressed={tab === t} onClick={() => { setTab(t); setUserId(null); }}>
              {TABS[t]}
            </button>
          ))}
          <button className="link" onClick={() => void authClient.signOut()}>
            Abmelden
          </button>
        </nav>
      </header>
      {tab === "dashboard" ? <Dashboard onReports={() => setTab("reports")} /> : null}
      {tab === "users" ? (
        userId ? <UserDetail userId={userId} onBack={() => setUserId(null)} /> : <Users onOpen={setUserId} />
      ) : null}
      {tab === "texts" ? <Texts mode="app" /> : null}
      {tab === "emails" ? <Texts mode="email" /> : null}
      {tab === "reports" ? <Reports /> : null}
    </main>
  );
}
