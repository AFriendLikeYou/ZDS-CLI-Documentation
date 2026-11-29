---
status: draft
summary: Navigationspfad am Ende eines Artikels — Startseite, Ressort, aktueller Artikel, getrennt durch Schrägstriche.
a11y:
  - topic: Rolle
    text: Ein <nav>, benannt durch eine versteckte Überschrift („Navigationspfad“). Die Stufen sind eine Liste.
  - topic: Aktuelle Seite
    text: Die letzte Stufe ist kein Link und trägt aria-current="page" (Ergänzung des Pakets).
  - topic: Trenner
    text: Die Schrägstriche kommen aus dem CSS und werden nicht als Inhalt vorgelesen.
---

## Steckbrief

### Andere Namen

Brotkrumen, Navigationspfad, Pfad, `.breadcrumbs` (Klasse auf zeit.de)

### Nicht verwechseln mit

[Article Tags](article-tags): Schlagworte zum Thema, keine Position in der Seitenstruktur.

## Wann verwenden

- Am Ende eines Artikels, im Fuß der Seite: zeigt, wo der Artikel steht, und führt zurück zum Ressort.

## Wann nicht

- Als Hauptnavigation: dafür den [Header](header).
- Mit mehr als drei Stufen: zeit.de zeigt auf Artikeln Startseite, Ressort und Artikel, auf Ressortseiten nur Startseite und Ressort (`levels=two`).

## Entscheidungen und Verlauf

- 29.11.2026: Die erste Stufe ist setzbar (`home`, `homeHref`). Vorgabe bleibt „Aktuelle Nachrichten“ wie auf zeit.de; Agenten hatten für andere Auftritte (Archiv, Börse) das Markup von Hand geändert.
- 28.11.2026 (Audit, Entscheidung Sören): Die id-Eigenschaft heißt in allen Komponenten `id` (vorher ein eigener Name). Steht die Komponente zweimal auf einer Seite, braucht jede eine eigene `id`.
- 28.11.2026: zweistufige Fassung (`levels=two`) nach dem Fuß der gespeicherten Politik-Seite („Aktuelle Nachrichten / Politik“).

- 28.11.2026: aus `breadcrumbs.css` von zeit.de übernommen und mit der gespeicherten Artikelseite abgeglichen; dort steht der Pfad im Seitenfuß. Klassen auf `z-` umbenannt.
- Ergänzt vom Paket: `aria-current="page"` an der letzten Stufe, Link-Reset. Weggelassen: die Schema.org-Angaben (itemscope, itemprop).
