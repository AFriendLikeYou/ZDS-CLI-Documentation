// @ts-check
/**
 * Markup-Check: prüft fremdes HTML gegen die Regeln der Definitionen. Das ist
 * die Prüfung, die Agenten brauchen — nicht noch mehr Information, sondern ein
 * „stimmt das so?“ mit Zeile, Regel und Vorschlag.
 */
import { parse } from 'node-html-parser';
import { similar } from './errors.js';
import { COMPOSITION_RULES, compositionFindings } from './grammar.js';
import { instantiate } from './instantiate.js';
import { checkStyles, colorTokenFor, STYLE_RULES } from './style-check.js';
import { FORMATS } from '../foundations/layout.js';

/** Klassen der Grundlagen (src/foundations), die zu keiner Komponente gehören: die Bildformate. */
const FOUNDATION_CLASSES = FORMATS.flatMap((f) => [f.mobile, f.desktop]);

/** Regeln, die für alle Komponenten gelten — dieselben Sätze stehen in dist/AGENTS.md. */
export const MARKUP_RULES = [
	{
		id: 'zds/unknown-class',
		level: /** @type {const} */ ('warn'),
		text: 'Klassen mit z- gehören zu einer Komponente im Paket. Eine z-Klasse, die keine Komponente kennt, ist erfunden oder nicht beschrieben: nicht nachbauen, sondern die Lücke nennen.'
	},
	{
		id: 'zds/rebuilt-element',
		level: /** @type {const} */ ('warn'),
		text: 'Ein nacktes <button>, <input type="checkbox">, <input type="radio">, <textarea>, <select> oder Textfeld baut nach, was das Paket als Komponente hat. Markup aus zds render nehmen; bewusste Ausnahmen mit zds-ignore und Grund.'
	},
	{
		id: 'zds/fake-control',
		level: /** @type {const} */ ('error'),
		text: 'Bedienelemente nicht aus <div> oder <span> bauen (role="button", onclick) und keine Links ohne Ziel (href="#"): Tastatur und Screenreader gehen sonst leer aus. Für Handlungen <button>, für Wege <a href>.'
	},
	{
		id: 'zds/img-alt',
		level: /** @type {const} */ ('error'),
		text: 'Jedes <img> hat ein alt-Attribut: beschreibend, oder alt="" wenn das Bild nur schmückt.'
	},
	{
		id: 'zds/icon-stroke-on-fill',
		level: /** @type {const} */ ('warn'),
		text: 'Die Klasse z-icon-stroke (Linie, ohne Füllung) gehört nur an Icons, die als Linie gezeichnet sind. An einem Flächen-Icon wie chevron-right oder arrow-right macht sie die Form hohl oder zu dick.'
	},
	{
		id: 'zds/icon-sprite',
		level: /** @type {const} */ ('warn'),
		text: 'Icons verweisen mit <use href="#svg-…"> auf das Sprite (dist/icons-sprite.svg). Eine ganze Seite muss es einbinden, sonst bleiben die Icons leer.'
	},
	{
		id: 'zds/draft',
		level: /** @type {const} */ ('warn'),
		text: 'Ein Entwurf aus zds imagine (data-zds-draft="<name>", class="z-<name>") ist nicht im System: Er wird immer gemeldet, gehört als Entwurf in den Bericht und erst nach Freigabe durch das Team in Produktion. Name englisch mit Bindestrich.'
	},
	{
		id: 'zds/proposal',
		level: /** @type {const} */ ('warn'),
		text: 'Bausteine, die als Entwurf ohne Figma-Vorlage ins Paket kamen (Auswahlfeld, mehrzeiliges Feld, Datenfarben), stehen immer im Ergebnis: vor dem Livegang in Figma bauen und vom Team freigeben lassen.'
	},
	{
		id: 'zds/replaced',
		level: /** @type {const} */ ('warn'),
		text: 'Veraltete Bausteine (status deprecated) nicht neu einsetzen; der Befund nennt den Nachfolger, wenn es einen gibt (replacedBy).'
	},
	{
		id: 'zds/draft-exists',
		level: /** @type {const} */ ('error'),
		text: 'Kein Entwurf für etwas, das es schon gibt: Hat der Name eine Komponente, deren Markup aus zds render nehmen.'
	},
	{
		id: 'zds/variant-conflict',
		level: /** @type {const} */ ('warn'),
		text: 'Je Auswahl (Variante, Größe, Typ …) genau ein Wert: nie zwei Modifier derselben Achse an einem Element.',
		exceptions: ['Teaser mit mehreren Layouts meldet nur teaser/one-layout, nicht beide Regeln.']
	},
	{
		id: 'zds/tokens-missing',
		level: /** @type {const} */ ('error'),
		text: 'Eine ganze Seite mit ZDS-Stylesheets bindet zuerst dist/tokens.css ein; ohne sie hat kein Token einen Wert.'
	},
	{
		id: 'zds/asset-missing',
		level: /** @type {const} */ ('warn'),
		text: 'Stylesheets, Skripte und das Icon-Sprite, die eine Seite mit relativem Pfad einbindet, liegen neben ihr. Geprüft nur an Dateien (zds check <datei>), nicht an Markup aus der Zwischenablage; Adressen mit https: oder / bleiben unberührt.'
	},
	{
		id: 'zds/placeholder-text',
		level: /** @type {const} */ ('warn'),
		text: 'Keine Platzhalter in eckigen Klammern ([TITEL], [Anriss der Redaktion]) im fertigen Markup.',
		exceptions: [
			'Redaktionelle Klammern ([Anm. d. Red.: …], [sic], […]) und Text in <script>, <style> und <template> zählen nicht. Ein Platzhalter im versteckten Flächenlink des Teasers, der sichtbar daneben steht, wird einmal gemeldet.'
		]
	},
	{
		id: 'zds/foreign-content',
		level: /** @type {const} */ ('warn'),
		text: 'Kein Füll- und Fremdinhalt: kein „Lorem ipsum“, keine „Mustermann“-Namen, keine Adressen bei example.com, kein „TODO“, keine Bilder von Platzhalter-Diensten (picsum, placehold …) und kein CSS-Baukasten vom CDN (Tailwind).',
		exceptions: ['Text in <code>, <pre>, <script>, <style> und <template>.']
	},
	{
		id: 'zds/default-text',
		level: /** @type {const} */ ('warn'),
		text: 'Auf einer ganzen Seite steht kein Beispieltext aus zds render mehr: keine Namen wie „Anna Beispiel“, keine Beispiel-Titel und -Kicker, kein „Vor 2 Stunden“, nicht dieselbe Kommentarzahl an drei oder mehr Teasern. Eigene Texte mit --set setzen oder den Teil abschalten.',
		exceptions: [
			'Gemeldet wird erst, wenn keine Platzhalter in eckigen Klammern mehr stehen; bis dahin meldet zds/placeholder-text. Beschriftungen (Knöpfe, Labels, aria-label, „Mehr anzeigen“) und Markennamen sind kein Beispieltext.'
		]
	},
	{
		id: 'page/site-header',
		level: /** @type {const} */ ('warn'),
		text: 'Eine ganze Seite (<main> mit Inhalt) hat vor <main> den Skip Link und den Seitenkopf (zds render skip-link, zds render header).',
		exceptions: [
			'Eine Warnung, kein Fehler: Seiten in einem fremden Rahmen (App, eingebettete Seite) haben keinen eigenen Kopf. Dann mit <!-- zds-ignore page/site-header – Grund --> begründen.'
		]
	},
	{
		id: 'page/site-footer',
		level: /** @type {const} */ ('warn'),
		text: 'Eine ganze Seite hat nach <main> den Seitenfuß (.z-page__footer) mit dem Footer (zds render footer) darin, davor die Brotkrumen, wo es welche gibt.',
		exceptions: [
			'Seiten in einem fremden Rahmen: mit <!-- zds-ignore page/site-footer – Grund --> begründen.'
		]
	},
	{
		id: 'page/breadcrumbs-place',
		level: /** @type {const} */ ('warn'),
		text: 'Brotkrumen stehen im Seitenfuß (.z-page__footer) vor dem Footer, nicht in <main>.'
	},
	{
		id: 'zds/unclosed',
		level: /** @type {const} */ ('error'),
		text: 'Jedes geöffnete <svg>, <template>, <section>, <div> … wird geschlossen. Ein offenes Element verschluckt alles danach.'
	},
	{
		id: 'zds/icon-button-label',
		level: /** @type {const} */ ('error'),
		text: 'Ein Button oder Text Button nur mit Icon braucht aria-label, das die Aktion nennt.'
	},
	{
		id: 'zds/duplicate-id',
		level: /** @type {const} */ ('error'),
		text: 'Jede id nur einmal im Dokument. Mehrere Komponenten derselben Art brauchen je eine eigene Kennung.'
	},
	{
		id: 'zds/ignore-without-reason',
		level: /** @type {const} */ ('warn'),
		text: 'Eine Ausnahme (<!-- zds-ignore <regel> – Grund -->) gilt nur mit einem Grund aus echten Wörtern (mindestens zwei, zusammen ab zehn Zeichen) und nur für Warnungen; Fehler lassen sich nicht abschalten. Sie gilt für das nächste Element (in CSS: die nächste Regel); für die ganze Datei: zds-ignore-file.'
	},
	{
		id: 'zds/ignore-not-allowed',
		level: /** @type {const} */ ('warn'),
		text: 'Eine Ausnahme für einen Fehler gilt nicht: Fehler (kaputt oder nicht barrierefrei) werden behoben, nicht abgeschaltet.'
	},
	{
		id: 'zds/ignore-unknown-rule',
		level: /** @type {const} */ ('warn'),
		text: 'Eine Ausnahme nennt eine Regel, die es gibt (die ID aus dem Befund). Vertippt gilt sie nirgends.'
	},
	{
		id: 'zds/ignore-unused',
		level: /** @type {const} */ ('warn'),
		text: 'Eine Ausnahme, die nichts unterdrückt, wird entfernt: Die Regel feuert dort nicht (mehr).',
		exceptions: ['Ausnahmen für Regeln von zds inspect (layout/…, view/…): Die sieht check nicht.']
	},
	{
		id: 'zds/ignore-scope',
		level: /** @type {const} */ ('warn'),
		text: 'Eine Ausnahme steht direkt vor dem Element (in CSS vor der Regel), das sie meint. Die alte Form irgendwo in der Datei gilt noch für die ganze Datei, wird aber gemeldet; für die ganze Datei ausdrücklich zds-ignore-file schreiben.',
		exceptions: [
			'Seitenregeln (page/site-header, page/site-footer, page/house-fonts, page/lang, zds/asset-missing, zds/tokens-missing, zds/icon-sprite) gelten für die Seite; ihre Ausnahme darf irgendwo stehen.'
		]
	},
	{
		id: 'style/important',
		level: /** @type {const} */ ('warn'),
		text: 'Kein !important: Es erzwingt einen Stil gegen das System. Für Komponenten eine Variante wählen.'
	},
	{
		id: 'zds/link-purpose',
		level: /** @type {const} */ ('warn'),
		text: 'Links und Knöpfe sagen, wohin sie führen oder was sie tun: „Alle Artikel zum Klima“ statt „Mehr“, „hier“ oder „Weiterlesen“. Screenreader lesen Links oft als Liste ohne Umgebung.',
		exceptions: [
			'Mit aria-label oder sichtbarem Zusatz, der das Ziel nennt.',
			'Bausteine, die den Text selbst setzen (Pager, „Nach oben“).'
		]
	},
	{
		id: 'zds/tabindex-positive',
		level: /** @type {const} */ ('error'),
		text: 'Kein tabindex über 0: Er reißt das Element aus der Tab-Reihenfolge der Seite. tabindex="0" macht fokussierbar, tabindex="-1" nur per Skript; die Reihenfolge kommt aus dem Markup.'
	},
	{
		id: 'zds/legend-hint',
		level: /** @type {const} */ ('warn'),
		text: 'Die Überschrift einer Gruppe (<legend>) ist kurz: „Zeitraum“, nicht „Zeitraum (Jahre 1946 bis 2024)“. Erklärungen in Klammern gehören in den Hinweis des Felds (hintText) oder in den Platzhalter; sonst bricht die Überschrift um und steht wie eine zweite Beschriftung über dem Feld.'
	},
	{
		id: 'zds/aria-hidden-focusable',
		level: /** @type {const} */ ('error'),
		text: 'aria-hidden="true" nie an oder um etwas Fokussierbares (Link mit href, Button, Feld, tabindex ab 0): Die Tastatur erreicht es, der Screenreader schweigt. Dann tabindex="-1" oder inert setzen, oder aria-hidden weglassen.',
		exceptions: [
			'Um einen Bereich herum nur eine Warnung: Eigenes CSS kann ihn zugleich verbergen. Still bei Zielen von aria-controls (Aufklapper) und wenn das Dokument [aria-hidden] selbst ausblendet.'
		]
	},
	{
		id: 'zds/input-label',
		level: /** @type {const} */ ('error'),
		text: 'Jedes Feld (<input>, <select>, <textarea>) hat einen Namen: <label for>, ein umschließendes <label>, aria-label oder aria-labelledby. Ein Platzhalter allein ist nur beim Suchfeld eine Warnung (er verschwindet beim Tippen), sonst ein Fehler.',
		exceptions: [
			'Felder vom Typ hidden, submit, button, reset und image; .z-input__field prüft input/label.'
		]
	},
	{
		id: 'input/placeholder-only',
		level: /** @type {const} */ ('error'),
		text: 'Ein Feld mit Platzhalter hat zusätzlich eine sichtbare Beschriftung (<label>). Der Platzhalter verschwindet beim Tippen, ist zu blass für den Kontrast und wird oft nicht vorgelesen; dann weiß niemand mehr, was ins Feld gehört.',
		exceptions: [
			'Suchfelder (type=search, in role=search oder der Suche im Seitenkopf) und ein einzelnes Feld im Formular (input hideLabel): Dort sagt der Knopf daneben, worum es geht. Felder ganz ohne Namen melden zds/input-label (Fehler, beim Suchfeld Warnung) und input/label.'
		]
	},
	{
		id: 'zds/table-header',
		level: /** @type {const} */ ('warn'),
		text: 'Eine Datentabelle hat Kopfzellen (<th>, mit scope="col" oder scope="row"): Sonst lesen Screenreader nur Werte ohne Spalte und Zeile dazu.',
		exceptions: [
			'Layout-Tabellen mit role="presentation" oder role="none" und Tabellen mit nur einer Zeile oder einer Zelle. Eine Warnung, kein Fehler: ob eine Tabelle Daten trägt, sieht check nicht sicher.'
		]
	},
	{
		id: 'teaser/topic-rhythm',
		level: /** @type {const} */ ('warn'),
		text: 'Auf einer Themenseite stehen die Beiträge im Takt Standard, Standard, breit (nach je zwei Standard-Teasern ein breiter).',
		exceptions: [
			'Geprüft nur, wo die Seite als Themenseite erkennbar ist: Kopf mit Bild (image-header) und ein Abschnitt, der Standard- und breite Teaser mischt. Ressort, Startseite und Medien-Übersicht ordnen anders.'
		]
	},
	{
		id: 'teaser/second-wide',
		level: /** @type {const} */ ('warn'),
		text: 'Auf der Seite einer Serie, Kolumne (centerpage-header) oder Person (author-header) steht höchstens ein breiter Teaser, und zwar vor der Liste; alle weiteren Beiträge sind gleich.'
	},
	{
		id: 'teaser/list-headings',
		level: /** @type {const} */ ('warn'),
		text: 'Die Liste einer Serie oder Kolumne (Seite mit centerpage-header) hat keine Zwischenüberschriften: Keine Überschrift steht zwischen zwei Teasern der Liste.'
	},
	{
		id: 'teaser/follow-order',
		level: /** @type {const} */ ('warn'),
		text: 'Beim Verwalten von Gefolgtem steht das Gefolgte (Folgen-Knöpfe gedrückt) über den Vorschlägen (Knöpfe nicht gedrückt).'
	},
	{
		id: 'pager/last',
		level: /** @type {const} */ ('warn'),
		text: 'Das Blättern (pager) steht ganz am Ende der Liste, die es blättert: Nach ihm folgen keine Teaser, Namen oder Ausgaben dieser Liste mehr.',
		exceptions: [
			'Was nach dem Blättern zu Recht folgt, zählt nicht: Ranglisten, Meldungen, Karussells, Seitenspalte und Seitenfuß.'
		]
	},
	{
		id: 'alphabet-pager/before-list',
		level: /** @type {const} */ ('warn'),
		text: 'Das Register A bis Z (alphabet-pager) steht über der Namensliste (author-list), nicht nur darunter.'
	},
	{
		id: 'zds/foreign-icon',
		level: /** @type {const} */ ('error'),
		text: 'Icons nur aus dem Paket (zds icon, Sprite mit <use href="#svg-…">). Keine fremden Icon-Sätze (Font Awesome, Material, Lucide, Bootstrap Icons …) und keine selbst gezeichneten Icons.',
		exceptions: [
			'Selbst gezeichnete Icons sind eine Warnung: Logos, Flaggen, Illustrationen und Grafiken über 48 px zählen nicht.'
		]
	},
	{
		id: 'zds/foreign-asset',
		level: /** @type {const} */ ('error'),
		text: 'Keine Schriften oder Icons von fremden Diensten laden (Google Fonts, Typekit, Font Awesome, Icon-Pakete über CDN).'
	},
	{
		id: 'zds/accessible-name',
		level: /** @type {const} */ ('error'),
		text: 'Jeder Link und jeder Knopf hat einen Namen: sichtbaren Text, aria-label, aria-labelledby oder ein Bild mit alt. Ein leeres <a href> oder <button> sagt der Screenreader nur als „Link“ oder „Schalter“ an (WCAG 2.4.4, 4.1.2).',
		exceptions: [
			'Versteckte Doppel (aria-hidden="true" mit tabindex="-1", etwa der Flächenlink des Teasers). Knöpfe nur mit Icon meldet zds/icon-button-label bzw. text-button/icon-label.'
		]
	},
	{
		id: 'zds/heading-order',
		level: /** @type {const} */ ('warn'),
		text: 'Überschriften steigen nur um eine Stufe ab (h2 → h3, nicht h2 → h4): Screenreader springen über die Überschriften durch die Seite, eine fehlende Stufe wirkt wie ein fehlender Abschnitt.',
		exceptions: [
			'h1 → h3 in Teasern und anderen Bausteinen (Karten, Ausgaben): So steht es auf zeit.de (Seitentitel h1, Teaser-Überschriften h3), das bleibt.',
			'Aufwärts darf jede Stufe folgen.'
		]
	},
	{
		id: 'zds/iframe-title',
		level: /** @type {const} */ ('error'),
		text: 'Jedes <iframe> hat ein title, das den Inhalt nennt („Karte der Wahlkreise“): Screenreader sagen sonst nur „Rahmen“ (WCAG 4.1.2).',
		exceptions: ['Rahmen mit aria-hidden="true" und tabindex="-1".']
	},
	{
		id: 'zds/dialog-name',
		level: /** @type {const} */ ('error'),
		text: 'Jeder Dialog (<dialog>, role="dialog" oder "alertdialog") hat einen Namen: aria-labelledby auf seine Überschrift oder aria-label. Beim Öffnen sagt der Screenreader sonst nur „Dialog“ (WCAG 4.1.2). Das Modal aus zds render setzt ihn.'
	},
	{
		id: 'zds/img-alt-filename',
		level: /** @type {const} */ ('error'),
		text: 'Der alt-Text beschreibt das Bild und ist kein Dateiname (alt="IMG_1234.jpg"): Screenreader lesen ihn sonst als Buchstabensalat vor (WCAG 1.1.1).'
	},
	{
		id: 'zds/autoplay',
		level: /** @type {const} */ ('error'),
		text: 'Nichts startet von selbst ohne Halt: kein <audio autoplay>, kein <video autoplay> ohne Bedienelemente (controls), kein <marquee>. Wer liest, muss Ton und Bewegung anhalten können (WCAG 1.4.2, 2.2.2).',
		exceptions: ['<video autoplay controls>: Dort lässt es sich anhalten.']
	},
	{
		id: 'page/lang',
		level: /** @type {const} */ ('error'),
		text: 'Eine ganze Seite trägt <html lang="de">: Sonst lesen Screenreader mit falscher Aussprache vor und die Silbentrennung greift nicht (WCAG 3.1.1).',
		exceptions: [
			'Fehlt lang, ist es ein Fehler. Eine andere Sprache (lang="en") ist nur eine Warnung: Seiten in anderer Sprache mit zds-ignore und Grund.'
		]
	},
	{
		id: 'page/house-fonts',
		level: /** @type {const} */ ('warn'),
		text: 'Eine ganze Seite bindet die Hausschriften ein (dist/fonts.css, zds template --document setzt den Link). Sonst zeigt sie außerhalb von zeit.de Ersatzschriften.',
		exceptions: [
			'Seiten im Rahmen von zeit.de, der die Schriften selbst lädt: mit zds-ignore begründen.'
		]
	},
	{
		id: 'zds/icon-color',
		level: /** @type {const} */ ('warn'),
		text: 'Inline-Icons (<svg> bis 48 px) färben mit currentColor, nicht mit festen Farben: Dann folgen sie der Textfarbe und dem dunklen Modus.',
		exceptions: [
			'Logos, Flaggen und Illustrationen: größer als 48 px, mehr als zwei feste Farben oder logo, flag, illustration in class, id oder Titel.'
		]
	}
];

