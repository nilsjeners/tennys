# docs

Nur Markdown, kein Code.

| Datei | Inhalt |
|---|---|
| [`TODO.md`](TODO.md) | Kanban/To-do-Liste |
| [`rating.md`](rating.md) | Rating-Formel mit Beispielen |
| [`decisions/`](decisions/) | Entscheidungen (ADRs), eine Datei pro Entscheidung |
| [`tennys-datenmodell-skizze.md`](tennys-datenmodell-skizze.md) | Datenmodell |
| [`app-store-connect.md`](app-store-connect.md) | Texte für die App-Store-Einreichung |
| [`launch-runbook.md`](launch-runbook.md) | Schritte mit deinen Konten: Prod-Deployment, Secrets, Resend, OAuth, Push |

## Neue Entscheidung anlegen

Datei `decisions/NNNN-kurzer-titel.md`, fortlaufende Nummer, Aufbau:

```
# NNNN – Titel
**Status:** gilt | ersetzt durch NNNN | verworfen
## Kontext        – warum musste entschieden werden?
## Entscheidung   – was gilt jetzt?
## Konsequenzen   – was folgt daraus, was kostet es?
```

Alte Entscheidungen nicht löschen, sondern Status auf „ersetzt durch NNNN“ setzen.
