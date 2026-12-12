# TODO

Text-Kanban. Karte = eine Zeile. Erledigtes nach unten verschieben, ab und zu löschen (Git hat die Historie).
Sobald mehrere Leute mitarbeiten: auf GitHub Issues + Projects umziehen.

## Offene Fragen
- [ ] Kommentare: Entscheidung sagt „nur an Posts“, Schema hängt `comments` an `matchId`. Was gilt? → Entscheidung oder Code anpassen.
- [ ] Doppel-Debüt: Neue Spieler starten fix mit 1000, ohne Kalibrierung wie im Einzel. Gewollt?

## Als Nächstes
- [ ] Profil → Aktivität: Raster bleibt im Web leer (Konto ohne Spiele, auch vor dem Lint-Fix). Mit Seed-Daten prüfen.
- [ ] Bug: „Folgen“ auf ein Profil mit Besitzer zeigt den Toast „Ihr seid jetzt Freunde!“, obwohl der Status „Angefragt“ ist (`player/[id].tsx` onFollow ignoriert `status` aus `friends.request`).
- [ ] Blockierte Nutzer: Liste in den Einstellungen zum Aufheben (heute nur über das Profil).

## In Arbeit

## Erledigt
- [x] ESLint-Fehler in `apps/native` behoben, `pnpm lint` läuft in CI (2026-12-12)
- [x] Secrets (`KEYS/`, `apple-client-secret.mjs`) nach `~/Secrets/tennys/` verschoben (2026-12-11)
- [x] Repo-Struktur dokumentiert, `docs/decisions/`, `docs/rating.md`, dieses TODO angelegt (2026-12-11)
