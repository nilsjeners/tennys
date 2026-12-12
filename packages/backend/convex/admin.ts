import { v } from "convex/values";
import { query } from "./_generated/server";
import { avatarUrl } from "./lib/avatar";
import { requireAdmin } from "./users";

// Admin dashboard queries (apps/web, pointed at this same deployment). Read-only.
// Gated on the signed-in user's "admin" role, so the dashboard needs a real
// Better Auth session for an admin account.

// All app users joined with their tennis profile (displayName + avatar).
export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").collect();
    return Promise.all(
      users.map(async (u) => {
        const profile = await ctx.db
          .query("playerProfiles")
          .withIndex("by_owner", (q) => q.eq("ownerUserId", u._id))
          .unique();
        return {
          id: u._id,
          email: u.email,
          roles: u.roles,
          authProvider: u.authProvider,
          createdAt: u._creationTime,
          lastActiveAt: u.lastActiveAt ?? null,
          displayName: profile?.displayName ?? null,
          avatarUrl: await avatarUrl(ctx, profile?.avatarStorageId),
        };
      })
    );
  },
});

const DAY = 24 * 60 * 60 * 1000;
const RANGES: Record<number, { buckets: number; bucketDays: number }> = {
  7: { buckets: 7, bucketDays: 1 },
  30: { buckets: 30, bucketDays: 1 },
  90: { buckets: 90, bucketDays: 1 },
  180: { buckets: 26, bucketDays: 7 },
  365: { buckets: 53, bucketDays: 7 },
};

// Dashboard tiles: today's number plus a bar series over the last `days`.
// `todayStart` is local midnight from the browser (a query can't use a fresh
// Date.now()). The last bucket ends today.
// ponytail: buckets are 24h steps, so a DST day shifts by one hour.
// ponytail: scans up to a year of rows per call; move to @convex-dev/aggregate
// when that nears Convex read limits.
export const dashboard = query({
  args: { days: v.number(), todayStart: v.number() },
  handler: async (ctx, { days, todayStart }) => {
    if (!(await requireAdmin(ctx).catch(() => null))) return null;
    const range = RANGES[days];
    if (!range) throw new Error("Ungültiger Zeitraum.");
    const { buckets, bucketDays } = range;
    const since = todayStart - (buckets * bucketDays - 1) * DAY;
    const fromSince = (q: { gte: (f: "_creationTime", v: number) => any }) => q.gte("_creationTime", since);

    const [users, dailyActive, matches, comments, reactions, connections, openReports] = await Promise.all([
      ctx.db.query("users").collect(),
      ctx.db.query("dailyActive").withIndex("by_creation_time", fromSince).collect(),
      ctx.db.query("matches").withIndex("by_creation_time", fromSince).collect(),
      ctx.db.query("comments").withIndex("by_creation_time", fromSince).collect(),
      ctx.db.query("reactions").withIndex("by_creation_time", fromSince).collect(),
      // ponytail: full scan, accepted time (respondedAt) has no index
      ctx.db.query("connections").collect(),
      ctx.db.query("reports").withIndex("by_status", (q) => q.eq("status", "open")).collect(),
    ]);

    const bucketOf = (t: number) => Math.floor(Math.floor((t - since) / DAY) / bucketDays);
    // Each event is a timestamp and, for active users, who did it.
    const tile = (events: { t: number; who?: string }[]) => {
      const sets = Array.from({ length: buckets }, () => new Set<string>());
      const today = new Set<string>();
      events.forEach((e, i) => {
        if (e.t < since) return;
        const key = e.who ?? String(i);
        sets[Math.min(buckets - 1, bucketOf(e.t))].add(key);
        if (e.t >= todayStart) today.add(key);
      });
      return { today: today.size, series: sets.map((s) => s.size) };
    };
    const at = (rows: { _creationTime: number }[]) => rows.map((r) => ({ t: r._creationTime }));
    const done = matches.filter((m) => m.status === "completed");

    return {
      since,
      bucketDays,
      totalUsers: users.length,
      openReports: openReports.length,
      // Active = opened the app, or entered a match / comment / reaction (also
      // covers days before dailyActive existed).
      active: tile([
        ...dailyActive.map((d) => ({ t: d._creationTime, who: d.userId })),
        ...done.map((m) => ({ t: m._creationTime, who: m.createdByUserId })),
        ...comments.map((c) => ({ t: c._creationTime, who: c.authorUserId })),
        ...reactions.map((r) => ({ t: r._creationTime, who: r.userId })),
      ]),
      newUsers: tile(at(users)),
      singles: tile(at(done.filter((m) => m.type === "singles"))),
      doubles: tile(at(done.filter((m) => m.type === "doubles"))),
      comments: tile(at(comments)),
      reactions: tile(at(reactions)),
      friendships: tile(
        connections.filter((c) => c.status === "accepted" && c.respondedAt).map((c) => ({ t: c.respondedAt! }))
      ),
    };
  },
});
