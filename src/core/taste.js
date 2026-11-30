// @ts-check
// Geschmack der ZEIT für Entwürfe (imagine): wie ein neues Element aussehen soll, damit es neben den
// Bausteinen von zeit.de nicht auffällt. Aufbau nach dem Taste-Skill von jaytel (Kernsatz, Regeln,
// Verbote, Liste vor der Abgabe), Inhalt aus den Messungen an zeit.de und den Vorgaben von Sören.
// Wo eine Regel prüfbar ist, steht die Regel von check oder inspect dabei.

/** @typedef {{ text: string, check?: string }} TasteRule */

export const TASTE = {
	core: 'Ruhig, hell und redaktionell: Die Inhalte tragen die Seite, die Oberfläche tritt zurück. Ein neues Element sieht aus, als stünde es schon immer auf zeit.de: dieselben Schriften, Linien, Abstände und Farben wie die Teaser daneben, nichts Glänzendes, nichts Verspieltes.',
	/** @type {{ title: string, rules: TasteRule[] }[]} */
	groups: [
		{
			title: 'Schrift',
			rules: [
				{
					text: 'Tablet Gothic für alles in der Oberfläche: Titel, Beschriftungen, Zahlen, Knöpfe. Fett (bold) für Titel, normal für den Rest; keine dritte Stärke.',
					check: 'style/foreign-font'
				},
				{
					text: 'Tiemann Schmal nur für große, ruhige Überschriften (Seitentitel, Titel einer Ausgabe), nie für Bedienelemente oder Zahlenreihen.'
				},
				{ text: 'Franziska nur für Fließtext im Artikel, nicht in Bedienelementen.' },
				{
					text: 'Größen nur aus den Tokens, höchstens drei in einem Element. Hierarchie über Größe und Stärke, nicht über Farbe.',
					check: 'style/fixed-font-size'
				},
				{
					text: 'Normale Schreibung, keine Versalien, kein Sperrsatz, keine kleinen Etiketten über Überschriften.'
				},
				{
					text: 'Zahlen in Tabellen und Kursen rechtsbündig untereinander, deutsche Schreibweise: 19.842,30 und 0,8 %. Kein tabular-nums: Tablet Gothic setzt dann ein falsches Prozentzeichen.',
					check: 'style/tabular-nums'
				}
			]
		},
		{
			title: 'Farbe und Fläche',
			rules: [
				{
					text: 'Weißer Grund (Background/0). Getönte Flächen nur Background/10 oder /20, keine dunklen Bühnen, keine Verläufe, kein Glas.',
					check: 'style/fixed-color'
				},
				{
					text: 'Textfarben aus den Rollen: Text/100 für Titel und Werte, /70 für Nebentext, /55 für Datum, Zähler und Quelle.'
				},
				{
					text: 'Rot nur als Akzent für Kicker und Marke, nie als Fläche, nie für Knöpfe. Bedeutungsfarben (steigend, fallend, Fehler) nur zusätzlich zu Pfeil oder Wort.'
				},
				{
					text: 'Keine Schatten in der Seite. Schatten gehören zu Ebenen über der Seite (Menü, Dialog).'
				},
				{
					text: 'Rahmen und Linien nur mit Border-Tokens (/70 für Trennlinien, /100 für Felder), nie mit Textfarben.',
					check: 'style/fixed-color'
				}
			]
		},
		{
			title: 'Form und Linie',
			rules: [
				{
					text: 'Eckig wie zeit.de: Radius 2 oder 4 px aus den Tokens. Keine Pillen, keine runden Karten; rund sind nur Bilder von Personen und Abspielknöpfe.',
					check: 'style/fixed-radius'
				},
				{
					text: 'Getrennt wird mit einer feinen Linie über die volle Breite (wie zwischen Teasern und Abschnitten), nicht mit Kästen um jede Gruppe.'
				},
				{ text: 'Keine farbige Kante an einer Seite, um etwas hervorzuheben.' },
				{
					text: 'Icons nur aus dem Paket, als Linie in currentColor, so groß wie die Schrift daneben.',
					check: 'zds/foreign-icon'
				}
			]
		},
		{
			title: 'Anordnung',
			rules: [
				{
					text: 'Volle Breite: Listen, Balken, Tabellen und Reihen laufen über die ganze Breite des Elements, wie Teaser und Trennlinien. Nichts schrumpft auf die Breite seines Textes; bei Stacks stretch an jeder Ebene.',
					check: 'layout/draft-narrow'
				},
				{
					text: 'Linksbündig in der Inhaltsbreite, wie die Teaser. Zentriert nur Seitentitel und kurze Einleitungen.'
				},
				{
					text: 'Abstände nur aus der Skala; zwischen Abschnitten der Teaser-Abstand, innerhalb eines Elements s bis m. Nichts klebt aneinander.',
					check: 'style/fixed-spacing'
				},
				{
					text: 'Reihen mit gleichem Aufbau: links das Wichtigste (Name), rechts die Zahl. Trenner zwischen Werten „ / “, keine Punkte vor Text.'
				},
				{
					text: 'Ein Element, eine Aufgabe, höchstens eine Hauptaktion. Lieber eine Zeile weniger als eine Verzierung mehr.',
					check: 'layout/many-primary'
				},
				{
					text: 'Auf 320 px nichts seitlich abgeschnitten; Bänder dürfen wischen (overflow-x: auto), aber nicht von selbst laufen.',
					check: 'layout/clipped'
				}
			]
		},
		{
			// Aus Runde 21 (Wahlergebnis): Balken, Halbkreis und Tabelle waren Entwürfe, und der Agent wusste
			// nicht, wie er Datenwerte ohne style-Attribut setzt und welche Farben erlaubt sind.
			title: 'Datengrafik',
			rules: [
				{
					text: 'Den Wert eines Balkens als Custom Property im style-Attribut setzen (style="--share: 34.2%"), sonst nichts im style-Attribut. Länge, Farbe und Abstände stehen im CSS mit Tokens.',
					check: 'style/fixed-color'
				},
				{
					text: 'Jeder Wert steht auch als Zahl da, rechtsbündig neben dem Balken oder in der Zeile; die Länge allein trägt keine Bedeutung.'
				},
				{
					text: 'Farben nur aus den Datenfarben (Entwurf): Grund data-ground, Spur data-track, Balken data-bar, Beschriftung data-label, eine Hervorhebung data-marker. Für Parteien und weitere Datenreihen gibt es keine Farben: unterscheiden über Beschriftung und Reihenfolge, die Lücke im Bericht nennen.',
					check: 'style/proposal-token'
				},
				{
					text: 'Tabellen ohne Rahmen um jede Zelle: Kopfzeile fett, Zeilen mit Border/70 getrennt, Zahlenspalten rechtsbündig; auf 320 px wischt die Tabelle in einer Hülle mit overflow-x: auto.',
					check: 'layout/clipped'
				}
			]
		},
		{
			title: 'Bewegung',
			rules: [
				{
					text: 'Kaum Bewegung: nur Übergänge auf Hover und Zustand, unter 200 ms, ease-out. Nichts läuft von selbst; wenn doch, mit Pause-Knopf und aus bei prefers-reduced-motion.',
					check: 'style/reduced-motion'
				}
			]
		}
	],
	/** Vorbilder: Bestehende Bausteine, an denen sich ein neues Element in Maß und Haltung orientiert. */
	models: [
		'Eingebettet in einen Artikel (Umfrage, Infokasten mit Aktion): wie newsletter-signup, mit Linie oben und unten in voller Textbreite.',
		'Liste mit Zahl oder Rang (Ergebnis, Kurse, Rangliste): wie teaser layout=ranked („Meistgelesen“), Name links, Zahl rechts, Linien zwischen den Zeilen.',
		'Getönter Hinweis neben dem Text: wie notice-box (Background/10, Radius 4, kein Rahmen).',
		'Zahl mit Umschalter über einer Liste: wie search-counter; Auswahl mit Anzahl: wie filter-chips.',
		'Verweise auf mehr zum Thema: wie topicbox.'
	],
	forbidden: [
		'Pillen, Kreise und große Radien für Karten oder Knöpfe',
		'Schatten, Verläufe, Glas, Leuchten',
		'Dunkle Flächen als Bühne',
		'Versalien, gesperrte Etiketten, farbige Punkte vor Text',
		'Rote Flächen oder rote Knöpfe',
		'Eigene Schriften, eigene Icons, Emoji als Icons',
		'Farbige Kanten an einer Seite',
		'Mehr als eine Hauptaktion in einem Element'
	],
	checklist: [
		'Steht das Element neben einem Teaser, ohne aufzufallen (Schrift, Linie, Abstand gleich)?',
		'Nur Tablet Gothic in der Oberfläche, höchstens drei Größen, Titel fett?',
		'Weißer Grund, keine Schatten, keine Pillen, Radius 2 oder 4?',
		'Rot nur am Kicker, Bedeutung nie nur über Farbe?',
		'Getrennt mit Linien über die volle Breite, nicht mit Kästen?',
		'Laufen Listen, Balken und Reihen über die volle Breite des Elements (bei 1280 und 320 px)?',
		'Auf 320 px vollständig und bedienbar?'
	]
};

