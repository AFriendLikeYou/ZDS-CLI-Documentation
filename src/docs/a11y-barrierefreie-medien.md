---
title: Barrierefreie Medien
summary: "Barrierefreie Medien stellen sicher, dass visuelle und audiovisuelle Inhalte auch ohne Sehen oder Hören zugänglich sind."
category: Accessibility
order: 12
updated: Mai 2026
source: "Figma ☞ ZDS Guidelines (WIP) / Foundations / Accessibility / Barrierefreie Medien"
figma: https://www.figma.com/design/1BG47xGN5ygQ5eZdWSj6fV/%E2%98%9E-ZDS-Guidelines--WIP-?node-id=187-14089
---

## Statische Medien

### Was ist das?

Statische Medien sind unbewegte, grafische Inhalte: Bilder, Grafiken, Icons

Grafiken werden in drei Kategorien unterteilt:.

- **Funktionale und informative Bilder o. Grafiken**: transportieren eine konkrete Information oder lösen eine Aktion aus. Dazu gehören z.B. Icons in Buttons oder Menüs, Diagramme oder Infografiken. Ohne sie ginge wichtige Bedeutung verloren. Sie benötigen immer einen aussagekräftigen ALT-Text (oder aria-label) bzw. einen zugänglichen Namen.
- **Illustrative Bilder o. Grafiken** unterstützen den Inhalt, sind aber nicht zwingend für das Verständnis nötig. Sie schaffen Atmosphäre, verdeutlichen ein Thema oder machen eine Seite lebendiger (z.B. Artikelbilder, Stimmungsbilder, Szenenbilder). Wenn sie mehr als reine Stimmung transportieren, kann ein kurzer ALT-Text die Atmosphäre oder Aussage ergänzen.
- **Dekorative Bilder o. Grafiken** haben keine inhaltliche Bedeutung. Sie dienen ausschließlich der Gestaltung, Strukturierung oder Trennung von Bereichen (z.B. Trennlinien, Patterns, reine Hintergrundgrafiken). Sie erhalten keinen ALT-Text und werden für Screenreader ausgeblendet.

![Abbildung zu „Statische Medien“: Funktionale und informative Grafik: Icon; Illustratives Bild: Artikelbild; Dekoratives Bild: Serienbild](/media/a11y/12-2103.png)

### ALT-Text

> **ALT-Text**
>
> Ein ALT-Text (“Alternativtext”) ist eine kurze, sachliche Textbeschreibung eines Bildes. Er wird ausgegeben, wenn das Bild nicht gesehen werden kann, etwa von Screenreadern, bei deaktivierten Bildern oder langsamer Verbindung. ALT-Text ersetzt in diesen Fällen die visuelle Information.

Für sehr umfangreiche Bildinhalte sollte statt eines überlangen ALT-Textes ein zusätzliches, mit der Tastatur erreichbares Infoelement (bspw. eine Bildunterschrift) in Bildnähe verwendet werden, das bei Bedarf eine ausführliche Beschreibung einblendet.

Diese drei Fragen unterstützen die Entscheidung, ob und wie ein ALT-Text benötigt wird:

- Würde eine Screenreader-Nutzung ohne dieses Bild wichtige Informationen verlieren?
- Wird die Information bereits im umliegenden Text vermittelt?
- Handelt es sich um ein rein dekoratives Bild (z. B. Stimmungsbild, Pattern)?

Alle weiteren Informationen (Interpretationen und Quellen) werden in der Bildunterschrift (BU) untergebracht.

Bilder haben einen ALT-Text. Interaktive oder semantische Elemente haben (wenn kein zugänglicher Name vorhanden), ein aria-label.

Negativ-Beispiel: https://www.zeit.de/wirtschaft/2026-03/strasse-von-hormus-meerenge-schiffe-iran-sicherheit

> **Screen-Reader**
>
> Ein Screenreader ist eine Software, die den Bildschirminhalt in Sprache oder Braille ausgibt. Sie liest Struktur, Texte, Bedienelemente und Zustände einer Anwendung aus und macht sie für Menschen zugänglich, die den Bildschirm nicht oder nur eingeschränkt sehen können.
>
> - Screenreader greifen auf die semantische Struktur (Überschriften, Landmarken, Rollen) und die Tastaturbedienung zu
> - Relevante Inhalte sind programmatisch erkennbar: sinnvolle Rollen, Labels, Alternativtexte, Zustände

> **Do**
>
> ![Do-Beispiel zu „ALT-Text“: Wal-Rettung in der Ostsee](/media/a11y/12-2142.png)
>
> - alt="Luftaufnahme eines Buckelwals im dunklen Wasser. Der Rücken des Wals ist mit Tüchern abgedeckt."
> - ALT beschreibt, was im Bild zu sehen ist
> - keine weitere Interpretation oder Informationen

