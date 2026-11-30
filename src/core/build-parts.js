// @ts-check
// Seite planen, Einzelteile: Teile einer Idee auflösen, Start-Vorlage wählen, Gerüst ohne Vorlage (kitSkeleton).
// Der Ablauf selbst (build, buildPlan) steht in build.js.
import { FIT_MIN, queryTerms, suggestFor } from './suggest.js';
import { proposeSkeleton, skeletonLines, countOf } from './skeleton.js';
import { aliasesOf } from './markdown.js';
import { COMPONENTS } from './registry.js';
import { PLACEHOLDER_WORDS } from './plan.js';
import { listTemplates, skeletons } from './templates.js';

/** Layout-Grundbausteine: Sie stehen in jeder Seite und zählen bei build nicht als Fund. */
export const FOUNDATION = ['page', 'page-header', 'section', 'grid', 'stack', 'icon'];

/**
 * Ergänzungen, die zeit.de-Seiten tragen, aber nicht brauchen: build schlägt sie vor, wenn die
 * Start-Vorlage sie hat und die Idee sie nicht nennt. Das Gerüst der Vorlage (Artikel, Teaser …) zählt nicht.
 */
export const EXTRAS = [
	'breadcrumbs',
	'newsletter-signup',
	'topicbox',
	'article-tags',
	'pager',
	'search-counter'
];

/** Ablauf und Regeln, die build ohne Idee ausgibt (wie Astryx' Playbook). */
export const PLAYBOOK = {
	title: 'Eine Seite mit dem ZEIT-Designsystem bauen',
	steps: [
		{
			title: 'Startpunkt finden',
			command: 'zds build "<was du baust, Teile mit Komma oder Zeilen>"'
		},
		{
			title: 'Vorlage übernehmen',
			command: 'zds template <seite>',
			text: 'Rahmen, Reihenfolge und Abstände der Abschnitte behalten; Inhalte und ganze Abschnitte ersetzen (aus Blocks) oder weglassen.'
		},
		{
			title: 'Fehlende Teile ergänzen',
			command: 'zds template <block>, zds render <komponente>',
			text: 'Blocks in einen Abschnitt setzen (zds render section) und ihren Aufbau behalten; einzelne Bausteine nur aus render.'
		},
		{
			title: 'Prüfen und ansehen',
			command: 'zds check <datei>, zds inspect <datei>',
			text: 'Befunde beheben, die Bilder bei 320, 768 und 1280 px wirklich ansehen.'
		}
	],
	rules: [
		'Jede Seite beginnt mit einer Seiten-Vorlage; passt keine, mit zds render page und je Abschnitt zds render section. Nie eine Seite frei auslegen.',
		'Rahmen, Reihenfolge und Abstände der Abschnitte behalten; Inhalte und ganze Abschnitte ersetzen (aus Blocks) oder weglassen.',
		'Kein eigenes Raster, kein eigener Container, kein eigener Stapel: grid, section und stack.',
		'Kein style-Attribut und keine festen Werte; eigenes CSS nur zum Platzieren, mit Tokens.',
		'Passt nichts, die Lücke nennen statt nachbauen; Platzhalter ersetzen oder im Bericht nennen.'
	]
};

/** Wörter, die auf ein Formular deuten; ohne sie sind Name, Datum, Ort Inhalt einer Seite. */
const FORM_TEXT =
	/formular|feld|eingabe|eingeben|ausfüll|eintrag|registrier|login|passwort|anmeld|bestell|ändern/i;

/**
 * Ein Satz, warum der Seitenrahmen der Start ist.
 * @param {import('./suggest.js').PagePlan} plan
 */
export function fallbackReason(plan) {
	const best = plan.ranked[0];
	if (plan.intent === 'part')
		return 'Ein Teil, keine ganze Seite: im Seitenrahmen bauen oder in die Seite setzen, auf der er stehen soll.';
	if (plan.intent === 'edit')
		return 'Eine Änderung ohne genannte Seite: die bestehende Seite behalten und nur den Teil ergänzen.';
	if (plan.flow.length)
		return `Ein Ablauf („${plan.flow.join(' ')}“), für den es keine Seiten-Vorlage gibt: Start ist der Seitenrahmen, darin das Formular nach dem Rezept form.`;
	if (plan.unknown.length)
		return `Keine Seiten-Vorlage kennt eine Seite „${plan.unknown.join(' ')}“ (Passung ${plan.fit}): Start ist der leere Seitenrahmen, die Abschnitte kommen aus Blocks und Komponenten.`;
	return best
		? `Keine Vorlage passt klar (Passung ${plan.fit} unter ${FIT_MIN}); am nächsten ${best.title} wegen ${best.evidence
				.slice(0, 2)
				.map((e) => `„${e.word}“`)
				.join(', ')}.`
		: 'Kein Wort der Idee trifft eine Seiten-Vorlage.';
}

/** Ab dieser Punktzahl trifft ein Kandidat mit Sicherheit „mittel“ oder „hoch“ (suggest.js). */
const GOOD_SCORE = 30;

/** Anteil der gefundenen Teile, den eine Vorlage enthalten muss, um nach den Teilen Start zu sein. */
const PART_SHARE = 0.6;

/**
 * @typedef {{ pages: any[], blocks: any[], entries: any[], pure?: Map<string, any> }} Catalog  Vorlagen
 *   und Komponenten für die Planung; pure ist der Zwischenspeicher der Vorauswahl ohne Seitenbezug
 * @typedef {{ part: string, query: string, result: string, candidates: any[], knownGaps: { source: string, text: string }[], viaPage?: boolean, frame?: string[] | null, field?: boolean, host?: string }} PartResult
 */

