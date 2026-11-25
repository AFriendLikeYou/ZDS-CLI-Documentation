// @ts-check
/**
 * Komponenten-Doku als Markdown — dieselbe Ausgabe für `zds component`, die
 * `.md`-Fassung der Site, llms.txt-Verweise und den MCP-Text. Eine Funktion,
 * drei Detailstufen.
 */
import { anatomy } from './anatomy.js';
import { figmaDiff, normalizeSnapshot } from './figma.js';
import { examples } from './instantiate.js';
import { compareCss } from './zeitde.js';

/** @typedef {'brief'|'compact'|'full'} Detail */

/** @param {import('./types.js').PropDef} p */
function propType(p) {
	if (p.type === 'enum')
		return Object.keys(p.options)
			.map((v) => `"${v}"`)
			.join(' \\| ');
	return p.type === 'text' ? 'string' : 'boolean';
}

/** @param {import('./types.js').PropDef} p */
function propEffect(p) {
	if (p.type === 'enum')
		return Object.entries(p.options)
			.map(([v, o]) => (o.class ? `${v} → .${o.class}` : `${v} → (keine Klasse)`))
			.join(', ');
	if (p.type === 'boolean')
		return [p.class && `.${p.class}`, p.attr && `[${p.attr}]`].filter(Boolean).join(' + ');
	return 'Text, maskiert';
}

/**
 * @param {import('./registry.js').Entry} entry
 * @param {Detail} [detail]
 */
export function componentMarkdown(entry, detail = 'full') {
	const { def } = entry;
	const snapshot = def.figma && entry.figmaSnapshot ? normalizeSnapshot(entry.figmaSnapshot) : null;
	const figmaInfo = snapshot
		? { snapshot: { fetchedAt: snapshot.meta.fetchedAt }, diff: figmaDiff(def, snapshot) }
		: null;
	const anatomyInfo = anatomy(def, entry.css);
	const lines = [
		`# ${def.name}`,
		'',
		`> ${def.summary}`,
		'',
		`Status: ${def.status} · Kategorie: ${def.category} · Quelle: ${def.provenance.source}`,
		...(entry.zeitde ? ['', zeitdeLine(entry)] : []),
		''
	];

	lines.push('## Einbinden', '', '```html');
	lines.push(
		`<link rel="stylesheet" href="@zeitonline/zds/dist/components/${def.slug}/${def.files.css}">`
	);
	if (def.files.js)
		lines.push(
			`<script type="module" src="@zeitonline/zds/dist/components/${def.slug}/${def.files.js}"></script>`
		);
	lines.push('```', '', `Oder ins Projekt kopieren: \`npx zds add ${def.slug}\``, '');

	lines.push(
		'## Eigenschaften',
		'',
		'| Name | Typ | Default | Wirkung | Beschreibung |',
		'|---|---|---|---|---|'
	);
	for (const [key, p] of Object.entries(def.props))
		if (!(p.type === 'text' && p.internal) || detail === 'full')
			lines.push(
				`| ${key} | ${propType(p)} | ${JSON.stringify(p.default)} | ${propEffect(p)} | ${p.description} |`
			);
	lines.push('');
	if (detail === 'brief') return lines.join('\n');

	const list = examples(def);
	lines.push('## Beispiele', '');
	for (const ex of detail === 'full' ? list : list.slice(0, 2))
		lines.push(`### ${ex.title}`, '', '```html', ex.html, '```', '');

	lines.push('## Regeln', '', 'Prüfbar mit `npx zds check <datei.html>`.', '');
	for (const r of def.rules)
		lines.push(`- **${r.level === 'error' ? 'Fehler' : 'Warnung'}** \`${r.id}\`: ${r.text}`);
	lines.push('');
	if (detail === 'compact') return lines.join('\n');

	lines.push('## Zustände', '');
	for (const s of Object.values(def.states))
		lines.push(
			`- ${s.label}${s.implemented ? '' : ` — **nicht umgesetzt**${s.note ? `: ${s.note}` : ''}`}`
		);
	lines.push('', '## Barrierefreiheit', '');
	for (const a of def.a11y) lines.push(`- **${a.topic}:** ${a.text}`);
	lines.push('');
	if (def.figma) {
		lines.push('## Figma', '', def.figma.url, '');
		if (figmaInfo?.diff) {
			const { diff, snapshot } = figmaInfo;
			lines.push(
				`Abgleich gegen die Momentaufnahme vom ${snapshot?.fetchedAt ?? '?'}: ${diff.issues.length ? `${diff.issues.length} ${diff.issues.length === 1 ? 'Abweichung' : 'Abweichungen'}` : 'deckungsgleich'}.`,
				''
			);
			for (const p of diff.props.filter((/** @type {any} */ p) => p.status === 'ok'))
				lines.push(
					`- \`${p.code}\` ↔ Figma „${p.figma}“${p.options?.length ? ` (${p.options.map((/** @type {any} */ o) => `${o.code}=${o.figma}`).join(', ')})` : ''}`
				);
			for (const issue of diff.issues) lines.push(`- Abweichung: ${issue}`);
			lines.push('');
		} else lines.push('Noch keine Figma-Momentaufnahme (`npm run figma:pull -- <slug>`).', '');
	}
	if (anatomyInfo) {
		lines.push('## Anatomie', '');
		for (const part of anatomyInfo.parts)
			lines.push(
				`${part.nr}. **${part.label}** (\`${part.selector}${part.target === 'text' ? ' › Text' : ''}\`): ${part.text}${part.declarations.length ? ` — ${part.declarations.map((/** @type {any} */ d) => `${d.prop}: ${d.value}`).join('; ')}` : ''}`
			);
		lines.push('');
	}
	if (entry.md.trim()) lines.push(entry.md.trim(), '');
	if (def.related.length) lines.push(`Verwandt: ${def.related.join(', ')}`, '');
	return lines.join('\n');
}

/**
 * Abgleich mit zeit.de in einer Zeile (das Paket ist die Quelle).
 * @param {import('./registry.js').Entry} entry
 */
function zeitdeLine({ css, zeitde }) {
	const { same, onlyLive, onlyPackage, changed } = compareCss(css, zeitde.css);
	const n = onlyLive.length + onlyPackage.length + changed.length;
	return `Abgleich mit zeit.de (Stand ${zeitde.meta.pulledAt}): ${same ? 'live identisch mit dem Paket' : `${n} Regeln weichen live ab`}`;
}
