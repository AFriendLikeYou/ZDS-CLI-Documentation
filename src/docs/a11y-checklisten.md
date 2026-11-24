---
title: Checklisten
summary: "Die wichtigsten Prüfpunkte je Thema zum Abhaken — für Design, Redaktion und Entwicklung."
category: Accessibility
order: 18
mark: "✓"
updated: April 2026
source: "Figma ☞ ZDS Guidelines (WIP) / Foundations / Accessibility / Checklist"
figma: https://www.figma.com/design/1BG47xGN5ygQ5eZdWSj6fV/%E2%98%9E-ZDS-Guidelines--WIP-?node-id=12-3285
---

## Checklist Basics

### Inputs u. Labels

- [ ] Feedback erscheint am jeweiligen Input-Feld
- [ ] Fehlerhinweise nicht nur über Farbe kommunizieren
- [ ] Einfache, klare Sprache  
      z.B. klare Fehlermeldungen
- [ ] Anforderungen außerhalb des Textfeldes, keine Placeholder
- [ ] 3:1 Kontrast der Inputfelder
- [ ] Pflichtfelder markieren

### Barrierefreie Medien

- [ ] Videos ohne Ton: Audiodeskriptionen o. deskriptives Transkript
- [ ] Audios ohne Video: vollständiges Transkript
- [ ] Synchronisierte Medien: Untertitel u. Audiodeskriptionen  
      Optional: deskriptives Transkript
- [ ] Bilder, Icons, Grafiken und Illustrationen: beschreibenden Alt-Text. Redundanz vermeiden
- [ ] Fehlerhinweise nicht nur über Farbe kommunizieren
- [ ] Closed Captions (Untertitel) sind anpassbar  
      z. B. Schriftart, Schriftgröße, Hintergrundfarbe
- [ ] Screenreader können Bedienelemente / Inhalte erfassen und wiedergaben
- [ ] Dynamische Inhalten lassen sich manuell steuern  
      Start und Pause; kein Autoplay
- [ ] Keine photosensitiven Inhalte / kein Autoplay (Warnung einblenden)

### Allgemeine Tips

- [ ] Farbkontrast: für normalgroße Schrift 4.5:1, sonst min. 3:1
- [ ] Nicht nur über Farben kommunizieren
- [ ] Luminous Colors für Links: 3:1 gegen Schwarz und 5:1 gegenüber Weiß erfüllen  
      Alternativ anderer Style
- [ ] Safespace / Klickfläche: min. 24 x 24 px; bestenfalls 44 x 44 px
- [ ] Icons in festen Größen: z.B. 16, 24, 32, 36 px
- [ ] Tastatur- und Screenreaderbedienbarkeit sicherstellen  
      z. B. Schriftart, Schriftgröße, Hintergrundfarbe
- [ ] Klare Informationshierarchie (z. B. H1 bis H6)

### Reflow

- [ ] 200 % vergrößerbar
- [ ] Container wachsen ohne Überlappungen mit
- [ ] Kein abgeschnittener Text
- [ ] Kein 2-D Scrolling  
      außer Karten, Diagramme, Videos, Spiele, Werkzeugleisten, Tabellen oder Präsntationen
- [ ] Schriftgröße dynamisch

### Tools