/** Mengen sagen nichts über den Baustein. */
const QUANTITY_WORD =
	/^(?:\d+|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|mehrere|viele|einige)$/;

/**
 * Teilt einen Teil an „und“, wenn beide Seiten je eine andere Komponente sicher treffen und der
 * beste Kandidat des Ganzen nicht auf beiden Seiten Kandidat ist: „Aufmacher und Artikel“ sind zwei
 * Teile, „Fragen und Antworten“ (FAQ) oder „Plus und Minus“ (Stepper) einer.
 * @param {string} part @param {(part: string) => PartResult} ask
 * @returns {PartResult[]}
 */
function splitAnd(part, ask) {
	const whole = ask(part);
	const pieces = part.split(/\s+und\s+/i);
	if (pieces.length < 2) return [whole];
	const covers = (/** @type {any} */ c, /** @type {PartResult} */ side) =>
		side.candidates.some((x) => x.slug === c.slug);
	for (let i = 1; i < pieces.length; i++) {
		const left = ask(pieces.slice(0, i).join(' und '));
		const right = ask(pieces.slice(i).join(' und '));
		const [a, b] = [left.candidates[0], right.candidates[0]];
		const top = whole.candidates[0];
		// Findet die rechte Seite nichts und erklärt der Kandidat des Ganzen keins ihrer Wörter
		// („Newsletter-Anmeldung und drei weiterführende Artikel“), ist sie ein eigener Teil: sonst
		// verschwände sie hinter der linken.
		const orphan =
			a &&
			!b &&
			a.score >= GOOD_SCORE &&
			a.slug === top?.slug &&
			!right.knownGaps.length &&
			queryTerms(right.part).some((t) => !QUANTITY_WORD.test(t) && !top.matched.includes(t));
		if (orphan) return [...splitAnd(left.part, ask), right];
		if (!a || !b || a.slug === b.slug || a.score < GOOD_SCORE || b.score < GOOD_SCORE) continue;
		if (top && top.score >= GOOD_SCORE && covers(top, left) && covers(top, right)) return [whole];
		return [...splitAnd(left.part, ask), ...splitAnd(right.part, ask)];
	}
	return [whole];
}

/**
 * Keine Lücke, wo eine Seiten-Vorlage das Wort trägt: „Videos“ trifft den Satz „Für Videos: dafür
 * gibt es noch keine Komponente“ des Audio Players, aber es gibt die Vorlage video (und ihre
 * Teaser). Dann ist der Teil ein Hinweis auf diese Seite, keine Lücke.
 * Nennt der Teil die Start-Vorlage selbst („Titelgeschichte“ auf der Ausgabe), steckt er schon darin.
 * @param {PartResult} p @param {any[]} pages @param {string} start @param {string[]} [topic]
 * @returns {PartResult}
 */
function withoutFalseGap(p, pages, start, topic = []) {
	if (p.result !== 'keine') return p;
	const page = suggestFor(p.query, [], pages, { limit: 1, focus: { topic } }).candidates[0];
	if (!page || page.score < GOOD_SCORE) return p;
	if (page.slug === start) {
		// Nur wenn die Vorlage jedes Wort des Teils trägt: „Tabs für Profil und Abo“ trifft die Konto-Seite
		// über Profil und Abo, Tabs hat sie nicht. Das bleibt eine Lücke.
		const own = pages.find((x) => x.name === start);
		if (!carriesWords(own, partWords(p.part))) return p;
		return { ...p, result: 'vorlage', candidates: [], knownGaps: [] };
	}
	return { ...p, result: 'unsicher', candidates: [page], knownGaps: [], viaPage: true };
}

/** Wörter eines Teils, die für carriesWords zählen: ab vier Buchstaben, klein. @param {string} part */
export const partWords = (part) => part.toLowerCase().match(/[a-zäöüß]{4,}/g) ?? [];

/**
 * Trägt die Vorlage jedes dieser Wörter in Titel, Beschreibung oder Schlüsselwörtern? Verglichen wird
 * der Stamm ohne Endung („Autorinnen“ → „autor“). Ohne Vorlage trägt sie nichts.
 * @param {{ title: string, description: string, keywords?: string[] } | undefined} t
 * @param {string[]} words  aus partWords
 */
export function carriesWords(t, words) {
	const text = t ? `${t.title} ${t.description} ${(t.keywords ?? []).join(' ')}`.toLowerCase() : '';
	const stem = (/** @type {string} */ w) => w.replace(/(innen|in|en|er|e|n|s)$/, '');
	return words.every((w) => text.includes(stem(w)));
}

/**
 * Ohne Start-Vorlage fehlt der Zusammenhang, in dem allgemeine Wörter tragen („neueste Artikel“ auf
 * einer Übersicht sind Teaser untereinander). Findet ein Teil gar nichts und benennt die Redaktion
 * keine Lücke, wird er noch einmal im Zusammenhang aller Seiten-Vorlagen gesucht; zählt nur, wenn
 * dabei ein Block sicher trifft, denn Blocks sind an zeit.de gemessene Kombinationen.
 * @param {PartResult} p @param {any[]} blocks @param {any[]} entries @param {any[]} pages
 * @returns {PartResult}
 */
