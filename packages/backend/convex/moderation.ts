import { v } from "convex/values";
import { internalAction, internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { currentProfile, requireAdmin } from "./users";
import { avatarUrl } from "./lib/avatar";

// Report & block (App Store Guideline 1.2). See docs/decisions/0006-melden-und-blockieren.md.

type Me = { user: Doc<"users">; profile: Doc<"playerProfiles"> };
type Reason = Doc<"reports">["reason"];

const reason = v.union(v.literal("spam"), v.literal("abuse"), v.literal("inappropriate"));

function profileOf(ctx: QueryCtx | MutationCtx, userId: Id<"users">) {
  return ctx.db
    .query("playerProfiles")
    .withIndex("by_owner", (q) => q.eq("ownerUserId", userId))
    .unique();
}

// Profiles that must stay invisible and unreachable for `me`: the ones I
// blocked, plus the profiles of users who blocked me. One set covers both
// directions, so every caller filters the same way.
export async function hiddenProfileIds(ctx: QueryCtx | MutationCtx, me: Me | null): Promise<Set<Id<"playerProfiles">>> {
  const ids = new Set<Id<"playerProfiles">>();
  if (!me) return ids;
  for (const b of await ctx.db.query("blocks").withIndex("by_blocker", (q) => q.eq("blockerUserId", me.user._id)).collect()) {
    ids.add(b.blockedProfileId);
  }
  for (const b of await ctx.db.query("blocks").withIndex("by_blocked", (q) => q.eq("blockedProfileId", me.profile._id)).collect()) {
    const p = await profileOf(ctx, b.blockerUserId);
    if (p) ids.add(p._id);
  }
  return ids;
}

// Block between two users in either direction. Used by pushNotification.
export async function isBlockedBetweenUsers(ctx: QueryCtx | MutationCtx, a: Id<"users">, b: Id<"users">): Promise<boolean> {
  const [pa, pb] = await Promise.all([profileOf(ctx, a), profileOf(ctx, b)]);
  const blocks = async (blocker: Id<"users">, target: Doc<"playerProfiles"> | null) =>
    !!target &&
    (await ctx.db.query("blocks").withIndex("by_blocker", (q) => q.eq("blockerUserId", blocker)).collect()).some(
      (r) => r.blockedProfileId === target._id
    );
  return (await blocks(a, pb)) || (await blocks(b, pa));
}

// Insert a report unless the same reporter already has an open one on the same
// target (no push flooding), then ping the admins.
async function fileReport(
  ctx: MutationCtx,
  row: { reporterUserId: Id<"users">; targetType: "comment" | "profile"; commentId?: Id<"comments">; profileId?: Id<"playerProfiles">; reason: Reason; snapshot: string }
) {
  const open = await ctx.db.query("reports").withIndex("by_status", (q) => q.eq("status", "open")).collect();
  const dup = open.some(
    (r) =>
      r.reporterUserId === row.reporterUserId &&
      r.targetType === row.targetType &&
      (row.targetType === "comment" ? r.commentId === row.commentId : r.profileId === row.profileId)
  );
  if (dup) return;
  await ctx.db.insert("reports", { ...row, status: "open" });
  await ctx.scheduler.runAfter(0, internal.moderation.notifyAdmins, { reason: row.reason, snapshot: row.snapshot });
}

export const reportComment = mutation({
  args: { commentId: v.id("comments"), reason },
  handler: async (ctx, args) => {
    const me = await currentProfile(ctx);
    if (!me) throw new Error("Nicht angemeldet.");
    const c = await ctx.db.get(args.commentId);
    if (!c) return;
    const author = await profileOf(ctx, c.authorUserId);
    await fileReport(ctx, {
      reporterUserId: me.user._id,
      targetType: "comment",
      commentId: c._id,
      profileId: author?._id,
      reason: args.reason,
      snapshot: c.text,
    });
  },
});

export const reportProfile = mutation({
  args: { profileId: v.id("playerProfiles"), reason },
  handler: async (ctx, args) => {
    const me = await currentProfile(ctx);
    if (!me) throw new Error("Nicht angemeldet.");
    const p = await ctx.db.get(args.profileId);
    if (!p || p._id === me.profile._id) return;
    await fileReport(ctx, {
      reporterUserId: me.user._id,
      targetType: "profile",
      profileId: p._id,
      reason: args.reason,
      snapshot: [p.displayName, p.username && `@${p.username}`, p.city].filter(Boolean).join(" · "),
    });
  },
});

// Block a profile: cut every connection between us and tell the admins
// (a block is also a signal that something may be wrong).
export const block = mutation({
  args: { profileId: v.id("playerProfiles") },
  handler: async (ctx, args) => {
    const me = await currentProfile(ctx);
    if (!me) throw new Error("Nicht angemeldet.");
    const p = await ctx.db.get(args.profileId);
    if (!p || p._id === me.profile._id) return;

    const mine = await ctx.db.query("blocks").withIndex("by_blocker", (q) => q.eq("blockerUserId", me.user._id)).collect();
    if (mine.some((b) => b.blockedProfileId === p._id)) return;
    await ctx.db.insert("blocks", { blockerUserId: me.user._id, blockedProfileId: p._id });

    const conns = [
      ...(await ctx.db.query("connections").withIndex("by_requester", (q) => q.eq("requesterPlayerProfileId", me.profile._id)).collect()).filter(
        (c) => c.recipientPlayerProfileId === p._id
      ),
      ...(await ctx.db.query("connections").withIndex("by_requester", (q) => q.eq("requesterPlayerProfileId", p._id)).collect()).filter(
        (c) => c.recipientPlayerProfileId === me.profile._id
      ),
    ];
    for (const c of conns) await ctx.db.delete(c._id);

    // Drop existing notifications between us, so the bell badge (unreadCount)
    // matches the filtered list. New ones are stopped in pushNotification.
    const between = async (recipient: Id<"users">, from: Id<"users">) => {
      for (const n of await ctx.db.query("notifications").withIndex("by_recipient", (q) => q.eq("recipientUserId", recipient)).collect()) {
        if (n.payload.fromUserId === from) await ctx.db.delete(n._id);
      }
    };
    if (p.ownerUserId) {
      await between(me.user._id, p.ownerUserId);
      await between(p.ownerUserId, me.user._id);
    }

    await fileReport(ctx, { reporterUserId: me.user._id, targetType: "profile", profileId: p._id, reason: "blocked", snapshot: p.displayName });
  },
});

export const unblock = mutation({
  args: { profileId: v.id("playerProfiles") },
  handler: async (ctx, args) => {
    const me = await currentProfile(ctx);
    if (!me) throw new Error("Nicht angemeldet.");
    const mine = await ctx.db.query("blocks").withIndex("by_blocker", (q) => q.eq("blockerUserId", me.user._id)).collect();
    for (const b of mine) if (b.blockedProfileId === args.profileId) await ctx.db.delete(b._id);
  },
});

// Did I block this profile? Powers the profile menu (Blockieren / Blockierung aufheben).
// Settings → blocked users, so a block can be lifted without finding the profile.
export const listBlocked = query({
  args: {},
  handler: async (ctx) => {
    const me = await currentProfile(ctx);
    if (!me) return [];
    const mine = await ctx.db.query("blocks").withIndex("by_blocker", (q) => q.eq("blockerUserId", me.user._id)).collect();
    const out = [];
    for (const b of mine) {
      const p = await ctx.db.get(b.blockedProfileId);
      if (p && !p.isDeleted) out.push({ profileId: p._id, name: p.displayName, avatarUrl: await avatarUrl(ctx, p.avatarStorageId) });
    }
    return out;
  },
});

export const isBlocked = query({
  args: { profileId: v.id("playerProfiles") },
  handler: async (ctx, args) => {
    const me = await currentProfile(ctx);
    if (!me) return false;
    const mine = await ctx.db.query("blocks").withIndex("by_blocker", (q) => q.eq("blockerUserId", me.user._id)).collect();
    return mine.some((b) => b.blockedProfileId === args.profileId);
  },
});

// ---- Admin (apps/web/app/admin) ----

// Open reports, newest first, with the target's current state. null = signed-in
// user is not an admin (the web admin shows "kein Zugang" instead of crashing).
export const listOpen = query({
  args: {},
  handler: async (ctx) => {
    const admin = await requireAdmin(ctx).catch(() => null);
    if (!admin) return null;
    const rows = (await ctx.db.query("reports").withIndex("by_status", (q) => q.eq("status", "open")).collect()).sort(
      (a, b) => b._creationTime - a._creationTime
    );
    return Promise.all(
      rows.map(async (r) => {
        const reporter = await profileOf(ctx, r.reporterUserId);
        const comment = r.commentId ? await ctx.db.get(r.commentId) : null;
        const profile = r.profileId ? await ctx.db.get(r.profileId) : null;
        return {
          id: r._id,
          createdAt: r._creationTime,
          targetType: r.targetType,
          reason: r.reason,
          snapshot: r.snapshot,
          reporterName: reporter?.displayName ?? null,
          commentText: comment?.text ?? null, // null = comment already gone
          profileName: profile?.displayName ?? null,
          profileAvatarUrl: await avatarUrl(ctx, profile?.avatarStorageId),
        };
      })
    );
  },
});

// Apply a moderation action, then close every open report on the same target.
export const resolve = mutation({
  args: {
    reportId: v.id("reports"),
    action: v.union(v.literal("dismiss"), v.literal("deleteComment"), v.literal("removeAvatar"), v.literal("resetName")),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const report = await ctx.db.get(args.reportId);
    if (!report || report.status !== "open") return;
    const profile = report.profileId ? await ctx.db.get(report.profileId) : null;

    if (args.action === "deleteComment" && report.commentId && (await ctx.db.get(report.commentId))) {
      await ctx.db.delete(report.commentId);
    }
    if (args.action === "removeAvatar" && profile?.avatarStorageId) {
      await ctx.storage.delete(profile.avatarStorageId);
      await ctx.db.patch(profile._id, { avatarStorageId: undefined });
    }
    if (args.action === "resetName" && profile) {
      await ctx.db.patch(profile._id, { displayName: "Spieler", username: undefined, city: undefined });
    }

    const open = await ctx.db.query("reports").withIndex("by_status", (q) => q.eq("status", "open")).collect();
    const sameTarget = (r: Doc<"reports">) =>
      r.targetType === report.targetType &&
      (report.targetType === "comment" ? r.commentId === report.commentId : r.profileId === report.profileId);
    for (const r of open.filter(sameTarget)) {
      await ctx.db.patch(r._id, { status: "resolved", resolution: args.action, resolvedAt: Date.now() });
    }
  },
});

// Push tokens of every admin account.
export const adminPushTokens = internalQuery({
  args: {},
  handler: async (ctx) => {
    // ponytail: full users scan, add a roles index if the user count gets large
    const admins = (await ctx.db.query("users").collect()).filter((u) => u.roles.includes("admin"));
    const tokens: string[] = [];
    for (const a of admins) {
      for (const t of await ctx.db.query("pushTokens").withIndex("by_user", (q) => q.eq("userId", a._id)).collect()) tokens.push(t.token);
    }
    return tokens;
  },
});

// Apple expects a reaction within 24h, so every new report pings the admins.
// Admin-only copy, German on purpose.
export const notifyAdmins = internalAction({
  args: { reason: v.string(), snapshot: v.string() },
  handler: async (ctx, args) => {
    const tokens: string[] = await ctx.runQuery(internal.moderation.adminPushTokens, {});
    if (tokens.length === 0) return;
    await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(tokens.map((to) => ({ to, title: "Neue Meldung", body: `${args.reason}: ${args.snapshot}`.slice(0, 180) }))),
    });
  },
});
