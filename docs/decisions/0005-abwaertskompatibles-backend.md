# 0005 – Backend bleibt abwärtskompatibel zu alten App-Versionen

**Status:** gilt

## Kontext
Alte App-Store-Versionen bleiben monatelang installiert und sprechen mit demselben Convex-Backend.

## Entscheidung
- Schema nur additiv ändern: neue Felder `v.optional(...)`, nie umbenennen oder Typ ändern.
- Feld entfernen: erst nicht mehr schreiben, Daten mit `@convex-dev/migrations` (`convex/migrations.ts`) migrieren, Feld erst löschen, wenn `MIN_APP_VERSION` über allen Versionen liegt, die es lesen.
- Öffentliche Convex-Funktionen sind eine API: nicht umbenennen, Argumente nicht inkompatibel ändern; stattdessen `fooV2` daneben.
- Update erzwingen: `npx convex env set MIN_APP_VERSION <version>` (Vergleich mit `version` in `apps/native/app.json`).

## Konsequenzen
- Etwas Altlast im Schema (z. B. `currentStrength`, nur noch lesbar).