function withOverviewBlock(p, blocks, entries, pages) {
	if (p.result !== 'keine' || p.knownGaps.length) return p;
	const uses = [...new Set(pages.flatMap((t) => t.uses))];
	const s = suggestFor(p.query, entries, blocks, { limit: 3, context: { uses } });
	const top = s.candidates[0];
	return top?.kind === 'block' && top.score >= GOOD_SCORE
		? { ...p, result: s.result, candidates: s.candidates }
		: p;
}

/**
 * Felder eines Formulars als eine Zeile: „grid halves (input Vorname, input Nachname), input E-Mail, …“.
 * @param {import('./skeleton.js').SkeletonNode[]} fields
 */
export const formLine = (fields) =>
	`${fields
		.map((f) => {
			const name = (/** @type {import('./skeleton.js').SkeletonNode} */ n) =>
				`${n.slug}${(n.vars ?? []).find((v) => v.startsWith('label='))?.replace('label=', ' ') ?? ''}`;
			return f.slug === 'grid'
				? `grid halves (${(f.children ?? []).map(name).join(', ')})`
				: name(f);
		})
		.join(
			', '
		)}; alles in einem stack, im Bauplan von den rohen Zeilen "<form>" und "</form>" umschlossen (Rezept form)`;

/** Wort, mit dem ein Teil den Aufmacher nennt: das erste Wort der Eigenschaft lead des Teasers. */
const leadWord = () =>
	(COMPONENTS.get('teaser')?.def.props.lead?.description ?? '').split(/\s/)[0].toLowerCase();

/**
 * Kurzname eines Abschnitts der Vorlage für „ergänzen nach …“; ohne Überschrift mit seiner Stelle.
 * @param {import('./skeleton.js').SkeletonNode} n @param {number} [i]
 */
const regionName = (n, i = 0) =>
	n.heading
		? `${n.slug} „${n.heading}“`
		: `${i + 1}. im Inhalt: ${[n.slug, ...(n.vars ?? [])].join(' ')}`;

/**
 * Gerüst im Bausatz. Mit klarer Vorlage ihr Gerüst und je Teil, wo er hingehört; ohne Vorlage oder
 * bei schwacher Passung (`closest`) ein Vorschlag aus den Teilen nach den Entscheidungen der
 * Vorlagen. Ein einzelner Teil (intent part) ist keine Seite und bekommt keins.
 * @param {{ intent: string, head: string, query?: string, start: { name: string, basis: string }, perPart: PartResult[] }} input
 * @returns {{ basis: 'template' | 'proposal', name: string, lines: string[], nodes?: import('./skeleton.js').SkeletonNode[], notes: import('./skeleton.js').SkeletonNote[] } | null}
 */
export function kitSkeleton({ intent, head, query = '', start, perPart }) {
	if (intent === 'part') return null;
	const { outlines, facts } = skeletons();
	const top = (/** @type {PartResult} */ p) => p.candidates[0];
	if (start.basis === 'direct' || intent === 'edit') {
		const nodes = outlines.get(start.name) ?? [];
		const main =
			nodes.find((n) => n.slug === 'page')?.children?.filter((n) => n.slot === 'Inhalt') ?? nodes;
		const slugsIn = (/** @type {import('./skeleton.js').SkeletonNode} */ n) => {
			/** @type {Set<string>} */
			const out = new Set();
			const visit = (/** @type {any} */ x) => {
				if (x.slug) out.add(x.slug);
				(x.children ?? []).forEach(visit);
			};
			visit(n);
			return out;
		};
		const all = slugsIn({ children: nodes });
		/** Abschnitt, der alle diese Bausteine enthält, als Name. @param {string[]} slugs */
		const region = (slugs) => {
			const i = main.findIndex((n) => slugs.every((s) => slugsIn(n).has(s)));
			return i >= 0 ? regionName(main[i], i) : '';
		};
		const before = [...main]
			.reverse()
			.find((n) => ![...slugsIn(n)].some((s) => facts.last.includes(s)));
		const uses = new Set(listTemplates({ kind: 'page' }).find((t) => t.name === start.name)?.uses);
		const has = (/** @type {string} */ s) => all.has(s) || uses.has(s);
		/** @type {import('./skeleton.js').SkeletonNote[]} */
		const notes = perPart.map((p) => {
			const c = top(p);
			if (p.result === 'rahmen') return { part: p.part, note: frameNote(p), action: 'frame' };
			if (p.result === 'keine') return { part: p.part, note: 'Lücke', action: 'gap' };
			if (p.result === 'vorlage' || !c)
				return {
					part: p.part,
					note: `steckt in der Vorlage ${start.name}${p.host ? ` (in ${p.host})` : ''}`,
					action: 'inside'
				};
			const inside =
				c.kind === 'template'
					? c.slug === start.name
					: c.kind === 'block'
						? [...slugsIn({ children: outlines.get(c.slug) ?? [] })].every((s) => has(s))
						: has(c.slug);
			if (inside) {
				const at = region(
					c.kind === 'block'
						? [...slugsIn({ children: outlines.get(c.slug) ?? [] })].filter((x) => x !== 'section')
						: [c.slug]
				);
				return {
					part: p.part,
					note: `steckt in der Vorlage ${start.name}${at ? ` (${at})` : ''}`,
					action: 'inside'
				};
			}
			// Ein Baustein der Vorlage kann den Teil selbst tragen: „großes Bild mit Bildunterschrift“
			// ist im Artikel das Bild im Artikelkopf (Eigenschaften image und caption).
			const host = [...all].find((slug) => coversPart(slug, p.part));
			if (host)
				return {
					part: p.part,
					note: `steckt in der Vorlage ${start.name} (in ${host})`,
					action: 'inside'
				};
			// Der Baustein steht schon im Ergebnis des Teils; nur eine Seite als Teil braucht ein Wort dazu.
			const what = c.kind === 'template' ? `, als Teaser wie Vorlage ${c.slug}` : '';
			return {
				part: p.part,
				note: `ergänzen${before ? ` nach ${regionName(before, main.indexOf(before))}` : ''}${what}`,
				action: 'add'
			};
		});
		return { basis: 'template', name: start.name, lines: skeletonLines(nodes), notes };
	}
	const lead = leadWord();
	// Überschriften aus Bruchstücken der Idee („Seite Abo verwalten“, „Hinweis Abo endet“) landeten
	// wörtlich auf den Seiten. Neutral „[Titel]“; nur ein Name in Anführungszeichen gilt als Titel.
	const quoted = /[„“"»«‚](.{2,60}?)[“”"«»‘]/.exec(query)?.[1]?.trim();
	const { nodes, notes } = proposeSkeleton({
		title: quoted ?? 'Titel',
		parts: perPart
			.filter((p) => p.result !== 'rahmen' && !headerPart(p))
			.map((p) => ({
				part: p.part,
				slug: top(p)?.slug,
				kind: top(p)?.kind,
				gap: p.result === 'keine',
				control: Boolean(/** @type {any} */ (p).flowNote),
				note: /** @type {any} */ (p).flowNote,
				lead: Boolean(lead) && p.part.toLowerCase().includes(lead)
			})),
		facts,
		defs: new Map([...COMPONENTS].map(([slug, e]) => [slug, e.def])),
		outlineOf: (name) => outlines.get(name) ?? []
	});
	neutralHeadings(nodes, perPart, quoted);
	// Der Vorschlag setzt den Page Header schon oben aus dem Kopf der Idee; ein Teil, der ihn nennt
	// („Seitenkopf mit Titel und kurzem Text“), ist dieser und kein zweiter.
	/** @type {import('./skeleton.js').SkeletonNote[]} */
	const frameNotes = perPart
		.filter((p) => p.result === 'rahmen' || headerPart(p))
		.map((p) => ({
			part: p.part,
			note: p.result === 'rahmen' ? frameNote(p) : 'steckt im page-header oben (Titel und Text)',
			action: p.result === 'rahmen' ? 'frame' : 'inside'
		}));
	return {
		basis: 'proposal',
		name: start.name,
		lines: skeletonLines(nodes),
		nodes,
		notes: [...notes, ...frameNotes]
	};
}

