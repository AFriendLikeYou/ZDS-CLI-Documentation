// @ts-check
/**
 * Prüfung des eigenen CSS in einer HTML-Datei (<style>-Blöcke und style-Attribute):
 * feste Farben, Abstände und Radien, wo es einen Token gibt. Pur — die Tokens
 * kommen als Liste herein, gelesen wird hier nichts.
 *
 * Fast alles Warnungen: Ein fester Wert kann richtig sein, er braucht nur einen Grund. Fehler sind nur
 * fremde Schriften (style/foreign-font) und ein entfernter Fokusrahmen ohne Ersatz (style/outline-none,
 * WCAG 2.4.7).
 */
import { exp } from './experiments.js';
import postcss from 'postcss';
import { similar } from './errors.js';
import { HOUSE_FAMILIES } from './fonts.js';

/**
 * Die Regeln als Daten — dieselben Sätze stehen in dist/AGENTS.md, die Ausnahmen auch. So kennen
 * Agenten die Ausnahmen, statt sie zu erraten.
 */
export const STYLE_RULES = [
	{
		id: 'style/component-margin',
		level: /** @type {const} */ ('warn'),
		text: 'Bausteine bringen keinen Abstand nach außen mit: kein margin an z-Klassen. Abstände zwischen Bausteinen setzen stack (gap), section und grid. Nur mit Schalter ZDS_EXP=no-margin (Braid-Prinzip, in Messung).'
	},
	{
		id: 'style/restyle-component',
		level: /** @type {const} */ ('warn'),
		text: 'Eigenes CSS platziert Komponenten, es gestaltet sie nicht um. An Selektoren mit z-Klassen nur Abstand nach außen, Breite und Platz im Layout ändern; alles andere über Varianten und Eigenschaften.',
		exceptions: [
			'Erlaubt an Komponenten: margin, width, min-width, max-width, Position (position, inset, top, right, bottom, left, z-index) und der Platz in Flex und Grid (flex, order, align-self, justify-self, grid-area, grid-column, grid-row).'
		]
	},
	{
		id: 'style/fixed-color',
		level: /** @type {const} */ ('warn'),
		text: 'Farben kommen aus den Tokens (var(--z-ds-color-…)), nicht als fester Wert (#hex, rgb(), auch Farbnamen wie red oder navy) — sonst stimmen sie im dunklen Modus nicht.',
		exceptions: [
			'Eigene CSS-Variablen (--name: …) dürfen feste Werte tragen; dort wird ein Wert benannt, nicht benutzt.',
			'Der Ersatzwert in var(--z-ds-…, Ersatz) zählt nicht.'
		]
	},
	{
		id: 'style/fixed-spacing',
		level: /** @type {const} */ ('warn'),
		text: 'Abstände (padding, margin, gap) kommen aus der Abstandsskala (var(--z-ds-space-…)).',
		exceptions: ['0 braucht keinen Token.']
	},
	{
		id: 'style/fixed-radius',
		level: /** @type {const} */ ('warn'),
		text: 'Eckenradien kommen aus den Tokens (var(--z-ds-border-radius-…)).',
		exceptions: ['Ganz runde Formen (Pille, Kreis) ab 6rem bzw. 96px: dafür gibt es keinen Token.']
	},
	{
		id: 'style/fixed-font-size',
		level: /** @type {const} */ ('warn'),
		text: 'Schriftgrößen kommen aus den Tokens (var(--z-ds-fontsize-…)).'
	},
	{
		id: 'style/foreign-font',
		level: /** @type {const} */ ('error'),
		text: `Schriften nur aus dem Haus: ${HOUSE_FAMILIES.join(', ')}. Keine eigene @font-face für andere Schriften, keine Systemschrift (system-ui, Arial, Inter …) als erste Wahl.`,
		exceptions: ['inherit und Variablen; Code in monospace.']
	},
	{
		id: 'style/token-fallback',
		level: /** @type {const} */ ('warn'),
		text: 'Tokens ohne Ersatzwert: var(--z-ds-…) statt var(--z-ds-…, #252525). Ein Ersatzwert verdeckt, wenn es den Token nicht gibt oder er umbenannt wurde.'
	},
	{
		id: 'style/tabular-nums',
		level: /** @type {const} */ ('warn'),
		text: 'Kein font-variant-numeric: tabular-nums (oder tnum) an Prozentwerten: Tablet Gothic setzt damit ein falsches Prozentzeichen. Prozentspalten rechtsbündig ausrichten.',
		exceptions: [
			'Zeiten, Kurse und Zähler ohne Prozent (12:34, 1/5): Dafür setzt zeit.de selbst tabular-nums (Audioplayer, Transkript, Karussell). Gemeldet wird nur, wo das Ziel im Markup Prozent zeigt oder nicht zu sehen ist (CSS-Datei).'
		]
	},
	{
		id: 'style/theme-override',
		level: /** @type {const} */ ('warn'),
		text: 'Keine eigenen Farben nur für den Dunkelmodus (prefers-color-scheme, data-theme): Die Tokens wechseln hell und dunkel selbst.'
	},
	{
		id: 'style/overlay-rebuilt',
		level: /** @type {const} */ ('warn'),
		text: 'Keine eigene Fläche über der ganzen Seite (position: fixed mit inset: 0): Für Dialoge gibt es das Modal.'
	},
	{
		id: 'style/own-layout',
		level: /** @type {const} */ ('warn'),
		text: 'Kein eigenes Seitenraster: Seitenrahmen, Abschnittsbreite und Spalten kommen aus Page, Section und Grid.',
		exceptions: [
			'Raster innerhalb eines eigenen Bausteins, den es im Paket nicht gibt: mit zds-ignore und Grund.'
		]
	},
	{
		id: 'style/breakpoint',
		level: /** @type {const} */ ('warn'),
		text: 'Hausregel für neue Seiten: eigene Medienbedingungen an den Stufen, an denen zeit.de und die Bausteine umbrechen: 32,5em (phablet), 48em (tablet), 61,25em (desktop) und 62,5em (breite Navigation), für max-width die Werte knapp darunter (47.999em). Sonst springt eigenes CSS an anderer Stelle um als die Bausteine daneben.',
		exceptions: [
			'Bedingungen ohne Breite (hover, prefers-reduced-motion, prefers-color-scheme, print).',
			'zeit.de nutzt vereinzelt weitere Stufen (26,25em, 65em, 80em) für einzelne Bausteine; für eigenes Seiten-CSS gelten die vier oben.'
		]
	},
	{
		id: 'style/hidden-mobile',
		level: /** @type {const} */ ('warn'),
		text: 'Nichts, was man zum Verstehen braucht, auf dem Handy ausblenden (display: none unter max-width): Wer dort liest, bekommt es nie.',
		exceptions: [
			'Doppelte Teile, die es für schmale Bildschirme in anderer Form gibt: mit zds-ignore und Grund.'
		]
	},
	{
		id: 'style/shadow',
		level: /** @type {const} */ ('warn'),
		text: 'Keine Schatten in der Seite: zeit.de trennt mit Linie und Abstand. Schatten gehören zu Ebenen über der Seite (Menü, Dialog, Popover), und die bringen sie mit.',
		exceptions: [
			'Fokusrahmen als box-shadow unter :focus oder :focus-visible.',
			'inset-Schatten als Linie.'
		]
	},
	{
		id: 'style/caps',
		level: /** @type {const} */ ('warn'),
		text: 'Hausregel für neue Seiten: keine Versalien und kein Sperrsatz (text-transform: uppercase, letter-spacing). Kicker, Etiketten und Überschriften stehen in normaler Schreibung; Hierarchie kommt aus Größe und Stärke.',
		exceptions: [
			'zeit.de setzt Versalien nur an wenigen alten Stellen (Ressort-Überschriften der Printausgabe, Navigationsüberschriften, Spiele-Status); neue Seiten übernehmen das nicht.'
		]
	},
	{
		id: 'style/reorder',
		level: /** @type {const} */ ('warn'),
		text: 'Nicht per CSS umsortieren (order, row-reverse, column-reverse): Die Reihenfolge im Markup ist die auf dem Handy und die für Tastatur und Screenreader. Wichtiges steht im Markup zuerst.',
		exceptions: [
			'order: 0 und Umkehrungen, die eine zweite Regel für schmale Bildschirme wieder aufhebt, bleiben still.'
		]
	},
	{
		id: 'style/private-property',
		level: /** @type {const} */ ('warn'),
		text: 'Interne Werte einer Komponente (eigene Variablen ohne --z- vorn, etwa --teaser-padding) nicht von außen setzen: Sie können sich ohne Ankündigung ändern. Stellschrauben nach außen heißen --z-….',
		exceptions: ['Keine: Fehlt eine Stellschraube, ist das ein Wunsch an das Designsystem.']
	},
	{
		id: 'style/unknown-token',
		level: /** @type {const} */ ('warn'),
		text: 'var(--z-ds-…) nennt nur Tokens, die es gibt. Ein vertippter Name fällt still auf den Ersatzwert oder auf nichts zurück.',
		exceptions: ['Variablen, die in derselben Datei selbst festgelegt werden (--z-ds-name: …).']
	},
	{
		id: 'style/proposal-token',
		level: /** @type {const} */ ('warn'),
		text: 'Die Datenfarben (--z-ds-color-data-…) sind ein Entwurf ohne Figma-Vorlage: einsetzbar, aber im Bericht nennen und vor dem Livegang in Figma anlegen lassen.'
	},
	{
		id: 'style/transition-all',
		level: /** @type {const} */ ('warn'),
		text: 'Transitions nennen ihre Eigenschaften (transition: background-color 200ms ease-out), nie all und nie gar keine: Sonst laufen auch Breite, Höhe und Abstände mit, und das kostet Leistung. will-change: all gilt gar nicht.',
		exceptions: [
			'Teile, deren Eigenschaft oder Dauer aus var(…) kommen könnte, bleiben unbewertet; eine Kurve aus var(…) stört nicht.'
		]
	},
	{
		id: 'style/outline-none',
		level: /** @type {const} */ ('error'),
		text: 'Den Fokusrahmen nicht ohne Ersatz entfernen (outline: none): Wer mit der Tastatur bedient, sieht sonst nicht, wo er ist (WCAG 2.4.7). Nur für die Maus ausblenden (:focus:not(:focus-visible)) oder unter :focus-visible einen eigenen Rahmen setzen.',
		exceptions: [
			'Still, wenn dieselbe Fokus-Regel einen anderen sichtbaren Fokus setzt (box-shadow, border, background) oder es für denselben Selektor eine :focus-visible-Regel mit Rahmen, Schatten oder Fläche gibt.',
			'Selektoren, die nicht erkennbar auf etwas Fokussierbares zielen (nur Klassen), bleiben unbewertet.'
		]
	},
	{
		id: 'style/hover-media',
		level: /** @type {const} */ ('warn'),
		text: 'Hover-Effekte stehen in @media (hover: hover), auch ein Farb- oder Unterstrich-Wechsel: Auf Touch-Geräten bleibt :hover nach dem Tippen sonst stehen. So hält es das Paket in allen Komponenten.'
	},
	{
		id: 'style/reduced-motion',
		level: /** @type {const} */ ('warn'),
		text: 'Bewegung (animation, transition von transform, translate, scale, rotate oder filter) braucht einen Ausweg: @media (prefers-reduced-motion: reduce) schaltet sie ab.',
		exceptions: [
			'Transitions von Farbe und Deckkraft bewegen nichts.',
			'Steht irgendwo im Dokument eine prefers-reduced-motion-Abfrage (CSS oder Skript), gilt die Bewegung als bedacht.',
			'Geprüft wird nur eine ganze Seite ohne eigene Stylesheet-Dateien; in Ausschnitten und einzelnen CSS-Dateien kann der Ausweg woanders stehen.',
			'Animationen, deren @keyframes nicht im Dokument stehen, werden nicht bewertet.'
		]
	},
	{
		id: 'style/animation-on-state',
		level: /** @type {const} */ ('warn'),
		text: 'Zustandswechsel (:hover, :focus, :active, aria-expanded, is-open …) laufen über transition, nicht über animation: Keyframes laufen nicht rückwärts und springen beim Verlassen des Zustands zurück.',
		exceptions: ['Endlos laufende Animationen (infinite), etwa ein Lade-Kreis.']
	},
	{
		id: 'style/motion-duration',
		level: /** @type {const} */ ('warn'),
		text: 'Rückmeldung auf Bedienung (:hover, :active, :focus, aria-expanded) dauert höchstens 300 ms, mit starkem ease-out; länger wirkt träge.',
		exceptions: ['Dauern aus var(…) und endlose Animationen bleiben unbewertet.']
	},
	{
		id: 'style/accent-surface',
		level: /** @type {const} */ ('warn'),
		text: 'Keine Flächen in Akzent- oder Markenfarbe und keine dunklen Flächen als Gestaltungsmittel: zeit.de bleibt hell und ruhig, Rot steht nur an Links, Kennzeichnungen und Knöpfen.',
		exceptions: [
			'Gemeldet wird nur eine Fläche mit Inhalt (Abschnitt, Karte, Kasten mit Überschrift, Absatz oder längerem Text); kleine Marken, Balken und Pseudo-Elemente bleiben still.',
			'Farbmischungen (color-mix) bleiben unbewertet.'
		]
	},
	{
		id: 'style/side-edge',
		level: /** @type {const} */ ('warn'),
		text: 'Nicht mit einer dicken farbigen Kante an nur einer Seite hervorheben (border-left: 4px solid …): Das ist ein Muster aus Werkzeug-Oberflächen, zeit.de hebt über Überschrift, Box oder Notice Box hervor.',
		exceptions: ['Kanten bis 2px (Linien) und Kanten, die rundum gleich dick sind.']
	},
	{
		id: 'style/pill',
		level: /** @type {const} */ ('warn'),
		text: 'Keine eigenen Pillen (ganz runde Ecken an Elementen mit Text): Runde Formen bringt das Paket als tag und filter-chips mit, Knöpfe und Themen sind eckig.',
		exceptions: [
			'Bilder, Kreise ohne Wort (Zahl, Icon) und Elemente mit einer Klasse aus dem Paket.'
		]
	},
	{
		id: 'style/gradient',
		level: /** @type {const} */ ('warn'),
		text: 'Keine Farbverläufe als Schmuck (linear-, radial-, conic-gradient): zeit.de setzt ruhige, einfarbige Flächen.',
		exceptions: [
			'Masken (mask-image) und Abdunklungen über Bildern aus Schwarz oder Weiß mit Transparenz.',
			'Harte Übergänge (zwei Farben an derselben Stelle), etwa für Balken.'
		]
	},
	{
		id: 'style/hyphens',
		level: /** @type {const} */ ('warn'),
		text: 'Überschriften nicht trennen lassen: kein word-break: break-all (zerreißt Wörter ohne Strich) und kein hyphens: auto an h1 und h2. Das Paket trennt selbst nur, wo es passt (lange Wörter in schmalen Karten).'
	}
];

