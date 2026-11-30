// @ts-check
/**
 * Lernschleife: liest die Berichte der Agenten-Läufe und zählt gleiche Befunde zusammen. Das Ergebnis
 * ist ein Backlog nach Häufigkeit mit Belegen (Lauf, Aufgabe), z. B. „textarea / Komponente fehlt:
 * 15 von 15 Läufen von leserbrief“.
 *
 *   node evals/learn.mjs <ordner-mit-läufen> [weitere Ordner …] [--gaps zds-luecken.md] [--json] [--out backlog.md]
 *
 * Ein Lauf ist ein Ordner mit report.md; der Ordnername ist `<aufgabe>` oder `<aufgabe>-<nr>`.
 * Gelesen werden die Abschnitte Lücken, Ungeprüft und Reibung (Behelfe), dazu Tabellenzeilen mit
 * „Lücke“ und die Liste aus `zds gap` (--gaps).
 *
 * Gebündelt wird über Baustein (Slug) und Lückenart (GAP_CATEGORIES), nicht über den Wortlaut; Befunde
 * ohne Baustein über ein Thema (TOPICS). Lückenart und Thema kommen aus Stichwörtern im Satz; das ist
 * eine Schätzung, die Belege stehen deshalb dabei.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { GAP_CATEGORIES } from '../src/core/api.js';
import { COMPONENTS } from '../src/core/registry.js';

/** @typedef {'gap' | 'workaround' | 'unchecked'} Source */
/** @typedef {keyof typeof GAP_CATEGORIES} Category */
/** @typedef {{ run: string, task: string, source: Source, text: string, slug: string, topic: string, category: Category }} Finding */

/** Woher ein Befund stammt, für die Ausgabe. */
export const SOURCES = /** @type {const} */ ({
	gap: 'Lücke',
	workaround: 'Behelf',
	unchecked: 'Ungeprüft'
});

/** Überschrift eines Abschnitts → Quelle. Reihenfolge zählt: „Geprüft / Ungeprüft“ ist Ungeprüft. */
const SECTION_SOURCES = /** @type {[RegExp, Source][]} */ ([
	[/ungeprüft/i, 'unchecked'],
	[/lücke/i, 'gap'],
	[/reibung|hakte|gehakt|behelf|schwer/i, 'workaround']
]);

/** Sätze, die sagen, dass nichts fehlt. */
const NOTHING =
	/^(keine?[rs]?|nichts|–|-)\b[^.]{0,60}(fehlt|lücken?|gap marker|gesetzt|gehakt|offen)?[.!]?$|^keine?[rs]?\.?$/i;

/** Stichwörter je Lückenart; die erste passende Zeile gewinnt. */
const CATEGORY_WORDS = /** @type {[Category, RegExp][]} */ ([
	['accessibility', /tastatur|screenreader|fokus|kontrast|aria-|barriere|vorlese/i],
	['documentation', /\bdoku|unklar|nicht beschrieben|anleitung|steht nirgends|nicht erklärt/i],
	[
		'variant',
		/variante|eigenschaft|\bprops?\b|lässt sich nicht|lassen sich nicht|nicht setz|fest im markup|von hand|zustand fehlt|größe fehlt/i
	],
	[
		'layout',
		/layout|anordnung|spalte|raster|umbr[iu]ch|überl[aä]uf|nebeneinander|zu breit|zu schmal/i
	],
	['tokens', /\bfarbe|token|schriftgröße|schriftart|abstand/i],
	['component', /entwurf|fehlt|gibt es nicht|kein baustein|keine komponente|gap marker|lücke/i]
]);

/** Deutsche Wörter, mit denen Berichte einen Baustein nennen. Nur Eindeutiges; „Kopf“ allein fehlt bewusst. */
const GERMAN_NAMES = /** @type {Record<string, string>} */ ({
	karussell: 'carousel',
	akkordeon: 'accordion',
	aufklapper: 'accordion',
	auswahlfeld: 'select',
	auswahlmenü: 'select',
	dropdown: 'select',
	textfeld: 'input',
	eingabefeld: 'input',
	suchformular: 'search-form',
	brotkrumen: 'breadcrumbs',
	seitenkopf: 'page-header',
	artikelkopf: 'article-header',
	dialog: 'modal',
	toast: 'toast-message',
	merken: 'bookmark',
	lückenmarker: 'gap-marker',
	blätterleiste: 'pager'
});