/** Umbenannte Regeln: alte ID → neue. Ausnahmen mit der alten ID gelten weiter. */
export const RULE_ALIASES = {
	'tag/keine-aktion': 'tag/no-action'
};

/**
 * Entfernte Regeln: Ausnahmen mit ihrer ID gelten nicht als vertippt, wirken aber auf keine andere
 * Regel (teaser/img-alt ging in zds/img-alt auf; deren Befunde lassen sich nicht mit der alten ID
 * abschalten).
 */
export const RETIRED_RULES = ['teaser/img-alt'];

/**
 * Regeln, die eine ganze Seite betreffen: Ihre Ausnahme darf irgendwo stehen und gilt für die Datei.
 */
const PAGE_RULES = new Set([
	'page/site-header',
	'page/site-footer',
	'page/house-fonts',
	'page/lang',
	'zds/asset-missing',
	'zds/tokens-missing',
	'zds/icon-sprite',
	'zds/proposal'
]);

/**
 * @typedef {import('node-html-parser').HTMLElement} El
 * @typedef {object} CheckContext
 * @property {El} root
 * @property {(cls: string) => El[]} byClass
 * @property {(el: El) => number | undefined} line
 * @property {(el: El, test: (node: El) => boolean) => El | null} ancestor  nächster Vorfahre, der den Test erfüllt
 * @property {(el: El) => boolean} inInteractive  steckt in einem Link, Button oder verknüpften Label
 */

/** @param {El} el @param {(node: El) => boolean} test */
function ancestor(el, test) {
	let node = /** @type {any} */ (el.parentNode);
	while (node && node.tagName) {
		if (test(node)) return node;
		node = node.parentNode;
	}
	return null;
}

/** Ein Label ist bedienbar, wenn es ein Feld enthält oder per for darauf zeigt. */
const isBoundLabel = (/** @type {El} */ el) =>
	el.tagName.toLowerCase() === 'label' &&
	(el.hasAttribute('for') || !!el.querySelector('input, select, textarea'));

/** @param {El} el */
function inInteractive(el) {
	return !!ancestor(el, (n) => {
		const t = n.tagName.toLowerCase();
		return (t === 'a' && n.hasAttribute('href')) || t === 'button' || isBoundLabel(n);
	});
}

/** @param {import('./types.js').ComponentDef} def */
export function allowedClasses(def) {
	const set = new Set([def.root, ...(def.extraClasses ?? [])]);
	// Ein Wert kann mehrere Klassen setzen („z-teaser--standard z-teaser--printbox“).
	const add = (cls) => {
		for (const c of String(cls ?? '').split(/\s+/)) if (c) set.add(c);
	};
	for (const p of Object.values(def.props)) {
		if (p.type === 'enum') for (const o of Object.values(p.options)) add(o.class);
		if (p.type === 'boolean') add(p.class);
	}
	for (const s of Object.values(def.states)) add(s.class);
	return set;
}

/**
 * Pflichtteile: Elemente der Komponente (`<wurzel>__teil`), die in jeder Ausprägung im Markup
 * stehen. Errechnet aus den Varianten, nicht eingetragen: Standard, jeder Schalter umgelegt und
 * jede Auswahl einmal gesetzt. Fehlt so ein Teil, sieht die Komponente oft richtig aus, tut aber
 * nicht, was sie soll (ein Aufklapper ohne Inhaltsteil öffnet nichts).
 * @param {import('./types.js').ComponentDef} def
 * @returns {string[]}
 */
export function requiredParts(def) {
	const variants = [{}];
	for (const [key, p] of Object.entries(def.props)) {
		if (p.type === 'boolean') variants.push({ [key]: !p.default });
		if (p.type === 'enum') for (const v of Object.keys(p.options)) variants.push({ [key]: v });
		// Leere Texte und Listen: Lässt ein Baustein die Zeile dann weg (Autorenkopf ohne Funktion,
		// Biografie oder Plattformen), ist der Teil kein Pflichtteil.
		if (p.type === 'text' && p.default !== '' && p.format !== 'number' && !p.internal)
			variants.push({ [key]: '' });
	}
	/** @type {Set<string> | null} */
	let common = null;
	for (const values of variants) {
		/** @type {any} */
		let root = null;
		try {
			root = parse(instantiate(def, values)).querySelector(`.${def.root}`);
		} catch {
			// Ein leerer Wert, den der Baustein nicht annimmt, zählt nicht als Variante.
			continue;
		}
		if (!root) continue;
		const found = new Set(
			(root?.querySelectorAll('[class]') ?? [])
				.flatMap((el) => (el.getAttribute('class') ?? '').split(/\s+/))
				.filter((c) => c.startsWith(`${def.root}__`) && !c.includes('--'))
		);
		common = common ? new Set([...common].filter((c) => found.has(c))) : found;
	}
	return [...(common ?? [])].sort();
}

/**
 * Regel „Pflichtteile“ für eine Komponente; leer, wenn sie keine hat. Die Registry hängt sie an
 * die Regeln der Definition, damit Doku, Anleitung und Prüfung sie gleich führen.
 * @param {import('./types.js').ComponentDef} def
 * @returns {import('./types.js').RuleDef[]}
 */
export function partsRule(def) {
	const parts = requiredParts(def);
	if (!parts.length) return [];
	const id = `${def.slug}/missing-part`;
	return [
		{
			id,
			level: 'error',
			fix: `Vollständiges Markup mit zds render ${def.slug} erzeugen und nur Texte und Eigenschaften ändern.`,
			text: `Pflichtteile: ${parts.map((p) => `.${p}`).join(', ')}. Fehlt einer, sieht ${def.name} oft richtig aus, funktioniert aber nicht.`,
			check: ({ byClass, line }) =>
				byClass(def.root).flatMap((el) => {
					const missing = parts.filter((p) => !el.querySelector(`.${p}`));
					if (!missing.length) return [];
					// Ein falsch benannter Teil zieht oft mehrere Lücken nach sich: ein Befund mit der Ursache.
					const allowed = allowedClasses(def);
					const misnamed = [
						...new Set(
							el
								.querySelectorAll('[class]')
								.flatMap((n) => (n.getAttribute('class') ?? '').split(/\s+/))
								.filter((c) => c.startsWith(`${def.root}__`) && !allowed.has(c))
						)
					];
					return [
						{
							rule: id,
							level: /** @type {const} */ ('error'),
							line: line(el),
							message: `${def.name} ohne Pflichtteil ${missing.map((p) => `.${p}`).join(', ')}.${misnamed.length ? ` Vermutlich falsch benannt: ${misnamed.map((c) => `.${c}`).join(', ')}.` : ''}`,
							suggestion: `Vollständiges Markup mit zds render ${def.slug} erzeugen und nur Texte und Eigenschaften ändern.`
						}
					];
				})
		}
	];
}

/**
 * @param {string} html
 * @param {import('./types.js').ComponentDef[]} defs
 * @param {{ name: string, light: string }[]} [tokens]  mit Tokens wird auch das eigene CSS geprüft
 * @returns {{ ok: boolean, findings: import('./types.js').Finding[] }}
 */
export function checkMarkup(
	html,
	defs,
	tokens = [],
	privateVars = new Map(),
	iconKinds = new Map(),
	iconPaths = new Set(),
	/** @type {{ extra?: import('./types.js').Finding[], assetsChecked?: boolean }} */ opts = {}
) {
	const root = parse(html, { comment: false });
	const lineStarts = [0];
	for (let i = 0; i < html.length; i++) if (html[i] === '\n') lineStarts.push(i + 1);
	/** @param {El} el */
	const line = (el) => {
		const offset = el.range?.[0];
		if (offset === undefined) return undefined;
		let lo = 0;
		let hi = lineStarts.length - 1;
		while (lo < hi) {
			const mid = (lo + hi + 1) >> 1;
			if (lineStarts[mid] <= offset) lo = mid;
			else hi = mid - 1;
		}
		return lo + 1;
	};
	// Elemente mit Klasse einmal je Lauf: Jede Regel fragt byClass, und die Schleifen unten gehen alle durch.
	const classed = root.querySelectorAll('[class]').map((el) => {
		const list = (el.getAttribute('class') ?? '').split(/\s+/);
		return { el, list, set: new Set(list) };
	});
	/** @param {string} cls */
	const byClass = (cls) => classed.filter((c) => c.set.has(cls)).map((c) => c.el);
	const ctx = { root, byClass, line, ancestor, inInteractive };

	/** @type {import('./types.js').Finding[]} */
	const findings = [];
	for (const def of defs) {
		const allowed = allowedClasses(def);
		for (const { el, list } of classed)
			for (const cls of list)
				if (
					(cls.startsWith(`${def.root}--`) || cls.startsWith(`${def.root}__`)) &&
					!allowed.has(cls)
				) {
					const [hint] = similar(cls, [...allowed]);
					findings.push({
						rule: `${def.slug}/unknown-class`,
						level: 'error',
						line: line(el),
						message: `Unbekannte Klasse .${cls} — gehört nicht zu ${def.name}.`,
						suggestion: hint ? `Gemeint: .${hint.name}?` : `Erlaubt: ${[...allowed].join(', ')}`
					});
				}
		for (const rule of def.rules) if (rule.check) findings.push(...rule.check(ctx));
		findings.push(...variantConflicts(def, root, line));
	}

	const known = new Set([...defs.flatMap((d) => [...allowedClasses(d)]), ...FOUNDATION_CLASSES]);
	const roots = defs.map((d) => d.root);
	// Entwürfe aus zds imagine (data-zds-draft): ihre z-Klassen sind gewollt neu, aber nie still.
	// Sie zählen nicht als Komponenten: Ihr CSS darf gestalten, nicht nur platzieren.
	findings.push(...drafts(root, line, roots));
	findings.push(...marked(root, line, defs));
	const draftRoots = root
		.querySelectorAll('[data-zds-draft]')
		.map((el) => `z-${el.getAttribute('data-zds-draft')}`);
	const allKnown = [...known];
	for (const { el, list } of classed)
		for (const cls of list)
			if (
				cls.startsWith('z-') &&
				!known.has(cls) &&
				// Elemente und Modifier bekannter Komponenten meldet schon unknown-class der Komponente.
				!roots.some((r) => cls.startsWith(`${r}--`) || cls.startsWith(`${r}__`)) &&
				!draftRoots.some((r) => cls === r || cls.startsWith(`${r}--`) || cls.startsWith(`${r}__`))
			) {
				const [hint] = similar(cls, allKnown);
				findings.push({
					rule: 'zds/unknown-class',
					level: 'warn',
					line: line(el),
					message: `.${cls} gehört zu keiner Komponente im Paket.`,
					suggestion: hint
						? `Gemeint: .${hint.name}? Sonst mit zds search nach einer passenden Komponente suchen oder die Lücke nennen.`
						: 'Mit zds search nach einer passenden Komponente suchen; gibt es keine, die Lücke nennen statt nachzubauen.'
				});
			}

	findings.push(...rebuiltElements(root, line, defs));
	// Regeln über mehrere Bausteine hinweg: Anzahl, Reihenfolge, Abhängigkeit (grammar.js).
	findings.push(...compositionFindings(ctx));
	findings.push(...fakeControls(root, line));
	findings.push(...imagesAndIcons(root, line));
	findings.push(...foreignAssets(root, line, iconPaths));
	// Linien-Klasse an einem Flächen-Icon (im Icon-Paket sind einzelne Pfeile als Fläche gezeichnet).
	for (const svg of root.querySelectorAll('svg.z-icon-stroke')) {
		const name = /#svg-([\w-]+)/.exec(svg.querySelector('use')?.getAttribute('href') ?? '')?.[1];
		if (name && iconKinds.get(name) === 'flaeche')
			findings.push({
				rule: 'zds/icon-stroke-on-fill',
				level: 'warn',
				line: line(svg),
				message: `Icon „${name}“ ist als Fläche gezeichnet, trägt aber z-icon-stroke.`,
				suggestion:
					'z-icon-stroke entfernen (Markup aus zds icon nehmen); die Farbe kommt über currentColor.'
			});
	}
	findings.push(...unclosed(html));
	const open = placeholders(root, line);
	findings.push(...open);
	findings.push(...siteFrame(root, line));
	findings.push(...defaultTexts(root, line, defs, open.length > 0));
	findings.push(...stylesheets(root, line));
	findings.push(...iconOnlyButtons(root, line, defs));
	findings.push(...importantRules(root, line));
	findings.push(...duplicateIds(root, line));
	findings.push(...positiveTabindex(root, line));
	findings.push(...vagueLinks(root, line));
	findings.push(...legendHints(root, line));
	findings.push(...hiddenFocusable(root, line));
	findings.push(...fieldNames(root, line));
	findings.push(...placeholderOnly(root, line));
	findings.push(...tableHeaders(root, line));
	findings.push(...recipeOrder(root, line));
	findings.push(...iconColors(root, line, tokens));
	findings.push(...autoplay(root, line));
	findings.push(...pageLang(root, line));
	findings.push(...accessibleNames(root, line));
	findings.push(...headingOrder(root, line));
	findings.push(...framesAndDialogs(root, line));
	findings.push(...foreignContent(root, line));
	findings.push(...checkStyles(root, line, tokens, known, privateVars, new Set(draftRoots)));
	findings.push(...(opts.extra ?? []));
	const ruleIds = knownRules(defs);
	return applyIgnores(html, normalize(findings), {
		root,
		known: ruleIds,
		assetsChecked: Boolean(opts.assetsChecked)
	});
}

