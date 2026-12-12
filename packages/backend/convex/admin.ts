import { v } from "convex/values";
import { query } from "./_generated/server";
import { avatarUrl } from "./lib/avatar";
import { START_RATING } from "./lib/rating";
import { matchCard } from "./matches";
import { requireAdmin } from "./users";

// Admin dashboard queries (apps/web, pointed at this same deployment). Read-only.
// Gated on the signed-in user's "admin" role, so the dashboard needs a real
// Better Auth session for an admin account.

// All app users joined with their tennis profile, for the admin user table.
// Filtering, sorting and the 10-per-page paging happen in the browser.
// ponytail: full scan of users + completed matches per call; fine at launch
// size, move to an aggregate / paginated index when the table gets slow.
export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    if (!(await requireAdmin(ctx).catch(() => null))) return null;
    const [users, matches] = await Promise.all([
      ctx.db.query("users").collect(),
      ctx.db.query("matches").withIndex("by_status", (q) => q.eq("status", "completed")).collect(),
    ]);
    const matchCount = new Map<string, number>();
    for (const m of matches)
      for (const id of [...m.team1PlayerIds, ...m.team2PlayerIds]) matchCount.set(id, (matchCount.get(id) ?? 0) + 1);
    return Promise.all(
      users.map(async (u) => {
        // .first(): a user may own more than one profile (CLAUDE.md), the table shows one.
        const profile = await ctx.db
          .query("playerProfiles")
          .withIndex("by_owner", (q) => q.eq("ownerUserId", u._id))
          .first();
        return {
          id: u._id,
          email: u.email,
          roles: u.roles,
          createdAt: u._creationTime,
          lastActiveAt: u.lastActiveAt ?? null,
          displayName: profile?.displayName ?? null,
          avatarUrl: await avatarUrl(ctx, profile?.avatarStorageId),
          matchCount: profile ? matchCount.get(profile._id) ?? 0 : 0,
        };
      })
    );
  },
});

// One user for the admin detail page: account, owned profiles with both
// ratings, and the last 10 completed matches of each profile.
export const userDetail = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    if (!(await requireAdmin(ctx).catch(() => null))) return null;
    const user = await ctx.db.get(userId);
    if (!user) return { user: null, profiles: [] };
    const owned = await ctx.db
      .query("playerProfiles")
      .withIndex("by_owner", (q) => q.eq("ownerUserId", userId))
      .collect();
    const completed = owned.length
      ? await ctx.db.query("matches").withIndex("by_status", (q) => q.eq("status", "completed")).collect()
      : [];
    const profiles = await Promise.all(
      owned.map(async (p) => {
        const recent = completed
          .filter((m) => m.team1PlayerIds.includes(p._id) || m.team2PlayerIds.includes(p._id))
          .sort((a, b) => b.dateTime - a.dateTime);
        return {
          id: p._id,
          displayName: p.displayName,
          username: p.username ?? null,
          gender: p.gender,
          handedness: p.handedness,
          skillLevel: p.skillLevel ?? null,
          city: p.city ?? null,
          club: p.clubId ? (await ctx.db.get(p.clubId))?.name ?? null : null,
          avatarUrl: await avatarUrl(ctx, p.avatarStorageId),
          ratingSingles: p.ratingSingles ?? START_RATING,
          ratingDoubles: p.ratingDoubles ?? START_RATING,
          isDeleted: p.isDeleted ?? false,
          matchCount: recent.length,
          recentMatches: await Promise.all(recent.slice(0, 10).map((m) => matchCard(ctx, m, "de"))),
        };
      })
    );
    return {
      user: {
        email: user.email,
        roles: user.roles,
        authProvider: user.authProvider,
        language: user.language ?? null,
        createdAt: user._creationTime,
        lastActiveAt: user.lastActiveAt ?? null,
      },
      profiles,
    };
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
