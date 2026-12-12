import { convexClient, crossDomainClient } from "@convex-dev/better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

// Same setup as the Expo web build (apps/native/src/lib/auth-client.ts).
// The auth routes live on the deployment's .site host; derived from the .cloud
// URL so Vercel needs no extra env var.
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_CONVEX_URL!.replace(/\.convex\.cloud\/?$/, ".convex.site"),
  plugins: [convexClient(), crossDomainClient()],
});