/**
 * Doppelmeldungen streichen und nach Zeilen ordnen.
 * @param {import('./types.js').Finding[]} out
 */
function normalize(out) {
	// Teaser mit mehreren Layouts: teaser/one-layout sagt es genauer als zds/variant-conflict.
	const layoutLines = new Set(out.filter((f) => f.rule === 'teaser/one-layout').map((f) => f.line));
	return out
		.filter(
			(f) =>
				!(
					f.rule === 'zds/variant-conflict' &&
					layoutLines.has(f.line) &&
					/^Teaser: layout\b/.test(f.message)
				)
		)
		.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
}

/** @type {WeakMap<object, Set<string>>} */
const knownCache = new WeakMap();
/**
 * Alle Regel-IDs, die check melden kann (für Ausnahmen mit vertippter ID).
 * @param {import('./types.js').ComponentDef[]} defs
 */
export function knownRules(defs) {
	const hit = knownCache.get(defs);
	if (hit) return hit;
	const ids = new Set([
		...MARKUP_RULES.map((r) => r.id),
		...COMPOSITION_RULES.map((r) => r.id),
		...STYLE_RULES.map((r) => r.id),
		...Object.keys(RULE_ALIASES),
		...RETIRED_RULES,
		'zds/ignore-without-reason',
		...defs.flatMap((d) => [
			...d.rules.map((r) => r.id),
			`${d.slug}/unknown-class`,
			`${d.slug}/missing-part`
		])
	]);
	knownCache.set(defs, ids);
	return ids;
}

/**
 * Bausteine mit Vermerk: Entwürfe ohne Figma-Vorlage (proposal) und veraltete (replacedBy). Je Baustein
 * ein Befund an der ersten Stelle, damit viele Felder einer Art die Liste nicht fluten.
 * @param {El} root @param {(el: El) => number | undefined} line @param {import('./types.js').ComponentDef[]} defs
 * @returns {import('./types.js').Finding[]}
 */
function marked(root, line, defs) {
	// Veraltet heißt status deprecated; replacedBy nennt nur den Nachfolger und kann fehlen.
	return defs
		.filter((d) => d.proposal || d.status === 'deprecated' || d.replacedBy)
		.flatMap((d) => {
			const el = root.querySelector(`.${d.root}`);
			if (!el) return [];
			return d.proposal && d.status !== 'deprecated'
				? [
						{
							rule: 'zds/proposal',
							level: /** @type {const} */ ('warn'),
							line: line(el),
							// Der Anlass (proposal.reason) ist Paketgeschichte; Lesende brauchen nur den Stand.
							message: `${d.name} ist ein Entwurf ohne Figma-Vorlage: einsetzbar, aber noch nicht vom Team freigegeben.`,
							suggestion: `Vor dem Livegang in Figma bauen (${d.proposal.figma}) und vom Team freigeben lassen; im Bericht als Entwurf nennen.`
						}
					]
				: [
						{
							rule: 'zds/replaced',
							level: /** @type {const} */ ('warn'),
							line: line(el),
							message: `${d.name} ist veraltet und wird abgelöst.`,
							suggestion: d.replacedBy
								? `Stattdessen ${d.replacedBy} nehmen (zds component ${d.replacedBy}).`
								: 'Nicht neu einsetzen; mit zds search nach dem passenden Baustein suchen.'
						}
					];
		});
}

/**
 * Entwürfe (zds imagine): Wurzel mit data-zds-draft="<name>" und class="z-<name>". Jeder Entwurf
 * steht als Hinweis im Ergebnis; ein Name, den es als Komponente schon gibt, ist ein Fehler.
 * @param {El} root @param {(el: El) => number | undefined} line @param {string[]} roots
 * @returns {import('./types.js').Finding[]}
 */
function drafts(root, line, roots) {
	return root.querySelectorAll('[data-zds-draft]').flatMap((el) => {
		const name = el.getAttribute('data-zds-draft') ?? '';
		const classes = (el.getAttribute('class') ?? '').split(/\s+/);
		if (roots.includes(`z-${name}`))
			return [
				{
					rule: 'zds/draft-exists',
					level: /** @type {const} */ ('error'),
					line: line(el),
					message: `Entwurf „${name}“: Die Komponente gibt es schon.`,
					suggestion: `zds component ${name} lesen und ihr Markup aus zds render nehmen.`
				}
			];
		/** @type {import('./types.js').Finding[]} */
		const out = [
			{
				rule: 'zds/draft',
				level: 'warn',
				line: line(el),
				message: `Entwurf „${name}“: nicht im System, vor Freigabe durch das Team nicht in Produktion.`,
				suggestion: 'Im Bericht als Entwurf nennen; auf Wunsch der Person mit zds gap festhalten.'
			}
		];
		if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name) || !classes.includes(`z-${name}`))
			out.push({
				rule: 'zds/draft',
				level: 'error',
				line: line(el),
				message: `Entwurf „${name}“: Name englisch in Kleinbuchstaben mit Bindestrich, und die Wurzel trägt class="z-${name}".`,
				suggestion: `<div class="z-${name || 'name'}" data-zds-draft="${name || 'name'}">…</div>`
			});
		return out;
	});
}

/**
 * Ein Grund aus echten Wörtern: mindestens zwei verschiedene Wörter mit drei Buchstaben, zusammen ab
 * zehn Zeichen. „xxxxxxxxxx“ oder „– – – – – –“ reichen nicht; geprüft wird nur, dass sich der Grund
 * lesen lässt, nicht ob er stimmt.
 * @param {string} reason
 */
export function validReason(reason) {
	if (reason.trim().length < 10) return false;
	const words = [...reason.matchAll(/\p{L}{3,}/gu)]
		.map((m) => m[0].toLowerCase())
		.filter((w) => !/^(.)\1+$/u.test(w) && /[aeiouäöüy]/.test(w));
	return new Set(words).size >= 2;
}

/**
 * @typedef {{
 *   rule: string,
 *   reason: string,
 *   line: number,
 *   start: number,
 *   end: number,
 *   css: boolean,
 *   file: boolean,
 *   valid: boolean
 * }} IgnoreComment
 */

/**
 * Ausnahmen aus den Kommentaren lesen: <!-- zds-ignore regel – Grund --> und in CSS
 * /* zds-ignore regel – Grund *\/; zds-ignore-file statt zds-ignore gilt für die ganze Datei.
 * @param {string} html
 * @returns {IgnoreComment[]}
 */
export function readIgnores(html) {
	const text = String(html ?? '');
	const lineOf = (/** @type {number} */ offset) => text.slice(0, offset).split('\n').length;
	/** @type {IgnoreComment[]} */
	const out = [];
	for (const m of text.matchAll(/<!--([\s\S]*?)-->|\/\*([\s\S]*?)\*\//g)) {
		const body = m[1] ?? m[2] ?? '';
		for (const x of body.matchAll(/zds-ignore(-file)?\s+([\w/-]+)(?:\s*[–—:-]\s*(.*))?/g)) {
			const reason = (x[3] ?? '').replace(/\s*-*$/, '').trim();
			const start = m.index ?? 0;
			out.push({
				rule: x[2],
				reason,
				line: lineOf(start),
				start,
				end: start + m[0].length,
				css: m[2] !== undefined,
				file: Boolean(x[1]),
				valid: validReason(reason)
			});
		}
	}
	return out;
}

/**
 * Bis wohin eine CSS-Ausnahme reicht: bis zum Ende der nächsten Regel (steht der Kommentar vor
 * einer Regel oder @media) bzw. bis zum Ende der Regel, in der er steht.
 * @param {string} html @param {number} from  Offset hinter dem Kommentar
 * @returns {number}  Offset der schließenden Klammer
 */
function cssScopeEnd(html, from) {
	let depth = 0;
	for (let i = from; i < html.length; i++) {
		const c = html[i];
		if (c === '/' && html[i + 1] === '*') {
			const close = html.indexOf('*/', i + 2);
			if (close < 0) break;
			i = close + 1;
		} else if (c === '{') depth++;
		else if (c === '}') {
			if (depth === 0) return i;
			depth--;
			if (depth === 0) return i;
		} else if (c === '<' && html.startsWith('</style', i)) return i;
	}
	return from;
}

/**
 * Begründete Ausnahmen anwenden: nur für Warnungen, nur mit Grund aus echten Wörtern. Eine Ausnahme
 * gilt für das nächste Element (in CSS: die nächste Regel), zds-ignore-file und Ausnahmen für
 * Seitenregeln für die ganze Datei. Die alte Form, die irgendwo stand und für die ganze Datei galt,
 * wirkt weiter, wenn sie an ihrer Stelle nichts trifft, wird aber gemeldet (zds/ignore-scope).
 * Jede Ausnahme steht im Ergebnis (ignored), damit Prüfer sie sehen. Fehler lassen sich nicht
 * abschalten: Die Meldung bleibt, dazu ein Hinweis.
 * @param {string} html
 * @param {import('./types.js').Finding[]} findings
 * @param {{ root: any, known: Set<string>, assetsChecked: boolean }} ctx
 */
function applyIgnores(html, findings, { root, known, assetsChecked }) {
	const lineOf = (/** @type {number} */ offset) => html.slice(0, offset).split('\n').length;
	const aliases = /** @type {Record<string, string>} */ (RULE_ALIASES);
	/**
	 * @type {{ rule: string, reason: string, line: number, scope: 'element' | 'rule' | 'file',
	 *   lines?: [number, number], suppressed: number }[]}
	 */
	const ignored = [];
	/** @type {import('./types.js').Finding[]} */
	const notes = [];
	/** @type {Set<import('./types.js').Finding>} */
	const dropped = new Set();
	const elements = /** @type {any[]} */ (root.querySelectorAll('*'));

	for (const ig of readIgnores(html)) {
		const rule = aliases[ig.rule] ?? ig.rule;
		const inspectRule = /^(?:layout|view)\//.test(rule);
		if (!ig.valid) {
			notes.push({
				rule: 'zds/ignore-without-reason',
				level: 'warn',
				line: ig.line,
				message: `Ausnahme für ${ig.rule} ohne ausreichenden Grund, sie gilt nicht.`,
				suggestion: `Grund in Worten nennen: <!-- zds-ignore ${ig.rule} – warum es hier richtig ist -->`
			});
			continue;
		}
		if (!inspectRule && !known.has(rule)) {
			notes.push({
				rule: 'zds/ignore-unknown-rule',
				level: 'warn',
				line: ig.line,
				message: `Ausnahme für ${ig.rule}: Diese Regel gibt es nicht, die Ausnahme gilt nirgends.`,
				suggestion: `Die ID aus dem Befund übernehmen (zds check --json zeigt sie)${(() => {
					const [hint] = similar(ig.rule, [...known]);
					return hint ? `; gemeint: ${hint.name}?` : '';
				})()}.`
			});
			continue;
		}
		// Reichweite: das nächste Element bzw. die nächste CSS-Regel; ganze Datei bei zds-ignore-file,
		// Seitenregeln und wenn danach nur noch <html>/<body> kommt.
		/** @type {[number, number] | null} */
		let lines = null;
		/** @type {'element' | 'rule' | 'file'} */
		let scope = 'file';
		if (!ig.file && !PAGE_RULES.has(rule) && !inspectRule) {
			if (ig.css) {
				lines = [ig.line, lineOf(cssScopeEnd(html, ig.end))];
				scope = 'rule';
			} else {
				const next = elements.find((el) => (el.range?.[0] ?? -1) >= ig.end);
				if (next && !/^(?:html|head|body)$/i.test(next.tagName)) {
					lines = [ig.line, lineOf(next.range[1])];
					scope = 'element';
				}
			}
		}
		const matches = (/** @type {import('./types.js').Finding} */ f) =>
			f.rule === rule &&
			(!lines || (f.line !== undefined && f.line >= lines[0] && f.line <= lines[1]));
		let hits = findings.filter((f) => matches(f) && f.level === 'warn');
		const errors = findings.filter((f) => matches(f) && f.level === 'error');
		// Alte Form (stand irgendwo, galt für die Datei): trifft sie an ihrer Stelle nichts oder steht sie
		// vor <html>/<body>, gilt sie noch für die ganze Datei — mit Hinweis.
		const legacy = !ig.file && !PAGE_RULES.has(rule) && !inspectRule;
		if (legacy && lines && !hits.length) {
			const elsewhere = findings.filter((f) => f.rule === rule && f.level === 'warn');
			if (elsewhere.length) {
				hits = elsewhere;
				scope = 'file';
				lines = null;
			}
		}
		if (legacy && scope === 'file' && hits.length)
			notes.push({
				rule: 'zds/ignore-scope',
				level: 'warn',
				line: ig.line,
				message: `Ausnahme für ${rule} steht nicht vor der Stelle, die sie meint; sie gilt deshalb noch für die ganze Datei (Zeile ${[...new Set(hits.map((f) => f.line))].join(', ')}).`,
				suggestion: `Den Kommentar direkt vor das Element (in CSS vor die Regel) setzen, das gemeint ist. Soll er für die ganze Datei gelten: <!-- zds-ignore-file ${rule} – Grund -->.`
			});
		for (const f of hits) dropped.add(f);
		if (errors.length)
			notes.push({
				rule: 'zds/ignore-not-allowed',
				level: 'warn',
				line: ig.line,
				message: `${rule} ist ein Fehler und lässt sich nicht abschalten.`,
				suggestion: 'Den Fehler beheben; bei einer echten Lücke im Designsystem die Lücke nennen.'
			});
		else if (!hits.length && !inspectRule && !(rule === 'zds/asset-missing' && !assetsChecked))
			notes.push({
				rule: 'zds/ignore-unused',
				level: 'warn',
				line: ig.line,
				message: `Ausnahme für ${rule} unterdrückt nichts: Die Regel meldet ${lines ? 'an dieser Stelle' : 'in der Datei'} nichts.`,
				suggestion: 'Den Kommentar entfernen.'
			});
		ignored.push({
			rule,
			reason: ig.reason,
			line: ig.line,
			scope,
			...(lines ? { lines } : {}),
			suppressed: hits.length
		});
	}
	const kept = [...findings.filter((f) => !dropped.has(f)), ...notes].sort(
		(a, b) => (a.line ?? 0) - (b.line ?? 0)
	);
	return { ok: !kept.some((f) => f.level === 'error'), findings: kept, ignored };
}

/**
 * Doppelte ids: Zwei Accordions aus zds render tragen sonst dieselbe id, aria-controls zeigt dann
 * auf das falsche Element.
 * @param {any} root @param {(el: any) => number | undefined} line
 */
function duplicateIds(root, line) {
	/** @type {Map<string, any[]>} */
	const seen = new Map();
	for (const el of root.querySelectorAll('[id]')) {
		const id = el.getAttribute('id');
		if (id) seen.set(id, [...(seen.get(id) ?? []), el]);
	}
	return [...seen]
		.filter(([, els]) => els.length > 1)
		.map(([id, els]) => ({
			rule: 'zds/duplicate-id',
			level: /** @type {const} */ ('error'),
			line: line(els[1]),
			message: `Die id „${id}“ steht ${els.length}-mal im Dokument.`,
			suggestion:
				'Jede id nur einmal; bei mehreren Komponenten derselben Art eine eigene Kennung setzen (Eigenschaft der Komponente oder id und aria-controls von Hand anpassen).'
		}));
}

/**
 * Nachgebaute Elemente: ein nacktes <button>, <input type="checkbox"> oder Textfeld, wo das Paket
 * eine Komponente hat. Warnung, weil manche Projekte bewusst eigene Elemente haben; die
 * Begründung gehört dann als zds-ignore in die Datei.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @param {import('./types.js').ComponentDef[]} defs
 */
function rebuiltElements(root, line, defs) {
	const has = new Set(defs.filter((d) => d.status !== 'test').map((d) => d.slug));
	const zClass = (/** @type {any} */ el) =>
		(el.getAttribute('class') ?? '').split(/\s+/).some((c) => c.startsWith('z-'));
	// Teil einer Komponente: steckt in einem z-Element oder gehört zu einem z-Label (Text Button als
	// Schalter mit verstecktem Feld).
	const partOfComponent = (/** @type {any} */ el) => {
		if (ancestor(el, (/** @type {any} */ a) => a.tagName === 'LABEL' && zClass(a))) return true;
		const id = el.getAttribute('id');
		return Boolean(
			id && root.querySelectorAll('label').some((l) => l.getAttribute('for') === id && zClass(l))
		);
	};
	/** @type {[string, (el: any) => boolean, string, string][]} */
	const map = [
		['button', () => true, 'button', 'Button (oder Text Button für leise Aktionen)'],
		[
			'input',
			(el) => (el.getAttribute('type') ?? '').toLowerCase() === 'checkbox',
			'checkbox',
			'Checkbox'
		],
		[
			'input',
			(el) =>
				['', 'text', 'email', 'search', 'tel', 'url', 'password', 'number'].includes(
					(el.getAttribute('type') ?? '').toLowerCase()
				),
			'input',
			'Input'
		],
		['input', (el) => (el.getAttribute('type') ?? '').toLowerCase() === 'radio', 'radio', 'Radio'],
		// Mehrzeiliges Feld und Auswahl: Im Kontaktformular vom 02.12.2026 stand ein nacktes <textarea>
		// weiß und schmal zwischen ZDS-Feldern, und niemand meldete es.
		['textarea', () => true, 'textarea', 'Textarea'],
		['select', () => true, 'select', 'Select']
	];
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const [tag, test, slug, name] of map) {
		if (!has.has(slug)) continue;
		for (const el of root.querySelectorAll(tag))
			if (test(el) && !zClass(el) && !partOfComponent(el))
				out.push({
					rule: 'zds/rebuilt-element',
					level: 'warn',
					line: line(el),
					message: `<${tag}> ohne ZDS-Klasse baut nach, was das Paket als ${name} hat.`,
					suggestion: `Markup aus zds render ${slug} nehmen. Ist es Absicht, mit <!-- zds-ignore zds/rebuilt-element – Grund --> begründen.`
				});
	}
	return out;
}

