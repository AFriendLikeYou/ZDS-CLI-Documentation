// @ts-check
/**
 * Build: Definitionen → alles andere. Nichts hiervon wird eingecheckt (dist/ ist
 * gitignored); wer etwas ändern will, ändert die Definition.
 *
 *   node scripts/build.js [zielordner]
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import * as api from '../src/core/api.js';
import { forcedStatesCss, topLevelRules } from '../src/core/forced-states.js';
import { COMPONENTS, PACKAGE, ROOT } from '../src/core/registry.js';
import { STYLE_RULES } from '../src/core/style-check.js';

const out = resolve(process.argv[2] ?? join(ROOT, 'dist'));
const BANNER = `/* ${PACKAGE.name} ${PACKAGE.version} — generiert aus src/components/*, nicht von Hand ändern. */\n`;

/** @param {string} file @param {string} content */
function write(file, content) {
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, content);
}

rmSync(out, { recursive: true, force: true });

// ── Tokens (aus dem Upstream-Paket, unverändert) ────────────
const tokensDir = dirname(
	createRequire(import.meta.url).resolve('@zeitonline/design-system/package.json')
);
const tokens = readFileSync(join(tokensDir, 'design-system.css'), 'utf8');
const tokensVersion = JSON.parse(readFileSync(join(tokensDir, 'package.json'), 'utf8')).version;
write(join(out, 'tokens.css'), tokens);

// Bühnen-Themen: dieselben Token-Werte, an eine Klasse statt an <html> gebunden,
// damit eine Vorschau unabhängig vom Seitenthema hell oder dunkel sein kann.
const tokenRules = topLevelRules(tokens);
const light = tokenRules.find((r) => r.selectors.includes(':root'));
const dark = tokenRules.find((r) => r.selectors.includes('html.color-scheme-dark'));
if (!light || !dark)
	throw new Error('tokens.css: :root oder html.color-scheme-dark nicht gefunden.');
// Tokens als Daten (Name, hell, dunkel) — für Seiten außerhalb des Pakets und für Agenten.
const declarations = (/** @type {string} */ body) =>
	new Map(
		body
			.split(';')
			.map((d) => d.split(':').map((x) => x.trim()))
			.filter(([n, v]) => n?.startsWith('--') && v)
	);
const lightMap = declarations(light.body);
const darkMap = declarations(dark.body);
write(
	join(out, 'tokens.json'),
	`${JSON.stringify(
		[...lightMap].map(([name, value]) => ({
			name,
			light: value,
			dark: darkMap.get(name) ?? value
		})),
		null,
		'\t'
	)}\n`
);
const stageThemes = `${BANNER}.zds-stage--light {\n\t${light.body}\n}\n.zds-stage--dark {\n\t${light.body}\n\t${dark.body}\n}\n`;

// ── Komponenten ─────────────────────────────────────────────
const parts = [];
const forced = [];
for (const { def, css, js } of COMPONENTS.values()) {
	write(join(out, 'components', def.slug, def.files.css), css);
	if (js && def.files.js) write(join(out, 'components', def.slug, def.files.js), js);
	parts.push(`/* ── ${def.name} ── */\n${css}`);
	forced.push(`/* ── ${def.name} ── */\n${forcedStatesCss(css, def)}`);
	write(join(out, 'md', `${def.slug}.md`), api.componentDoc(def.slug));
	if (def.figma) write(join(out, 'figma', `${def.slug}.figma.js`), codeConnect(def));
}
const zdsCss = BANNER + parts.join('\n');
const forcedCss = `${BANNER}/* Nur für Vorschauen: erzwingt Zustände über .zds-force-<zustand>. */\n${forced.join('\n')}\n`;
write(join(out, 'zds.css'), zdsCss);
write(join(out, 'zds-forced-states.css'), forcedCss);

// ── Maschinen-Vertrag ───────────────────────────────────────
const manifest = {
	...api.manifest(),
	components: [...COMPONENTS.keys()].map((slug) => ({
		...api.component(slug),
		doc: api.componentDoc(slug)
	})),
	templates: api.listTemplates().map((t) => api.template(t.name)),
	docs: api.listDocs().map((d) => api.docs(d.slug)),
	zeitde: api.zeitdeInventory()
};
for (const d of api.listDocs())
	write(
		join(out, 'docs', `${d.slug}.md`),
		`# ${d.title}\n\n> ${d.summary}\n\n${api.docs(d.slug).body}\n`
	);
