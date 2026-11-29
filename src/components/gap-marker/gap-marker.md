---
status: draft
summary: "Sichtbare Lücke: grau und gestrichelt an der Stelle, wo dem Designsystem ein Baustein fehlt, mit Hinweis auf den Slack-Kanal #designsystem."
a11y:
  - topic: Rolle
    text: role="note". Screenreader lesen den Hinweis an seiner Stelle vor; er ist kein Bedienelement.
  - topic: Kontrast
    text: Titel in Textfarbe, Beschreibung Text/70 und Hinweis Text/55 auf Background/10, in Hell und Dunkel über 4,5 zu 1.
---

## Steckbrief

### Andere Namen

Lücke, Lücken-Hinweis, Platzhalter für fehlende Komponente, fehlender Baustein, Missing Component

### Nicht verwechseln mit

[Notice Box](notice-box): ein echter Hinweis für Leserinnen und Leser. Ein Entwurf aus `imagine` (`data-zds-draft`): etwas Ausgedachtes. Der Gap Marker zeigt, dass **nichts** da ist.

## Wann verwenden

- Wenn ein Element gebraucht wird, das es im Designsystem nicht gibt: an genau die Stelle, wo es hingehört. Nichts nachbauen.
- **Fläche** (Vorgabe) für einen ganzen Baustein, mit Name und einem Satz, was er können soll.
- **Band** (`layout=band`) für schmale Elemente wie ein Kursband oder eine Leiste: eine Zeile hoch, damit das Layout schon stimmt.
- **Reihe** (`layout=inline`) für ein fehlendes Teil neben anderen Bausteinen, etwa ein Menü neben einem Knopf.

## Wann nicht

- Für Hinweise an Leserinnen und Leser: dafür die [Notice Box](notice-box).
- Wenn die Person ausdrücklich einen Entwurf möchte: dann `imagine` (Entwurf mit `data-zds-draft`).
- Auf veröffentlichten Seiten: Der Gap Marker gehört in Entwürfe und Prototypen.

## Wording

- Name des Bausteins wie man ihn sucht: „Börsenticker“, „Teilen-Menü“, nicht „Komponente 1“.
- Beschreibung in einem Satz: was es zeigt und kann, ohne Lösungsvorschlag.

## Entscheidungen und Verlauf

- 29.11.2026 (Entscheidung Sören): Lücken stehen als Gap Marker statt als Satz „Lücke: …“. Grau hinterlegt, gestrichelte Linie rundum, Hinweis auf den Slack-Kanal #designsystem. Drei Layouts nach dem Vorschlag A (Fläche), B (Band), C (Reihe). Die Regel `gap-marker/plain-text` meldet Lücken, die noch als einfacher Satz dastehen.
