import tokens from '@zeitonline/zds/dist/tokens.json';
import { manifest } from '$lib/server/data.js';

export const prerender = true;

const GROUPS = [
	['color', 'Farben'],
	['fontsize', 'Schriftgrößen'],
	['lineheight', 'Zeilenhöhen'],
	['letter-spacing', 'Laufweiten'],
	['space', 'Abstände'],
	['border-radius', 'Eckenradien'],
	['boxshadow', 'Schatten'],
	['filter', 'Filter']
];

/** Die Tokens-Seite als Markdown: dieselben Werte wie `dist/tokens.json`, nach Art gruppiert. */
export function GET() {
	const { source, version, count, css, data } = manifest.tokens;
	// Hilfswerte für Transparenzen (r, g, b) sind keine eigenen Farben.
	const list = tokens.filter((t) => !t.name.endsWith('--rgb'));
	const used = new Set();
	const sections = [...GROUPS, ['', 'Weitere']].map(([prefix, title]) => {
		const rows = list.filter(
			(t) => !used.has(t.name) && t.name.startsWith(`--z-ds-${prefix}`) && (used.add(t.name), true)
		);
		if (!rows.length) return '';
		const table = rows.map((t) => `| \`${t.name}\` | ${t.light} | ${t.dark ?? t.light} |`);
		return [
			`## ${title}`,
			'',
			'| Token | Hell | Dunkel |',
			'| --- | --- | --- |',
			...table,
			''
		].join('\n');
	});
	const md = [
		'# Tokens',
		'',
		`> ${count} feste Werte für Farben, Schrift, Abstände und Formen aus ${source} ${version}. Im CSS als \`var(--z-ds-…)\`.`,
		'',
		'## Einbinden',
		'',
		`- CSS-Variablen, hell und dunkel: \`dist/${css}\``,
		`- Dieselben Werte als Daten: \`dist/${data}\``,
		'',
		...sections.filter(Boolean)
	].join('\n');
	return new Response(md, { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
}
