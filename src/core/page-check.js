// @ts-check
// Hüllen um Prüfen und Ansehen: check, usage, hookCheck, inspect (auch async und in ein Verzeichnis).
// Die Regeln selbst stehen in check.js und style-check.js, der Browserlauf in inspect.js.
import { examplesFor } from './rule-examples.js';
import { exp } from './experiments.js';
import { missingAssets } from './assets-check.js';
import { checkMarkup, pathKey } from './check.js';
import { HOOK_FILES } from './guide.js';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_WIDTHS, findChrome, inspectPage, inspectPageAsync } from './inspect.js';
import { ZdsError } from './errors.js';
import { COMPONENTS, ROOT, TOKENS } from './registry.js';
import { usageOf, usageText } from './usage.js';
import { icon, listIcons } from './icon-lookup.js';
import { listTemplates } from './templates.js';

/**
 * @param {string} html  HTML; reines CSS geht auch (wird wie ein <style>-Block geprüft)
 * @param {{ type?: 'html' | 'css', file?: string }} [opts]  Dateiart (ohne Angabe geraten); file: Pfad der
 *   geprüften Datei, dann meldet zds/asset-missing eingebundene Dateien, die neben ihr fehlen
 */
export function check(html, { type, file } = {}) {
	const text = String(html ?? '');
	// CSS ohne Zeilenumbruch einwickeln, damit Zeilen stimmen. Ohne Angabe gilt als CSS, was
	// Regeln, aber kein Tag enthält.
	const css = type ? type === 'css' : !text.includes('<') && text.includes('{');
	const input = css ? `<style>${text}</style>` : text;
	// Fehlende Dateien laufen durch dieselben Ausnahmen wie alle Befunde (mit Grund, sichtbar in ignored).
	const assetsChecked = Boolean(file && !css);
	const result = checkMarkup(
		input,
		[...COMPONENTS.values()].map((e) => e.def),
		TOKENS,
		privateVars(),
		new Map(listIcons().map((i) => [i.name, i.kind])),
		iconPaths(),
		{ extra: assetsChecked ? missingAssets(text, String(file)) : [], assetsChecked }
	);
	// Zu jedem Befund mit Gegenbeispiel ein BAD/GOOD-Paar (rule-examples.js): zeigt, wie es richtig geht.
	// Schalter examples (src/core/experiments.js): erst nach der A/B-Messung immer an.
	if (exp('examples'))
		for (const f of result.findings) {
			const ex = examplesFor(f.rule)[0];
			if (!ex) continue;
			f.example = { bad: ex.bad, good: ex.good };
			// In den Vorschlag, weil Text und knappe MCP-Daten nur message und suggestion zeigen.
			f.suggestion = `${f.suggestion ?? ''} Falsch: ${ex.bad} Richtig: ${ex.good}`.trim();
		}
	return result;
}

/**
 * Was eine Seite benutzt und was sie erfindet, aus dem Code gezählt: Bausteine mit Teilen und
 * Varianten, einfaches HTML ohne Baustein, Entwürfe, eigene Klassen, Lücken.
 * @param {string} html
 */
export function usage(html) {
	const data = usageOf(
		html,
		[...COMPONENTS.values()].map((e) => e.def),
		listTemplates({ kind: 'block' }).map((t) => t.name)
	);
	return { ...data, text: usageText(data) };
}

/** @type {Set<string> | undefined} */
let iconPathCache;
/** Pfade aller Icons des Pakets: Daran erkennt check ein Icon, das als ganzes SVG eingefügt ist. */
function iconPaths() {
	if (iconPathCache) return iconPathCache;
	iconPathCache = new Set(
		listIcons().flatMap((i) =>
			[...icon(i.name, { group: i.group }).svg.matchAll(/\sd="([^"]+)"/g)].map((m) => pathKey(m[1]))
		)
	);
	return iconPathCache;
}

