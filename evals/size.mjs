// @ts-check
/**
 * Wie groß die Antworten des MCP-Servers sind (nach Diana Wolosin, MCP Quality Benchmark: Bei
 * Indeed hatte eine einfache Anfrage 30–40k Tokens; kleinere, fokussierte Antworten fanden die
 * richtige Stelle öfter und kosteten weniger). Gemessen wird der Text, den ein Agent liest, und die
 * mitgeschickten Daten; Tokens grob geschätzt (Zeichen / 4).
 *
 *   node evals/size.mjs            Tabelle
 *   node evals/size.mjs --json
 */
import { handle } from '../src/mcp/server.js';
import * as api from '../src/core/api.js';

// Misst alle Anlieferungen: Der Server soll Text und Daten schicken (alte Form).
process.env.ZDS_MCP_FORMAT ??= 'full';

const CALLS = [
	['Anleitung beim Verbinden', 'initialize', {}],
	['zds_guide', 'zds_guide', {}],
	[
		'zds_suggest „Newsletter-Anmeldung“',
		'zds_suggest',
		{ idea: 'Newsletter-Anmeldung im Artikel' }
	],
	[
		'zds_build „Ressortseite Wirtschaft“',
		'zds_build',
		{ idea: 'Ressortseite Wirtschaft mit Aufmacher und Meistgelesen' }
	],
	['zds_component button (brief)', 'zds_component', { slug: 'button', detail: 'brief' }],
	['zds_component button (voll)', 'zds_component', { slug: 'button', detail: 'full' }],
	['zds_component teaser (brief)', 'zds_component', { slug: 'teaser', detail: 'brief' }],
	['zds_component teaser (voll)', 'zds_component', { slug: 'teaser', detail: 'full' }],
	['zds_render teaser', 'zds_render', { slug: 'teaser' }],
	['zds_template ressort', 'zds_template', { name: 'ressort' }],
	['zds_template ressort (Gerüst)', 'zds_template', { name: 'ressort', skeleton: true }],
	['zds_template ressort (Dokument)', 'zds_template', { name: 'ressort', document: true }],
	['zds_imagine „Leserumfrage“', 'zds_imagine', { idea: 'Leserumfrage mit Ergebnisbalken' }],
	[
		'zds_check Ressortseite',
		'zds_check',
		{ html: api.template('ressort', { document: true }).document }
	],
	['zds_tokens Abstand', 'zds_tokens', { purpose: 'Abstand' }]
];

let id = 1;
const rows = CALLS.map(([label, name, args]) => {
	const res =
		name === 'initialize'
			? handle({ jsonrpc: '2.0', id: id++, method: 'initialize', params: {} })
			: handle({
					jsonrpc: '2.0',
					id: id++,
					method: 'tools/call',
					params: { name, arguments: args }
				});
	const result = /** @type {any} */ (res)?.result ?? {};
	const text =
		name === 'initialize'
			? String(result.instructions ?? '')
			: (result.content ?? [])
					.filter((/** @type {any} */ c) => c.type === 'text')
					.map((/** @type {any} */ c) => c.text)
					.join('\n');
	const data = result.structuredContent ? JSON.stringify(result.structuredContent) : '';
	return {
		label,
		textTokens: Math.round(text.length / 4),
		dataTokens: Math.round(data.length / 4),
		error: Boolean(result.isError)
	};
});

if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 2));
else {
	console.log('Antwort'.padEnd(40), 'Text'.padStart(8), 'Daten'.padStart(8), '(Tokens, geschätzt)');
	for (const r of rows)
		console.log(
			r.label.padEnd(40),
			String(r.textTokens).padStart(8),
			String(r.dataTokens).padStart(8),
			r.error ? 'FEHLER' : ''
		);
	const total = rows.reduce((a, r) => a + r.textTokens, 0);
	console.log(
		`\nSumme Text ${total} Tokens; größte Antwort ${Math.max(...rows.map((r) => r.textTokens))}.`
	);
}
