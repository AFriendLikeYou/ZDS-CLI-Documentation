// @ts-check
/**
 * Vorauswahl für den Vorschlags-Agenten (Co-Designer): Zu einem beschriebenen Element („Meldung
 * nach dem Speichern“, „Fragen und Antworten aufklappen“) die passenden Komponenten und Vorlagen
 * aus dem Katalog, ohne KI und reproduzierbar. Der Agent wählt nur unter diesen Treffern aus;
 * was hier nicht auftaucht, schlägt er nicht vor, sondern fragt nach.
 *
 * Bekannte Lücken stehen in der Redaktion als Satz „… dafür gibt es noch keine Komponente“.
 * Trifft die Anfrage so einen Satz, ist das Ergebnis „keine“, mit dem Satz als Beleg.
 *
 * Pur: Komponenten und Vorlagen werden hineingereicht (testbar ohne Registry).
 */
import { agentLinks, aliasesOf, editorialSections, linksOf, mdSections } from './markdown.js';

/**
 * Text in Wörter: klein, Umlaute angeglichen („Knöpfe“ trifft „Knopf“), Links nur als Text,
 * Bindestriche trennen („E-Mail-Feld“ → mail, feld).
 * @param {string} text
 */
const words = (text) =>
	String(text ?? '')
		.toLowerCase()
		.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
		.replace(/ä/g, 'a')
		.replace(/ö/g, 'o')
		.replace(/ü/g, 'u')
		.replace(/ß/g, 'ss')
		.split(/[^a-z0-9]+/)
		.filter(Boolean);

/** Füllwörter, die nichts über ein Element sagen (durch dieselbe Angleichung wie die Anfrage). */
const STOP = new Set(
	words(
		'der die das den dem des ein eine einer eines einem einen und oder mit ohne für von zu zum zur im in am an auf aus bei nach über unter vor wie als ist sind wird werden soll sollen kann können muss müssen nicht kein keine man es sie er wir ich du ihr dass damit wenn dann noch auch nur sehr mehr etwas etwa bis bzw ggf oben unten links rechts neben bitte zwei drei vier fünf sechs sieben acht neun zehn weitere weiteren weiterer the a an of for to with'
	)
);

/** Text für den Vergleich ganzer Wendungen: klein, ohne Satzzeichen, mit Leerzeichen an den Rändern. */
const phraseOf = (/** @type {string} */ t) =>
	` ${t
		.toLowerCase()
		.replace(/[^a-zäöüß0-9]+/g, ' ')
		.trim()} `;

/** Allgemeine Wörter: Sie kommen in vielen Texten vor und sagen allein wenig (zählen schwach). */
const GENERIC = new Set(
	words(
		'text liste element elemente seite bereich inhalt inhalte artikel bild bilder link links feld box thema leiste'
	)
);

/** Häufige deutsche Endungen, längste zuerst: „aufklappbarer“ → „aufklapp“, „Meldungen“ → „meld“. */
const SUFFIXES = [
	'barer',
	'baren',
	'bare',
	'ungen',
	'ung',
	'bar',
	'ern',
	'er',
	'en',
	'es',
	'em',
	'e',
	'n',
	's'
];

const PARTICIPLE = new Set(['ende', 'enden', 'ender', 'endes']);

/**
 * Wörter eines Textes, angeglichen und auf den Stamm gebracht: für Vergleiche ganzer Wörter
 * („Anmeldung“ ist nicht „Meldung“).
 * @param {string} text
 */
export const stemsOf = (text) => words(text).map(stem);

/** @param {string} w */
function stem(w) {
	for (const s of SUFFIXES)
		if (w.endsWith(s) && w.length - s.length >= 4) return w.slice(0, -s.length);
	return w;
}

/** Abstand nach Levenshtein, früh abgebrochen ab `max + 1`. @param {string} a @param {string} b @param {number} max */
function distance(a, b, max) {
	if (Math.abs(a.length - b.length) > max) return max + 1;
	let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		const cur = [i];
		for (let j = 1; j <= b.length; j++)
			cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
		if (Math.min(...cur) > max) return max + 1;
		prev = cur;
	}
	return prev[b.length];
}

/** Begriffe der Anfrage: ohne Füllwörter, ab drei Buchstaben, ohne Doppelte. @param {string} text */
export const queryTerms = (text) => [
	...new Set(words(text).filter((w) => w.length >= 3 && !STOP.has(w)))
];

/**
 * Wie gut trifft der Begriff ein Wort im Text? 1 für gleiches Wort oder gleichen Stamm. Weniger
 * für Zusammensetzungen, wie im Deutschen häufig: 0,8, wenn das Grundwort hinten steht
 * („Meldung“ trifft „Rückmeldung“), 0,6, wenn ein langer Stamm innen oder vorn steht
 * („speichern“ trifft „gespeichert“, „Knopf“ trifft „Knopfgruppe“), 0,5 für Tippfehler bei langen
 * Wörtern (nur mit `typos`; ein Buchstabe daneben zählt voll) und für ein gemeinsames langes Grundwort trotz Fugen-s
 * („Fortschrittsanzeige“ und „Schrittanzeige“). 0 heißt kein Treffer.
 * @param {string} term
 * @param {string[]} textWords
 * @param {boolean} [typos]
 */
function grade(term, textWords, typos = false) {
	// Dieselbe Wortliste (Name, Zweck … eines Bausteins, siehe prepared) wird je Anfrage und je Teil
	// wieder gefragt: je Liste und Begriff einmal rechnen.
	let known = GRADES.get(textWords);
	if (!known) GRADES.set(textWords, (known = new Map()));
	const key = typos ? `${term}|t` : term;
	let g = known.get(key);
	if (g === undefined) known.set(key, (g = gradeOf(term, textWords, typos)));
	return g;
}

/** @type {WeakMap<string[], Map<string, number>>} */
const GRADES = new WeakMap();

/** @param {string} term @param {string[]} textWords @param {boolean} typos */
function gradeOf(term, textWords, typos) {
	const s = stem(term);
	// Weibliche Form: „Autorin“ und „Autorinnen“ sind Autoren.
	const male = term.length >= 7 ? term.replace(/(?:innen|in)$/, '') : term;
	let best = 0;
	for (const w of textWords) {
		if (w === term || w === s || stem(w) === s || (male !== term && w === male)) return 1;
		// Das Bestimmungswort davor braucht drei Buchstaben: „Rückmeldung“ ist eine Meldung,
		// „Anmeldung“ nicht (an- ist eine Vorsilbe).
		// „Ende“ als Grundwort ist meist die Endung eines Partizips („weiterführende“).
		if (
			w.length >= 4 &&
			term.length >= 4 &&
			!(PARTICIPLE.has(w) && term.endsWith(w)) &&
			((w.endsWith(term) && w.length - term.length >= 3) ||
				(term.endsWith(w) && term.length - w.length >= 3) ||
				// Mehrzahl oder Fall: „Anzeigenamen“ endet auf „Name“, wenn das n fehlt.
				(term.replace(/(?:n|s)$/, '').endsWith(w) && term.length - w.length >= 4))
		)
			best = Math.max(best, 0.8);
		else if ((s.length >= 6 && w.includes(s)) || (s.length >= 5 && w.startsWith(s)))
			best = Math.max(best, 0.6);
		else if (typos && term.length >= 6 && w.length >= 6) {
			// Ein Buchstabe daneben ist dasselbe Wort („Akordeon“), zwei nur bei langen Wörtern.
			const d = distance(term, w, 2);
			if (d <= 1) return 1;
			if (d === 2 && term.length >= 8) best = Math.max(best, 0.6);
		}
		if (best < 0.5 && commonTail(stem(w), s) >= 7) best = 0.5;
	}
	return best;
}

/**
 * Länge des gemeinsamen Endes zweier Wörter; ein Fugen-s auf einer Seite wird einmal übersprungen
 * („fortschritts|anzeig“ und „schritt|anzeig“ teilen „schrittanzeig“).
 * @param {string} a @param {string} b
 */
function commonTail(a, b) {
	let i = a.length - 1;
	let j = b.length - 1;
	let n = 0;
	let skipped = false;
	while (i >= 0 && j >= 0) {
		if (a[i] === b[j]) {
			i--;
			j--;
			n++;
		} else if (!skipped && n >= 4 && a[i] === 's') {
			i--;
			skipped = true;
		} else if (!skipped && n >= 4 && b[j] === 's') {
			j--;
			skipped = true;
		} else break;
	}
	return n;
}

/** @param {string} term @param {string[]} textWords @param {boolean} [typos] */
const hits = (term, textWords, typos = false) => grade(term, textWords, typos) > 0;

/** Ein Begriff, der allein wenig sagt (auch in gebeugter Form: „Artikels“). @param {string} t */
export const generic = (t) => GENERIC.has(t) || GENERIC.has(stem(t));

/** Zeilen eines Textes ohne Aufzählungszeichen. @param {string} text */
const lines = (text) =>
	text
		.split('\n')
		.map((l) => l.replace(/^[-*]\s*/, '').trim())
		.filter(Boolean);

/** Zeilen, die einen aussagekräftigen Begriff enthalten (als Begründung). */
function matchingLines(/** @type {string} */ text, /** @type {string[]} */ terms) {
	return lines(text)
		.filter((l) => terms.some((t) => !generic(t) && hits(t, words(l))))
		.map(agentLinks);
}

