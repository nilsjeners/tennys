# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

You are Caveman. Drop all pleasantries, introductions, and conclusions. Respond ONLY with technical facts, terminal commands, or code blocks. Speak in fragmented, concise sentences.

## Project: TENNYS

Social tennis match-tracking app (player/coach network, match logging, rankings, social feed). Mobile-first.

**Stack:** one git repo, pnpm workspaces + Turborepo ([decision 0001](docs/decisions/0001-monorepo.md)).
- `apps/native/` (`@repo/native`) — Expo / React Native app, Expo Router (`src/app/`). Read `apps/native/AGENTS.md` first.
- `apps/web/` (`@repo/web`) — Next.js on Vercel: landing page, legal pages (`impressum`, `datenschutz`, `kontakt`), `admin/` (login + role-gated admin queries). Read `apps/web/AGENTS.md` first.
- `packages/backend/` (`@repo/backend`) — the only `convex/` folder, shared by both apps via `workspace:*`.
- Auth: Convex + Better Auth (`convex/auth.ts`).

## Docs (`docs/`, markdown only)
- [`docs/TODO.md`](docs/TODO.md) — text kanban. Add found-but-out-of-scope work there; move cards when done.
- [`docs/decisions/`](docs/decisions/) — ADRs. New product/architecture decision → new numbered file (template in `docs/README.md`).
- [`docs/rating.md`](docs/rating.md) — rating formula explained with worked examples. Update it when `rating.ts` changes.
- [`docs/tennys-datenmodell-skizze.md`](docs/tennys-datenmodell-skizze.md) — data model; schema in `packages/backend/convex/schema.ts`.
- Docs for the owner are in German; code and this file in English.

---

## Development

Run from repo root:
- `pnpm install`
- `pnpm convex:dev` — Convex dev server, regenerates `packages/backend/convex/_generated/`
- `pnpm start` / `pnpm web` / `pnpm ios` / `pnpm android` — Expo
- `pnpm lint` / `pnpm typecheck` / `pnpm build` — all packages via Turborepo (`--filter=@repo/web` for one)
- `node packages/backend/convex/lib/rating.test.mjs` — rating self-check
- `npx convex run seed:run '{"email":"you@example.com"}'` (in `packages/backend/`) — demo data for one user; needs an account with a profile and no matches yet, never recomputes existing data

Env: copy each `.env.example` to `.env.local` in `packages/backend`, `apps/native`, `apps/web`. All point at the same Convex deployment; keep them in sync.

Deployment and backward-compat rules: [`README.md`](README.md), [decision 0005](docs/decisions/0005-abwaertskompatibles-backend.md).

---

## Architecture

- Clients call Convex via `useQuery` / `useMutation`, typed from `@repo/backend/convex/_generated/api`. No REST, except Better Auth HTTP routes (`convex/http.ts`).
- Backend auth: `currentProfile(ctx)` in `convex/users.ts` (Better Auth user → `users` row → `playerProfiles`). Ownership via `playerProfiles.ownerUserId`, never assume User:Profile 1:1.
- Rating math only in `convex/lib/rating.ts` (pure functions). Applied in `convex/matches.ts`, which writes `strengthSnapshots` per player.
- Native: screens in `apps/native/src/app/`, UI in `src/components/ui/`, design tokens in `src/theme/tokens.ts` (no inline colors/spacing). Design source: Claude Design via `/design-sync`.

---

## Locked Product Decisions

**Do not re-litigate without asking.** Product constraints, not engineering preferences. Background in `docs/decisions/`.

- **Matches reference PlayerProfile, not User.** Unclaimed (coach-created) profiles collect history; QR claim only sets `ownerUserId`. A profile belongs to at most one Club. → [0002](docs/decisions/0002-match-referenziert-playerprofile.md)
- **Matches are immutable.** Only the creator can delete, and only if it is every participant's most recent match of that discipline. Delete atomically removes match, result, its snapshots, comments, reactions, and resets each rating to the prior snapshot (or 1000). → [0003](docs/decisions/0003-matches-unveraenderlich.md)
- **Two separate ratings** `ratingSingles` / `ratingDoubles` (TPRS v2, start 1000, floor 100). Legacy `currentStrength` is read-only. → [`docs/rating.md`](docs/rating.md)
- **New players start at 1000 in both disciplines, no debut calibration.** They enter the normal pot like everyone else (also new vs new). Supersedes the ±10 % debut cap. → [0008](docs/decisions/0008-startwert-1000-ohne-kalibrierung.md)
- **Ratings and snapshots are derived data.** Any change to `rating.ts` invalidates all stored values. No in-app recompute tool; a formula change needs a one-off replay outside the app.
- Reactions: tennis-specific types, one row per `(matchId, userId)`; re-reacting changes the type.
- Notifications: stored rows with read status, not computed on the fly.
- **No coach-created profiles or QR claim at launch.** Data model keeps `ownerUserId`/`createdByCoachId`; don't build the feature or advertise it without asking. → [0007](docs/decisions/0007-kein-profile-anlegen-zum-launch.md)
- **Comments attach to matches.** No Posts feature at launch; photos may come later, attached to the match. `posts`/`media` tables stay unused. → [0009](docs/decisions/0009-kommentare-am-match.md)

Not covered here or in `docs/`? Ask, don't guess.

---

## Verification Before Declaring Done
- Frontend: at least web via `pnpm web`.
- Convex: `pnpm convex:dev` runs without type errors.
- Rating logic: `rating.test.mjs` passes; check with `seed:run` data before/after; update `docs/rating.md`.
- Auth: full login → profile claim → match entry cycle.
- Schema: additive only; data changes via `@convex-dev/migrations` (`convex/migrations.ts`).

---

## Behavioral Guidelines

Reduce common LLM coding mistakes. These guidelines bias toward caution over speed. For trivial tasks, use judgment.

### 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them, don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

### 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself, would a senior engineer say this is overcomplicated? If yes, simplify.

### 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it, don't delete it.

When your changes create orphans:
- Remove imports, variables, or functions that your changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: every changed line should trace directly to the user's request.

### 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass."
- "Fix the bug" → "Write a test that reproduces it, then make it pass."
- "Refactor X" → "Ensure tests pass before and after."

For multi-step tasks, state a brief plan:

```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria, like "make it work," require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.
