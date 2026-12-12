# 0004 – Debüt im Einzel: Deckel bei ±10 %

**Status:** ersetzt durch [0008](0008-startwert-1000-ohne-kalibrierung.md) · ersetzte den ursprünglichen Spec (TPRS v2, §4.2)

## Kontext
Ursprünglich bekam ein neuer Spieler gegen einen etablierten `Rating des Gegners × Games-Verhältnis`, der Etablierte blieb unverändert. Ein 6:0 6:0 gegen einen 1000er ergab so 13000 Punkte.

## Entscheidung
Der Neuling wird auf das Rating des Etablierten **±höchstens 10 %** kalibriert. Die Höhe hängt über `tanh` vom Games-Vorsprung ab, ein Kantersieg kann die 10 % nie überschreiten. Der Etablierte bewegt sich spiegelbildlich (∓ gleicher Prozentsatz).

## Konsequenzen
- Keine absurden Debüt-Ratings mehr.
- Der Etablierte trägt jetzt Risiko gegen Neulinge (vorher Δ = 0). Das ist gewollt, **kein Bug**.
- Das Debüt ist nicht nullsummig, siehe [`../rating.md`](../rating.md).

Erklärung mit Beispielen: [`../rating.md`](../rating.md)
