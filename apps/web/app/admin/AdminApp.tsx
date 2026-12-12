"use client";

import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { useConvexAuth } from "convex/react";
import { useState } from "react";
import { convex } from "../ConvexClientProvider";
import { Logo } from "../Logo";
import { authClient } from "./auth-client";
import { LoginForm } from "./LoginForm";
import { ForgotForm, ResetForm } from "./PasswordReset";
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
  if (isAuthenticated && !reset) return <Reports />;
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