/** Slugs, Namen und deutsche Wörter aller Bausteine, die längsten zuerst (text-button vor button). */
const NAMES = [...COMPONENTS.entries()]
	.flatMap(([slug, c]) => [
		[slug, slug],
		[String(c.def.name ?? slug).toLowerCase(), slug]
	])
	.concat(Object.entries(GERMAN_NAMES).filter(([, slug]) => COMPONENTS.has(slug)))
	.sort((a, b) => b[0].length - a[0].length);

/**
 * Themen für Befunde ohne Baustein, damit sie nicht in einem Sammeltopf landen. Schlüssel englisch,
 * Bezeichnung deutsch; die erste passende Zeile gewinnt, sonst „other“.
 */
export const TOPICS = /** @type {const} */ ({
	chart: 'Grafik oder Diagramm',
	fonts: 'Hausschriften nicht geladen',
	'dark-mode': 'Dunkelmodus nicht angesehen',
	'duplicate-ids': 'Doppelte ids',
	'asset-paths': 'Pfade zu CSS, Skript und Icons',
	'placeholder-images': 'Bilder sind Platzhalter',
	'image-not-viewed': 'Bild der Seite nicht angesehen',
	interaction: 'Bedienung im Browser nicht ausprobiert',
	'header-content': 'Beispielinhalte im Kopf',
	'invented-content': 'Inhalte erfunden oder Platzhalter',
	environment: 'Umgebung (python, sed, Xcode)',
	guide: 'Anleitung und Hilfe',
	other: 'Sonstiges'
});

const TOPIC_WORDS = /** @type {[keyof typeof TOPICS, RegExp][]} */ ([
	['chart', /diagramm|grafik|\bchart|balken|kurve/i],
	['fonts', /hausschrift|systemschrift|tablet gothic|tiemann|schrift(en)? .*(geladen|fehl)/i],
	['dark-mode', /dunkelmodus|dark ?mode|im dunkeln|dunkle ansicht/i],
	['duplicate-ids', /doppelte? ids?|ids? doppelt/i],
	['asset-paths', /pfade?\b|node_modules|dist\/|aufgelöst|auflösen|zielprojekt/i],
	[
		'placeholder-images',
		/(bild|foto|cover|titelseite)\w* .*(platzhalter|fehl|grau)|platzhalter\w*[- ](bild|svg|kreis)|graue/i
	],
	['image-not-viewed', /nicht angesehen|px-bild|screenshot/i],
	[
		'interaction',
		/browser|tastatur|screenreader|absenden|aufklappen|blättern|bedien|ausprobiert|nicht ausgeführt|verhalten/i
	],
	['header-content', /liveblog|themenzeile|beispiel-themen/i],
	[
		'invented-content',
		/erfunden|formuliert|beispieltext|vorlagentext|platzhalter|angenommen|von der redaktion/i
	],
	['environment', /python|xcode|\bsed\b/i],
	['guide', /anleitung|guide|--help|\bhilfe\b|\bdoku/i]
]);

/** Thema eines Befunds ohne Baustein. @param {string} text */
export function topicOf(text) {
	return TOPIC_WORDS.find(([, re]) => re.test(text))?.[0] ?? 'other';
}

const escape = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Der zuerst genannte Baustein im Satz, sonst ''. „page.html“ und „Seite“ zählen nicht als page.
 * @param {string} text
 */
export function slugOf(text) {
	const lower = text.toLowerCase();
	let best = { at: Infinity, slug: '', length: 0 };
	for (const [name, slug] of NAMES) {
		const re = new RegExp(`(?<![\\w-])${escape(name)}(?![\\w-]|\\.html)`, 'g');
		for (const m of lower.matchAll(re)) {
			const at = m.index ?? 0;
			// Früher im Satz gewinnt; an derselben Stelle der längere Name.
			if (at < best.at || (at === best.at && name.length > best.length))
				best = { at, slug, length: name.length };
			break;
		}
	}
	return best.slug;
}

/**
 * Lückenart aus den Stichwörtern; ohne Treffer: mit Baustein eher Variante, sonst Komponente.
 * @param {string} text
 * @param {string} slug
 * @returns {Category}
 */
export function categoryOf(text, slug) {
	for (const [category, re] of CATEGORY_WORDS) if (re.test(text)) return category;
	return slug ? 'variant' : 'component';
}

/** Aufgabe aus dem Ordnernamen: leserbrief-3 → leserbrief. @param {string} run */
export const taskOf = (run) => basename(run).replace(/-\d+$/, '');

/**
 * Befunde aus einem Bericht.
 * @param {string} markdown
 * @param {string} run  Pfad oder Name des Laufs
 * @returns {Finding[]}
 */