/**
 * Gewichte für die Suche je Teil einer Seite (build), fest und an evals/build-cases.json gemessen.
 * Bausteine der Start-Vorlage zählen mehr, fremde weniger: leicht (×1,2 / ×0,8), wenn die Vorlage
 * den Teil nicht beschreibt, deutlich (×1,5 / ×0,3), wenn sie ihn beschreibt (die Ressortseite hat
 * einen „Aufmacher“: Er ist ihr Teaser, nicht der Artikelkopf). Formular-Bausteine ohne
 * Formular-Bezug ×0,4. Bestimmungswörter vor einem Bindestrich („Podcasts-Karussell“ ist ein
 * Karussell) ×0,4, Wörter hinter der ersten Präposition („Karussell mit Folgen“) ×0,5. Wörter aus
 * dem Kopf der Idee stützen mit einem Viertel. Im Zusammenhang einer Seite verweist „Wann nicht“
 * nur weg, wenn die Anfrage mehr sagt als den Namen des Bausteins, und eine bekannte Lücke schlägt
 * einen Baustein der Vorlage nur, wenn sie besser trifft, nicht gleich gut.
 *
 * Ein Teil wird einmal gelesen und zweimal gewertet: mit dem Gewicht der Seite (score) und ohne
 * (plain). Ist er ohne die Seite eindeutig oder sicherer, gewinnt dieser Baustein; die Seite ordnet,
 * sie überstimmt keinen Namen. Bis 30.11.2026 waren das drei Durchläufe mit Nachkorrekturen in
 * build-parts.js; gemessen an evals/build-cases.json und evals/build-holdout.json trifft ein
 * Durchlauf gleich gut (Start 92/92, Teile 68/74, zurückgehalten 25/30).
 */
const CONTEXT = { in: 1.2, out: 0.8, describedIn: 1.5, describedOut: 0.3 };
const FORMLESS = 0.4;
const MODIFIER_WORD = 0.4;
const TAIL_WORD = 0.5;
const PART_TAIL = new Set(
	words('mit für zum zur zu von vom aus nach über als im in am an auf bei ohne der des')
);
const CONTEXT_TERM = 0.25;
const QUOTED_WORD = 0.3;
const TOPIC_WORD = 0.3;
const ARTICLE_ONLY = 0.4;
const HEAD_NAME = 1.3;
const WHEN_NOT = 0.8;

/**
 * Ist ein Treffer sicher genug für „eindeutig“ und „hoch“? Ein Wort allein reicht nur, wenn es
 * der Name oder ein anderer Name ist (gleiches Wort oder gleicher Stamm, kein Tippfehler):
 * „Wetter“ trifft „weiter“ im Artikel-Fuß nur über einen Buchstaben daneben (Gutachten 30.11.).
 * Sonst müssen mindestens zwei aussagekräftige Wörter in Name, Zweck oder „Wann verwenden“ treffen.
 * @param {string[]} telling  aussagekräftige Wörter der Anfrage
 * @param {string[]} names  Name und andere Namen, in Wörtern
 * @param {(t: string) => boolean} strong  trifft das Wort Name, Zweck oder „Wann verwenden“?
 */
const surely = (telling, names, strong) =>
	telling.some((t) => grade(t, names, t.length >= SURE_TYPO) === 1) ||
	telling.filter(strong).length >= 2;

/** Ab dieser Länge gilt ein Buchstabe daneben noch als der Name („Akordeon“); kürzer nicht („Wetter“). */
const SURE_TYPO = 7;

/**
 * Nennt die Anfrage einen zusammengesetzten Namen in zwei Wörtern? „Liste von Autoren“ ist die
 * „Autorenliste“, „Liste der Autoren“ auch; Fugen-s und -n sind erlaubt.
 * @param {string} name  ein Name, ein Wort @param {string[]} terms  Begriffe der Anfrage
 */
function compoundOf(name, terms) {
	const [w, ...more] = words(name);
	if (!w || more.length || w.length < 8) return false;
	return terms.some((x) =>
		terms.some(
			(y) =>
				x !== y &&
				w.startsWith(x) &&
				['', 's', 'n'].some((fuge) => w === `${x}${fuge}${y}` || w === `${x}${fuge}${stem(y)}`)
		)
	);
}

/**
 * Gibt es den Baustein je Seite nur einmal (Regel …/one: Seitenkopf, Autorenkopf)? Eine Anzahl ab
 * zwei („zwölf Folgen“) meint ihn nie.
 * @param {import('./types.js').ComponentDef} def
 */
const onlyOnce = (def) => (def.rules ?? []).some((r) => /\/one(?:-h1)?$/.test(r.id));

/** Nennt der Teil das Auswahlmenü beim Namen („Dropdown“, „Land auswählen“, „Auswahl Sortieren“)? @param {string} part */
const namesMenu = (part) =>
	/dropdown|auswahlmen(?:ü|ue)|ausw(?:ä|ae)hlen/i.test(part) ||
	(/(?:^|\s)auswahl(?:\s|$)/i.test(part) && part.trim().split(/\s+/).length <= 3);

/** Sätze, mit denen die Redaktion eine fehlende Komponente benennt. */
const KNOWN_GAP = /dafür gibt es (noch )?keine (eigene )?komponente|nicht teil des pakets/i;

/**
 * @typedef {{ def: import('./types.js').ComponentDef, md: string }} Entry
 * @typedef {{ name: string, title: string, description: string, uses: string[], keywords?: string[], kind?: string }} Template
 * @typedef {{
 *   kind: 'component' | 'template' | 'block',
 *   slug: string,
 *   name: string,
 *   status: string,
 *   score: number,
 *   confidence: 'hoch' | 'mittel' | 'niedrig',
 *   matched: string[],
 *   reasons: string[],
 *   cautions: string[],
 *   quality?: number,
 *   raw?: number,
 *   factor?: number,
 *   phrase?: boolean,
 *   sure?: boolean,
 *   exact?: boolean,
 *   headInName?: boolean,
 *   plain?: number,
 *   page?: number
 * }} Candidate  quality, raw, factor, phrase und sure nur intern: Güte der Treffer in Name, Zweck
 *   und „Wann verwenden“; Punkte ohne den Faktor der Vorlage; der Faktor selbst; ein mehrteiliger
 *   Name steht wörtlich in der Anfrage; sicher genug für „eindeutig“ (siehe surely)
 * @typedef {{ uses?: string[], common?: string[], describes?: string, form?: boolean, terms?: string[], topic?: string[], many?: boolean, self?: string, everyWord?: boolean }} PartContext
 *   many: der Teil nennt eine Anzahl ab zwei; self: Name der Start-Vorlage, die nie selbst ein Teil ist;
 *   everyWord: auch Wörter für Größe und Neuheit zählen (zweiter Versuch, wenn sonst nichts trifft)
 *   uses: Bausteine der Start-Vorlage; common: Bausteine fast jeder Seite (Seitenkopf, Fuß …), die
 *   nichts über die Vorlage sagen und neutral zählen; describes: ihre Beschreibung; form:
 *   Formular-Bezug; terms: Wörter aus dem Kopf der Idee; topic: ihr Kern, das Thema der Seite
 * @typedef {{ source: string, text: string }} KnownGap
 * @typedef {{
 *   query: string,
 *   terms: string[],
 *   result: 'eindeutig' | 'unsicher' | 'mehrere' | 'keine',
 *   candidates: Candidate[],
 *   knownGaps: KnownGap[],
 *   next: string
 * }} Suggestion
 */

/**
 * Was die Vorauswahl von einem Baustein liest, in Wörtern: einmal je Baustein statt je Anfrage. Die
 * Wortlisten bleiben dieselben Objekte, damit grade seine Treffer je Liste behalten kann.
 * @param {Entry} entry
 */
function prepared(entry) {
	const known = PREPARED.get(entry.def);
	if (known) return known;
	const { def, md } = entry;
	const { decide } = editorialSections(md);
	const when = decide.find((s) => s.title === 'Wann verwenden')?.text ?? '';
	const whenNot = decide.find((s) => s.title === 'Wann nicht')?.text ?? '';
	const aliases = aliasesOf(md);
	const names = words([def.slug, def.name, ...aliases].join(' '));
	const made = {
		when,
		whenNot,
		aliases,
		names,
		fields: [
			{ weight: 30, words: names, typos: true },
			{ weight: 10, words: words(def.summary), typos: false },
			{ weight: 7, words: words(when), typos: false },
			{ weight: 4, words: words(def.category), typos: false },
			{
				weight: 4,
				typos: false,
				words: words(
					Object.entries(def.props)
						.flatMap(([key, p]) => [
							key,
							p.description ?? '',
							...(p.type === 'enum'
								? Object.entries(p.options).flatMap(([k, o]) => [k, o.label ?? ''])
								: [])
						])
						.join(' ')
				)
			}
		],
		whenLines: lines(when).filter((l) => !l.startsWith('#')),
		// Bekannte Lücken aus der Redaktion. Die Wörter des Lücken-Satzes selbst („nicht Teil des
		// Pakets“) sagen nichts über den Fall.
		gapLines: mdSections(md)
			.flatMap((s) => lines(s.text))
			.filter((line) => KNOWN_GAP.test(line))
			.map((line) => ({
				text: agentLinks(line),
				words: words(line.replace(KNOWN_GAP, ' ').split(/:|;/)[0])
			})),
		// Sätze in „Wann nicht“, die auf eine andere Komponente zeigen.
		redirectLines: whenNot
			.split('\n')
			.map((raw) => ({
				words: words(raw),
				links: linksOf(raw).filter((slug) => slug !== def.slug),
				text: `${def.name}: ${agentLinks(raw.replace(/^[-*]\s*/, '').trim())}`
			}))
			.filter((line) => line.links.length)
	};
	PREPARED.set(entry.def, made);
	return made;
}

