# A/B-Messung der Ideen aus BELLA, Braid, OpenUI und Co.

Stand 03.12.2026 (nachts, Claude). Ziel: jede Idee messen und nur behalten, was die Ergebnisse besser
macht. Schalter: `ZDS_EXP` (src/core/experiments.js). Ohne Schalter läuft alles wie vorher.

## Die Ideen und ihr Stand

| Schalter | Gruppe | Herkunft | Was sich ändert | Stand |
|---|---|---|---|---|
| `examples` | A | BELLA (BAD/GOOD/WHY) | Anleitung: Gegenbeispiele (+134 Tokens); check: „Falsch: … Richtig: …“ im Vorschlag | gebaut, **Agentenlauf offen** |
| `no-margin` | A | Braid (SEEK) | check: `style/component-margin`; Anleitung Regel 3 ohne margin (+26 Tokens) | gebaut, **Agentenlauf offen** |
| `strict-layout` | A | OpenUI (Card einziger Container) | Anleitung Regel 5: Layout nur aus Vorlage, Block, Section (+29 Tokens) | gebaut, **Agentenlauf offen** |
| `sibling` | B | OpenUI (gleiche Struktur im Kartenblock) | check: `grid/sibling-structure` | gebaut, getestet: 1 Treffer auf 34 Vorlagen (feed, siehe unten) |
| `layout2` | B | BELLA, impeccable, AIM | inspect: `layout/proximity`, `order`, `uneven-cards`, `cut-text`, `edges` (info) | getestet 03.12. auf dem Mac: alle vier Fälle gefunden, **0 Fehlalarme** auf allen Seiten-Vorlagen (320/1280 px); `edges` (info) ohne eigenen Fall |
| – | – | Atlassian (suggest) | nächstes Token bei festen Abständen | **gab es schon** (`style/fixed-spacing` nennt die Nachbarstufen) |
| – | C | BELLA | Drift-Test, Figma-Parität, Kontrastpaare, Lücken-Reihenfolge | immer an, in `npm test` |

Die kompakte Plan-Sprache (OpenUI Lang, etwa die Hälfte der Tokens) ist zurückgestellt: Sie spart nur
beim Streamen, ein Agent baut damit nicht besser.

## Was ohne Agenten schon feststeht

- **Gegenbeispiele kamen beim Agenten nicht an.** Das Feld `example` am Befund zeigen weder die Textzeilen
  des MCP noch die knappen Daten (lean.js), nur `message` und `suggestion`. Deshalb steht das Beispiel jetzt
  im Vorschlag selbst.
- **`grid/sibling-structure` auf den Vorlagen:** ein Treffer, `feed` („Podcasts denen Sie folgen“): ein
  Hinweis-Kärtchen ohne Bild neben drei Podcast-Covern. Entscheidung offen: gewollt (dann zds-ignore mit
  Grund in die Vorlage) oder ein Fall für die Regel. Varianten `--is-…` zählen nicht (sagen was, nicht wie).
- **Kosten der Anleitung:** Basis 8.619 Zeichen (~2.155 Tokens); alle drei A-Ideen zusammen +757 Zeichen.
- **Die bisherigen Aufgaben stehen an der Decke** (Runden 10–18 fast alle 100). Deshalb vier neue, schwere
  Aufgaben ohne Vorlage in `tasks-ab.json`: ungerade Teaserzahl, Teaser ohne Bild, sehr lange Titel,
  ungleich lange Abo-Karten.
- **score.js zieht für Layout-Befunde von inspect nichts ab** (nur für Überlauf). ab.mjs zeigt sie deshalb
  als eigene Spalte. Ob sie in die Punkte gehören, nach dieser Messung entscheiden (sonst sind alte und
  neue Runden nicht vergleichbar).
- Neue Regeln hinter Schaltern stehen noch nicht in Manifest und Doku; `zds-ignore` kennt sie erst, wenn sie
  übernommen sind.

## So läuft die Messung (auf dem Mac, braucht claude-CLI und Chrome)

```sh
npm test                                   # inkl. test/inspect-layout2.test.js (Chrome, einige Minuten)
node evals/ab.mjs                          # Plan: 4 Varianten × 4 Aufgaben × 2 Läufe = 32 Läufe
node evals/ab.mjs --run                    # starten; Ergebnis in evals/runs/ab-<datum>/ergebnis.md
node evals/ab.mjs --score-only <ordner>    # nur neu bewerten und vergleichen
```

Gruppe B zuerst: `npm test` zeigt, ob `layout2` auf den Vorlagen still bleibt und seine Fälle findet.
Erst dann lohnt der Agentenlauf, weil ab.mjs alle Varianten mit `ZDS_EXP=sibling,no-margin,layout2`
bewertet (gleiche Messlatte für alle).

Nach Microsoft Mini-Foundry (03.12.): **bestanden** (kein Fehler aus check, kein Überlauf) ist eine
Sperre, die keine Punktzahl ausgleicht; der Paarvergleich bewertet vier feste Dimensionen von 0–4
(Gruppierung, Rhythmus, Gleichförmigkeit, Lesbarkeit); ergebnis.md listet die schwächsten Läufe mit Bildern.

Entscheidungsregel: Eine Idee bleibt, wenn sie im Mittel besser ist (Punkte, Befunde, Paarvergleich) und
bei keiner Aufgabe deutlich schlechter. Bewährt: Schalter entfernen, Regel in COMPOSITION_RULES bzw. in
die Anleitung. Durchgefallen: Idee samt Schalter löschen.