/**
 * Zwei Werte derselben Auswahl an einem Element (`z-button--primary z-button--zplus`): Die
 * Komponente kennt nur einen. Ein Wert, dessen Klassen ganz in einem anderen stecken (Teaser
 * „standard“ in „printbox“), ist kein Widerspruch.
 * @param {import('./types.js').ComponentDef} def @param {any} root @param {(el: any) => number | undefined} line
 */
function variantConflicts(def, root, line) {
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const [key, p] of Object.entries(def.props)) {
		if (p.type !== 'enum') continue;
		const options = Object.entries(p.options)
			.filter(([, o]) => o.class)
			.map(([value, o]) => ({ value, classes: String(o.class).split(/\s+/).filter(Boolean) }));
		if (options.length < 2) continue;
		for (const el of root.querySelectorAll(options.map((o) => `.${o.classes.at(-1)}`).join(', '))) {
			const has = new Set((el.getAttribute('class') ?? '').split(/\s+/));
			const matched = options.filter((o) => o.classes.every((c) => has.has(c)));
			const maximal = matched.filter(
				(o) => !matched.some((m) => m !== o && o.classes.every((c) => m.classes.includes(c)))
			);
			if (maximal.length > 1)
				out.push({
					rule: 'zds/variant-conflict',
					level: 'error',
					line: line(el),
					message: `${def.name}: ${key} hat hier mehrere Werte (${maximal.map((o) => o.value).join(', ')}), erlaubt ist einer.`,
					suggestion: `Einen Wert wählen: zds render ${def.slug} --set ${key}=${maximal[0].value}. Erlaubt: ${options.map((o) => o.value).join(', ')}.`
				});
		}
	}
	return out;
}

/**
 * Eine ganze Seite, die ZDS-Stylesheets einbindet, aber nicht tokens.css: Dann hat keine
 * var(--z-ds-…) einen Wert und alles steht ungestylt da. Ausschnitte prüft das nicht.
 * @param {any} root @param {(el: any) => number | undefined} line
 */
