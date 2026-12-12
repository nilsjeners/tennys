# Rating-Formel (TPRS v2) – verständlich erklärt

Code: [`packages/backend/convex/lib/rating.ts`](../packages/backend/convex/lib/rating.ts) · Check: `node packages/backend/convex/lib/rating.test.mjs`

Alle Zahlen unten sind mit genau dieser Funktion gerechnet.

## Die Idee in einem Satz

Vor jedem Match zahlt jeder Spieler **10 % seiner Punkte in einen Pott**. Der Pott wird nach dem **Anteil an gewonnenen Games** wieder ausgezahlt.

Daraus folgt die wichtigste Faustregel:

> Du gewinnst Punkte, wenn dein Anteil an den Games größer ist als dein Anteil am Pott.

Der Stärkere zahlt mehr ein und muss deshalb auch deutlicher gewinnen, um zuzulegen.

## Grundregeln

| Regel | Wert |
|---|---|
| Startwert | 1000 |
| Untergrenze (Floor) | 100, nach oben offen |
| Pott-Beitrag | 10 % des eigenen Ratings |
| Gezählt wird | Summe **aller Games** (nicht Sätze). Tie-Break = 7:6 |
| Glättung | +1 Game pro Seite („Laplace“), damit 6:0 6:0 nicht 100 % zu 0 % ist |
| Einzel / Doppel | zwei komplett getrennte Ratings (`ratingSingles`, `ratingDoubles`) |
| Gerundet | auf ganze Punkte, jeder Spieler einzeln |

## 1. Einzel: etabliert gegen etabliert

```
Pott        = 10 % · rA  +  10 % · rB
Anteil A    = (GamesA + 1) / (GamesA + 1 + GamesB + 1)
neu A       = rA − 10 % · rA  +  Pott · Anteil A
```

**Beispiel:** A hat 1200, B hat 1000. A gewinnt 6:4 6:3 → Games 12:7 → geglättet 13:8.

- Pott = 120 + 100 = 220. A hat 54,5 % des Potts eingezahlt.
- A gewinnt 13/21 = 61,9 % der Games → bekommt 136.
- **A: 1200 − 120 + 136 = 1216 (+16)**, **B: 1000 − 100 + 84 = 984 (−16)**

Weitere Fälle mit denselben Spielern:

| Ergebnis | A (1200) | B (1000) |
|---|---|---|
| A gewinnt 6:4 6:3 | 1216 | 984 |
| A verliert 3:6 4:6 | 1164 | 1036 |
| Gleich viele Games | 1190 | 1010 |

Beachte die letzte Zeile: Bei gleich vielen Games verliert der Favorit Punkte, weil er mehr eingezahlt hat.

Zwei Gleichstarke (1000/1000), 6:0 6:0 → **1086 / 914**. Verlieren kann ein etablierter Spieler pro Match höchstens 10 %, mehr setzt er nicht ein. Gewinnen kann der Schwächere dagegen viel: 500 gegen 2000, Sieg 6:0 6:0 → **682 / 1818** (+36 %).

## 2. Einzel: das erste Match (Debüt)

„Neu“ heißt: Der Spieler hat in dieser Disziplin noch keinen Snapshot, also noch kein gewertetes Match.

**Neu gegen neu:** Beide bekommen 1000. Das Ergebnis ändert nichts. Ab dann sind beide etabliert.

**Neu gegen etabliert:** Der Neuling wird am Gegner kalibriert:

```
Vorsprung  = (GamesNeu − GamesEtabl) / (alle Games + 2)        ∈ (−1, 1)
f          = 10 % · tanh(2 · Vorsprung)                         ∈ (−10 %, +10 %)
neu Neuling     = rEtabliert · (1 + f)
neu Etablierter = rEtabliert · (1 − f)
```

`tanh` ist eine S-Kurve: Kleine Vorsprünge wirken fast linear, große laufen gegen 10 % aus, erreichen sie aber nie.

| Gegner | Ergebnis Neuling | Neuling | Gegner |
|---|---|---|---|
| 1000 | 6:0 6:0 | 1094 | 906 |
| 1000 | 6:4 6:4 | 1035 | 965 |
| 1000 | 4:6 4:6 | 965 | 1035 |
| 1500 | 6:4 6:4 | 1552 | 1448 |

Warum so und nicht wie im ursprünglichen Spec: [Entscheidung 0004](decisions/0004-debuet-deckel.md).

**Achtung, nicht nullsummig:** Beim Debüt bringt der Neuling neue Punkte ins System. In der letzten Zeile hatte nur der Gegner vorher Punkte (1500), danach existieren 3000. Punkte entstehen nur, wenn neue Spieler einsteigen (Debüt, neu gegen neu, Doppel-Neuling), und am Floor. Sonst ist jedes Match nullsummig (±1 durch Rundung).

## 3. Doppel

Gleiches Pott-Prinzip, nur in zwei Stufen:

1. Alle vier zahlen 10 % ein.
2. Der Pott geht nach Game-Anteil an die **Teams**.
3. Innerhalb des Teams wird nach **Vorschusskraft** verteilt, also im Verhältnis der Ratings vor dem Match.

Folge: Beide Partner ändern sich **um denselben Prozentsatz**. Der Stärkere bekommt absolut mehr, aber nicht relativ.

**Beispiel:** 1200 + 800 gegen 1000 + 1000, Ergebnis 6:4 6:4 (12:8 → 13:9).

- Pott = 120 + 80 + 100 + 100 = 400. Team A bekommt 13/22 → 236, Team B 164.
- **A1: 1222 (+22), A2: 815 (+15)**, beide ≈ +1,8 %
- **B1, B2: je 982 (−18)**

Neue Spieler zählen im Doppel einfach mit 1000. Eine Debüt-Kalibrierung wie im Einzel gibt es hier nicht.

## Was das System drumherum tut

- **Snapshot:** Jedes Match schreibt pro Spieler einen `strengthSnapshot` (vorher, nachher, Delta). Daraus entstehen Verlauf und Statistik.
- **Anzeige:** Die App zeigt die Änderung als Prozent (`pctDelta` = Delta / vorher, 1 Nachkommastelle). Ausnahme Einzel-Debüt: Dort zeigt das Match-Detail „Einstieg 1083“ (Wert nach dem Match), weil der Wert kalibriert und nicht von 1000 aus verändert wird.
- **Löschen:** Das letzte Match setzt alle Beteiligten auf den vorherigen Snapshot zurück, ohne Vorgänger auf 1000. Siehe [Entscheidung 0003](decisions/0003-matches-unveraenderlich.md).
- **Rundung und Floor:** Weil jeder einzeln gerundet wird, kann die Summe um ±1 abweichen. Wer unter 100 fallen würde, bleibt bei 100. Dabei entstehen ebenfalls Punkte.

## Wenn die Formel geändert wird

Ratings und Snapshots sind **abgeleitete Daten**. Jede Änderung an `rating.ts` macht alle gespeicherten Werte ungültig. Ein Recompute-Tool gibt es bewusst nicht in der App. Es braucht einen einmaligen Replay aller Matches außerhalb der App.
