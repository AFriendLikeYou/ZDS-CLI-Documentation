---
status: draft
summary: Seitenkopf von zeit.de — Menü-Knopf links, Logo in der Mitte, Abo-Link und Konto rechts, darunter eine Leiste mit Liveblog und Themen. Das Menü klappt mit Suche und Ressorts auf.
a11y:
  - topic: Rolle
    text: Ein <header>. Menü und Nutzermenü sind <nav> mit Namen; die Knöpfe zeigen mit aria-controls darauf und sagen mit aria-expanded, ob sie offen sind.
  - topic: Logo
    text: Ein SVG mit aria-label. Auf Übersichtsseiten als <h1> mit dem Seitentitel (logoHeading), auf Artikelseiten nicht.
  - topic: Tastatur
    text: Escape schließt ein offenes Menü und gibt den Fokus an den Knopf zurück; ein Klick daneben schließt es auch (header.js).
  - topic: Fokus
    text: 2px-Rahmen in focus-100 an allen Bedienelementen im Kopf, nur bei Tastaturbedienung (focus-visible).
---

## Steckbrief

### Andere Namen

Kopf, Seitenkopf, Kopfzeile, Navigation, Menü, Masthead, `.header`, `.navigation` (Klassen auf zeit.de)

### Nicht verwechseln mit

[Page Header](page-header): der Kopf eines Seiteninhalts mit Titel, unterhalb dieses Seitenkopfs. [Search Form](search-form): die große Suche auf der Suchseite; hier steckt nur ein kleines Suchfeld im Menü.

## Wann verwenden

- Durchsichtig (`transparent=true`) über dem Bildkopf eines Artikels ([Article Header](article-header) mit `layout=fullwidth`), wie auf zeit.de.
- Einmal ganz oben auf jeder Seite, innerhalb von [Page](page) vor dem Inhalt. Page gibt die Seitenbreite vor; auf breiten Bildschirmen ragt das Menü wie auf zeit.de 32 px über den Rand des Kopfes hinaus und braucht diesen Rahmen.
- Eingeloggt (`signedIn=true`) auf Seiten, die nur Angemeldete sehen, etwa Konto, Merkliste oder „Folgen verwalten“: kein „Abo testen“, der Konto-Knopf heißt „Konto“, das Nutzermenü zeigt Dank, Merkliste, Gefolgte Inhalte, Kommentare und die Konto-Links. Den Text unter dem Dank (`promoText`) zum Abo passend setzen.

## Wann nicht

- Mehrmals auf einer Seite.
- Für den Kopf eines Bereichs mit Überschrift: dafür [Section](section) oder [Page Header](page-header).
- Für Apps ohne zeit.de-Marke: dafür gibt es noch keine Komponente.

## Häufige Fragen

**Woher kommt das Logo?**
Das Logo ist das Sprite-Symbol `svg-logo-zeit`. Es steckt im vollen Sprite (`dist/icons-sprite.svg`); ein Sprite nur mit den Symbolen der Seite liefert `zds icon --sprite logo-zeit,menu,search,…` (MCP: `zds_icon` mit `sprite`). Ohne das Symbol bleibt die Mitte des Kopfes leer.

**Darf ich das Logo anderswo verwenden?**
Nein. Das Logo ist eine Marke der ZEIT. Es gilt nur für Seiten der ZEIT und darf nicht verändert, nachgezeichnet oder für andere Angebote verwendet werden. Für Druck und andere Formate gibt es die offiziellen Dateien bei den Marken-Downloads.

## Noch nicht umgesetzt

- **Eingeloggt ohne Abo:** `signedIn` zeigt das Nutzermenü für Abonnentinnen und Abonnenten (Dank, „Inhalte entdecken“). Für Eingeloggte ohne Abo zeigt zeit.de dort ein Abo-Angebot; dafür liegt keine gespeicherte Seite vor.
- **Personen-Icon am Konto-Knopf:** zeit.de zeigt eingeloggt nur ein Personen-Icon; es fehlt im Icon-Paket, deshalb steht „Konto“ als Text.

## Entscheidungen und Verlauf

