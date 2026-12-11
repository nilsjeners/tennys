# 0002 – Matches hängen am PlayerProfile, nicht am User

**Status:** gilt

## Kontext
Ein Coach soll Spieler anlegen können, die (noch) keinen Account haben. Wenn der Spieler sich später registriert, soll seine Match-Historie erhalten bleiben.

## Entscheidung
`User` = Login/Account. `PlayerProfile` = Tennis-Identität. Matches, Ratings und Snapshots referenzieren nur `PlayerProfile`. Ein Profil ohne `ownerUserId` ist „privat“; beim Claim per QR-Code wird nur `ownerUserId` gesetzt, die ID bleibt.

## Konsequenzen
- Claim verschiebt keine Daten.
- Code darf nie annehmen, dass User und Profil 1:1 sind; Besitz immer über `ownerUserId` prüfen.
- Ein Profil gehört höchstens einem Club (MVP-Vereinfachung).

Details: [`../tennys-datenmodell-skizze.md`](../tennys-datenmodell-skizze.md)
