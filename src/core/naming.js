// @ts-check
/**
 * Namensregeln der Eigenschaften als Daten (Gutachten Bausteine, V13). Agenten übertragen Namen von
 * einem Baustein auf den nächsten; deshalb heißt dasselbe überall gleich, und ein Name bedeutet
 * überall dasselbe. test/naming.test.js prüft die Regeln an allen Bausteinen; die Ausnahmen stehen
 * hier mit Grund. Alte Namen und Werte bleiben als `aliases` an der Eigenschaft bzw. am Wert stehen
 * (normalizeValues in instantiate.js) und gelten weiter, mit Hinweis beim Rendern.
 */

/** Die Regeln in Sätzen, für Doku und Agenten. */
export const NAMING_RULES = [
	'Gleicher Name, gleiche Bedeutung, gleiche Art (Text, Schalter, Auswahl, Liste). Was anders ist, heißt anders.',
	'Schalter, die einen Teil dazunehmen, heißen with… (withDate, withTopics, withAction) oder schlicht nach dem Teil (image, comments) oder Zustand (open, checked, disabled). Kein show…, has…, is…; hide… und no… nur als begründete Ausnahme.',
	'Texte zu einem Teil hängen Text oder Label an: hintText, errorText, actionLabel, cancelLabel. Der bloße Name (hint, error) ist der Schalter.',
	'Adressen heißen href oder …Href, Bildquellen imageSrc oder …Src; eine Liste von Bildern heißt nach ihrem Inhalt im Plural (covers).',
	'Auswahlwerte in camelCase wie die Eigenschaften: posterTiny, extraSmall, topRight, narrowWide. Ausrichtung heißt start/left, center, right.',
	'Listen haben ein Format: im Bauplan als Array (["Eins", "Zwei"] oder [["Name", "/adresse"], …]), als Text Einträge mit „;“ und Felder mit „|“; ein Zeichen im Text selbst maskiert „\\;“ bzw. „\\|“.',
	'Bezeichner englisch (magazine, nicht magazin); sichtbare Texte und Beschreibungen deutsch.'
];

/**
 * Feste Namen: Art und Bedeutung. Jede Eigenschaft dieses Namens muss diese Art haben (list: eine
 * Liste mit Feld list).
 * @type {Record<string, { type: 'text' | 'boolean' | 'enum' | 'list', meaning: string }>}
 */
export const GLOSSARY = {
	title: { type: 'text', meaning: 'Überschrift des Bausteins' },
	text: { type: 'text', meaning: 'Fließtext, der Inhalt unter der Überschrift' },
	label: { type: 'text', meaning: 'Beschriftung eines Knopfs, Felds oder einer Gruppe' },
	href: { type: 'text', meaning: 'Linkziel des Bausteins' },
	imageSrc: { type: 'text', meaning: 'Adresse des einen Bilds' },
	imageAlt: { type: 'text', meaning: 'Alternativtext zu imageSrc' },
	headingLevel: { type: 'enum', meaning: 'Ebene der Überschrift (h2, h3 …)' },
	hint: { type: 'boolean', meaning: 'Hinweis unter dem Feld zeigen' },
	hintText: { type: 'text', meaning: 'Text des Hinweises' },
	error: { type: 'boolean', meaning: 'Fehlerzustand zeigen' },
	errorText: { type: 'text', meaning: 'Text der Fehlermeldung' },
	action: { type: 'enum', meaning: 'Knopf im Feld (input: none, search)' },
	actionLabel: { type: 'text', meaning: 'Beschriftung des Hauptknopfs' },
	actionHref: { type: 'text', meaning: 'Adresse, an die ein Formular schickt' },
	withAction: { type: 'boolean', meaning: 'Link zu einer Folgeaktion zeigen' },
	open: { type: 'boolean', meaning: 'steht offen (Dialog, Aufklapper, Menü)' },
	openMenu: { type: 'enum', meaning: 'welches Menü des Kopfs offen ist' },
	items: { type: 'list', meaning: 'die Einträge einer Liste, Auswahl oder Gruppe' },
	selected: { type: 'text', meaning: 'gewählter Eintrag: Wert, Text oder Position (1 = erster)' },
	tags: { type: 'list', meaning: 'Schlagwörter als Liste (Name, Adresse)' },
	topics: { type: 'list', meaning: 'Themen als Liste (Name, Adresse)' },
	withTopics: { type: 'boolean', meaning: 'Themen-Teil zeigen' },
	withTags: { type: 'boolean', meaning: 'Schlagwörter zeigen' },
	align: { type: 'enum', meaning: 'Ausrichtung: left, center, right' },
	variant: { type: 'enum', meaning: 'Fassung des Bausteins' },
	size: { type: 'enum', meaning: 'Größe' },
	disabled: { type: 'boolean', meaning: 'gesperrt' },
	checked: { type: 'boolean', meaning: 'angekreuzt bzw. an' },
	required: { type: 'boolean', meaning: 'Pflichtfeld' },
	id: { type: 'text', meaning: 'Kennung im Markup, je Seite eindeutig' },
	name: {
		type: 'text',
		meaning: 'name-Attribut eines Felds; sonst der Name, den der Baustein zeigt'
	}
};

/**
 * Namen, die in mehreren Bausteinen verschiedene Arten haben dürfen, mit Grund. Jeder andere Name
 * hat überall dieselbe Art.
 * @type {Record<string, string>}
 */
export const SHARED_TYPE_EXCEPTIONS = {
	current:
		'Die aktuelle Stelle einer Navigation; die Art folgt der Navigation: ein Buchstabe als Auswahl (alphabet-pager), eine Seitenzahl (pager), der Seitentitel als Text (breadcrumbs). Ein anderer Name würde die gemeinsame Bedeutung verstecken.'
};

/**
 * Schalter mit verneinendem oder abweichendem Präfix, mit Grund.
 * @type {Record<string, string>}
 */
export const TOGGLE_PREFIX_EXCEPTIONS = {
	'input.hideLabel':
		'Die Beschriftung bleibt im Markup (für Screenreader) und wird nur optisch versteckt; withLabel=false würde sie scheinbar weglassen.',
	'bookmark.noAnimation':
		'Schaltet ein Verhalten ab, das sonst immer läuft; die Vorgabe ist „mit Animation“ und soll false bleiben.'
};

/** Verbotene Präfixe für Schalter. */
export const TOGGLE_PREFIXES = /^(show|hide|no|has|is|enable|disable)[A-Z]/;

/** Auswahlwerte: camelCase, Ziffern erlaubt (h2, 1y). */
export const ENUM_VALUE = /^[a-z0-9]+(?:[A-Z][a-z0-9]*)*$/;

/** Deutsche Wortteile, die in Namen von Eigenschaften nicht vorkommen dürfen. */
export const GERMAN_PARTS = /magazin(?!e)|abschnitt|titel|inhalt|aktion|hinweis/i;