- [ ] [Alt-Text-Checker](https://www.w3.org/WAI/test-evaluate/easy-checks/image-alt/)
- [ ] [Heading-Checker](https://www.w3.org/WAI/test-evaluate/easy-checks/headings/)
- [ ] [Page-Title-Checker](https://www.w3.org/WAI/test-evaluate/easy-checks/title/)
- [ ] [Accessible color palette builder](https://toolness.github.io/accessible-color-matrix/)
- [ ] [WebAim Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [ ] [Chrome Web Developer Extension](https://chromewebstore.google.com/detail/bfbameneiokkgbdmiekhjnmfkcnldhhm?utm_source=item-share-cb)
- [ ] Weitere: [W3C Evaluation Tools List](https://www.w3.org/WAI/test-evaluate/tools/list/)

## Checklist statische Medien

### Allgemein

- [ ] Alternativtext eingebunden  
      Für informationstragende Bilder sollte ein Alternativtext (Alt-Text) eingebunden werden, der das Bild objektiv beschreibt und evtl. vorhanden Text wiedergibt. Ebenso sollte Redundanz vermieden werden z.B. durch Alt-Text wie “Das Bild zeigt...” oder die Benennung des Alt-Textes entsprechend der zugehörigen Überschrift. Dekorative Bilder haben keinen Alt-Text (alt=””).
- [ ] Kontrastverhältnis sichergestellt  
      Sofern es sich um informationstragende Grafiken, Illustrationen oder Diagramme handelt wird ein Kontrastverhältnis von 3:1 zu benachbarten Farben sichergestellt. Dies kann ggf. durch die Verwendung von Umrandungen/Linien geschehen.
- [ ] Vergrößerbarkeit ermöglicht  
      Die eingebundenen Inhalte werden möglicherweise für bessere Lesbarkeit vergrößert. Stelle eine ausreichende Auflösung deiner Inhalte sicher, sodass diese bei 200% Vergrößerung lesbar bleiben und nicht unscharf sind.

### Icons, Symbole, Piktogramme

- [ ] Ausreichende Klickfläche  
      Für interaktive Elemente solltest du eine klickbare Fläche von 44x44 px sicherstellen. Mindestens aber von 24x24 px.

### Bilder, Grafiken, Diagramme, Illustrationen

- [ ] Keine Kommunikation nur über Farben  
      Bei der Kommunikation von Information (z.B. Systemzustände) wird nicht nur auf Farbe zurückgegriffen. Es werden auch andere Kanäle wie bspw. Kontraste oder Beschriftungen verwendet.

### Dekorative Grafiken

- [ ] Leeren Alternativtext nutzen  
      Grafiken, die keinerlei Information beinhalten und für dekorative Zwecke eingesetzt werden, erhalten keinen Alternativtext. Lasse das Alt-Attribut leer (alt=””). Damit machst du sie für Screenreader unsichtbar.

## Checklist dynamische Medien

### Allgemein

- [ ] Audiodeskriptionen sind verfügbar  
      Audiodeskriptionen können über eine Schaltfläche, eine separate Tonspur oder einen Link zur Alternativvariante aktiviert werden. Sie beschreiben Geräusche, Handlungen und wichtige Details und sind synchron zum Bild.
- [ ] Vermeide automatisch abspielende Töne  
      Vermeide automatisch abgespielte Töne oder begrenze diese auf maximal 3 Sekunden. Biete stattdessen am Seitenanfang Steuerungsmöglichkeiten für Lautstärke sowie Start- und Stop-Funktionen an.
- [ ] Achte auf dynamische Inhalte  
      Automatisch und parallel abgespielte Inhalte, die blinken, sich bewegen oder scrollen sollen nicht länger als 5 Sekunden spielen. Andernfalls wird ein Start-Pause-Mechanismus integriert.
- [ ] Keine stroboskopischen Inhalte  
      Nicht mehr als 3 Lichtblitze innerhalb einer Sekunde. Nie mehr als ein Bereich sollte aufblitzen.

### Nur Video

- [ ] Alternativ: Deskriptives Transkript  
      Transkripte enthalten eine Textdarstellung des Audioinhalts. Zusätzlich wird in deskriptiven Transkripten zusätzlich die Handlung sowie Gesten (visuelle Inhalte) beschrieben.

### Synchones Video

- [ ] Optional: Deskriptives Transkript  
      Die Untertitel sind synchron und erfassen wichtige Töne. Die Schaltfläche ist nahe den Standard-Bedienelementen platziert. WCAG-Richtlinien wie Kontrast werden bei der Anpassung von Closed Captions berücksichtigt.
- [ ] Untertitel sind vorhanden  
      Die Untertitel sind synchron und erfassen wichtige Töne. Die Schaltfläche ist nahe den Standard-Bedienelementen platziert. WCAG-Richtlinien wie Kontrast werden bei der Anpassung von Closed Captions berücksichtigt.

### Audios, Podcasts, Live-Streaming, Hörbücher

- [ ] Transkript  
      Transkripte enthalten eine Textdarstellung des Audioinhalts. Das Transkript wird mit einem Link nahe des Mediums bereitgestellt.

## Checklist Konsistenz

### Allgemein

- [ ] Wiederkehrende Elemente (Navigation, Header, Footer, Menüpunkte) sind konsistent platziert und aufgebaut
- [ ] Layouts folgen einem erkennbaren System
- [ ] Gleiche Dinge haben immer den gleichen Namen und sind klar und verständlich
- [ ] Sprache ist durchgehend auf einem Niveau  
      z.B. einfach vs. technisch
- [ ] Gleiche Aktionen führen zu gleichen Ergebnissen  
      Buttons und Links verhalten sich beispielsweise überall gleich
- [ ] Interaktive Elemente sind konsistent gestaltet
- [ ] Fokuszustände (z. B. bei Tastaturbedienung) sind überall gleich sichtbar und in der Fokus-Reihenfolge logisch und konsistent
- [ ] Farben haben eine klare, wiederkehrende Bedeutung
- [ ] Icons werden einheitlich verwendet und sind verständlich
- [ ] Navigation per Tastatur funktioniert überall gleich
- [ ] (Fehler-)Meldungen sehen überall gleich aus
- [ ] Systemreaktionen sind vorhersehbar  
      z. B. nach Klick auf Button

## Checklist Farben und Kontraste

### Allgemein

- [ ] Haben meine Texte einen ausreichenden Kontrast zum Hintergrund?  
      3:1 für großen Text (\>24px oder \>19px bold) / 4.5:1 für normalen Text (\<19px nicht bold)
- [ ] Haben Buttons, Icons und andere Grafiken einen ausreichenden Kontrast zu benachbarten Farben UND zum Hintergrund?  
      Benachbarte Farben sowie Vorder- und Hintergrundfarbe sollten ein Kontrastverhältnis von 3:1 besitzen.
- [ ] Besitzt der Fokusindikator einen ausreichenden Kontrast zu umliegenden Elementen?  
      Der Fokusindikator besitzt ein Kontrastverhältnis von 3:1 zu umliegenden Elementen und angrenzenden Farben. Ggf. werden Rahmen (min. 2px) eingesetzt.
- [ ] Werden im Betriebssystem oder im Browser eingestellte Farbschemen auf der Website / in der App sichtbar?  
      Sind alle Texte und Grafiken vorhanden? Sind diese erkennbar? Prüfe auch mobile Betriebssysteme.
- [ ] Ist der Fokusindikator in jedem Farbschema sichtbar und besitzt einen ausreichenden Kontrast zu umliegenden Elementen?  
      Der Fokusindikator besitzt ein Kontrastverhältnis von 3:1 zu umliegenden Elementen und angrenzenden Farben.
- [ ] Sind die Farben der Webseite dynamisch anpassbar?  
      Prüfe auf erzwungene Farben und ersetze diese durch relative Farbdefinitionen oder Mechanismen wie CSS-Variablen.
- [ ] Luminous Colors für Links: 3:1 gegen Schwarz und 5:1 gegenüber Weiß
- [ ] mind. 3:1 Kontrast in den Inputfeldern

## Checklist Texte und Schrift

### Typografie

- [ ] Haben die Texte einen ausreichenden Kontrast zum Hintergrund?  
      3:1 für großen Text (\>24px oder \>19px bold) / 4.5:1 für normalen Text (\<19px nicht bold)
- [ ] Sind die einzelnen Buchstaben gut zu unterscheiden und die Schriftart gut lesbar?
- [ ] Ist die Schrift größer als das 10px und liegt der Zeilenabstand bei mind. 1,2?
- [ ] Werden Kursivtext und Fettungen sparsam genutzt?
- [ ] Wird Flattersatz statt Blocksatz verwendet und Silbentrennung vermieden?

### Sprache

- [ ] Ist die Sprache klar und verständlich?
- [ ] Hat der Inhalt eine nachvollziehbare Struktur?
- [ ] Sind die Sätze kurz genug mit maximal 80 Zeichen?
- [ ] Ist der Button-Text aktionsorientiert?
- [ ] Beschreiben die Link-Texte klar wohin sie führen?
- [ ] Sind die Labels sichtbar und klar formuliert, was eingegeben werden soll?
- [ ] Sind die Beschreibungen einfach formuliert und gibt es Hinweise, was zu tun ist, wie ein Fehler bspw. behoben werden kann?
