---
title: Abläufe
summary: Was passiert, wenn jemand etwas tut — Löschen, Einstellungen ändern, ein Formular absenden, etwas kopieren. Welche Bausteine dazugehören und in welcher Reihenfolge.
category: Erste Schritte
order: 3
updated: November 2026
---

Komponenten und Blocks zeigen, wie etwas aussieht. Diese Seite sagt, wann es passiert: was nach einem Klick geschieht, wann nachgefragt wird und wie eine Rückmeldung aussieht. Die Idee stammt aus Primer, das solche Abläufe getrennt von den Komponenten beschreibt.

## Löschen

Was sich nicht rückgängig machen lässt, wird vorher bestätigt.

1. Der Knopf heißt nach der Folge („Konto löschen“), nicht „Weiter“ oder „OK“.
2. Ein Klick öffnet ein [Modal](modal): Frage als Titel („Konto löschen?“), die Folge als Unterzeile („Ihre Merkliste und Kommentare werden entfernt.“), daneben „Abbrechen“ und die Aktion mit demselben Wort wie der Knopf.
3. Erst die Aktion im Modal löscht. Danach zeigt die Seite das Ergebnis (der Eintrag ist weg); eine Meldung nur, wenn das nicht zu sehen ist.

Lässt sich etwas wiederherstellen (Eintrag von der Merkliste nehmen), wird nicht nachgefragt: Es wird sofort entfernt, und eine [Toast Message](toast-message) bestätigt es, auf Wunsch mit einem Link (Eigenschaft action, etwa „Zur Merkliste“). Einen Knopf „Rückgängig“ in der Meldung gibt es noch nicht.

Vorlage: Block `confirm-delete`.

Prüfen: Kein Löschen ohne zweiten Schritt, außer es lässt sich rückgängig machen.

## Einstellungen ändern

Einstellungen wirken sofort.

1. Jede Einstellung ist ein [Toggle](toggle) mit einer Beschriftung, die die Einstellung nennt („Newsletter am Morgen“), nicht den Zustand.
2. Umlegen genügt; es gibt keinen „Speichern“-Knopf.
3. Keine Meldung nach dem Umlegen: Der Toggle zeigt den neuen Zustand selbst.

Was erst gemeinsam gilt (Adresse, Passwort), ist kein Toggle, sondern ein Formular (siehe unten).

Vorlage: Block `settings-list`, Seite `account-settings`.

Prüfen: Kein Toggle in einem Formular mit „Absenden“; kein Speichern-Knopf unter Toggles.

## Formular absenden

1. Eine Hauptaktion ([Button](button) Primary) am Ende, beschriftet mit dem, was passiert („Bestellen“, „Abonnieren“), nicht „Absenden“.
2. Fehler stehen direkt am Feld ([Input](input) mit Fehlertext), nicht oben gesammelt und nicht in einer Meldung. Den Fokus ins erste fehlerhafte Feld setzen; das übernimmt das Paket nicht selbst.
3. Nach dem Erfolg zeigt die Seite das Ergebnis (Bestätigungsseite) oder kurz eine [Toast Message](toast-message), wenn man auf der Seite bleibt.

Vorlagen: Blocks `order-form`, `newsletter-form`, Seite `subscription-order`.

4. Den Absenden-Knopf nicht sperren. Ein gesperrter Knopf sieht auf zeit.de aus wie ein aktiver und erklärt nicht, was fehlt. Pflichtfelder bekommen `required` ([Input](input), [Checkbox](checkbox)); dann sagt der Browser beim Absenden, was fehlt.

Prüfen: Jedes Pflichtfeld hat eine Beschriftung; jeder Fehler steht beim Feld; kein gesperrter Absenden-Knopf.

## Kopieren und Merken

Kleine Aktionen ohne Folgen bekommen eine kurze Rückmeldung.

1. Ein Klick führt die Aktion sofort aus, ohne Nachfrage.
2. Eine [Toast Message](toast-message) bestätigt sie („Link kopiert“) und verschwindet nach etwa vier Sekunden von selbst.
3. Ändert sich das Element selbst sichtbar ([Bookmark](bookmark) gefüllt), braucht es keine Meldung.

Vorlage: Block `copy-feedback`.

Prüfen: Keine Toast Message für Fehler in Formularen oder für etwas, das niemand ausgelöst hat.

## Wenn nichts da ist

Leere Listen (keine Treffer, leere Merkliste) sagen, warum sie leer sind und was man tun kann: „Keine Artikel zu ‚Atomkraft‘ in Ausgabe 51. Suchen Sie in allen Ausgaben.“ Dafür gibt es noch keine Komponente; bis dahin ein Satz im Abschnitt und ein [Text Button](text-button) für den nächsten Schritt.

Prüfen: Keine leere Fläche ohne Satz.