// Icons: Daten, Sprite (wie auf zeit.de) und jede Datei einzeln — das Manifest
// verweist nur darauf, damit es klein bleibt.
// Mit fertigem Markup: Die Website (und jedes andere Projekt) muss nichts nachbauen.
const icons = api.listIcons().map((m) => {
	const { svg, markup } = api.icon(m.name, { group: m.group });
	return { ...m, markup, svg };
});
write(
	join(out, 'icons.json'),
	`${JSON.stringify({ version: api.iconsVersion(), groups: api.iconGroups(), icons }, null, '\t')}\n`
);
write(join(out, 'icons-sprite.svg'), `${api.iconSprite()}\n`);
for (const i of icons) write(join(out, 'icons', i.file), `${i.svg}\n`);
manifest.icons = {
	count: icons.length,
	version: api.iconsVersion(),
	data: 'icons.json',
	sprite: 'icons-sprite.svg',
	files: 'icons/<gruppe>/<name>.svg'
};
manifest.tokens = {
	count: lightMap.size,
	source: '@zeitonline/design-system',
	version: tokensVersion,
	data: 'tokens.json',
	css: 'tokens.css'
};
// Bewegung: heutige Dauern und Kurven samt Vorschlag für einheitliche Tokens.
const motion = api.motion();
write(join(out, 'motion.json'), `${JSON.stringify(motion, null, '\t')}\n`);
manifest.motion = {
	status: motion.status,
	data: 'motion.json',
	proposal: [...motion.proposal.durations, ...motion.proposal.easings].map((t) => t.token)
};
write(join(out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
write(join(out, 'llms.txt'), llmsTxt('md/'));
write(join(out, 'AGENTS.md'), agentsMd());

write(join(out, 'llms-site.txt'), llmsTxt('components/'));
write(join(out, 'stage-themes.css'), stageThemes);
// Ein Einstieg für alles Verhalten — Konsumenten importieren eine Datei, neue
// Komponenten mit .js kommen von selbst dazu.
write(
	join(out, 'behaviors.js'),
	`${BANNER.replace('/*', '//').replace(' */', '')}${[...COMPONENTS.values()]
		.filter((e) => e.def.files.js)
		.map((e) => `import './components/${e.def.slug}/${e.def.files.js}';`)
		.join('\n')}\n`
);

console.log(`✓ ${COMPONENTS.size} Komponenten → ${out}`);

/** @param {string} prefix */
function llmsTxt(prefix) {
	const rules = [...COMPONENTS.values()].flatMap(({ def }) =>
		def.rules.map((r) => `- ${def.name}: ${r.text}`)
	);
	return [
		`# ZEIT-Designsystem (${PACKAGE.name} ${PACKAGE.version})`,
		'',
		'> HTML/CSS-Komponenten des ZEIT-Designsystems. Klassen folgen .z-<komponente>, .z-<komponente>__<teil>, .z-<komponente>--<variante>. Tokens kommen aus @zeitonline/design-system.',
		'',
		'Markup nicht frei schreiben: `npx zds render <slug>` liefert gültiges Markup, `npx zds check <datei>` prüft es.',
		'',
		'## Leitfäden',
		'',
		...api.listDocs().map((d) => `- [${d.title}](docs/${d.slug}.md): ${d.summary}`),
		'',
		'## Komponenten',
		'',
		...api.listComponents().map((c) => `- [${c.name}](${prefix}${c.slug}.md): ${c.summary}`),
		'',
		'## Tokens',
		'',
		`- ${lightMap.size} Design-Tokens aus @zeitonline/design-system ${tokensVersion} (Farben hell und dunkel, Schriftgrößen, Zeilenhöhen, Abstände, Radien, Schatten): im CSS als var(--z-ds-…), Daten in tokens.json, Stylesheet tokens.css. Keine festen Werte schreiben, wo es einen Token gibt.`,
		'',
		'## Bewegung',
		'',
		`- Noch keine Bewegungs-Tokens im Paket. Vorschlag (motion.json): ${motion.proposal.durations.map((d) => `${d.token} ${d.value}`).join(', ')}; ${motion.proposal.easings.map((e) => `${e.token} ${e.value}`).join(', ')}. Bis zur Entscheidung: 200ms ease-out als Standard, ease-in nie, prefers-reduced-motion beachten.`,
		'',
		'## Icons',
		'',
		`- ${api.listIcons().length} Icons aus @zeitonline/icons ${api.iconsVersion()}: \`npx zds icon --list\`, Markup mit \`npx zds icon <name>\`; Daten in icons.json, Sprite in icons-sprite.svg`,
		'',
		'## Templates',
		'',
		...api
			.listTemplates()
			.map((t) => `- ${t.name}: ${t.description} (\`npx zds template ${t.name}\`)`),
		'',
		'## Regeln',
		'',
		...rules,
		'',
		'## Werkzeuge',
		'',
		'- [manifest.json](manifest.json): CLI-Kommandos, Fehlercodes und alle Komponenten als Daten',
		'- MCP: `claude mcp add zds -- npx zds mcp` (Tools zds_search, zds_component, zds_render, zds_docs, zds_template, zds_check)',
		''
	].join('\n');
}

function agentsMd() {
	return [
		'# ZEIT-Designsystem — Hinweise für Agenten',
		'',
		`Dieses Projekt nutzt ${PACKAGE.name}. Für jede Oberfläche aus ZDS-Komponenten gilt:`,
		'',
		'1. Nachschlagen statt raten: `npx zds search <stichwort>`, dann `npx zds component <slug> --detail compact`.',
		'2. Markup erzeugen statt erfinden: `npx zds render <slug> --set key=value`.',
		'3. Prüfen: `npx zds check <datei>`. Fehler beheben, Warnungen nur mit Begründung stehen lassen.',
		'4. Ansehen: Das Ergebnis im Browser öffnen oder fotografieren, auch bei 360 px Breite. Passt es zur Aufgabe, ist die wichtigste Aktion sofort erkennbar, läuft nichts über den Rand?',
		'5. Begrenzen: Höchstens drei Runden aus Prüfen und Ansehen. Danach berichten, was offen bleibt, statt weiter zu raten.',
		'6. Lücken melden: Fehlt eine Komponente oder ein Token, nichts erfinden. Die Lücke im Bericht nennen.',
		'',
		'MCP-Server (lokal, versionsgenau): `claude mcp add zds -- npx zds mcp`',
		'',
		'## Komponenten',
		'',
		...api.listComponents().map((c) => `- \`${c.slug}\` — ${c.summary}`),
		'',
		'## Regeln',
		'',
		...[...COMPONENTS.values()].flatMap(({ def }) =>
			def.rules.map((r) => `- \`${r.id}\` (${r.level}): ${r.text}`)
		),
		'',
		'## Eigenes CSS',
		'',
		'`zds check` schaut auch in `<style>`-Blöcke und `style`-Attribute der Datei:',
		'',
		...STYLE_RULES.map((r) => `- \`${r.id}\` (${r.level}): ${r.text}`),
		''
	].join('\n');
}

/** @param {string} slug */
function figmaStatusLine(slug) {
	const info = api.figma(slug);
	if (!info.diff) return '// UNGEPRÜFT: keine Figma-Momentaufnahme vorhanden (npm run figma:pull).';
	return `// Geprüft gegen die Figma-Momentaufnahme vom ${info.snapshot?.fetchedAt}: ${info.diff.issues.length ? `${info.diff.issues.length} Abweichungen (npx zds figma ${slug})` : 'deckungsgleich'}.`;
}

/**
 * Code-Connect-Datei (HTML-Parser) aus der Definition. Gemappt wird nur, was in der
 * Definition einen Figma-Namen trägt; alles andere steht mit Default im Beispiel.
 * @param {import('../src/core/types.js').ComponentDef} def
 */
function codeConnect(def) {
	const mapped = Object.entries(def.props).filter(([, p]) => p.figma && !p.figma.includes('='));
	const props = mapped.map(([key, p]) => {
		if (p.type === 'enum')
			return `\t\t${key}: figma.enum(${JSON.stringify(p.figma)}, { ${Object.values(p.options)
				.map(
					(o) =>
						`${JSON.stringify(o.figma ?? o.label)}: ${JSON.stringify(o.class ? ` ${o.class}` : '')}`
				)
				.join(', ')} }),`;
		if (p.type === 'boolean')
			return `\t\t${key}: figma.boolean(${JSON.stringify(p.figma)}${p.class ? `, { true: ${JSON.stringify(` ${p.class}`)}, false: '' }` : ''}),`;
		return `\t\t${key}: figma.string(${JSON.stringify(p.figma)}),`;
	});
	const enumKeys = mapped
		.filter(([, p]) => p.type === 'enum' || (p.type === 'boolean' && p.class))
		.map(([k]) => k);
	// EIN Durchgang — ein eingesetztes `\${variant}` darf kein zweites Mal ersetzt werden.
	const example = def.template.replace(/\{(\w+)\}/g, (match, name) => {
		if (name === 'classes') return enumKeys.map((k) => `\${${k}}`).join('');
		if (name === 'attrs') return '';
		if (mapped.some(([k, p]) => k === name && p.type === 'text')) return `\${${name}}`;
		const p = def.props[name];
		return p ? String(p.default) : match;
	});
	return [
		`// Generiert aus src/components/${def.slug}/${def.slug}.def.js — nicht von Hand ändern.`,
		figmaStatusLine(def.slug),
		`// Veröffentlichen: npx figma connect publish (braucht FIGMA_ACCESS_TOKEN).`,
		"import figma, { html } from '@figma/code-connect/html';",
		'',
		`figma.connect(${JSON.stringify(def.figma?.url)}, {`,
		'\tprops: {',
		...props,
		'\t},',
		`\texample: ({ ${mapped.map(([k]) => k).join(', ')} }) => html\`${example}\`,`,
		'});',
		''
	]
		.filter((l, i) => l !== '' || i > 2)
		.join('\n');
}