/**
 * Gerüst-Vorschlag ohne Wörter der Idee als Überschrift: Abschnitte heißen „[Titel]“ und nennen
 * ihren Teil dahinter; ein Abschnitt nur um eine Lücke fällt weg (die Lücke bleibt an ihrer Stelle).
 * @param {import('./skeleton.js').SkeletonNode[]} nodes @param {PartResult[]} perPart
 * @param {string | undefined} quoted  Seitentitel aus der Idee, ohne Klammern
 */
function neutralHeadings(nodes, perPart, quoted) {
	const fromPart = new Map(
		perPart.map((p) => [p.part.charAt(0).toUpperCase() + p.part.slice(1), p.part])
	);
	const visit = (/** @type {import('./skeleton.js').SkeletonNode[]} */ list) =>
		list.forEach((n, i) => {
			if (n.h1 && quoted) n.heading = quoted;
			const part = n.slug === 'section' && n.heading ? fromPart.get(n.heading) : undefined;
			if (part && n.children?.length === 1 && n.children[0].gap)
				list[i] = { ...n.children[0], slot: n.slot };
			else if (part) Object.assign(n, { heading: '[Titel]', note: `für „${part}“` });
			if (list[i].children) visit(/** @type {any} */ (list[i].children));
		});
	visit(nodes);
}

/** @param {PartResult} p */
const headerPart = (p) => p.candidates[0]?.slug === 'page-header';

/** @param {PartResult} p */
const frameNote = (p) =>
	`steckt im Seitenrahmen (${(p.frame ?? []).join(', ')}), in jeder Vorlage und in zds render page schon enthalten`;

/**
 * Trägt die Komponente `slug` den Teil mit ihren Eigenschaften? Mindestens zwei Wörter und zwei
 * Drittel der Wörter des Teils stehen in ihrem Namen, Zweck oder ihren Eigenschaften.
 * @param {string} slug @param {string} part
 */
function coversPart(slug, part) {
	const e = COMPONENTS.get(slug);
	if (!e || FOUNDATION.includes(slug)) return false;
	const own = candidateWords({ kind: 'component', slug }, []);
	const terms = queryTerms(part).filter((t) => t.length >= 4 && !QUANTITY_WORD.test(t));
	const covered = terms.filter((t) =>
		own.some((w) => w === t || (t.length >= 5 && w.startsWith(t.slice(0, 5))))
	);
	return covered.length >= 2 && covered.length * 3 >= terms.length * 2;
}