- 30.11.2026 (Entscheidung Sören): Eingeloggter Zustand als Schalter `signedIn`, nach `navigation.css` und zwei eingeloggt gespeicherten Seiten von zeit.de („Verwalten“, „Schlagzeilen“, beide mit gleichem Nutzermenü). Reihenfolge und Texte wie dort: Dank mit „Inhalte entdecken“ (Button `variant=zplus` als Link), Merkliste, Gefolgte Inhalte und Kommentare ([Text Button](text-button) als Link mit Icon), „Ihr ZEIT Konto“ mit Mein Konto, E-Paper, Ausgabenarchiv, Abmelden, zuletzt das Erscheinungsbild. Umbenannt: `.navigation-promo__title` heißt `.z-header__promo-title`, `.navigation-promo__text` heißt `.z-header__promo-text`, `.navigation-icon-link` heißt `.z-header__icon-link`, `.navigation__username` heißt `.z-header__username`. Weggelassen: der leere Untertitel (`.navigation-promo__subtitle`), die Klasse `navigation-link--logout` (in navigation.css ohne Regel), Tracking-Parameter am Link „Inhalte entdecken“, die schema.org-Attribute. Der Konto-Knopf zeigt „Konto“ als Text statt des Personen-Icons. Zustand `account` (Nutzermenü offen) für Vorschau und Doku ergänzt.
- 28.11.2026 (Audit, Entscheidung Sören): Die id-Eigenschaft heißt in allen Komponenten `id` und ist neu; die inneren ids entstehen daraus. Steht die Komponente zweimal auf einer Seite, braucht jede eine eigene `id`.
- 28.11.2026 (Regel-Audit): Themen und Liveblog der Leiste sind setzbar (`topicLinks`, `liveblog`, je „Name|Adresse“, Themen durch Semikolon getrennt); vorher blieben die Beispielthemen auf vielen Agenten-Seiten stehen. Nur http(s), Pfade und Anker gelten als Ziel; Namen und Adressen werden escaped. Ohne echte Themen `topics=false`.
- 28.11.2026 (Audit): Das Suchfeld im Menü zeigt den Tastaturfokus mit einem Rahmen in focus-100; vorher sah Fokus aus wie Hover. Die Menühöhe auf dem Handy rechnet mit `--nav-height`, das header.js beim Öffnen setzt.
- 28.11.2026: aus `navigation.css` von zeit.de übernommen und mit der gespeicherten Politik-Seite abgeglichen. Alles in einem Block zusammengefasst: `.navigation__area` heißt hier `.z-header__area`, `.navigation-link` heißt `.z-header__link`, `.navigation-search__input` heißt `.z-header__search-input`, `.navigation-topics__link` heißt `.z-header__topics-link`.
- 28.11.2026: Variante `transparent` ergänzt (zeit.de `.header--transparent`, gespeicherte Artikelseite mit Bildkopf). Das Skript setzt dafür `data-open` am Kopf, solange ein Menü offen ist.
- Weggelassen: Panorama-Bilder auf Übersichtsseiten, Ein- und Ausblenden beim Scrollen, Druckansicht, Abo-Werbung im Nutzermenü, die Logos von Wochenmarkt und Campus, das Banner der semantischen Suche, die Abschnitte „ZEIT Shop“, „Studium“, „Karriere“, „Verlagsangebote“ und „Anzeigen“ im Menü.
- Abweichungen des Pakets: Der Konto-Knopf zeigt „Anmelden“ als Text, weil ein Personen-Icon im Icon-Paket fehlt. Das Nutzermenü ist aus [Button](button) und [Button Group](button-group) zusammengesetzt. Das Logo kommt als Sprite-Symbol `#svg-logo-zeit` (siehe unten).
- Das Skript (`header.js`) folgt dem Markup; das Original lag nicht vor.
- 28.11.2026: Logo als Symbol ins Sprite des Pakets aufgenommen. Quelle ist `src/foundations/logo-zeit.svg`, übernommen aus dem Symbol `svg-logo-zeit` der gespeicherten Politik-Seite, damit viewBox und Maße zum Kopf passen. Die Marken-Downloads der Website bleiben davon unberührt.
