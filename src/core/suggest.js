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
		'text liste element elemente seite bereich inhalt inhalte artikel bild bilder link links feld box thema'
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
	const s = stem(term);
	// Weibliche Form: „Autorin“ und „Autorinnen“ sind Autoren.
	const male = term.length >= 7 ? term.replace(/(?:innen|in)$/, '') : term;
	let best = 0;
	for (const w of textWords) {
		if (w === term || w === s || stem(w) === s || (male !== term && w === male)) return 1;
		// Das Bestimmungswort davor braucht drei Buchstaben: „Rückmeldung“ ist eine Meldung,
		// „Anmeldung“ nicht (an- ist eine Vorsilbe).
		if (
			w.length >= 4 &&
			term.length >= 4 &&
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
const generic = (t) => GENERIC.has(t) || GENERIC.has(stem(t));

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
 */
const CONTEXT = { in: 1.2, out: 0.8, describedIn: 1.5, describedOut: 0.3 };
const FORMLESS = 0.4;
const MODIFIER_WORD = 0.4;
const TAIL_WORD = 0.5;
const PART_TAIL = new Set(
	words('mit für zum zur zu von vom aus nach über als im in am an auf bei ohne der des')
);
const CONTEXT_TERM = 0.25;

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
 *   factor?: number
 * }} Candidate  quality, raw und factor nur intern: Güte der Treffer in Name, Zweck und „Wann
 *   verwenden“; Punkte ohne den Faktor der Vorlage; der Faktor selbst
 * @typedef {{ uses?: string[], common?: string[], describes?: string, form?: boolean, terms?: string[] }} PartContext
 *   uses: Bausteine der Start-Vorlage; common: Bausteine fast jeder Seite (Seitenkopf, Fuß …), die
 *   nichts über die Vorlage sagen und neutral zählen; describes: ihre Beschreibung; form:
 *   Formular-Bezug; terms: Wörter aus dem Kopf der Idee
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
 * Mit `context` (aus build) wird je Teil einer Seite gesucht: Bausteine, die die Start-Vorlage
 * enthält, zählen mehr, fremde weniger, und in ihren Blocks tragen auch allgemeine Wörter („vier
 * Artikel“ auf einer Übersicht sind Teaser untereinander). Ohne Formular-Bezug sind Wörter wie Name oder Datum Inhalt,
 * kein Eingabefeld: Formular-Bausteine zählen dann weniger. `terms` sind Wörter aus dem Kopf der
 * Idee, die einen schon getroffenen Kandidaten schwach stützen.
 * @param {string} text  Beschreibung des Elements oder der Aufgabe
 * @param {Entry[]} entries
 * @param {Template[]} templates
 * @param {{ limit?: number, context?: PartContext }} [opts]
 * @returns {Suggestion}
 */