/** Wörter aus Ideen für Stücke eines Kopfs, die in keiner Definition stehen. */
const PART_SYNONYMS = /** @type {Record<string, string>} */ ({
	vorspann: 'anriss',
	teaser: 'anriss',
	unterzeile: 'anriss',
	autor: 'autorin',
	autorinnen: 'autorin',
	autoren: 'autorin',
	autorenzeile: 'autorin',
	uberschrift: 'titel',
	headline: 'titel',
	dachzeile: 'kicker',
	spitzmarke: 'kicker',
	erscheinungsdatum: 'datum',
	// Autoren- und Serienkopf (Runde 4, 30.11.2026): build meldete Lücken für Angaben, die der Kopf hat.
	biografie: 'bio',
	vita: 'bio',
	kurzvita: 'bio',
	schwerpunkte: 'topics',
	funktion: 'role',
	position: 'role',
	folgen: 'follow',
	bluesky: 'contacts',
	instagram: 'contacts',
	facebook: 'contacts',
	plattformen: 'contacts',
	kontakt: 'contacts',
	kontakte: 'contacts',
	wochentlich: 'frequency',
	erscheint: 'frequency',
	erscheinungsweise: 'frequency',
	montags: 'frequency',
	dienstags: 'frequency',
	mittwochs: 'frequency',
	donnerstags: 'frequency',
	freitags: 'frequency'
});

/**
 * Nennt der Teil nur Stücke eines Kopfs (Komponente `slug` mit h1, etwa article-header)? Jedes Wort
 * des Teils ist der Name einer Eigenschaft (englisch oder als Platzhalter-Wort), eines Teils der
 * Anatomie oder ein anderer Name der Komponente. Anders als coversPart reicht ein Wort: „Titel“.
 * @param {string} slug @param {string} part
 */
export function namesPart(slug, part) {
	const e = COMPONENTS.get(slug);
	if (!e || !/-header$/.test(slug) || !(e.def.props.title || e.def.props.name)) return false;
	const names = new Set(
		queryTerms(
			[
				...Object.keys(e.def.props).flatMap((k) => [
					k,
					PLACEHOLDER_WORDS[/** @type {keyof typeof PLACEHOLDER_WORDS} */ (k)] ?? ''
				]),
				...(e.def.anatomy?.parts ?? []).map((/** @type {any} */ a) => a.label ?? ''),
				...aliasesOf(e.md)
			].join(' ')
		)
	);
	const terms = queryTerms(part).filter((t) => !QUANTITY_WORD.test(t));
	return (
		terms.length > 0 &&
		terms.length <= 3 &&
		terms.every((t) => names.has(t) || names.has(PART_SYNONYMS[t] ?? ''))
	);
}

/** Bausteine, die fast jede Seiten-Vorlage hat (Seitenkopf, Fuß, Sprunglink …). @param {any[]} pages */
const commonSlugs = (pages) =>
	[...COMPONENTS.keys()].filter(
		(slug) => pages.filter((p) => p.uses.includes(slug)).length >= pages.length * 0.75
	);

/**
 * Wörter, mit denen ein Baustein sich beschreibt: Namen, Zweck, Eigenschaften (Komponente) oder
 * Titel, Schlüsselwörter und Beschreibung (Block). Für die Frage, ob ein Teil nur ein Stück davon
 * nennt („Kopf mit Spitzmarke, Titel, Autorin“: Titel und Autorin gehören zum Artikelkopf).
 * @param {any} c  Kandidat
 * @param {any[]} blocks
 */
function candidateWords(c, blocks) {
	const e = c.kind === 'component' ? COMPONENTS.get(c.slug) : null;
	if (e)
		return queryTerms(
			[
				e.def.slug,
				e.def.name,
				e.def.summary,
				...aliasesOf(e.md),
				...Object.entries(e.def.props).flatMap(([k, p]) => [k, p.description ?? ''])
			].join(' ')
		);
	const b = blocks.find((t) => t.name === c.slug);
	return b ? queryTerms(`${b.title} ${b.description} ${(b.keywords ?? []).join(' ')}`) : [];
}

/**
 * Bausteine eines Kandidaten ohne Gerüst (section, stack, grid) und ohne, was jede Seite hat.
 * @param {any} c @param {any[]} blocks @param {Set<string>} common
 */
function slugsOf(c, blocks, common) {
	const own = c.kind === 'block' ? (blocks.find((t) => t.name === c.slug)?.uses ?? []) : [c.slug];
	return own.filter((s) => !['section', 'stack', 'grid'].includes(s) && !common.has(s));
}

/**
 * Teile einer Idee in der Reihenfolge der Idee, je mit dem Ergebnis der Vorauswahl im Zusammenhang
 * der Vorlage `startTemplate` (ohne: ohne Vorlage).
 * - Teile, die nur den Seitenrahmen nennen, sind `rahmen`: Kopf, Fuß und Sprunglink stecken in
 *   jeder Vorlage und in zds render page.
 * - Zählt ein Teil nach „mit“ auf („Kopf mit Spitzmarke, Titel, Autorin und Datum“), gehören die
 *   folgenden Teile desselben Abschnitts (bis zum Semikolon) dazu, solange sie nur Stücke des
 *   gefundenen Bausteins nennen oder allein nichts finden.
 * - Ein Formular mit Feldern in Klammern („Anrede als Auswahl, Anmerkung mehrzeilig“) bekommt die
 *   Felder, die einen anderen Formular-Baustein brauchen, als eigene Teile dahinter.
 * @param {import('./suggest.js').PagePlan} plan
 * @param {any} startTemplate
 * @param {Catalog} catalog
 * @returns {PartResult[]}
 */