export function parseReport(markdown, run) {
	const task = taskOf(run);
	/** @type {Finding[]} */
	const findings = [];
	const add = (/** @type {Source} */ source, /** @type {string} */ raw) => {
		const text = raw.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
		if (text.length < 4 || NOTHING.test(text)) return;
		const slug = slugOf(text);
		findings.push({
			run,
			task,
			source,
			text,
			slug,
			topic: slug ? '' : topicOf(text),
			category: categoryOf(text, slug)
		});
	};
	/** @type {Source | null} */
	let source = null;
	for (const line of String(markdown ?? '').split('\n')) {
		const heading = /^#{1,4}\s+(.*)$/.exec(line) ?? /^\*\*([^*]+)\*\*:?\s*$/.exec(line);
		if (heading) {
			source = SECTION_SOURCES.find(([re]) => re.test(heading[1]))?.[1] ?? null;
			continue;
		}
		const bullet = /^\s*(?:[-*]|\d+[.)])\s+(.*)$/.exec(line);
		if (source && bullet) {
			add(source, bullet[1]);
			continue;
		}
		// Tabelle „Element | Komponente oder Lücke | Begründung“: Zeilen, deren zweite Spalte Lücke sagt.
		const cells = line.startsWith('|') ? line.split('|').map((c) => c.trim()) : [];
		if (cells.length >= 4 && /^lücke\b/i.test(cells[2]) && !/^-+$/.test(cells[1]))
			add('gap', `${cells[1]}: ${cells.slice(2, -1).filter(Boolean).join(' – ')}`);
	}
	return findings;
}

/**
 * Befunde aus der Liste von `zds gap` (zds-luecken.md). Die Art steht dort schon.
 * @param {string} markdown
 * @param {string} [file]
 * @returns {Finding[]}
 */