/** Welche Token-Gruppe zu welcher Eigenschaft passt: Textfarbe zu text, Hintergrund zu background. */
const COLOR_ROLE = [
	[/^(?:color|fill|stroke|caret-color|text-decoration-color)$/, '-text-'],
	[/^background/, '-background-'],
	[/^(?:border|outline|box-shadow|column-rule)/, '-border-']
];

/** Was eigenes CSS an einer Komponente ändern darf: ihren Platz, nicht ihr Aussehen. */
const LAYOUT =
	/^(?:margin(?:-.+)?|width|min-width|max-width|position|inset(?:-.+)?|top|right|bottom|left|z-index|order|flex|flex-grow|flex-shrink|flex-basis|align-self|justify-self|place-self|grid-area|grid-column(?:-.+)?|grid-row(?:-.+)?)$/;

const COLOR =
	/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\([^)]*\)|\b(?:white|black)\b/gi;
/**
 * Farbnamen aus CSS (ohne white/black, die COLOR schon kennt): „color: red“ ist ebenso fest wie #f00.
 * Nur an Farb-Eigenschaften gesucht; sonst träfe „tan“ oder „navy“ einen Namen in grid-area.
 */
const NAMED_COLORS = Object.fromEntries(
	'aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc bisque ffe4c4 blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a burlywood deb887 cadetblue 5f9ea0 chartreuse 7fff00 chocolate d2691e coral ff7f50 cornflowerblue 6495ed cornsilk fff8dc crimson dc143c cyan 00ffff darkblue 00008b darkcyan 008b8b darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkgrey a9a9a9 darkkhaki bdb76b darkmagenta 8b008b darkolivegreen 556b2f darkorange ff8c00 darkorchid 9932cc darkred 8b0000 darksalmon e9967a darkseagreen 8fbc8f darkslateblue 483d8b darkslategray 2f4f4f darkslategrey 2f4f4f darkturquoise 00ced1 darkviolet 9400d3 deeppink ff1493 deepskyblue 00bfff dimgray 696969 dimgrey 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0 forestgreen 228b22 fuchsia ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080 green 008000 greenyellow adff2f grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c indigo 4b0082 ivory fffff0 khaki f0e68c lavender e6e6fa lavenderblush fff0f5 lawngreen 7cfc00 lemonchiffon fffacd lightblue add8e6 lightcoral f08080 lightcyan e0ffff lightgoldenrodyellow fafad2 lightgray d3d3d3 lightgreen 90ee90 lightgrey d3d3d3 lightpink ffb6c1 lightsalmon ffa07a lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 lightslategrey 778899 lightsteelblue b0c4de lightyellow ffffe0 lime 00ff00 limegreen 32cd32 linen faf0e6 magenta ff00ff maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd mediumorchid ba55d3 mediumpurple 9370db mediumseagreen 3cb371 mediumslateblue 7b68ee mediumspringgreen 00fa9a mediumturquoise 48d1cc mediumvioletred c71585 midnightblue 191970 mintcream f5fffa mistyrose ffe4e1 moccasin ffe4b5 navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23 orange ffa500 orangered ff4500 orchid da70d6 palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee palevioletred db7093 papayawhip ffefd5 peachpuff ffdab9 peru cd853f pink ffc0cb plum dda0dd powderblue b0e0e6 purple 800080 rebeccapurple 663399 red ff0000 rosybrown bc8f8f royalblue 4169e1 saddlebrown 8b4513 salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d silver c0c0c0 skyblue 87ceeb slateblue 6a5acd slategray 708090 slategrey 708090 snow fffafa springgreen 00ff7f steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 tomato ff6347 turquoise 40e0d0 violet ee82ee wheat f5deb3 whitesmoke f5f5f5 yellow ffff00 yellowgreen 9acd32'
		.split(' ')
		.reduce(
			(/** @type {[string, string][]} */ pairs, w, i, all) =>
				i % 2 ? pairs : [...pairs, [w, `#${all[i + 1]}`]],
			[]
		)
);
const NAMED_COLOR = new RegExp(
	`(?<![\\w-])(?:${Object.keys(NAMED_COLORS).join('|')})(?![\\w-])`,
	'gi'
);
/** Farbnamen in einem Wert, ohne Text in url(…) und Anführungszeichen (url(red.png), "Gold"). */
const namedColors = (/** @type {string} */ value) =>
	[...value.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/gi, '').matchAll(NAMED_COLOR)].map((m) => m[0]);
const SPACING = /^(?:padding|margin|gap|row-gap|column-gap)(?:-|$)/;
const LENGTH = /(-?\d*\.?\d+)(px|rem)\b/g;
/** Ab hier ist ein Radius als „ganz rund“ gemeint (Pille, Kreis) — dafür gibt es keinen Token. */
const PILL_REM = 6;

