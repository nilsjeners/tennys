# TODO

Text-Kanban. Karte = eine Zeile. Erledigtes nach unten verschieben, ab und zu löschen (Git hat die Historie).
Sobald mehrere Leute mitarbeiten: auf GitHub Issues + Projects umziehen.

## Offene Fragen

## Launch (App Store)
Schritte im Detail: [launch-runbook.md](launch-runbook.md), Texte: [app-store-connect.md](app-store-connect.md). Schätzung gesamt: ~2 Arbeitstage + 1–3 Tage Apple-Review.

**A. Vorher entscheiden**
- [x] Startwert: Einzel und Doppel mit 1000, ohne Kalibrierung ([0008](decisions/0008-startwert-1000-ohne-kalibrierung.md))
- [x] Kommentare nur am Match, keine Posts zum Launch ([0009](decisions/0009-kommentare-am-match.md))
- [x] Auth-Gate im Tab-Layout
- [ ] Frische Dev-Testdaten: neues Testkonto mit Profil anlegen, dann `seed:run` mit dessen E-Mail. Seed rechnet bestehende Daten nicht neu und tut nichts, wenn das Konto schon Matches hat. Alte Dev-Ratings bleiben mit der alten Formel. 10 min

**B. Konten & Infrastruktur**
- [x] Landing Page und Rechtstexte live (`tennys.vercel.app`: Start, Datenschutz, Kontakt, AGB, Impressum)
- [ ] Website auf `tennys.app`: Domain in Vercel, DNS bei Strato umstellen (Runbook 1b). Code und Store-URLs zeigen schon auf `tennys.app`. 15 min + DNS-Wartezeit
- [x] Prod-Deployment `vibrant-bullfrog-303` angelegt, EAS-Umgebungen production/preview gesetzt (PR #15)
- [x] Convex Prod: alle Env-Variablen gesetzt außer `MIN_APP_VERSION` (optional, ohne Wert kein Zwangs-Update) (geprüft 2026-12-12)
- [x] Vercel `CONVEX_DEPLOY_KEY`: Production deployt nach `vibrant-bullfrog-303`, Preview nach `tough-bulldog-304` (aus den Build-Logs, 2026-12-12)
- [x] Resend: Domain `tennys.app` verifiziert (DKIM, SPF auf `send.`, DMARC), Absender `noreply@tennys.app` in Dev und Prod, Testmail angekommen (2026-12-12). Neue Reset-Mail aus PR #20 im Gerätetest (C) mitprüfen.
- [ ] Apple Client Secrets: in Prod gesetzt. Ablaufdatum der Prod-Werte im Runbook (Abschnitt 3) und im Kalender eintragen. 5 min
- [ ] OAuth-Redirects Google/Apple auf Prod (Runbook 5). 45 min
- [ ] App in App Store Connect anlegen, `ascAppId` in `eas.json` (Runbook 2). 20 min
- [ ] APNs-Key via `eas credentials` (Runbook 6). 30 min
- [ ] Admin-Rolle in Prod (Runbook 7). 10 min

**C. Build & Test**
- [ ] `eas build --profile production` + `eas submit` → TestFlight. 30 min aktiv + ~1 h Wartezeit
- [ ] Gerätetest: Login Apple/Google/E-Mail, Passwort-Reset, Match eintragen, Push, Melden/Blockieren, Konto löschen. 2–3 h + Puffer für Fixes

**D. Store-Eintrag**
- [ ] Demo-Account in Prod + `seed:run`. 20 min
- [ ] Screenshots (Prod enthält nur Demo-Account). 1 h
- [ ] Texte, Datenschutz- und Altersfragebogen, Review-Notiz, Kontakt, Preis/Länder. 1–2 h

**E. Review**
- [ ] Apple-Review. 1–3 Tage, pro Ablehnung +1–2 Tage

## Als Nächstes
- [ ] Nach dem Launch: Profile für andere anlegen (Trainer) + QR-Übernahme, siehe [0007](decisions/0007-kein-profile-anlegen-zum-launch.md).

- [ ] Admin-Dashboard: „Aktive Nutzer“ zählt App-Öffnungen erst ab Einführung von `dailyActive` (12.12.2026), davor nur Nutzer mit Match/Kommentar/Reaktion. Das Öffnen aus dem Hintergrund zählt erst mit dem nächsten App-Build.
- [ ] Admin-Dashboard liest pro Aufruf bis zu ein Jahr an Zeilen. Bei vielen Nutzern auf `@convex-dev/aggregate` umstellen.

## In Arbeit

## Erledigt
- [x] Einzel-Debüt-Kalibrierung entfernt, „Einstieg“-Anzeige zurückgebaut, Store- und Datenschutztexte ohne „Beiträge“ (2026-12-12)
- [x] Auth-Gate: abgemeldet leiten Tab-Routen auf `/welcome` um (2026-12-12)
- [x] Debüt-Anzeige: Match-Detail zeigt beim ersten Einzel „Einstieg 1083“ statt Prozent (2026-12-12)
- [x] Seed: Wertungen falsch (veraltetes Profil, Gegner mit Startwerten ≠ 1000, Matches nicht chronologisch) → Sieger verlor Punkte. Formel war korrekt (2026-12-12)
- [x] Datenschutzerklärung: tägliche Nutzung, Statistik- und Moderationszweck ergänzt (2026-12-12)
- [x] Admin-Dashboard: aktive Nutzer, neue Nutzer, Einzel/Doppel, Kommentare, Reaktionen, Freundschaften, offene Meldungen; heute + Verlauf 7–365 Tage (2026-12-12)
- [x] Blockierte Nutzer:innen: Liste in den Einstellungen zum Aufheben (2026-12-12)
- [x] Bug: „Folgen“ zeigte „Ihr seid jetzt Freunde!“ auch bei offener Anfrage (2026-12-12)
- [x] ESLint-Fehler in `apps/native` behoben, `pnpm lint` läuft in CI (2026-12-12)
- [x] Secrets (`KEYS/`, `apple-client-secret.mjs`) nach `~/Secrets/tennys/` verschoben (2026-12-11)
- [x] Repo-Struktur dokumentiert, `docs/decisions/`, `docs/rating.md`, dieses TODO angelegt (2026-12-11)