export function suggestFor(text, entries, templates, { limit = 3, context } = {}) {
	// Im Zusammenhang einer Seite sagen Menge, Lage und Größe („langem“, „oben“) nichts.
	const terms = queryTerms(text).filter((t) => !context || !RANK_STOP.has(t));
	const strongTerms = terms.filter((t) => !generic(t));
	const uses = context?.uses?.length ? new Set(context.uses) : null;
	const contextTerms = (context?.terms ?? []).filter((t) => !terms.includes(t) && !generic(t));
	/** Faktor der Vorlage: Was sie enthält, steht vorn; was sie nicht kennt, hinten. */
	const common = new Set(context?.common ?? []);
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
	const modifiers = context
		? new Set(
				[...String(text).matchAll(/([A-Za-zÄÖÜäöüß]+)-(?=[A-Za-zÄÖÜäöüß])/g)].flatMap((m) =>
					words(m[1])
				)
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
	const lead = (/** @type {string} */ t) =>
		(modifiers.has(t) ? MODIFIER_WORD : 1) * (tail.has(t) ? TAIL_WORD : 1);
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
	/** @type {(KnownGap & { score: number })[]} */
	const gaps = [];

	for (const { def, md } of entries) {
		// Test-Komponenten zeigen nur den Aufbau; sie sind keine Lösung.
		if (def.status === 'test') continue;
		const { decide } = editorialSections(md);
		const when = decide.find((s) => s.title === 'Wann verwenden')?.text ?? '';
		const whenNot = decide.find((s) => s.title === 'Wann nicht')?.text ?? '';
		const names = words([def.slug, def.name, ...aliasesOf(md)].join(' '));
		const fields = [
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
		];
		const inside = Boolean(uses?.has(def.slug)) && !common.has(def.slug);
		const telling = strongTerms;
		const weightOf = (/** @type {string} */ t) =>
			lead(t) *
			Math.min(
				generic(t) ? 5 : Infinity,
				Math.max(0, ...fields.map((f) => f.weight * grade(t, f.words, f.typos)))
			);
		const matched = terms.filter((t) => weightOf(t) > 0);
		// Wer mehr aussagekräftige Wörter der Anfrage abdeckt, steht weiter oben: Bei „Meldung nach
		// dem Speichern“ schlägt die Meldung, die beides trifft, das Lesezeichen, das nur „Speichern“ trifft.
		// Gewichtet: Ein getroffenes Wort aus dem Kopf des Teils zählt mehr als eins dahinter.
		const covered = telling.filter((t) => weightOf(t) > 0).reduce((n, t) => n + lead(t), 0);
		const total = telling.reduce((n, t) => n + lead(t), 0);
		const coverage = total ? covered / total : 1;
		// Ein mehrteiliger anderer Name („Mehr zum Thema“), der wörtlich in der Anfrage steht, ist ein
		// starker Treffer, auch wenn seine Wörter einzeln Füllwörter oder allgemein sind.
		const phrase = aliasesOf(md).some(
			(a) => /\s/.test(a.trim()) && phraseOf(text).includes(phraseOf(a))
		);
		const raw =
			Math.round(terms.reduce((sum, t) => sum + weightOf(t), 0) * (0.5 + coverage / 2)) +
			(phrase ? 30 : 0);
		const formless = Boolean(context) && !context?.form && def.category === 'Formular';
		const support = raw ? contextTerms.reduce((sum, t) => sum + weightOf(t), 0) * CONTEXT_TERM : 0;
		const factor = fitsPage(inside, def.slug) * (formless ? FORMLESS : 1);
		const score = Math.round((raw + support) * factor);
		// Güte des besten Treffers je Wort in Name, Zweck oder „Wann verwenden“. Nur solche Treffer
		// machen eine Komponente zum Kandidaten.
		const quality =
			telling.reduce(
				(sum, t) => sum + Math.max(0, ...fields.slice(0, 3).map((f) => grade(t, f.words, f.typos))),
				0
			) + (phrase ? 1 : 0);

		// Bekannte Lücken aus der Redaktion: wie gut trifft die Anfrage den Satz?
		for (const line of mdSections(md).flatMap((s) => lines(s.text)))
			if (KNOWN_GAP.test(line)) {
				const gapWords = words(line.split(/:|;/)[0]);
				const gapScore = strongTerms.reduce((sum, t) => sum + grade(t, gapWords), 0);
				if (gapScore) gaps.push({ source: def.slug, text: agentLinks(line), score: gapScore });
			}

		// Ein Satz in „Wann nicht“, der auf eine andere Komponente zeigt, ist ein Fingerzeig dorthin.
		for (const raw of whenNot.split('\n'))
			if (strongTerms.some((t) => hits(t, words(raw)) && !(context && grade(t, names, true) === 1)))
				for (const slug of linksOf(raw))
					if (slug !== def.slug)
						redirects.set(slug, [
							...(redirects.get(slug) ?? []),
							`${def.name}: ${agentLinks(raw.replace(/^[-*]\s*/, '').trim())}`
						]);
		if (!score || !quality) continue;
		// Nennt die Anfrage genau den Namen oder einen anderen Namen der Komponente („Seitenkopf“), kann kein
		// Lücken-Satz einer anderen Komponente sie verdrängen, der das Wort nur erwähnt.
		const exact = [def.slug, def.name, ...aliasesOf(md)].some(
			(a) => phraseOf(a).trim() === phraseOf(text).trim()
		);
		found.set(def.slug, {
			exact,
			kind: 'component',
			slug: def.slug,
			name: def.name,
			status: def.status,
			score,
			raw,
			factor,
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
		c.reasons = [...c.reasons, ...refs.map((l) => `Verweis aus „Wann nicht“: ${l}`)].slice(0, 4);
	}

	for (const t of templates) {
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
		const coverage =
			matched.reduce((n, t) => n + lead(t), 0) / telling.reduce((n, t) => n + lead(t), 0);
		const raw =
			Math.round(telling.reduce((sum, term) => sum + weight(term), 0) * (0.5 + coverage / 2)) +
			(phraseHit ? 30 : 0);
		const support = contextTerms.reduce((sum, term) => sum + weight(term), 0) * CONTEXT_TERM;
		const score = Math.round((raw + support) * fitsPage(inside));
		found.set(`template:${t.name}`, {
			kind: t.kind === 'block' ? 'block' : 'template',
			slug: t.name,
			name: t.title,
			status: 'template',
			score,
			raw,
			quality: telling.reduce((sum, term) => sum + best(term), 0),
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
	const all = [...found.values()].sort((a, b) => b.score - a.score);
	const top = all[0]?.score ?? 0;
	const ranked = all.filter((c) => Math.max(c.score, c.raw ?? 0) >= 15 && c.score >= top / 2);
	for (const c of ranked)
		c.confidence =
			ranked.length === 1 && c.score >= 30 ? 'hoch' : c.score >= 30 ? 'mittel' : 'niedrig';

	// Eine bekannte Lücke, die mindestens so gut trifft wie der beste Kandidat, gewinnt: „Tabs“
	// trifft den Satz „Tabs: dafür gibt es keine Komponente“ genauer als jede Komponente.
	const bestGap = gaps.sort((a, b) => b.score - a.score)[0];
	const topInside = (ranked[0]?.factor ?? 1) > 1;
	const gapWins =
		Boolean(bestGap) &&
		!ranked.some((c) => c.exact) &&
		(topInside
			? bestGap.score > (ranked[0]?.quality ?? 0)
			: bestGap.score >= Math.max(0.5, ranked[0]?.quality ?? 0));

	/** @type {Suggestion['result']} */
	const result =
		gapWins || !ranked.length
			? 'keine'
			: ranked.length > 1
				? 'mehrere'
				: top >= 30
					? 'eindeutig'
					: 'unsicher';
	const candidates =
		result === 'keine'
			? []
			: ranked
					.slice(0, Math.max(1, Math.min(5, limit)))
					.map(({ quality: _quality, raw: _raw, factor: _factor, exact: _exact, ...c }) => c);
	const knownGaps = gaps
		.filter((g) => g.score >= (bestGap?.score ?? 1))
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
const barePage = (w) => PAGE_NOUN.test(w) && w.replace(PAGE_NOUN, '').length < 3;

/**
 * Wörter, die beim Startpunkt nichts entscheiden: Mengen, Lage und Größe („alle“, „oben“,
 * „großes“). Sie stehen in Vorlagen-Titeln („Alle Schlagzeilen“), meinen in einer Idee aber nie
 * die Vorlage.
 */
const RANK_STOP = new Set(
	words(
		'alle allen aller alles einzeln einzelne einzelnen einzelner neu neue neuen neuer neues neueste neuesten groß große großer großes großem großen klein kleine kleiner kleinen darunter daneben oben unten blick unser unsere unseren eigene eigenen jeweils je seine seinen ihre ihren lang lange langer langem langen kurz kurze'
	)
);

/**
 * Verben, mit denen man eine bestehende Seite ändert. Auf dem Rohtext geprüft: Angeglichen wäre
 * „ändere“ dasselbe Wort wie „andere“.
 */
const EDIT_VERB =
	/(?:^|[^a-zäöüß])(?:füge|fügen|ergänze|ergänzen|hinzu|hinzufügen|einbauen|einfügen|dazu|ersetze|ersetzen|tausche|entferne|entfernen|erweitere)(?=$|[^a-zäöüß])/i;

/** Mengenangaben vor einem Wort (angeglichen): „vier Artikel“, „weitere Teaser“, „12 Folgen“. */
const QUANTITY =
	/^(?:\d+|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|zwolf|mehrere|viele|einige|weitere|weiteren|alle|allen|neueste|neuesten|letzte|letzten)$/;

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
export const FIT_MIN = 0.25;
const FIT_DIRECT = 0.6;

/**
 * @typedef {{ term: string, word: string, position: 'core' | 'head' | 'rest', weight: number, variants: string[], listed: boolean }} WeightedTerm
 *   listed: steht nach einer Mengenangabe („vier Artikel“)
 * @typedef {{
 *   intent: 'page' | 'edit',
 *   head: string,
 *   headTerms: string[],
 *   terms: WeightedTerm[],
 *   parts: string[],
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

/**
 * Zerlegt eine Idee wie Astryx: Kopf (bis zum ersten „:“, „,“, „;“ oder „mit“; ist er nur
 * „Seite“, reicht er bis zum nächsten Trenner), Kern des Kopfs (bis zur ersten Präposition),
 * Änderung oder nicht, und die Teile.
 * @param {string} text
 * @returns {Idea}
 */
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
	const parts = src
		.split(/\n|;|,(?![^(]*\))/)
		.map((p) => p.replace(/^[\s\-*•\d.)]+/, '').trim())
		.filter((p) => p.length > 2);
	// Steht der Kopf vor einem Doppelpunkt, ist er der Name der Seite, kein Teil.
	if (parts.length && /:/.test(parts[0]))
		parts[0] = parts[0].slice(parts[0].indexOf(':') + 1).trim();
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
		parts: parts.filter((p) => p.length > 2),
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
 *   ranked: PageHit[],
 *   named: string[],
 *   namedWords: Record<string, string[]>,
 *   start: { name: string, basis: 'direct' | 'closest', fit: number, reason: string } | null,
 *   fit: number
 * }} PagePlan
 */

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
	const isPart =
		idea.intent !== 'edit' &&
		!idea.pageNoun &&
		coreTerms.length > 0 &&
		!coreTerms.some(namesPage) &&
		coreTerms.some((wt) => partNames.some((names) => grade(wt.term, names, true) >= 0.8));
	/** @type {PagePlan['intent']} */
	const intent = idea.intent === 'edit' ? 'edit' : isPart ? 'part' : 'page';

	const pool = intent === 'page' ? ranked : ranked.filter((h) => named.includes(h.name));
	const [first, second] = pool;
	const strength = first ? 1 - Math.exp(-first.score / FIT_SCALE) : 0;
	const lead = first ? 0.5 + 0.5 * (1 - (second?.score ?? 0) / first.score) : 0;
	const fit = Math.round(strength * lead * 100) / 100;
	const because = (/** @type {PageHit} */ h) =>
		h.evidence
			.slice(0, 3)
			.map((e) => `„${e.word}“ (${e.field})`)
			.join(', ');
	/** @type {PagePlan['start']} */
	let start = null;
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
	else if (intent === 'page' && first && fit >= FIT_MIN)
		start = {
			name: first.name,
			basis: fit >= FIT_DIRECT ? 'direct' : 'closest',
			fit,
			reason: `${first.title} passt wegen: ${because(first)}.`
		};
	// Nennt der Kopf eine Seite, ist er kein Teil: „Startseite mit Aufmacher“ → „Aufmacher“.
	const parts =
		intent === 'page' && idea.afterHead && (idea.pageNoun || coreTerms.some(namesPage))
			? [idea.afterHead, ...idea.parts.slice(1)]
			: idea.parts;
	return { intent, idea, parts, ranked, named, namedWords, start, fit };
}
