# 0009 – Kommentare hängen am Match, keine Posts zum Launch

**Status:** gilt (Stand 12.12.2026)

## Kontext
CLAUDE.md und TODO führten einen Widerspruch: „Kommentare nur an Posts“ gegen `comments.matchId` im Schema. Das Datenmodell hängt Kommentare bewusst ans Match, „nur am Post“ galt für Bilder. Posts gibt es in der App nicht, die Tabellen `posts` und `media` sind ungenutzt.

## Entscheidung
- Kommentiert werden nur Matches. Es gibt keine Posts als eigene Funktion.
- Fotos kommen eventuell später, dann am Match. Wie (über `posts`/`media` oder direkt), wird beim Bauen entschieden.
- Store-Angaben nennen keine „Beiträge“ (Guideline 2.3.1).

## Konsequenzen
- Schema bleibt unverändert, `posts`/`media` bleiben für später.
- Melden & Blockieren ([0006](0006-melden-und-blockieren.md)) deckt Kommentare und Profile ab, das reicht.
