# TODO

Text-Kanban. Karte = eine Zeile. Erledigtes nach unten verschieben, ab und zu löschen (Git hat die Historie).
Sobald mehrere Leute mitarbeiten: auf GitHub Issues + Projects umziehen.

## Offene Fragen
- [ ] Kommentare: Entscheidung sagt „nur an Posts“, Schema hängt `comments` an `matchId`. Was gilt? → Entscheidung oder Code anpassen.
- [ ] Doppel-Debüt: Neue Spieler starten fix mit 1000, ohne Kalibrierung wie im Einzel. Gewollt?

## Als Nächstes
- [ ] **QR-Claim fehlt**: Coach-Profile können nicht per QR übernommen werden (nur im Datenmodell geplant, `claimToken` nicht im Schema). Der App-Store-Text verspricht es aber („Per QR-Code übernehmen sie ihr Profil später …“). Vor dem Einreichen bauen oder den Satz streichen (Guideline 2.3.1).
- [ ] Web: abgemeldet lassen sich Tab-Routen wie `/profil` direkt öffnen (leere Daten, keine Weiterleitung zu `/welcome`). Auth-Gate im `(tabs)`-Layout prüfen.

## In Arbeit

## Erledigt
- [x] Blockierte Nutzer:innen: Liste in den Einstellungen zum Aufheben (2026-12-12)
- [x] Bug: „Folgen“ zeigte „Ihr seid jetzt Freunde!“ auch bei offener Anfrage (2026-12-12)
- [x] ESLint-Fehler in `apps/native` behoben, `pnpm lint` läuft in CI (2026-12-12)
- [x] Secrets (`KEYS/`, `apple-client-secret.mjs`) nach `~/Secrets/tennys/` verschoben (2026-12-11)
- [x] Repo-Struktur dokumentiert, `docs/decisions/`, `docs/rating.md`, dieses TODO angelegt (2026-12-11)
