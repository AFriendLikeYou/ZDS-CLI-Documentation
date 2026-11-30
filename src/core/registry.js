// @ts-check
/**
 * Registry: findet jede Komponente über ihre `<slug>.def.js` — eine neue
 * Komponente ist ein neuer Ordner, kein Eintrag in einer Liste.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { partsRule } from './check.js';
import { EDITORIAL_FIELDS, splitFrontmatter } from './frontmatter.js';
import { buildIcons } from './icons.js';

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(here, '..', '..');
export const COMPONENTS_DIR = join(ROOT, 'src', 'components');
export const TEMPLATES_DIR = join(ROOT, 'src', 'templates');
export const DOCS_DIR = join(ROOT, 'src', 'docs');

/** Erlaubte Status; „test“ zeigt nur den Aufbau und fehlt deshalb in Index, Suche und Anleitung. */
export const STATUSES = ['draft', 'ready', 'deprecated', 'test'];

/**
 * @typedef {object} Entry
 * @property {import('./types.js').ComponentDef} def
 * @property {string} dir
 * @property {string} css      Inhalt der Pattern-CSS
 * @property {string} [js]     Inhalt der Verhaltensdatei
 * @property {string} md       Redaktion (Markdown)
 * @property {any} [figmaSnapshot]  <slug>.figma.json (Figma-Momentaufnahme), falls vorhanden
 * @property {{ meta: any, css: string, elsewhere: any[] } & Record<string, any>} [zeitde]
 *   zeit.de-Momentaufnahme (<slug>.zeitde.json + Live-Auszug <slug>.zeitde.css), falls abgerufen
 */

/** @returns {Promise<Map<string, Entry>>} */
async function loadComponents() {
	const map = new Map();
	for (const slug of readdirSync(COMPONENTS_DIR).sort()) {
		const dir = join(COMPONENTS_DIR, slug);
		const defFile = join(dir, `${slug}.def.js`);
		if (!existsSync(defFile)) continue;
		/** @type {import('./types.js').ComponentDef} */
		const machine = (await import(pathToFileURL(defFile).href)).default;
		if (machine.slug !== slug)
			throw new Error(`${defFile}: slug "${machine.slug}" passt nicht zum Ordner "${slug}".`);
		const read = (/** @type {string} */ f) => readFileSync(join(dir, f), 'utf8');
		const mdFile = join(dir, `${slug}.md`);
		const figmaFile = join(dir, `${slug}.figma.json`);
		const zeitdeFile = join(dir, `${slug}.zeitde.json`);
		const { data, body } = splitFrontmatter(existsSync(mdFile) ? readFileSync(mdFile, 'utf8') : '');
		// Redaktion gewinnt: Was im Frontmatter steht, überschreibt die Definition.
		const def = {
			...machine,
			...Object.fromEntries(EDITORIAL_FIELDS.filter((k) => k in data).map((k) => [k, data[k]]))
		};
		for (const k of ['summary', 'status'])
			if (!def[k]) throw new Error(`${slug}: „${k}“ fehlt (Frontmatter von ${slug}.md).`);
		if (!STATUSES.includes(def.status))
			throw new Error(`${slug}: Status „${def.status}“ gibt es nicht (${STATUSES.join(', ')}).`);
		def.a11y ??= [];
		def.related ??= [];
		// Pflichtteile errechnet das Paket aus den Varianten; die Regel steht neben den eigenen.
		def.rules = [...(def.rules ?? []), ...partsRule(def)];
		map.set(slug, {
			def,
			dir,
			css: read(def.files.css),
			js: def.files.js ? read(def.files.js) : undefined,
			md: body,
			figmaSnapshot: existsSync(figmaFile)
				? JSON.parse(readFileSync(figmaFile, 'utf8'))
				: undefined,
			zeitde:
				existsSync(zeitdeFile) && existsSync(join(dir, `${slug}.zeitde.css`))
					? { ...JSON.parse(readFileSync(zeitdeFile, 'utf8')), css: read(`${slug}.zeitde.css`) }
					: undefined
		});
	}
	return map;
}

/** @returns {Promise<Map<string, import('./types.js').TemplateDef>>} */
async function loadTemplates() {
	const map = new Map();
	if (!existsSync(TEMPLATES_DIR)) return map;
	for (const file of readdirSync(TEMPLATES_DIR)
		.filter((f) => f.endsWith('.def.js'))
		.sort()) {
		/** @type {import('./types.js').TemplateDef} */
		const def = (await import(pathToFileURL(join(TEMPLATES_DIR, file)).href)).default;
		map.set(def.name, def);
	}
	return map;
}

/**
 * Leitfäden (redaktionell, wie Astryx' `docs`): src/docs/<slug>.md mit Frontmatter.
 * @returns {Map<string, { slug: string, title: string, summary: string, category: string, order: number, body: string } & Record<string, unknown>>}
 */
