# 0001 – Ein Monorepo für App, Web und Backend

**Status:** gilt · **Datum:** 2026 (rückwirkend dokumentiert)

## Kontext
Zwei Apps (Expo-Mobile-App, Next.js-Web) greifen auf dieselbe Convex-Datenbank zu. Convex erzeugt aus `convex/` typisierte Funktionen (`_generated/api`), die beide Apps brauchen.

## Entscheidung
Ein Git-Repository, ein „Monorepo“ mit pnpm-Workspaces + Turborepo:

- `apps/native` – Mobile-App
- `apps/web` – Landing Page, Rechtstexte, Admin
- `packages/backend` – der einzige `convex/`-Ordner

Die Apps binden das Backend über `"@repo/backend": "workspace:*"` ein.

## Konsequenzen
- Schema-Änderung und App-Änderung landen im selben Commit/PR, Typfehler fallen sofort auf.
- Ein `pnpm install` und ein Lockfile für alles.
- Getrennte Repos würden das Teilen der generierten Typen erzwingen (npm-Paket o. Ä.), dafür gibt es keinen Grund.