/**
 * Gruppen, die nur zu bestimmten Ideen gehören (nach jaytel/taste: medienspezifische Regeln nur, wo sie
 * passen). Die übrigen gelten immer. Wer Balken baut, braucht keine Regeln für Bewegung und umgekehrt.
 */
const ONLY_FOR = /** @type {Record<string, RegExp>} */ ({
	Datengrafik:
		/balken|diagramm|grafik|chart|tabelle|wahl|ergebnis|kurs|börse|daten|prozent|umfrage|statistik|zahlen|anteil|verteilung|karte/i,
	Bewegung:
		/animation|bewegung|ticker|karussell|lauf|automatisch|slider|wechsel|übergang|countdown/i
});

/**
 * Das Profil als Zeilen für Assistenten (imagine). Mit idea nur die Gruppen, die zur Idee passen.
 * @param {string} [idea]
 */
export function tasteLines(idea) {
	const fits = (/** @type {string} */ title) =>
		idea === undefined || !ONLY_FOR[title] || ONLY_FOR[title].test(idea);
	const left = TASTE.groups.filter((g) => !fits(g.title)).map((g) => g.title);
	return [
		`Kernsatz: ${TASTE.core}`,
		...TASTE.groups
			.filter((g) => fits(g.title))
			.flatMap((g) => g.rules.map((r) => `${g.title}: ${r.text}${r.check ? ` (${r.check})` : ''}`)),
		...(left.length
			? [
					`Weggelassen, weil die Idee nicht danach klingt: ${left.join(', ')}. Bei Bedarf zds_imagine mit genauerer Idee.`
				]
			: []),
		...TASTE.models.map((m) => `Vorbild: ${m}`),
		`Nie: ${TASTE.forbidden.join('; ')}.`,
		...TASTE.checklist.map((c) => `Vor der Abgabe: ${c}`)
	];
}
