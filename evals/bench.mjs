// @ts-check
/**
 * Benchmark der Datenanlieferung: Welche Antwort des MCP-Servers enthält, was ein Agent für eine
 * Frage braucht, und was kostet sie? Nach Anthropic, „Writing effective tools for agents“ (Genauigkeit,
 * Tokens, Aufrufe je Aufgabe messen; knappe und ausführliche Antworten gegeneinander prüfen) und
 * Diana Wolosin (kleinere Antworten finden die richtige Stelle öfter).
 *
 * Je Frage stehen die Angaben fest, die in der Antwort stehen müssen („Fakten“). Sie kommen, wo es
 * geht, aus den Quellen selbst (Eigenschaften und Werte aus <slug>.def.js, Bausteine aus dem Gerüst
 * der Vorlage, Regeln aus den eingebauten Fehlern), damit der Benchmark nicht veraltet. Gemessen wird
 * je Weg (Werkzeug und Angaben) und je Anlieferung:
 *   text       = was der Agent liest (content, Text, meist Markdown)
 *   daten      = structuredContent als JSON (alle Felder)
 *   beide      = was der Server heute schickt
 *   json-knapp = nur die Felder, mit denen ein Agent arbeitet (src/mcp/lean.js, ZDS_MCP_FORMAT=json)
 * Trefferquote = gefundene Fakten / alle Fakten. Tokens grob geschätzt (Zeichen / 4).
 * Bester Weg: höchste Trefferquote, bei Gleichstand die wenigsten Tokens.
 *
 *   node evals/bench.mjs           Tabelle
 *   node evals/bench.mjs --json    für Vergleiche zwischen zwei Ständen
 *
 * Ein Durchlauf ohne Agenten kostet nichts und dauert Sekunden. Ob ein Agent mit der günstigeren
 * Antwort wirklich besser baut, zeigt erst ein Lauf mit Agenten (evals/README.md, Runden).
 */
import { leanJson } from '../src/mcp/lean.js';
import { handle } from '../src/mcp/server.js';
import * as api from '../src/core/api.js';

// Misst alle Anlieferungen: Der Server soll Text und Daten schicken (alte Form).
process.env.ZDS_MCP_FORMAT ??= 'full';

const tokensOf = (/** @type {string} */ s) => Math.round(s.length / 4);

/** Eigenschaften und Auswahlwerte einer Komponente aus ihrer Definition. @param {string} slug */
function propFacts(slug) {
	const def = /** @type {any} */ (api.entry(slug).def);
	return Object.entries(def.props ?? {}).flatMap(([name, p]) => [
		name,
		...Object.keys(/** @type {any} */ (p).options ?? {}).map((o) => `${o}`)
	]);
}

