# TODO

Text-Kanban. Karte = eine Zeile. Erledigtes nach unten verschieben, ab und zu löschen (Git hat die Historie).
Sobald mehrere Leute mitarbeiten: auf GitHub Issues + Projects umziehen.

## Offene Fragen
- [ ] Kommentare: Entscheidung sagt „nur an Posts“, Schema hängt `comments` an `matchId`. Was gilt? → Entscheidung oder Code anpassen.
- [ ] Doppel-Debüt: Neue Spieler starten fix mit 1000, ohne Kalibrierung wie im Einzel. Gewollt?

## Als Nächstes
- [ ] Prüfen: Match-Detail zeigt bei einem Seed-Match für **beide** Spieler:innen einen Wertungsverlust (Lena Weber 3:6 4:6 gegen Sophie F.: −4,4 % und −4,2 %). Anzeige oder Rechnung? `rating.ts`/`matches.ts` und Seed-Werte ansehen.
- [ ] Nach dem Launch: Profile für andere anlegen (Trainer) + QR-Übernahme, siehe [0007](decisions/0007-kein-profile-anlegen-zum-launch.md).
- [ ] Web: abgemeldet lassen sich Tab-Routen wie `/profil` direkt öffnen (leere Daten, keine Weiterleitung zu `/welcome`). Auth-Gate im `(tabs)`-Layout prüfen.

## In Arbeit

## Erledigt
- [x] Blockierte Nutzer:innen: Liste in den Einstellungen zum Aufheben (2026-12-12)
- [x] Bug: „Folgen“ zeigte „Ihr seid jetzt Freunde!“ auch bei offener Anfrage (2026-12-12)
- [x] ESLint-Fehler in `apps/native` behoben, `pnpm lint` läuft in CI (2026-12-12)
- [x] Secrets (`KEYS/`, `apple-client-secret.mjs`) nach `~/Secrets/tennys/` verschoben (2026-12-11)
- [x] Repo-Struktur dokumentiert, `docs/decisions/`, `docs/rating.md`, dieses TODO angelegt (2026-12-11)