> **Don’t**
>
> ![Don’t-Beispiel zu „ALT-Text“: Wal-Rettung in der Ostsee](/media/a11y/12-2164.png)
>
> - alt="Wal-Rettung in der Ostsee: Der Buckelwal vor der Insel Poel. Der Rücken ist mit Tüchern abgedeckt. Für den bei Wismar gestrandeten Buckelwal gibt es einen Rettungsversuch. Umgesetzt werden soll das Konzept von einer privaten Initiative. +++ dpa-Bildfunk +++"
> - Mehr Informationen, als tatsächlich auf dem Bild zu sehen
> - Format "+++" nicht für Screenreader geeignet
> - Quellen Nennung, obwohl diese nicht im Bild zu sehen ist

> **Do**
>
> ![Do-Beispiel zu „ALT-Text“: Verlagsangebot](/media/a11y/12-2188.png)
>
> - alt="Impact Lab 2026. Jetzt Early Bird Ticket sichern. Von academics."
> - Beschreibt die Texte, die in der Grafik zu sehen sind und in Textform auf Teaserebene nicht wiederholt genannt werden

> **Don’t**
>
> ![Don’t-Beispiel zu „ALT-Text“: Verlagsangebot](/media/a11y/12-2206.png)
>
> - alt="Weiterbildung & neue Impulse für Fach- und Führungskräfte"
> - beschreibt den Inhalt der Grafik nicht
> - fügt Redundanz hinzu, da der Text bereits zugänglich ist

### Piktogramme & Icons

> **aria-label**
>
> Ein aria-label ist ein unsichtbarer Name für ein Element, der nur für unterstützende Technologien wie Screenreader vorgesehen ist.
>
> - Es wird im Code vergeben (`aria-label="Suche öffnen"`)
> - Es beschreibt, was ein Element macht oder bedeutet, auch wenn im Interface kein sichtbarer Text vorhanden ist (z.B. reine Icon-Buttons)
> - Screenreader lesen dieses Label anstelle oder zusätzlich zum sichtbaren Text vor

Icons und Piktogramme gehören zu den funktionalen Grafiken.

Ob ein ALT-Text verwendet wird hängt vom Kontext des Elements ab.

- Mit Textlabel: Kein ALT-Text nötig, Icon ist visuelle Unterstützung.
- Ohne Textlabel (z.B. reine Icon-Buttons):
    - Immer zugänglichen Namen vergeben (z.B. `aria-label="Suche öffnen"`)
    - Keine kryptischen aria-label wie „Lupe“ vergeben, sondern Funktion beschreiben
    - Beachten: Attributen wie \<title\> werden nicht von jedem Screenreader vorgelesen
- Ausreichend Klickfläche und Kontrastverhältnis sind notwendig. Für Farben gilt das Kontrastverhältnis von \>3:1. Eine ausreichende Klickfläche sind 44x44px mindestens aber 24x24px.

> **Do**
>
> ![Drei Einträge (Merklisten-, Gefolgte-Inhalte- und Kommentar-Icon) mit sichtbarem Text und dem Vermerk „(Icon) kein alt Text“](/media/a11y/12-2230-1.png)
>
> ![Kopfzeile mit Burger-Menü- und Personen-Icon, beschriftet mit „aria-label="Navigation öffnen."“ und „alt="Nutzermenü öffnen."“](/media/a11y/12-2230-2.png)
>
> - Icons haben keinen eigenen Alt-Text, wenn klarer Text daneben steht. Der sichtbare Text ist der zugängliche Name, die Icons werden dekorativ behandelt.
>
> - Icon (-Buttons) ohne sichtbares Textlabel haben ein aria-label, das die Aktion beschreibt.

> **Don’t**
>
> ![Drei Einträge mit sichtbarem Text, deren Icons zusätzlich einen alt-Text („Merkliste öffnen“ usw.) tragen, durchgestrichen](/media/a11y/12-2275-1.png)
>
> ![Kopfzeile mit Burger-Menü- und Personen-Icon, deren aria-label nur das Icon benennt („Burger-Menü Icon“, „Personen-Icon“), durchgestrichen](/media/a11y/12-2275-2.png)
>
> - Icons benötigen keinen zusätzlichen Alt-Text, wenn bereits ein eindeutiger Link- oder Buttontext steht. Das führt zu doppelten Ansagen im Screenreader und erschwert Orientierung.
>
> - aria-label, die lediglich das dekorative Icon und nicht die Aktion umschreiben, sind nicht sinnvoll. Screenreader-User erfahren so nicht die dahinterliegende Aktion.