function stylesheets(root, line) {
	if (!root.querySelector('html, head')) return [];
	const links = root
		.querySelectorAll('link')
		.filter((/** @type {any} */ l) => /stylesheet/i.test(l.getAttribute('rel') ?? ''))
		.map((/** @type {any} */ l) => ({ el: l, href: l.getAttribute('href') ?? '' }));
	const zds = links.filter((l) => /zds\/dist\//.test(l.href));
	if (!zds.length || links.some((l) => /tokens\.css/.test(l.href))) return [];
	return [
		{
			rule: 'zds/tokens-missing',
			level: /** @type {const} */ ('error'),
			line: line(zds[0].el),
			message:
				'Die Seite bindet ZDS-Stylesheets ein, aber nicht tokens.css: Keine Farbe, kein Abstand hat einen Wert.',
			suggestion:
				'Vor allen anderen <link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/tokens.css"> einbinden (Pfad relativ zur Seite), dazu dist/zds.css (oder layout.css und die einzelnen Komponenten).'
		}
	];
}

/** Redaktionelle Klammern, die zum Text gehören: [Anm. d. Red.: …], [sic], […], [...]. */
const EDITORIAL_BRACKET = /^\[(?:\s*(?:Anm\.|Anmerkung|d\. Red\.|sic\b|\.\.\.|…)|[\s.…]*\])/i;

/**
 * Erster Platzhalter in eckigen Klammern im Text, ohne redaktionelle Klammern.
 * @param {string} text
 * @returns {string | null}
 */
function placeholderIn(text) {
	for (const m of text.matchAll(/\[[^\[\]<>\n]{3,60}\]/g))
		if (!EDITORIAL_BRACKET.test(m[0])) return m[0];
	return null;
}

/**
 * Stehen gebliebene Platzhalter aus Vorlagen ([TITEL 1], [ANTWORT DER REDAKTION]): Sie sind
 * absichtlich auffällig, damit sie ersetzt werden.
 * @param {any} root @param {(el: any) => number | undefined} line
 */
function placeholders(root, line) {
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	/** @type {{ el: any, token: string }[]} */
	const hiddenCopies = [];
	for (const el of root.querySelectorAll('body *, h1, h2, h3, h4, p, a, span, li, button, label')) {
		// Code und Daten: [less, more] in einem Skript ist kein Platzhalter.
		if (/^(?:script|style|template|code|pre)$/i.test(el.tagName)) continue;
		if (ancestor(el, (n) => /^(?:script|style|template|code|pre)$/i.test(n.tagName))) continue;
		const own = el.childNodes
			.filter((/** @type {any} */ n) => n.nodeType === 3)
			.map((/** @type {any} */ n) => n.rawText)
			.join(' ');
		const m = placeholderIn(own);
		if (!m) continue;
		// Versteckte Kopie (Flächenlink des Teasers, aria-hidden): erst am Ende, nur wenn der Platzhalter
		// nicht auch sichtbar dasteht.
		if (
			el.getAttribute('aria-hidden') === 'true' ||
			ancestor(el, (n) => n.getAttribute('aria-hidden') === 'true')
		) {
			hiddenCopies.push({ el, token: m });
			continue;
		}
		if (!out.some((f) => f.line === line(el)))
			out.push({
				rule: 'zds/placeholder-text',
				level: 'warn',
				line: line(el),
				message: `Platzhalter aus der Vorlage steht noch da: ${m}`,
				suggestion: 'Durch echten Text ersetzen; fehlt er noch, im Bericht als offen nennen.'
			});
	}
	for (const { el, token } of hiddenCopies)
		if (!out.some((f) => f.message.endsWith(token) || f.line === line(el)))
			out.push({
				rule: 'zds/placeholder-text',
				level: 'warn',
				line: line(el),
				message: `Platzhalter aus der Vorlage steht noch da: ${token}`,
				suggestion: 'Durch echten Text ersetzen; fehlt er noch, im Bericht als offen nennen.'
			});
	// Auch dort, wo man sie auf der Seite nicht sieht: Seitentitel und Texte in Attributen
	// (Screenreader lesen aria-label und alt vor, der Titel steht im Tab und in Suchtreffern).
	const hidden = (
		/** @type {any} */ el,
		/** @type {string} */ text,
		/** @type {string} */ where
	) => {
		const m = placeholderIn(text);
		if (m && !out.some((f) => f.line === line(el) && f.message.includes(m)))
			out.push({
				rule: 'zds/placeholder-text',
				level: 'warn',
				line: line(el),
				message: `Platzhalter aus der Vorlage steht noch in ${where}: ${m}`,
				suggestion: 'Durch echten Text ersetzen; fehlt er noch, im Bericht als offen nennen.'
			});
	};
	for (const el of root.querySelectorAll('title')) hidden(el, el.text ?? '', '<title>');
	for (const attr of ['aria-label', 'alt', 'title', 'placeholder'])
		for (const el of root.querySelectorAll(`[${attr}]`))
			hidden(el, el.getAttribute(attr) ?? '', attr);
	return out;
}

/**
 * Ganze Seite: ein <main> mit Inhalt. Der leere Rahmen aus zds render page und Ausschnitte
 * (Komponenten, Blocks) sind keine; für sie gelten Seitenrahmen und Beispieltexte nicht.
 * @param {any} root
 * @returns {any}
 */
function pageMain(root) {
	const main = root.querySelector('main') ?? root.querySelector('.z-page__main');
	return main?.childNodes.some((/** @type {any} */ n) => n.nodeType === 1) ? main : null;
}

/**
 * Seitenrahmen: vor <main> Skip Link und Seitenkopf, nach <main> der Footer, Brotkrumen im Fuß.
 * Nur Warnungen: Seiten in einem fremden Rahmen (App, eingebettet) haben keinen eigenen Kopf.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @returns {import('./types.js').Finding[]}
 */
function siteFrame(root, line) {
	const main = pageMain(root);
	if (!main) return [];
	const start = main.range?.[0] ?? 0;
	const inMain = (/** @type {any} */ el) => Boolean(ancestor(el, (n) => n === main));
	const at = (/** @type {any} */ el) => el.range?.[0] ?? 0;
	/** @type {import('./types.js').Finding[]} */
	const out = [];

	const headers = root.querySelectorAll('.z-header');
	const skipLinks = root.querySelectorAll('.z-skip-link');
	const missing = [
		...(skipLinks.some((/** @type {any} */ el) => !inMain(el) && at(el) < start)
			? []
			: ['Skip Link']),
		...(headers.some((/** @type {any} */ el) => !inMain(el) && at(el) < start)
			? []
			: ['Seitenkopf'])
	];
	if (missing.length)
		out.push({
			rule: 'page/site-header',
			level: 'warn',
			line: line(main),
			message: headers.some(inMain)
				? 'Der Seitenkopf steht in <main>; er gehört davor, nach dem Skip Link.'
				: `Ganze Seite ohne ${missing.join(' und ')} vor <main>.`,
			suggestion:
				'Vor <main>: zds render skip-link, dann zds render header (die Seiten-Vorlagen haben beides, zds template <name>). Steht die Seite in einem fremden Rahmen (App, eingebettet): <!-- zds-ignore page/site-header – Grund -->.'
		});

	const footers = root.querySelectorAll('.z-footer');
	if (!footers.some((/** @type {any} */ el) => !inMain(el) && at(el) > start))
		out.push({
			rule: 'page/site-footer',
			level: 'warn',
			line: line(root.querySelector('.z-page__footer') ?? main),
			message: footers.some(inMain)
				? 'Der Footer steht in <main>; er gehört in den Seitenfuß danach.'
				: 'Ganze Seite ohne Footer nach <main>.',
			suggestion:
				'Nach <main> den Seitenfuß aus zds render page (.z-page__footer, withFooter ist an), darin zds render footer, davor die Brotkrumen. Fremder Rahmen: <!-- zds-ignore page/site-footer – Grund -->.'
		});

	for (const el of root.querySelectorAll('.z-breadcrumbs').filter(inMain))
		out.push({
			rule: 'page/breadcrumbs-place',
			level: 'warn',
			line: line(el),
			message: 'Brotkrumen stehen in <main>; auf zeit.de stehen sie im Seitenfuß.',
			suggestion: 'In den Seitenfuß (.z-page__footer) vor den Footer setzen, an die Stelle „Fuß“.'
		});
	return out;
}

/**
 * Vorgabewerte, die Beschriftung sind und kein Beispielinhalt: Knöpfe, Labels, Namen für
 * Screenreader, Maße und Verweise. Erkannt am Namen der Eigenschaft.
 */
const LABEL_PROP =
	/^(?:label|legend|placeholder|hint|hintText|errorText|followingLabel|nextLabel|button|action|logoLabel|source|message|frequency|contact|value|rank|total|hits|min|max|color|date|published|time|datetime|href|url|src|id|target|alt|imageAlt)$|(?:Href|Url|Id|Label|Alt)$/;
/** Vorgaben, die auf jeder passenden Seite so stehen dürfen (Marke, feste Wendungen). */
const NOT_EXAMPLE = new Set([
	'Gut zu wissen',
	'Newsletter der ZEIT',
	'Abonnieren Sie hier die Newsletter der ZEIT.'
]);
/** Relative Zeit („Vor 2 Stunden“): auf einer echten Seite nie dieselbe wie im Beispiel. */
const RELATIVE_TIME = /^vor \d+ (?:minuten|stunden|tagen)$/i;

/** @type {WeakMap<object, Map<string, { def: any, prop: string }[]>>} */
const exampleCache = new WeakMap();

/**
 * Beispieltexte aus den Definitionen. Zuerst zählt das Feld example an der Eigenschaft (true immer,
 * false nie). Fehlt es: Textvorgaben mit mindestens zwei Wörtern, die keine Beschriftung sind
 * (Eigenschaftsname, Liste oben), dazu jede Vorgabe mit „Beispiel“ und relative Zeiten. Listen im
 * Format „Name|Adresse; …“ (Themen im Seitenkopf) bleiben dann außen vor: Die Vorlagen tragen die
 * Beispielthemen selbst.
 * @param {import('./types.js').ComponentDef[]} defs
 */
export function exampleTexts(defs) {
	const hit = exampleCache.get(defs);
	if (hit) return hit;
	/** @type {Map<string, { def: any, prop: string }[]>} */
	const texts = new Map();
	for (const def of defs) {
		if (def.status === 'test') continue;
		for (const [prop, p] of Object.entries(def.props)) {
			if (p.type !== 'text' || !p.default || p.internal || p.example === false) continue;
			const value = String(p.default).replace(/\s+/g, ' ').trim();
			// Das Feld example an der Eigenschaft geht vor; die Ableitung gilt nur, wo es fehlt.
			const example =
				p.example === true ||
				(!/\|https?:/.test(value) &&
					(/beispiel/i.test(value) ||
						RELATIVE_TIME.test(value) ||
						(!LABEL_PROP.test(prop) &&
							value.split(' ').filter((w) => /\p{L}/u.test(w)).length >= 2 &&
							!/^(?:DIE )?ZEIT\b/.test(value) &&
							!NOT_EXAMPLE.has(value))));
			if (example) texts.set(value, [...(texts.get(value) ?? []), { def, prop }]);
		}
		// Beispieltexte, die fest im Markup stehen (etwa die drei Artikel der Topicbox).
		for (const value of def.exampleTexts ?? [])
			texts.set(value, [...(texts.get(value) ?? []), { def, prop: 'Inhalt' }]);
	}
	exampleCache.set(defs, texts);
	return texts;
}

/** Attribute, in denen Beispielvorgaben landen (Adresse, Bildtext, Zeitstempel, Feldwert, Vorlesetext). */
const EXAMPLE_ATTRS = ['href', 'alt', 'datetime', 'value', 'aria-label', 'title'];
const ZEIT_ORIGIN = /^https?:\/\/(?:www\.)?zeit\.de(?=\/|$)/i;
const escapeRe = (/** @type {string} */ v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const letterWords = (/** @type {string} */ v) =>
	v.split(' ').filter((w) => /\p{L}/u.test(w)).length;

/** Adresse vergleichbar machen: URL-kodiert entschlüsseln, Ursprung zeit.de weg. */
function addressKey(/** @type {string} */ value) {
	let v = value.trim();
	try {
		v = decodeURIComponent(v);
	} catch {
		// Kaputte Kodierung: dann eben roh vergleichen.
	}
	return v.replace(ZEIT_ORIGIN, '');
}

/**
 * Schlüssel, unter dem eine Beispielvorgabe in einem Attribut erkannt wird, oder null, wenn sie dafür
 * zu allgemein ist. Schwelle gegen Fehlalarme: Adressen erst ab zwei Pfadteilen (/2026/51/…,
 * /thema/gucci; nicht /wirtschaft, /, # oder Platzhalter wie /thema-1), Zeitstempel nur mit Uhrzeit
 * (ein reines Datum trifft jede Seite vom selben Tag), Texte ab zwei Wörtern und zehn Zeichen (ein
 * Wort wie „Politik“ kann jeder Feldwert sein).
 * @param {string} value
 */
function attrExampleKey(value) {
	if (/^(?:https?:|https?%3A|\/|#)/i.test(value)) {
		const key = addressKey(value);
		const path = key.replace(/^[a-z]+:\/\/[^/]+/i, '').replace(/[?#].*$/, '');
		if (/beispiel/i.test(key)) return key;
		// Übersichten (…/index: Ausgabe, Ressort, Autorenseite) verlinkt jede passende Seite zu Recht; die
		// Person hinter einer Beispiel-Autorenseite meldet schon ihr sichtbarer Name.
		const parts = path.split('/').filter(Boolean);
		return parts.length >= 2 && parts.at(-1) !== 'index' ? key : null;
	}
	if (/^\d{4}-\d\d-\d\d/.test(value)) return /T\d\d:\d\d/.test(value) ? value : null;
	return letterWords(value) >= 2 && value.length >= 10 && !RELATIVE_TIME.test(value) ? value : null;
}

/**
 * Steht die Vorgabe als Teil eines längeren Texts da? Schwelle gegen Fehlalarme: mindestens zwei
 * Wörter und zehn Zeichen, an Wortgrenzen („5 Min.“ steckt sonst in „45 Min.“, „alle (28)“ in jeder
 * Zählung). Ein einzelnes Wort nur in Anführungszeichen (»Atomkraft«): So steht ein eingesetzter
 * Begriff im Satz; frei im Text ist „Politik“ oder „Mode“ ein ganz normales Wort.
 * @param {string} text @param {string} v
 */
function partOf(text, v) {
	if (!text.includes(v)) return false;
	if (letterWords(v) >= 2 && v.length >= 10 && !RELATIVE_TIME.test(v))
		return new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(v)}(?![\\p{L}\\p{N}])`, 'u').test(text);
	if (/^[\p{L}-]{4,}$/u.test(v))
		return new RegExp(`[»«„“”"‚‘’']${escapeRe(v)}[»«„“”"‚‘’']`, 'u').test(text);
	return false;
}

/**
 * Beispiel im Feld unter fremder Beschriftung, auch im einzelnen Element ohne <main>: Das Feld
 * „Betreff“ mit „Zum Beispiel Hamburg“ ist nie gemeint (Kontaktformular vom 02.12.2026). Trägt das
 * Feld noch seine eigene Vorgabe-Beschriftung, ist es ein Beispiel der Komponente und bleibt still.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @param {import('./types.js').ComponentDef[]} defs
 * @returns {import('./types.js').Finding[]}
 */
function strayPlaceholders(root, line, defs) {
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const def of defs) {
		const example = def.props?.placeholder?.default;
		const label = def.props?.label?.default;
		if (typeof example !== 'string' || !example.trim() || typeof label !== 'string') continue;
		for (const instance of root.querySelectorAll(`.${def.root}`)) {
			const field = instance.querySelector('[placeholder]');
			if (field?.getAttribute('placeholder')?.replace(/\s+/g, ' ').trim() !== example) continue;
			const own = instance.querySelector('label')?.text.replace(/\s+/g, ' ').trim();
			if (!own || own === label) continue;
			out.push({
				rule: 'zds/default-text',
				level: 'warn',
				line: line(field),
				message: `Beispiel aus ${def.name} (placeholder) steht noch im Feld „${own}“: „${example}“.`,
				suggestion: `Ein passendes Beispiel setzen oder leer lassen (zds render ${def.slug} --set placeholder="").`
			});
		}
	}
	return out;
}

/**
 * Stehen gebliebene Beispieltexte auf einer ganzen Seite: Text gleich einer Vorgabe aus zds render
 * oder dieselbe Kommentarzahl an drei oder mehr Teasern. Erst wenn keine
 * Platzhalter in eckigen Klammern mehr stehen: Vorlagen tragen beides, und solange meldet
 * zds/placeholder-text, was zu ersetzen ist.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @param {import('./types.js').ComponentDef[]} defs
 * @param {boolean} pending  stehen noch Platzhalter (Ergebnis von placeholders im selben Lauf)
 * @returns {import('./types.js').Finding[]}
 */
function defaultTexts(root, line, defs, pending) {
	if (!pageMain(root)) return strayPlaceholders(root, line, defs);
	// Stehen noch Platzhalter, meldet zds/placeholder-text sie. Die Beispielthemen des Seitenkopfs
	// (Liveblog, Personen) gelten trotzdem: Wer den Kopf mit zds render header holt statt aus einer
	// Vorlage, hat dort keine Platzhalter, und echte Themen von zeit.de blieben sonst stehen (A/B-Test
	// 30.11.2026).
	const texts = pending
		? new Map(
				[...exampleTexts(defs)]
					.map(([v, owners]) => [v, owners.filter((o) => o.def.slug === 'header')])
					.filter(([, owners]) => owners.length)
			)
		: exampleTexts(defs);
	const own = (/** @type {any} */ el) =>
		el.childNodes
			.filter((/** @type {any} */ n) => n.nodeType === 3)
			.map((/** @type {any} */ n) => n.text)
			.join(' ')
			.replace(/\s+/g, ' ')
			.trim();
	const hasClass = (/** @type {any} */ el, /** @type {string} */ cls) =>
		(el.getAttribute?.('class') ?? '').split(/\s+/).includes(cls);
	/** @type {{ el: any, value: string, owner: { def: any, prop: string }, instance: any, quoted?: boolean }[]} */
	const hits = [];
	// Attribute zählen auch, solange Platzhalter stehen: Vorlagen setzen dort keine eckigen Platzhalter,
	// also nennt sie sonst niemand, bevor die Seite fertig ist.
	const allTexts = exampleTexts(defs);
	/** @type {Map<string, string>} Schlüssel im Attribut → Vorgabe */
	const attrIndex = new Map();
	for (const value of allTexts.keys()) {
		const key = value.includes('|') ? null : attrExampleKey(value);
		if (key) attrIndex.set(key, value);
	}
	// Kodierte Adresse in einer fremden (Teilen-Link whatsapp://send?text=https%3A…): nur lange Pfade.
	const embedded = [...attrIndex.entries()]
		.filter(([k]) => k.startsWith('/') && k.length >= 15)
		.map(([k, v]) => ({ re: new RegExp(`zeit\\.de${escapeRe(k)}(?![\\w/-])`), value: v }));
	/** @type {{ el: any, attr: string, value: string }[]} */
	const attrHits = [];
	for (const el of root.querySelectorAll('*')) {
		if (/^(?:script|style|template)$/i.test(el.tagName)) continue;
		// Beispiel im Feld (placeholder="Zum Beispiel Hamburg"): steht im Attribut, nicht im Text. In Runde 5
		// und 6 blieb es zweimal in fremden Feldern stehen und fiel erst im Bild auf.
		const hint = el.getAttribute?.('placeholder')?.replace(/\s+/g, ' ').trim();
		const hintOwner = hint
			? (texts.get(hint) ?? []).find((o) => o.prop === 'placeholder')
			: undefined;
		if (hint && hintOwner) {
			const instance = ancestor(el, (n) => hasClass(n, hintOwner.def.root));
			if (instance) hits.push({ el, value: hint, owner: hintOwner, instance });
		}
		// Beispielwerte in Attributen (Artikeladresse im href, Zeitstempel, Bildbeschreibung) sieht man
		// nicht. Auf den Agenten-Seiten vom 30.11. standen so Zeitstempel und Adressen der Beispiel-Teaser
		// zwischen eigenen Texten.
		for (const attr of EXAMPLE_ATTRS) {
			const raw = el.getAttribute?.(attr)?.replace(/\s+/g, ' ').trim();
			if (!raw) continue;
			const key = /^(?:https?:|https?%3A|\/|#)/i.test(raw) ? addressKey(raw) : raw;
			const value =
				attrIndex.get(key) ??
				(/^(?:[a-z]+:|\/)/i.test(raw)
					? embedded.find((e) => e.re.test(addressKey(raw)))?.value
					: undefined);
			if (value) attrHits.push({ el, attr, value });
		}
		const text = own(el);
		if (!text) continue;
		// Je Element nur die längste Vorgabe: Der Newsletter-Name steckt auch in seinem Anriss.
		const value = [...texts.keys()]
			.filter((v) => text === v || partOf(text, v))
			.sort((a, b) => b.length - a.length)[0];
		if (!value) continue;
		// Nur innerhalb der Komponente, der die Vorgabe gehört: „Wissen“ im Breadcrumb ist kein
		// stehen gebliebener Titel des Page Headers.
		for (const owner of texts.get(value) ?? []) {
			const instance = hasClass(el, owner.def.root)
				? el
				: ancestor(el, (n) => hasClass(n, owner.def.root));
			if (instance) {
				hits.push({ el, value, owner, instance, quoted: text !== value && !value.includes(' ') });
				break;
			}
		}
	}
	// Kurze, allgemeine Vorgaben (ein Wort, Zahl, „Vor 2 Stunden“) kann auch ein eigener Text treffen:
	// Sie zählen erst, wenn in derselben Instanz noch eine zweite Vorgabe steht.
	const generic = (/** @type {string} */ v) => !v.includes(' ') || RELATIVE_TIME.test(v);
	/** @type {Map<any, number>} */
	const perInstance = new Map();
	for (const h of hits) perInstance.set(h.instance, (perInstance.get(h.instance) ?? 0) + 1);
	/** @type {Map<string, { els: any[], owner: { def: any, prop: string } }>} */
	const found = new Map();
	for (const h of hits) {
		if (generic(h.value) && !h.quoted && (perInstance.get(h.instance) ?? 0) < 2) continue;
		const entry = found.get(h.value) ?? { els: [], owner: h.owner };
		entry.els.push(h.el);
		found.set(h.value, entry);
	}
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const [value, { els, owner }] of found) {
		const short = value.length > 60 ? `${value.slice(0, 57)} …` : value;
		out.push({
			rule: 'zds/default-text',
			level: 'warn',
			line: line(els[0]),
			message: `Beispieltext aus ${owner.def.name} (${owner.prop}) steht noch da${els.length > 1 ? `, ${els.length}-mal` : ''}: „${short}“.`,
			suggestion: `${owner.prop === 'Inhalt' ? `Der Text ist Beispielinhalt von ${owner.def.slug}: über dessen Eigenschaften eigenen Inhalt setzen (zds component ${owner.def.slug}), den Teil abschalten oder in der Datei ersetzen.` : `Eigenen Text setzen (zds render ${owner.def.slug} --set ${owner.prop}="…" oder in der Datei ersetzen) oder den Teil abschalten.`} Gehört genau dieser Text auf die Seite: <!-- zds-ignore zds/default-text – Grund -->.`
		});
	}
	/** @type {Map<string, { els: any[], attrs: Set<string> }>} */
	const inAttrs = new Map();
	for (const h of attrHits) {
		const entry = inAttrs.get(h.value) ?? { els: [], attrs: new Set() };
		entry.els.push(h.el);
		entry.attrs.add(h.attr);
		inAttrs.set(h.value, entry);
	}
	for (const [value, { els, attrs }] of inAttrs) {
		const owner = (allTexts.get(value) ?? [])[0];
		const short = value.length > 60 ? `${value.slice(0, 57)} …` : value;
		out.push({
			rule: 'zds/default-text',
			level: 'warn',
			line: line(els[0]),
			message: `Beispielwert aus ${owner.def.name} (${owner.prop}) steht noch in ${[...attrs].join(', ')}${els.length > 1 ? `, ${els.length}-mal` : ''}: „${short}“.`,
			suggestion: `Den eigenen Wert setzen (zds render ${owner.def.slug} --set ${owner.prop}="…" oder in der Datei ersetzen). Fehlt die echte Adresse noch: neutraler Platzhalter wie /adresse-1, im Bericht als offen nennen.`
		});
	}
	// Dieselbe Kommentarzahl an drei oder mehr Teasern ist fast immer die Vorgabe.
	/** @type {Map<string, any[]>} */
	const counts = new Map();
	for (const el of pending ? [] : root.querySelectorAll('.z-teaser__commentcount')) {
		const text = el.text.replace(/\s+/g, ' ').trim();
		if (text) counts.set(text, [...(counts.get(text) ?? []), el]);
	}
	for (const [text, els] of counts)
		if (els.length >= 3)
			out.push({
				rule: 'zds/default-text',
				level: 'warn',
				line: line(els[2]),
				message: `${els.length} Teaser tragen dieselbe Kommentarzahl „${text}“, vermutlich die Vorgabe.`,
				suggestion:
					'Echte Zahlen setzen (zds render teaser --set commentCount=…) oder die Kommentarzahl abschalten (--set comments=false).'
			});
	return out;
}

/**
 * Nicht geschlossene Behälter: Ein offenes <svg> oder <template> verschluckt alles danach (etwa
 * ein beim Kopieren abgeschnittenes Sprite). Gezählt wird im Quelltext, ohne Kommentare.
 * @param {string} html
 */
function unclosed(html) {
	// Kommentare, Skripte und Stile mit Leerzeichen überdecken: Die Zeilen bleiben, wo sie sind.
	const blank = (/** @type {string} */ m) => m.replace(/[^\n]/g, ' ');
	const text = html
		.replace(/<!--[\s\S]*?-->/g, blank)
		.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, blank);
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const tag of [
		'svg',
		'template',
		'main',
		'section',
		'article',
		'form',
		'ul',
		'ol',
		'nav',
		'div'
	]) {
		// Der Reihe nach lesen und stapeln: Was am Ende offen bleibt, ist nie geschlossen worden.
		/** @type {number[]} */
		const stack = [];
		let open = 0;
		let close = 0;
		for (const m of text.matchAll(
			new RegExp(`<${tag}\\b[^>]*[^/]>|<${tag}>|</${tag}\\s*>`, 'gi')
		)) {
			if (m[0][1] === '/') {
				close++;
				stack.pop();
			} else {
				open++;
				stack.push(m.index);
			}
		}
		if (open > close) {
			// Das zuletzt offen gebliebene Tag ist meist das abgeschnittene.
			const at = stack[stack.length - 1];
			const line = at === undefined ? undefined : text.slice(0, at).split('\n').length;
			out.push({
				rule: 'zds/unclosed',
				level: 'error',
				line,
				message: `<${tag}> ${open}-mal geöffnet, aber nur ${close}-mal geschlossen${line ? ` (offen bleibt das <${tag}> in Zeile ${line})` : ''}. Alles danach landet darin.`,
				suggestion:
					tag === 'svg'
						? 'Oft ein abgeschnittenes Icon-Sprite: nur die gebrauchten Icons einfügen (zds icon --sprite name1,name2).'
						: `Das fehlende </${tag}> ergänzen.`
			});
		}
	}
	return out;
}

/** alt-Text, der ein Dateiname ist: „IMG_1234.jpg“, „foto-2.png“, „DSC01234“. */
const FILE_NAME =
	/^(?:[\w.-]+\.(?:jpe?g|png|gif|webp|avif|svg|heic|tiff?|bmp)|(?:IMG|DSC|DSCN|DCIM|PXL|Screenshot)[_ -]?[\w-]*\d{3,}[\w-]*)$/i;

/**
 * Bilder ohne alt; Icons, deren Sprite auf einer ganzen Seite fehlt (in Ausschnitten kann es
 * woanders eingebunden sein, dort wird nicht gewarnt).
 * @param {any} root @param {(el: any) => number | undefined} line
 */
function imagesAndIcons(root, line) {
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const el of root.querySelectorAll('img'))
		if (!el.hasAttribute('alt'))
			out.push({
				rule: 'zds/img-alt',
				level: 'error',
				line: line(el),
				message: 'Bild ohne alt-Attribut: Screenreader lesen sonst den Dateinamen vor.',
				suggestion: 'alt="was zu sehen ist" setzen, oder alt="" wenn das Bild nur schmückt.'
			});
		else if (FILE_NAME.test((el.getAttribute('alt') ?? '').trim()))
			out.push({
				rule: 'zds/img-alt-filename',
				level: 'error',
				line: line(el),
				message: `alt="${el.getAttribute('alt')}" ist ein Dateiname, keine Beschreibung.`,
				suggestion:
					'Beschreiben, was zu sehen ist („Demonstrierende vor dem Reichstag“), oder alt="" wenn das Bild nur schmückt.'
			});
	const wholePage = Boolean(root.querySelector('html, body'));
	const uses = root
		.querySelectorAll('use')
		.filter((u) => /^#svg-/.test(u.getAttribute('href') ?? u.getAttribute('xlink:href') ?? ''));
	if (wholePage && uses.length) {
		const ids = new Set(root.querySelectorAll('[id]').map((n) => n.getAttribute('id')));
		const missing = uses.filter(
			(u) => !ids.has((u.getAttribute('href') ?? u.getAttribute('xlink:href') ?? '').slice(1))
		);
		const names = [
			...new Set(
				missing.map((u) => (u.getAttribute('href') ?? u.getAttribute('xlink:href') ?? '').slice(5))
			)
		];
		if (missing.length)
			out.push({
				rule: 'zds/icon-sprite',
				level: 'warn',
				line: line(missing[0]),
				message: `${missing.length} Icon(s) verweisen auf ein Sprite, das auf der Seite fehlt; sie bleiben leer.`,
				suggestion: `Sprite nur mit diesen Icons am Anfang von <body> einfügen: zds icon --sprite ${names.join(',')} (MCP: zds_icon mit sprite).`
			});
	}
	return out;
}

/** Klassen fremder Icon-Sätze. */
const FOREIGN_ICON_CLASS =
	/(?:^|\s)(?:fa[srlbdk]?|fa-[\w-]+|material-icons[\w-]*|material-symbols[\w-]*|bi|bi-[\w-]+|lucide[\w-]*|ri-[\w-]+|ph|ph-[\w-]+|ti|ti-[\w-]+|glyphicon[\w-]*|heroicon[\w-]*|icofont-[\w-]+)(?=\s|$)/;
/** Fremde Dienste und Pakete für Schriften und Icons. */
const FOREIGN_HOST =
	/fonts\.googleapis|fonts\.gstatic|use\.typekit|p\.typekit|fonts\.bunny|fontawesome|font-awesome|lucide|heroicons|material-icons|material-symbols|bootstrap-icons|remixicon|phosphor|tabler-icons|@tabler\/icons|iconify|ionicons|feather-icons/i;
/** Normalisierter Pfad zum Vergleich mit den Icons des Pakets. @param {string} d */
export const pathKey = (d) => d.replace(/\s+/g, '').toLowerCase();

/**
 * Fremde Schriften und Icons: geladene Pakete, Klassen fremder Icon-Sätze, selbst gezeichnete
 * Icons und ganze Seiten ohne die Hausschriften.
 * @param {any} root @param {(el: any) => number | undefined} line @param {Set<string>} iconPaths
 */
function foreignAssets(root, line, iconPaths) {
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const el of root.querySelectorAll('link[href], script[src]')) {
		const url = el.getAttribute('href') ?? el.getAttribute('src') ?? '';
		if (FOREIGN_HOST.test(url))
			out.push({
				rule: 'zds/foreign-asset',
				level: 'error',
				line: line(el),
				message: `Fremdes Schrift- oder Icon-Paket geladen: ${url}.`,
				suggestion:
					'Entfernen. Schriften kommen aus dist/fonts.css, Icons aus zds icon (MCP zds_icon) mit dem Sprite des Pakets.'
			});
	}
	for (const el of root.querySelectorAll('style'))
		for (const m of el.text.matchAll(/@import[^;]+/g))
			if (FOREIGN_HOST.test(m[0]))
				out.push({
					rule: 'zds/foreign-asset',
					level: 'error',
					line: line(el),
					message: `Fremdes Schrift- oder Icon-Paket per @import: ${m[0].trim()}.`,
					suggestion: 'Entfernen. Schriften kommen aus dist/fonts.css, Icons aus zds icon.'
				});
	const foreign = root
		.querySelectorAll('[class], [data-lucide], [data-feather], iconify-icon, ion-icon')
		.filter(
			(/** @type {any} */ el) =>
				/^(?:iconify-icon|ion-icon)$/i.test(el.tagName) ||
				el.hasAttribute('data-lucide') ||
				el.hasAttribute('data-feather') ||
				FOREIGN_ICON_CLASS.test(el.getAttribute('class') ?? '')
		);
	if (foreign.length)
		out.push({
			rule: 'zds/foreign-icon',
			level: 'error',
			line: line(foreign[0]),
			message: `${foreign.length} Icon(s) aus einem fremden Icon-Satz (${(foreign[0].getAttribute('class') ?? foreign[0].tagName.toLowerCase()).trim()}).`,
			suggestion:
				'Passendes Icon mit zds icon --list suchen und das Markup aus zds icon <name> nehmen. Fehlt eins: Lücke nennen, nicht aus einem anderen Satz holen.'
		});
	// Selbst gezeichnet: kleines Inline-SVG mit eigenen Pfaden, die kein Icon des Pakets sind.
	if (iconPaths.size) {
		const drawn = root.querySelectorAll('svg').filter((/** @type {any} */ svg) => {
			if (!isSmallIcon(svg) || svg.querySelector('use')) return false;
			// Teil einer Komponente (z-Klasse): kommt aus render, nicht vom Assistenten.
			if (/(?:^|\s)z-/.test(svg.getAttribute('class') ?? '')) return false;
			const paths = svg
				.querySelectorAll('path[d]')
				.map((/** @type {any} */ p) => pathKey(p.getAttribute('d')));
			const shapes = svg.querySelectorAll('path, circle, rect, line, polyline, polygon, ellipse');
			return shapes.length > 0 && !paths.some((/** @type {string} */ d) => iconPaths.has(d));
		});
		if (drawn.length)
			out.push({
				rule: 'zds/foreign-icon',
				level: 'warn',
				line: line(drawn[0]),
				message: `${drawn.length} selbst gezeichnete(s) Icon(s): kein Icon aus dem Paket.`,
				suggestion:
					'Mit zds icon --list ein passendes Icon suchen und das Markup aus zds icon <name> nehmen (Sprite mit <use>). Fehlt eins: Lücke nennen.'
			});
	}
	// Ganze Seite: Hausschriften eingebunden?
	const head = root.querySelector('head');
	if (head) {
		const linked = root
			.querySelectorAll('link[href]')
			.some((/** @type {any} */ l) => /fonts\.css/.test(l.getAttribute('href') ?? ''));
		const declared = root
			.querySelectorAll('style')
			.some((/** @type {any} */ s) => /@font-face[^}]*TabletGothic/i.test(s.text));
		if (!linked && !declared)
			out.push({
				rule: 'page/house-fonts',
				level: 'warn',
				line: line(head),
				message:
					'Ganze Seite ohne die Hausschriften: Außerhalb von zeit.de erscheinen Ersatzschriften.',
				suggestion:
					'Im <head> vor tokens.css einfügen: <link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/fonts.css"> (zds template --document setzt ihn).'
			});
	}
	return out;
}