/** Die Bausteine im Gerüst einer Vorlage (erstes Wort je Zeile, ohne Stellen und Zähler). */
function skeletonFacts(/** @type {string} */ name) {
	const lines = api.template(name, { skeleton: true }).skeleton ?? [];
	const slugs = lines
		.map((l) =>
			l
				.trim()
				.replace(/^[A-ZÄÖÜ][\wäöüß]*:\s*/, '')
				.replace(/^\d+ × /, '')
		)
		.map((l) => l.split(/[\s,(]/)[0])
		.filter((s) => /^[a-z][a-z-]+$/.test(s));
	return [...new Set(slugs)];
}

/** Ressortseite mit zehn eingebauten Fehlern; die Fakten sind die Regeln, die sie finden müssen. */
function plantedPage() {
	let h = /** @type {string} */ (api.template('ressort', { document: true }).document);
	const once = (/** @type {string} */ a, /** @type {string} */ b) => {
		const i = h.indexOf(a);
		if (i < 0) throw new Error(`Benchmark: Stelle fehlt in der Vorlage: ${a.slice(0, 50)}`);
		h = h.slice(0, i) + b + h.slice(i + a.length);
	};
	once(
		'</head>',
		'<style>.note { margin-top: 24px; font-family: Georgia, serif; }</style>\n</head>'
	);
	once('alt="">', '>');
	once('<span class="z-teaser__title">', '<span class="z-teaser__title z-teaser__title--huge">');
	once(
		'<main class="z-page__main" id="main">',
		`<main class="z-page__main" id="main">
<div class="note" id="hinweis"><p>Zur Wahl <i class="fa fa-star"></i></p>
<div class="z-button" onclick="go()">Zur Wahl</div>
<button type="button" class="z-button" tabindex="3"><svg class="svg-symbol"><use href="#svg-bookmark"></use></svg></button>
<input type="email" placeholder="E-Mail-Adresse"></div><p id="hinweis">Stand: <span style="color:#c00">21:40</span></p>`
	);
	return h;
}

/**
 * @typedef {{ label: string, tool: string, args: Record<string, unknown> }} Way
 * @typedef {{ question: string, facts: string[], ways: Way[], known?: string }} Case
 */

/** @returns {Case[]} */
function cases() {
	return [
		{
			question: 'Welche Eigenschaften und Werte hat der Button?',
			facts: propFacts('button'),
			ways: [
				{
					label: 'component brief',
					tool: 'zds_component',
					args: { slug: 'button', detail: 'brief' }
				},
				{ label: 'component compact', tool: 'zds_component', args: { slug: 'button' } },
				{ label: 'component full', tool: 'zds_component', args: { slug: 'button', detail: 'full' } }
			]
		},
		{
			question: 'Welche Eigenschaften und Werte hat der Teaser?',
			facts: propFacts('teaser'),
			ways: [
				{
					label: 'component brief',
					tool: 'zds_component',
					args: { slug: 'teaser', detail: 'brief' }
				},
				{ label: 'component compact', tool: 'zds_component', args: { slug: 'teaser' } },
				{ label: 'component full', tool: 'zds_component', args: { slug: 'teaser', detail: 'full' } }
			]
		},
		{
			question: 'Aus welchen Bausteinen besteht eine Ressortseite?',
			facts: skeletonFacts('ressort'),
			ways: [
				{ label: 'build', tool: 'zds_build', args: { idea: 'Ressortseite Politik' } },
				{
					label: 'template skeleton',
					tool: 'zds_template',
					args: { name: 'ressort', skeleton: true }
				},
				{ label: 'template html', tool: 'zds_template', args: { name: 'ressort' } },
				{
					label: 'template document',
					tool: 'zds_template',
					args: { name: 'ressort', document: true }
				}
			]
		},
		{
			question: 'Welche Regeln gelten für den Teaser?',
			facts: /** @type {any} */ (api.entry('teaser').def).rules.map((/** @type {any} */ r) => r.id),
			ways: [
				{ label: 'component compact', tool: 'zds_component', args: { slug: 'teaser' } },
				{ label: 'component full', tool: 'zds_component', args: { slug: 'teaser', detail: 'full' } }
			]
		},
		{
			question: 'Welche Teile hat der Plan für eine Leserbrief-Seite?',
			facts: ['subscription-order', 'input', 'checkbox', 'button'],
			// Bekannt (29.11.): zds_build nennt für „Absenden“ keinen Knopf. Bleibt sichtbar, bis es behoben ist.
			known: 'zds_build nennt für „Absenden“ keinen Button',
			ways: [
				{
					label: 'build',
					tool: 'zds_build',
					args: { idea: 'Leserbrief-Formular mit Name, E-Mail, Häkchen und Absenden' }
				}
			]
		},
		{
			question: 'Gibt es eine Newsletter-Anmeldung?',
			facts: ['newsletter-signup', 'newsletter-form'],
			ways: [
				{
					label: 'suggest',
					tool: 'zds_suggest',
					args: { text: 'Newsletter-Anmeldung im Artikel' }
				},
				{ label: 'search', tool: 'zds_search', args: { query: 'Newsletter' } },
				{ label: 'list', tool: 'zds_list', args: {} }
			]
		},
		{
			question: 'Welche Tokens für 24 px Abstand und eine neutrale Linie?',
			facts: ['--z-ds-space-l', '--z-ds-color-border-100'],
			ways: [
				{ label: 'tokens Abstand + Linie', tool: 'zds_tokens', args: { purpose: 'Abstand' } },
				{ label: 'tokens query 24px', tool: 'zds_tokens', args: { query: '24' } },
				{ label: 'tokens alle', tool: 'zds_tokens', args: {} }
			]
		},
		{
			question: 'Wie binde ich das Lesezeichen-Icon ein?',
			facts: ['svg-symbol', 'z-icon', '#svg-bookmark', 'aria-hidden'],
			ways: [
				{ label: 'icon bookmark', tool: 'zds_icon', args: { name: 'bookmark' } },
				{ label: 'icon Liste', tool: 'zds_icon', args: {} }
			]
		},
		{
			question: 'Was ist an dieser Seite falsch? (10 eingebaute Fehler)',
			facts: [
				'style/fixed-spacing',
				'style/foreign-font',
				'zds/img-alt',
				'unknown-class',
				'zds/foreign-icon',
				'zds/fake-control',
				'zds/tabindex-positive',
				'zds/icon-button-label',
				'zds/input-label',
				'zds/duplicate-id'
			],
			ways: [{ label: 'check', tool: 'zds_check', args: { html: plantedPage() } }]
		}
	];
}

let id = 1;
/** @param {Way} way */
function call(way) {
	const res = /** @type {any} */ (
		handle({
			jsonrpc: '2.0',
			id: id++,
			method: 'tools/call',
			params: { name: way.tool, arguments: structuredClone(way.args) }
		})
	);
	const result = res?.result ?? {};
	const text = (result.content ?? [])
		.filter((/** @type {any} */ c) => c.type === 'text')
		.map((/** @type {any} */ c) => c.text)
		.join('\n');
	const data = result.structuredContent ? JSON.stringify(result.structuredContent) : '';
	const lean = result.structuredContent
		? leanJson(way.tool, result.structuredContent, way.args)
		: null;
	return { text, data, lean: lean ?? text, error: Boolean(result.isError) };
}

/** Kommt ein Fakt vor? Ganze Wörter, damit „default“ nicht in „defaults“ zählt. */
const has = (/** @type {string} */ hay, /** @type {string} */ fact) =>
	new RegExp(`(^|[^\\w-])${fact.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`).test(hay);

export function bench() {
	return cases().map((c) => {
		const rows = c.ways.flatMap((way) => {
			const r = call(way);
			return /** @type {const} */ (['text', 'daten', 'beide', 'json-knapp']).map((delivery) => {
				const hay =
					delivery === 'text'
						? r.text
						: delivery === 'daten'
							? r.data
							: delivery === 'json-knapp'
								? r.lean
								: `${r.text}\n${r.data}`;
				const found = c.facts.filter((f) => has(hay, f));
				return {
					way: way.label,
					delivery,
					tokens: tokensOf(hay),
					recall: c.facts.length ? found.length / c.facts.length : 1,
					missing: c.facts.filter((f) => !found.includes(f)),
					error: r.error
				};
			});
		});
		const best = [...rows].sort((a, b) => b.recall - a.recall || a.tokens - b.tokens)[0];
		return { question: c.question, facts: c.facts.length, rows, best, known: c.known };
	});
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const result = bench();
	if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
	else
		for (const c of result) {
			console.log(`\n${c.question} (${c.facts} Fakten)${c.known ? ` / bekannt: ${c.known}` : ''}`);
			console.log(
				'  Weg'.padEnd(30),
				'Anlieferung'.padEnd(12),
				'Tokens'.padStart(7),
				'Treffer'.padStart(8),
				'  fehlt'
			);
			for (const r of c.rows)
				console.log(
					`  ${r.way}`.padEnd(30),
					r.delivery.padEnd(12),
					String(r.tokens).padStart(7),
					`${Math.round(r.recall * 100)} %`.padStart(8),
					' ',
					r.error
						? 'FEHLER'
						: r.missing.slice(0, 6).join(', ') + (r.missing.length > 6 ? ' …' : ''),
					r === c.best ? '  ← bester Weg' : ''
				);
		}
}
