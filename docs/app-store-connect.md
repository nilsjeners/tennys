# App Store Connect — Texte & Angaben

Copy-paste-Quelle für die App-Store-Einreichung. URLs gelten erst nach Production-Deploy der Landing Page (`apps/web`).

## URLs (DE + EN identisch)

| Feld | Wert |
|---|---|
| Datenschutz-URL (App-Datenschutz) | https://tennys.vercel.app/datenschutz |
| Support-URL | https://tennys.vercel.app/kontakt |
| Nutzungsbedingungen (EULA, in der Beschreibung verlinken oder als eigene Lizenzvereinbarung) | https://tennys.vercel.app/agb |
| Marketing-URL (optional) | https://tennys.vercel.app |

## Deutsch

**Schlüsselwörter** (99/100 Zeichen)

```
Tennis,Matches,Ergebnisse,Rangliste,Verein,Einzel,Doppel,Statistik,Spielstärke,Tennisverein,Turnier
```

**Beschreibung**

```
Tennys ist die App für alle, die Tennis spielen und wissen wollen, wo sie stehen.

MATCHES LOGGEN
Trag Einzel und Doppel in Sekunden ein, Satz für Satz. Gegner:innen und Doppelpartner:innen wählst du aus deinem Netzwerk, das Ergebnis landet sofort in der Historie aller Beteiligten.

RANGLISTE
Jedes Match fließt in deine Wertung ein. Einzel und Doppel werden getrennt gewertet, damit ein starkes Doppel dein Einzel nicht verfälscht. Vergleiche dich mit deinem Verein und deinen Freund:innen.

COMMUNITY
Vernetze dich mit Spieler:innen, folge den Matches deiner Leute im Feed, reagiere und kommentiere.

FORTSCHRITT SICHTBAR MACHEN
Deine Statistik zeigt Siege, Niederlagen und die Entwicklung deiner Wertung über die Saison.
```

## English (U.S.)

**Keywords** (98/100 characters)

```
tennis,match,score,tracker,ranking,club,singles,doubles,stats,rating,league,tennis partner,results
```

**Description**

```
Tennys is the app for everyone who plays tennis and wants to know where they stand.

LOG MATCHES
Enter singles and doubles in seconds, set by set. Pick opponents and partners from your network, and the result shows up instantly in everyone's match history.

RANKINGS
Every match counts towards your rating. Singles and doubles are rated separately, so a strong doubles run never skews your singles rating. Compare yourself with your club and your friends.

COMMUNITY
Connect with players, follow your people's matches in the feed, react and comment.

SEE YOUR PROGRESS
Your stats show wins, losses and how your rating develops over the season.
```

## App-Datenschutz (Fragebogen)

Tracking: **Nein** (keine Werbe-/Analyse-SDKs, keine Weitergabe an Data Broker).

Erhobene Daten — alle **mit Identität verknüpft**, **nicht für Tracking**:

| Datentyp | Zweck |
|---|---|
| Kontaktinfos → E-Mail-Adresse | App-Funktionalität |
| Kontaktinfos → Name (Anzeigename) | App-Funktionalität |
| Nutzerinhalte → Fotos oder Videos (Profilbild) | App-Funktionalität |
| Nutzerinhalte → Andere Nutzerinhalte (Matches, Beiträge, Kommentare, Reaktionen) | App-Funktionalität |
| Kennungen → Nutzer-ID | App-Funktionalität |
| Nutzungsdaten → Produktinteraktion (Tage und Zeitpunkt der App-Nutzung) | Analysen |
| Andere Daten → Andere Datentypen (Geschlecht, Spielhand, Spielstärke, Stadt) | App-Funktionalität |

## Screenshots (6,9"-iPhone, 1320 × 2868)

Erst aufnehmen, wenn das Prod-Deployment nur den Demo-Account enthält (sonst zeigt die Rangliste echte Personen). Ablauf: `apps/native/.env.local` auf Prod-URLs stellen, `pnpm web` starten, dann

```bash
cd apps/native
STORE_PW='<Demo-Passwort>' node scripts/store-screenshots.mjs ~/Desktop/tennys-screens review@<deine-domain>
```

Ergibt Spiele, Rangliste, Profil, Freunde. Danach `.env.local` wieder auf Dev stellen.

## Altersfreigabe (Fragebogen)

Alle Inhaltskategorien (Gewalt, Sexualität, Drogen, Glücksspiel, Horror, Medizin usw.): **Keine**.

| Frage | Antwort |
|---|---|
| Nutzergenerierte Inhalte | **Ja** (Kommentare, Profilbilder, Beiträge; Melden & Blockieren vorhanden) |
| Messaging/Chat | **Nein** (nur Kommentare unter Matches, keine Direktnachrichten) |
| Werbung | Nein |
| Unbeschränkter Webzugriff | Nein |
| Glücksspiel / Lootboxen | Nein |
| Altersüberprüfung / Kindersicherung | Nein |

Die Stufe berechnet Apple aus den Antworten.

## Demo-Account (App-Prüfung)

Im Prod-Deployment anlegen, nicht im Dev:

1. In der App (TestFlight-Build) mit E-Mail registrieren, z. B. `review@<deine-domain>`, Passwort aus dem Passwort-Manager. Profilname „Demo Spieler“.
2. Demo-Daten einspielen (Gegner, Matches, Rangliste):
   ```bash
   cd packages/backend
   npx convex run --prod seed:run '{"email":"review@<deine-domain>"}'
   ```
3. E-Mail und Passwort unter „Informationen zur App-Prüfung“ eintragen. Den Account nicht löschen, solange die App im Store ist (Apple prüft jedes Update).


„Enthält deine App Inhalte Dritter?“ → **Ja** (nutzergenerierte Inhalte: Beiträge, Profilbilder) → „Hast du die Rechte?“ → **Ja** (Nutzungsbedingungen).

## Kontaktinformationen (App-Prüfung)

Vor- und Nachname, Telefon, E-Mail der Ansprechperson für Apple. Zusätzlich **Anmeldung erforderlich** aktivieren und einen Demo-Account (E-Mail + Passwort) mit ein paar Matches hinterlegen, damit die Prüfer alle Funktionen sehen.

Hinweis für das Review (Notizen-Feld, Guideline 1.2):

```
Reporting and blocking: tap "⋯" next to any comment on a match, or "⋯" on another player's profile, to report the content or block the user. Blocking hides the user's comments, notifications and friend requests in both directions. Reports reach our moderators by push notification and are handled within 24 hours. The Terms of Use (Profile → Settings → Terms of Use) contain a zero-tolerance policy for objectionable content. Blocked users can be managed under Profile → Settings → Blocked users. Account deletion: Profile → Settings → Delete account.
```