export function resolveParts(plan, startTemplate, { pages, blocks, entries, pure: pureCache }) {
	const text = plan.idea.parts.join(', ');
	const startName = startTemplate?.name ?? 'page';
	const context = {
		uses: startTemplate?.uses ?? [],
		common: commonSlugs(pages),
		describes: startTemplate
			? `${startTemplate.description} ${startTemplate.keywords.join(' ')}`
			: '',
		form:
			FORM_TEXT.test(text) ||
			Boolean(
				startTemplate?.uses.some(
					(/** @type {string} */ slug) => COMPONENTS.get(slug)?.def.category === 'Formular'
				)
			),
		terms: plan.intent === 'page' ? plan.idea.headTerms : [],
		topic:
			plan.intent === 'page'
				? plan.idea.terms.filter((wt) => wt.position === 'core').map((wt) => wt.term)
				: []
	};
	const pageWords = new Set(plan.intent === 'page' ? [] : (plan.namedWords[startName] ?? []));
	/** @type {Map<string, PartResult>} */
	const asked = new Map();
	/** @param {string} part @returns {PartResult} */
	const ask = (part) => {
		const known = asked.get(part);
		if (known) return known;
		const query = part
			.split(/([^A-Za-zÄÖÜäöüß0-9]+)/)
			.filter((w) => !pageWords.has(w.toLowerCase()))
			.join('');
		// Das Thema zählt schwach nur in den übrigen Teilen, nicht im Kopf der Idee selbst.
		const own =
			plan.idea.head && part.includes(plan.idea.head) ? { ...context, topic: [] } : context;
		const s = suggestFor(query, entries, blocks, { limit: 3, context: own });
		// Plan und Vorauswahl sollen dasselbe sagen (Runde 21/22: „Themen-Links in einer Reihe“ ergab in
		// suggest topic-row, im Plan carousel, weil die Start-Vorlage carousel nutzt). Ist die Vorauswahl
		// ohne Seitenbezug eindeutig oder sicherer, gewinnt sie; der Kandidat der Vorlage bleibt dahinter.
		const plain = suggestFor(query, entries, blocks, {
			limit: 3,
			focus: { topic: own.topic, common: context.common, uses: context.uses }
		});
		const rank = (/** @type {any} */ c) => ({ hoch: 3, mittel: 2, niedrig: 1 })[c?.confidence] ?? 0;
		// Die Vorauswahl ganz ohne Seitenbezug, wie `zds suggest` sie gibt: Ist sie eindeutig und sicher
		// (ein Name fällt wörtlich: „Kasten Mehr zum Thema“ → topicbox), gilt sie auch im Plan (Runde 8).
		const pure = pureSuggest(query, entries, blocks, pureCache);
		// Wörtlich heißt: Eine Wendung in Anführungszeichen aus dem Zweck des Bausteins („Mehr zum Thema“)
		// steht so im Teil. „Box mit den wichtigsten Themen“ ist kein Name und bleibt beim Seitenbezug.
		const quotedIn = (/** @type {any} */ c) =>
			[...String(c?.reasons?.[0] ?? '').matchAll(/„([^“]+\s[^“]+)“/g)].some((m) =>
				part.toLowerCase().includes(m[1].toLowerCase())
			);
		const literal =
			pure.result === 'eindeutig' &&
			pure.candidates[0]?.confidence === 'hoch' &&
			quotedIn(pure.candidates[0])
				? pure.candidates[0]
				: null;
		// Eine Anzahl ab zwei („zwölf Folgen“) meint nie einen Baustein, den es je Seite nur einmal gibt
		// (Regel …/one: Seitenkopf, Autorenkopf). Runde 8: „zwölf Folgen“ ergab zwölf Seitenköpfe.
		const many = (countOf(part) ?? 0) >= 2;
		const single = (/** @type {any} */ c) =>
			c?.kind === 'component' &&
			(COMPONENTS.get(c.slug)?.def.rules ?? []).some((/** @type {any} */ r) =>
				/\/one(?:-h1)?$/.test(r.id)
			);
		if (many) dropCandidates(single, s, plain);
		// Eine Anzahl auf einer Seite ohne Formular zählt Inhalte („Auswahl der Redaktion mit drei
		// Beiträgen“), keine Felder: Formular-Bausteine fallen dort heraus.
		if (many && !context.form) {
			dropCandidates(isFormComponent, s, plain, pure);
			if (!s.candidates.length) s.result = 'keine';
		}
		// „Auswahl Sortieren“, „Land auswählen“, „Dropdown …“ nennt das Auswahlmenü beim Namen. Der
		// Search Counter trägt die Sortierung nur über Suchtreffern (Runde 8: Sortieren auf einer Serienseite).
		const menu =
			(/dropdown|auswahlmen(?:ü|ue)|ausw(?:ä|ae)hlen/i.test(part) ||
				(/(?:^|\s)auswahl(?:\s|$)/i.test(part) && part.trim().split(/\s+/).length <= 3)) &&
			COMPONENTS.has('select')
				? (pure.candidates.find((c) => c.slug === 'select') ??
					componentCandidate('select', { confidence: 'mittel' }))
				: null;
		if (menu) {
			const rest = [...plain.candidates, ...s.candidates].filter(
				(c, i, all) => c.slug !== 'select' && all.findIndex((x) => x.slug === c.slug) === i
			);
			const result = {
				part,
				query,
				result: 'mehrere',
				candidates: [menu, ...rest].slice(0, 3),
				knownGaps: s.knownGaps
			};
			asked.set(part, result);
			return result;
		}
		// Ein Teil ist nie die Seite selbst: Trifft er nur über Wörter der Start-Vorlage („Tabs für Profil
		// und Abo“ auf der Konto-Seite), ist die Vorlage kein Kandidat. Sonst verschwindet eine echte Lücke
		// hinter „steckt in der Vorlage“.
		const self = (/** @type {any} */ c) => c?.kind === 'template' && c.slug === startName;
		if (s.candidates.some(self) || plain.candidates.some(self)) {
			dropCandidates(self, s, plain);
			if (!s.candidates.length) s.result = 'keine';
			if (!plain.candidates.length) plain.result = 'keine';
		}
		const top = literal && !(many && single(literal)) ? literal : plain.candidates[0];
		if (literal && top === literal) plain.result = 'eindeutig';
		/** @type {PartResult} */
		const result =
			top &&
			// Ausnahme: Formular-Bausteine auf Seiten ohne Formular („Name“ der Autorin ist Inhalt, kein Feld).
			!(isFormComponent(top) && !context.form) &&
			top.slug !== s.candidates[0]?.slug &&
			(plain.result === 'eindeutig' || rank(top) > rank(s.candidates[0]))
				? {
						part,
						query,
						result: plain.result,
						candidates: [top, ...s.candidates.filter((c) => c.slug !== top.slug)].slice(0, 3),
						knownGaps: s.knownGaps
					}
				: { part, query, result: s.result, candidates: s.candidates, knownGaps: s.knownGaps };
		asked.set(part, result);
		return result;
	};
	const sources = plan.parts.length ? plan.parts : [plan.idea.parts.length ? text : ''];
	/** @type {PartResult[]} */
	const out = [];
	for (let i = 0; i < sources.length; i++) {
		const part = sources[i];
		const frame = plan.frame[i];
		if (frame) {
			out.push({ part, query: part, result: 'rahmen', candidates: [], knownGaps: [], frame });
			continue;
		}
		const head = ask(part);
		const c = head.candidates[0];
		// Aufzählung nach „mit“: Folgeteile desselben Abschnitts gehören dazu, solange sie nur Stücke
		// des Bausteins nennen.
		// „jede mit Bild, Name …“ beschreibt die Stücke des Teils davor, bis zum Ende des Abschnitts.
		let joined = part;
		let each = false;
		const same = () =>
			i + 1 < sources.length && plan.groups[i + 1] === plan.groups[i] && !plan.frame[i + 1];
		if (
			(c && c.score >= GOOD_SCORE && /\smit\s/i.test(part)) ||
			(same() && EACH.test(sources[i + 1]))
		) {
			const own = new Set(c ? candidateWords(c, blocks) : []);
			while (same()) {
				const next = sources[i + 1];
				each ||= EACH.test(next);
				const r = ask(next);
				const terms = queryTerms(next);
				const covered = terms.filter((t) =>
					[...own].some((w) => w === t || (t.length >= 5 && w.startsWith(t.slice(0, 5))))
				);
				const belongs =
					each ||
					(!r.candidates.length && terms.length <= 2) ||
					(Boolean(c) && r.candidates[0]?.slug === c?.slug) ||
					(terms.length > 0 && covered.length * 2 >= terms.length);
				if (!belongs) break;
				joined += `, ${next}`;
				i++;
			}
		}
		const pieces =
			joined === part ? splitAnd(part, ask) : [{ ...head, part: joined, query: joined }];
		for (const p of pieces) {
			out.push(p);
			out.push(...formFields(p, ask));
		}
	}
	return out
		.map((p) => withoutFalseGap(p, pages, startName, context.topic))
		.map((p) => (startTemplate ? p : withOverviewBlock(p, blocks, entries, pages)));
}

