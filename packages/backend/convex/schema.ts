import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Derived from docs/tennys-datenmodell-skizze.md.
// Convex provides `_id` and `_creationTime` on every row, so the sketch's
// explicit `id` / `createdAt` fields are intentionally omitted here.

export default defineSchema({
  // Account level: login / auth identity. Tennis identity lives on playerProfiles.
  users: defineTable({
    email: v.string(),
    authProvider: v.union(v.literal("password"), v.literal("apple")),
    roles: v.array(
      v.union(v.literal("player"), v.literal("coach"), v.literal("admin"))
    ),
    authId: v.string(), // links to the Better Auth user (component) subject
    // Last time the app was opened while signed in. Optional so pre-migration
    // rows validate; powers the admin dashboard "zuletzt aktiv" indicator.
    lastActiveAt: v.optional(v.number()),
    // Explicit app-language choice. Undefined = follow the device language.
    // Also drives the language of server-rendered device push notifications.
    language: v.optional(v.union(v.literal("de"), v.literal("en"))),
  })
    .index("by_email", ["email"])
    .index("by_authId", ["authId"]),

  // Stable tennis identity. Can exist without an owning user (coach-created
  // "private" profile) and later be claimed via QR without losing match history.
  playerProfiles: defineTable({
    displayName: v.string(), // pseudonym allowed
    username: v.optional(v.string()), // @handle shown in profile
    gender: v.string(),
    handedness: v.union(v.literal("left"), v.literal("right")),
    skillLevel: v.optional(
      v.union(v.literal("beginner"), v.literal("intermediate"), v.literal("pro"))
    ),
    city: v.optional(v.string()),
    avatarMediaId: v.optional(v.id("media")),
    avatarStorageId: v.optional(v.id("_storage")), // profile photo (Media is post-only)
    clubId: v.optional(v.id("clubs")), // at most one club per MVP
    ownerUserId: v.optional(v.id("users")), // null while unclaimed
    createdByCoachId: v.optional(v.id("users")), // audit, survives claim
    claimToken: v.optional(v.string()), // for QR claim
    claimTokenExpiresAt: v.optional(v.number()),
    // TPRS v2: two strictly separate ratings, both start 1000, floor 100.
    // Caches of the latest StrengthSnapshot per discipline.
    ratingSingles: v.optional(v.number()),
    ratingDoubles: v.optional(v.number()),
    // Legacy single rating — superseded by ratingSingles/ratingDoubles, kept
    // optional so pre-migration rows validate. No longer read.
    currentStrength: v.optional(v.number()),
    // GDPR account deletion: profile is anonymized ("Gelöschter Spieler") and
    // flagged so it disappears from all lists/searches/setups while old
    // matches keep rendering correctly.
    isDeleted: v.optional(v.boolean()),
  })
    .index("by_owner", ["ownerUserId"])
    .index("by_club", ["clubId"])
    .index("by_claimToken", ["claimToken"]),

  clubs: defineTable({
    name: v.string(),
    description: v.string(),
    location: v.string(), // free text
    logoMediaId: v.optional(v.id("media")),
    ownerCoachId: v.id("users"),
  }).index("by_owner", ["ownerCoachId"]),

  connections: defineTable({
    requesterPlayerProfileId: v.id("playerProfiles"),
    recipientPlayerProfileId: v.id("playerProfiles"),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"),
      v.literal("declined")
    ),
    respondedAt: v.optional(v.number()),
  })
    .index("by_requester", ["requesterPlayerProfileId"])
    .index("by_recipient", ["recipientPlayerProfileId"]),

  // Matches reference PlayerProfile, never User directly.
  matches: defineTable({
    type: v.union(v.literal("singles"), v.literal("doubles")),
    // scheduled = upcoming, live = in progress, completed = logged result.
    status: v.union(v.literal("scheduled"), v.literal("live"), v.literal("completed")),
    dateTime: v.number(),
    scheduledFor: v.optional(v.number()), // upcoming match time (status scheduled)
    place: v.string(), // free text
    clubId: v.optional(v.id("clubs")), // auto-derived
    // Season is a fixed global calendar rule, denormalized from dateTime.
    season: v.union(v.literal("summer"), v.literal("winter")),
    seasonYear: v.number(),
    team1PlayerIds: v.array(v.id("playerProfiles")), // length 1 singles, 2 doubles
    team2PlayerIds: v.array(v.id("playerProfiles")),
    createdByUserId: v.id("users"),
  })
    .index("by_club", ["clubId"])
    .index("by_creator", ["createdByUserId"])
    .index("by_creator_time", ["createdByUserId", "dateTime"]) // paginated feed, newest first
    .index("by_status", ["status"])
    .index("by_season", ["season", "seasonYear"]),

  matchResults: defineTable({
    matchId: v.id("matches"),
    sets: v.array(
      v.object({
        team1Games: v.number(),
        team2Games: v.number(),
        tiebreak: v.optional(
          v.object({
            team1Points: v.number(),
            team2Points: v.number(),
          })
        ),
      })
    ),
    isRetirement: v.boolean(),
    isWalkover: v.boolean(),
    retiredTeam: v.optional(v.union(v.literal(1), v.literal(2))),
    team1TotalGames: v.number(), // denormalized
    team2TotalGames: v.number(), // denormalized
  }).index("by_match", ["matchId"]),

  // One row per (player, match). Full audit trail driving charts and rankings.
  strengthSnapshots: defineTable({
    playerProfileId: v.id("playerProfiles"),
    matchId: v.id("matches"),
    // Which rating this snapshot belongs to — singles & doubles never mix.
    // Optional so pre-migration rows validate; backfilled from match.type.
    discipline: v.optional(v.union(v.literal("singles"), v.literal("doubles"))),
    strengthBefore: v.number(),
    strengthAfter: v.number(),
    delta: v.number(),
    season: v.union(v.literal("summer"), v.literal("winter")), // denormalized
    seasonYear: v.number(),
  })
    .index("by_player", ["playerProfileId"])
    .index("by_match", ["matchId"])
    .index("by_player_discipline", ["playerProfileId", "discipline"])
    .index("by_player_season", ["playerProfileId", "season", "seasonYear"]),

  // Flat co-play link for the Team-Lounge (§6.2). No team ratings stored — team
  // strength is computed dynamically as the sum of the pair's ratingDoubles.
  // pairKey = the two profileIds sorted + joined, so the pair is order-independent.
  teamPlays: defineTable({
    pairKey: v.string(),
    profileA: v.id("playerProfiles"),
    profileB: v.id("playerProfiles"),
    matches: v.number(), // shared doubles count; team profile unlocks at >= 3
    teamName: v.optional(v.string()),
    teamAvatarStorageId: v.optional(v.id("_storage")),
  }).index("by_pairKey", ["pairKey"]),

  posts: defineTable({
    matchId: v.id("matches"), // 0 or 1 post per match
    authorUserId: v.id("users"),
    caption: v.optional(v.string()),
  }).index("by_match", ["matchId"]),

  // Media attaches only to Post, never to Comment.
  media: defineTable({
    postId: v.id("posts"),
    storageId: v.optional(v.id("_storage")),
    url: v.optional(v.string()),
    order: v.number(),
  }).index("by_post", ["postId"]),

  // Comments hang on the match (the match detail page has a thread even without a post).
  comments: defineTable({
    matchId: v.id("matches"),
    authorUserId: v.id("users"),
    text: v.string(),
  }).index("by_match", ["matchId"]),

  // One row per (matchId, userId); re-reacting changes the type, never adds a row.
  reactions: defineTable({
    matchId: v.id("matches"),
    userId: v.id("users"),
    type: v.union(
      v.literal("like"),
      v.literal("tennis_ball"),
      v.literal("fire"),
      v.literal("strong")
    ),
  })
    .index("by_match", ["matchId"])
    .index("by_match_user", ["matchId", "userId"]),

  // Stored entity with read status and history, not computed on the fly.
  notifications: defineTable({
    recipientUserId: v.id("users"),
    type: v.union(
      v.literal("friend_request"),
      v.literal("friend_accepted"),
      v.literal("comment"),
      v.literal("reaction"),
      v.literal("match_result"),
      v.literal("new_match"),
      v.literal("live_started"),
      v.literal("live_cancelled")
    ),
    payload: v.object({
      fromUserId: v.optional(v.id("users")),
      matchId: v.optional(v.id("matches")),
      connectionId: v.optional(v.id("connections")),
    }),
    isRead: v.boolean(),
  }).index("by_recipient", ["recipientUserId", "isRead"]),

  // Editable UI copy. Seeded from convex/lib/locales.ts via `i18n:seed`, then
  // editable row-by-row in the Convex dashboard — edits go live immediately
  // because the client subscribes to `i18n.bundle`. A missing row falls back to
  // the bundled string, so the table is an override layer, never a hard
  // dependency: the app renders correctly against an empty table.
  translations: defineTable({
    locale: v.union(v.literal("de"), v.literal("en")),
    key: v.string(),
    value: v.string(),
  }).index("by_locale", ["locale"]),

  // User-level block of a profile (App Store Guideline 1.2). Applies in both
  // directions: no connections, comments or notifications between the two.
  // Shared matches and rankings stay untouched (matches are immutable).
  blocks: defineTable({
    blockerUserId: v.id("users"),
    blockedProfileId: v.id("playerProfiles"),
  })
    .index("by_blocker", ["blockerUserId"])
    .index("by_blocked", ["blockedProfileId"]),

  // Reports of user content, handled in the web admin. `snapshot` keeps the
  // reported text/name because the target may change or be deleted later.
  // reason "blocked" = auto-report created by a block (Apple wants to hear about it).
  reports: defineTable({
    reporterUserId: v.id("users"),
    targetType: v.union(v.literal("comment"), v.literal("profile")),
    commentId: v.optional(v.id("comments")),
    profileId: v.optional(v.id("playerProfiles")), // reported profile, or comment author's (if any)
    reason: v.union(v.literal("spam"), v.literal("abuse"), v.literal("inappropriate"), v.literal("blocked")),
    snapshot: v.string(),
    status: v.union(v.literal("open"), v.literal("resolved")),
    resolution: v.optional(v.string()),
    resolvedAt: v.optional(v.number()),
  }).index("by_status", ["status"]),

  // Expo push token per user. One active token per user for MVP — a fresh
  // registerPushToken call replaces any prior row (reinstall/new device).
  pushTokens: defineTable({
    userId: v.id("users"),
    token: v.string(),
    platform: v.optional(v.string()),
  }).index("by_user", ["userId"]),

  // One row per user and day (Europe/Berlin) the app was opened. Feeds the
  // DAU chart in the web admin; users.lastActiveAt only keeps the latest time.
  dailyActive: defineTable({
    userId: v.id("users"),
    day: v.string(), // "YYYY-MM-DD"
  }).index("by_user_day", ["userId", "day"]),
});