/** „#FFF“, „#ffffff“ und „rgb(255, 255, 255)“ sollen als derselbe Wert gelten. */
function colorKey(/** @type {string} */ value) {
	const v = value.toLowerCase().replace(/\s+/g, '');
	if (v === 'white') return '#ffffff';
	if (v === 'black') return '#000000';
	if (Object.hasOwn(NAMED_COLORS, v)) return NAMED_COLORS[v];
	const hex = v.match(/^#([0-9a-f]{3,4})$/);
	if (hex) return `#${[...hex[1]].map((c) => c + c).join('')}`;
	const rgb = v.match(/^rgba?\((\d+),(\d+),(\d+)\)$/);
	if (rgb)
		return `#${rgb
			.slice(1)
			.map((n) => Number(n).toString(16).padStart(2, '0'))
			.join('')}`;
	return v;
}

/** Eigenschaften, die eine Farbe setzen. */
const COLOR_PROP =
	/^(?:color|background(?:-color)?|border(?:-\w+)*-color|border|outline(?:-color)?|fill|stroke|box-shadow)$/i;

/** Stufen von zeit.de in em (und px bei 16 px Grundgröße), min und max. */
const BREAKPOINTS_EM = [32.5, 48, 61.25, 62.5];
/** @param {number} n @param {string} unit */
function breakpointOk(n, unit) {
	const em = unit === 'px' ? n / 16 : n;
	return BREAKPOINTS_EM.some(
		(b) =>
			Math.abs(em - b) < 0.002 ||
			Math.abs(em - (b - 0.001)) < 0.0015 ||
			(unit === 'px' && Math.abs(n - b * 16) <= 1)
	);
}

/** Steht die Deklaration unter einer max-width-Bedingung (nur für schmale Bildschirme)? @param {any} decl */
function inNarrowMedia(decl) {
	for (let node = decl.parent; node; node = node.parent)
		if (
			node.type === 'atrule' &&
			node.name === 'media' &&
			/max-width/.test(node.params) &&
			!/min-width/.test(node.params)
		)
			return true;
	return false;
}

/**
 * Steht die Deklaration in einem Block nur für den Dunkelmodus (Media Query oder Theme-Selektor)?
 * @param {any} decl
 */
function inDarkContext(decl) {
	for (let node = decl.parent; node; node = node.parent) {
		if (node.type === 'atrule' && /prefers-color-scheme\s*:\s*dark/i.test(node.params)) return true;
		if (
			node.type === 'rule' &&
			/data-theme\s*=\s*["']?dark|color-scheme-dark|\.dark\b/i.test(node.selector)
		)
			return true;
	}
	return false;
}

/**
 * Zentriert sich die Regel selbst (margin: 0 auto, margin-inline: auto)? Zusammen mit max-width ist
 * das ein eigener Seiten- oder Abschnittsrahmen.
 * @param {any} decl
 */
function centersItself(decl) {
	let centered = false;
	decl.parent?.walkDecls((/** @type {any} */ d) => {
		const v = d.value.replace(/\s+/g, ' ').trim();
		if (
			(d.prop === 'margin' && /^(0|0px)? ?auto$|^\S+ auto$|^\S+ auto \S+$/.test(v)) ||
			(d.prop === 'margin-inline' && v === 'auto')
		)
			centered = true;
	});
	return centered;
}

/** Setzt dieselbe Regel einen Abstand zwischen den Kindern? @param {any} decl */
function hasGap(decl) {
	let gap = false;
	decl.parent?.walkDecls((/** @type {any} */ d) => {
		if (d.prop === 'gap' || d.prop === 'row-gap') gap = true;
	});
	return gap;
}

/**
 * Deckt die Regel die ganze Seite ab (inset: 0 oder top/right/bottom/left: 0)?
 * @param {any} decl
 */
function coversViewport(decl) {
	/** @type {Record<string, string>} */
	const props = {};
	decl.parent?.walkDecls((/** @type {any} */ d) => (props[d.prop] = d.value.trim()));
	if (props.inset === '0' || props.inset === '0px') return true;
	return ['top', 'right', 'bottom', 'left'].every((s) => props[s] === '0' || props[s] === '0px');
}

const toRem = (/** @type {string} */ n, /** @type {string} */ unit) =>
	unit === 'px' ? Number(n) / 16 : Number(n);

/**
 * Nachschlagetabellen aus der Token-Liste.
 * @param {{ name: string, light: string }[]} tokens
 */
function tables(tokens) {
	/** @type {Map<string, string[]>} */
	const colors = new Map();
	/** @type {{ name: string, rem: number }[]} */
	const spaces = [];
	/** @type {{ name: string, rem: number }[]} */
	const radii = [];
	/** @type {{ name: string, rem: number }[]} */
	const fontSizes = [];
	/** Zweitnamen der Abstände (space-m neben space-16), nach Wert. @type {Map<number, string[]>} */
	const spaceAliases = new Map();
	/** Deckende Farben als Zahlen, für „fast gleich“. @type {{ name: string, rgb: number[] }[]} */
	const solid = [];
	for (const t of tokens) {
		if (t.name.startsWith('--z-ds-color-') && !t.name.endsWith('--rgb')) {
			const key = colorKey(t.light);
			colors.set(key, [...(colors.get(key) ?? []), t.name]);
			const rgb = hexRgb(key);
			// Markenfarben einzelner Produkte (hey-studium) sind keine Wahl für fremde Werte.
			if (rgb && !t.name.includes('-hey-')) solid.push({ name: t.name, rgb });
		}
		const rem = t.light.match(/^(\d*\.?\d+)rem$/);
		if (!rem) continue;
		// Nur die Stufen mit Zahl im Namen (space-16): Die Namen sagen den Wert gleich mit.
		if (/^--z-ds-space-\d+$/.test(t.name)) spaces.push({ name: t.name, rem: Number(rem[1]) });
		if (/^--z-ds-space-x*[sml]$/.test(t.name))
			spaceAliases.set(Number(rem[1]), [...(spaceAliases.get(Number(rem[1])) ?? []), t.name]);
		if (t.name.startsWith('--z-ds-border-radius-'))
			radii.push({ name: t.name, rem: Number(rem[1]) });
		if (/^--z-ds-fontsize-\d+$/.test(t.name)) fontSizes.push({ name: t.name, rem: Number(rem[1]) });
	}
	for (const scale of [spaces, radii, fontSizes]) scale.sort((a, b) => a.rem - b.rem);
	return {
		colors,
		solid,
		spaces,
		spaceAliases,
		radii,
		fontSizes,
		names: new Set(tokens.map((t) => t.name))
	};
}

/** „#252525“ → [37, 37, 37]; alles andere (Transparenz, Funktionen) → null. */
function hexRgb(/** @type {string} */ key) {
	const m = key.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/);
	return m ? m.slice(1).map((h) => parseInt(h, 16)) : null;
}

/** Bis zu diesem Abstand (RGB, 0–255) gilt eine Farbe als „fast gleich“: #262626 zu #252525. */
const NEAR_COLOR = 12;

/**
 * Der Token, der einer festen Farbe gleicht oder sehr nahe kommt — nur in der passenden Rolle
 * (Text, Fläche, Rahmen) oder unter den Grundfarben. Ohne Treffer null: lieber nichts als raten.
 * @param {string} color @param {string | undefined} role @param {ReturnType<typeof tables>} t
 */
function colorToken(color, role, t) {
	const fits = (/** @type {string} */ n) => !role || n.includes(role) || n.includes('-general-');
	const exact = (t.colors.get(colorKey(color)) ?? [])
		.filter(fits)
		.sort((a, b) => Number(!role || !a.includes(role)) - Number(!role || !b.includes(role)));
	if (exact.length) return { exact: true, names: exact };
	const rgb = hexRgb(colorKey(color));
	if (!rgb) return null;
	const near = t.solid
		.filter((s) => fits(s.name))
		.map((s) => ({ ...s, d: Math.hypot(...s.rgb.map((c, i) => c - rgb[i])) }))
		.filter((s) => s.d <= NEAR_COLOR)
		.sort((a, b) => a.d - b.d);
	if (!near.length) return null;
	const hex = `#${near[0].rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
	return { exact: false, names: [near[0].name], hex };
}

/**
 * Token zu einer festen Farbe für fremde Prüfungen (Icons im Markup): genau gleich oder fast.
 * @param {string} color @param {{ name: string, light: string }[]} tokens @param {string} [role]
 * @returns {string | null}
 */
export function colorTokenFor(color, tokens, role = '-text-') {
	return colorToken(color, role, tables(tokens))?.names[0] ?? null;
}

const px = (/** @type {number} */ rem) => `${Math.round(rem * 16 * 100) / 100}px`;

/**
 * Was zu einer festen Länge auf der Skala passt. „Fast gleich“ heißt höchstens 2px und 15 %
 * daneben; sonst nennt der Vorschlag die beiden Nachbarn statt einer geratenen Stufe.
 * @param {number} rem @param {{ name: string, rem: number }[]} scale
 */
function placeOnScale(rem, scale) {
	const exact = scale.find((s) => s.rem === rem);
	if (exact) return { kind: /** @type {const} */ ('exact'), token: exact };
	const below = scale.filter((s) => s.rem < rem).at(-1);
	const above = scale.find((s) => s.rem > rem);
	const close = [below, above]
		.filter((s) => s && Math.abs(s.rem - rem) <= 0.125 && Math.abs(s.rem - rem) / rem <= 0.15)
		.sort((a, b) => Math.abs(a.rem - rem) - Math.abs(b.rem - rem));
	// Genau in der Mitte zweier Stufen ist keine näher: beide nennen.
	const tie =
		close.length === 2 &&
		Math.abs(Math.abs(close[0].rem - rem) - Math.abs(close[1].rem - rem)) < 1e-9;
	if (close.length && !tie) return { kind: /** @type {const} */ ('near'), token: close[0] };
	return { kind: /** @type {const} */ ('off'), below, above };
}

/**
 * Feste Längen in einem Wert, die nicht genau auf der Skala liegen oder keinen Token nutzen.
 * @param {string} value @param {{ name: string, rem: number }[]} scale @param {number} [max]
 */
function fixedLengths(value, scale, max = Infinity) {
	const hits = [];
	for (const [text, n, unit] of value.matchAll(LENGTH)) {
		const rem = Math.abs(toRem(n, unit));
		if (rem === 0 || rem >= max) continue;
		hits.push({ text, rem, place: placeOnScale(rem, scale) });
	}
	return hits;
}

/**
 * Vorschlag zu einer festen Länge in den Worten des geprüften Codes: „16px ist var(--z-ds-space-16)“.
 * @param {ReturnType<typeof fixedLengths>[number]} hit @param {Map<number, string[]>} [aliases]
 */
function lengthSuggestion(hit, aliases = new Map()) {
	const { place } = hit;
	if (place.kind === 'exact') {
		const also = aliases.get(place.token.rem) ?? [];
		return `Gleicher Wert als Token: ${hit.text} ist var(${place.token.name})${also.length ? ` (gleich viel: ${also.map((a) => `var(${a})`).join(', ')})` : ''}.`;
	}
	if (place.kind === 'near') {
		const diff = px(Math.abs(place.token.rem - hit.rem));
		return `Nicht auf der Skala. Nächste Stufe: var(${place.token.name}) (${px(place.token.rem)}, ${diff} ${place.token.rem < hit.rem ? 'weniger' : 'mehr'} als ${hit.text}).`;
	}
	const { below, above } = place;
	if (below && above)
		return `Nicht auf der Skala: ${hit.text} liegt zwischen var(${below.name}) (${px(below.rem)}) und var(${above.name}) (${px(above.rem)}). Die Stufe nach Absicht wählen.`;
	if (below)
		return `Nicht auf der Skala: ${hit.text} ist größer als die größte Stufe var(${below.name}) (${px(below.rem)}).`;
	return `Nicht auf der Skala: ${hit.text} ist kleiner als die kleinste Stufe var(${above?.name}) (${px(above?.rem ?? 0)}).`;
}

/**
 * @param {import('node-html-parser').HTMLElement} root
 * @param {(el: import('node-html-parser').HTMLElement) => number | undefined} line
 * @param {{ name: string, light: string }[]} tokens
 * @param {Set<string>} [componentClasses]  Klassen der Komponenten; Regeln daran prüft restyle-component
 * @param {Map<string, string>} [privateVars]  interne Variablen der Komponenten
 * @param {Set<string>} [draftRoots]  Wurzelklassen der Entwürfe auf der Seite (z-<name>)
 * @returns {import('./types.js').Finding[]}
 */
export function checkStyles(
	root,
	line,
	tokens,
	componentClasses = new Set(),
	privateVars = new Map(),
	draftRoots = new Set()
) {
	// Entwürfe (data-zds-draft) dürfen gestalten und eigene Raster haben: style/own-layout schweigt dort.
	const draftList = [...draftRoots];
	const draftSelector = (/** @type {string} */ selector) =>
		draftList.some((r) => new RegExp(`\\.${r}(?:$|[^\\w-]|__|--)`).test(selector));
	const table = tables(tokens);
	const { spaces, radii, fontSizes, names: tokenNames } = table;
	// Selbst festgelegte --z-ds-Variablen gelten als bekannt (Ausnahme zu unknown-token).
	const ownVars = new Set(
		[
			...root.querySelectorAll('style').map((el) => el.text),
			...root.querySelectorAll('[style]').map((el) => el.getAttribute('style') ?? '')
		].flatMap((css) => [...css.matchAll(/(--z-ds-[\w-]+)\s*:/g)].map((m) => m[1]))
	);
	/** @type {import('./types.js').Finding[]} */
	const findings = [];
	/** @param {string} text */
	const componentsIn = (text) =>
		[...text.matchAll(/\.?(z-[\w-]+)/g)].map((m) => m[1]).filter((c) => componentClasses.has(c));

	/**
	 * @param {any} ast @param {number | undefined} firstLine
	 * @param {string[]} [owner]  Komponenten-Klassen des Elements (bei style-Attributen)
	 */
	let proposalSeen = false;
	const scan = (ast, firstLine, owner, inDraft = false, el = undefined) => {
		// Medienbedingungen nur an den Stufen von zeit.de (Seiten bauen, Abschnitt 4).
		ast.walkAtRules?.('media', (/** @type {any} */ media) => {
			const off = [
				...String(media.params).matchAll(/(min|max)-width\s*:\s*([\d.]+)(em|px|rem)/g)
			].filter(([, , n, unit]) => !breakpointOk(Number(n), unit));
			if (!off.length) return;
			findings.push({
				rule: 'style/breakpoint',
				level: 'warn',
				line:
					firstLine === undefined ? undefined : firstLine + (media.source?.start?.line ?? 1) - 1,
				message: `Medienbedingung an eigener Stufe: ${off.map((m) => m[0]).join(', ')}.`,
				suggestion:
					'Die Stufen von zeit.de nehmen: min-width 32.5em, 48em, 61.25em oder 62.5em (max-width 32.499em, 47.999em, 61.249em, 62.499em). Oft reicht ein Baustein, der selbst umbricht (grid, stack).'
			});
		});
		ast.walkDecls((decl) => {
			const at =
				firstLine === undefined ? undefined : firstLine + (decl.source?.start?.line ?? 1) - 1;
			// Entwurfs-Tokens (Datenfarben, 29.11.2026): je Datei einmal melden.
			if (!proposalSeen && /var\(\s*--z-ds-color-data-/.test(decl.value)) {
				proposalSeen = true;
				findings.push({
					rule: 'style/proposal-token',
					level: 'warn',
					line: at,
					message: 'Datenfarben (--z-ds-color-data-…) sind ein Entwurf ohne Figma-Vorlage.',
					suggestion:
						'Im Bericht als Entwurf nennen; vor dem Livegang in Figma anlegen lassen (ZDS-Tokens, viz-Rollen).'
				});
			}
			if (tokens.length)
				for (const [, name] of decl.value.matchAll(/var\(\s*(--z-ds-[\w-]+)/g))
					if (!tokenNames.has(name) && !ownVars.has(name)) {
						const [hint] = similar(name, [...tokenNames]);
						findings.push({
							rule: 'style/unknown-token',
							level: 'warn',
							line: at,
							message: `Token ${name} gibt es nicht.`,
							suggestion: hint
								? `Gemeint: var(${hint.name})?`
								: 'Passenden Token mit zds tokens suchen.'
						});
					}
			// Interne Werte einer Komponente von außen überschreiben (Primer: „component tokens only in
			// component CSS“).
			if (privateVars.has(decl.prop))
				findings.push({
					rule: 'style/private-property',
					level: 'warn',
					line: at,
					message: `${decl.prop} ist ein interner Wert von ${privateVars.get(decl.prop)}.`,
					suggestion:
						'Nicht überschreiben; die Komponente über ihre Eigenschaften einstellen (zds component). Fehlt eine Einstellung, die Lücke nennen.'
				});
			// Eigene Variablen dürfen feste Werte tragen — dort wird ein Wert benannt, nicht benutzt.
			if (decl.prop.startsWith('--')) return;
			// zeit.de setzt tabular-nums für Zeiten und Zähler (Audioplayer, Transkript, Karussell); falsch
			// wird es nur bei Prozentwerten. Gemeldet wird, wo das Ziel Prozent zeigt oder nicht zu sehen ist.
			if (
				((decl.prop === 'font-variant-numeric' && /tabular-nums/.test(decl.value)) ||
					(decl.prop === 'font-feature-settings' && /tnum/.test(decl.value))) &&
				showsPercent(root, el ?? null, String(decl.parent?.selector ?? ''))
			)
				findings.push({
					rule: 'style/tabular-nums',
					level: 'warn',
					line: at,
					message: `${decl.prop}: ${decl.value}: Bei Prozentwerten setzt Tablet Gothic damit ein falsches Prozentzeichen.`,
					suggestion:
						'Bei Werten mit Prozent entfernen und die Zahlen rechtsbündig setzen (text-align: end). Für Zeiten, Kurse und Zähler ohne Prozent (12:34, 1/5) ist es richtig, so macht es auch zeit.de; zeigt das Ziel im Markup kein Prozent, bleibt check still.'
				});
			const fallback = /var\(\s*(--z-ds-[\w-]+)\s*,\s*([^)]+)\)/.exec(decl.value);
			if (fallback)
				findings.push({
					rule: 'style/token-fallback',
					level: 'warn',
					line: at,
					message: `Ersatzwert am Token: var(${fallback[1]}, ${fallback[2].trim()}).`,
					suggestion: `Den Ersatzwert entfernen: var(${fallback[1]}). Fehlt der Token, meldet check das (style/unknown-token), statt dass still ein fester Wert greift.`
				});
			const family = firstFamily(decl.prop, decl.value);
			if (family && !HOUSE.has(family.toLowerCase())) {
				const loaded = decl.parent?.type === 'atrule' && decl.parent.name === 'font-face';
				findings.push({
					rule: 'style/foreign-font',
					level: 'error',
					line: at,
					message: loaded
						? `Fremde Schrift „${family}“ wird geladen.`
						: `Fremde Schrift „${family}“ als erste Wahl.`,
					suggestion: loaded
						? 'Die @font-face entfernen. Die Hausschriften bindet dist/fonts.css ein (zds template --document setzt den Link).'
						: `Die Schrift erbt von den Komponenten; sonst eine der Hausschriften: ${HOUSE_FAMILIES.join(', ')} (font-family: TabletGothic, 'Helvetica Neue', Helvetica, Arial, sans-serif).`
				});
			}
			// Farben nur für den Dunkelmodus an der Aufrufstelle: Den Wechsel machen die Tokens.
			if (COLOR_PROP.test(decl.prop) && inDarkContext(decl))
				findings.push({
					rule: 'style/theme-override',
					level: 'warn',
					line: at,
					message: `Eigene Farbe für den Dunkelmodus (${decl.prop}).`,
					suggestion:
						'Entfernen: Die Tokens wechseln hell und dunkel selbst. Passt die Farbe im Dunkeln nicht, ist das ein Fall für das Designsystem (Lücke nennen).'
				});
			// Eigene Seitenraster: Spalten und Inhaltsbreite kommen aus Grid und Section. Nicht im CSS
			// von Entwürfen: Die dürfen ihr Inneres selbst anordnen.
			const draftCss = inDraft || draftSelector(String(decl.parent?.selector ?? ''));
			if (!draftCss && decl.prop === 'grid-template-columns' && /\d|repeat|minmax/.test(decl.value))
				findings.push({
					rule: 'style/own-layout',
					level: 'warn',
					line: at,
					message: 'Eigene Spalten (grid-template-columns).',
					suggestion:
						'Für Bausteine nebeneinander zds render grid (halves, narrowWide, wideNarrow, auto); siehe zds docs seiten-bauen.'
				});
			if (
				!draftCss &&
				decl.prop === 'flex-direction' &&
				decl.value.trim() === 'column' &&
				hasGap(decl)
			)
				findings.push({
					rule: 'style/own-layout',
					level: 'warn',
					line: at,
					message: 'Eigener Stapel (flex-direction: column mit gap).',
					suggestion:
						'Für Bausteine untereinander zds render stack (gap small, medium, large; stretch für volle Breite), für eine Reihe direction=horizontal.'
				});
			if (!draftCss && decl.prop === 'max-width' && centersItself(decl))
				findings.push({
					rule: 'style/own-layout',
					level: 'warn',
					line: at,
					message: 'Eigener Container mit fester Breite und margin: auto.',
					suggestion:
						'Für Seite und Abschnitte zds render page und zds render section; die Breiten kommen von dort.'
				});
			// Auf dem Handy ausgeblendet: unter einer max-width-Bedingung display: none.
			if (decl.prop === 'display' && decl.value.trim() === 'none' && inNarrowMedia(decl))
				findings.push({
					rule: 'style/hidden-mobile',
					level: 'warn',
					line: at,
					message: 'Auf schmalen Bildschirmen ausgeblendet (display: none unter max-width).',
					suggestion:
						'Den Inhalt auf dem Handy zeigen (stapeln, wischen oder kürzer) statt ihn wegzulassen; Bausteine wie header und carousel klappen selbst ein. Doppelte Teile: <!-- zds-ignore style/hidden-mobile – Grund -->.'
				});
			// Schatten in der Seite: außer Fokusrahmen und inset.
			if (
				/^(?:box-shadow|filter)$/.test(decl.prop) &&
				(decl.prop === 'box-shadow'
					? !/^(?:none|0|inherit|initial|unset)$/.test(decl.value.trim()) &&
						!/^\s*inset\b/.test(decl.value)
					: /drop-shadow/.test(decl.value)) &&
				!/:focus/.test(String(decl.parent?.selector ?? ''))
			)
				findings.push({
					rule: 'style/shadow',
					level: 'warn',
					line: at,
					message: `Schatten in der Seite (${decl.prop}: ${decl.value.trim()}).`,
					suggestion:
						'Mit Linie (Border-Tokens) und Abstand trennen; Ebenen über der Seite gibt es als modal, popover und filter-menu mit eigenem Schatten.'
				});
			// Versalien und Sperrsatz.
			if (
				(decl.prop === 'text-transform' && /uppercase/.test(decl.value)) ||
				(decl.prop === 'letter-spacing' &&
					!/^(?:normal|0|0em|0px|inherit|initial|unset)$/.test(decl.value.trim()) &&
					!/^-/.test(decl.value.trim()))
			)
				findings.push({
					rule: 'style/caps',
					level: 'warn',
					line: at,
					message: `${decl.prop}: ${decl.value.trim()}: Versalien oder Sperrsatz.`,
					suggestion:
						'Normale Schreibung ohne Sperrung; Hierarchie über Größe und Stärke aus den Tokens.'
				});
			// Umsortieren per CSS: Sicht- und Lesereihenfolge laufen auseinander (WCAG 1.3.2, 2.4.3).
			if (
				(decl.prop === 'order' && !/^\s*0\s*$/.test(decl.value) && !decl.value.includes('var(')) ||
				(/^flex-(?:direction|flow)$/.test(decl.prop) && /-reverse\b/.test(decl.value))
			)
				findings.push({
					rule: 'style/reorder',
					level: 'warn',
					line: at,
					message: `Umsortiert per CSS (${decl.prop}: ${decl.value.trim()}).`,
					suggestion:
						'Reihenfolge im Markup ändern: Was zuerst gelesen werden soll, steht zuerst. Spalten mit zds render grid (narrowWide oder wideNarrow) statt order.'
				});
			// Ein Overlay über der ganzen Seite ist ein Dialog: dafür gibt es das Modal.
			if (decl.prop === 'position' && decl.value.trim() === 'fixed' && coversViewport(decl))
				findings.push({
					rule: 'style/overlay-rebuilt',
					level: 'warn',
					line: at,
					message: 'Eigene Fläche über der ganzen Seite (position: fixed über alles).',
					suggestion: 'Für Nachfragen und Dialoge das Modal nehmen: zds render modal.'
				});
			// Was schon aus einem Token kommt, zählt nicht — auch nicht dessen Ersatzwert.
			const value = decl.value.replace(/var\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '');
			const prop = decl.prop.toLowerCase();

			const parent = /** @type {any} */ (decl.parent);
			const targets =
				owner ?? (parent?.type === 'rule' ? componentsIn(String(parent.selector)) : []);
			// Schalter no-margin (Braid): Abstand gehört dem Layout, nicht dem Baustein. margin: auto zum
			// Zentrieren bleibt erlaubt.
			if (
				targets.length &&
				/^margin/.test(prop) &&
				exp('no-margin') &&
				!/^(?:0|0px|auto|0 auto|auto 0)$/.test(decl.value.trim())
			)
				findings.push({
					rule: 'style/component-margin',
					level: 'warn',
					line: at,
					message: `margin an .${targets[0]} (${prop}: ${decl.value.trim()}): Der Baustein schiebt sich selbst weg.`,
					suggestion:
						'Abstand über das Layout geben: Bausteine in einen stack mit gap setzen (zds render stack --set gap=…) oder in eigene Sections; margin am Baustein entfernen.'
				});
			if (targets.length && !LAYOUT.test(prop))
				findings.push({
					rule: 'style/restyle-component',
					level: 'warn',
					line: at,
					message: `Eigenes CSS ändert .${targets[0]} (${prop}).`,
					suggestion:
						'Passende Variante oder Eigenschaft nehmen (zds component <slug>). Fehlt sie, die Lücke nennen, statt die Komponente umzubauen.'
				});
			if (!tokens.length) return;

			const role = COLOR_ROLE.find(([re]) => re.test(prop))?.[1];
			const named = COLOR_PROP.test(prop) || role ? namedColors(value) : [];
			for (const color of [...[...value.matchAll(COLOR)].map((m) => m[0]), ...named]) {
				// Erst Tokens der passenden Rolle, dann Grundfarben; Rollen anderer Art fallen weg.
				const match = colorToken(color, role, table);
				const names = match?.names ?? [];
				findings.push({
					rule: 'style/fixed-color',
					level: 'warn',
					line: at,
					message: `Feste Farbe ${color} bei ${prop}.`,
					suggestion: match
						? `${match.exact ? `Gleicher Wert als Token: ${color} ist ` : `Kein Token mit genau diesem Wert, fast gleich: ${color} ≈ `}${names
								.slice(0, 3)
								.map((n) => `var(${n})`)
								.join(' oder ')}${match.exact ? '' : ` (${match.hex})`}.${
								names.every((n) => n.includes('-general-'))
									? ' Das ist eine Grundfarbe; passt eine Rolle (zds tokens), die nehmen, sonst stimmt der dunkle Modus nicht.'
									: ''
							}`
						: 'Den passenden Farb-Token wählen: zds tokens zeigt sie mit Zweck.'
				});
			}
			if (SPACING.test(prop))
				for (const hit of fixedLengths(value, spaces))
					findings.push({
						rule: 'style/fixed-spacing',
						level: 'warn',
						line: at,
						message: `Fester Abstand ${hit.text} bei ${prop}.`,
						suggestion: lengthSuggestion(hit, table.spaceAliases)
					});
			if (prop === 'font-size' || prop === 'font')
				for (const hit of fixedLengths(value, fontSizes))
					findings.push({
						rule: 'style/fixed-font-size',
						level: 'warn',
						line: at,
						message: `Feste Schriftgröße ${hit.text}.`,
						suggestion: lengthSuggestion(hit)
					});
			if (/^border(?:-\w+)*-radius$/.test(prop))
				for (const hit of fixedLengths(value, radii, PILL_REM))
					findings.push({
						rule: 'style/fixed-radius',
						level: 'warn',
						line: at,
						message: `Fester Radius ${hit.text}.`,
						suggestion: lengthSuggestion(hit)
					});
		});
	};

	/** @type {{ ast: any, firstLine: number | undefined }[]} */
	const sheets = [];
	for (const el of root.querySelectorAll('style')) {
		const ast = parseCss(el.text);
		if (!ast) continue;
		sheets.push({ ast, firstLine: line(el) });
		scan(ast, line(el));
	}
	/** @type {{ ast: any, firstLine: number | undefined, el?: any }[]} */
	const inline = [];
	for (const el of root.querySelectorAll('[style]')) {
		const ast = parseCss(el.getAttribute('style') ?? '');
		if (!ast) continue;
		inline.push({ ast, firstLine: line(el), el });
		scan(
			ast,
			line(el),
			(el.getAttribute('class') ?? '').split(/\s+/).filter((c) => componentClasses.has(c)),
			el.hasAttribute('data-zds-draft') || Boolean(el.closest?.('[data-zds-draft]')),
			el
		);
	}
	const scripts = root
		.querySelectorAll('script')
		.map((el) => el.text)
		.join('\n');
	// Ob es irgendwo einen Ausweg für weniger Bewegung gibt, lässt sich nur für eine ganze Seite
	// sagen, deren Stylesheets alle im Blick sind (eigene Dateien könnten ihn enthalten).
	const ownSheets = root
		.querySelectorAll('link')
		.filter((l) => /stylesheet/i.test(l.getAttribute('rel') ?? ''))
		.filter((l) => !/zds|tokens\.css|fonts\.googleapis/i.test(l.getAttribute('href') ?? ''));
	const wholePage = Boolean(root.querySelector('html, body')) && !ownSheets.length;
	findings.push(...motionAndFocus(sheets, inline, scripts, wholePage));
	findings.push(...aiHabits(root, sheets, inline, tokens, componentClasses));
	return findings;
}

/**
 * Zeigt das Ziel einer Regel Prozentwerte? Mit Element (style-Attribut) dessen Text, sonst die
 * Elemente, auf die der Selektor (ohne Zustände) im Markup zeigt. Ohne Treffer im Markup (CSS-Datei,
 * Selektor nicht lesbar) gilt es als möglich.
 * @param {any} root @param {any} el @param {string} selector
 */
function showsPercent(root, el, selector) {
	if (el) return /%/.test(el.text);
	/** @type {any[]} */
	let targets = [];
	try {
		const plain = selector.replace(/::?[\w-]+(?:\([^)]*\))?/g, '').trim();
		targets = plain ? root.querySelectorAll(plain) : [];
	} catch {
		targets = [];
	}
	return !targets.length || targets.some((t) => /%/.test(t.text));
}

/** Inline-Elemente und Medien: keine Fläche, auch wenn sie Farbe tragen. */
const NOT_SURFACE =
	/^(?:a|abbr|b|button|code|em|i|img|input|kbd|label|mark|picture|select|small|span|strong|sub|sup|svg|textarea|time|video|canvas|iframe|option)$/;
const BLOCK_CONTENT = 'h1, h2, h3, h4, h5, h6, p, ul, ol, dl, table, figure, form, blockquote';
const MEDIA = /^(?:img|picture|video|svg|canvas|iframe|audio)$/;
const STATE_PSEUDO =
	/:(?:hover|focus-visible|focus-within|focus|active|visited|link|checked|target)\b/g;

/** Eine Fläche mit Inhalt: Block mit Überschrift, Absatz, Liste … oder längerem Text. */
const isSurface = (/** @type {any} */ el) =>
	!NOT_SURFACE.test(el.tagName?.toLowerCase() ?? '') &&
	(Boolean(el.querySelector(BLOCK_CONTENT)) || el.textContent.trim().length >= 80);

/** Relative Helligkeit (0–1) und Sättigung (HSL) einer festen Farbe; null, wenn nicht lesbar. */
function colorFacts(/** @type {string} */ color) {
	const rgb = hexRgb(colorKey(color));
	if (!rgb) return null;
	const [r, g, b] = rgb.map((c) => c / 255);
	const lin = (/** @type {number} */ c) =>
		c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const l = (max + min) / 2;
	const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
	return { luminance: 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b), s, l };
}

/** Akzent, Marke und die dunklen Grundwerte, als Token. */
const ACCENT_TOKEN = /--z-ds-color-(?:accent-|hey-studium-)[\w-]*/;
const DARK_TOKEN = /--z-ds-color-(?:text-100|general-black-(?:100|80))\b(?!-)/;

/**
 * Typische Griffe von KI-Assistenten im eigenen CSS: farbige und dunkle Flächen, Kanten an einer
 * Seite, eigene Pillen, Verläufe, getrennte Überschriften. Wo es auf das Element ankommt (Fläche
 * oder Marke, Text oder Icon), wird der Selektor im Dokument gesucht; findet er nichts, bleibt die
 * Regel still.
 * @param {any} root
 * @param {{ ast: any, firstLine: number | undefined }[]} sheets
 * @param {{ ast: any, firstLine: number | undefined, el?: any }[]} inline
 * @param {{ name: string, light: string }[]} tokens
 * @param {Set<string>} componentClasses
 * @returns {import('./types.js').Finding[]}
 */
function aiHabits(root, sheets, inline, tokens, componentClasses) {
	const accentValues = new Set(
		tokens.filter((t) => ACCENT_TOKEN.test(t.name)).map((t) => colorKey(t.light))
	);
	/** @type {Map<string, any[]>} */
	const cache = new Map();
	/** Elemente zu einem Selektor; Pseudo-Elemente und Unlesbares → leer. @param {string} selector */
	const elementsOf = (selector) => {
		if (cache.has(selector)) return cache.get(selector) ?? [];
		let found = [];
		if (!/::|:(?:before|after|marker|placeholder|selection)\b/i.test(selector))
			try {
				found = root.querySelectorAll(selector.replace(STATE_PSEUDO, '').trim() || '*');
			} catch {
				found = [];
			}
		cache.set(selector, found);
		return found;
	};
	const ownElement = (/** @type {any} */ el) =>
		!(el.getAttribute('class') ?? '').split(/\s+/).some((c) => componentClasses.has(c));
	const hasComponent = (/** @type {string} */ selector) =>
		[...selector.matchAll(/\.(z-[\w-]+)/g)].some((m) => componentClasses.has(m[1]));

	/** @type {import('./types.js').Finding[]} */
	const findings = [];
	/**
	 * Jede Regel (oder jedes style-Attribut) mit ihren Deklarationen und den getroffenen Elementen.
	 * @type {{ decls: any[], selector: string, els: () => any[], at: (d: any) => number | undefined }[]}
	 */
	const blocks = [];
	for (const { ast, firstLine } of sheets)
		ast.walkRules((/** @type {any} */ rule) => {
			for (let n = rule.parent; n && n.type !== 'root'; n = n.parent)
				if (n.type === 'atrule' && (/keyframes$/i.test(n.name) || /\bprint\b/.test(n.params)))
					return;
			const selector = String(rule.selector);
			if (hasComponent(selector)) return; // das meldet restyle-component
			blocks.push({
				decls: rule.nodes.filter((/** @type {any} */ n) => n.type === 'decl'),
				selector,
				els: () =>
					rule.selectors.flatMap((/** @type {string} */ s) => elementsOf(s)).filter(ownElement),
				at: (d) =>
					firstLine === undefined ? undefined : firstLine + (d.source?.start?.line ?? 1) - 1
			});
		});
	for (const { ast, firstLine, el } of inline)
		if (el && ownElement(el))
			blocks.push({
				decls: ast.nodes.filter((/** @type {any} */ n) => n.type === 'decl'),
				selector: 'style-Attribut',
				els: () => [el],
				at: () => firstLine
			});

	for (const block of blocks) {
		const props = new Map(block.decls.map((d) => [d.prop.toLowerCase(), d.value.trim()]));
		for (const decl of block.decls) {
			const prop = decl.prop.toLowerCase();
			const value = decl.value.trim();
			if (prop.startsWith('--')) continue;

			// Farbige und dunkle Flächen.
			if (/^background(?:-color)?$/.test(prop) && !/color-mix\(|gradient\(/i.test(value)) {
				const own = value.replace(/var\([^()]*\)/g, '');
				const fixed = [...own.matchAll(COLOR)].map((m) => m[0]);
				const accent = ACCENT_TOKEN.test(value) || fixed.some((c) => accentValues.has(colorKey(c)));
				const dark =
					!accent &&
					(DARK_TOKEN.test(value) ||
						fixed.some((c) => {
							const f = colorFacts(c);
							return f && f.luminance < 0.03;
						}));
				const colored =
					!accent &&
					!dark &&
					fixed.some((c) => {
						const f = colorFacts(c);
						return f && f.s >= 0.5 && f.l >= 0.25 && f.l <= 0.75;
					});
				if ((accent || dark || colored) && block.els().some(isSurface))
					findings.push({
						rule: 'style/accent-surface',
						level: 'warn',
						line: block.at(decl),
						message: `${accent ? 'Fläche in Akzentfarbe' : dark ? 'Dunkle Fläche' : 'Farbige Fläche'} an ${block.selector} (${prop}: ${value}).`,
						suggestion:
							'Hell lassen: var(--z-ds-color-background-0) oder für einen hinterlegten Kasten zds render box bzw. notice-box (var(--z-ds-color-background-10)). Hervorheben über Überschrift und Reihenfolge; Rot nur an Link, Kennzeichnung oder Knopf.'
					});
			}

			// Dicke Kante an nur einer Seite.
			const side = /^border-(left|right|inline-start|inline-end)(?:-width)?$/.exec(prop);
			if (side && !/\bnone\b|\bhidden\b/.test(value)) {
				const width = edgeWidth(value);
				const others = [
					'border',
					'border-width',
					'border-top',
					'border-bottom',
					'border-block',
					'border-block-start',
					'border-block-end',
					'border-top-width',
					'border-bottom-width',
					...['left', 'right', 'inline-start', 'inline-end']
						.filter((s) => s !== side[1])
						.flatMap((s) => [`border-${s}`, `border-${s}-width`])
				]
					.map((p) => props.get(p))
					.filter((v) => v !== undefined && !/\bnone\b/.test(v ?? ''))
					.map((v) => edgeWidth(v ?? '') ?? 0);
				const colored = prop.endsWith('-width') ? props.has(`border-${side[1]}-color`) : true;
				if (width !== null && width >= 3 && colored && others.every((w) => w < width))
					findings.push({
						rule: 'style/side-edge',
						level: 'warn',
						line: block.at(decl),
						message: `Kante nur an einer Seite an ${block.selector} (${prop}: ${value}).`,
						suggestion:
							'Kante entfernen. Hervorheben über eine Überschrift oder als Kasten: zds render box bzw. notice-box; ein Zitat mit zds render quote, falls vorhanden (zds search zitat).'
					});
			}

			// Eigene Pillen.
			if (/^border(?:-[\w-]+)?-radius$/.test(prop)) {
				const round =
					/(?:^|\s)(?:50|100)%/.test(value) ||
					[...value.matchAll(LENGTH)].some(([, n, unit]) => toRem(n, unit) >= PILL_REM);
				const texty = (/** @type {any} */ el) =>
					!MEDIA.test(el.tagName?.toLowerCase() ?? '') &&
					!el.querySelector('img, picture, video') &&
					/\p{L}{3,}/u.test(el.textContent);
				if (round && block.els().some(texty))
					findings.push({
						rule: 'style/pill',
						level: 'warn',
						line: block.at(decl),
						message: `Eigene Pille an ${block.selector} (${prop}: ${value}).`,
						suggestion:
							'Für Schlagworte zds render tag, für Filter zds render filter-chips, für Knöpfe zds render button (eckig). Sonst den Radius aus den Tokens: var(--z-ds-border-radius-4).'
					});
			}

			// Verläufe.
			if (!/^(?:-webkit-)?mask/.test(prop) && /gradient\(/i.test(value)) {
				const decorative = gradients(value).filter((g) => !isScrim(g) && !hasHardStop(g));
				if (decorative.length)
					findings.push({
						rule: 'style/gradient',
						level: 'warn',
						line: block.at(decl),
						message: `Farbverlauf an ${block.selector} (${prop}).`,
						suggestion:
							'Eine Farbe aus den Tokens nehmen (var(--z-ds-color-background-0) oder -10); trennen mit Linie und Abstand.'
					});
			}

			// Getrennte Überschriften.
			const breakAll = prop === 'word-break' && value === 'break-all';
			const hyphenate = /^(?:-webkit-)?hyphens$/.test(prop) && value === 'auto';
			if (breakAll || hyphenate) {
				const heading = (/** @type {RegExp} */ tags) =>
					tags.test(lastTag(block.selector)) ||
					block.els().some((el) => tags.test(el.tagName?.toLowerCase() ?? ''));
				const hit = breakAll
					? heading(/^h[1-6]$/) || /(?:title|headline|heading)\b/i.test(lastPart(block.selector))
					: heading(/^h[12]$/);
				if (hit)
					findings.push({
						rule: 'style/hyphens',
						level: 'warn',
						line: block.at(decl),
						message: `${prop}: ${value} an der Überschrift ${block.selector}.`,
						suggestion: breakAll
							? 'Entfernen. Gegen Überlauf reicht overflow-wrap: break-word; lange Wörter lieber kürzen.'
							: 'Entfernen: Große Überschriften trennt zeit.de nicht. Bricht ein Wort nicht um, die Überschrift kürzen.'
					});
			}
		}
	}
	return findings;
}

/** Breite einer Kante in px aus „4px solid red“ oder „0.25rem“; null, wenn keine Länge da ist. */
function edgeWidth(/** @type {string} */ value) {
	const m = /(?:^|\s)(\d*\.?\d+)(px|rem|em)\b/.exec(value);
	if (m) return Number(m[1]) * (m[2] === 'px' ? 1 : 16);
	if (/\bthick\b/.test(value)) return 5;
	if (/\bmedium\b/.test(value)) return 3;
	if (/\bthin\b/.test(value)) return 1;
	return /\b(?:solid|dashed|dotted|double)\b/.test(value) ? 3 : null;
}

const lastPart = (/** @type {string} */ selector) =>
	(selector.split(',').at(-1) ?? '')
		.trim()
		.split(/\s*[\s>+~]\s*/)
		.at(-1) ?? '';
const lastTag = (/** @type {string} */ selector) =>
	lastPart(selector)
		.match(/^[a-z][\w-]*/i)?.[0]
		?.toLowerCase() ?? '';

/** Die einzelnen Verläufe eines Werts, je als Liste ihrer Teile (Richtung, Farbstopps). */
function gradients(/** @type {string} */ value) {
	/** @type {string[][]} */
	const out = [];
	for (const m of value.matchAll(/(?:repeating-)?(?:linear|radial|conic)-gradient\(/gi)) {
		let depth = 1;
		let i = (m.index ?? 0) + m[0].length;
		const start = i;
		for (; i < value.length && depth; i++) {
			if (value[i] === '(') depth++;
			if (value[i] === ')') depth--;
		}
		out.push(splitTop(value.slice(start, i - 1), ','));
	}
	return out;
}

/** Abdunklung oder Aufhellung: nur Schwarz, Weiß oder Grund, mindestens ein Stopp durchsichtig. */
function isScrim(/** @type {string[]} */ parts) {
	const stops = parts.filter(
		(p) =>
			!/^(?:to\s|\d*\.?\d+(?:deg|turn|rad)|from\s|at\s|circle|ellipse|closest|farthest)/i.test(p)
	);
	let transparent = false;
	for (const stop of stops) {
		const color = splitTop(stop, ' ')
			.filter((w) => !/^-?\d*\.?\d+(?:%|px|rem|em)?$/.test(w))
			.join(' ');
		if (/^transparent$/i.test(color) || /^#(?:[0-9a-f]{3}0|[0-9a-f]{6}00)$/i.test(color)) {
			transparent = true;
			continue;
		}
		const alpha = /^rgba?\(([^)]*)\)$/i.exec(color);
		if (alpha) {
			const nums = alpha[1].split(/[\s,/]+/).filter(Boolean);
			const a = nums.length === 4 ? parseFloat(nums[3]) : 1;
			if (a < 1) transparent = true;
			const rgb = nums.slice(0, 3);
			if (rgb.some((n) => n.startsWith('var('))) continue; // rgba(var(--…--rgb), a)
			if (!(rgb.every((n) => n === '0') || rgb.every((n) => n === '255'))) return false;
			continue;
		}
		if (/^(?:black|white|#000(?:000)?|#fff(?:fff)?)$/i.test(color)) continue;
		// Eigene Variablen sind nicht zu bewerten; von den Tokens nur Grund, Schwarz und Weiß.
		if (
			/^var\(--z-ds-color-(?:background-0|general-(?:black|white)-[\w-]+)\)$/.test(color) ||
			/^var\(--(?!z-ds-)[\w-]+\)$/.test(color)
		) {
			if (/general-(?:black|white)-(?:40|60|80)/.test(color)) transparent = true;
			continue;
		}
		return false;
	}
	return transparent;
}

/** Zwei Farben an derselben Stelle: ein harter Übergang (Balken, Streifen), kein Verlauf. */
function hasHardStop(/** @type {string[]} */ parts) {
	const positions = parts
		.map((p) => /\s(-?\d*\.?\d+(?:%|px|rem|em))\s*$/.exec(p)?.[1])
		.filter(Boolean);
	return positions.some((p, i) => i > 0 && p === positions[i - 1]);
}

const HOUSE = new Set(HOUSE_FAMILIES.map((f) => f.toLowerCase()));
/** Werte, die keine Schrift wählen, sondern weitergeben oder Code setzen. */
const NEUTRAL_FONT =
	/^(?:inherit|initial|unset|revert|revert-layer|var\(.*|monospace|ui-monospace)$/i;

/**
 * Erste Schrift einer font-family oder font-Angabe, ohne Anführungszeichen; null, wenn sie
 * nichts wählt (inherit, Variable, Code) oder sich nicht lesen lässt.
 * @param {string} prop @param {string} value
 */
function firstFamily(prop, value) {
	let list = '';
	if (prop === 'font-family') list = value;
	else if (prop === 'font') {
		// Kurzform: die Schriften stehen nach der Größe (mit optionaler Zeilenhöhe).
		const m = /(?:^|\s)(?:[\d.]+(?:px|r?em|%|pt|vw|vh)|var\([^)]*\))(?:\s*\/\s*\S+)?\s+(.+)$/.exec(
			value
		);
		if (!m) return null;
		list = m[1];
	} else return null;
	const first = list
		.split(',')[0]
		.trim()
		.replace(/^['"]|['"]$/g, '')
		.trim();
	if (!first || NEUTRAL_FONT.test(first) || /!important/.test(first)) return null;
	return first;
}

/** CSS lesen; kaputtes CSS ist nicht Sache dieser Prüfung. @param {string} css */
function parseCss(css) {
	try {
		return postcss.parse(css);
	} catch {
		return null;
	}
}

/**
 * Auf oberster Ebene trennen (Kommas oder Leerraum außerhalb von Klammern): „transform .2s
 * cubic-bezier(0, 0, .2, 1), opacity .2s“ → zwei Teile mit je drei Wörtern.
 * @param {string} value @param {',' | ' '} sep
 */
function splitTop(value, sep) {
	/** @type {string[]} */
	const out = [];
	let depth = 0;
	let current = '';
	for (const ch of value) {
		if (ch === '(') depth++;
		if (ch === ')') depth--;
		if (depth === 0 && (sep === ',' ? ch === ',' : /\s/.test(ch))) {
			if (current.trim()) out.push(current.trim());
			current = '';
			continue;
		}
		current += ch;
	}
	if (current.trim()) out.push(current.trim());
	return out;
}

const TIME_WORD = /^(\d*\.?\d+)(ms|s)$/i;
/** '.2s' → 200, '150ms' → 150, sonst null. @param {string} word */
const toMs = (word) => {
	const m = word.match(TIME_WORD);
	if (!m) return null;
	return m[2].toLowerCase() === 's' ? Math.round(parseFloat(m[1]) * 1000) : parseFloat(m[1]);
};
const TIMING_WORD =
	/^(?:ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end|allow-discrete|normal)$/i;
const ANIMATION_WORD =
	/^(?:ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end|infinite|alternate|alternate-reverse|reverse|normal|forwards|backwards|both|none|running|paused)$/i;
const GLOBAL_VALUE = /^(?:none|initial|inherit|unset|revert|revert-layer)$/i;

/**
 * @typedef {{ prop: string | null, duration: number, timing: string, raw: string, decl: any }} TransitionPart
 * prop null: keine Eigenschaft genannt, die Angabe gilt für alle.
 */

/**
 * Was eine Regel überblendet, aus der Kurzform und transition-property/-duration. Werte aus
 * var(…) sind unbekannt und fallen weg.
 * @param {any[]} decls @returns {TransitionPart[]}
 */
function ruleTransitions(decls) {
	/** @type {TransitionPart[]} */
	let parts = [];
	for (const decl of decls) {
		if (!/^(?:-webkit-)?transition$/i.test(decl.prop)) continue;
		const value = decl.value.trim();
		if (GLOBAL_VALUE.test(value) || /^var\([^()]*\)$/i.test(value)) {
			parts = [];
			continue;
		}
		parts = splitTop(value, ',').flatMap((raw) => {
			const words = splitTop(raw, ' ');
			const prop =
				words.find((w) => !TIME_WORD.test(w) && !TIMING_WORD.test(w) && !w.includes('(')) ?? null;
			const times = words.map(toMs).filter((n) => n !== null);
			// var(…) als Kurve ist unschädlich; könnte es Eigenschaft oder Dauer sein, bleibt der Teil weg.
			if (/var\(/i.test(raw) && (prop === null || !times.length)) return [];
			return [
				{
					prop: prop?.toLowerCase() ?? null,
					duration: times[0] ?? 0,
					timing: words.filter((w) => w !== prop).join(' '),
					raw,
					decl
				}
			];
		});
	}
	const propDecl = decls.findLast((d) => d.prop.toLowerCase() === 'transition-property');
	const durDecl = decls.findLast((d) => d.prop.toLowerCase() === 'transition-duration');
	if ([propDecl, durDecl].some((d) => d && /var\(/i.test(d.value))) return [];
	if (propDecl) {
		const durations = durDecl
			? splitTop(durDecl.value, ',').map((t) => toMs(t) ?? 0)
			: parts.length
				? parts.map((p) => p.duration)
				: [0];
		parts = splitTop(propDecl.value, ',')
			.filter((p) => !GLOBAL_VALUE.test(p))
			.map((prop, i) => ({
				prop: prop.toLowerCase(),
				duration: durations[i % durations.length],
				timing: parts[0]?.timing.replace(/\bnone\b\s*/, '') ?? '',
				raw: prop,
				decl: propDecl
			}));
	} else if (durDecl && parts.length) {
		const durations = splitTop(durDecl.value, ',').map((t) => toMs(t) ?? 0);
		parts = parts.map((p, i) => ({ ...p, duration: durations[i % durations.length] }));
	}
	return parts;
}

/**
 * Animationen einer Regel: Name, Dauer, endlos oder nicht. Namen aus var(…) fallen weg.
 * @param {any[]} decls
 * @returns {{ name: string, duration: number, infinite: boolean, decl: any }[]}
 */
function ruleAnimations(decls) {
	/** @type {{ name: string, duration: number, infinite: boolean, decl: any }[]} */
	let out = [];
	for (const decl of decls) {
		const prop = decl.prop.toLowerCase().replace(/^-webkit-/, '');
		if (prop !== 'animation' && prop !== 'animation-name') continue;
		if (prop === 'animation-name' && /var\(/i.test(decl.value)) {
			out = [];
			continue;
		}
		out = splitTop(decl.value, ',').flatMap((raw) => {
			const words = splitTop(raw, ' ');
			const name =
				prop === 'animation-name'
					? raw
					: words.find(
							(w) =>
								!TIME_WORD.test(w) &&
								!ANIMATION_WORD.test(w) &&
								!/^\d*\.?\d+$/.test(w) &&
								!w.includes('(')
						);
			if (!name || GLOBAL_VALUE.test(name)) return [];
			const times = words.map(toMs).filter((n) => n !== null);
			return [
				{
					name,
					duration: times[0] ?? 0,
					// Ein var(…) könnte „infinite“ sein: dann gilt die Animation als endlos (still).
					infinite: words.some((w) => /^infinite$/i.test(w) || /^var\(/i.test(w)),
					decl
				}
			];
		});
	}
	const count = decls.findLast((d) => d.prop.toLowerCase() === 'animation-iteration-count');
	const duration = decls.findLast((d) => d.prop.toLowerCase() === 'animation-duration');
	return out.map((a) => ({
		...a,
		infinite: a.infinite || /infinite/i.test(count?.value ?? ''),
		duration: (duration && toMs(splitTop(duration.value, ',')[0])) ?? a.duration
	}));
}

/** Zustände in Selektoren: Bedienung, ARIA-Zustand, Zustandsklassen. */
const STATE_PART =
	/:(?:hover|focus-visible|focus-within|focus|active|checked)\b|\[(?:aria-(?:expanded|pressed|checked|selected|current)|open|data-state)\b[^\]]*\]|\.is-[\w-]+/gi;
/** Selektor ohne Zustände: „.karte:hover“ und „.karte.is-open“ werden zu „.karte“. */
const baseOf = (/** @type {string} */ selector) =>
	selector
		.replace(new RegExp(`:not\\(\\s*(?:${STATE_PART.source})\\s*\\)`, 'gi'), '')
		.replace(STATE_PART, '')
		.replace(/\s+/g, ' ')
		.trim();
const hasState = (/** @type {string} */ selector) => baseOf(selector) !== selector.trim();

/**
 * Zielt t auf dasselbe Element wie s, nur in einem Zustand? („.karte“ → „.karte:hover“,
 * „.menu“ → „.menu.offen“.) Nachfahren zählen nicht: „.karte:hover .titel“ ist ein anderes Element.
 * @param {string} s @param {string} t
 */
function sameElementInState(s, t) {
	if (s === t) return false;
	if (hasState(t) && baseOf(t) === baseOf(s)) return true;
	return t.startsWith(s) && /^[.:[][^\s>+~]*$/.test(t.slice(s.length));
}

/** Eigenschaften, die keinen sichtbaren Zustand setzen. */
const NOT_VISIBLE = /^(?:--|transition|animation|cursor|will-change|pointer-events)/i;
/** Bewegung in Transitions. */
const MOVING_TRANSITION =
	/^(?:transform|translate|scale|rotate|filter|top|right|bottom|left|inset)$/;
/** Bewegung in Keyframes; Deckkraft und Farbe bewegen nichts. */
const MOVING_KEYFRAME =
	/^(?:transform|translate|scale|rotate|filter|top|right|bottom|left|inset(?:-.+)?|margin(?:-.+)?|offset(?:-.+)?|background-position|width|height)$/;
/** Anheben und Verschieben bei Hover — das bleibt auf Touch nach dem Tippen stehen. */
const LIFT = /^(?:transform|translate|scale|rotate|box-shadow|filter)$/i;
/** Bedienung, auf die eine Oberfläche sofort antworten soll. */
const INTERACTIVE = /:(?:hover|active|focus|focus-visible)\b|\[aria-expanded\b/i;
/** Ein- und ausschaltbare Zustände: Hier springen Keyframes beim Zurückschalten. */
const TOGGLED =
	/:(?:hover|active|focus|focus-visible|focus-within|checked)\b|\[(?:aria-(?:expanded|pressed|checked|selected)|open)\b|\.(?:is-(?:open|active|expanded|selected|checked|on)|open|active|expanded|selected)\b|--(?:open|active|expanded|selected)\b/i;
const OUTLINE_NONE = /^(?:none|0(?:px)?)(?:\s+(?:none|0(?:px)?))*$/i;
/** Was einen Fokus sichtbar macht, wenn outline fehlt. */
const visibleFocus = (/** @type {any} */ d) => {
	const prop = d.prop.toLowerCase();
	const value = d.value.trim();
	if (/^outline(?:-width|-style)?$/.test(prop)) return !OUTLINE_NONE.test(value);
	if (prop === 'box-shadow') return !/^none$/i.test(value);
	return /^(?:border|background|text-decoration)/.test(prop);
};
/** Zielt der letzte Teil des Selektors erkennbar auf etwas Fokussierbares? */
function targetsFocusable(/** @type {string} */ selector) {
	if (/:focus/.test(selector)) return true;
	const last = (selector.split(/\s*[\s>+~]\s*/).at(-1) ?? '').replace(/::?[\w-]+(\(.*\))?$/, '');
	return (
		/^(?:a|button|input|select|textarea|summary|area|iframe)(?![\w-])/i.test(last) ||
		/^\*/.test(last) ||
		/\[(?:tabindex|href|contenteditable|role)\b/i.test(last)
	);
}
const tagOf = (/** @type {string} */ selector) =>
	(selector.split(/\s*[\s>+~]\s*/).at(-1) ?? '').match(/^[a-z][\w-]*/i)?.[0]?.toLowerCase() ?? '';

/**
 * @typedef {{ selectors: string[], decls: any[], firstLine: number | undefined, media: string[], inline: boolean, node: any }} Entry
 */

/**
 * Regeln über das ganze Dokument: Bewegung und Fokus. Sie brauchen den Zusammenhang (gibt es
 * eine :focus-visible-Regel, eine prefers-reduced-motion-Abfrage, einen Hover-Zustand?), deshalb
 * nicht je Deklaration. Im Zweifel still: Ein falscher Alarm ist schlimmer als ein verpasster Fall.
 * @param {{ ast: any, firstLine: number | undefined }[]} sheets
 * @param {{ ast: any, firstLine: number | undefined }[]} inline
 * @param {string} scripts  Text der <script>-Blöcke (matchMedia zählt als Abfrage)
 * @param {boolean} wholePage  ganze Seite ohne eigene Stylesheets: nur dann lässt sich sagen, dass
 *   eine prefers-reduced-motion-Abfrage fehlt
 * @returns {import('./types.js').Finding[]}
 */
function motionAndFocus(sheets, inline, scripts, wholePage) {
	/** @type {Entry[]} */
	const entries = [];
	/** @type {Map<string, Set<string>>} */
	const keyframes = new Map();
	let guarded = !wholePage || /prefers-reduced-motion/i.test(scripts);
	for (const { ast, firstLine } of sheets) {
		ast.walkAtRules((/** @type {any} */ at) => {
			if (/prefers-reduced-motion/i.test(at.params)) guarded = true;
			if (!/keyframes$/i.test(at.name)) return;
			const props = keyframes.get(at.params.trim()) ?? new Set();
			at.walkDecls((/** @type {any} */ d) => props.add(d.prop.toLowerCase()));
			keyframes.set(at.params.trim(), props);
		});
		ast.walkRules((/** @type {any} */ rule) => {
			/** @type {string[]} */
			const media = [];
			for (let n = rule.parent; n && n.type !== 'root'; n = n.parent)
				if (n.type === 'atrule') {
					if (/keyframes$/i.test(n.name)) return;
					media.push(`${n.name} ${n.params}`);
				}
			entries.push({
				selectors: rule.selectors.map((/** @type {string} */ s) => s.trim()),
				decls: rule.nodes.filter((/** @type {any} */ n) => n.type === 'decl'),
				firstLine,
				media,
				inline: false,
				node: rule
			});
		});
	}
	for (const { ast, firstLine } of inline)
		entries.push({
			selectors: [],
			decls: ast.nodes.filter((/** @type {any} */ n) => n.type === 'decl'),
			firstLine,
			media: [],
			inline: true,
			node: ast
		});

	/**
	 * Was die Zustände derselben Elemente sichtbar ändern („.karte:hover“ zu „.karte“).
	 * @param {string[]} selectors @param {(t: string) => boolean} [which]
	 */
	const changedInStates = (selectors, which = () => true) => {
		/** @type {Set<string>} */
		const props = new Set();
		for (const other of entries)
			if (other.selectors.some((t) => which(t) && selectors.some((s) => sameElementInState(s, t))))
				for (const d of other.decls) if (!NOT_VISIBLE.test(d.prop)) props.add(d.prop.toLowerCase());
		return props;
	};

	/** @type {import('./types.js').Finding[]} */
	const findings = [];
	/** @type {{ entry: Entry, at: number | undefined, what: string, kind: 'animation' | 'transition' }[]} */
	const moving = [];
	for (const entry of entries) {
		const at = (/** @type {any} */ decl) =>
			entry.firstLine === undefined || entry.inline
				? entry.firstLine
				: entry.firstLine + (decl.source?.start?.line ?? 1) - 1;
		const where = entry.selectors.join(', ') || 'style-Attribut';
		const transitions = ruleTransitions(entry.decls);
		const animations = ruleAnimations(entry.decls);
		const states = () => [...changedInStates(entry.selectors)];

		// transition: all — und transition ohne Eigenschaft, die ebenfalls für alle gilt.
		for (const decl of entry.decls) {
			const prop = decl.prop.toLowerCase().replace(/^-webkit-/, '');
			const all = transitions.filter(
				(p) => p.decl === decl && (p.prop === 'all' || p.prop === null) && p.duration > 0
			);
			if (prop === 'transition' && all.length) {
				const changed = states();
				const timing = all[0].timing || '200ms ease-out';
				findings.push({
					rule: 'style/transition-all',
					level: 'warn',
					line: at(decl),
					message:
						all[0].prop === null
							? `transition: ${decl.value} nennt keine Eigenschaft und gilt damit für alle, auch Breite, Höhe und Abstände.`
							: `transition: ${decl.value} überblendet jede Eigenschaft, die sich ändert, auch Breite, Höhe und Abstände.`,
					suggestion: changed.length
						? `Nur nennen, was sich in den Zuständen ändert: transition: ${changed.map((c) => `${c} ${timing}`).join(', ')}.`
						: `Die Eigenschaften nennen, die sich ändern, je eine Angabe: transition: <eigenschaft> ${timing}, …`
				});
			}
			if (
				prop === 'transition-property' &&
				splitTop(decl.value, ',').some((v) => v.toLowerCase() === 'all')
			) {
				const changed = states();
				findings.push({
					rule: 'style/transition-all',
					level: 'warn',
					line: at(decl),
					message: `transition-property: ${decl.value} überblendet jede Eigenschaft, die sich ändert.`,
					suggestion: changed.length
						? `Nur nennen, was sich in den Zuständen ändert: transition-property: ${changed.join(', ')}.`
						: 'Die Eigenschaften nennen, die sich ändern: transition-property: <eigenschaft>, …'
				});
			}
			if (prop === 'will-change' && /(^|[\s,])all([\s,]|$)/i.test(decl.value))
				findings.push({
					rule: 'style/transition-all',
					level: 'warn',
					line: at(decl),
					message: `will-change: ${decl.value} gilt nicht: all ist dort kein erlaubter Wert, der Browser verwirft die Angabe.`,
					suggestion:
						'Die Eigenschaft nennen, die gleich animiert wird (will-change: transform), oder will-change weglassen.'
				});
		}

		// Fokusrahmen entfernt, ohne Ersatz.
		if (!entry.inline)
			for (const decl of entry.decls) {
				if (!/^outline(?:-style)?$/i.test(decl.prop) || !OUTLINE_NONE.test(decl.value.trim()))
					continue;
				const offenders = entry.selectors.filter((s) => {
					if (/:not\(\s*:focus-visible\s*\)/i.test(s)) return false; // das richtige Muster
					const focusRule = /:focus/i.test(s);
					if (!focusRule && !targetsFocusable(s)) return false; // nicht zu entscheiden: still
					if (focusRule && entry.decls.some(visibleFocus)) return false;
					const replaced = entries.some(
						(other) =>
							other !== entry &&
							other.decls.some(visibleFocus) &&
							other.selectors.some(
								(t) =>
									/:focus/i.test(t) &&
									!/:not\(\s*:focus-visible\s*\)/i.test(t) &&
									(baseOf(t) === baseOf(s) ||
										['', '*'].includes(baseOf(t)) ||
										(tagOf(t) !== '' && tagOf(t) === tagOf(s) && baseOf(t) === tagOf(t)) ||
										// Rahmen am Pseudo-Element oder an einem Kind (::after, .ring) …
										(/^(?:::|[\s>])/.test(baseOf(t).slice(baseOf(s).length)) &&
											baseOf(t).startsWith(baseOf(s))) ||
										// … oder am Behälter, der den Fokus mit :focus-within zeigt.
										/:focus-within/i.test(t))
							)
					);
					return !replaced;
				});
				if (!offenders.length) continue;
				const target = baseOf(offenders[0]) || '*';
				findings.push({
					rule: 'style/outline-none',
					level: 'error',
					line: at(decl),
					message: `outline: ${decl.value} an ${offenders.join(', ')} nimmt den Fokusrahmen, ohne Ersatz unter :focus-visible.`,
					suggestion: `Nur für Maus und Touch ausblenden: ${target}:focus:not(:focus-visible) { outline: none }. Oder einen eigenen Rahmen setzen: ${target}:focus-visible { outline: 2px solid var(--z-ds-color-focus-100); outline-offset: 2px }.`
				});
			}

		// Hover, der anhebt oder verschiebt, außerhalb von @media (hover: hover).
		const hovers = entry.selectors.filter((s) => /:hover\b/i.test(s));
		if (
			hovers.length &&
			!entry.media.some((m) =>
				/\(\s*(?:any-)?hover\s*:\s*hover\s*\)|\(\s*(?:any-)?pointer\s*:\s*fine\s*\)/i.test(m)
			)
		) {
			// Jede Änderung zählt, nicht nur Anheben und Verschieben: Seit dem 29.11.2026 hält das Paket selbst
			// alle Hover-Regeln in @media (hover: hover).
			const lift = entry.decls.filter((d) => !GLOBAL_VALUE.test(d.value.trim()));
			if (lift.length)
				findings.push({
					rule: 'style/hover-media',
					level: 'warn',
					line: at(lift[0]),
					message: `${hovers.join(', ')} setzt ${lift.map((d) => d.prop).join(', ')} auf :hover; auf Touch-Geräten bleibt das nach dem Tippen stehen.`,
					suggestion: `In @media (hover: hover) { ${hovers.join(', ')} { ${lift.map((d) => `${d.prop}: ${d.value}`).join('; ')} } } setzen.`
				});
		}

		// Bewegung sammeln (für prefers-reduced-motion).
		if (!guarded && !entry.inline) {
			for (const a of animations) {
				const props = keyframes.get(a.name);
				const moves = [...(props ?? [])].filter((p) => MOVING_KEYFRAME.test(p));
				if (moves.length)
					moving.push({ entry, at: at(a.decl), what: `animation ${a.name}`, kind: 'animation' });
			}
			for (const p of transitions) {
				if (p.duration <= 0) continue;
				const moves =
					p.prop === null || p.prop === 'all'
						? states().filter((c) => MOVING_TRANSITION.test(c))
						: MOVING_TRANSITION.test(p.prop)
							? [p.prop]
							: [];
				if (moves.length)
					moving.push({
						entry,
						at: at(p.decl),
						what: `transition ${moves.join(', ')}`,
						kind: 'transition'
					});
			}
		}

		// animation auf einem Zustand, der wieder zurückgeht.
		const toggled = entry.selectors.filter((s) => TOGGLED.test(s));
		const reducing = entry.media.some((m) => /prefers-reduced-motion/i.test(m));
		const stateAnimations =
			toggled.length && !reducing ? animations.filter((a) => !a.infinite) : [];
		for (const a of stateAnimations) {
			const props = [...(keyframes.get(a.name) ?? [])].filter((p) => !p.startsWith('--'));
			const base = baseOf(toggled[0]) || toggled[0];
			findings.push({
				rule: 'style/animation-on-state',
				level: 'warn',
				line: at(a.decl),
				message: `animation ${a.name} an ${toggled.join(', ')}: Keyframes laufen beim Verlassen des Zustands nicht zurück, sie springen.`,
				suggestion: props.length
					? `Eine Transition nehmen: ${base} { transition: ${props.map((p) => `${p} 200ms ease-out`).join(', ')} }, und in ${toggled[0]} nur die Zielwerte setzen.`
					: `Eine Transition nehmen: am Grundzustand ${base} transition: <eigenschaft> 200ms ease-out, in ${toggled[0]} nur die Zielwerte.`
			});
		}

		// Zu lange Rückmeldung auf Bedienung.
		const interactive = entry.selectors.filter((s) => INTERACTIVE.test(s));
		const reacting = interactive.length
			? null
			: changedInStates(entry.selectors, (t) => INTERACTIVE.test(t));
		/** @type {Map<any, TransitionPart[]>} */
		const slow = new Map();
		for (const p of transitions) {
			if (p.duration <= 300) continue;
			const applies = reacting
				? p.prop === null || p.prop === 'all'
					? reacting.size > 0
					: reacting.has(p.prop)
				: true;
			if (applies) slow.set(p.decl, [...(slow.get(p.decl) ?? []), p]);
		}
		for (const [decl, parts] of slow) {
			const trigger = interactive.length
				? interactive.join(', ')
				: entries
						.flatMap((o) => o.selectors)
						.filter(
							(t) => INTERACTIVE.test(t) && entry.selectors.some((s) => sameElementInState(s, t))
						)
						.join(', ');
			findings.push({
				rule: 'style/motion-duration',
				level: 'warn',
				line: at(decl),
				message: `${parts.map((p) => p.raw).join(', ')} bei ${trigger}: ${Math.max(...parts.map((p) => p.duration))} ms Rückmeldung auf Bedienung wirken träge.`,
				suggestion: `Höchstens 300 ms, mit starkem ease-out: ${decl.prop}: ${parts.map((p) => `${p.prop ?? '<eigenschaft>'} 200ms ease-out`).join(', ')}.`
			});
		}
	}

	if (moving.length) {
		const selectors = [...new Set(moving.map((m) => m.entry.selectors.join(', ')))];
		const kinds = new Set(moving.map((m) => m.kind));
		findings.push({
			rule: 'style/reduced-motion',
			level: 'warn',
			line: moving[0].at,
			message: `Bewegung ohne prefers-reduced-motion: ${moving
				.slice(0, 3)
				.map((m) => `${m.what} an ${m.entry.selectors.join(', ')}`)
				.join('; ')}${moving.length > 3 ? ` und ${moving.length - 3} weitere` : ''}.`,
			suggestion: `Abschalten, wenn weniger Bewegung gewünscht ist: @media (prefers-reduced-motion: reduce) { ${selectors.join(', ')} { ${kinds.has('animation') ? 'animation: none; ' : ''}${kinds.has('transition') ? 'transition: none; ' : ''}} }`
		});
	}
	return findings;
}