/**
 * Nachgebaute Bedienelemente: <div>/<span> mit role="button" oder onclick, Links ohne Ziel.
 * @param {any} root @param {(el: any) => number | undefined} line
 */
function fakeControls(root, line) {
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	const push = (
		/** @type {any} */ el,
		/** @type {string} */ message,
		/** @type {string} */ suggestion
	) => out.push({ rule: 'zds/fake-control', level: 'error', line: line(el), message, suggestion });
	for (const el of root.querySelectorAll('div, span, li, p, img, td'))
		if (el.getAttribute('role') === 'button' || el.hasAttribute('onclick'))
			push(
				el,
				`<${el.tagName.toLowerCase()}> als Knopf: Ohne Weiteres nicht mit der Tastatur erreichbar und für Screenreader kein Knopf.`,
				'Ein <button> nehmen, am besten aus zds render button oder zds render text-button.'
			);
	for (const el of root.querySelectorAll('a')) {
		const href = (el.getAttribute('href') ?? '').trim();
		// Ein <a> ohne href ist ein Anker oder Platzhalter, kein Link.
		if (el.hasAttribute('href') && (href === '#' || href === '' || /^javascript:/i.test(href)))
			push(
				el,
				'Link ohne Ziel: Er führt nirgendwohin, löst aber eine Handlung aus.',
				'Für eine Handlung <button> nehmen; ein Link braucht ein echtes Ziel in href.'
			);
	}
	return out;
}

/**
 * Knöpfe nur mit Icon brauchen einen Namen, sonst sagt der Screenreader nichts an.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @param {import('./types.js').ComponentDef[]} defs
 */
function iconOnlyButtons(root, line, defs) {
	// Text Button hat dafür eine eigene Regel (text-button/icon-label); keine doppelte Meldung.
	const roots = new Set(['z-button'].filter((r) => defs.some((d) => d.root === r)));
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const el of root.querySelectorAll('button, a')) {
		const classes = (el.getAttribute('class') ?? '').split(/\s+/);
		if (!classes.some((c) => roots.has(c))) continue;
		const text = el.textContent.replace(/\s+/g, '');
		const named =
			el.getAttribute('aria-label') ||
			el.getAttribute('aria-labelledby') ||
			el.getAttribute('title');
		if (!text && el.querySelector('svg, img') && !named)
			out.push({
				rule: 'zds/icon-button-label',
				level: 'error',
				line: line(el),
				message: 'Der Knopf zeigt nur ein Icon, ein Screenreader hat nichts anzusagen.',
				suggestion: 'aria-label ergänzen, das die Aktion nennt, z. B. aria-label="Teilen".'
			});
	}
	return out;
}

/**
 * Was von selbst losgeht und sich nicht anhalten lässt: Ton, Video ohne Bedienung, Laufband.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @returns {import('./types.js').Finding[]}
 */
function autoplay(root, line) {
	return root
		.querySelectorAll('audio[autoplay], video[autoplay], marquee')
		.filter(
			(/** @type {any} */ el) =>
				!(el.tagName.toLowerCase() === 'video' && el.hasAttribute('controls'))
		)
		.map((/** @type {any} */ el) => {
			const tag = el.tagName.toLowerCase();
			return {
				rule: 'zds/autoplay',
				level: /** @type {const} */ ('error'),
				line: line(el),
				message:
					tag === 'marquee'
						? '<marquee> läuft ohne Halt durch.'
						: `<${tag} autoplay> startet von selbst${tag === 'video' ? ' und hat keine Bedienelemente' : ''}.`,
				suggestion:
					tag === 'audio'
						? 'autoplay entfernen; Ton startet erst auf Klick, etwa mit zds render audio-player.'
						: tag === 'video'
							? 'autoplay entfernen oder controls setzen, damit man das Video anhalten kann.'
							: 'Den Text fest hinsetzen; laufende Bänder lassen sich nicht anhalten und nicht lesen.'
			};
		});
}

/**
 * Sprache der Seite: Ohne lang am <html> lesen Screenreader mit der Systemsprache vor.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @returns {import('./types.js').Finding[]}
 */
function pageLang(root, line) {
	const html = root.querySelector('html');
	if (!html) return [];
	const lang = (html.getAttribute('lang') ?? '').trim();
	if (/^de(?:-|$)/i.test(lang)) return [];
	return [
		{
			rule: 'page/lang',
			// Fehlt lang, verletzt das WCAG 3.1.1; eine andere Sprache kann richtig sein.
			level: /** @type {const} */ (lang ? 'warn' : 'error'),
			line: line(html),
			message: lang
				? `Die Seite ist als „${lang}“ ausgezeichnet.`
				: 'Die Seite hat kein lang am <html>.',
			suggestion:
				'<html lang="de"> setzen (zds template --document macht das). Ist die Seite wirklich in anderer Sprache: <!-- zds-ignore page/lang – Grund -->.'
		}
	];
}

/**
 * !important erzwingt einen Stil gegen das System.
 * @param {any} root @param {(el: any) => number | undefined} line
 */
function importantRules(root, line) {
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const el of [...root.querySelectorAll('[style]'), ...root.querySelectorAll('style')]) {
		const css = el.tagName === 'STYLE' ? el.textContent : (el.getAttribute('style') ?? '');
		if (/!\s*important/i.test(css))
			out.push({
				rule: 'style/important',
				level: 'warn',
				line: line(el),
				message: '!important erzwingt einen Stil gegen das Designsystem.',
				suggestion:
					'Die Regel finden, gegen die es kämpft, und dort ansetzen; für Komponenten eine Variante wählen statt sie zu überstimmen.'
			});
	}
	return out;
}

/**
 * Erklärung in Klammern in einer Gruppenüberschrift (Archivsuche, Runde 14: „Zeitraum (Jahre 1946 bis
 * 2024)“ über „von“). Versteckte Überschriften (visually-hidden) liest nur der Screenreader: still.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @returns {import('./types.js').Finding[]}
 */
function legendHints(root, line) {
	return root
		.querySelectorAll('legend')
		.filter((/** @type {any} */ el) => !/\bvisually-hidden\b/.test(el.getAttribute('class') ?? ''))
		.filter((/** @type {any} */ el) => /\([^)]{4,}\)/.test(el.textContent))
		.map((/** @type {any} */ el) => ({
			rule: 'zds/legend-hint',
			level: /** @type {const} */ ('warn'),
			line: line(el),
			message: `Erklärung in der Gruppenüberschrift: „${el.textContent.trim()}“.`,
			suggestion:
				'Überschrift kurz halten („Zeitraum“) und die Erklärung als Hinweis ans Feld setzen (zds render input --set hintText="…") oder als Platzhalter („z. B. 1958“).'
		}));
}

/** Linktexte ohne Ziel (Leitfaden Texte und Schrift: Links geben Ziel oder Aktion an). */
const VAGUE =
	/^(?:mehr|mehr erfahren|mehr lesen|hier|hier klicken|klicken sie hier|weiter|weiterlesen|link|details|zum artikel|read more|more)[\s.!…»›→]*$/i;
/**
 * @param {any} root @param {(el: any) => number | undefined} line
 * @returns {import('./types.js').Finding[]}
 */
function vagueLinks(root, line) {
	return root
		.querySelectorAll('a[href], button')
		.filter(
			(/** @type {any} */ el) =>
				!el.getAttribute('aria-label') && !el.closest?.('.z-pager, .z-footer, .z-header, .z-teaser')
		)
		.filter((/** @type {any} */ el) => VAGUE.test(el.text.replace(/\s+/g, ' ').trim()))
		.slice(0, 3)
		.map((/** @type {any} */ el) => ({
			rule: 'zds/link-purpose',
			level: /** @type {const} */ ('warn'),
			line: line(el),
			message: `„${el.text.replace(/\s+/g, ' ').trim()}“ sagt nicht, wohin der Link führt.`,
			suggestion:
				'Ziel oder Aktion nennen, etwa „Alle Artikel zum Klima“ oder „Leserbrief absenden“.'
		}));
}

/**
 * tabindex über 0 zieht ein Element vor alle anderen in der Tab-Reihenfolge.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @returns {import('./types.js').Finding[]}
 */
function positiveTabindex(root, line) {
	return root
		.querySelectorAll('[tabindex]')
		.filter((/** @type {any} */ el) => Number.parseInt(el.getAttribute('tabindex') ?? '', 10) > 0)
		.map((/** @type {any} */ el) => ({
			rule: 'zds/tabindex-positive',
			level: /** @type {const} */ ('error'),
			line: line(el),
			message: `tabindex="${el.getAttribute('tabindex')}" an <${el.tagName.toLowerCase()}> stellt es vor alle anderen in der Tab-Reihenfolge.`,
			suggestion:
				'tabindex="0" setzen (bei Links und Buttons das Attribut ganz weglassen) und die Reihenfolge über die Reihenfolge im Markup lösen.'
		}));
}

/** Versteckt (hidden, inert, display: none, <template>) samt Vorfahren: dann auch nicht fokussierbar. */
function unreachable(/** @type {any} */ el) {
	for (let n = el; n && n.tagName; n = n.parentNode) {
		if (n.hasAttribute('hidden') || n.hasAttribute('inert')) return true;
		if (n.tagName === 'TEMPLATE') return true;
		if (/display\s*:\s*none|visibility\s*:\s*hidden/i.test(n.getAttribute('style') ?? ''))
			return true;
	}
	return false;
}

