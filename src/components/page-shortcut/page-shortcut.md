---
status: draft
summary: Kleiner umrandeter Link, der mit einem Klick zu einer verwandten Seite oder einem Abschnitt springt — zum Beispiel „Zum Liveblog“.
a11y:
  - topic: Rolle
    text: Link (<a href>) — der Shortcut führt immer zu einem Ziel, er löst keine Aktion aus.
  - topic: Linkzweck
    text: Die Beschriftung nennt das Ziel und ist allein verständlich („Zu den Kommentaren“, nicht „Hier“).
  - topic: Icon
    text: Ein Icon ist nur Schmuck und trägt aria-hidden="true"; der Text sagt alles.
  - topic: Fokus
    text: Der Rahmen wird bei :focus dunkler. Ein eigener Fokusring ist im CSS nicht vorgesehen — bei Bedarf prüfen, ob der Browser-Standard reicht.
  - topic: Zielgröße
    text: Etwa 34px hoch — unter der Empfehlung von 44px; als Reihe mit Abstand setzen.
---

## Steckbrief

### Andere Namen

Seiten-Shortcut, Shortcut

### Nicht verwechseln mit

[Topic](topic): Schlagwort, das zu einer Themenseite führt. [Button](button): löst eine Aktion aus.

## Wann verwenden

- Als kurzer Sprung zu einer verwandten Seite oder einem Abschnitt: „Zum Liveblog“, „Alle Folgen“, „Zu den Kommentaren“.
- Neben oder unter einem Beitrag, wenn die Leser ein Ziel schnell finden sollen.
- Mit einem Icon vor dem Text, wenn es das Ziel sofort erkennbar macht.

## Wann nicht

- Für die wichtigste Aktion auf der Seite: dafür einen [Button](button).
- Für einen Link mitten im Fließtext: dort genügt ein normaler Link.
- Für ein Schlagwort: dafür ein [Topic](topic).
- Für mehrere Themen am Ende eines Artikels: dafür [Article Tags](article-tags).

## Häufige Fragen

**Ist der Page Shortcut ein Button?**
Nein. Er bringt Leser an einen anderen Ort und ist deshalb ein Link (`<a href>`). Eine Aktion wie „Speichern“ gehört in einen Button.

**Darf ich nur ein Icon zeigen?**
Nein. Die Beschriftung bleibt sichtbar, damit klar ist, wohin der Link führt. Das Icon unterstützt nur.

**Wie kommt der Hover zustande?**
Der Rahmen wird dunkler. Eine Fläche oder Farbänderung gibt es nicht.