function loadDocs() {
	const map = new Map();
	if (!existsSync(DOCS_DIR)) return map;
	const list = readdirSync(DOCS_DIR)
		.filter((f) => f.endsWith('.md'))
		.map((file) => {
			const { data, body } = splitFrontmatter(readFileSync(join(DOCS_DIR, file), 'utf8'));
			const slug = file.replace(/\.md$/, '');
			if (!data.title) throw new Error(`src/docs/${file}: title fehlt.`);
			return {
				slug,
				...data,
				title: data.title,
				summary: data.summary ?? '',
				category: data.category ?? 'Leitfaden',
				order: data.order ?? 99,
				body
			};
		})
		.sort((a, b) => a.order - b.order);
	for (const d of list) map.set(d.slug, d);
	return map;
}

/** Alle SVGs aus @zeitonline/icons, relativ zu dessen svg/-Ordner. */
function loadIcons() {
	const pkgDir = dirname(createRequire(import.meta.url).resolve('@zeitonline/icons/package.json'));
	const svgDir = join(pkgDir, 'svg');
	/** @type {Record<string, string>} */
	const files = {};
	for (const entry of readdirSync(svgDir, { recursive: true, withFileTypes: true })) {
		if (!entry.isFile() || !entry.name.endsWith('.svg')) continue;
		const full = join(entry.parentPath ?? entry.path, entry.name);
		files[full.slice(svgDir.length + 1)] = readFileSync(full, 'utf8');
	}
	const version = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8')).version;
	return { icons: buildIcons(files), version };
}

/**
 * Tokens aus @zeitonline/design-system als Liste (Name, Wert im hellen Modus) — für die
 * Prüfung des eigenen CSS. Fehlt das Paket, bleibt die Liste leer und die Prüfung entfällt.
 * @returns {{ name: string, light: string }[]}
 */
function loadTokens() {
	try {
		const dir = dirname(
			createRequire(import.meta.url).resolve('@zeitonline/design-system/package.json')
		);
		const css = readFileSync(join(dir, 'design-system.css'), 'utf8').replace(
			/\/\*[\s\S]*?\*\//g,
			''
		);
		// Dazu die Layout-Grundwerte des Pakets (src/foundations/layout.css), erste Angabe je Name.
		const layout = readFileSync(join(ROOT, 'src', 'foundations', 'layout.css'), 'utf8').replace(
			/\/\*[\s\S]*?\*\//g,
			''
		);
		const root = css.match(/:root\s*\{([^}]*)\}/);
		const layoutRoot = layout.match(/:root\s*\{([^}]*)\}/);
		const pairs = (/** @type {string} */ body) =>
			body
				.split(';')
				.map((d) => d.split(':').map((x) => x.trim()))
				.filter(([name, value]) => name?.startsWith('--') && value);
		// Dunkelwerte aus dem Block für html.color-scheme-dark, damit tokens() hell und dunkel kennt
		const darkBody = css.match(/[^{}]*html\.color-scheme-dark[^{}]*\{([^}]*)\}/)?.[1] ?? '';
		const dark = new Map(pairs(darkBody));
		return pairs(`${root?.[1] ?? ''};${layoutRoot?.[1] ?? ''}`).map(([name, light]) =>
			dark.has(name) ? { name, light, dark: dark.get(name) } : { name, light }
		);
	} catch {
		return [];
	}
}

export const COMPONENTS = await loadComponents();
export const TOKENS = loadTokens();
export const ICONS = loadIcons();
/**
 * Das ZEIT-Logo als Sprite-Symbol (svg-logo-zeit), wie der Header es nutzt. Eine Marke, kein Icon:
 * es steht deshalb nicht in @zeitonline/icons, sondern als Quelle in src/foundations.
 */
export const LOGO = readFileSync(join(ROOT, 'src', 'foundations', 'logo-zeit.svg'), 'utf8');
/**
 * Alle Marken aus src/foundations/logo-*.svg als Sprite-Symbole: id svg-logo-<name> → SVG-Quelltext.
 * Dazu gehören Partnermarken wie academics oder HeyStudium (aus Figma ❖ ZDS übernommen).
 * @type {Record<string, string>}
 */
export const LOGOS = Object.fromEntries(
	readdirSync(join(ROOT, 'src', 'foundations'))
		.filter((f) => /^logo-[\w-]+\.svg$/.test(f))
		.sort()
		.map((f) => [
			`svg-${f.slice(0, -4)}`,
			readFileSync(join(ROOT, 'src', 'foundations', f), 'utf8')
		])
);
export const DOCS = loadDocs();
export const TEMPLATES = await loadTemplates();

/** Bestand von zeit.de (src/zeitde.json, von npm run zeitde:pull geschrieben), falls vorhanden. */
const zeitdeFile = join(ROOT, 'src', 'zeitde.json');
export const ZEITDE = existsSync(zeitdeFile) ? JSON.parse(readFileSync(zeitdeFile, 'utf8')) : null;

const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
export const PACKAGE = { name: pkg.name, version: pkg.version };
