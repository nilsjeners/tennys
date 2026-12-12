# 0006 – Melden und Blockieren

**Status:** gilt

## Kontext
Apple verlangt für Apps mit Nutzerinhalten (Guideline 1.2): Inhalte melden, Nutzer blockieren, Reaktion auf Meldungen innerhalb von 24 Stunden und Nutzungsbedingungen mit Null-Toleranz. Nutzerinhalte in Tennys: Kommentare und Spielerprofile (Name, @handle, Stadt, Foto).

## Entscheidung
- **Melden:** Kommentare (⋯ am Kommentar) und Profile (⋯-Menü im Profil). Gründe: Spam, Beleidigung/Belästigung, Unangemessen. Pro Meldender und Ziel nur eine offene Meldung.
- **Blockieren** kappt den Kontakt in **beide Richtungen**: Freundschaft und offene Anfragen werden gelöscht, keine neuen Anfragen (auch nicht per QR oder Herausforderung), Kommentare und Benachrichtigungen des anderen sind unsichtbar, er verschwindet aus der Suche. Rangliste und gemeinsame Matches bleiben, weil Matches unveränderlich sind ([0003](0003-matches-unveraenderlich.md)).
- Jede Blockierung erzeugt automatisch eine Meldung (Grund „blocked“), damit der Betreiber davon erfährt.
- **Bearbeitung** im Web-Admin (`apps/web/app/admin`, Login mit E-Mail + Passwort, Rolle `admin`): Kommentar löschen, Profilbild entfernen, Name zurücksetzen oder ohne Aktion schließen. Eine Aktion schließt alle offenen Meldungen zum selben Ziel.
- Jede neue Meldung schickt eine Push-Nachricht an alle Admin-Konten.
- Kein Wortfilter, solange das Review keinen verlangt.

## Konsequenzen
- Admins brauchen ein Passwort-Login (Google/Apple funktioniert im Web-Admin nicht) und Push-Benachrichtigungen in der App, sonst bleibt die 24-Stunden-Frist unbemerkt.
- Blockieren hat in der App noch keine Liste „blockierte Nutzer“; Aufheben geht über das Profil.
- Die Null-Toleranz-Klausel steht in `legal.terms.usage.body` (`convex/lib/locales.ts`). Eine Zeile in der Tabelle `translations` würde sie überschreiben.