/**
 * Vorauswahl ohne Seitenbezug für einen Teil, mit Zwischenspeicher je build. Aus dem Speicher immer eine
 * Kopie: ask() filtert die Kandidaten danach an Ort und Stelle.
 * @param {string} query @param {any[]} entries @param {any[]} blocks @param {Map<string, any>} [cache]
 */
function pureSuggest(query, entries, blocks, cache) {
	let found = cache?.get(query);
	if (!found) {
		found = suggestFor(query, entries, blocks, { limit: 3 });
		cache?.set(query, found);
	}
	return { ...found, candidates: found.candidates.map((/** @type {any} */ c) => ({ ...c })) };
}

/** Ist der Kandidat ein Formular-Baustein (Komponente der Kategorie Formular)? @param {any} c */
const isFormComponent = (c) =>
	c?.kind === 'component' && COMPONENTS.get(c.slug)?.def.category === 'Formular';

/**
 * Kandidaten, auf die `drop` zutrifft, aus mehreren Ergebnissen der Vorauswahl streichen.
 * @param {(c: any) => boolean} drop @param {...{ candidates: any[] }} results
 */
function dropCandidates(drop, ...results) {
	for (const r of results) r.candidates = r.candidates.filter((c) => !drop(c));
}

/**
 * Kandidat für eine Komponente, die die Vorauswahl nicht (oder nicht vorn) hatte, aus ihrer Definition.
 * @param {string} slug @param {Record<string, unknown>} [extra]
 */
export function componentCandidate(slug, extra = {}) {
	const def = COMPONENTS.get(slug)?.def;
	return { kind: 'component', slug, name: def?.name, status: def?.status, score: 1, ...extra };
}

/** Ein Teil, der die Stücke des vorigen beschreibt: „jede mit Bild“, „je mit Datum“. */
const EACH = /^(?:je|jede|jeder|jedes|jeweils)\s/i;

/**
 * Felder in Klammern hinter einem Formular („Formular (Anrede als Auswahl, Vorname, Anmerkung
 * mehrzeilig)“), die einen anderen Formular-Baustein brauchen als das Formular selbst: als eigene
 * Teile direkt dahinter.
 * @param {PartResult} p @param {(part: string) => PartResult} ask
 * @returns {PartResult[]}
 */
