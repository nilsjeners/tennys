# TODO

Text-Kanban. Karte = eine Zeile. Erledigtes nach unten verschieben, ab und zu löschen (Git hat die Historie).
Sobald mehrere Leute mitarbeiten: auf GitHub Issues + Projects umziehen.

## Offene Fragen
- [ ] Kommentare: Entscheidung sagt „nur an Posts“, Schema hängt `comments` an `matchId`. Was gilt? → Entscheidung oder Code anpassen.
- [ ] Doppel-Debüt: Neue Spieler starten fix mit 1000, ohne Kalibrierung wie im Einzel. Gewollt?
- [ ] Debüt-Anzeige: Beim ersten Einzel wird der Neuling am Gegner kalibriert (rating.md §2). Das Match-Detail zeigt das als Änderung gegenüber 1000, z. B. „+8,3 %“ nach einer Niederlage gegen einen starken Gegner. Stattdessen „Einstieg: 1083“ zeigen?

## Als Nächstes
- [ ] Nach dem Launch: Profile für andere anlegen (Trainer) + QR-Übernahme, siehe [0007](decisions/0007-kein-profile-anlegen-zum-launch.md).
- [ ] Web: abgemeldet lassen sich Tab-Routen wie `/profil` direkt öffnen (leere Daten, keine Weiterleitung zu `/welcome`). Auth-Gate im `(tabs)`-Layout prüfen.

- [ ] Admin-Dashboard: „Aktive Nutzer“ zählt App-Öffnungen erst ab Einführung von `dailyActive` (12.12.2026), davor nur Nutzer mit Match/Kommentar/Reaktion. Das Öffnen aus dem Hintergrund zählt erst mit dem nächsten App-Build.
- [ ] Admin-Dashboard liest pro Aufruf bis zu ein Jahr an Zeilen. Bei vielen Nutzern auf `@convex-dev/aggregate` umstellen.

## In Arbeit

## Erledigt
- [x] Seed: Wertungen falsch (veraltetes Profil, Gegner mit Startwerten ≠ 1000, Matches nicht chronologisch) → Sieger verlor Punkte. Formel war korrekt (2026-12-12)
- [x] Datenschutzerklärung: tägliche Nutzung, Statistik- und Moderationszweck ergänzt (2026-12-12)
- [x] Admin-Dashboard: aktive Nutzer, neue Nutzer, Einzel/Doppel, Kommentare, Reaktionen, Freundschaften, offene Meldungen; heute + Verlauf 7–365 Tage (2026-12-12)
- [x] Blockierte Nutzer:innen: Liste in den Einstellungen zum Aufheben (2026-12-12)
- [x] Bug: „Folgen“ zeigte „Ihr seid jetzt Freunde!“ auch bei offener Anfrage (2026-12-12)
- [x] ESLint-Fehler in `apps/native` behoben, `pnpm lint` läuft in CI (2026-12-12)
- [x] Secrets (`KEYS/`, `apple-client-secret.mjs`) nach `~/Secrets/tennys/` verschoben (2026-12-11)
- [x] Repo-Struktur dokumentiert, `docs/decisions/`, `docs/rating.md`, dieses TODO angelegt (2026-12-11)
