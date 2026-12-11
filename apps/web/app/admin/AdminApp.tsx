"use client";

import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { useConvexAuth } from "convex/react";
import { convex } from "../ConvexClientProvider";
import { Logo } from "../Logo";
import { authClient } from "./auth-client";
import { LoginForm } from "./LoginForm";
import { Reports } from "./Reports";

export function AdminApp() {
  return (
    // better-auth 1.6.20 / @convex-dev/better-auth 0.12.x type drift, same cast as apps/native
    <ConvexBetterAuthProvider client={convex} authClient={authClient as never}>
      <Gate />
    </ConvexBetterAuthProvider>
  );
}

function Gate() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  if (isAuthenticated) return <Reports />;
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
        {isLoading ? <p>…</p> : <LoginForm />}
      </div>
    </main>
  );
}
