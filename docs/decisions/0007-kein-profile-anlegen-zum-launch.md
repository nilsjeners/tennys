# 0007 – Zum Launch keine Profile für andere, keine QR-Übernahme

**Status:** gilt (Stand 12.12.2026)

## Kontext
Das Datenmodell ([0002](0002-match-referenziert-playerprofile.md)) sieht vor, dass Trainer:innen Profile für Spieler:innen anlegen, die diese später per QR-Code übernehmen. Gebaut ist davon nichts: Keine Funktion legt Profile ohne Besitzer an (nur Seed-Daten), `claimToken` fehlt im Schema. Die Store-Beschreibung hatte beides beworben.

## Entscheidung
- Zum Launch kann niemand Profile für andere anlegen, und es gibt keine QR-Übernahme.
- Der Abschnitt „Für Trainer:innen“ und der QR-Satz sind aus den Store-Texten gestrichen (Guideline 2.3.1: nur beschreiben, was die App kann).
- Datenmodell bleibt unverändert, damit das Feature später ohne Migration nachkommen kann.

## Offen für später
Wer darf anlegen (Tendenz: nur Rolle „coach“), wer darf übernehmen, wie lange gilt ein QR-Code.