function formFields(p, ask) {
	const top = p.candidates[0];
	const inner = p.part.match(/\(([^)]*)\)/)?.[1];
	if (!inner || !isFormComponent(top)) return [];
	/** @type {Set<string>} */
	const seen = new Set([top.slug]);
	return inner
		.split(',')
		.map((f) => f.trim())
		.filter((f) => f.length > 2)
		.map((f) => ask(f))
		.filter((r) => {
			const c = r.candidates[0];
			// Im Formular reicht ein schwächerer Treffer: Das Feld steht schon im Zusammenhang.
			if (!isFormComponent(c) || seen.has(c.slug) || c.score < GOOD_SCORE / 2) return false;
			seen.add(c.slug);
			return true;
		})
		.map((r) => ({ ...r, field: true }));
}

/**
 * Startpunkt nach den Teilen: die Seiten-Vorlage, die die meisten gefundenen Bausteine enthält.
 * Nur bei mindestens vier gefundenen Teilen, wenn sie mehr davon enthält als der Start nach den
 * Wörtern, mindestens PART_SHARE aller, und mindestens zwei, die nur sie enthält, mehr als
 * umgekehrt (sonst entscheidet ein einzelnes Karussell gegen die Wörter).
 * @param {import('./suggest.js').PagePlan} plan @param {PartResult[]} parts @param {any[]} pages
 * @returns {import('./suggest.js').PagePlan['start']}
 */
export function startByParts(plan, parts, pages) {
	const common = new Set(commonSlugs(pages));
	const blocks = listTemplates({ kind: 'block' });
	const found = parts
		// Felder eines Formulars zählen mit dem Formular, nicht einzeln.
		.filter(
			(p) => !['keine', 'rahmen', 'vorlage'].includes(p.result) && p.candidates[0] && !p.field
		)
		.map((p) => ({ part: p.part, slugs: slugsOf(p.candidates[0], blocks, common) }))
		.filter((p) => p.slugs.length);
	if (!found.length || !plan.start) return null;
	const score = (/** @type {any} */ t) =>
		found.filter((p) => p.slugs.every((s) => t.uses.includes(s)));
	const current = pages.find((t) => t.name === plan.start?.name);
	const mineParts = current ? score(current) : [];
	const mine = mineParts.length;
	const [best] = pages
		.filter((t) => plan.ranked.some((h) => h.name === t.name))
		.map((t) => ({ t, inside: score(t) }))
		.sort((x, y) => y.inside.length - x.inside.length);
	if (!best || best.t.name === current?.name) return null;
	const onlyBest = best.inside.filter((p) => !mineParts.includes(p)).length;
	const onlyMine = mineParts.filter((p) => !best.inside.includes(p)).length;
	if (
		found.length < 4 ||
		best.inside.length <= mine ||
		best.inside.length < found.length * PART_SHARE ||
		onlyBest < 2 ||
		onlyBest <= onlyMine
	)
		return null;
	const fit = Math.round((best.inside.length / found.length) * 100) / 100;
	return {
		name: best.t.name,
		basis: 'closest',
		fit,
		reason: `${best.t.title} passt wegen der Teile: ${best.inside.length} von ${found.length} stecken in der Vorlage (${[...new Set(best.inside.flatMap((p) => p.slugs))].join(', ')}); nach den Wörtern allein wäre es ${current?.title ?? plan.start.name} (${mine} von ${found.length}).`
	};
}

/**
 * Startpunkt unter FIT_MIN: Die Wörter allein reichen nicht, die nächste Vorlage (`plan.near`) ist
 * nur Start, wenn die Teile sie tragen. Die Teile werden dafür im Zusammenhang dieser Vorlage
 * gesucht (wie nach der Wahl); mindestens drei müssen etwas finden, davon mindestens PART_SHARE
 * und mindestens zwei in der Vorlage. So kommt ein Interview mit Bild und Schlagwörtern in den
 * Artikel, ein Kontaktformular aber nicht auf die Newsletter-Übersicht, nur weil beide „E-Mail“ sagen.
 * @param {import('./suggest.js').PagePlan} plan
 * @param {Catalog} catalog
 * @returns {import('./suggest.js').PagePlan['start']}
 */
export function startByNear(plan, catalog) {
	const common = new Set(commonSlugs(catalog.pages));
	const tried = plan.near
		.map((n) => {
			const t = catalog.pages.find((p) => p.name === n.name);
			if (!t) return null;
			const found = resolveParts(plan, t, catalog)
				.filter(
					(p) => !['keine', 'rahmen', 'vorlage'].includes(p.result) && p.candidates[0] && !p.field
				)
				.map((p) => slugsOf(p.candidates[0], catalog.blocks, common))
				.filter((slugs) => slugs.length);
			const inside = found.filter((slugs) => slugs.every((slug) => t.uses.includes(slug)));
			return { n, t, found, inside };
		})
		.filter(
			(x) =>
				x !== null &&
				x.found.length >= 3 &&
				x.inside.length >= 2 &&
				x.inside.length >= x.found.length * PART_SHARE
		);
	// Bei Gleichstand bleibt die Reihenfolge nach den Wörtern.
	const best = tried.sort((a, b) => (b?.inside.length ?? 0) - (a?.inside.length ?? 0))[0];
	if (!best) return null;
	return {
		...best.n,
		reason: `${best.t.title} passt nach den Wörtern nur knapp (Passung ${plan.fit} unter ${FIT_MIN}), aber die Teile tragen sie: ${best.inside.length} von ${best.found.length} stecken in der Vorlage (${[...new Set(best.inside.flat())].join(', ')}).`
	};
}