/** Mit der Tastatur erreichbar (Tab), ohne Rücksicht auf Vorfahren. @param {any} el */
function tabbable(el) {
	const tag = el.tagName.toLowerCase();
	const tabindex = Number.parseInt(el.getAttribute('tabindex') ?? '', 10);
	if (!Number.isNaN(tabindex)) return tabindex >= 0;
	const disabled =
		el.hasAttribute('disabled') ||
		!!ancestor(el, (n) => n.tagName === 'FIELDSET' && n.hasAttribute('disabled'));
	if (['button', 'select', 'textarea'].includes(tag)) return !disabled;
	if (tag === 'input')
		return !disabled && (el.getAttribute('type') ?? '').toLowerCase() !== 'hidden';
	if (tag === 'a' || tag === 'area') return el.hasAttribute('href');
	if (tag === 'summary') return el.parentNode?.tagName === 'DETAILS';
	if (tag === 'iframe') return true;
	if ((tag === 'audio' || tag === 'video') && el.hasAttribute('controls')) return true;
	const editable = el.getAttribute('contenteditable');
	return editable === '' || editable === 'true';
}

/**
 * aria-hidden="true" an oder um etwas, das die Tastatur erreicht: Der Fokus landet auf etwas,
 * das der Screenreader nicht kennt.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @returns {import('./types.js').Finding[]}
 */
function hiddenFocusable(root, line) {
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	// Ein Aufklapp-Bereich (Ziel von aria-controls) wird meist zugleich über CSS unsichtbar gemacht;
	// das sieht die Prüfung nicht, also still.
	const controlled = new Set(
		root
			.querySelectorAll('[aria-controls]')
			.flatMap((/** @type {any} */ n) => (n.getAttribute('aria-controls') ?? '').split(/\s+/))
	);
	// Blendet das Dokument [aria-hidden] selbst aus, ist nichts davon erreichbar.
	const css = root
		.querySelectorAll('style')
		.map((/** @type {any} */ n) => n.text)
		.join('\n');
	if (/\[aria-hidden[^\]]*\][^{]*\{[^}]*(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(css))
		return out;
	for (const el of root.querySelectorAll('[aria-hidden]')) {
		if (el.getAttribute('aria-hidden') !== 'true') continue;
		if (controlled.has(el.getAttribute('id') ?? '')) continue;
		// Steckt das Element in einem anderen aria-hidden, meldet es schon der äußere.
		if (ancestor(el, (n) => n.getAttribute('aria-hidden') === 'true')) continue;
		const target = [el, ...el.querySelectorAll('*')].find(
			(/** @type {any} */ n) => tabbable(n) && !unreachable(n)
		);
		if (!target) continue;
		const tag = target.tagName.toLowerCase();
		const [what, who] =
			tag === 'a'
				? ['den Link', 'der Link']
				: tag === 'button'
					? ['den Button', 'der Button']
					: [`das Element <${tag}>`, `das Element <${tag}>`];
		// Am Element selbst ist der Fall sicher. Um einen Bereich herum kann eigenes CSS den Bereich
		// zugleich verbergen (eingeklapptes Menü), das sieht die Prüfung nicht: dort nur eine Warnung.
		out.push({
			rule: 'zds/aria-hidden-focusable',
			level: target === el ? 'error' : 'warn',
			line: line(target),
			message:
				target === el
					? `<${tag} aria-hidden="true"> ist mit der Tastatur erreichbar, der Screenreader sagt beim Fokus nichts.`
					: `aria-hidden="true" an <${el.tagName.toLowerCase()}> versteckt ${what} vor Screenreadern. Ist der Bereich sichtbar, erreicht ${tag === 'a' || tag === 'button' ? 'ihn' : 'es'} die Tastatur trotzdem.`,
			suggestion:
				target === el
					? `Soll es angesagt werden, aria-hidden weglassen; sonst tabindex="-1" an <${tag}> setzen.`
					: `Ist der Inhalt nur Kopie oder Schmuck: inert statt aria-hidden="true" an <${el.tagName.toLowerCase()}> (oder tabindex="-1" an <${tag}>). Soll ${who} bedienbar sein, aria-hidden weglassen.`
		});
	}
	return out;
}

/**
 * Felder ohne Namen: Screenreader sagen nur „Eingabefeld“. Ein Platzhalter gilt im Browser als
 * Name, verschwindet aber beim Tippen — deshalb dort nur eine Warnung.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @returns {import('./types.js').Finding[]}
 */
function fieldNames(root, line) {
	const labelled = new Set(
		root
			.querySelectorAll('label')
			.map((/** @type {any} */ l) => l.getAttribute('for'))
			.filter(Boolean)
	);
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const el of root.querySelectorAll('input, select, textarea')) {
		const tag = el.tagName.toLowerCase();
		const type = (el.getAttribute('type') ?? '').toLowerCase();
		if (tag === 'input' && ['hidden', 'submit', 'button', 'reset', 'image'].includes(type))
			continue;
		// Das Feld der Input-Komponente prüft input/label mit eigener Meldung.
		if ((el.getAttribute('class') ?? '').split(/\s+/).includes('z-input__field')) continue;
		if (unreachable(el) || ancestor(el, (n) => n.getAttribute('aria-hidden') === 'true')) continue;
		if (el.getAttribute('aria-hidden') === 'true') continue;
		const named =
			(el.getAttribute('aria-label') ?? '').trim() ||
			(el.getAttribute('aria-labelledby') ?? '').trim() ||
			(el.getAttribute('title') ?? '').trim() ||
			labelled.has(el.getAttribute('id') ?? '') ||
			ancestor(el, (n) => n.tagName === 'LABEL');
		if (named) continue;
		const field = `<${tag}${tag === 'input' && type ? ` type="${type}"` : ''}>`;
		const id = el.getAttribute('id');
		const fix = id
			? `<label for="${id}">…</label> vor das Feld setzen`
			: 'Dem Feld eine id geben und <label for="…"> davorsetzen';
		const placeholder = (el.getAttribute('placeholder') ?? '').trim();
		out.push({
			rule: 'zds/input-label',
			level: placeholder && searchField(el) ? 'warn' : 'error',
			line: line(el),
			message: placeholder
				? `${field} hat nur den Platzhalter „${placeholder}“ als Namen; beim Tippen verschwindet er.`
				: `${field} ohne Namen: Screenreader sagen nur „Eingabefeld“.`,
			suggestion:
				placeholder && !searchField(el)
					? `${fix}; sichtbar, denn der Platzhalter allein verschwindet beim Tippen.`
					: `${fix}; ohne sichtbare Beschriftung (etwa ein Suchfeld neben seinem Knopf) aria-label="${placeholder || '…'}".`
		});
	}
	return out;
}

/**
 * Datentabellen ohne Kopfzellen: Screenreader nennen beim Lesen einer Zelle Spalte und Zeile nur über
 * <th> (WCAG 1.3.1). Warnung, weil Layout-Tabellen ohne role nicht sicher zu unterscheiden sind.
 * @param {any} root @param {(el: any) => number | undefined} line
 */
function tableHeaders(root, line) {
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const table of root.querySelectorAll('table')) {
		if (/^(?:presentation|none)$/i.test(table.getAttribute('role') ?? '')) continue;
		if (ancestor(table, (n) => /^(?:template|code|pre)$/i.test(n.tagName))) continue;
		// Nur die eigenen Zeilen, nicht die einer Tabelle darin.
		const own = (/** @type {any} */ el) => ancestor(el, (n) => n.tagName === 'TABLE') === table;
		if (table.querySelectorAll('th').some(own)) continue;
		const rows = table.querySelectorAll('tr').filter(own);
		const cells = table.querySelectorAll('td').filter(own);
		if (rows.length < 2 || cells.length < 2) continue;
		out.push({
			rule: 'zds/table-header',
			level: 'warn',
			line: line(table),
			message: `Tabelle mit ${rows.length} Zeilen ohne Kopfzelle (<th>).`,
			suggestion:
				'Die erste Zeile (oder Spalte) als <th scope="col"> (bzw. scope="row") setzen, am besten in <thead>; dient die Tabelle nur dem Layout, role="presentation" setzen oder mit Grid bauen.'
		});
	}
	return out;
}

/** Suchfeld: type=search, in einem Suchformular oder die Suche im Seitenkopf. */
function searchField(/** @type {any} */ el) {
	if ((el.getAttribute('type') ?? '').toLowerCase() === 'search') return true;
	return Boolean(
		ancestor(
			el,
			(n) =>
				n.getAttribute('role') === 'search' ||
				/\b(?:z-search-form|z-header__search)\b/.test(n.getAttribute('class') ?? '')
		)
	);
}

/** Feld zum Eintippen oder Auswählen (keine Knöpfe, Häkchen, Optionen, versteckten Felder). */
const textField = (/** @type {any} */ el) =>
	!['hidden', 'submit', 'button', 'reset', 'image', 'checkbox', 'radio'].includes(
		(el.getAttribute('type') ?? '').toLowerCase()
	);
const hasCls = (/** @type {any} */ el, /** @type {string} */ cls) =>
	(el?.getAttribute?.('class') ?? '').split(/\s+/).includes(cls);
const at = (/** @type {any} */ el) => el.range?.[0] ?? 0;

/**
 * Platzhalter als einzige sichtbare Beschriftung (Rezept form). Fehler, weil der Platzhalter beim
 * Tippen verschwindet und den Kontrast für Text nicht erreicht (WCAG 3.3.2, 1.4.3). Gemeldet, wenn
 * das Feld zwar einen Namen hat, aber kein sichtbares <label>: nur ein verstecktes (visually-hidden)
 * oder nur aria-label/title. Ganz ohne Namen melden zds/input-label und input/label.
 * @param {any} root @param {(el: any) => number | undefined} line
 */
function placeholderOnly(root, line) {
	const labels = root.querySelectorAll('label');
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const el of root.querySelectorAll('input[placeholder], textarea[placeholder]')) {
		const placeholder = (el.getAttribute('placeholder') ?? '').trim();
		if (!placeholder || searchField(el)) continue;
		const type = (el.getAttribute('type') ?? '').toLowerCase();
		if (['hidden', 'submit', 'button', 'reset', 'image', 'checkbox', 'radio'].includes(type))
			continue;
		if (unreachable(el) || ancestor(el, (n) => n.getAttribute('aria-hidden') === 'true')) continue;
		const id = el.getAttribute('id');
		const label =
			(id ? labels.find((l) => l.getAttribute('for') === id) : undefined) ??
			ancestor(el, (n) => n.tagName === 'LABEL');
		const visible =
			label &&
			label.text.trim() &&
			!hasCls(label, 'visually-hidden') &&
			!ancestor(label, (n) => hasCls(n, 'visually-hidden'));
		if (visible) continue;
		const named =
			label ||
			(el.getAttribute('aria-label') ?? '').trim() ||
			(el.getAttribute('aria-labelledby') ?? '').trim() ||
			(el.getAttribute('title') ?? '').trim();
		if (!named) continue;
		// Ein einzelnes Feld mit verstecktem Label ist erlaubt (input hideLabel: „nur ein einzelnes
		// Suchfeld mit Lupe und Platzhalter; in Formularen mit mehreren Feldern immer sichtbar“).
		const scope = ancestor(el, (n) => n.tagName === 'FORM') ?? root;
		if (scope.querySelectorAll('input, textarea, select').filter(textField).length < 2) continue;
		out.push({
			rule: 'input/placeholder-only',
			level: 'error',
			line: line(el),
			message: `Feld nur mit dem Platzhalter „${placeholder}“ beschriftet${label ? ' (das Label ist versteckt)' : ''}: Beim Tippen verschwindet er, und was ins Feld gehört, steht nirgends mehr.`,
			suggestion: `Eine sichtbare Beschriftung davorsetzen (zds render input --set label="…"; <label for="${id || '…'}">); der Platzhalter zeigt dann höchstens ein Beispiel.`
		});
	}
	return out;
}

/**
 * Reihenfolge und Takt aus den Layout-Rezepten (topic-page, collection, author-page, follow-dashboard,
 * directory). Jede Regel nur, wo die Seitenart im Markup steht: Kopf der Themen-, Serien- oder
 * Autorenseite, gedrückte Folgen-Knöpfe, Namensliste. Früher widersprachen allgemeine Regeln
 * (teaser/lead-first, teaser/one-wide) echten Seiten von zeit.de.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @returns {import('./types.js').Finding[]}
 */
function recipeOrder(root, line) {
	const main = pageMain(root) ?? root;
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	// Teaser, die neben der Liste stehen dürfen: Ranglisten, Meldungen, Karussell, Spalte, Fuß.
	const aside = (/** @type {any} */ el) =>
		ancestor(
			el,
			(n) =>
				/^(?:aside|footer|header|nav)$/i.test(n.tagName) ||
				['z-ranking-accordion', 'z-news-list', 'z-carousel', 'z-page__footer', 'z-header'].some(
					(c) => hasCls(n, c)
				)
		);
	const listTeasers = main
		.querySelectorAll('.z-teaser--standard, .z-teaser--wide')
		.filter((/** @type {any} */ t) => !aside(t));
	const wide = (/** @type {any} */ t) => hasCls(t, 'z-teaser--wide');

	// Themenseite: Kopf mit Bild und ein Abschnitt mit Standard- und breiten Teasern im Wechsel.
	if (root.querySelector('.z-image-header'))
		for (const section of main.querySelectorAll('.z-section')) {
			const teasers = listTeasers.filter(
				(t) => ancestor(t, (n) => hasCls(n, 'z-section')) === section
			);
			if (teasers.length < 3 || !teasers.some(wide) || teasers.every(wide)) continue;
			const off = teasers.findIndex((t, i) => wide(t) !== (i % 3 === 2));
			if (off < 0) continue;
			out.push({
				rule: 'teaser/topic-rhythm',
				level: 'warn',
				line: line(teasers[off]),
				message: `Takt der Themenseite gebrochen beim ${off + 1}. Beitrag: ${wide(teasers[off]) ? 'breiter Teaser' : 'Standard-Teaser'}, erwartet ${off % 3 === 2 ? 'ein breiter' : 'ein Standard-Teaser'} (Standard, Standard, breit, …).`,
				suggestion:
					'Nach je zwei Standard-Teasern einen breiten setzen (teaser layout=wide titleSize=large); zds template topic --plan --repeat teaser=<Zahl> hält den Wechsel.'
			});
		}

	// Serie, Kolumne, Autorenseite: ein breiter Teaser höchstens, und keine Zwischenüberschriften.
	const series = root.querySelector('.z-centerpage-header');
	if (series || root.querySelector('.z-author-header')) {
		const wides = listTeasers.filter(wide);
		if (wides.length > 1)
			out.push({
				rule: 'teaser/second-wide',
				level: 'warn',
				line: line(wides[1]),
				message: `${wides.length} breite Teaser auf der Seite einer ${series ? 'Serie oder Kolumne' : 'Person'}: Nach dem Aufmacher sind alle Beiträge gleich.`,
				suggestion: 'Den zweiten und jeden weiteren breiten Teaser als Standard-Teaser setzen.'
			});
	}
	if (series) {
		const standard = listTeasers.filter((t) => !wide(t));
		if (standard.length >= 2) {
			const [from, to] = [at(standard[0]), at(standard[standard.length - 1])];
			const heading = main
				.querySelectorAll('h2, h3, h4, h5, h6')
				.find(
					(/** @type {any} */ h) =>
						at(h) > from &&
						at(h) < to &&
						!ancestor(h, (n) => hasCls(n, 'z-teaser')) &&
						!hasCls(h, 'visually-hidden')
				);
			if (heading)
				out.push({
					rule: 'teaser/list-headings',
					level: 'warn',
					line: line(heading),
					message: `Zwischenüberschrift „${heading.text.trim().slice(0, 60)}“ in der Liste der Serie: Die Beiträge stehen ohne Gliederung untereinander, neueste zuerst.`,
					suggestion:
						'Die Überschrift entfernen und alle Teaser in einen Abschnitt (section headed=false) setzen.'
				});
		}
	}

	// Folgen verwalten: Abschnitte mit nur gedrückten Knöpfen (gefolgt) vor solchen mit nur offenen.
	/** @type {{ el: any, followed: boolean }[]} */
	const groups = [];
	for (const section of main.querySelectorAll('.z-section')) {
		const buttons = section
			.querySelectorAll('.z-teaser--cell-follow .z-follow-button')
			.filter((/** @type {any} */ b) => ancestor(b, (n) => hasCls(n, 'z-section')) === section);
		if (!buttons.length) continue;
		const pressed = buttons.filter((b) => b.getAttribute('aria-pressed') === 'true').length;
		if (pressed === buttons.length) groups.push({ el: section, followed: true });
		else if (pressed === 0) groups.push({ el: section, followed: false });
	}
	const firstSuggestion = groups.findIndex((g) => !g.followed);
	const lateFollowed = groups.find(
		(g, i) => g.followed && firstSuggestion >= 0 && i > firstSuggestion
	);
	if (lateFollowed)
		out.push({
			rule: 'teaser/follow-order',
			level: 'warn',
			line: line(lateFollowed.el),
			message: 'Gefolgtes steht unter Vorschlägen: Wer verwaltet, will zuerst sehen, wem er folgt.',
			suggestion: 'Die Abschnitte mit gedrückten Folgen-Knöpfen über die Vorschläge setzen.'
		});

	// Blättern ganz am Ende der Liste.
	const listItems = main
		.querySelectorAll('.z-author-list, .z-volume-overview')
		.filter((/** @type {any} */ el) => !aside(el));
	for (const pager of main.querySelectorAll('.z-pager')) {
		if (aside(pager)) continue;
		const after = [...listTeasers, ...listItems].filter((el) => at(el) > at(pager));
		if (!after.length) continue;
		out.push({
			rule: 'pager/last',
			level: 'warn',
			line: line(pager),
			message: `Blättern vor ${after.length === 1 ? 'einem Eintrag' : `${after.length} Einträgen`} der Liste: Es gehört ganz an ihr Ende.`,
			suggestion:
				'Den pager (in einer section headed=false) nach dem letzten Teaser der Liste setzen.'
		});
	}

	// Register A bis Z über der Namensliste.
	const names = main.querySelector('.z-author-list');
	const registers = main.querySelectorAll('.z-alphabet-pager');
	if (names && registers.length && registers.every((r) => at(r) > at(names)))
		out.push({
			rule: 'alphabet-pager/before-list',
			level: 'warn',
			line: line(registers[0]),
			message:
				'Register A bis Z nur unter der Namensliste: Wer einen Namen sucht, springt zuerst über den Buchstaben.',
			suggestion:
				'Den alphabet-pager (section headed=false) direkt unter den Kopf und über die author-list setzen.'
		});
	return out;
}