**ALT-Text vs. aria-label**

ALT-Texte beschreiben Bilder (\<img\>) und ersetzen deren visuelle Information, wenn das Bild nicht gesehen werden kann.

aria-label gibt interaktiven oder semantischen Elementen (z. B. Icon-Buttons ohne Text) einen unsichtbaren Namen, der die Funktion des Elements beschreibt.

Merksatz: alt = Was ist auf dem Bild? aria-label = Was macht dieses Element?

## Dynamische Medien

### Was ist das?

Dynamische Medien sind Bewegtbild oder Ton: Video, Audio. Für Menschen mit Seh- oder Hörbeeinträchtigungen können diese Inhalte jedoch nur schwer oder überhaupt nicht zugänglich sein.

### Bewegte Medien

Für bewegte Medien gilt, wie auch bei statischen Medien: Sie müssen über zwei Wege wahrnehmbar sein.

- **Synchronisierte Medien** kombinieren Bild und Ton, z.B. klassische Videos, Screencasts oder animierte Erklärfilme mit Sprache. Inhalt und Tonspur gehören zusammen. Für Barrierefreiheit benötigen sie Untertitel. Wenn wichtige Informationen ausschließlich visuell gezeigt werden benötigen sie zusätzlich eine Audiodeskription oder ein beschreibendes Transkript.
- **Video ohne Ton** vermitteln Informationen ausschließlich über die visuelle Ebene, z.B. animierte Infografiken oder kurze Loops. Damit diese Inhalte zugänglich sind, braucht es entweder eine Audiodeskription oder ein Text-Transkript, das die gezeigten Inhalte verständlich beschreibt.
- Für **Audios** sind rein akustische Inhalte wie Podcasts oder Sprachnachrichten. Da hier keine visuelle Ebene vorhanden ist, ist ein vollständiges Transkript erforderlich, das gesprochene Inhalte und relevante Geräusche in Textform wiedergibt.

### Untertitel

Untertitel sind im Video eingeblendete Texte, die gesprochene Inhalte und wichtige Geräusche eines Videos wiedergeben.

Es gibt 2 Varianten von Untertiteln:

- **Open Captions** können fest im Video sichtbar sein.
    - Sie werden nicht im Player gesteuert
- **Closed Captions** können im Player ein- und ausgeschaltet werden.
    - Sie sollten sich über den Player in grundlegenden Parametern wie Schriftart, Schriftgröße und Hintergrundfarbe einstellen lassen.

Untertitel sollten unabhängig vom Typ stets gut lesbar sein. Es sollte daher auf ein ausreichendes Kontrastverhältnis (min. 3:1 für großen Text, 4.5:1 für kleinen Text) geachtet werden.

Die Schaltfläche zur Steuerung (und ggf. Anpassung) der Untertitel sollte sich in der Nähe der Standard-Bedienelemente befinden.

### Audiodeskriptionen

Audiodeskriptionen sind eine gesprochene Beschreibung der Bildinhalte.

Sie sollten das Bild möglichst objektiv und neutral beschreiben. Der Inhalt einer gesprochenen Beschreibung sollte nie mehr Information liefern als auf dem Bild selbst zu sehen ist.

Dabei wird nicht der Dialog beschrieben, sondern der visuelle Bildinhalt, z.B.: “Luftaufnahme eines runden Gebäudekomplexes an einem Flussufer.”

### Transkripte

Transkripte sind eine verschriftlichte Form von Video-/Audioinhalten. Sie liefern alle Inhalte in statischer Textform, das ist gut für Suche, Übersetzung und Screenreader.

Deskriptive Transkripte vermitteln zusätzlich einen Eindruck über die gezeigten Bilder des Videos.

### Barrierefreie Hilfsmittel für bewegte Medien

| Hilfsmittel | Synchronisiert (Audio + Video), z. B. YouTube | Nur Video, z. B. animierte Infografik | Nur Audio, z. B. Podcast |
| --- | --- | --- | --- |
| Untertitel | ja | nein | nein |
| Audiodeskription | ja | ja | nein |
| Transkript | ja, deskriptiv | ja, deskriptiv | ja |

Bei synchronisierten Medien gehören Untertitel **und** Audiodeskription zusammen. Bei Videos ohne Ton genügt Audiodeskription **oder** ein deskriptives Transkript.

## Noise

### Was ist das?

“Noise” beschreibt alle störenden, ablenkenden oder belastenden Effekte in der Oberfläche, z.B.:

- automatisch startende Animationen, Slider, Videos
- starke visuelle Effekte (Flackern, schnelle Lichtwechsel)
- übermäßige Bewegung oder Sound