export function parseGaps(markdown, file = 'zds-luecken.md') {
	const labels = new Map(Object.entries(GAP_CATEGORIES).map(([key, label]) => [label, key]));
	return String(markdown ?? '')
		.split(/^## /m)
		.slice(1)
		.map((part) => {
			const element = part.split('\n')[0].trim();
			const context = /- Wo und wofür: (.+)/.exec(part)?.[1]?.trim() ?? '';
			const page = /- Seite: (.+)/.exec(part)?.[1]?.trim() ?? '';
			const text = context ? `${element}: ${context}` : element;
			const slug = slugOf(text);
			const label = /- Art: (.+)/.exec(part)?.[1]?.trim() ?? '';
			const category = /** @type {Category} */ (labels.get(label) ?? categoryOf(text, slug));
			return /** @type {Finding} */ ({
				run: page || file,
				task: page ? taskOf(page) : 'zds gap',
				source: 'gap',
				text,
				slug,
				topic: slug ? '' : topicOf(text),
				category
			});
		});
}

/**
 * Alle Ordner mit report.md unter einem Ordner.
 * @param {string} dir
 * @returns {string[]}
 */
export function findRuns(dir) {
	if (!existsSync(dir) || !statSync(dir).isDirectory()) return [];
	const here = existsSync(join(dir, 'report.md')) ? [dir] : [];
	return here.concat(
		readdirSync(dir, { withFileTypes: true })
			.filter((e) => e.isDirectory() && e.name !== 'node_modules' && !e.name.startsWith('.'))
			.flatMap((e) => findRuns(join(dir, e.name)))
	);
}

/**
 * Bündelt Befunde über Baustein und Lückenart und zählt Läufe, nicht Sätze.
 * @param {Finding[]} findings
 * @param {Record<string, number>} [runsPerTask]  wie viele Läufe es je Aufgabe gab
 */
export function backlog(findings, runsPerTask = {}) {
	/** @type {Map<string, { slug: string, topic: string, category: Category, findings: Finding[] }>} */
	const groups = new Map();
	for (const f of findings) {
		const key = f.slug ? `${f.slug}|${f.category}` : `~${f.topic}`;
		const g = groups.get(key) ?? {
			slug: f.slug,
			topic: f.topic,
			category: f.category,
			findings: []
		};
		g.findings.push(f);
		groups.set(key, g);
	}
	return [...groups.values()]
		.map((g) => {
			const runs = [...new Set(g.findings.map((f) => f.run))];
			/** @type {Record<string, string[]>} */
			const byTask = {};
			for (const f of g.findings)
				(byTask[f.task] ??= []).includes(f.run) || byTask[f.task].push(f.run);
			const tasks = Object.entries(byTask)
				.map(([task, list]) => ({ task, runs: list.length, of: runsPerTask[task] ?? list.length }))
				.sort((a, b) => b.runs - a.runs || a.task.localeCompare(b.task));
			/** @type {Record<string, number>} */
			const sources = {};
			for (const f of g.findings) sources[f.source] = (sources[f.source] ?? 0) + 1;
			return {
				slug: g.slug,
				topic: g.topic,
				topicLabel: g.slug ? '' : TOPICS[/** @type {keyof typeof TOPICS} */ (g.topic)],
				category: g.slug ? g.category : null,
				categoryLabel: g.slug ? GAP_CATEGORIES[g.category] : '',
				proposal: Boolean(g.slug && COMPONENTS.get(g.slug)?.def.proposal),
				runs: runs.length,
				tasks,
				sources,
				evidence: g.findings.map(({ run, task, source, text }) => ({ run, task, source, text }))
			};
		})
		.sort(
			(a, b) =>
				b.runs - a.runs ||
				b.evidence.length - a.evidence.length ||
				(a.slug || '~').localeCompare(b.slug || '~')
		);
}

/**
 * @param {ReturnType<typeof backlog>} list
 * @param {{ runs: number, maxEvidence?: number }} info
 */
export function toMarkdown(list, { runs, maxEvidence = 4 }) {
	const lines = [
		'# Backlog aus den Agenten-Läufen',
		'',
		`${runs} Läufe gelesen, ${list.length} Bündel. Gezählt werden Läufe, nicht Sätze. Lückenart und Thema sind aus Stichwörtern geschätzt.`,
		''
	];
	for (const item of list) {
		const where = item.tasks.map((t) => `${t.runs} von ${t.of} ${t.task}`).join(', ');
		const from = Object.entries(item.sources)
			.map(([s, n]) => `${SOURCES[/** @type {Source} */ (s)]} ${n}`)
			.join(', ');
		lines.push(
			item.slug
				? `## ${item.slug} / ${item.categoryLabel}${item.proposal ? ' (Entwurf)' : ''}`
				: `## Ohne Baustein / ${item.topicLabel}`,
			'',
			`- Läufe: ${item.runs} (${where})`,
			`- Quelle: ${from}`,
			...item.evidence.slice(0, maxEvidence).map((e) => `- ${basename(e.run)}: ${e.text}`),
			item.evidence.length > maxEvidence
				? `- … und ${item.evidence.length - maxEvidence} weitere Belege (--json zeigt alle)`
				: '',
			''
		);
	}
	return lines.filter((l, i, all) => !(l === '' && all[i - 1] === '')).join('\n');
}

/**
 * Liest Ordner und Lückenlisten und gibt Backlog und Zahlen zurück.
 * @param {string[]} dirs
 * @param {string[]} [gapFiles]
 */
export function learn(dirs, gapFiles = []) {
	const runs = [...new Set(dirs.flatMap((d) => findRuns(resolve(d))))];
	/** @type {Record<string, number>} */
	const runsPerTask = {};
	for (const run of runs) runsPerTask[taskOf(run)] = (runsPerTask[taskOf(run)] ?? 0) + 1;
	const findings = [
		...runs.flatMap((run) => parseReport(readFileSync(join(run, 'report.md'), 'utf8'), run)),
		...gapFiles.filter((f) => existsSync(f)).flatMap((f) => parseGaps(readFileSync(f, 'utf8'), f))
	];
	return { runs: runs.length, findings: findings.length, backlog: backlog(findings, runsPerTask) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
	const argv = process.argv.slice(2);
	/** @type {string[]} */
	const dirs = [];
	/** @type {string[]} */
	const gapFiles = [];
	let out = '';
	let json = false;
	for (let i = 0; i < argv.length; i++) {
		if (argv[i] === '--json') json = true;
		else if (argv[i] === '--gaps') gapFiles.push(argv[++i]);
		else if (argv[i] === '--out') out = argv[++i];
		else if (argv[i].startsWith('--')) {
			console.error(
				`Unbekannter Schalter ${argv[i]}. Erlaubt: --gaps <datei>, --json, --out <datei>.`
			);
			process.exit(2);
		} else dirs.push(argv[i]);
	}
	if (!dirs.length && !gapFiles.length) {
		console.error(
			'Ordner mit Läufen fehlt: node evals/learn.mjs <ordner> [--gaps zds-luecken.md] [--json] [--out datei]'
		);
		process.exit(2);
	}
	const result = learn(dirs, gapFiles);
	const text = json
		? JSON.stringify(result, null, '\t')
		: toMarkdown(result.backlog, { runs: result.runs });
	if (out) {
		writeFileSync(out, `${text}\n`);
		console.log(`Geschrieben: ${out} (${result.runs} Läufe, ${result.backlog.length} Bündel)`);
	} else console.log(text);
}
