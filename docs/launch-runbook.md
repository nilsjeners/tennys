# Launch-Runbook (App Store)

Schritte, die nur mit deinen Konten gehen (Convex, Apple, Google, Resend, Expo). Board: GitHub Project „Tennys – App Store Launch“.

Secrets liegen in `~/Secrets/tennys/` (nicht im Repo-Ordner): `KEYS/AuthKey_48V27N45Z5.p8` (Apple-Schlüssel), `apple-client-secret.mjs` (erzeugt die Client Secrets).

## 1. Convex Production-Deployment

Im Convex-Dashboard das Prod-Deployment öffnen, dann im Ordner `packages/backend`:

```bash
npx convex env set --prod BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
npx convex env set --prod GOOGLE_CLIENT_ID ...
npx convex env set --prod GOOGLE_CLIENT_SECRET ...
npx convex env set --prod APPLE_CLIENT_ID app.jeners.Tennys.services
npx convex env set --prod APPLE_CLIENT_SECRET ...        # Abschnitt 3
npx convex env set --prod APPLE_APP_CLIENT_SECRET ...    # Abschnitt 3
npx convex env set --prod RESEND_API_KEY ...             # Abschnitt 4
npx convex env set --prod EMAIL_FROM "Tennys <noreply@DEINE-DOMAIN>"
npx convex env set --prod MIN_APP_VERSION 1.0.0
```

Den Deploy Key (Production) in Vercel als `CONVEX_DEPLOY_KEY` hinterlegen. Der Build von `apps/web` deployt dann das Backend mit (`apps/web/vercel.json`).

## 1b. Domain `tennys.app` für die Website

Website (Landing, Rechtstexte, Admin) läuft auf Vercel, die Domain liegt bei Strato. Mail (`hallo@`, Resend auf `send.`) bleibt unberührt.

1. **Erst mergen:** Der PR mit `https://tennys.app` in `trustedOrigins` (`convex/auth.ts`) muss auf Prod sein, sonst scheitert der Admin-Login auf der neuen Domain.
2. **Vercel:** Projekt → Settings → Domains → `tennys.app` hinzufügen, dann `www.tennys.app` hinzufügen und auf `tennys.app` weiterleiten lassen. Vercel zeigt die nötigen DNS-Werte an.
3. **Strato** (DNS-Verwaltung von `tennys.app`):
   - A-Record `@` auf den Wert von Vercel (in der Regel `76.76.21.21`) statt `81.169.145.94`.
   - `www`: CNAME auf `cname.vercel-dns.com` (bzw. den Wert von Vercel).
   - MX, SPF, DKIM (`resend._domainkey`), `send` und `_dmarc` **nicht** anfassen.
4. Warten, bis Vercel bei beiden Domains „Valid Configuration“ zeigt (Zertifikat kommt automatisch). Test: `https://tennys.app/datenschutz` lädt, Admin-Login klappt.

`tennys.vercel.app` bleibt erreichbar und in `trustedOrigins`.

## 2. EAS (Production-Build)

Erledigt (12.12.2026): Die Backend-Adressen liegen als EAS-Umgebungsvariablen auf expo.dev, nicht im Repo. `eas.json` wählt sie pro Profil über `environment`:

| Profil | Umgebung | Backend |
|---|---|---|
| `production` | production | Prod (`vibrant-bullfrog-303`) |
| `preview` | preview | Dev (`frugal-kiwi-695`) |
| `development` | – | lokale `.env.local` über Metro |

Prüfen: `cd apps/native && eas env:list --environment production`.

Build und Over-the-Air-Update immer mit passender Umgebung, sonst landet die lokale `.env.local` (Dev) im Update für Prod-Nutzer:

```bash
cd apps/native
eas build --profile production --platform ios
eas update --channel production --environment production --message "..."
```

In `eas.json` unter `submit.production.ios` die `ascAppId` eintragen (App Store Connect → App → App-Informationen → Apple-ID). Beim ersten `eas submit` legt EAS den App-Store-Connect-API-Key an.

