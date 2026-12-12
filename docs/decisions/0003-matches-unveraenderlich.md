# 0003 – Matches sind unveränderlich, nur das letzte ist löschbar

**Status:** gilt

## Kontext
Jedes Match verändert Ratings. Ein nachträglich editiertes altes Match würde alle späteren Ratings aller Beteiligten falsch machen.

## Entscheidung
- Matches können nach dem Anlegen nicht bearbeitet werden.
- Löschen geht nur, wenn das Match für **alle** Beteiligten das jüngste Match **derselben Disziplin** ist, und nur durch den Ersteller.
- Löschen entfernt atomar: Match, MatchResult, die StrengthSnapshots dieses Matches (plus Kommentare/Reaktionen) und setzt jedes Rating auf den vorherigen Snapshot zurück (ohne Vorgänger: 1000).

## Konsequenzen
- Kein Neuberechnen der ganzen Historie nötig.
- Tippfehler im Ergebnis: löschen und neu eintragen, solange es das letzte Match ist.

Code: `remove` in `packages/backend/convex/matches.ts`.
