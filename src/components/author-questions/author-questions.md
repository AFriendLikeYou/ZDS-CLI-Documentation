---
status: draft
summary: "Fragebogen auf der Autorenseite — feste Fragen als h3, darunter je eine kurze Antwort."
a11y:
  - topic: Struktur
    text: "Jede Frage ist eine h3, damit man mit dem Screenreader von Frage zu Frage springen kann; die Antwort ist ein Absatz."
---

## Steckbrief

Nach der gespeicherten Autorenseite von zeit.de und ihrem Stylesheet (30.11.2026). Dort steht der Fragebogen im Profil des [Author Header](author-header), direkt unter der Biografie: sechs feste Fragen, je eine Antwort in wenigen Wörtern. Im Paket gehört er an die Stelle „Fragebogen“ des Author Header (`withQuestions=true`); allein, etwa ohne Autorenkopf, steht er als eigener Block in Inhaltsbreite.

### Andere Namen

Fragebogen, Autorenfragen, Steckbrief der Autorin, Über mich

### Nicht verwechseln mit

[Accordion](accordion): aufklappbare Fragen und Antworten (FAQ). Der Fragebogen ist immer offen.

## Wann verwenden

- Auf der Autorenseite, wenn die Person den Fragebogen ausgefüllt hat. Nur beantwortete Fragen zeigen.

## Wann nicht

- Für Hilfe-Fragen (FAQ): [Accordion](accordion).
- Für ein Interview im Artikel: Absätze mit fetten Fragen im Artikeltext.

## Wording

- Die Fragen bleiben wörtlich wie auf zeit.de, die Antworten sind kurz (ein Wort bis ein Satz).

## Entscheidungen und Verlauf

- 30.11.2026: Stelle „Fragebogen“ im Author Header (withQuestions), dort wie live im Profil unter der Biografie.
- 30.11.2026: Angelegt nach author.css und der gespeicherten Autorenseite. Auslöser: Gutachten zu den Vorlagen, der Fragebogen fehlte in der Vorlage author.