Sie erschweren Konzentration, können Stress auslösen und sind für manche Menschen gesundheitlich problematisch.

Auch statische Interfaces mit zu vielen unterschiedlichen Farben, Schriftgrößen oder -Schnitten und zu vielen CTAs (Buttons und Links) können Noise und kognitive Last auslösen.

### Automatische Inhalte

Kurzes Regelwerk zu automatischen Inhalten:

- Automatisch bewegte Galerien oder Produktbanner sollten nicht länger als 5 Sekunden laufen.
- Auch automatisiert abgespielte Töne, sollten nach maximal 3 Sekunden stoppen, um die Nutzer:innen nicht abzulenken oder Screenreader zu übertönen.
- Dynamische Inhalte sollten daher pausiert oder gestoppt werden können. Das gilt insbesondere bei längeren Laufzeiten.
- Für Inhalte mit Ton ist zudem eine Lautstärkeregelung notwendig.

### Stroboskopische Inhalte

Bestimmte Lichtrythmen (Wechsel zwischen hell-dunkel) können bei Menschen, die empfindlich auf visuelle Reize reagieren, Anfälle oder andere Nebenwirkungen auslösen.

Als Faustregel dürfen daher niemals mehr als 3 hell-dunkel-Wechsel innerhalb einer Sekunde in einem Medium zu sehen sein. Es ist dabei unwichtig, ob es sich um eine Animation, ein Video oder ein anderes Medium handelt. Eine einfache Warnung ist nicht ausreichend.

### Do’s and Dont’s

Do:

- Nutzer:innen müssen bewegte Inhalte jederzeit pausieren, stoppen oder ausblenden können
- Animationen nur einsetzen, wenn sie eine Funktion haben (Feedback, Status, Fokus)

Don’t:

- Keine automatisch startenden Videos mit Ton
- Keine Animationen, die länger als 5 Sekunden ohne Interaktion durchlaufen
- Keine schnellen Lichtwechsel oder Flacker-Effekte

### Noise global vermeiden

- Animationen nur, wenn sie funktional sind (Feedback, Status, Fokus)
- Option, reduzierte Bewegung einzustellen zur Verfügung stellen (prefers-reduced-motion)
- keine Parallax-Scroll-Effekte o.Ä. ohne Notwendigkeit

## Reduced Motion

### Hintergrund

„Reduced Motion“ ist eine Einstellung, bei der bewegte Inhalte und Animationen reduziert oder ganz abgeschaltet werden können. Diese Einstellung richtet sich an Personen, die durch starke oder viele Bewegungen irritiert, abgelenkt oder körperlich belastet werden (z.B. Schwindel, Übelkeit, Konzentrationsprobleme).

### Wie wird Reduced Motion aktiviert?

1. Im Betriebssystem / Browser
    - Viele Systeme bieten eine Einstellung wie „Bewegung reduzieren“ oder „Animationen reduzieren“. Browser können diese Einstellung auslesen (z.B. über prefers-reduced-motion) und Webseiten entsprechend anpassen.
1. In der eigenen Anwendung / Plattform
    - Zusätzlich kann eine eigene Option angeboten werden (z.B. „Animationen reduzieren“ in Einstellungen). Diese Preference sollte gespeichert und für alle Bereiche der Anwendung berücksichtigt werden.

### Auswirkungen

Wenn Reduced Motion aktiv ist, gelten ua. folgende Grundsätze:

- Keine großflächigen oder schnellen Animationen: Parallax-Effekte, Zooms, Kamerafahrten, starkes Ein-/Ausblenden oder permanente Bewegungen werden vermieden oder durch statische Zustände ersetzt.
- Funktionale Motion wird vereinfacht: Bewegungen, die für die Orientierung wichtig sind (z.B. Fokus-Sprung, sanftes Scrollen, Feedback bei Interaktionen), werden auf das Minimum reduziert oder durch statische Hinweise ersetzt
- Automatisch ablaufende Effekte werden gestoppt: Auto-Play-Slider, sich wiederholende Animationen oder „schwebende“ Elemente werden angehalten oder gar nicht erst gestartet
- Dauer und Distanz werden reduziert: Wo Bewegung notwendig bleibt, sind Animationen kurz, zurückhaltend und mit kleinen Distanzen gestaltet

So bleibt die Anwendung auch mit reduzierter Bewegung klar bedienbar, ohne Nutzer:innen mit zusätzlicher Bewegung zu belasten.

Bei der Festaltung von UI-Elementen oder Motion muss das beachtet werden. Bestimmte Informationen sollten nicht allein über Bewegung vermittelt werden. (zB. Reihenfolge von Statusmeldungen)
