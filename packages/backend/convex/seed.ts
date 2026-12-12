import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { logCompletedMatch } from "./matches";
import { seasonForDate } from "./lib/tennis";

const DAY = 24 * 60 * 60 * 1000;

// No preset ratings: opponents have no snapshots, so their first match is a
// debut (rating derived from the opponent, docs/rating.md). A preset value would
// only show up as a misleading "before" (a winning debutant losing points).
type Opp = { name: string; username: string; skill: "beginner" | "intermediate" | "pro"; city: string };

const OPPONENTS: Opp[] = [
  { name: "Marcus R.", username: "marcusr", skill: "pro", city: "München" },
  { name: "Sam K.", username: "samk", skill: "pro", city: "München" },
  { name: "Tom C.", username: "tomc", skill: "intermediate", city: "Augsburg" },
  { name: "Jamie K.", username: "jamiek", skill: "intermediate", city: "München" },
  { name: "Alex L.", username: "alexl", skill: "beginner", city: "Dachau" },
  { name: "Lena M.", username: "lenam", skill: "intermediate", city: "München" },
  { name: "David H.", username: "davidh", skill: "intermediate", city: "München" },
  { name: "Paul K.", username: "paulk", skill: "intermediate", city: "Freising" },
  { name: "Sophie F.", username: "sophief", skill: "pro", city: "München" },
  { name: "Robin T.", username: "robint", skill: "beginner", city: "München" },
];

// Populate demo data for the given user. Idempotent: no-op if data exists.
//   npx convex run seed:run '{"email":"you@example.com"}'
export const run = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .unique();
    const profile = user
      ? await ctx.db
          .query("playerProfiles")
          .withIndex("by_owner", (q) => q.eq("ownerUserId", user._id))
          .unique()
      : null;
    if (!user || !profile) throw new Error("Kein Profil — bitte zuerst anlegen.");
    const me = { user, profile };

    const alreadyMine = await ctx.db
      .query("matches")
      .withIndex("by_creator", (q) => q.eq("createdByUserId", me.user._id))
      .first();
    if (alreadyMine) return { seeded: false };

    // Opponents (private profiles, no owning user).
    const ids: Record<string, Id<"playerProfiles">> = {};
    for (const o of OPPONENTS) {
      ids[o.name] = await ctx.db.insert("playerProfiles", {
        displayName: o.name,
        username: o.username,
        gender: "unspecified",
        handedness: "right",
        skillLevel: o.skill,
        city: o.city,
        ratingSingles: 1000,
        ratingDoubles: 1000,
        createdByCoachId: me.user._id,
      });
    }

    // Demo opponents double as the initial friends list (match setup shows
    // friends only), so link them right away.
    for (const id of Object.values(ids)) {
      await ctx.db.insert("connections", {
        requesterPlayerProfileId: me.profile._id,
        recipientPlayerProfileId: id,
        status: "accepted",
        respondedAt: Date.now(),
      });
    }

    const now = Date.now();
    // Re-read every time: logCompletedMatch rates from the doc it gets, and each
    // match changes the rating. Matches are logged oldest first for the same reason.
    const opp = async (name: string) => (await ctx.db.get(ids[name]))!;
    const self = async () => (await ctx.db.get(me.profile._id))!;

    // Completed history (drives history, ranking, stats, monthly chart).
    const log = async (name: string, daysAgo: number, sets: [number, number][]) =>
      logCompletedMatch(ctx, {
        team1: [await self()],
        team2: [await opp(name)],
        createdByUserId: me.user._id,
        sets: sets.map(([a, b]) => ({ team1Games: a, team2Games: b })),
        dateTime: now - daysAgo * DAY,
        place: "Stadtpark",
      });

    await log("Sophie F.", 70, [[3, 6], [4, 6]]);
    await log("Paul K.", 55, [[6, 0], [6, 1]]);
    await log("David H.", 40, [[6, 4], [3, 6], [6, 4]]);
    await log("Alex L.", 22, [[6, 2], [6, 2]]);
    await log("Tom C.", 15, [[7, 5], [6, 4]]);
    await log("Sam K.", 12, [[6, 1], [6, 3]]);
    await log("Jamie K.", 10, [[4, 6], [5, 7]]);
    await log("Marcus R.", 8, [[6, 3], [6, 4]]);

    // Doubles history (drives ratingDoubles + unlocks a Team-Lounge with Lena M.).
    const logDoubles = async (partner: string, oppA: string, oppB: string, daysAgo: number, sets: [number, number][]) =>
      logCompletedMatch(ctx, {
        team1: [await self(), await opp(partner)],
        team2: [await opp(oppA), await opp(oppB)],
        createdByUserId: me.user._id,
        sets: sets.map(([a, b]) => ({ team1Games: a, team2Games: b })),
        dateTime: now - daysAgo * DAY,
        place: "Stadtpark",
      });

    await logDoubles("Lena M.", "Sam K.", "Alex L.", 34, [[6, 2], [6, 4]]);
    await logDoubles("Lena M.", "Marcus R.", "Jamie K.", 20, [[4, 6], [6, 7]]);
    await logDoubles("Lena M.", "Sam K.", "Tom C.", 6, [[6, 4], [6, 3]]);

    // Upcoming scheduled match (Home "Dein nächstes Match").
    const today18 = new Date();
    today18.setHours(18, 0, 0, 0);
    const { season, seasonYear } = seasonForDate(today18.getTime());
    await ctx.db.insert("matches", {
      type: "singles",
      status: "scheduled",
      dateTime: today18.getTime(),
      scheduledFor: today18.getTime(),
      place: "Stadtpark · Court 3",
      season,
      seasonYear,
      team1PlayerIds: [me.profile._id],
      team2PlayerIds: [ids["Marcus R."]],
      createdByUserId: me.user._id,
    });

    // Live match in progress (Home "Live") — partial result holds the running score.
    const liveId = await ctx.db.insert("matches", {
      type: "singles",
      status: "live",
      dateTime: now,
      place: "Stadtpark",
      season: seasonForDate(now).season,
      seasonYear: seasonForDate(now).seasonYear,
      team1PlayerIds: [me.profile._id],
      team2PlayerIds: [ids["Sam K."]],
      createdByUserId: me.user._id,
    });
    await ctx.db.insert("matchResults", {
      matchId: liveId,
      sets: [
        { team1Games: 6, team2Games: 4 },
        { team1Games: 3, team2Games: 2 },
      ],
      isRetirement: false,
      isWalkover: false,
      team1TotalGames: 9,
      team2TotalGames: 6,
    });

    return { seeded: true };
  },
});
