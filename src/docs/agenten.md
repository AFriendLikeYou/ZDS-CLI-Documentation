---
title: So arbeiten Agenten mit dem Designsystem
summary: Warum KI-Assistenten mit diesem Paket verlässlich bauen — vom Code als Quelle über Komponenten, Blocks und Seiten bis zur Prüfung und dem Blick auf das Ergebnis.
category: Erste Schritte
order: 1
updated: November 2026
---

KI-Assistenten bauen inzwischen einen großen Teil unserer Oberflächen. Sie machen dabei ähnliche Fehler wie neue Kolleginnen und Kollegen: Sie bauen nach, was es schon gibt, schreiben feste Werte statt Tokens und gestalten Komponenten um. Dieses Paket ist so gebaut, dass diese Fehler gar nicht erst entstehen oder sofort auffallen.

## Der Code ist die gültige Fassung

Was im Paket steht, gilt. Figma-Entwürfe, Screenshots und alte Seiten sind Kopien, die mit der Zeit abweichen. Agenten arbeiten mit Code und lesen deshalb direkt das Paket: über die CLI (`npx zds …`), über den MCP-Server oder über diese Website.

Figma bleibt der Ort für Entwürfe und Erkundung. Was daraus ins System kommt, steht danach im Paket, und der Abgleich zeigt, wo Figma und Code auseinanderlaufen.

## Drei Ebenen, eine Richtung

| Ebene | Was | Beispiel |
|---|---|---|
| Komponente | ein Baustein ohne Produktlogik | Button, Input, Toggle |
| Block | eine fertige Kombination weniger Komponenten | Newsletter-Anmeldung, Bestellformular |
| Seite | ein ganzer Startpunkt aus Rahmen, Abschnitten und Blocks | Ressortseite, Abo bestellen |

Dazu kommen die Layout-Bausteine Page, Section, Grid und Stack, mit denen Seiten und Blocks angeordnet werden.

Die Ebenen bauen nur nach unten aufeinander auf: Seiten nutzen Blocks und Komponenten, Blocks nutzen Komponenten, nie umgekehrt. Ein Agent erkennt so an Namen und Ort, was er vor sich hat.

**Wann etwas ins System kommt:** sobald zwei unabhängige Stellen dieselbe Kombination brauchen. Vorher bleibt sie dort, wo sie entstanden ist.

## Namen sagen, was etwas ist

Agenten suchen zuerst nach Namen. Wer eine Karte braucht, sucht nach „card“. Deshalb heißen Komponenten nach dem, was sie sind (Button, Teaser, Toggle), nie nach einer Seite oder Variante. Varianten stehen in Eigenschaften: `--set variant=primary` statt einer neuen Klasse.

Für die Suche nach Bedeutung gibt es `zds suggest` und `zds build`: Sie finden auch über andere Namen („Häkchen“ führt zur Checkbox, „Schalter“ zum Toggle) und sagen ehrlich „keine“, wenn nichts passt.

## Feste Auswahl statt freier Werte

Jede Eigenschaft hat eine feste Auswahl. Ein Button ist Default, Primary oder Z+, nichts dazwischen. Agenten halten sich an solche Listen gut, und die Prüfung meldet jeden Wert, den es nicht gibt, mit einem Vorschlag.

Eigenes CSS darf eine Komponente nur **platzieren** (Abstand nach außen, Breite, Platz im Raster), nie umgestalten. Was eine Komponente aussehen lässt, kommt aus ihren Varianten.

## Pflichtteile

Manche Komponenten bestehen aus mehreren Teilen. Ein Accordion ohne seinen Inhaltsteil sieht zugeklappt richtig aus, öffnet sich aber nicht. Deshalb hat jede Komponente ihre Pflichtteile; fehlt einer, meldet die Prüfung das, und die Doku nennt sie schon in der Kurzfassung.

## Tokens mit Bedeutung

Grundfarben wie `color-general-…` sagen, wie etwas aussieht, aber nicht, wofür es da ist. Die Rollen-Tokens (`color-text-…`, `color-background-…`, `color-border-…`) sagen den Zweck und wechseln im dunklen Modus von selbst. Agenten sehen den Bildschirm meist nicht; ein Name wie „Text, Abstufung 70“ hilft ihnen mehr als ein Farbwert. Dasselbe gilt für Abstände, Radien und die Layout-Werte von zeit.de.

## Die Doku hat mehrere Schichten

1. **Kurzverzeichnis** (`zds index`, steht in der `AGENTS.md` des Projekts): alle Komponenten, Blocks und Seiten-Vorlagen mit einer Zeile Zweck, der Ablauf und die wichtigsten Regeln. Ein Agent liest es bei jeder Aufgabe.
2. **Anleitung** (`zds guide`, Skill „zds“): der kurze Kern, den ein Agent immer liest: Einbinden, Ablauf, die zehn wichtigsten Regeln, Selbstkontrolle, Bericht und ein Verzeichnis. Alle Regeln mit ihren Ausnahmen, die Verwechslungen und die ausführlichen Verzeichnisse stehen in `dist/reference.md` (im MCP-Server `zds://reference`).
3. **Prüfung** (`zds check`, nach jedem Bearbeiten automatisch über den Hook): findet feste Werte, nachgebaute Elemente, umgestaltete Komponenten, fehlende Teile. Jede Meldung sagt, was stattdessen gilt.
4. **Website**: dieselben Inhalte für Menschen, jede Seite auch als Markdown für Agenten.
5. **MCP-Server**: dieselben Befehle als Werkzeuge, für Agenten, die nicht auf dem Rechner arbeiten.