## 3. Apple Client Secrets (laufen nach max. 6 Monaten ab!)

**Dev: `APPLE_CLIENT_SECRET` läuft am 10.02.2027 ab** (danach kein Sign in with Apple im Web), `APPLE_APP_CLIENT_SECRET` am 10.06.2027 (danach kein Token-Widerruf beim Konto löschen). Kalender-Erinnerung ~2 Wochen vorher setzen.

Einmalig: `cd ~/Secrets/tennys && npm i jose`.

```bash
cd ~/Secrets/tennys
# Web-Flow (Services ID) → APPLE_CLIENT_SECRET
node apple-client-secret.mjs A6HZA96Q8F 48V27N45Z5 app.jeners.Tennys.services KEYS/AuthKey_48V27N45Z5.p8
# Native Flow (Bundle-ID) → APPLE_APP_CLIENT_SECRET, für den Token-Widerruf beim Konto löschen
node apple-client-secret.mjs A6HZA96Q8F 48V27N45Z5 app.jeners.Tennys KEYS/AuthKey_48V27N45Z5.p8
```

Beide Werte per `npx convex env set` (Dev ohne `--prod`, Prod mit) setzen. Neues Ablaufdatum hier eintragen.

## 4. Resend (Passwort-Reset-Mails)

1. Konto bei resend.com, Absender-Domain hinzufügen und DNS-Einträge (SPF/DKIM) setzen.
2. API-Key erzeugen, `RESEND_API_KEY` und `EMAIL_FROM` setzen (Abschnitt 1, für Dev ohne `--prod`).
3. Test: In der App „Passwort vergessen?“ → Mail kommt → Link öffnet die App → neues Passwort.

Ohne diese Variablen erscheint in der App die Erfolgsmeldung, aber es kommt keine Mail.

## 5. OAuth für Produktion

Dev-Einträge jeweils stehen lassen, Prod nur ergänzen.

- **Google Cloud Console** → APIs & Dienste → Anmeldedaten → OAuth-Client (Webanwendung) → „Autorisierte Weiterleitungs-URIs“ ergänzen:
  `https://vibrant-bullfrog-303.convex.site/api/auth/callback/google`
- **Google Cloud Console** → OAuth-Zustimmungsbildschirm / Zielgruppe: Veröffentlichungsstatus **„In Produktion“**. Im Status „Test“ können sich nur eingetragene Testnutzer anmelden.
- **Apple Developer** → Identifiers → Services IDs → `app.jeners.Tennys.services` → Sign in with Apple → Configure → ergänzen:
  - Domain: `vibrant-bullfrog-303.convex.site`
  - Return URL: `https://vibrant-bullfrog-303.convex.site/api/auth/callback/apple`
- **Apple Developer → App ID `app.jeners.Tennys`:** Capability „Sign in with Apple“ aktiv (EAS synchronisiert das beim Build). Die iOS-App meldet sich nativ an und braucht die Return URL nicht; Web und Android schon.

Prüfen (ohne Login): Die Anmeldung starten und schauen, ob Google/Apple die Seite anzeigen statt `redirect_uri_mismatch` / „Invalid web redirect url“. Claude kann das per `curl` testen.

## 6. Push (APNs)

`eas credentials` → iOS → Push Notifications: APNs-Key anlegen lassen oder `AuthKey_48V27N45Z5.p8` verwenden, falls er für APNs freigeschaltet ist. Danach auf einem TestFlight-Build testen: Freundschaftsanfrage von einem zweiten Konto → Push kommt an.

## 7. Admin

Dein Admin-Konto braucht im Prod-Deployment die Rolle `admin` und ein Passwort-Login für den Web-Admin:

```bash
cd packages/backend
npx convex run --prod users:setAdmin '{"email":"DEINE-MAIL","admin":true}'
```

 Push in der App erlauben, damit Meldungen ankommen (Apple erwartet eine Reaktion innerhalb von 24 Stunden).