/** Werte von fill und stroke, die keine Farbe festlegen. */
const FREE_PAINT =
	/^(?:none|currentcolor|transparent|inherit|initial|unset|revert|context-fill|context-stroke)$/i;
/** Größter Wert, bis zu dem ein Inline-<svg> als Icon gilt (darüber Logo oder Illustration). */
const ICON_MAX = 48;

/**
 * Ein Inline-SVG, das als Icon gemeint ist: äußerstes SVG, kein Sprite, höchstens 48 px, kein
 * Logo, keine Flagge, keine Illustration.
 * @param {any} svg
 */
function isSmallIcon(svg) {
	if (ancestor(svg, (/** @type {any} */ n) => n.tagName.toLowerCase() === 'svg')) return false;
	// Ein Sprite (<symbol>) ist Lieferung des Pakets, kein Icon im Text.
	if (svg.querySelector('symbol')) return false;
	const size = ['width', 'height'].map((a) => Number.parseFloat(svg.getAttribute(a) ?? ''));
	const box = (svg.getAttribute('viewBox') ?? '')
		.trim()
		.split(/[\s,]+/)
		.map(Number);
	const known = size.filter((n) => !Number.isNaN(n));
	const dims = known.length ? known : box.length === 4 ? box.slice(2) : [];
	if (!dims.length || dims.some((n) => n > ICON_MAX)) return false;
	const names = ['class', 'id', 'aria-label'].map((a) => svg.getAttribute(a) ?? '').join(' ');
	const title = svg.querySelector('title')?.text ?? '';
	return !/logo|marke|brand|flag|wappen|illustration/i.test(`${names} ${title}`);
}

/**
 * Inline-Icons mit fester Farbe: Sie folgen weder der Textfarbe noch dem dunklen Modus.
 * Logos und Illustrationen (groß, bunt oder „logo“ im Namen) bleiben unbewertet.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @param {{ name: string, light: string }[]} tokens
 * @returns {import('./types.js').Finding[]}
 */
function iconColors(root, line, tokens) {
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const svg of root.querySelectorAll('svg')) {
		if (!isSmallIcon(svg)) continue;
		/** @type {Map<string, string>} */
		const colors = new Map(); // Farbe → erste Fundstelle (fill="…")
		for (const el of [svg, ...svg.querySelectorAll('*')]) {
			for (const attr of ['fill', 'stroke']) {
				const value = (el.getAttribute(attr) ?? '').trim();
				if (value && !FREE_PAINT.test(value) && !/^(?:url|var)\(/i.test(value))
					if (!colors.has(value.toLowerCase()))
						colors.set(value.toLowerCase(), `${attr}="${value}"`);
			}
			for (const [, attr, value] of (el.getAttribute('style') ?? '').matchAll(
				/(?:^|;)\s*(fill|stroke)\s*:\s*([^;]+)/gi
			)) {
				const v = value.trim();
				if (!FREE_PAINT.test(v) && !/^(?:url|var)\(/i.test(v) && !colors.has(v.toLowerCase()))
					colors.set(v.toLowerCase(), `${attr}: ${v}`);
			}
		}
		// Mehr als zwei feste Farben: eher Illustration oder Logo als Icon.
		if (!colors.size || colors.size > 2) continue;
		const [color, where] = [...colors][0];
		const token = tokens.length ? colorTokenFor(color, tokens) : null;
		out.push({
			rule: 'zds/icon-color',
			level: 'warn',
			line: line(svg),
			message: `Icon-<svg> mit fester Farbe (${where}): Es folgt nicht der Textfarbe und stimmt im dunklen Modus nicht.`,
			suggestion: `fill="currentColor" (bzw. stroke="currentColor") setzen; die Farbe kommt dann über color am Element${token ? ` (${color} ist var(${token}))` : ''}. Gibt es das Icon im Paket, das nehmen: zds icon <name>.`
		});
	}
	return out;
}

/** Hat das Element einen zugänglichen Namen (Text, aria-label, aria-labelledby, title, Bild mit alt)? */
function hasName(/** @type {any} */ el, /** @type {Set<string>} */ labelled) {
	for (const attr of ['aria-label', 'aria-labelledby', 'title'])
		if ((el.getAttribute(attr) ?? '').trim()) return true;
	// Felder mit role="button" (Aufklapper aus Checkbox) heißen nach ihrem <label>.
	if (/^(?:input|select|textarea)$/i.test(el.tagName))
		return (
			labelled.has(el.getAttribute('id') ?? '') ||
			Boolean(ancestor(el, (n) => n.tagName === 'LABEL')) ||
			Boolean((el.getAttribute('value') ?? '').trim())
		);
	if (el.textContent.replace(/\s+/g, '')) return true;
	if (el.querySelectorAll('img[alt]').some((/** @type {any} */ i) => i.getAttribute('alt').trim()))
		return true;
	return el
		.querySelectorAll('svg')
		.some(
			(/** @type {any} */ s) =>
				(s.getAttribute('aria-label') ?? '').trim() || s.querySelector('title')?.text.trim()
		);
}

/**
 * Links und Knöpfe ohne Namen: leeres <a href>, leeres <button>. Knöpfe nur mit Icon an Button und
 * Text Button melden eigene Regeln (zds/icon-button-label, text-button/icon-label).
 * @param {any} root @param {(el: any) => number | undefined} line
 * @returns {import('./types.js').Finding[]}
 */
function accessibleNames(root, line) {
	const labelled = new Set(
		root
			.querySelectorAll('label[for]')
			.map((/** @type {any} */ l) => l.getAttribute('for'))
			.filter((/** @type {any} */ id) => id)
	);
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const el of root.querySelectorAll('a[href], button, [role="button"], [role="link"]')) {
		if (unreachable(el)) continue;
		// Versteckte Doppel (aria-hidden) meldet zds/aria-hidden-focusable, wenn sie erreichbar sind.
		if (
			el.getAttribute('aria-hidden') === 'true' ||
			ancestor(el, (n) => n.getAttribute('aria-hidden') === 'true')
		)
			continue;
		const classes = (el.getAttribute('class') ?? '').split(/\s+/);
		if (
			classes.some((c) => c === 'z-button' || c === 'z-text-button') &&
			el.querySelector('svg, img')
		)
			continue;
		if (hasName(el, labelled)) continue;
		const tag = el.tagName.toLowerCase();
		const what = tag === 'a' || el.getAttribute('role') === 'link' ? 'Link' : 'Knopf';
		out.push({
			rule: 'zds/accessible-name',
			level: 'error',
			line: line(el),
			message: `${what} ohne Namen (<${tag}> ohne Text, aria-label oder Bild mit alt): Der Screenreader sagt nur „${what === 'Link' ? 'Link' : 'Schalter'}“.`,
			suggestion:
				what === 'Link'
					? 'Sichtbaren Linktext setzen, der das Ziel nennt; bei einem Link nur mit Bild alt am Bild oder aria-label am Link. Ein leerer Anker ohne Ziel braucht kein href.'
					: 'Sichtbare Beschriftung setzen (zds render button --set label=…); nur mit Icon: aria-label, das die Aktion nennt.'
		});
	}
	return out;
}

/**
 * Gehört die Überschrift zu einem Baustein (Teaser, Karte, Ausgabe)? zeit.de setzt unter den
 * Seitentitel (h1) die Überschriften von Teasern und Karten als h3; das bleibt so.
 */
const inComponent = (/** @type {any} */ el) =>
	[el, ...ancestorsOf(el)].some((n) => /(?:^|\s)z-[a-z]/.test(n.getAttribute?.('class') ?? ''));
/** @param {any} el */
function ancestorsOf(el) {
	const out = [];
	for (let n = el.parentNode; n && n.tagName; n = n.parentNode) out.push(n);
	return out;
}

/**
 * Überschriften, die abwärts eine Stufe überspringen (h2 → h4). h1 → h3 in Teasern und anderen
 * Bausteinen bleibt still: So steht es auf zeit.de, und so bauen es die Vorlagen.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @returns {import('./types.js').Finding[]}
 */
function headingOrder(root, line) {
	const heads = root
		.querySelectorAll('h1, h2, h3, h4, h5, h6')
		.filter(
			(/** @type {any} */ h) =>
				!unreachable(h) &&
				!ancestor(
					h,
					(n) =>
						/^(?:dialog|template)$/i.test(n.tagName) || n.getAttribute('aria-hidden') === 'true'
				)
		);
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	let prev = 0;
	for (const h of heads) {
		const level = Number(h.tagName[1]);
		if (prev && level > prev + 1 && !(prev === 1 && level === 3 && inComponent(h)))
			out.push({
				rule: 'zds/heading-order',
				level: 'warn',
				line: line(h),
				message: `Überschrift springt von h${prev} auf h${level}: „${h.text.replace(/\s+/g, ' ').trim().slice(0, 50)}“.`,
				suggestion: `h${prev + 1} nehmen (bei Bausteinen über headingLevel, zds component <slug>); die Größe kommt aus dem Baustein, nicht aus der Stufe.`
			});
		prev = level;
	}
	return out.slice(0, 5);
}

/**
 * Rahmen ohne title und Dialoge ohne Namen: Screenreader sagen nur „Rahmen“ bzw. „Dialog“.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @returns {import('./types.js').Finding[]}
 */
function framesAndDialogs(root, line) {
	const named = (/** @type {any} */ el) =>
		['title', 'aria-label', 'aria-labelledby'].some((a) => (el.getAttribute(a) ?? '').trim());
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const el of root.querySelectorAll('iframe')) {
		if (named(el)) continue;
		if (el.getAttribute('aria-hidden') === 'true' && el.getAttribute('tabindex') === '-1') continue;
		out.push({
			rule: 'zds/iframe-title',
			level: 'error',
			line: line(el),
			message: '<iframe> ohne title: Der Screenreader sagt nur „Rahmen“.',
			suggestion:
				'title setzen, das den Inhalt nennt, etwa title="Karte: Ergebnisse nach Wahlkreis" oder title="Video: Interview mit …".'
		});
	}
	for (const el of root.querySelectorAll('dialog, [role="dialog"], [role="alertdialog"]')) {
		if (named(el)) continue;
		out.push({
			rule: 'zds/dialog-name',
			level: 'error',
			line: line(el),
			message: `Dialog ohne Namen (<${el.tagName.toLowerCase()}> ohne aria-labelledby oder aria-label).`,
			suggestion:
				'aria-labelledby auf die Überschrift des Dialogs setzen (<h2 id="…">); das Modal aus zds render modal macht das selbst.'
		});
	}
	return out;
}

/** Füll- und Fremdinhalt: Name, Muster und was stattdessen hingehört. */
const FOREIGN_CONTENT = [
	{
		what: 'Blindtext',
		text: /\blorem ipsum\b/i,
		fix: 'Echten Text setzen; fehlt er noch, einen Platzhalter in eckigen Klammern ([Anriss]) und im Bericht als offen nennen.'
	},
	{
		what: 'Mustername',
		text: /\bMuster(?:mann|frau)\b/,
		fix: 'Echte oder vom Auftrag genannte Namen setzen; fehlen sie, einen Platzhalter in eckigen Klammern ([Name]).'
	},
	{
		what: 'Beispieladresse example.com',
		text: /\b(?:[\w-]+@)?(?:[\w-]+\.)*example\.(?:com|org|net)\b/i,
		attr: /\bexample\.(?:com|org|net)\b/i,
		fix: 'Echte Adresse eintragen (zeit.de-Pfad, Kontaktadresse aus dem Auftrag) oder einen Platzhalter in eckigen Klammern.'
	},
	{
		what: 'Arbeitsnotiz',
		text: /\b(?:TODO|FIXME|TBD)\b/,
		fix: 'Fertigen Text setzen; Offenes gehört in den Bericht, nicht auf die Seite.'
	},
	{
		what: 'Bild von einem Platzhalter-Dienst',
		attr: /\b(?:picsum\.photos|placehold\.(?:co|it|jp)|(?:via\.)?placeholder\.com|placekitten\.com|dummyimage\.com|loremflickr\.com|fakeimg\.pl|placeimg\.com)\b/i,
		media: true,
		fix: 'Eigenes Bild einsetzen (imageSrc); bis dahin den Bildplatzhalter aus zds render lassen, der lädt nichts von außen.'
	}
];
/** CSS-Baukästen vom CDN: setzen eigene Grundstile über das Designsystem. */
const CSS_FRAMEWORK_CDN =
	/cdn\.tailwindcss\.com|\/npm\/tailwindcss|unpkg\.com\/tailwindcss|tailwindcss@|bootstrap(?:\.min)?\.css|cdn\.jsdelivr\.net\/npm\/bootstrap@|bulma(?:\.min)?\.css/i;

/**
 * Füll- und Fremdinhalt: Blindtext, Musternamen, example.com, Arbeitsnotizen, Bilder von
 * Platzhalter-Diensten und CSS-Baukästen vom CDN. Je Art ein Befund an der ersten Stelle.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @returns {import('./types.js').Finding[]}
 */
function foreignContent(root, line) {
	const skip = (/** @type {any} */ el) =>
		/^(?:script|style|template|code|pre|kbd|samp)$/i.test(el.tagName) ||
		Boolean(ancestor(el, (n) => /^(?:script|style|template|code|pre|kbd|samp)$/i.test(n.tagName)));
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const kind of FOREIGN_CONTENT) {
		/** @type {{ el: any, sample: string }[]} */
		const hits = [];
		for (const el of root.querySelectorAll('*')) {
			if (skip(el)) continue;
			if (kind.text) {
				const own = el.childNodes
					.filter((/** @type {any} */ n) => n.nodeType === 3)
					.map((/** @type {any} */ n) => n.text)
					.join(' ');
				const m = kind.text.exec(own);
				if (m) {
					hits.push({ el, sample: m[0] });
					continue;
				}
			}
			if (kind.attr)
				for (const attr of kind.media
					? ['src', 'srcset', 'poster', 'style']
					: ['href', 'src', 'action', 'value', 'content']) {
					const value = el.getAttribute(attr) ?? '';
					const m = kind.attr.exec(value);
					if (m) {
						hits.push({ el, sample: m[0] });
						break;
					}
				}
		}
		if (kind.media)
			for (const el of root.querySelectorAll('style')) {
				const m = kind.attr?.exec(el.text);
				if (m) hits.push({ el, sample: m[0] });
			}
		if (!hits.length) continue;
		out.push({
			rule: 'zds/foreign-content',
			level: 'warn',
			line: line(hits[0].el),
			message: `${kind.what}: „${hits[0].sample}“${hits.length > 1 ? `, insgesamt ${hits.length}-mal` : ''}.`,
			suggestion: kind.fix
		});
	}
	const framework = root
		.querySelectorAll('script[src], link[href]')
		.find((/** @type {any} */ el) =>
			CSS_FRAMEWORK_CDN.test(el.getAttribute('src') ?? el.getAttribute('href') ?? '')
		);
	if (framework)
		out.push({
			rule: 'zds/foreign-content',
			level: 'warn',
			line: line(framework),
			message: `Fremder CSS-Baukasten geladen: ${framework.getAttribute('src') ?? framework.getAttribute('href')}.`,
			suggestion:
				'Entfernen: Er setzt eigene Grundstile über das Designsystem. Aufbau mit page, section, grid und stack (zds render …), Aussehen über die Bausteine und Tokens.'
		});
	return out;
}