/** @type {Map<string, string> | undefined} */
let privateCache;
/** Eigene Variablen der Komponenten ohne --z- vorn: interne Werte, nicht zum Überschreiben. */
function privateVars() {
	if (privateCache) return privateCache;
	privateCache = new Map();
	for (const { def, css } of COMPONENTS.values())
		for (const [, name] of css
			.replace(/\/\*[\s\S]*?\*\//g, '')
			.matchAll(/(?:^|[;{\s])(--(?!z-)[\w-]+)\s*:/g))
			if (!privateCache.has(name)) privateCache.set(name, def.name);
	return privateCache;
}

/**
 * Seite ansehen: in Chrome bei 320, 768 und 1280 px öffnen, die breiteste zusätzlich dunkel,
 * seitlichen Überlauf und im Dunkelmodus schwachen Textkontrast messen, fotografieren.
 * Ergänzt check um das, was nur im Browser sichtbar wird. Paketpfade zeigen auf dieses dist/.
 * @param {string} html  ganze Seite oder Ausschnitt
 * @param {{ baseDir?: string, widths?: number[], dark?: 'wide' | 'all' | 'off' }} [opts]
 *   baseDir: Ordner für relative Pfade; dark: welche Breiten auch dunkel (wide: die breiteste)
 */
export function inspect(html, { baseDir = process.cwd(), widths = DEFAULT_WIDTHS, dark } = {}) {
	const { chrome, dist } = inspectSetup(dark);
	return inspectResult(
		inspectPage({ html: String(html ?? ''), baseDir, dist, widths, dark, chrome })
	);
}

/**
 * Wie inspect, aber ohne zu blockieren und abbrechbar; für den MCP-Server.
 * @param {string} html
 * @param {{ baseDir?: string, widths?: number[], dark?: 'wide' | 'all' | 'off', signal?: AbortSignal }} [opts]
 */
export async function inspectAsync(
	html,
	{ baseDir = process.cwd(), widths = DEFAULT_WIDTHS, dark, signal } = {}
) {
	const { chrome, dist } = inspectSetup(dark);
	return inspectResult(
		await inspectPageAsync(
			{ html: String(html ?? ''), baseDir, dist, widths, dark, chrome },
			signal
		)
	);
}

/** Chrome und dist/ für inspect; sonst ein verständlicher Fehler. @param {unknown} [dark] */
function inspectSetup(dark) {
	if (dark !== undefined && !['wide', 'all', 'off'].includes(/** @type {string} */ (dark)))
		throw new ZdsError('ERR_INVALID_VALUE', `dark erwartet wide, all oder off, bekam „${dark}“.`, [
			{ name: 'wide', reason: 'nur die breiteste Ansicht auch dunkel (Vorgabe)' },
			{ name: 'all', reason: 'jede Breite auch dunkel' },
			{ name: 'off', reason: 'nicht dunkel ansehen' }
		]);
	const chrome = findChrome();
	if (!chrome)
		throw new ZdsError(
			'ERR_NO_BROWSER',
			'Zum Ansehen braucht es Chrome oder Chromium. Pfad mit der Umgebungsvariable CHROME setzen.'
		);
	const dist = join(ROOT, 'dist');
	if (!existsSync(join(dist, 'zds.css')))
		throw new ZdsError('ERR_NOT_BUILT', 'dist/ fehlt: erst npm run build.');
	return { chrome, dist };
}

/**
 * Befunde und Zusammenfassung aus den Ansichten. Kontrast im Dunkelmodus steht als Warnung bei der
 * dunklen Ansicht (dark[].contrast) und macht ok nicht falsch.
 * @param {{ outDir: string, views: any[], dark: import('./inspect.js').DarkView[] }} r
 */
function inspectResult({ outDir, views, dark }) {
	/** @type {import('./types.js').Finding[]} */
	const findings = views
		.filter((v) => v.overflow)
		.map((v) => ({
			rule: 'view/overflow',
			level: 'error',
			message: `Bei ${v.width} px läuft die Seite seitlich über (${v.pageWidth} px breit).`,
			suggestion: v.causes.length
				? `${v.start.length ? `Beginnt in ${v.start[0].parent} (display: ${v.start[0].display}): ${v.start.map((c) => `${c.element} (${c.width} px)`).join(', ')} sind zu breit${/grid/.test(v.start[0].display) ? '; Spalten mit minmax(0, 1fr) statt 1fr' : ''}. ` : ''}Zu breit darin: ${v.causes.map((c) => `${c.element} (${c.width} px)`).join(', ')}. Bilder mit max-width: 100%, Grid- und Flex-Kinder mit min-width: 0, keine festen Breiten.`
				: 'Feste Breiten suchen; Bilder mit max-width: 100%, Grid- und Flex-Kinder mit min-width: 0.'
		}));
	const fonts = [...new Set(views.flatMap((v) => v.fonts))];
	return {
		ok: findings.length === 0,
		findings,
		views,
		dark,
		outDir,
		houseFonts: fonts.length > 0
	};
}

/** Dateiart nach Endung: .css ist CSS, alles andere Markup. @param {string} file */
export const typeOf = (file) => (/\.css$/i.test(file) ? 'css' : 'html');

/**
 * Prüfung für den Hook: Aus der Meldung von Claude Code (JSON auf stdin) die bearbeitete Datei
 * nehmen. null, wenn es keine Datei ist, die `check` lesen kann.
 * @param {string} input  JSON des Hooks
 * @param {(file: string) => string} read
 */
export function hookCheck(input, read) {
	let file;
	try {
		file = JSON.parse(input)?.tool_input?.file_path;
	} catch {
		return null;
	}
	if (typeof file !== 'string' || !HOOK_FILES.test(file)) return null;
	return { file, ...check(read(file), { type: typeOf(file) }) };
}

/**
 * Wie inspect, aber die Bilder landen in outDir (die CLI nimmt einen Ordner im Projekt statt des
 * Temp-Ordners, damit Agenten im Projekt bleiben).
 * @param {string} html
 * @param {{ baseDir?: string, widths?: number[], dark?: 'wide' | 'all' | 'off', outDir: string }} opts
 */
export function inspectInto(
	html,
	{ baseDir = process.cwd(), widths = DEFAULT_WIDTHS, dark, outDir }
) {
	const { chrome, dist } = inspectSetup(dark);
	return inspectResult(
		inspectPage({ html: String(html ?? ''), baseDir, dist, widths, dark, chrome, outDir })
	);
}
