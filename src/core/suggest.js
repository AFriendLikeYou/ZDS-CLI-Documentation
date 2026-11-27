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
		'der die das den dem des ein eine einer eines einem einen und oder mit ohne für von zu zum zur im in am an auf aus bei nach über unter vor wie als ist sind wird werden soll sollen kann können muss müssen nicht kein keine man es sie er wir ich du ihr dass damit wenn dann noch auch nur sehr mehr etwas etwa bis bzw ggf oben unten links rechts neben bitte the a an of for to with'
	)
);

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
	let best = 0;
	for (const w of textWords) {
		if (w === term || w === s || stem(w) === s) return 1;
		// Das Bestimmungswort davor braucht drei Buchstaben: „Rückmeldung“ ist eine Meldung,
		// „Anmeldung“ nicht (an- ist eine Vorsilbe).
		if (
			w.length >= 5 &&
			term.length >= 5 &&
			((w.endsWith(term) && w.length - term.length >= 3) ||
				(term.endsWith(w) && term.length - w.length >= 3))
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

/** Sätze, mit denen die Redaktion eine fehlende Komponente benennt. */
const KNOWN_GAP = /dafür gibt es (noch )?keine (eigene )?komponente|nicht teil des pakets/i;

/**
 * @typedef {{ def: import('./types.js').ComponentDef, md: string }} Entry
 * @typedef {{ name: string, title: string, description: string, uses: string[] }} Template
 * @typedef {{
 *   kind: 'component' | 'template',
 *   slug: string,
 *   name: string,
 *   status: string,
 *   score: number,
 *   confidence: 'hoch' | 'mittel' | 'niedrig',
 *   matched: string[],
 *   reasons: string[],
 *   cautions: string[],
 *   quality?: number
 * }} Candidate  quality nur intern: Güte der Treffer in Name, Zweck und „Wann verwenden“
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
 * @param {string} text  Beschreibung des Elements oder der Aufgabe
 * @param {Entry[]} entries
 * @param {Template[]} templates
 * @param {{ limit?: number }} [opts]
 * @returns {Suggestion}
 */
export function suggestFor(text, entries, templates, { limit = 3 } = {}) {
	const terms = queryTerms(text);
	const strongTerms = terms.filter((t) => !generic(t));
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
		const weightOf = (/** @type {string} */ t) =>
			Math.min(
				generic(t) ? 5 : Infinity,
				Math.max(0, ...fields.map((f) => f.weight * grade(t, f.words, f.typos)))
			);
		const matched = terms.filter((t) => weightOf(t) > 0);
		// Wer mehr aussagekräftige Wörter der Anfrage abdeckt, steht weiter oben: Bei „Meldung nach
		// dem Speichern“ schlägt die Meldung, die beides trifft, das Lesezeichen, das nur „Speichern“ trifft.
		const covered = strongTerms.filter((t) => weightOf(t) > 0).length;
		const coverage = strongTerms.length ? covered / strongTerms.length : 1;
		const score = Math.round(terms.reduce((sum, t) => sum + weightOf(t), 0) * (0.5 + coverage / 2));
		// Güte des besten Treffers je Wort in Name, Zweck oder „Wann verwenden“. Nur solche Treffer
		// machen eine Komponente zum Kandidaten.
		const quality = strongTerms.reduce(
			(sum, t) => sum + Math.max(0, ...fields.slice(0, 3).map((f) => grade(t, f.words, f.typos))),
			0
		);

		// Bekannte Lücken aus der Redaktion: wie gut trifft die Anfrage den Satz?
		for (const line of mdSections(md).flatMap((s) => lines(s.text)))
			if (KNOWN_GAP.test(line)) {
				const gapWords = words(line.split(/:|;/)[0]);
				const gapScore = strongTerms.reduce((sum, t) => sum + grade(t, gapWords), 0);
				if (gapScore) gaps.push({ source: def.slug, text: agentLinks(line), score: gapScore });
			}

		// Ein Satz in „Wann nicht“, der auf eine andere Komponente zeigt, ist ein Fingerzeig dorthin.
		for (const raw of whenNot.split('\n'))
			if (strongTerms.some((t) => hits(t, words(raw))))
				for (const slug of linksOf(raw))
					if (slug !== def.slug)
						redirects.set(slug, [
							...(redirects.get(slug) ?? []),
							`${def.name}: ${agentLinks(raw.replace(/^[-*]\s*/, '').trim())}`
						]);
		if (!score || !quality) continue;
		found.set(def.slug, {
			kind: 'component',
			slug: def.slug,
			name: def.name,
			status: def.status,
			score,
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
		c.score += 8;
		c.reasons = [...c.reasons, ...refs.map((l) => `Verweis aus „Wann nicht“: ${l}`)].slice(0, 4);
	}

	for (const t of templates) {
		const head = words(`${t.name} ${t.title}`);
		const body = words(t.description);
		const best = (/** @type {string} */ term) =>
			Math.max(grade(term, head, true), grade(term, body));
		const matched = strongTerms.filter((term) => best(term) > 0);
		if (!matched.length) continue;
		const coverage = matched.length / strongTerms.length;
		const score = Math.round(
			strongTerms.reduce(
				(sum, term) => sum + Math.max(30 * grade(term, head, true), 10 * grade(term, body)),
				0
			) *
				(0.5 + coverage / 2)
		);
		found.set(`template:${t.name}`, {
			kind: 'template',
			slug: t.name,
			name: t.title,
			status: 'template',
			score,
			quality: strongTerms.reduce((sum, term) => sum + best(term), 0),
			confidence: 'niedrig',
			matched,
			reasons: [t.description, `Besteht aus: ${t.uses.join(', ')}`],
			cautions: []
		});
	}

	// Nur, wer mindestens halb so gut trifft wie der Beste, bleibt im Rennen: Bei einem klaren
	// Treffer stehen keine Mitläufer daneben.
	const all = [...found.values()].sort((a, b) => b.score - a.score);
	const top = all[0]?.score ?? 0;
	const ranked = all.filter((c) => c.score >= 15 && c.score >= top / 2);
	for (const c of ranked)
		c.confidence =
			ranked.length === 1 && c.score >= 30 ? 'hoch' : c.score >= 30 ? 'mittel' : 'niedrig';

	// Eine bekannte Lücke, die mindestens so gut trifft wie der beste Kandidat, gewinnt: „Tabs“
	// trifft den Satz „Tabs: dafür gibt es keine Komponente“ genauer als jede Komponente.
	const bestGap = gaps.sort((a, b) => b.score - a.score)[0];
	const gapWins = Boolean(bestGap) && bestGap.score >= Math.max(0.5, ranked[0]?.quality ?? 0);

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
			: ranked.slice(0, Math.max(1, Math.min(5, limit))).map(({ quality: _quality, ...c }) => c);
	const knownGaps = gaps
		.filter((g) => g.score >= (bestGap?.score ?? 1))
		.map(({ source, text }) => ({ source, text }));
	const next = {
		keine: knownGaps.length
			? 'Bekannte Lücke: Das Designsystem hat dafür keine Komponente (Beleg in knownGaps). Nichts nachbauen; der Person die Lücke nennen und fragen, wie es weitergehen soll.'
			: 'Keine Komponente passt sicher. Nichts nachbauen: Die Lücke der Person nennen und fragen, ob es ein vorhandener Baustein werden soll oder ein Wunsch an das Designsystem ist.',
		mehrere:
			'Mehrere Kandidaten. Die Person entscheiden lassen: Kandidaten mit Grund nennen, keinen Favoriten setzen, nach dem Zweck fragen.',
		unsicher:
			'Ein Kandidat, aber schwach belegt. Als Frage stellen: Passt er, oder ist es eine Lücke? Vorher zds component <slug> --detail brief lesen.',
		eindeutig:
			'Ein klarer Kandidat. Trotzdem als Vorschlag nennen und bestätigen lassen; vor dem Bauen zds component <slug> lesen.'
	}[result];
	return { query: String(text ?? ''), terms, result, candidates, knownGaps, next };
}
