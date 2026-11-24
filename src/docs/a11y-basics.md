---
title: Accessibility Basics
summary: Kurz und praxisnah — grundlegende Regeln und Prüfungen für barrierefreie Gestaltung und Umsetzung, damit DIE ZEIT von allen Menschen zuverlässig nutzbar ist.
category: Accessibility
order: 10
mark: "a11y"
updated: Mai 2026
source: "Figma ❖ ZDS Überarbeitung · Foundations / Accessibility / Basics"
figma: https://www.figma.com/design/DngOxzoruylNOFVY3cscEP/%E2%9D%96-ZDS-%C3%9Cberarbeitung?node-id=26002-9
---

## Was heißt Accessibility?

Menschen haben unterschiedliche Bedürfnisse. Barrierearme (Accessibility-gerechte) Interfaces und Gestaltung sorgen dafür, dass all diese Bedürfnisse weitgehend abgedeckt werden.

Abgesehen von den körperlichen Umständen gibt es auch äußere: Bedien-Situationen sind unterschiedlich. Sonne auf dem Display, nur eine Hand frei oder eine langsame Verbindung schränken die Bedienung ein. Also sind nicht nur Menschen mit Behinderungen auf Accessibility angewiesen.

Barrierefreiheit verbessert die Qualität insgesamt: klarere Inhalte, konsistentere Interaktionen.

### Gesellschaftlicher Mehrwert

Barrierearme digitale Produkte verbessern die Nutzungserfahrung für alle:

- Sie fördern Inklusion und geben allen Menschen Zugang zu digitalen Produkten.
- Ältere Generationen profitieren ebenfalls, wenn Websites und Apps einfach zu bedienen sind.
- Barrierefreiheit schafft Chancengleichheit und unterstützt kulturelle Vielfalt.
- Sie sorgt für Zukunftssicherheit, da gesetzliche Anforderungen erfüllt werden.

### Mehrwert für Unternehmen

Barrierefreiheit sollte priorisiert werden, denn sie

- erhöht die Reichweite,
- verbessert SEO,
- steigert Image und Markenwert,
- gewährleistet eine gute Nutzererfahrung für alle,
- steigert Konkurrenzvorteil und ROI durch Effizienz,
- minimiert rechtliche Risiken.

### Innovation dank Barrierefreiheit

Innovationen und Technologien, die ursprünglich für Menschen mit Behinderungen entwickelt wurden, nutzen mittlerweile alle: Hörbücher, Schreibmaschine oder Spracherkennung zeigen, wie Barrierefreiheit die Welt verändert hat und weiter verändern kann.

### Verantwortung und Zusammenarbeit

Barrierefreiheit ist Teamarbeit. Designer:innen, Entwickler:innen und POs achten gemeinsam darauf, dass Anforderungen eingehalten werden.

> **Ziel:** Ein Produkt, das inklusiv ist, sich gut anfühlt und verlässlich funktioniert und maschinenlesbar ist.

### „a11y“

a11y ist die Abkürzung für Accessibility (Barrierefreiheit). Sie bedeutet: digitale Produkte so gestalten, dass möglichst alle Menschen sie nutzen können.

„Ally sein“ kommt aus dem Englischen und bedeutet wörtlich: Verbündete:r sein — Menschen unterstützen, die benachteiligt oder diskriminiert werden, auch wenn man selbst nicht betroffen ist.

„a11y“ wird wie „ally“ ausgesprochen, mit doppelter Bedeutung: Im Wort „accessibility“ stehen 11 Buchstaben zwischen a und y. Die Abkürzung steht also zugleich für „accessibility“ und das englische Wort „ally“.