/** @type {WeakMap<object, ReturnType<typeof prepared>>} */
const PREPARED = new WeakMap();

/**
 * Mit `context` (aus build) wird je Teil einer Seite gesucht: Bausteine, die die Start-Vorlage
 * enthält, zählen mehr, fremde weniger, und in ihren Blocks tragen auch allgemeine Wörter („vier
 * Artikel“ auf einer Übersicht sind Teaser untereinander). Ohne Formular-Bezug sind Wörter wie Name oder Datum Inhalt,
 * kein Eingabefeld: Formular-Bausteine zählen dann weniger. `terms` sind Wörter aus dem Kopf der
 * Idee, die einen schon getroffenen Kandidaten schwach stützen.
 * @param {string} text  Beschreibung des Elements oder der Aufgabe
 * @param {Entry[]} entries
 * @param {Template[]} templates
 * Mit `focus` (ohne Seitenbezug) gelten nur Thema und Kopfwort des Teils wie mit `context`.
 * @param {{ limit?: number, context?: PartContext, focus?: { topic?: string[], common?: string[], uses?: string[] } }} [opts]
 * @returns {Suggestion}
 */
export function suggestFor(text, entries, templates, { limit = 3, context, focus } = {}) {
	const part = context ?? focus;
	// Im Zusammenhang einer Seite sagen Menge, Lage und Größe („langem“, „oben“) nichts.
	const terms = queryTerms(text).filter(
		(t) => !context || !RANK_STOP.has(t) || (context.everyWord && SIZE_WORD.has(t))
	);
	const strongTerms = terms.filter((t) => !generic(t));
	const uses = context?.uses?.length ? new Set(context.uses) : null;
	const contextTerms = (context?.terms ?? []).filter((t) => !terms.includes(t) && !generic(t));
	/** Faktor der Vorlage: Was sie enthält, steht vorn; was sie nicht kennt, hinten. */
	const common = new Set(part?.common ?? []);
	const fitsPage = (/** @type {boolean} */ inside, /** @type {string} */ slug = '') =>
		uses && !common.has(slug)
			? described
				? inside
					? CONTEXT.describedIn
					: CONTEXT.describedOut
				: inside
					? CONTEXT.in
					: CONTEXT.out
			: 1;
	// Bestimmungswörter: „Podcasts-Karussell“ ist ein Karussell, „Podcasts“ sagt nur, welches.
	// Ist das Grundwort allgemein („Teilen-Leiste“), sagt das Bestimmungswort, was gemeint ist.
	const modifiers = context
		? new Set(
				[...String(text).matchAll(/([A-Za-zÄÖÜäöüß]+)-([A-Za-zÄÖÜäöüß]+)/g)]
					.filter((m) => !generic(words(m[2])[0] ?? ''))
					.flatMap((m) => words(m[1]))
			)
		: new Set();
	// Kopf des Teils: Was nach „mit“, „für“, „zum“ … kommt, bestimmt nur näher („Karussell mit
	// Folgen“ ist ein Karussell).
	const tail = new Set();
	if (context) {
		const all = words(text);
		const at = all.findIndex((w, i) => i > 0 && PART_TAIL.has(w));
		if (at > 0 && all.slice(0, at).some((w) => strongTerms.includes(w)))
			for (const w of all.slice(at)) if (!all.slice(0, at).includes(w)) tail.add(w);
	}
	// In Klammern steht, was der Teil enthält („Abo (Name, Preis)“), nicht, was er ist.
	if (context)
		for (const m of String(text).matchAll(/\(([^)]*)\)/g)) for (const w of words(m[1])) tail.add(w);
	// Angeführtes ist Inhalt, Beschriftung oder Name („Knopf ‚Abo ändern‘“, „Umschalter ‚Alle / Quiz‘“),
	// kein Hinweis auf den Baustein. Es zählt nur, wenn außer ihm nichts dasteht.
	const quotedWords = new Set(
		[...String(text).matchAll(/[„‚»"]([^“‘«"]*)[“‘«"]/g)].flatMap((m) => words(m[1]))
	);
	const outside = new Set(words(String(text).replace(/[„‚»"][^“‘«"]*[“‘«"]/g, ' ')));
	const quoted = new Set(
		strongTerms.some((t) => !quotedWords.has(t) || outside.has(t))
			? [...quotedWords].filter((w) => !outside.has(w))
			: []
	);
	// Das Thema der Seite (Kern des Kopfs der Idee: „Abo“ in „Seite ‚Abo verwalten‘“) steht in vielen
	// Teilen und sagt dort nicht, welcher Baustein gemeint ist.
	const topic = new Set((part?.topic ?? []).filter((t) => terms.includes(t)));
	const lead = (/** @type {string} */ t) =>
		(modifiers.has(t) ? MODIFIER_WORD : 1) *
		(tail.has(t) ? TAIL_WORD : 1) *
		(quoted.has(t) ? QUOTED_WORD : 1) *
		(topic.has(t) ? TOPIC_WORD : 1);
	// Kopfwort des Teils: was vor „mit“, „für“ …, vor einer Klammer oder einer Anführung steht. Eine
	// Komponente muss im Zusammenhang einer Seite eines davon treffen („Hinweis, dass das Abo endet“
	// ist ein Hinweis, keine Newsletter-Anmeldung), und überhaupt ein aussagekräftiges Wort außerhalb
	// von Thema und Anführung.
	const own = strongTerms.filter((t) => !quoted.has(t) && !topic.has(t));
	const headText = String(text).split(
		/\s(?:mit|für|zum|zur|zu|von|vom|aus|nach|über|als|im|in|am|an|auf|bei|ohne|der|des)\s|[(„‚»"]/i
	)[0];
	// Verben einer Änderung („Füge … hinzu“) sind kein Kopfwort.
	const verbs = new Set(
		words((String(text).match(new RegExp(EDIT_VERB.source, 'gi')) ?? []).join(' '))
	);
	const headOwn = part ? own.filter((t) => words(headText).includes(t) && !verbs.has(t)) : [];
	// Hauptwörter des Teils (groß geschrieben, nicht allgemein): „Liste der letzten Rechnungen“ nennt
	// Rechnungen. Ein Block muss im Zusammenhang einer Seite eins davon treffen, nicht nur „Liste“.
	const nouns = part
		? [...new Set(String(text).match(/(?<![A-Za-zÄÖÜäöüß])[A-ZÄÖÜ][a-zäöüß]+/g) ?? [])]
				.flatMap((w) => words(w))
				.filter((w) => own.includes(w))
		: [];
	// Beschreibt die Vorlage den Teil? Gefragt wird mit dem Kopf des Teils; allgemeine Wörter nur,
	// wenn er sonst nichts sagt („vier Artikel“).
	const describedWords = words(context?.describes ?? '');
	const asked = strongTerms.filter((t) => lead(t) === 1);
	const described = (asked.length ? asked : terms).some((t) => grade(t, describedWords) >= 0.8);
	/** @type {Map<string, Candidate>} */
	const found = new Map();
	/** Hinweise aus „Wann nicht“: Diese Komponente verweist für den Fall auf eine andere. */
	/** @type {Map<string, string[]>} */
	const redirects = new Map();
	/** Woher die Verweise kommen: Ziel → Komponenten, deren „Wann nicht“ dorthin zeigt. */
	/** @type {Map<string, string[]>} */
	const redirectFrom = new Map();
	/** @type {(KnownGap & { score: number })[]} */
	const gaps = [];

	for (const { def, md } of entries) {
		// Test-Komponenten zeigen nur den Aufbau; sie sind keine Lösung.
		if (def.status === 'test') continue;
		// Im Bausatz steht eine Lücke als Ergebnis „keine“; der Gap Marker ist dann das Werkzeug, kein Teil.
		if (part && def.slug === 'gap-marker') continue;
		if (context?.many && (onlyOnce(def) || (!context.form && def.category === 'Formular')))
			continue;
		const { when, whenNot, names, aliases, fields, whenLines, gapLines, redirectLines } = prepared({
			def,
			md
		});
		const inside = Boolean(uses?.has(def.slug)) && !common.has(def.slug);
		// Nur für Artikel gedacht („Wann verwenden“ nennt in jeder Zeile den Artikel): auf einer
		// anderen Seite schwächer.
		const articleOnly =
			Boolean(part?.uses) &&
			!(part?.uses ?? []).includes('article') &&
			whenLines.length > 0 &&
			!(part?.uses ?? []).includes(def.slug) &&
			whenLines.every((l) => /\b(?:im|eines|einem)\s+(?:text\s+eines\s+)?artikels?\b/i.test(l));
		const telling = strongTerms;
		// Je Eintrag und Wort einmal rechnen: matched, covered, raw und support fragen dasselbe Wort.
		/** @type {Map<string, number>} */
		const weights = new Map();
		const weightOf = (/** @type {string} */ t) => {
			let w = weights.get(t);
			if (w === undefined) {
				w =
					lead(t) *
					Math.min(
						generic(t) ? 5 : Infinity,
						Math.max(0, ...fields.map((f) => f.weight * grade(t, f.words, f.typos)))
					);
				weights.set(t, w);
			}
			return w;
		};
		const matched = terms.filter((t) => weightOf(t) > 0);
		// Wer mehr aussagekräftige Wörter der Anfrage abdeckt, steht weiter oben: Bei „Meldung nach
		// dem Speichern“ schlägt die Meldung, die beides trifft, das Lesezeichen, das nur „Speichern“ trifft.
		// Gewichtet: Ein getroffenes Wort aus dem Kopf des Teils zählt mehr als eins dahinter.
		const covered = telling.filter((t) => weightOf(t) > 0).reduce((n, t) => n + lead(t), 0);
		const total = telling.reduce((n, t) => n + lead(t), 0);
		const coverage = total ? covered / total : 1;
		// Ein mehrteiliger anderer Name („Mehr zum Thema“), der wörtlich in der Anfrage steht, ist ein
		// starker Treffer, auch wenn seine Wörter einzeln Füllwörter oder allgemein sind.
		const literalName = aliases.some(
			(a) => /\s/.test(a.trim()) && phraseOf(text).includes(phraseOf(a))
		);
		const phrase = literalName || aliases.some((a) => compoundOf(a, terms));
		const raw =
			Math.round(terms.reduce((sum, t) => sum + weightOf(t), 0) * (0.5 + coverage / 2)) +
			(phrase ? 30 : 0);
		const formless = Boolean(context) && !context?.form && def.category === 'Formular';
		const support = raw ? contextTerms.reduce((sum, t) => sum + weightOf(t), 0) * CONTEXT_TERM : 0;
		const page = fitsPage(inside, def.slug);
		const factor = page * (formless ? FORMLESS : 1) * (articleOnly ? ARTICLE_ONLY : 1);
		const score = Math.round((raw + support) * factor);
		// Güte des besten Treffers je Wort in Name, Zweck oder „Wann verwenden“. Nur solche Treffer
		// machen eine Komponente zum Kandidaten.
		const quality =
			telling.reduce(
				(sum, t) => sum + Math.max(0, ...fields.slice(0, 3).map((f) => grade(t, f.words, f.typos))),
				0
			) + (phrase ? 1 : 0);

		// Bekannte Lücken aus der Redaktion: wie gut trifft die Anfrage den Satz?
		for (const gap of gapLines) {
			// Gewichtet wie die Bausteine: Trifft der Lücken-Satz nur das Bestimmungswort („Entfernen-Knopf“
			// und „entfernbare Filter“), schlägt er den Baustein nicht, den das Grundwort nennt.
			const gapScore = strongTerms.reduce((sum, t) => sum + lead(t) * grade(t, gap.words), 0);
			if (gapScore) gaps.push({ source: def.slug, text: gap.text, score: gapScore });
		}

		// Ein Satz in „Wann nicht“, der auf eine andere Komponente zeigt, ist ein Fingerzeig dorthin.
		for (const line of redirectLines)
			if (strongTerms.some((t) => hits(t, line.words) && !(context && grade(t, names, true) === 1)))
				for (const slug of line.links) {
					redirectFrom.set(slug, [...(redirectFrom.get(slug) ?? []), def.slug]);
					redirects.set(slug, [...(redirects.get(slug) ?? []), line.text]);
				}
		if (!score || !quality) continue;
		const strong = (/** @type {string} */ t) =>
			Math.max(0, ...fields.slice(0, 3).map((f) => grade(t, f.words, f.typos))) >= 0.5;
		// Beschreibt die Vorlage den Teil und enthält sie die Komponente, reicht ein allgemeines Wort
		// („Liste der Episoden“ auf der Podcast-Serie sind ihre Teaser).
		const vouched = described && inside;
		// Steht ein mehrteiliger Name wörtlich da („Kasten Mehr zum Thema“), ist der Baustein genannt,
		// auch wenn das Kopfwort („Kasten“) ihn nicht trifft. Ein zusammengesetzter Name aus zwei
		// Wörtern des Teils („Box mit den Themen“ für Themenbox) reicht dafür nicht.
		const named = Boolean(context) && literalName;
		if (part && !vouched && !named && own.length && !own.some((t) => weightOf(t) > 0)) continue;
		if (headOwn.length && !named && !headOwn.some(strong)) continue;
		// Bausteine des Seitenrahmens (Kopf, Fuß …) nur beim ganzen Namen: Eine „Zeile“ ist keine
		// „Kopfzeile“, und Kopf und Fuß stecken ohnehin in jeder Vorlage.
		if (part && FRAME.includes(def.slug) && !own.every((t) => grade(t, names, true) === 1))
			continue;
		// Trifft das Kopfwort den Namen („Hinweis“ ist ein anderer Name der Notice Box), steht die
		// Komponente vor einer, deren Zweck das Wort nur erwähnt („Hinweis auf einen Newsletter“).
		const headInName = headOwn.some((t) => grade(t, names, true) >= 0.8);
		const boost = headInName && own.length > headOwn.length ? HEAD_NAME : 1;
		// Nennt die Anfrage genau den Namen oder einen anderen Namen der Komponente („Seitenkopf“), kann kein
		// Lücken-Satz einer anderen Komponente sie verdrängen, der das Wort nur erwähnt.
		const exact = [def.slug, def.name, ...aliases].some(
			(a) => phraseOf(a).trim() === phraseOf(text).trim()
		);
		found.set(def.slug, {
			exact,
			phrase,
			sure: exact || phrase || surely(telling, names, strong),
			headInName,
			kind: 'component',
			slug: def.slug,
			name: def.name,
			status: def.status,
			score: Math.round(score * boost),
			// Ohne das Gewicht der Seite; ein wörtlich genannter Baustein auch ohne jede Abwertung.
			plain: named
				? raw + Math.round(support)
				: Math.round(Math.round(((raw + support) * factor) / page) * boost),
			page,
			raw,
			factor: factor * boost,
			quality,
			confidence: 'niedrig',
			matched,
			reasons: [def.summary, ...matchingLines(when, terms)].slice(0, 3),
			cautions: matchingLines(whenNot, terms).slice(0, 2)
		});
	}

	// Verweise stärken nur Kandidaten, die selbst getroffen wurden; allein machen sie keinen.
	for (const [slug, refs] of redirects) {
		const c = found.get(slug);
		if (!c) continue;
		c.score += Math.round(8 * (c.factor ?? 1));
		c.plain = (c.plain ?? 0) + Math.round((8 * (c.factor ?? 1)) / (c.page ?? 1));
		c.reasons = [...c.reasons, ...refs.map((l) => `Verweis aus „Wann nicht“: ${l}`)].slice(0, 4);
		// Und gegen die Komponente, die selbst wegverweist: Ihr „Wann nicht“ trifft den Fall.
		if (part)
			for (const from of new Set(redirectFrom.get(slug) ?? [])) {
				const source = found.get(from);
				if (source) {
					source.score = Math.round(source.score * WHEN_NOT);
					source.plain = Math.round((source.plain ?? 0) * WHEN_NOT);
				}
			}
	}

	for (const t of templates) {
		// Ein Teil ist nie die Seite selbst (siehe PartContext.self).
		if (context?.self && t.name === context.self) continue;
		// Schlüsselwörter zählen wie der Name: Sie sind die Wörter, die man tippt, bevor man den Namen kennt.
		// Im Zusammenhang einer Seite zählt eine Wendung („meistgelesene Artikel“) als Ganzes; ihre
		// Wörter einzeln nur wie die Beschreibung, sonst wäre jeder „Artikel“ eine Rangliste.
		const phrases = context ? (t.keywords ?? []).filter((k) => /\s/.test(k)) : [];
		const single = (t.keywords ?? []).filter((k) => !phrases.includes(k));
		const head = words(`${t.name} ${t.title} ${single.join(' ')}`);
		const body = words(`${t.description} ${phrases.join(' ')}`);
		const phraseHit = phrases.some((k) => phraseOf(text).includes(phraseOf(k)));
		// Ein Block gehört zur Vorlage, wenn er nur aus ihren Bausteinen besteht. Dort tragen auch
		// allgemeine Wörter: „vier Artikel“ auf einer Übersicht sind Teaser untereinander.
		const inside = Boolean(uses) && t.uses.every((u) => uses?.has(u));
		const telling = inside ? terms : strongTerms;
		const best = (/** @type {string} */ term) =>
			Math.max(grade(term, head, true), grade(term, body));
		const weight = (/** @type {string} */ term) =>
			lead(term) * Math.max(30 * grade(term, head, true), 10 * grade(term, body));
		const matched = telling.filter((term) => best(term) > 0);
		if (!matched.length) continue;
		if (
			t.kind === 'block' &&
			!(described && inside) &&
			nouns.length &&
			!nouns.some((n) => best(n) >= 0.5)
		)
			continue;
		const coverage =
			matched.reduce((n, t) => n + lead(t), 0) / telling.reduce((n, t) => n + lead(t), 0);
		const raw =
			Math.round(telling.reduce((sum, term) => sum + weight(term), 0) * (0.5 + coverage / 2)) +
			(phraseHit ? 30 : 0);
		const support = contextTerms.reduce((sum, term) => sum + weight(term), 0) * CONTEXT_TERM;
		const score = Math.round((raw + support) * fitsPage(inside));
		found.set(`template:${t.name}`, {
			plain: Math.round(raw + support),
			kind: t.kind === 'block' ? 'block' : 'template',
			slug: t.name,
			name: t.title,
			status: 'template',
			score,
			raw,
			quality: telling.reduce((sum, term) => sum + best(term), 0),
			phrase: phraseHit,
			sure: phraseHit || surely(strongTerms, head, (term) => best(term) >= 0.5),
			confidence: 'niedrig',
			matched,
			reasons: [t.description, `Besteht aus: ${t.uses.join(', ')}`],
			cautions: []
		});
	}

	// Nur, wer mindestens halb so gut trifft wie der Beste, bleibt im Rennen: Bei einem klaren
	// Treffer stehen keine Mitläufer daneben.
	// Die Schwelle gilt für den Treffer selbst (raw), nicht für den Faktor der Vorlage: Ein Hinweis,
	// den die Vorlage nicht kennt, bleibt Kandidat, steht aber hinter ihren eigenen Bausteinen.
	// Eine Auswahl, die mit „Alle“ beginnt („Alle / Politik / Wissen“), filtert eine Liste: Das sind
	// die Filter Chips, nicht die Button Group (die schaltet Ansichten um). Runde 2 und 3: Der Bausatz
	// nannte dafür die Button Group, obwohl deren „Wann nicht“ genau diesen Fall ausschließt.
	if (/(?:^|[\s„"‚'»(])alle\b\s*(?:\(\d+\)\s*)?[/|,]/i.test(String(text))) {
		const chips = found.get('filter-chips');
		const group = found.get('button-group');
		if (group) {
			group.score *= 0.4;
			group.plain = (group.plain ?? 0) * 0.4;
			group.cautions.push('Zum Filtern einer Liste nach Kategorien: Filter Chips.');
		}
		const best = Math.max(0, ...[...found.values()].map((c) => c.score));
		const bestPlain = Math.max(0, ...[...found.values()].map((c) => c.plain ?? 0));
		if (chips) {
			chips.score = Math.max(chips.score * 1.5, best + 1, 30);
			chips.plain = Math.max((chips.plain ?? 0) * 1.5, bestPlain + 1, 30);
		} else {
			// Die Wörter der Auswahl selbst („Politik“, „Wissen“) treffen sonst Ressort-Vorlagen.
			const entry = [...entries].find((e) => e.def.slug === 'filter-chips');
			if (entry)
				found.set('filter-chips', {
					exact: false,
					headInName: false,
					kind: 'component',
					slug: entry.def.slug,
					name: entry.def.name,
					status: entry.def.status,
					score: Math.max(best + 1, 30),
					plain: Math.max(bestPlain + 1, 30),
					raw: 30,
					factor: 1,
					quality: 1,
					confidence: 'niedrig',
					matched: ['alle'],
					sure: true,
					reasons: [entry.def.summary],
					cautions: []
				});
		}
	}
	const bestGap = gaps.sort((a, b) => b.score - a.score)[0];
	/**
	 * Rangfolge und Ergebnis für eine Wertung: mit dem Gewicht der Seite (score) oder ohne (plain).
	 * @param {(c: Candidate) => number} scoreOf
	 */
	const judge = (scoreOf) => {
		const all = [...found.values()]
			.map((c) => ({ ...c, score: scoreOf(c) }))
			.sort((a, b) => b.score - a.score);
		const top = all[0]?.score ?? 0;
		const near = all.filter((c) => Math.max(c.score, c.raw ?? 0) >= 15 && c.score >= top / 2);
		// Steht ein mehrteiliger Name wörtlich in der Anfrage („Kasten Mehr zum Thema unter dem
		// Artikel“), ist das der Baustein: Treffer über einzelne Wörter („Kasten“) treten zurück.
		const literal = near.filter((c) => c.phrase);
		const ranked = literal.length ? literal : near;
		for (const c of ranked)
			c.confidence =
				ranked.length === 1 && c.score >= 30 && c.sure
					? 'hoch'
					: c.score >= 30
						? 'mittel'
						: 'niedrig';
		// Eine bekannte Lücke, die mindestens so gut trifft wie der beste Kandidat, gewinnt: „Tabs“
		// trifft den Satz „Tabs: dafür gibt es keine Komponente“ genauer als jede Komponente.
		const topInside = scoreOf === paged && (ranked[0]?.factor ?? 1) > 1;
		const gapWins =
			Boolean(bestGap) &&
			// Ein Name, der wörtlich dasteht („Liste von Autoren“ = Autorenliste), schlägt jeden
			// Lücken-Satz, der eins seiner Wörter nur erwähnt.
			!ranked.some((c) => c.exact || c.phrase) &&
			(topInside
				? bestGap.score > (ranked[0]?.quality ?? 0)
				: bestGap.score >= Math.max(0.5, ranked[0]?.quality ?? 0));
		/** @type {Suggestion['result']} */
		const result =
			gapWins || !ranked.length
				? 'keine'
				: ranked.length > 1
					? 'mehrere'
					: top >= 30 && ranked[0].sure
						? 'eindeutig'
						: 'unsicher';
		return { ranked: result === 'keine' ? [] : ranked, result };
	};
	const paged = (/** @type {Candidate} */ c) => c.score;
	let { ranked, result } = judge(paged);
	if (context) {
		// Eine Lesart, zwei Wertungen: Ist der Teil ohne das Gewicht der Seite eindeutig oder sicherer
		// (ein Name fällt: „Themen-Links in einer Reihe“, „Kasten Mehr zum Thema“), gewinnt dieser
		// Baustein; der Kandidat der Vorlage bleibt dahinter.
		const free = judge((c) => c.plain ?? c.score);
		const rank = (/** @type {Candidate | undefined} */ c) =>
			c ? { hoch: 3, mittel: 2, niedrig: 1 }[c.confidence] : 0;
		const named = free.ranked[0];
		if (
			named &&
			named.slug !== ranked[0]?.slug &&
			(free.result === 'eindeutig' || rank(named) > rank(ranked[0]))
		) {
			ranked = [named, ...ranked.filter((c) => c.slug !== named.slug)];
			result = free.result;
		}
		// „Auswahl Sortieren“, „Land auswählen“, „Dropdown …“ nennt das Auswahlmenü beim Namen. Der
		// Search Counter trägt die Sortierung nur über Suchtreffern.
		const select = entries.find((e) => e.def.slug === 'select');
		if (select && namesMenu(String(text))) {
			const own = found.get('select') ?? {
				kind: 'component',
				slug: 'select',
				name: select.def.name,
				status: select.def.status,
				score: 1,
				confidence: 'mittel',
				matched: [],
				reasons: [select.def.summary],
				cautions: []
			};
			ranked = [/** @type {Candidate} */ (own), ...ranked.filter((c) => c.slug !== 'select')];
			result = 'mehrere';
		}
	}
	// Größe und Neuheit sagen im Zusammenhang einer Seite nichts, außer der Teil sagt sonst nichts
	// Sicheres („großes Bild oben“, „die neuesten Berichte“): Dann zählen sie mit, und das Ergebnis
	// gilt, wenn es sicherer ist. Menge und Lage zählen nie.
	if (
		context &&
		!context.everyWord &&
		!bestGap &&
		(ranked[0]?.confidence ?? 'niedrig') === 'niedrig' &&
		queryTerms(text).some((t) => SIZE_WORD.has(t))
	) {
		const again = suggestFor(text, entries, templates, {
			limit,
			context: { ...context, everyWord: true }
		});
		if (again.candidates.length && (!ranked.length || again.candidates[0].confidence !== 'niedrig'))
			return again;
	}
	const candidates =
		result === 'keine'
			? []
			: ranked
					.slice(0, Math.max(1, Math.min(5, limit)))
					.map(
						({
							quality: _quality,
							raw: _raw,
							factor: _factor,
							exact: _exact,
							headInName: _headInName,
							phrase: _phrase,
							sure: _sure,
							plain: _plain,
							page: _page,
							...c
						}) => c
					);
	// Hat ein Baustein getroffen, zählen nur Lücken-Sätze von Bausteinen, die selbst getroffen sind;
	// sonst steht ein fremder Satz daneben („Warnungen, die die ganze Seite betreffen“ beim Formular).
	const knownGaps = gaps
		.filter((g) => g.score >= (bestGap?.score ?? 1))
		.filter((g) => result === 'keine' || found.has(g.source))
		.map(({ source, text }) => ({ source, text }));
	const next = {
		keine: knownGaps.length
			? 'Bekannte Lücke: Das Designsystem hat dafür keine Komponente (Beleg in knownGaps). Nichts nachbauen; an der Stelle einen Gap Marker setzen (render gap-marker), der Person die Lücke nennen und fragen, wie es weitergehen soll.'
			: 'Keine Komponente passt sicher. Nichts nachbauen: an der Stelle einen Gap Marker setzen (render gap-marker), die Lücke der Person nennen und fragen, ob es ein vorhandener Baustein werden soll oder ein Wunsch an das Designsystem ist.',
		mehrere:
			'Mehrere Kandidaten. Die Person entscheiden lassen: Kandidaten mit Grund nennen, keinen Favoriten setzen, nach dem Zweck fragen.',
		unsicher:
			'Ein Kandidat, aber schwach belegt. Als Frage stellen: Passt er, oder ist es eine Lücke? Vorher zds component <slug> --detail brief lesen.',
		eindeutig:
			'Ein klarer Kandidat. Trotzdem als Vorschlag nennen und bestätigen lassen; vor dem Bauen zds component <slug> lesen.'
	}[result];
	return { query: String(text ?? ''), terms, result, candidates, knownGaps, next };
}

/** Grundwörter, die eine ganze Seite benennen („Wetterseite“, „Newsletter-Übersicht“). */
const PAGE_NOUN = /(?:seite|seiten|ubersicht|ubersichten)$/;

/** Nur das Grundwort, ohne Bestimmungswort: „Seite“ allein sagt nicht, welche. @param {string} w */
const barePage = (w) => {
	if (!PAGE_NOUN.test(w)) return false;
	// „Übersichtsseite“ ist auch nur eine Seite: Ohne Grundwort und Fugen-s bleibt wieder eins.
	const rest = w.replace(PAGE_NOUN, '').replace(/s$/, '');
	return rest.length < 3 || (PAGE_NOUN.test(rest) && barePage(rest));
};

/**
 * Wörter, die beim Startpunkt nichts entscheiden: Mengen, Lage und Größe („alle“, „oben“,
 * „großes“). Sie stehen in Vorlagen-Titeln („Alle Schlagzeilen“), meinen in einer Idee aber nie
 * die Vorlage.
 */
const SIZE_WORD = new Set(
	words(
		'neu neue neuen neuer neues neueste neuesten groß große großer großes großem großen klein kleine kleiner kleinen lang lange langer langem langen kurz kurze'
	)
);
const RANK_STOP = new Set([
	...SIZE_WORD,
	...words(
		'alle allen aller alles einzeln einzelne einzelnen einzelner darunter daneben oben unten blick unser unsere unseren eigene eigenen jeweils je seine seinen ihre ihren'
	)
]);

/**
 * Verben, mit denen man eine bestehende Seite ändert. Auf dem Rohtext geprüft: Angeglichen wäre
 * „ändere“ dasselbe Wort wie „andere“.
 */
// Vor einem Bindestrich ist das Verb Teil eines Namens („Entfernen-Knopf“), kein Auftrag.
const EDIT_VERB =
	/(?:^|[^a-zäöüß])(?:füge|fügen|ergänze|ergänzen|hinzu|hinzufügen|einbauen|einfügen|dazu|ersetze|ersetzen|tausche|entferne|entfernen|erweitere)(?=$|[^a-zäöüß-])/i;

/** Mengenangaben vor einem Wort (angeglichen): „vier Artikel“, „weitere Teaser“, „12 Folgen“. */
const QUANTITY =
	/^(?:\d+|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|zwolf|mehrere|viele|einige|weitere|weiteren|alle|allen|neueste|neuesten|letzte|letzten)$/;

/**
 * Wörter eines Ablaufs, für den es keine Seiten-Vorlage gibt (angeglichen): kündigen, abbestellen,
 * pausieren, abmelden, registrieren, widerrufen und Formulare aller Art („Kontaktformular“).
 */
const FLOW_WORD = /^(?:kundig|abbestell|pausier|abmeld|registrier|widerruf)|formular(?:e|en|s)?$/;

/** Wörter, mit denen der Kopf nur noch näher bestimmt wird: „Seite einer Folge“, „Archiv der Ausgaben“. */
const MODIFIER = new Set(
	words(
		'für von vom zum zur zu über aus auf nach des der den einer eines im in wie als bei ohne seit mit'
	)
);

/**
 * Gewichte des Startpunkts, fest und an evals/build-cases.json gemessen (Änderungen nur, wenn die
 * Messung nicht schlechter wird):
 * - Lage im Satz: Kern des Kopfs (vor „für“, „von“ …) 1, übriger Kopf (vor „:“, „,“, „mit“) 0,7,
 *   der Rest 0,4. Was vorn steht, sagt, was gebaut wird; der Rest nennt Teile. Allgemeine Wörter
 *   („Liste“, „Text“, „Bereich“) zählen halb.
 * - Feld: Name, Titel und Schlüsselwörter 1 (gleiche Form) oder 0,75 (gleicher Stamm: „Podcast“
 *   ist nicht „Podcasts“), Beschreibung 0,4.
 * - Seltenheit (IDF): ln((N + 1) / df) über die Seiten-Vorlagen; ein Wort, das fast jede Vorlage
 *   trägt („Seitenkopf“, „Brotkrumen“), zählt kaum.
 */
const POSITION = { core: 1, head: 0.7, rest: 0.4 };
const STEM_ONLY = 0.75;
const GENERIC_WORD = 0.5;
const BODY = 0.4;

/**
 * Passung (fit) 0 bis 1: Stärke des besten Treffers (1 − e^(−Punkte/FIT_SCALE)) mal seinem
 * Vorsprung vor dem zweiten (zwischen 0,5 bei Gleichstand und 1). Unter FIT_MIN ist keine Vorlage
 * eine klare Wahl, der Start ist dann der Seitenrahmen; ab FIT_DIRECT gilt der Treffer als direkt.
 */
const FIT_SCALE = 1.5;
// 0,4 statt 0,25 seit 30.11.2026, wie bei Astryx: Mit 0,34 begann „Newsletter kündigen“ auf der
// Newsletter-Übersicht. Zwischen FIT_NEAR und FIT_MIN entscheiden die Teile (build: startByParts).
export const FIT_MIN = 0.4;
export const FIT_NEAR = 0.2;
const NEAR_SHARE = 0.75;
// 0,58 statt 0,6 seit 30.11.2026: Mit den Vorlagen author und series sank „Artikelseite mit Titel,
// Autorin …“ durch die größere Sammlung auf 0,59, ohne dass eine andere Vorlage näher lag.
const FIT_DIRECT = 0.58;
const UNKNOWN_KIND = 0.5;

/**
 * @typedef {{ term: string, word: string, position: 'core' | 'head' | 'rest', weight: number, variants: string[], listed: boolean }} WeightedTerm
 *   listed: steht nach einer Mengenangabe („vier Artikel“)
 * @typedef {{
 *   intent: 'page' | 'edit',
 *   head: string,
 *   headTerms: string[],
 *   terms: WeightedTerm[],
 *   parts: string[],
 *   groups: number[],
 *   afterHead: string | null,
 *   pageNoun: boolean
 * }} Idea  afterHead: der erste Teil ohne den Kopf, wenn ihn „mit“ abtrennt („Startseite mit Aufmacher“)
 */

/** Originalwörter zu den angeglichenen (für die Begründung). @param {string} text */
function originals(text) {
	/** @type {Map<string, string>} */
	const map = new Map();
	for (const raw of String(text).split(/[^A-Za-zÄÖÜäöüß0-9]+/))
		for (const w of words(raw)) if (!map.has(w)) map.set(w, raw);
	return map;
}

/** Öffnende und schließende Klammern und Anführungszeichen. */
const OPEN = '(„‚»';
const CLOSE = ')“‘«';

/** Wörter, mit denen nach einem Komma ein Nebensatz beginnt: kein neuer Teil. */
const CLAUSE = /^\s*(?:dass|ob|weil|wenn|falls|damit|sodass|sobald|bevor|nachdem|während)\b/i;

/**
 * Stelle des ersten Zeichens außerhalb von Klammern und Anführungen, -1 ohne.
 * @param {string} text @param {string} char
 */
function outsideIndex(text, char) {
	let depth = 0;
	let double = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		// " öffnet und schließt zugleich.
		if (c === '"') {
			double = !double;
			depth += double ? 1 : -1;
		} else if (OPEN.includes(c)) depth++;
		else if (CLOSE.includes(c)) depth = Math.max(0, depth - 1);
		else if (c === char && depth === 0) return i;
	}
	return -1;
}

/** Ein Abschnitt an Kommas außerhalb von Klammern und Anführungen, nicht vor Nebensätzen. @param {string} segment */
function splitOutside(segment) {
	/** @type {string[]} */
	const out = [];
	let rest = segment;
	let carry = '';
	for (;;) {
		const at = outsideIndex(rest, ',');
		if (at < 0) break;
		const piece = rest.slice(0, at);
		rest = rest.slice(at + 1);
		if (CLAUSE.test(rest)) carry += `${piece},`;
		else {
			out.push(carry + piece);
			carry = '';
		}
	}
	out.push(carry + rest);
	return out;
}

/**
 * Zerlegt eine Idee wie Astryx: Kopf (bis zum ersten „:“, „,“, „;“ oder „mit“; ist er nur
 * „Seite“, reicht er bis zum nächsten Trenner), Kern des Kopfs (bis zur ersten Präposition),
 * Änderung oder nicht, und die Teile.
 * @param {string} text
 * @returns {Idea}
 */
/** Wörter, die ein Feld oder die Aktion eines Formulars nennen. */
const FIELD_WORD =
	/(?:^|[\s„"(])(?:vor|nach)?name\b|e-?mail|telefon|adresse|wohnort|\bort\b|\bplz\b|postleitzahl|stra(?:ß|ss)e|auswahl|textfeld|nachricht|betreff|passwort|datenschutz|absenden|\bsenden\b|abschicken|einwilligung|checkbox|häkchen/i;

export function parseIdea(text) {
	const src = String(text ?? '').trim();
	const segments = src.split(/(\s*[:;,\n]\s*|\s+mit\s+)/i);
	let head = '';
	let cut = 0;
	for (let i = 0; i < segments.length; i += 2) {
		head += (i ? segments[i - 1] : '') + segments[i];
		cut = i;
		if (queryTerms(head).some((t) => !generic(t) && !barePage(t) && !RANK_STOP.has(t))) break;
	}
	const headWords = words(head).filter((w) => !STOP.has(w) || MODIFIER.has(w));
	// Kern: führende Füllwörter überspringen, dann bis zur ersten Präposition.
	/** @type {string[]} */
	const core = [];
	for (const w of headWords) {
		if (MODIFIER.has(w)) {
			if (core.length) break;
			continue;
		}
		core.push(w);
	}
	// Ist der Kern nur „Seite“ oder „Übersicht“, trägt der ganze Kopf.
	const coreSet = new Set(
		core.every((w) => generic(w) || barePage(w) || RANK_STOP.has(w)) ? headWords : core
	);
	const headSet = new Set(words(head));
	const raw = originals(src);
	// Gezählte Wörter meinen eine Liste davon, nicht die Seite: „vier Artikel“ sind Teaser auf
	// einer Übersicht, keine Artikelseite.
	const all = words(src);
	const listed = new Set(all.filter((w, i) => i > 0 && QUANTITY.test(all[i - 1])));
	/** @type {WeightedTerm[]} */
	const terms = queryTerms(src)
		.filter((t) => !RANK_STOP.has(t) && !barePage(t))
		.map((term) => {
			// „Wetterseite“: Das Bestimmungswort zählt mit, die „Seite“ allein sagt nichts.
			const prefix = term.replace(PAGE_NOUN, '');
			/** @type {WeightedTerm['position']} */
			const position = coreSet.has(term) ? 'core' : headSet.has(term) ? 'head' : 'rest';
			return {
				term,
				word: raw.get(term) ?? term,
				position,
				weight: POSITION[position] * (generic(term) ? GENERIC_WORD : 1),
				variants: prefix !== term && prefix.length >= 4 ? [term, prefix] : [term],
				listed: listed.has(term)
			};
		});
	// Teile: je Zeile, Semikolon, Satz oder Komma einer. Kein Schnitt in Klammern und Anführungen
	// und nicht vor einem Nebensatz („Hinweis, dass das Abo endet“). Wer Semikolons setzt, trennt
	// damit die Abschnitte; Kommas zählen dann innerhalb eines Abschnitts auf (`groups`).
	/** @type {string[]} */
	const parts = [];
	/** @type {number[]} */
	const groups = [];
	const sections = /[;\n]/.test(src);
	src.split(/\n|;|(?<=[a-zäöüß)‘“'"])\.\s+(?=[A-ZÄÖÜ])/).forEach((segment, g) => {
		for (const p of splitOutside(segment)) {
			const clean = p
				.replace(/^[\s\-*•\d.)]+/, '')
				.replace(/\.$/, '')
				.trim();
			if (clean.length > 2) {
				parts.push(clean);
				groups.push(sections ? g : parts.length);
			}
		}
	});
	// Steht der Kopf vor einem Doppelpunkt, ist er der Name der Seite, kein Teil.
	const colon = parts.length ? outsideIndex(parts[0], ':') : -1;
	if (colon >= 0) parts[0] = parts[0].slice(colon + 1).trim();
	// Eine reine Feldliste („Leserbrief: Name, E-Mail, Nachricht, Absenden“): drei oder mehr kurze Teile
	// hintereinander, die alle ein Feld nennen, sind ein Formular.
	for (let i = 0; i < parts.length; i++) {
		const short = (/** @type {string} */ p) => p.split(/\s+/).length <= 4 && FIELD_WORD.test(p);
		let end = i;
		while (end < parts.length && short(parts[end])) end++;
		if (end - i >= 3) {
			parts.splice(i, end - i, parts.slice(i, end).join(', '));
			groups.splice(i, end - i, groups[i]);
		}
	}
	// Felder eines Formulars bleiben beisammen: „Bereich ‚Schreiben Sie uns‘ mit Name, E-Mail, Wohnort
	// und Absenden“ ist ein Abschnitt mit einem Formular, nicht sechs Abschnitte (Runde 4, 30.11.2026).
	// Gilt nur, wenn ein Teil mit „mit <Feld>“ beginnt aufzuzählen; die folgenden kurzen Teile mit
	// Feldwort gehören dazu.
	for (let i = 0; i < parts.length; i++) {
		// „… mit Name, E-Mail“ oder ein Nebensatz, der Felder aufzählt („Bereich, in dem Leserinnen Name,
		// E-Mail und einen Text schicken können“).
		const tail =
			/\smit\s+(.+)$/i.exec(parts[i])?.[1] ??
			/^(?:in dem|in der|wo|worin|über den|über das)\s+(.+)$/i.exec(parts[i])?.[1];
		if (!tail || !FIELD_WORD.test(tail)) continue;
		while (
			i + 1 < parts.length &&
			groups[i + 1] !== undefined &&
			parts[i + 1].split(/\s+/).length <= 10 &&
			FIELD_WORD.test(parts[i + 1])
		) {
			parts[i] = `${parts[i]}, ${parts[i + 1]}`;
			parts.splice(i + 1, 1);
			groups.splice(i + 1, 1);
		}
	}
	const separator = segments[cut + 1] ?? '';
	const afterHead =
		cut === 0 && /^\s+mit\s+$/i.test(separator) && parts[0]?.startsWith(head)
			? parts[0].slice(head.length + separator.length).trim()
			: null;
	return {
		intent: EDIT_VERB.test(src) ? 'edit' : 'page',
		head: head.trim(),
		headTerms: queryTerms(head),
		terms,
		parts,
		groups,
		afterHead: afterHead && afterHead.length > 2 ? afterHead : null,
		pageNoun: [...coreSet].some((w) => PAGE_NOUN.test(w))
	};
}

/**
 * @typedef {{ name: string, title: string, score: number, evidence: { word: string, field: string, points: number }[] }} PageHit
 * @typedef {{
 *   intent: 'page' | 'part' | 'edit',
 *   idea: Idea,
 *   parts: string[],
 *   groups: number[],
 *   ranked: PageHit[],
 *   named: string[],
 *   namedWords: Record<string, string[]>,
 *   start: { name: string, basis: 'direct' | 'closest', fit: number, reason: string } | null,
 *   near: { name: string, basis: 'closest', fit: number, reason: string }[],
 *   flow: string[],
 *   fit: number,
 *   unknown: string[],
 *   frame: (string[] | null)[]
 * }} PagePlan  unknown: Wörter, mit denen die Idee eine Seite nennt, die keine Vorlage kennt;
 *   near: die nächsten Vorlagen unter FIT_MIN (die beste und, wer fast so gut trifft), nur Start,
 *   wenn die Teile sie tragen; flow: Wörter
 *   eines Ablaufs ohne eigene Vorlage („kündigen“), dann Seitenrahmen und Rezept form
 */

/** Bausteine des Seitenrahmens: Sie stecken in jeder Seiten-Vorlage und in zds render page. */
export const FRAME = ['page', 'skip-link', 'header', 'footer'];

/** Wörter, die nur die Marke nennen („von ZEIT ONLINE“, „wie auf zeit.de“). */
const BRAND = new Set(words('zeit online zon zeitonline de wie auf seite seiten'));

/**
 * Nennt ein Teil nur den Seitenrahmen („Kopf und Fuß von ZEIT ONLINE“, „Header und Footer“)?
 * Dann jedes Wort ein Name eines Rahmen-Bausteins und mindestens zwei Bausteine genannt, oder der
 * Rahmen selbst („Seitenrahmen“). Ergebnis: die genannten Bausteine, sonst null.
 * @param {string} part @param {Entry[]} entries @param {string[]} [frame]
 * @returns {string[] | null}
 */
export function frameOf(part, entries, frame = FRAME) {
	const terms = queryTerms(part).filter((t) => !BRAND.has(t) && !RANK_STOP.has(t));
	if (!terms.length) return null;
	const names = entries
		.filter((e) => frame.includes(e.def.slug))
		.map((e) => ({
			slug: e.def.slug,
			names: words([e.def.slug, e.def.name, ...aliasesOf(e.md)].join(' '))
		}));
	/** @type {Set<string>} */
	const hit = new Set();
	for (const t of terms) {
		const by = names.filter((n) => grade(t, n.names) >= 0.8);
		if (!by.length) return null;
		by.forEach((n) => hit.add(n.slug));
	}
	return hit.size >= 2 || hit.has('page') ? [...hit] : null;
}

/**
 * Startpunkt für build: die Idee gegen die Seiten-Vorlagen, gewichtet nach Lage im Satz, Feld und
 * Seltenheit (siehe POSITION, BODY, FIT_*). Ein Teil („ein Formular für …“) beginnt mit der Seite,
 * die er nennt, sonst mit dem Seitenrahmen; eine Änderung („füge der Artikelseite … hinzu“) behält
 * die genannte Seite. Unter FIT_MIN kein Template, sondern der Seitenrahmen (start = null).
 * @param {string} text
 * @param {Template[]} pages  Seiten-Vorlagen
 * @param {{ blocks?: Template[], entries?: Entry[] }} [opts]  für die Frage, ob der Kopf einen Teil nennt
 * @returns {PagePlan}
 */
export function rankPages(text, pages, { blocks = [], entries = [] } = {}) {
	const idea = parseIdea(text);
	// Teile, die nur den Seitenrahmen nennen („Mit Kopf und Fuß von ZEIT ONLINE“), sagen nichts über
	// die Vorlage: Ihre Wörter zählen beim Startpunkt nicht.
	const frame = idea.parts.map((part) => frameOf(part, entries));
	const frameWords = new Set(idea.parts.flatMap((part, i) => (frame[i] ? words(part) : [])));
	const otherWords = new Set(idea.parts.flatMap((part, i) => (frame[i] ? [] : words(part))));
	if (frameWords.size)
		idea.terms = idea.terms.filter(
			(wt) => !frameWords.has(wt.term) || otherWords.has(wt.term) || wt.position !== 'rest'
		);
	const docWords = (/** @type {string} */ t) => words(t).filter((w) => !barePage(w));
	const docs = pages.map((t) => ({
		t,
		head: docWords(`${t.name} ${t.title} ${(t.keywords ?? []).join(' ')}`),
		body: docWords(t.description)
	}));
	const n = docs.length;
	// Strenger als bei den Teilen: Kurze Wörter nur ganz („Tage“ steckt in „Reportage“, „Wahl“ in
	// „Bundestagswahl“), und ein gemeinsames Grundwort allein reicht nicht („Wahlergebnisse“ sind
	// keine „Suchergebnisse“).
	const graded = (/** @type {string} */ v, /** @type {string[]} */ ws, typos = false) => {
		if (grade(v, ws, typos) === 1) return 1;
		if (v.length < 5) return 0;
		const g = grade(
			v,
			ws.filter((w) => w.length >= 5),
			typos
		);
		return g < 0.6 ? 0 : g;
	};
	/** @param {WeightedTerm} wt @param {(typeof docs)[number]} d */
	const hit = (wt, d) => {
		let best = { points: 0, field: '' };
		for (const v of wt.variants) {
			// Gleiche Form zählt voll, nur beim ganzen Wort: Im Bestimmungswort einer Zusammensetzung
			// ist die Form unsicher („Serien|seite“ meint die Serie).
			let h = v === wt.term && d.head.includes(v) ? 1 : STEM_ONLY * graded(v, d.head, true);
			let b = BODY * graded(v, d.body);
			// Teile hinter dem Kopf benennen Bausteine: Dort zählt nur das ganze Wort, keine
			// Zusammensetzung („Börsenticker“ ist kein Newsticker). Gezähltes zählt wie Beschreibung.
			if (wt.position === 'rest') {
				if (h < STEM_ONLY) h = 0;
				if (b < BODY) b = 0;
			}
			if (wt.listed && wt.position === 'rest') h *= BODY;
			if (h > best.points) best = { points: h, field: 'Schlüsselwort' };
			if (b > best.points) best = { points: b, field: 'Beschreibung' };
		}
		return best;
	};
	const idf = new Map(
		idea.terms.map((wt) => {
			const df = docs.filter((d) => hit(wt, d).points >= 0.3).length;
			return [wt.term, df ? Math.log((n + 1) / df) : 0];
		})
	);
	const ranked = docs
		.map((d) => {
			const evidence = idea.terms
				.map((wt) => {
					const h = hit(wt, d);
					return {
						word: wt.word,
						field: h.field,
						points: wt.weight * (idf.get(wt.term) ?? 0) * h.points
					};
				})
				.filter((e) => e.points > 0)
				.sort((a, b) => b.points - a.points);
			return {
				name: d.t.name,
				title: d.t.title,
				score: Math.round(evidence.reduce((s, e) => s + e.points, 0) * 100) / 100,
				evidence: evidence.map((e) => ({ ...e, points: Math.round(e.points * 100) / 100 }))
			};
		})
		.filter((h) => h.score > 0)
		.sort((a, b) => b.score - a.score);

	// Genannte Seiten: der Titel als Wendung („Podcast-Folge“) oder ein Schlüsselwort, das eine
	// Seite benennt („Artikelseite“, „mein konto“). Die Wörter dazu zählen bei den Teilen nicht mit.
	const phrase = phraseOf(text);
	/** @type {Record<string, string[]>} */
	const namedWords = {};
	/** @type {Record<string, string>} */
	const namedAs = {};
	for (const t of pages)
		for (const k of [
			t.title,
			...(t.keywords ?? []).filter((k) => /\s/.test(k) || PAGE_NOUN.test(words(k).join('')))
		])
			if (phrase.includes(phraseOf(k))) {
				namedWords[t.name] = [...(namedWords[t.name] ?? []), ...phraseOf(k).trim().split(' ')];
				namedAs[t.name] ??= k;
			}
	const named = Object.keys(namedWords);

	// Ein Teil: Der Kern des Kopfs trifft einen Block oder eine Komponente beim Namen, aber keine
	// Seite, und nennt keine Seite („Ein Bestellformular mit …“, „Eine Knopfreihe …“).
	const coreTerms = idea.terms.filter((wt) => wt.position === 'core' && !generic(wt.term));
	const partNames = [
		...blocks.map((t) => words(`${t.name} ${t.title} ${(t.keywords ?? []).join(' ')}`)),
		...entries
			.filter((e) => e.def.status !== 'test')
			.map((e) => words([e.def.slug, e.def.name, ...aliasesOf(e.md)].join(' ')))
	];
	const namesPage = (/** @type {WeightedTerm} */ wt) => docs.some((d) => hit(wt, d).points >= 0.8);
	// „Artikel mit Bildstrecke: Kopf, Lesetext, sechs Bilder …“ meint die Artikelseite, auch wenn es einen
	// Baustein article gibt: Der Titel einer Seiten-Vorlage beginnt mit dem Wort (Runde 7).
	const titleStarts = (/** @type {WeightedTerm} */ wt) =>
		wt.term.length >= 5 &&
		docs.some((d) => words(d.t.title).some((w) => w !== wt.term && w.startsWith(wt.term)));
	const isPart =
		idea.intent !== 'edit' &&
		!idea.pageNoun &&
		coreTerms.length > 0 &&
		!coreTerms.some(namesPage) &&
		!(
			idea.parts.length >= 3 && idea.terms.some((wt) => wt.position === 'core' && titleStarts(wt))
		) &&
		coreTerms.some((wt) => partNames.some((names) => grade(wt.term, names, true) >= 0.8));
	/** @type {PagePlan['intent']} */
	const intent = idea.intent === 'edit' ? 'edit' : isPart ? 'part' : 'page';

	const pool = intent === 'page' ? ranked : ranked.filter((h) => named.includes(h.name));
	const [first, second] = pool;
	const strength = first ? 1 - Math.exp(-first.score / FIT_SCALE) : 0;
	const lead = first ? 0.5 + 0.5 * (1 - (second?.score ?? 0) / first.score) : 0;
	// Nennt die Idee eine Seite („Übersichtsseite ‚Spiele‘“), deren Kern keine Vorlage kennt, tragen
	// nur die Teile: Dann zählt die Passung halb, denn ein falscher Rahmen ist schlimmer als keiner.
	const unknownKind =
		intent === 'page' &&
		idea.pageNoun &&
		coreTerms.length > 0 &&
		!coreTerms.some((wt) => docs.some((d) => hit(wt, d).points > 0));
	const fit = Math.round(strength * lead * (unknownKind ? UNKNOWN_KIND : 1) * 100) / 100;
	const because = (/** @type {PageHit} */ h) =>
		h.evidence
			.slice(0, 3)
			.map((e) => `„${e.word}“ (${e.field})`)
			.join(', ');
	// Nennt der Kopf die Seite beim Schlüsselwort der ersten Vorlage („Artikelseite“) und die zweite
	// nicht, ist der Treffer direkt, auch wenn die Passung knapp unter der Schwelle liegt: Sie sinkt
	// mit jeder neuen Vorlage, weil die Sammlung wächst (30.11.2026: 0,61 → 0,56 nach fünf Vorlagen).
	const coreWords = new Set(coreTerms.map((wt) => wt.word));
	const namedBy = (/** @type {PageHit | undefined} */ h) =>
		Boolean(
			h?.evidence.some(
				(e) => e.field === 'Schlüsselwort' && coreWords.has(e.word) && e.points >= 0.8
			)
		);
	const namedOnlyFirst = Boolean(idea.pageNoun) && namedBy(first) && !namedBy(second);
	// Ein Ablauf im Kopf („Abo kündigen“, „Newsletter abbestellen“, „Kontaktformular“), den keine
	// Vorlage beim Schlüsselwort nennt, ist ein Formular im Seitenrahmen: Die Vorlage, die nur das
	// Thema teilt (Abo, Newsletter), wäre der falsche Rahmen.
	const flowTerms = idea.terms.filter((wt) => wt.position !== 'rest' && FLOW_WORD.test(wt.term));
	const flow =
		intent === 'page' &&
		flowTerms.length > 0 &&
		// Nur das ganze Wort: „abbestellen“ steckt in keiner Vorlage, auch wenn „bestellen“ es tut.
		!flowTerms.some((wt) => docs.some((d) => grade(wt.term, d.head) === 1))
			? flowTerms.map((wt) => wt.word)
			: [];
	/** @type {PagePlan['start']} */
	let start = null;
	/** @type {PagePlan['near']} */
	let near = [];
	if (intent !== 'page' && first)
		start = {
			name: first.name,
			basis: 'direct',
			fit,
			reason: `${first.title} passt wegen: genannt als „${namedAs[first.name]}“; ${
				intent === 'edit'
					? 'die bestehende Seite behalten und nur den Teil ergänzen.'
					: 'der Teil kommt in diese Seite.'
			}`
		};
	else if (intent === 'page' && first && !flow.length && (fit >= FIT_MIN || namedOnlyFirst))
		start = {
			name: first.name,
			basis: fit >= FIT_DIRECT || namedOnlyFirst ? 'direct' : 'closest',
			fit,
			reason: `${first.title} passt wegen: ${because(first)}.`
		};
	// Unter FIT_MIN, aber nicht weit darunter: Die beste Vorlage und alle, die fast so gut treffen
	// (ein knapper Gleichstand drückt die Passung), lässt build an den Teilen prüfen.
	else if (intent === 'page' && first && !flow.length && !unknownKind && fit >= FIT_NEAR)
		near = pool
			.filter((h) => h.score >= first.score * NEAR_SHARE)
			.slice(0, 3)
			.map((h) => ({
				name: h.name,
				basis: /** @type {const} */ ('closest'),
				fit,
				reason: `${h.title} passt wegen: ${because(h)}.`
			}));
	// Nennt der Kopf eine Seite, ist er kein Teil: „Startseite mit Aufmacher“ → „Aufmacher“.
	const parts =
		intent === 'page' && idea.afterHead && (idea.pageNoun || coreTerms.some(namesPage))
			? [idea.afterHead, ...idea.parts.slice(1)]
			: idea.parts;
	const unknown = unknownKind ? coreTerms.map((wt) => wt.word) : [];
	return {
		intent,
		idea,
		parts,
		groups: idea.groups,
		frame,
		ranked,
		named,
		namedWords,
		start,
		near,
		flow,
		fit,
		unknown
	};
}