Regeln sind so genau wie möglich formuliert. „Keine festen Abstände, nur `var(--z-ds-space-…)`“ lässt weniger Spielraum als „bitte zurückhaltend gestalten“. Wo es Ausnahmen gibt, stehen sie bei der Regel.

## Erst bauen, dann ansehen

Die Prüfung sieht das Markup, nicht die Seite. Eine Seite kann ohne Befund sein und trotzdem auf dem Handy seitlich überlaufen. Deshalb gehört zu jeder ganzen Seite `zds inspect`: Die Seite wird bei 320, 768 und 1280 px geöffnet und bei 1280 px zusätzlich im Dunkelmodus (`--dark all` für jede Breite, `--dark off` für keine). Überlauf wird gemeldet, im Dunkelmodus auch Text, der sich kaum vom Hintergrund abhebt (Kontrast unter 3:1; Text auf Bildern, Verläufen und durchsichtigen Flächen wird nicht gemessen, sondern gezählt). Der Agent bekommt Bilder, die er sich ansieht, auch das dunkle.

Was nicht angesehen wurde, heißt im Bericht „ungeprüft“. Geprüft und ungeprüft stehen getrennt.

## Wie wir messen, ob es wirkt

Im Ordner `evals/` liegen Aufgaben, wie eine Designerin sie formulieren würde. Agenten bauen sie nur über das Paket, eine feste Bewertung zählt Befunde, Überlauf, fehlende Bausteine und nicht genannte Lücken. Was Agenten dabei wiederholt falsch machen, wird zu einer neuen Regel oder einem neuen Block.

Dazu kommt ein **Maßvergleich mit zeit.de**: Dieselbe Messung läuft in einer gespeicherten zeit.de-Seite und in der Seite des Agenten, bei vier Breiten. Gemessen werden Bildbreiten, die Lage von Kicker und Titel, Schriftgrößen, Zeilenhöhen, Ausrichtung und Abstände.

Im November 2026 baute ein Agent mit dem Paket die Politik-Seite **ohne eine einzige Abweichung**. Ein zweiter Agent bekam dieselbe Aufgabe ohne Paket, nur mit den Original-Stylesheets von zeit.de: **36 Abweichungen**. Die Stylesheets allein sagen nicht, welche Klassen zusammengehören. Das sagen erst die Komponenten, die Vorlagen und die Prüfung.

## Einen guten Auftrag schreiben

Agenten treffen am besten, wenn der Auftrag die Bausteine nennt und sagt, was sich ändern soll, nicht nur, wie es am Ende aussehen soll.

- Weniger gut: „Mach den Kopf wie auf dem Bild.“
- Besser: „Im Page Header die Einleitung weglassen, sonst nichts ändern.“
- Weniger gut: „Eine schöne Anmeldung für den Newsletter.“
- Besser: „Block newsletter-form in einen eigenen Abschnitt, Überschrift ‚Newsletter‘.“

## Woher die Ideen stammen

Der Aufbau folgt dem, was sich bei agentenfähigen Designsystemen bewährt hat: Jakub Krehels Beschreibung eines solchen Systems (Interfaces, Ausgabe 21) mit seinen Prüfregeln „outtrue“, Metas Designsystem Astryx (Vorlagen, Blocks, `build`) und Vercels Messung, nach der ein kurzes Verzeichnis in der `AGENTS.md` besser wirkt als Skills allein.

Dazu kommen einzelne Ideen aus anderen Systemen:

- **Primer (GitHub):** Abläufe wie Löschen oder Absenden als eigene Doku-Seite, getrennt von den Komponenten; Seiten müssen ab 320 px funktionieren; interne Werte einer Komponente gehören nicht in fremdes CSS.
- **Carbon (IBM):** Erst den Plan nennen und bei Lücken fragen, dann bauen; erfundene Komponenten über die Werkzeuge prüfen statt hinnehmen.
- **shadcn/ui:** Jede Seite der Doku auch als Markdown, dazu `llms.txt`; Agenten erfinden vor allem Eigenschaften aus anderen Bibliotheken, deshalb steht jede Eigenschaft mit fester Auswahl im Paket.
- **Christine Vallaure, Smashing Magazine:** Der Code ist die Quelle, Figma ein Spiegel; was sich nicht ausdrücken lässt, wird als Lücke festgehalten; veraltete Doku soll von selbst auffallen (bei uns: Tests, die Links und Klassennamen in den Texten prüfen).
