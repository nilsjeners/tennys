import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery, mutation, query, type QueryCtx } from "./_generated/server";
import { DEFAULT_LOCALE, LOCALES, LOCALE_CODES, interpolate, type LocaleCode } from "./lib/locales";
import { requireAdmin } from "./users";

export const localeArg = v.union(v.literal("de"), v.literal("en"));

// The editable override layer for one locale. Returns only the rows that exist
// in the table — the client merges these over the bundled strings, so an empty
// table (fresh deploy, before `i18n:seed`) is a valid state, not an outage.
export const bundle = query({
  args: { locale: localeArg },
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("translations")
      .withIndex("by_locale", (q) => q.eq("locale", args.locale))
      .collect();
    const out: Record<string, string> = {};
    for (const r of rows) out[r.key] = r.value;
    return out;
  },
});

// Push the bundled strings into the table so they show up as editable rows:
//   npx convex run i18n:seed
// Existing rows are left untouched — re-running after adding keys to
// lib/locales.ts inserts only what's new and never clobbers dashboard edits.
// Pass '{"overwrite":true}' to reset every row back to the source file.
export const seed = internalMutation({
  args: { overwrite: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    let inserted = 0;
    let updated = 0;
    for (const locale of LOCALE_CODES) {
      const existing = new Map(
        (
          await ctx.db
            .query("translations")
            .withIndex("by_locale", (q) => q.eq("locale", locale))
            .collect()
        ).map((r) => [r.key, r])
      );
      for (const [key, value] of Object.entries(LOCALES[locale])) {
        const row = existing.get(key);
        if (!row) {
          await ctx.db.insert("translations", { locale, key, value });
          inserted++;
        } else if (args.overwrite && row.value !== value) {
          await ctx.db.patch(row._id, { value });
          updated++;
        }
      }
    }
    return { inserted, updated };
  },
});

async function rowsFor(ctx: QueryCtx, locale: LocaleCode) {
  return ctx.db
    .query("translations")
    .withIndex("by_locale", (q) => q.eq("locale", locale))
    .collect();
}

const placeholders = (s: string) => s.match(/\{\w+\}/g) ?? [];

// Web admin: every key with its bundled default and current table value per
// locale. `null` for non-admins so the page shows "no access" instead of erroring.
export const adminList = query({
  args: {},
  handler: async (ctx) => {
    if (!(await requireAdmin(ctx).catch(() => null))) return null;
    const db = Object.fromEntries(
      await Promise.all(
        LOCALE_CODES.map(async (l) => [l, new Map((await rowsFor(ctx, l)).map((r) => [r.key, r.value]))] as const)
      )
    );
    return Object.keys(LOCALES.de).map((key) => ({
      key,
      de: { default: LOCALES.de[key], value: db.de.get(key) ?? null },
      en: { default: LOCALES.en[key] ?? LOCALES.de[key], value: db.en.get(key) ?? null },
    }));
  },
});

// Web admin: set one override. Empty or equal to the bundled default removes
// the row, so the key follows locales.ts again. Placeholders of the default
// must survive the edit — a reset mail without {url} would be useless.
// ConvexError so the message reaches the admin UI on prod too.
export const setText = mutation({
  args: { locale: localeArg, key: v.string(), value: v.string() },
  handler: async (ctx, { locale, key, value }) => {
    await requireAdmin(ctx);
    if (!(key in LOCALES.de)) throw new ConvexError(`Unbekannter Schlüssel: ${key}`);
    const def = LOCALES[locale][key] ?? LOCALES.de[key];
    const missing = placeholders(def).filter((p) => !value.includes(p));
    if (value.trim() && missing.length) throw new ConvexError(`Platzhalter fehlen: ${missing.join(", ")}`);
    const row = (await rowsFor(ctx, locale)).find((r) => r.key === key);
    if (!value.trim() || value === def) {
      if (row) await ctx.db.delete(row._id);
    } else if (row) {
      await ctx.db.patch(row._id, { value });
    } else {
      await ctx.db.insert("translations", { locale, key, value });
    }
  },
});

// Password reset mail in the account's app language (login-only accounts
// without an app user row get German). Called from the Better Auth route.
export const resetPasswordMail = internalQuery({
  args: { authId: v.string(), url: v.string() },
  handler: async (ctx, { authId, url }) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_authId", (q) => q.eq("authId", authId))
      .unique();
    const locale = user?.language ?? DEFAULT_LOCALE;
    const rows = await rowsFor(ctx, locale);
    const tr = (key: string) =>
      interpolate(rows.find((r) => r.key === key)?.value ?? LOCALES[locale][key] ?? LOCALES.de[key], { url });
    return { subject: tr("email.resetPassword.subject"), text: tr("email.resetPassword.body") };
  },
});