Hinter a11y steht nicht nur eine Idee, sondern auch klare Regeln und Normen. Dazu gehören die WCAG (die wichtigsten internationalen Richtlinien für Barrierefreiheit im Web) und [Gesetze](https://www.figma.com/design/DngOxzoruylNOFVY3cscEP/%E2%9D%96-ZDS-%C3%9Cberarbeitung?node-id=26255-1583) wie das BFSG.

## Wer ist betroffen?

Laut WHO leben 16 % der Weltbevölkerung mit einer signifikanten Behinderung. Das sind 1,3 Milliarden Menschen — eine riesige Gruppe, die oft übersehen wird, wenn digitale Produkte gestaltet werden.

### Welche Arten von Behinderungen gibt es?

Die unterschiedlichen Behinderungen lassen sich in vier Hauptbereiche unterteilen:

- **Visuell** — Sehbehinderungen, Farbenblindheit oder vollständige Blindheit.
- **Auditiv** — Schwerhörigkeit bis hin zu vollständiger Gehörlosigkeit.
- **Mobil** — eingeschränkte Motorik, z. B. nach einem Schlaganfall, oder kein Zugriff auf beide Hände.
- **Kognitiv** — Lernschwierigkeiten, Gedächtnisprobleme, Aufmerksamkeitsstörungen wie ADHS oder Autismus.

Wir sind alle irgendwann einmal betroffen, denn es geht nicht nur um dauerhafte Einschränkungen. Ein gebrochener Arm, die vergessene Brille, Einkaufstaschen oder ein Baby auf dem Arm schränken uns ein, während wir das Smartphone nutzen. In lauter Umgebung verstehen wir Videos ohne Untertitel nicht, und Sonnenlicht lässt uns visuelle Inhalte ohne genügend Kontrast nicht erkennen.

### Zustand

Einschränkungen können sein:

- **Permanent** — langfristige oder dauerhafte Beeinträchtigung, z. B. Querschnittlähmung, Erblindung.
- **Temporär** — vorübergehende Beeinträchtigung, z. B. gebrochener Arm, Augenentzündung.
- **Situativ** — kontextbedingte Einschränkung, z. B. laute Umgebung, Blendung durch die Sonne, Kind auf dem Arm, Brille nicht greifbar.

> Barrierefreies Design ist unverzichtbar für 10 % der Bevölkerung, erforderlich für mindestens 30 % und nützlich für 100 %.

### Einblicke

- [Wie ein Screenreader-Nutzer das Web besucht](https://www.smashingmagazine.com/2019/02/accessibility-webinar/)
- [Rocky hält Rekorde in Fortnite und Call of Duty — ohne Hände](https://www.youtube.com/@RockyNoHands11)
- [Es trifft uns alle: Der Anzug zur Alterssimulation](https://www.youtube.com/watch?v=vDUMIAfjBIc)

## Digitale Barrieren

Digitale Barrieren sind die Hindernisse, die Menschen daran hindern, ein Produkt oder eine Website problemlos zu nutzen.

### Arten von Barrieren

Auch Barrieren lassen sich in vier Hauptbereiche unterteilen:

- **Visuelle Barrieren** — etwa ein niedriger Kontrast, der Texte schwer lesbar macht, oder wichtige Informationen, die ausschließlich über Farbe kommuniziert werden und Menschen mit Farbenblindheit ausschließen.
- **Auditive Barrieren** — fehlende Untertitel oder Transkripte für Videos schließen gehörlose oder schwerhörige Menschen aus.
- **Mobile Barrieren** — zu kleine Klickflächen oder eine Website, die sich nicht mit der Tastatur bedienen lässt, machen die Nutzung für Menschen mit eingeschränkter Motorik unmöglich.
- **Kognitive Barrieren** — unklare Navigation, komplexe Sprache oder fehlende visuelle Unterstützung erschweren Menschen mit Lernschwierigkeiten das Verständnis.

### Barrieren vermeiden

Schon kleine Änderungen im Design können einen riesigen Unterschied machen: ein besserer Kontrast, eine einfachere Navigation oder Untertitel in Videos.

Ein Beispiel, wie es nicht geht: die bewusst barriereintensive Seite [userinyerface.com](https://userinyerface.com/).

## Die 5 Grundfragen

Bei der Gestaltung barrierearmer Produkte helfen diese fünf Fragen:

1. Kann ich es sehen?
2. Kann ich es hören?
3. Kann ich es bedienen?
4. Kann ich es verstehen?
5. Funktioniert es in unterschiedlichen Kontexten?

Sie beruhen auf den vier Prinzipien der WCAG: **wahrnehmbar**, **bedienbar**, **verständlich**, **robust**.
