import { v } from "convex/values";
import { authComponent, IOS_BUNDLE_ID } from "./auth";
import { internalAction, internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { avatarUrl } from "./lib/avatar";

// Better Auth user shape we rely on (id + email). Cast keeps us decoupled from
// the component's full type surface. `name`/`image` come from the social
// provider (e.g. Google) when the account was created via social sign-in.
type AuthUser = { _id: string; email: string; name?: string; image?: string | null };

async function authUser(ctx: QueryCtx | MutationCtx): Promise<AuthUser | null> {
  try {
    return (await authComponent.getAuthUser(ctx)) as AuthUser | null;
  } catch {
    return null;
  }
}

async function appUserFor(ctx: QueryCtx | MutationCtx, au: AuthUser): Promise<Doc<"users"> | null> {
  return ctx.db
    .query("users")
    .withIndex("by_authId", (q) => q.eq("authId", au._id))
    .unique();
}

export async function currentProfile(
  ctx: QueryCtx | MutationCtx
): Promise<{ user: Doc<"users">; profile: Doc<"playerProfiles"> } | null> {
  const au = await authUser(ctx);
  if (!au) return null;
  const user = await appUserFor(ctx, au);
  if (!user) return null;
  const profile = await ctx.db
    .query("playerProfiles")
    .withIndex("by_owner", (q) => q.eq("ownerUserId", user._id))
    .unique();
  if (!profile) return null;
  return { user, profile };
}

// Throws unless the signed-in app user has the "admin" role.
export async function requireAdmin(ctx: QueryCtx | MutationCtx): Promise<Doc<"users">> {
  const au = await authUser(ctx);
  const user = au ? await appUserFor(ctx, au) : null;
  if (!user?.roles.includes("admin")) throw new Error("Nicht berechtigt.");
  return user;
}

// The signed-in account + tennis profile, or null when not signed in / no profile yet.
export const me = query({
  args: {},
  handler: async (ctx) => {
    const au = await authUser(ctx);
    if (!au) return null;
    const user = await appUserFor(ctx, au);
    const profile = user
      ? await ctx.db
          .query("playerProfiles")
          .withIndex("by_owner", (q) => q.eq("ownerUserId", user._id))
          .unique()
      : null;
    return {
      email: au.email,
      // Only useful pre-onboarding (to prefill profile-setup); once a
      // playerProfile exists, displayName/avatarUrl above are authoritative.
      socialName: au.name ?? null,
      socialImage: au.image ?? null,
      hasProfile: !!profile,
      user,
      profile,
      avatarUrl: await avatarUrl(ctx, profile?.avatarStorageId),
    };
  },
});

// Heartbeat: stamp the signed-in user's lastActiveAt and log one dailyActive row
// per day. Called when the app opens or comes to the foreground. No-op when not
// signed in / no app user yet.
export const touchActive = mutation({
  args: {},
  handler: async (ctx) => {
    const au = await authUser(ctx);
    if (!au) return;
    const user = await appUserFor(ctx, au);
    if (!user) return;
    await ctx.db.patch(user._id, { lastActiveAt: Date.now() });
    const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
    const seen = await ctx.db
      .query("dailyActive")
      .withIndex("by_user_day", (q) => q.eq("userId", user._id).eq("day", day))
      .first();
    if (!seen) await ctx.db.insert("dailyActive", { userId: user._id, day });
  },
});

// Persist the app-language choice on the account so it follows the user across
// devices and so server-rendered push notifications use the right language.
// `undefined` means "follow the device language". No-op when signed out — the
// client keeps its own local copy for the pre-auth screens.
export const setLanguage = mutation({
  args: { language: v.optional(v.union(v.literal("de"), v.literal("en"))) },
  handler: async (ctx, args) => {
    const au = await authUser(ctx);
    if (!au) return;
    const user = await appUserFor(ctx, au);
    if (!user) return;
    await ctx.db.patch(user._id, { language: args.language });
  },
});

// Create (or return) the app user + tennis profile for the signed-in account.
// Called after Better Auth sign-up completes (profile-setup screen).
// Frictionless onboarding (PRD): display name is the ONLY required field —
// no username/handle, no skill level.
export const createProfile = mutation({
  args: {
    displayName: v.string(),
  },
  handler: async (ctx, args) => {
    const au = await authUser(ctx);
    if (!au) throw new Error("Nicht angemeldet.");

    let user = await appUserFor(ctx, au);
    let userId: Id<"users">;
    if (user) {
      userId = user._id;
    } else {
      userId = await ctx.db.insert("users", {
        email: au.email,
        authProvider: "password",
        roles: ["player"],
        authId: au._id,
      });
    }

    const existing = await ctx.db
      .query("playerProfiles")
      .withIndex("by_owner", (q) => q.eq("ownerUserId", userId))
      .unique();
    if (existing) return existing._id;

    return ctx.db.insert("playerProfiles", {
      displayName: args.displayName,
      gender: "unspecified",
      handedness: "right",
      ownerUserId: userId,
      ratingSingles: 1000,
      ratingDoubles: 1000,
    });
  },
});

// Edit the signed-in user's tennis profile — display name only (PRD).
export const updateProfile = mutation({
  args: {
    displayName: v.string(),
  },
  handler: async (ctx, args) => {
    const me = await currentProfile(ctx);
    if (!me) throw new Error("Kein Profil — bitte zuerst anmelden.");
    const name = args.displayName.trim();
    if (!name) throw new Error("Bitte einen Anzeigenamen eingeben.");
    await ctx.db.patch(me.profile._id, { displayName: name });
    return me.profile._id;
  },
});

// GDPR account deletion: anonymize the tennis profile (name, photo, handle,
// city), flag it as deleted so it disappears from all lists/searches/setups,
// detach it from the user, drop pending friend requests + notifications, and
// delete the app user row. Match history stays intact and renders as
// "Gelöschter Spieler". The Better Auth identity (user, sessions, accounts) is
// deleted too, and Sign in with Apple tokens are revoked (Guideline 5.1.1(v)).
// appleAuthorizationCode: fresh code from a native Apple re-auth on iOS, needed
// because the native ID-token sign-in leaves no Apple token to revoke.
export const deleteAccount = mutation({
  args: { appleAuthorizationCode: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const me = await currentProfile(ctx);
    if (!me) throw new Error("Nicht angemeldet.");

    if (me.profile.avatarStorageId) await ctx.storage.delete(me.profile.avatarStorageId);
    await ctx.db.patch(me.profile._id, {
      displayName: "Gelöschter Spieler",
      username: undefined,
      city: undefined,
      avatarStorageId: undefined,
      ownerUserId: undefined,
      isDeleted: true,
    });

    // drop pending friend requests in either direction (accepted history stays)
    const asRequester = await ctx.db.query("connections").withIndex("by_requester", (q) => q.eq("requesterPlayerProfileId", me.profile._id)).collect();
    const asRecipient = await ctx.db.query("connections").withIndex("by_recipient", (q) => q.eq("recipientPlayerProfileId", me.profile._id)).collect();
    for (const c of [...asRequester, ...asRecipient]) {
      if (c.status === "pending") await ctx.db.delete(c._id);
    }

    for (const n of await ctx.db.query("notifications").withIndex("by_recipient", (q) => q.eq("recipientUserId", me.user._id)).collect()) {
      await ctx.db.delete(n._id);
    }

    for (const t of await ctx.db.query("pushTokens").withIndex("by_user", (q) => q.eq("userId", me.user._id)).collect()) {
      await ctx.db.delete(t._id);
    }
    for (const b of await ctx.db.query("blocks").withIndex("by_blocker", (q) => q.eq("blockerUserId", me.user._id)).collect()) {
      await ctx.db.delete(b._id);
    }

    // Better Auth identity. Read Apple tokens before the account rows go.
    const authId = me.user.authId;
    const page = { numItems: 100, cursor: null };
    const accounts = await ctx.runQuery(components.betterAuth.adapter.findMany, {
      model: "account",
      where: [{ field: "userId", value: authId }],
      paginationOpts: page,
    });
    const apple = (accounts.page as { providerId: string; refreshToken?: string | null; accessToken?: string | null }[]).find(
      (a) => a.providerId === "apple"
    );
    const webToken = apple?.refreshToken ?? apple?.accessToken ?? undefined;
    if (webToken || args.appleAuthorizationCode) {
      await ctx.scheduler.runAfter(0, internal.users.revokeApple, {
        token: webToken,
        tokenType: apple?.refreshToken ? "refresh_token" : "access_token",
        code: args.appleAuthorizationCode,
      });
    }
    await ctx.runMutation(components.betterAuth.adapter.deleteMany, { input: { model: "session", where: [{ field: "userId", value: authId }] }, paginationOpts: page });
    await ctx.runMutation(components.betterAuth.adapter.deleteMany, { input: { model: "account", where: [{ field: "userId", value: authId }] }, paginationOpts: page });
    await ctx.runMutation(components.betterAuth.adapter.deleteMany, { input: { model: "user", where: [{ field: "_id", value: authId }] }, paginationOpts: page });

    await ctx.db.delete(me.user._id);
    return { deleted: true };
  },
});

// Revoke Sign in with Apple tokens on account deletion (Guideline 5.1.1(v)).
// token: from the web OAuth flow, issued to the Services ID (APPLE_CLIENT_ID).
// code: from a native re-auth, issued to the iOS bundle id. Exchanging it needs
// a client secret whose `sub` is the bundle id (APPLE_APP_CLIENT_SECRET, made
// with apple-client-secret.mjs like APPLE_CLIENT_SECRET).
export const revokeApple = internalAction({
  args: {
    token: v.optional(v.string()),
    tokenType: v.union(v.literal("refresh_token"), v.literal("access_token")),
    code: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const post = (path: "token" | "revoke", body: Record<string, string>) =>
      fetch(`https://appleid.apple.com/auth/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(body),
      });

    if (args.token) {
      const res = await post("revoke", {
        client_id: process.env.APPLE_CLIENT_ID!,
        client_secret: process.env.APPLE_CLIENT_SECRET!,
        token: args.token,
        token_type_hint: args.tokenType,
      });
      if (!res.ok) console.error("Apple revoke (web token) failed", res.status, await res.text());
    }

    if (args.code) {
      const secret = process.env.APPLE_APP_CLIENT_SECRET;
      if (!secret) {
        console.error("APPLE_APP_CLIENT_SECRET not set: Apple token from native sign-in not revoked");
        return;
      }
      const res = await post("token", { client_id: IOS_BUNDLE_ID, client_secret: secret, code: args.code, grant_type: "authorization_code" });
      const json = (await res.json()) as { refresh_token?: string; error?: string };
      if (!json.refresh_token) {
        console.error("Apple code exchange failed", res.status, json.error);
        return;
      }
      const rev = await post("revoke", { client_id: IOS_BUNDLE_ID, client_secret: secret, token: json.refresh_token, token_type_hint: "refresh_token" });
      if (!rev.ok) console.error("Apple revoke (native token) failed", rev.status, await rev.text());
    }
  },
});

// Grant or revoke the admin role (web admin + report pushes). CLI only:
//   npx convex run users:setAdmin '{"email":"you@example.com","admin":true}'
export const setAdmin = internalMutation({
  args: { email: v.string(), admin: v.boolean() },
  handler: async (ctx, args) => {
    const user = await ctx.db.query("users").withIndex("by_email", (q) => q.eq("email", args.email)).unique();
    if (user) {
      const roles = user.roles.filter((r) => r !== "admin");
      await ctx.db.patch(user._id, { roles: args.admin ? [...roles, "admin"] : roles });
      return;
    }
    // Admin who never set up a profile in the app (e.g. web admin only):
    // create the app user from the Better Auth login.
    const { page } = await ctx.runQuery(components.betterAuth.adapter.findMany, {
      model: "user",
      where: [{ field: "email", value: args.email }],
      paginationOpts: { numItems: 1, cursor: null },
    });
    const au = page[0] as { _id: string; email: string } | undefined;
    if (!au) throw new Error("Kein Nutzer mit dieser E-Mail.");
    if (!args.admin) return;
    await ctx.db.insert("users", { email: au.email, authProvider: "password", roles: ["player", "admin"], authId: au._id });
  },
});
