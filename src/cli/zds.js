#!/usr/bin/env node
// @ts-check
/**
 * zds — die CLI des ZEIT-Designsystems. Dünne Hülle um src/core/api.js:
 * Argumente lesen, API aufrufen, als Text oder JSON-Umschlag ausgeben.
 */
import { execFileSync, spawn } from 'node:child_process';
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	statSync,
	writeFileSync
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import * as api from '../core/api.js';
import { similar } from '../core/errors.js';
import { FONTS_DIR, houseFontFaces } from '../core/fonts.js';
import { MCP_CONFIGS, mergeMcpConfig, SELF_TEST } from '../core/guide.js';
import { darkLines, layoutLines } from '../core/inspect.js';
import { writeTopImage } from '../core/png-crop.js';
import { COMPONENTS_DIR } from '../core/registry.js';
import { parseItemSpec, previewPage, SNAPSHOT_SCRIPT } from '../core/preview.js';
import { COMMANDS, DEFAULT_DETAIL, DETAILS, GLOBAL_OPTIONS } from './commands.js';

const OPTIONS = /** @type {const} */ ({
	json: { type: 'boolean', default: false },
	detail: { type: 'string', default: DEFAULT_DETAIL },
	behavior: { type: 'boolean', default: false },
	repeat: { type: 'string', multiple: true },
	limit: { type: 'string' },
	set: { type: 'string', multiple: true },
	and: { type: 'string', multiple: true },
	html: { type: 'string' },
	theme: { type: 'string' },
	out: { type: 'string' },
	'no-open': { type: 'boolean', default: false },
	share: { type: 'boolean', default: false },
	'no-shot': { type: 'boolean', default: false },
	state: { type: 'string' },
	list: { type: 'boolean', default: false },
	dir: { type: 'string', default: 'zds' },
	force: { type: 'boolean', default: false },
	group: { type: 'string' },
	label: { type: 'string' },
	name: { type: 'string' },
	category: { type: 'string' },
	svg: { type: 'boolean', default: false },
	to: { type: 'string' },
	at: { type: 'string' },
	http: { type: 'boolean', default: false },
	hook: { type: 'boolean', default: false },
	port: { type: 'string' },
	host: { type: 'string' },
	purpose: { type: 'string' },
	contract: { type: 'boolean', default: false },
	context: { type: 'string' },
	widths: { type: 'string' },
	dark: { type: 'string' },
	sprite: { type: 'string' },
	type: { type: 'string' },
	document: { type: 'boolean', default: false },
	skeleton: { type: 'boolean', default: false },
	plan: { type: 'boolean', default: false },
	summary: { type: 'boolean', default: false },
	'docs-only': { type: 'boolean', default: false },
	reporter: { type: 'string' },
	page: { type: 'string' },
	'from-plan': { type: 'string' },
	bare: { type: 'boolean', default: false },
	into: { type: 'string' },
	only: { type: 'string', multiple: true },
	after: { type: 'string' },
	before: { type: 'string' },
	replace: { type: 'string' },
	'no-wrap': { type: 'boolean', default: false },
	props: { type: 'boolean', default: false },
	title: { type: 'string' },
	inner: { type: 'string' },
	slot: { type: 'string' },
	'dry-run': { type: 'boolean', default: false },
	skip: { type: 'string' },
	// zds canvas
	folder: { type: 'string' },
	goal: { type: 'string' },
	note: { type: 'string' },
	template: { type: 'string' },
	'plan-file': { type: 'string' },
	parent: { type: 'string' },
	request: { type: 'string' },
	agent: { type: 'string' },
	text: { type: 'string' },
	author: { type: 'string' },
	for: { type: 'string' },
	all: { type: 'boolean', default: false },
	frame: { type: 'string' },
	url: { type: 'string' },
	minutes: { type: 'string' },
	slug: { type: 'string' },
	reopen: { type: 'boolean', default: false },
	against: { type: 'boolean', default: false },
	width: { type: 'string' },
	restore: { type: 'boolean', default: false },
	help: { type: 'boolean', short: 'h', default: false }
});

/**
 * Unbekannte Schalter (`--query`) brachen bisher mit einem Stapel von Node ab. Jetzt eine Meldung mit
 * den ähnlichen Schaltern, wie Astryx' Antwort auf eine „stray option“; mit --json als Fehler-JSON.
 */
function parseCommandLine() {
	try {
		return parseArgs({ allowPositionals: true, options: OPTIONS, tokens: true });
	} catch (err) {
		const flag = /'(-[^']+)'/.exec(String(/** @type {Error} */ (err).message))?.[1] ?? '';
		// Vorschläge nur aus den Schaltern des Befehls, nicht aus allen (list --foo → --to war irreführend).
		const spec = COMMANDS.find((c) => process.argv.slice(2).includes(c.name));
		const flags = commandFlags(spec);
		const e = new api.ZdsError(
			'ERR_UNKNOWN_ARGUMENT',
			`Unbekannte oder unvollständige Angabe ${flag}${spec ? ` bei zds ${spec.name}` : ''}. Erlaubt: ${flags.join(', ')}. Werte ohne Schalter stehen als Wort dahinter, z. B. zds tokens 24px.`,
			similar(flag, flags)
		);
		if (process.argv.includes('--json'))
			process.stdout.write(
				`${JSON.stringify({ error: e.message, code: e.code, suggestions: e.suggestions }, null, 2)}\n`
			);
		else {
			process.stderr.write(`${e.code}: ${e.message}\n`);
			for (const s of e.suggestions) process.stderr.write(`  Meinten Sie: ${s.name}?\n`);
		}
		process.exit(1);
	}
}

/**
 * Schalter, die ein Befehl kennt: seine eigenen und die globalen (commands.js).
 * @param {(typeof COMMANDS)[number] | undefined} spec
 */
function commandFlags(spec) {
	return [...GLOBAL_OPTIONS, ...(spec?.options ?? [])].map((o) => o.flag);
}

const { values: opts, positionals, tokens } = parseCommandLine();

const [command, ...args] = positionals;

/** Wörter aus anderen Kommandozeilen: Wort → [unser Befehl, woher man es kennt]. */
const OTHER_CLI_WORDS = /** @type {Record<string, [string, string]>} */ ({
	ls: ['list', 'der Shell'],
	show: ['component', 'git und npm'],
	info: ['component', 'npm'],
	view: ['preview', 'npm'],
	lint: ['check', 'ESLint'],
	validate: ['check', 'Validatoren'],
	test: ['check', 'npm'],
	audit: ['check', 'npm'],
	find: ['search', 'der Shell'],
	grep: ['search', 'der Shell'],
	generate: ['render', 'Generatoren'],
	create: ['new', 'vielen Werkzeugen'],
	help: ['manifest', 'vielen Werkzeugen'],
	layout: ['build', 'Seitenbaukästen'],
	page: ['build', 'Seitenbaukästen'],
	report: ['gap', 'Astryx (gap-report)']
});

/**
 * Hinweise auf stderr: stdout bleibt sauber zum Weiterleiten. Mit --json oder ohne Zeilen nichts.
 * @param {string[]} lines @param {{ gap?: boolean }} [o]  gap: Leerzeile davor
 */
function hint(lines, { gap = false } = {}) {
	if (lines.length && !opts.json) process.stderr.write(`${gap ? '\n' : ''}${lines.join('\n')}\n`);
}

/** @param {string} type @param {unknown} data @param {string} text */
function out(type, data, text) {
	process.stdout.write(opts.json ? `${JSON.stringify({ type, data }, null, 2)}\n` : `${text}\n`);
}

/** Pfad kurz: relativ zum Arbeitsordner, wenn er darin liegt, sonst mit ~ für den Home-Ordner. @param {string} file */
const shortPath = (file) => {
	const rel = relative(process.cwd(), file);
	if (rel && !rel.startsWith('..')) return rel;
	return file.startsWith(homedir()) ? `~${file.slice(homedir().length)}` : file;
};

/**
 * Wie out, aber mit --out in eine Datei: Markup und Bauplan landen dann ohne Umleiten im Projekt,
 * stdout bleibt leer (mit --json kommt der Umschlag mit dem Pfad), die Meldung geht auf stderr.
 * @param {string} type @param {Record<string, unknown>} data @param {string} text
 */
/**
 * Pfad zu dist/ für eine ganze Seite, vom Ordner der Ausgabedatei aus: Liegt die Seite in einem
 * Unterordner (--out seiten/start.html), zeigen die Stylesheets sonst ins Leere (zds/asset-missing).
 * Ohne --out oder ohne installiertes Paket im Arbeitsordner bleibt die Vorgabe.
 */
function assetBase() {
	// Das installierte Paket: im Arbeitsordner, sonst das, aus dem dieser Befehl läuft (wer in einem
	// Unterordner arbeitet, hat node_modules eine Ebene höher). Aus dem Quell-Repo heraus bleibt die Vorgabe.
	const local = resolve('node_modules/@zeitonline/zds/dist');
	const own = fileURLToPath(new URL('../../dist', import.meta.url));
	const dist = existsSync(local) ? local : own.split(sep).includes('node_modules') ? own : null;
	if (!dist) return undefined;
	const from = opts.out ? dirname(resolve(opts.out)) : process.cwd();
	return relative(from, dist).split(sep).join('/') || '.';
}

function emit(type, data, text) {
	if (!opts.out) return out(type, data, text);
	const file = resolve(opts.out);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, `${text}\n`);
	if (opts.json) out(type, { ...data, file }, '');
	else process.stderr.write(`Geschrieben: ${shortPath(file)}\n`);
}

/** @param {unknown} err */
function fail(err) {
	const e = err instanceof api.ZdsError ? err : new api.ZdsError('ERR_INTERNAL', String(err));
	if (opts.json)
		process.stdout.write(
			`${JSON.stringify({ error: e.message, code: e.code, suggestions: e.suggestions }, null, 2)}\n`
		);
	else {
		process.stderr.write(`${e.code}: ${e.message}\n`);
		for (const s of e.suggestions) process.stderr.write(`  Meinten Sie: ${s.name}?\n`);
	}
	process.exit(1);
}

/** Hilfe zu einem Befehl: Zweck, Angaben, Schalter, Beispiele (aus commands.js). @param {string} name */
function commandHelp(name) {
	const c = COMMANDS.find((x) => x.name === name);
	if (!c) return help();
	const args = (c.args ?? []).map((a) => (a.required ? `<${a.name}>` : `[${a.name}]`)).join(' ');
	return [
		`zds ${c.name}${args ? ` ${args}` : ''}`,
		'',
		c.summary,
		...((c.options ?? []).length
			? [
					'',
					'Schalter:',
					...(c.options ?? []).map((o) => `  ${o.flag}${o.description ? `  ${o.description}` : ''}`)
				]
			: []),
		...((c.examples ?? []).length
			? ['', 'Beispiele:', ...(c.examples ?? []).map((e) => `  ${e}`)]
			: []),
		'',
		`Global: --json, --detail ${DETAILS.join('|')}`
	].join('\n');
}

function help() {
	const width = Math.max(...COMMANDS.map((c) => c.name.length));
	return [
		'zds — ZEIT-Designsystem',
		'',
		...COMMANDS.map((c) => `  ${c.name.padEnd(width)}  ${c.summary}`),
		'',
		`Global: --json (Umschlag { type, data }), --detail ${DETAILS.join('|')} (Vorgabe ${DEFAULT_DETAIL})`,
		'Maschinenlesbar: zds manifest --json'
	].join('\n');
}

/** Adresse oder Datei im Standardbrowser öffnen. @param {string} target */
function openInBrowser(target) {
	const [cmd, cmdArgs] =
		process.platform === 'darwin'
			? ['open', [target]]
			: process.platform === 'win32'
				? ['cmd', ['/c', 'start', '', target]]
				: ['xdg-open', [target]];
	spawn(String(cmd), /** @type {string[]} */ (cmdArgs), {
		detached: true,
		stdio: 'ignore'
	}).unref();
}

/** @param {string[]} pairs */
function parseSet(pairs) {
	/** @type {Record<string, string|boolean>} */
	const values = {};
	for (const pair of pairs) {
		const i = pair.indexOf('=');
		if (i < 1) throw new api.ZdsError('ERR_NO_INPUT', `--set erwartet key=value, bekam „${pair}“.`);
		const raw = pair.slice(i + 1);
		values[pair.slice(0, i)] = raw === 'true' ? true : raw === 'false' ? false : raw;
	}
	return values;
}

/**
 * Schalter, Werte und Angaben gegen den Befehl prüfen (commands.js). Bis 30.11. teilten alle Befehle
 * einen Katalog: `render --name x` oder `skill installieren` liefen mit Exit 0 durch, und der Agent
 * glaubte, es habe gewirkt.
 * @param {(typeof COMMANDS)[number]} spec
 */
function checkCommandLine(spec) {
	/** @type {{ flag: string, type: string, choices?: readonly string[], list?: boolean }[]} */
	const allowed = [...GLOBAL_OPTIONS, ...(spec.options ?? [])];
	const flags = allowed.map((o) => o.flag);
	for (const t of tokens ?? []) {
		if (t.kind !== 'option') continue;
		const o = allowed.find((x) => x.flag === `--${t.name}`);
		if (!o)
			throw new api.ZdsError(
				'ERR_UNKNOWN_ARGUMENT',
				`zds ${spec.name} kennt ${t.rawName} nicht. Erlaubt: ${flags.join(', ')}.`,
				similar(`--${t.name}`, flags)
			);
		const value = t.value ?? '';
		if (o.choices) {
			const given = o.list ? value.split(',').map((v) => v.trim()) : [value];
			const bad = given.find((v) => !o.choices?.includes(v));
			if (bad !== undefined)
				throw new api.ZdsError(
					'ERR_INVALID_VALUE',
					`${o.flag} kennt „${bad}“ nicht (erlaubt: ${o.choices.join(', ')}${o.list ? '; mehrere mit Komma' : ''}).`,
					similar(bad, [...o.choices])
				);
		}
		if (o.type === 'number' && !(Number(value) > 0))
			throw new api.ZdsError(
				'ERR_INVALID_VALUE',
				`${o.flag} erwartet eine Zahl, bekam „${value}“.`
			);
	}
	const specArgs = spec.args ?? [];
	if (!specArgs.length && args.length)
		throw new api.ZdsError(
			'ERR_UNKNOWN_ARGUMENT',
			`zds ${spec.name} nimmt keine Angabe ohne Schalter (bekam „${args[0]}“).${flags.length ? ` Schalter: ${flags.join(', ')}.` : ''}`
		);
	for (const [i, a] of specArgs.entries()) {
		const choices = /** @type {{ choices?: string[] }} */ (a).choices;
		if (choices && args[i] !== undefined && !choices.includes(args[i]))
			throw new api.ZdsError(
				'ERR_UNKNOWN_ARGUMENT',
				`zds ${spec.name} kennt „${args[i]}“ nicht. Erlaubt: ${choices.map((c) => `zds ${spec.name} ${c}`).join(', ')} oder zds ${spec.name} ohne Angabe (nur ausgeben, schreibt nichts).`,
				choices.map((c) => ({ name: `zds ${spec.name} ${c}`, reason: a.description ?? '' }))
			);
	}
}

/**
 * Datei lesen, - für stdin. Fehlt sie, ERR_FILE_NOT_FOUND wie bei check, statt eines Rohfehlers mit
 * Stapel (bis 30.11. bei render --from-plan, --inner und usage).
 * @param {string} path
 */
function readInput(path) {
	if (path === '-') return readFileSync(0, 'utf8');
	const file = resolve(path);
	if (!existsSync(file) || statSync(file).isDirectory())
		throw new api.ZdsError('ERR_FILE_NOT_FOUND', `Nicht gefunden: ${path}`);
	return readFileSync(file, 'utf8');
}

/**
 * Plan samt erlaubten Werten je Baustein: spart die einzelnen Nachschlage-Aufrufe. Mit --bare nur
 * die Liste der Bausteine wie bisher. @param {any} plan
 */
function withAllowed(plan) {
	return opts.bare ? plan : api.planWithLegend(plan);
}

/** Bauplan aus JSON; kaputtes JSON als ERR_INVALID_VALUE mit der Stelle. @param {string} text @param {string} source */
function parsePlan(text, source) {
	try {
		return JSON.parse(text);
	} catch (err) {
		throw new api.ZdsError(
			'ERR_INVALID_VALUE',
			`${source === '-' ? 'stdin' : source} ist kein gültiger Bauplan (JSON): ${/** @type {Error} */ (err).message}`,
			[{ name: 'zds template <name> --plan --out plan.json', reason: 'gültigen Plan holen' }]
		);
	}
}

/**
 * Aufruf im Skill. Der Skill liegt global (~/.claude/skills) und gilt für jedes Projekt; ein fester
 * Pfad zu einer Fassung des Pakets bräche die anderen (doctor meldete „veraltet“, --force bräche das
 * andere Projekt). npx --no-install nimmt die Fassung des Projekts, in dem der Assistent arbeitet.
 */
const SKILL_RUN = 'npx --no-install zds';

/**
 * So ruft ein Assistent diese CLI auf: im Projekt, das das Paket nutzt, über npx; im Repo des
 * Pakets selbst (noch nicht veröffentlicht) über den Pfad dieser Datei.
 */
function cliCall() {
	const self = fileURLToPath(import.meta.url);
	return self.includes(`${sep}node_modules${sep}`) ? 'npx --no-install zds' : `node ${self}`;
}

/**
 * Dateien zum Prüfen: eine Datei direkt, ein Ordner mit allem, was check lesen kann.
 * @param {string} path
 * @returns {string[]}
 */
function filesIn(path) {
	if (!existsSync(path)) throw new api.ZdsError('ERR_FILE_NOT_FOUND', `Nicht gefunden: ${path}`);
	if (!statSync(path).isDirectory()) return [path];
	return readdirSync(path, { withFileTypes: true }).flatMap((d) =>
		d.name.startsWith('.') || d.name === 'node_modules'
			? []
			: d.isDirectory()
				? filesIn(join(path, d.name))
				: api.HOOK_FILES.test(d.name)
					? [join(path, d.name)]
					: []
	);
}

/** @param {{ file: string, findings: import('../core/types.js').Finding[], ignored?: any[] }[]} files */
function findingsText(files) {
	// Ausnahmen stehen mit in der Ausgabe: Was abgeschaltet ist, soll man sehen, nicht suchen müssen.
	/** @type {Record<string, string>} */
	const scope = { file: 'ganze Datei', rule: 'nächste CSS-Regel', element: 'nächstes Element' };
	return files
		.flatMap((f) => {
			const exceptions = (f.ignored ?? []).map(
				(i) =>
					`${f.file}:${i.line ?? '?'}  Ausnahme  ${i.rule}  (${scope[i.scope] ?? i.scope}, ${i.suppressed ?? 0} unterdrückt): ${i.reason}`
			);
			// Viele offene Platzhalter (ungefüllter Plan gebaut) sind EIN Befund, nicht hundert Zeilen.
			const open = f.findings.filter((x) => x.rule === 'zds/placeholder-text');
			const shown =
				open.length > 8 ? f.findings.filter((x) => x.rule !== 'zds/placeholder-text') : f.findings;
			const summary =
				open.length > 8
					? [
							`${f.file}:${open[0].line ?? '?'}  Warnung  zds/placeholder-text  ${open.length} Platzhalter aus der Vorlage stehen noch da, etwa ${open
								.slice(0, 5)
								.map((x) => /\[[^\]]+\]/.exec(x.message)?.[0] ?? '')
								.filter(Boolean)
								.join(
									', '
								)} …\n    → Im Bauplan füllen und neu bauen (zds render --from-plan); alle Stellen: zds check ${f.file} --json`
						]
					: [];
			const findings = [
				...summary,
				...shown.map(
					(x) =>
						`${f.file}:${x.line ?? '?'}  ${x.level === 'error' ? 'Fehler ' : 'Warnung'}  ${x.rule}  ${x.message}${x.suggestion ? `\n    → ${x.suggestion}` : ''}`
				)
			];
			return [...(findings.length ? findings : [`${f.file}: ok`]), ...exceptions];
		})
		.join('\n');
}

/**
 * `zds check --hook`: von Claude Code nach jedem Bearbeiten aufgerufen. Ohne Befund still;
 * mit Befund Exit-Code 2, damit Claude Code die Meldungen an den Assistenten zurückgibt.
 */
function hookCheck() {
	const result = api.hookCheck(readFileSync(0, 'utf8'), (f) => readFileSync(f, 'utf8'));
	if (!result?.findings.length) return;
	// Kurzer Pfad: Die Meldung landet bei jedem Bearbeiten im Gespräch des Assistenten.
	const file = relative(process.cwd(), result.file) || result.file;
	process.stderr.write(
		`zds check hat in ${file} etwas gefunden. Fehler beheben, Warnungen nur mit Begründung stehen lassen:\n${findingsText([{ ...result, file }])}\n`
	);
	process.exit(2);
}

/**
 * Was die Install-Befehle schreiben und init/doctor zusammenfassen, je Ziel: Datei, bisheriger Inhalt
 * (null: fehlt) und neuer Inhalt. index, skill, hook und agents install nutzen dieselben Funktionen.
 * @typedef {{ part: string, file: string, before: string | null, after: string, error?: string, differs?: boolean, command?: string }} Target
 */

/** @param {string} file */
const readOrNull = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : null);

/** @param {string} file @returns {Target} */
function indexTarget(file) {
	const before = readOrNull(file);
	return {
		part: 'index',
		file,
		before,
		after: api.index({ run: cliCall(), existing: before ?? '' })
	};
}

/** @param {string} root  Ordner der Skills, darin zds/SKILL.md @returns {Target} */
function skillTarget(root) {
	const file = join(root, 'zds', 'SKILL.md');
	return { part: 'skill', file, before: readOrNull(file), after: api.skill({ run: SKILL_RUN }) };
}

/**
 * Die Anleitung als Datei neben dem Skill: Wo kein Terminal läuft (Chat-Clients), kann der Assistent
 * `zds guide` nicht ausführen und liest stattdessen diese Fassung. Sie entsteht aus derselben Quelle
 * und veraltet mit dem Skill; init und doctor führen sie als eigenes Ziel.
 * @param {string} root  Ordner der Skills, darin zds/guide.md @returns {Target}
 */
function skillGuideTarget(root) {
	const file = join(root, 'zds', 'guide.md');
	return { part: 'skill', file, before: readOrNull(file), after: api.guide({ run: SKILL_RUN }) };
}

/** @param {string} file @param {string | null} text */
function parseJsonFile(file, text) {
	try {
		return text?.trim() ? JSON.parse(text) : {};
	} catch {
		throw new api.ZdsError(
			'ERR_INVALID_SETTINGS',
			`${file} ist kein gültiges JSON. Erst reparieren, dann noch einmal.`
		);
	}
}

/** @param {string} file @returns {Target} */
function hookTarget(file) {
	const before = readOrNull(file);
	const result = api.hook({ run: cliCall(), settings: parseJsonFile(file, before) });
	const after = result.changed ? `${JSON.stringify(result.settings, null, 2)}\n` : (before ?? '');
	return { part: 'hook', file, before, after, command: result.command };
}

/** @param {string} dir @returns {Target[]} */
const agentTargets = (dir) =>
	api.agents({ run: cliCall() }).map((a) => {
		const file = join(dir, a.file);
		return { part: 'agents', file, before: readOrNull(file), after: a.content };
	});

/** MCP-Konfigurationen für Claude Code, Cursor und VS Code; nur der zds-Eintrag kommt dazu. @returns {Target[]} */
const mcpTargets = () =>
	MCP_CONFIGS.map((c) => {
		const file = resolve(c.file);
		const before = readOrNull(file);
		try {
			const merged = mergeMcpConfig(parseJsonFile(file, before), c, { force: opts.force });
			const after = merged.changed ? `${JSON.stringify(merged.config, null, 2)}\n` : (before ?? '');
			return { part: `mcp (${c.client})`, file, before, after, differs: merged.differs };
		} catch (err) {
			return {
				part: `mcp (${c.client})`,
				file,
				before,
				after: before ?? '',
				error: String(/** @type {Error} */ (err).message)
			};
		}
	});

/** Alle Ziele von init und doctor; --skip index,skill,hook,agents,mcp lässt Teile weg. */
function setupTargets() {
	const skip = new Set((opts.skip ?? '').split(',').map((x) => x.trim()));
	const safe = (
		/** @type {() => Target[]} */ make,
		/** @type {string} */ part,
		/** @type {string} */ file
	) => {
		try {
			return make();
		} catch (err) {
			return [
				{ part, file, before: null, after: '', error: String(/** @type {Error} */ (err).message) }
			];
		}
	};
	const settings = resolve('.claude', 'settings.json');
	return [
		...(skip.has('index') ? [] : [indexTarget(resolve('AGENTS.md'))]),
		...(skip.has('skill')
			? []
			: [
					skillTarget(join(homedir(), '.claude', 'skills')),
					skillGuideTarget(join(homedir(), '.claude', 'skills'))
				]),
		...(skip.has('hook') ? [] : safe(() => [hookTarget(settings)], 'hook', settings)),
		...(skip.has('agents') ? [] : agentTargets(resolve('.claude', 'agents'))),
		...(skip.has('mcp') ? [] : mcpTargets())
	];
}

/**
 * Stand eines Ziels: fehlt, veraltet (würde sich ändern), aktuell, abweichend (eigener zds-Eintrag
 * bleibt stehen) oder ungültig (kein JSON).
 * @param {Target} t
 */
const targetStatus = (t) =>
	t.error
		? 'ungültig'
		: t.before === null
			? 'fehlt'
			: t.before !== t.after
				? 'veraltet'
				: t.differs
					? 'abweichend'
					: 'aktuell';

/** @param {Target} t */
function writeTarget(t) {
	mkdirSync(dirname(t.file), { recursive: true });
	writeFileSync(t.file, t.after);
}

const commands = {
	list() {
		const list = api.listComponents();
		out(
			'component-list',
			list,
			list
				.map((c) => `${c.slug.padEnd(12)} ${c.name} (${c.category}, ${c.status}) — ${c.summary}`)
				.join('\n')
		);
	},
	search() {
		const results = api.search(args.join(' '), { limit: opts.limit ? Number(opts.limit) : 10 });
		out(
			'search-results',
			results,
			results.length
				? results.map((r) => `${r.kind.padEnd(9)} ${r.name.padEnd(12)} ${r.summary}`).join('\n')
				: 'Keine Treffer.'
		);
	},
	inspect() {
		if (!args[0])
			throw new api.ZdsError('ERR_NO_INPUT', 'HTML-Datei angeben: zds inspect seite.html');
		filesIn(args[0]);
		const widths = (opts.widths ?? '320,768,1280')
			.split(',')
			.map(Number)
			.filter((n) => n > 0);
		// Bilder neben der Seite (<ordner der seite>/.zds/inspect/<datei>/), nicht im Temp-Ordner: Agenten
		// arbeiten nur im Projekt. Neben der Seite, weil zwei Seiten gleichen Namens in verschiedenen Ordnern
		// sonst dieselben Bilder überschrieben (Runde 9: ein Agent sah das Bild der Nachbaraufgabe).
		const name = args[0]
			.replace(/^.*[\\/]/, '')
			.replace(/\.[^.]*$/, '')
			.replace(/[^\w-]+/g, '-');
		const r = api.inspectInto(readFileSync(args[0], 'utf8'), {
			baseDir: dirname(resolve(args[0])),
			widths,
			dark: /** @type {any} */ (opts.dark),
			outDir: resolve(
				opts.out ?? join(dirname(resolve(args[0])), '.zds', 'inspect', name || 'seite')
			)
		});
		// Lange Seiten: das obere Stück zusätzlich als eigenes Bild, verkleinert ist das ganze unlesbar.
		for (const v of [...r.views, ...r.dark])
			Object.assign(v, {
				pngTop: writeTopImage(v.png, { read: (f) => readFileSync(f), write: writeFileSync })
			});
		out(
			'inspect-result',
			r,
			[
				...r.views.flatMap((v) => [
					v.measured === false
						? `${v.width} px: nicht gemessen, Chrome hat nichts geliefert (als root ZDS_CHROME_FLAGS=--no-sandbox oder ohne root starten)`
						: `${v.width} px: ${v.overflow ? `läuft über (${v.pageWidth} px)` : 'passt'}${v.png ? `  Bild: ${shortPath(v.png)}` : ''}${v.pngTop ? `, oben: ${shortPath(v.pngTop)}` : ''}`,
					...layoutLines(v)
				]),
				...r.dark.flatMap((v) => [
					v.measured
						? `${v.width} px dunkel:${v.png ? ` Bild: ${shortPath(v.png)}` : ''}${v.pngTop ? `, oben: ${shortPath(v.pngTop)}` : ''}`
						: `${v.width} px dunkel: nicht gemessen, Chrome hat nicht dunkel gerendert${v.png ? `  Bild: ${shortPath(v.png)}` : ''}`,
					...(v.measured ? darkLines(v) : [])
				]),
				...r.findings.map((f) => `Fehler  ${f.rule}  ${f.message}\n    → ${f.suggestion}`),
				r.houseFonts
					? ''
					: 'Hinweis: Hausschriften nicht geladen, die Bilder zeigen Systemschrift.',
				`Die Bilder ansehen${r.dark.length ? ', auch das dunkle' : ''}: Passt die Reihenfolge, ist die Hauptaktion sofort erkennbar, ist nichts abgeschnitten${r.dark.length ? ', bleibt im Dunkelmodus alles lesbar' : ''}?`
			]
				.filter(Boolean)
				.join('\n')
		);
		if (!r.ok) process.exitCode = 1;
	},
	suggest() {
		const s = api.suggest(args.join(' '), { limit: opts.limit ? Number(opts.limit) : 3 });
		const lines = s.candidates.map((c) =>
			[
				`${c.kind === 'template' ? 'Vorlage' : 'Komponente'} ${c.slug} (${c.name}, ${c.status}) — Sicherheit ${c.confidence}`,
				...c.reasons.map((r) => `  + ${r}`),
				...c.cautions.map((r) => `  ! Wann nicht: ${r}`)
			].join('\n')
		);
		out('suggestion', s, [`Ergebnis: ${s.result}`, ...lines, '', s.next].join('\n'));
	},
	tokens() {
		if (opts.contract) {
			const c = api.themeContract();
			return out(
				'theme-contract',
				{ steps: c.steps, groups: c.groups, rules: c.rules, gaps: c.gaps },
				c.text
			);
		}
		const list = api.tokens({ purpose: opts.purpose, query: args[0] });
		out(
			'tokens',
			list,
			list
				.map(
					(t) =>
						`${t.name.padEnd(36)} ${t.purpose.padEnd(13)} ${t.tier.padEnd(8)} ${t.light}${t.dark && t.dark !== t.light ? ` / ${t.dark}` : ''}\n${t.use ? `${''.padEnd(37)}Zweck: ${t.use}\n` : ''}${''.padEnd(37)}${t.usedCount ? `genutzt in ${t.usedIn.join('; ')}${t.usedCount > t.usedIn.length ? ` und ${t.usedCount - t.usedIn.length} weiteren` : ''}` : 'im Paket nicht genutzt'}`
				)
				.join('\n') || 'Keine Tokens.'
		);
	},
	agents() {
		const list = api.agents({ run: cliCall() });
		if (args[0] !== 'install')
			return out(
				'agents',
				list.map(({ name, title, description, tools }) => ({ name, title, description, tools })),
				list.map((a) => `${a.name}  ${a.title}\n  ${a.description}`).join('\n\n') +
					'\n\nMit „zds agents install“ nach .claude/agents/ schreiben (Claude Code). Andere Assistenten: als MCP-Prompts im Server.'
			);
		const written = agentTargets(resolve(opts.to ?? join('.claude', 'agents'))).map((t) => {
			if (t.before !== t.after) writeTarget(t);
			return { file: t.file, changed: t.before !== t.after };
		});
		out(
			'agents',
			written,
			written.map((w) => `${w.changed ? '+' : '='} ${w.file}`).join('\n') +
				'\n\nBeide Agenten lesen und prüfen nur, sie schreiben keine Dateien. Wirkt ab der nächsten Sitzung von Claude Code.'
		);
	},
	imagine() {
		const b = api.imagine(args.join(' '));
		if (b.type === 'exists') return out('draft-brief', b, b.text);
		const list = (/** @type {{ name: string, use: string }[]} */ t) =>
			t.map((x) => `  ${x.name}  ${x.use}`);
		out(
			'draft-brief',
			b,
			[
				`Entwurf für: ${b.idea} (nicht im System)`,
				b.existing.length
					? `\nErst prüfen, ob eine passt: ${b.existing.map((e) => `${e.slug} (${e.confidence})`).join(', ')}`
					: '',
				...b.knownGaps.map((g) => `Bekannte Lücke: ${g}`),
				b.compose.length ? '\nZusammensetzen aus:' : '',
				...b.compose.map((c) => `- ${c.slug} für „${c.forPart}“`),
				`Grundbausteine: ${b.basics}`,
				'\nTokens Text:',
				...list(b.tokens.text),
				'Flächen:',
				...list(b.tokens.surface),
				'Linien:',
				...list(b.tokens.border),
				'Abstände:',
				...list(b.tokens.space),
				'Schrift:',
				...list(b.tokens.type),
				'\nRegeln:',
				...b.rules.map((r) => `- ${r}`),
				'\nGeschmack (so soll es aussehen):',
				...b.taste.map((r) => `- ${r}`),
				`\nMarkup: ${b.markup}`,
				`\n${b.next}`
			]
				.filter((l) => l !== '')
				.join('\n')
		);
	},
	gap() {
		const file = resolve(opts.to ?? 'zds-luecken.md');
		const before = existsSync(file) ? readFileSync(file, 'utf8') : '';
		if (opts.summary) {
			const list = api.gapSummary(before);
			return out(
				'gap-summary',
				list,
				list.length
					? list
							.map(
								(g) =>
									`${String(g.count).padStart(3)} × ${g.element} (${g.category}, zuletzt ${g.last})`
							)
							.join('\n')
					: `Keine Lücken in ${file}.`
			);
		}
		const element = args.join(' ');
		const previous =
			api.gapSummary(before).find((g) => g.element.toLowerCase() === element.trim().toLowerCase())
				?.count ?? 0;
		const entry = api.gapEntry(element, {
			context: opts.context ?? '',
			category: opts.category,
			page: opts.page ?? '',
			reporter: opts.reporter === 'person' ? 'person' : 'agent',
			previous
		});
		const head =
			before ||
			'# Lücken im Designsystem\n\nElemente ohne passenden Baustein. Gesammelt mit zds gap, entschieden von Menschen.\n';
		writeFileSync(file, `${head.trimEnd()}\n\n${entry.markdown}`);
		out(
			'gap',
			{ file, ...entry },
			`+ ${file}\n\n${entry.markdown}\nNachricht für ${entry.channel} (erst nach Bestätigung senden):\n${entry.slack}`
		);
	},
	component() {
		// --behavior: nur die Bedienung, für einen oder mehrere Bausteine.
		if (opts.behavior) {
			if (!args.length)
				throw new api.ZdsError(
					'ERR_NO_INPUT',
					'Baustein nennen: zds component accordion --behavior'
				);
			const texts = args.map((slug) => api.behaviorDoc(slug));
			return out(
				'component-behavior',
				args.map((slug) => ({ slug, behavior: api.component(slug).behavior ?? null })),
				texts.join('\n\n')
			);
		}
		// --props: nur die Werte für einen Bauplan, je Eigenschaft eine Zeile.
		if (opts.props) {
			// Mehrere Slugs in einem Aufruf: Für einen Bauplan braucht man meist die Werte von vier, fünf
			// Bausteinen. Je Zeile Werte, Bedingung (nur mit …) und erster Satz; am Ende die Bedienung.
			const list = args.map((slug) => api.propsDoc(slug));
			const data = list.map((d) => ({
				slug: d.slug,
				props: api.component(d.slug, { detail: 'brief' }).props,
				lines: d.props,
				behavior: d.behavior
			}));
			return out(
				'component-props',
				data.length === 1 ? data[0] : data,
				list.map((d) => d.text).join('\n\n')
			);
		}
		out(
			'component',
			api.component(args[0], { detail: opts.detail }),
			api.componentDoc(args[0], { detail: opts.detail })
		);
	},
	render() {
		// --from-plan: einen Bauplan (zds template --plan) bauen statt einer einzelnen Komponente.
		if (opts['from-plan']) {
			const source = opts['from-plan'];
			const plan = parsePlan(readInput(source), source);
			const part = api.renderPlan(plan);
			const title = opts.title ?? api.planTitle(plan);
			const html = opts.document ? api.pageDocument(part, { title, base: assetBase() }) : part;
			// Werte, die wegen einer Bedingung nicht erscheinen (rank ohne layout=ranked): Hinweis, kein Abbruch.
			const warnings = api.planWarnings(plan);
			// Ungefüllter Plan gebaut (Runde 7 und 8: das Füllskript lief nicht, die Seite entstand trotzdem):
			// gleich sagen, nicht erst in check.
			// Nur für die Hinweise; mit --json gibt es keine, dann spart das den Lauf von check.
			const found = opts.document && !opts.json ? api.check(html).findings : [];
			const open = found.filter((f) => f.rule === 'zds/placeholder-text').length;
			hint(
				open ? [`Noch ${open} Platzhalter in eckigen Klammern: im Plan füllen und neu bauen.`] : [],
				{ gap: true }
			);
			// Beispielwerte, die ein Schalter mitbringt (audio=true zeigt die Vorgabe „45 Min.“), stehen in
			// keinem Platzhalter: gleich nennen, mit der Eigenschaft (Runde 10).
			const kept = open ? [] : found.filter((f) => f.rule === 'zds/default-text');
			hint(
				kept.length
					? [
							`Noch ${kept.length} Beispielwerte aus dem Paket, im Plan setzen:`,
							...kept.slice(0, 6).map((f) => `  ${f.message}`),
							...(kept.length > 6 ? ['  …'] : [])
						]
					: [],
				{ gap: true }
			);
			emit('markup', { html, warnings }, html);
			hint(api.warningLines(warnings), { gap: true });
			return;
		}
		const values = parseSet(opts.set ?? []);
		// --inner: Markup aus einer Datei oder von stdin (-) in die Stelle des Behälters setzen.
		// Beginnt die Angabe mit „<“, ist sie das Markup selbst (Runde 7: --inner "<div …>" endete mit „Nicht gefunden“).
		const inner = !opts.inner
			? ''
			: String(opts.inner).trimStart().startsWith('<')
				? String(opts.inner).trim()
				: readInput(opts.inner).trimEnd();
		const part = api.render(args[0], values, {
			state: opts.state,
			children: inner ? { [opts.slot ?? 'Inhalt']: [inner] } : undefined
		});
		// --document: ganze Seite mit <head> und Icon-Sprite, wie zds_render mit document im MCP.
		const html = opts.document
			? api.pageDocument(part, { title: opts.title, base: assetBase() })
			: part;
		const kept = api.keptDefaults(args[0], values);
		const warnings = api.renderWarnings(args[0], values);
		// --into: den Baustein in eine bestehende Seite setzen, statt das HTML von Hand zu bearbeiten.
		if (opts.into) {
			const before = readInput(opts.into);
			const done = api.insertInto(before, part, {
				after: opts.after,
				before: opts.before,
				replace: opts.replace,
				wrap: !opts['no-wrap']
			});
			writeFileSync(resolve(opts.into), done.html);
			const lines = [
				`${args[0]} ${done.place} in ${opts.into} gesetzt${done.wrapped ? ', in einem Abschnitt (section headed=false), weil die Stelle direkt in <main> liegt' : ''}.`,
				...(done.icons?.length
					? [`Icons ins Sprite der Seite ergänzt: ${done.icons.map((i) => i.slice(4)).join(', ')}.`]
					: []),
				...(done.matches > 1
					? [`Der Selektor trifft ${done.matches} Stellen; genommen wurde die erste.`]
					: []),
				...api.warningLines(warnings),
				...(kept.length ? [`Noch Vorgabetext: ${api.keptDefaultsText(kept)}`] : []),
				`Jetzt prüfen: zds check ${opts.into}`
			];
			return out(
				'inserted',
				{ file: opts.into, ...done, html: undefined, keptDefaults: kept, warnings },
				lines.join('\n')
			);
		}
		emit('markup', { slug: args[0], html, keptDefaults: kept, warnings }, html);
		hint(api.warningLines(warnings), { gap: true });
		hint(
			kept.length
				? [
						`Noch Vorgabetext (mit --set ersetzen, wenn er nicht passt): ${api.keptDefaultsText(kept)}`
					]
				: []
		);
	},
	preview() {
		const dist = fileURLToPath(new URL('../../dist/', import.meta.url));
		const read = (/** @type {string} */ file) => {
			if (!existsSync(join(dist, file)))
				throw new api.ZdsError(
					'ERR_NOT_BUILT',
					`${file} fehlt in dist/. Einmal „npm run build“ ausführen, dann geht die Vorschau.`
				);
			return readFileSync(join(dist, file), 'utf8');
		};
		const theme = opts.theme === 'dark' ? 'dark' : 'light';
		/** @type {{ html: string, caption?: string }[]} */
		const items = [];
		let title = 'Entwurf';
		if (opts.html) {
			if (!existsSync(opts.html))
				throw new api.ZdsError('ERR_NO_INPUT', `Die Datei „${opts.html}“ gibt es nicht.`);
			const html = readFileSync(opts.html, 'utf8');
			// Nur der Inhalt zählt: Ein mitgeliefertes Seitengerüst würde eigenes CSS einschleppen.
			items.push({ html: (/<body[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1] ?? html).trim() });
		} else {
			if (!args[0])
				throw new api.ZdsError(
					'ERR_NO_INPUT',
					'zds preview braucht eine Komponente (zds preview button) oder --html <datei>.'
				);
			const specs = [
				{ slug: args[0], pairs: opts.set ?? [], state: opts.state },
				...(opts.and ?? []).map((spec) => ({ ...parseItemSpec(spec), state: undefined }))
			];
			for (const spec of specs) {
				const caption = ['zds render', spec.slug, ...spec.pairs.map((pair) => `--set ${pair}`)];
				if (spec.state) caption.push(`--state ${spec.state}`);
				items.push({
					html: api.render(spec.slug, parseSet(spec.pairs), { state: spec.state }),
					caption: caption.join(' ')
				});
			}
			title = [...new Set(specs.map((spec) => api.entry(spec.slug).def.name))].join(' + ');
		}
		const markup = items.map((item) => item.html).join('\n');
		const fontFaces = houseFontFaces((file) => `file://${join(FONTS_DIR, file)}`);
		const pageInput = {
			title,
			items,
			theme,
			tokensCss: read('tokens.css'),
			componentsCss: read('zds.css'),
			stageThemesCss: read('stage-themes.css'),
			// Volles Sprite; Partnerlogos (svg-logo-…) stehen dort nicht und kommen gezielt dazu.
			sprite: /<use\b/.test(markup)
				? read('icons-sprite.svg') +
					((m) => (m.length ? api.iconSprite({ names: [...new Set(m)] }) : ''))(
						[...markup.matchAll(/#(svg-logo-[\w-]+)/g)]
							.map((x) => x[1])
							.filter((id) => id !== 'svg-logo-zeit')
					)
				: '',
			behaviors: existsSync(join(dist, 'behaviors.js')) ? read('behaviors.js') : '',
			fontFaces,
			packageLabel: `Version ${api.manifest().version}`
		};
		const page = previewPage(pageInput);
		const name = (opts.html ? 'entwurf' : [args[0], ...(opts.set ?? [])].join('-'))
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '')
			.slice(0, 60);
		const file = resolve(opts.out ?? join(tmpdir(), 'zds-preview', `${name}.html`));
		mkdirSync(resolve(file, '..'), { recursive: true });
		writeFileSync(file, page);
		// Bild und Vektorgrafik für Oberflächen, die die Vorschau direkt beim Chat zeigen. Braucht Chrome; ohne geht es ohne.
		/** @type {{ svg?: string, png?: string, width?: number, height?: number }} */
		const shot = {};
		const chrome = [
			process.env.CHROME,
			'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
			'/usr/bin/google-chrome',
			'/usr/bin/chromium-browser',
			'/usr/bin/chromium'
		].find((path) => path && existsSync(path));
		if (chrome && !opts['no-shot']) {
			const bare = { ...pageInput, bare: true };
			const bareFile = file.replace(/\.html$/, '.buehne.html');
			const run = (/** @type {string[]} */ flags) =>
				execFileSync(
					chrome,
					[
						'--headless=new',
						'--disable-gpu',
						'--hide-scrollbars',
						'--allow-file-access-from-files',
						...flags
					],
					{ encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 30000 }
				);
			try {
				writeFileSync(bareFile, previewPage({ ...bare, script: SNAPSHOT_SCRIPT }));
				const dom = run(['--virtual-time-budget=3000', '--dump-dom', `file://${bareFile}`]);
				const raw = /data-shot="([^"]*)"/.exec(dom)?.[1];
				if (raw) {
					const data = JSON.parse(
						raw
							.replace(/&quot;/g, '"')
							.replace(/&lt;/g, '<')
							.replace(/&gt;/g, '>')
							.replace(/&amp;/g, '&')
					);
					shot.svg = file.replace(/\.html$/, '.svg');
					shot.width = data.width;
					shot.height = data.height;
					writeFileSync(shot.svg, data.svg);
					writeFileSync(bareFile, previewPage(bare));
					shot.png = file.replace(/\.html$/, '.png');
					run([
						`--window-size=${data.width},${data.height}`,
						'--default-background-color=00000000',
						`--screenshot=${shot.png}`,
						`file://${bareFile}`
					]);
				}
			} catch {
				// Die Vorschau im Browser reicht; Bild und Vektorgrafik sind eine Zugabe.
			}
		}
		const opened = !opts['no-open'];
		if (opened) {
			const [cmd, cmdArgs] =
				process.platform === 'darwin'
					? ['open', [file]]
					: process.platform === 'win32'
						? ['cmd', ['/c', 'start', '', file]]
						: ['xdg-open', [file]];
			spawn(String(cmd), /** @type {string[]} */ (cmdArgs), {
				detached: true,
				stdio: 'ignore'
			}).unref();
		}
		out(
			'preview',
			{
				file,
				opened,
				theme,
				title,
				...shot,
				items: items.map((item) => item.caption ?? 'eigenes Markup')
			},
			`${opened ? 'Vorschau im Browser geöffnet' : 'Vorschau geschrieben'}: ${file}${shot.svg ? `\nVektorgrafik: ${shot.svg}\nBild: ${shot.png}` : ''}`
		);
	},
	docs() {
		if (opts.list || !args[0]) {
			const list = api.listDocs();
			return out(
				'doc-list',
				list,
				list.map((d) => `${d.slug.padEnd(16)} ${d.title} — ${d.summary}`).join('\n')
			);
		}
		const d = api.docs(args[0]);
		out('doc', d, `# ${d.title}\n\n> ${d.summary}\n\n${d.body}`);
	},
	icon() {
		if (opts.sprite) {
			const svg = api.iconSprite({
				names: opts.sprite
					.split(',')
					.map((n) => n.trim())
					.filter(Boolean)
			});
			return out('icon-sprite', { svg }, svg);
		}
		if (opts.list || !args[0]) {
			const list = api.listIcons({ group: opts.group });
			return out(
				'icon-list',
				list,
				list.map((i) => `${i.group.padEnd(13)} ${i.name.padEnd(24)} ${i.title}`).join('\n')
			);
		}
		const i = api.icon(args[0], { group: opts.group, label: opts.label });
		out('icon', i, opts.svg || !i.spriteId ? i.svg : i.markup);
		hint(
			i.alternatives.length ? [`auch in: ${i.alternatives.join(', ')} — mit --group wählen`] : []
		);
	},
	build() {
		// --plan: der Bauplan zum Bausatz (Vorlage oder Gerüst), zum Füllen und Bauen mit render --from-plan.
		if (opts.plan) {
			const found = api.buildPlan(args.join(' '));
			if (!found)
				throw new api.ZdsError(
					'ERR_INVALID_VALUE',
					'Für diese Idee gibt es kein Gerüst und damit keinen Bauplan.',
					['zds build "<Idee mit den Teilen der Seite>" --plan --out plan.json']
				);
			const json = JSON.stringify(withAllowed(found.plan), null, 1);
			if (opts.out) {
				mkdirSync(dirname(resolve(opts.out)), { recursive: true });
				writeFileSync(opts.out, json);
				return out(
					'build-plan',
					{ file: opts.out, from: found.from },
					`Bauplan (${found.from}) in ${opts.out}. Werte füllen, dann: zds render --from-plan ${opts.out} --document --out seite.html --title "…"`
				);
			}
			return out('build-plan', { plan: found.plan, from: found.from }, json);
		}
		const kit = /** @type {any} */ (api.build(args.join(' ')));
		if (kit.skeleton?.nodes) delete kit.skeleton.nodes;
		if (kit.type === 'playbook')
			return out(
				'build',
				kit,
				[
					kit.title,
					'',
					...kit.steps.map(
						(s, i) => `${i + 1}. ${s.title}: ${s.command}${s.text ? `\n   ${s.text}` : ''}`
					),
					'',
					'Regeln:',
					...kit.rules.map((r) => `- ${r}`)
				].join('\n')
			);
		// Das Gerüst ersetzt die Listen der Blocks und Komponenten: Wo ein Teil hingehört, steht je Teil.
		const notes = new Map((kit.skeleton?.notes ?? []).map((n) => [n.part, n.note]));
		const known = new Map(kit.gaps.map((g) => [g.part, g.known[0]]));
		const read = [
			...kit.blocks.map((b) => b.name).map((n) => `zds template ${n}`),
			kit.components.length
				? `zds component <slug> --detail brief für ${kit.components.map((c) => c.slug).join(', ')}`
				: ''
		].filter(Boolean);
		out(
			'build',
			kit,
			[
				`Start (${kit.start.basis}${kit.start.fit != null ? `, Passung ${kit.start.fit}` : ''}): ${kit.start.title} — ${kit.start.command}`,
				kit.start.reason ? `  ${kit.start.reason}` : '',
				...kit.alternatives.map((a) => `  oder: ${a.title} — ${a.command}`),
				kit.skeleton
					? `\nGerüst (${kit.skeleton.basis === 'template' ? `Vorlage ${kit.skeleton.name}; Reihenfolge und Abstände behalten` : 'Vorschlag aus den Teilen, nach den Seiten-Vorlagen'}):`
					: '',
				...(kit.skeleton?.lines ?? []),
				'\nJe Teil:',
				...kit.parts.map((p) => {
					const note = notes.get(p.part);
					const result =
						p.result === 'rahmen'
							? 'Seitenrahmen'
							: p.result === 'vorlage'
								? note?.startsWith('steckt in der Vorlage')
									? note
									: 'steckt schon in der Vorlage'
								: p.result === 'keine'
									? 'Lücke'
									: p.result;
					const gap = known.get(p.part);
					return `- ${p.part}: ${result}${p.top ? ` → ${p.top}` : ''}${note && !result.startsWith(note) ? `; ${note}` : ''}${gap ? ` (${gap})` : ''}${p.repeat ? `\n  Anzahl: ${p.repeat}` : ''}${p.form ? `\n  Formular: ${p.form}` : ''}`;
				}),
				read.length ? `Nachlesen: ${read.join('; ')}` : '',
				kit.ideas.length
					? `\nVorschläge (stehen auf der Vorlage wie auf zeit.de, nicht verlangt; erst fragen): ${kit.ideas.map((i) => i.slug).join(', ')}`
					: '',
				kit.hint ? `\nHinweis: ${kit.hint}` : '',
				`\n${kit.next}`
			]
				.filter((l) => l !== '')
				.join('\n')
		);
	},
	template() {
		if (opts.list || !args[0]) {
			const kind = opts.type === 'page' || opts.type === 'block' ? opts.type : undefined;
			const list = api.listTemplates({ kind });
			return out(
				'template-list',
				list,
				list
					.map(
						(t) =>
							`${t.name.padEnd(20)} ${t.kind === 'page' ? 'Seite' : 'Block'}  ${t.title} — ${t.description}`
					)
					.join('\n')
			);
		}
		if (opts.plan) {
			const plan = api.templatePlan(args[0], { state: opts.state });
			// --repeat teaser=9: Anzahl gleicher Bausteine anpassen, statt den Plan von Hand zu kopieren.
			for (const entry of [opts.repeat ?? []].flat()) {
				const [slug, n] = String(entry).split('=');
				if (!api.repeatInPlan(plan, slug, Number(n)))
					throw new api.ZdsError(
						'ERR_INVALID_VALUE',
						`--repeat ${entry}: In der Vorlage ${args[0]} steht ${slug} nicht mehrfach in einer Liste, oder die Zahl fehlt.`,
						[{ name: '--repeat teaser=6', reason: 'Form: <slug>=<Anzahl>' }]
					);
			}
			// --only 1,Schlagzeilen,ranking-accordion: nur diese Abschnitte des Inhalts behalten.
			if (opts.only)
				api.keepInPlan(
					plan,
					[opts.only]
						.flat()
						.flatMap((v) => String(v).split(','))
						.map((v) => v.trim())
						.filter(Boolean)
				);
			// --into plan.json: den Block gleich in den Plan einer Seite setzen, statt das JSON von Hand zu mischen.
			if (opts.into) {
				const page = JSON.parse(readInput(opts.into));
				const done = api.insertIntoPlan(page, plan, { after: opts.after, before: opts.before });
				const merged = withAllowed(done.plan);
				writeFileSync(resolve(opts.into), `${JSON.stringify(merged, null, 1)}\n`);
				return out(
					'template-plan',
					{ name: args[0], file: opts.into, at: done.at + 1, count: done.count, plan: merged },
					`${args[0]} ${done.where} in ${opts.into} gesetzt (${done.count} ${done.count === 1 ? 'Baustein' : 'Bausteine'}).\nJetzt bauen: zds render --from-plan ${opts.into} --document --out seite.html`
				);
			}
			const full = withAllowed(plan);
			return emit('template-plan', { name: args[0], plan: full }, JSON.stringify(full, null, 1));
		}
		const t = api.template(args[0], {
			document: Boolean(opts.document),
			skeleton: Boolean(opts.skeleton),
			state: opts.state
		});
		// Ganze Seite hier bauen, damit die Pfade zum Paket zum Ordner der Ausgabedatei passen.
		const page = opts.document
			? api.pageDocument(t.html, { title: opts.title ?? t.title, base: assetBase() })
			: t.html;
		emit('template', t, opts.skeleton ? (t.skeleton ?? []).join('\n') : page);
		// Hinweise nur auf stderr und ohne Tags: Landen beide Ströme in einer Datei (2>&1), entsteht kein
		// halbes Element, das check als zds/unclosed meldet.
		hint(t.notes.map((n) => n.replace(/<(\/?)(\w+)[^>]*>/g, '$1$2')));
	},
	check() {
		if (opts.hook) return hookCheck();
		if (!args.length) throw new api.ZdsError('ERR_NO_INPUT', 'Datei angeben (oder - für stdin).');
		// Ordner werden durchsucht (ohne node_modules und versteckte Ordner).
		const files = args
			.flatMap((arg) => (arg === '-' ? ['-'] : filesIn(arg)))
			.map((file) => {
				const html = file === '-' ? readFileSync(0, 'utf8') : readFileSync(file, 'utf8');
				return {
					file,
					...api.check(html, {
						type: file === '-' ? undefined : api.typeOf(file),
						file: file === '-' ? undefined : file
					})
				};
			});
		const ok = files.every((f) => f.ok);
		out('check-result', { ok, files }, findingsText(files));
		if (!ok) process.exitCode = 1;
	},
	text() {
		if (!args[0] || opts.at === undefined || opts.to === undefined)
			throw new api.ZdsError('ERR_NO_INPUT', 'Datei, Stelle und neuen Text angeben.', [
				{
					name: 'zds text seite.html --at "h1" --to "Neuer Titel"',
					reason: 'Text eines Elements ändern'
				}
			]);
		const done = api.setText(readInput(args[0]), opts.at, String(opts.to));
		writeFileSync(resolve(args[0]), done.html);
		out(
			'text-changed',
			{ file: args[0], from: done.from, to: opts.to, matches: done.matches, title: done.title },
			[
				`„${done.from}“ → „${opts.to}“ in ${args[0]}${done.title ? ', auch im <title>' : ''}.`,
				...(done.matches > 1
					? [`Der Selektor trifft ${done.matches} Stellen; geändert wurde die erste.`]
					: []),
				`Jetzt prüfen: zds check ${args[0]} und zds inspect ${args[0]} (längerer Text kann umbrechen)`
			].join('\n')
		);
	},
	usage() {
		if (!args[0]) throw new api.ZdsError('ERR_NO_INPUT', 'Datei angeben (oder - für stdin).');
		const u = api.usage(readInput(args[0]));
		out('usage', u, u.text);
	},
	index() {
		const target = resolve(opts.to ?? 'AGENTS.md');
		if (args[0] !== 'install') {
			const text = api.index({ run: cliCall() });
			return out('index', { markdown: text }, text);
		}
		const t = indexTarget(target);
		const before = t.before ?? '';
		const after = t.after;
		writeTarget(t);
		// Claude Code liest CLAUDE.md, nicht AGENTS.md: Fehlt der Verweis, sagen, was zu tun ist.
		const claude = join(dirname(target), 'CLAUDE.md');
		const hint =
			existsSync(claude) && !readFileSync(claude, 'utf8').includes('AGENTS.md')
				? [
						'',
						`Claude Code liest CLAUDE.md. Dort die Zeile @AGENTS.md ergänzen, damit es das Verzeichnis kennt.`
					]
				: [];
		out(
			'index',
			{ file: target, changed: before !== after },
			[
				before === after ? `= ${target} (unverändert)` : `${before ? '~' : '+'} ${target}`,
				'',
				'Das Kurzverzeichnis steht zwischen den zds-Marken. Nach einem Update des Pakets diesen Befehl wieder ausführen.',
				...hint
			].join('\n')
		);
	},
	hook() {
		const file = resolve(opts.to ?? join('.claude', 'settings.json'));
		const t = hookTarget(file);
		const result = { command: t.command ?? '', changed: t.before !== t.after };
		if (args[0] !== 'install')
			return out(
				'hook',
				result,
				JSON.stringify(
					{
						hooks: {
							PostToolUse: [
								{
									matcher: 'Edit|MultiEdit|Write',
									hooks: [{ type: 'command', command: result.command }]
								}
							]
						}
					},
					null,
					2
				)
			);
		if (result.changed) writeTarget(t);
		out(
			'hook',
			{ file, command: result.command, changed: result.changed },
			[
				result.changed ? `~ ${file}` : `= ${file} (Hook war schon eingetragen)`,
				'',
				`Nach jedem Bearbeiten einer HTML- oder Vorlagendatei läuft jetzt: ${result.command}`,
				'Meldungen gehen direkt an den Assistenten. Wirkt ab der nächsten Sitzung von Claude Code.'
			].join('\n')
		);
	},
	add() {
		const e = api.entry(args[0]);
		const target = join(opts.dir, e.def.slug);
		// Mit den Komponenten, deren Klassen im Markup stecken: Ohne ihr CSS stünde es halb ungestylt da.
		const required = api.requiredComponents(e.def).map((d) => api.entry(d.slug));
		const files = [e, ...required].flatMap((x) =>
			[x.def.files.css, x.def.files.js]
				.filter((f) => typeof f === 'string')
				.map((f) => ({ from: join(x.dir, f), to: join(opts.dir, x.def.slug, f), own: x === e }))
		);
		const written = [];
		// Nur die eigenen Dateien schützen; mitkopierte Bausteine, die schon da sind, bleiben stehen.
		for (const f of files)
			if (f.own && existsSync(f.to) && !opts.force)
				throw new api.ZdsError('ERR_FILE_EXISTS', `${f.to} existiert. Mit --force überschreiben.`);
		for (const f of files) {
			if (!f.own && existsSync(f.to) && !opts.force) continue;
			mkdirSync(dirname(f.to), { recursive: true });
			copyFileSync(f.from, f.to);
			written.push(f.to);
		}
		const example = join(target, `${e.def.slug}.example.html`);
		writeFileSync(example, `${api.render(e.def.slug)}\n`);
		written.push(example);
		out(
			'add-result',
			{ slug: e.def.slug, files: written },
			[
				...written.map((f) => `+ ${relative(process.cwd(), f) || f}`),
				'',
				required.length
					? `Mitkopiert, weil im Markup enthalten: ${required.map((x) => x.def.slug).join(', ')}.`
					: '',
				'Davor einbinden: dist/tokens.css (Tokens) und dist/layout.css (Seitenrand, Inhaltsbreite) aus @zeitonline/zds.'
			].join('\n')
		);
	},
	new() {
		// Schreibt ins Paket selbst — in einem installierten Paket (node_modules) wäre das sinnlos.
		if (COMPONENTS_DIR.includes(`${sep}node_modules${sep}`))
			throw new api.ZdsError(
				'ERR_NOT_IN_PACKAGE',
				'zds new legt Komponenten im Repo von @zeitonline/zds an, nicht in einem Projekt, das es nutzt.'
			);
		const result = api.newComponent(args[0], { name: opts.name, category: opts.category });
		const dir = join(COMPONENTS_DIR, result.slug);
		mkdirSync(dir, { recursive: true });
		const written = Object.entries(result.files).map(([file, content]) => {
			writeFileSync(join(dir, file), content);
			return join(result.dir, file);
		});
		out(
			'new-result',
			{ slug: result.slug, files: written },
			[
				...written.map((f) => `+ ${f}`),
				'',
				'Fertig. Ab jetzt automatisch dabei: Doku-Seite, Navigation, Markup (npm run zds -- render), Prüfung, MCP, Manifest.',
				'Als Nächstes: CSS gestalten, Text in der .md schreiben, dann npm run build und npm test.'
			].join('\n')
		);
	},
	figma() {
		if (!args[0]) {
			const rows = api.figmaOverview();
			const label = {
				'nicht-in-figma': 'nicht in Figma',
				'keine-momentaufnahme': 'verknüpft, keine Momentaufnahme',
				deckungsgleich: 'deckungsgleich',
				abweichend: 'abweichend'
			};
			const text = [
				'Figma-Abgleich aller Komponenten',
				'',
				...rows.map(
					(r) =>
						`  ${r.status === 'deckungsgleich' ? '✓' : r.status === 'abweichend' ? '!' : '·'} ${r.name.padEnd(18)} ${label[r.status]}${r.issues.length ? ` (${r.issues.length})` : ''}${r.fetchedAt ? `  · Stand ${r.fetchedAt}` : ''}`
				),
				'',
				`${rows.filter((r) => r.url).length} von ${rows.length} mit Figma verknüpft, ${rows.filter((r) => r.status === 'abweichend').length} mit Abweichungen. Einzeln: zds figma <slug>`
			];
			return out('figma-overview', { components: rows }, text.join('\n'));
		}
		const info = api.figma(args[0]);
		const mark = (/** @type {string} */ s) => ({ ok: '✓', info: '·', 'nur-code': '·' })[s] ?? '!';
		const lines = [
			`Figma: ${info.snapshot?.set?.name ?? '?'} (${info.snapshot?.set?.id ?? '?'}) · Momentaufnahme vom ${info.snapshot?.fetchedAt ?? '—'}`,
			info.url,
			''
		];
		if (!info.diff) lines.push('Keine Momentaufnahme. npm run figma:pull -- ' + args[0]);
		else {
			lines.push('Properties');
			for (const p of info.diff.props)
				lines.push(
					`  ${mark(p.status)} ${p.code ?? '—'} ↔ ${p.figma ?? '—'}${p.options?.length ? `  [${p.options.map((/** @type {any} */ o) => `${o.code ?? '—'}=${o.figma}${o.status === 'ok' ? '' : ` (${o.status})`}`).join(', ')}]` : ''}${p.note ? `  — ${p.note}` : ''}`
				);
			lines.push('', 'Zustände');
			for (const s of info.diff.states)
				lines.push(
					`  ${mark(s.status)} ${s.label}${s.figma ? ` ↔ ${s.figma}` : ''}  — ${{ ok: 'Figma und CSS', 'nur-code': 'nur im Code', 'nur-figma': 'nur in Figma', weder: 'weder Figma noch CSS' }[s.status]}`
				);
			lines.push(
				'',
				info.diff.issues.length
					? `${info.diff.issues.length} ${info.diff.issues.length === 1 ? 'Abweichung' : 'Abweichungen'}.`
					: 'Deckungsgleich.',
				'Sichtvergleich (Farben, Maße): auf der Doku-Seite, gemessen am gerenderten Element.'
			);
		}
		out('figma-report', info, lines.join('\n'));
	},
	guide() {
		// --detail brief: nur Ablauf, Regeln und Befehle; das Verzeichnis gibt zds list aus.
		const text =
			opts.detail === 'brief'
				? api.guideBrief({ run: cliCall() })
				: api.guide({ run: cliCall(), directory: opts.detail === 'full' });
		out('guide', { markdown: text }, text);
	},
	skill() {
		const text = api.skill({ run: SKILL_RUN });
		if (args[0] !== 'install') return out('skill', { markdown: text }, text);
		const t = skillTarget(resolve(opts.to ?? join(homedir(), '.claude', 'skills')));
		const file = t.file;
		if (t.before !== null && !opts.force && t.before !== text)
			throw new api.ZdsError(
				'ERR_FILE_EXISTS',
				`${file} gibt es schon mit anderem Inhalt. Mit --force überschreiben.`
			);
		writeTarget(t);
		const guideFile = skillGuideTarget(resolve(opts.to ?? join(homedir(), '.claude', 'skills')));
		writeTarget(guideFile);
		out(
			'skill',
			{ file, guide: guideFile.file, markdown: text },
			[
				`+ ${file}`,
				`+ ${guideFile.file}`,
				'',
				'Fertig. Der Assistent kennt das Designsystem ab der nächsten Sitzung.',
				'Zum Ausprobieren fragen: „Welche Button-Variante nehme ich für die Hauptaktion?“'
			].join('\n')
		);
	},
	init() {
		const dry = opts['dry-run'];
		const rows = setupTargets().map((t) => {
			const status = targetStatus(t);
			// Wie zds skill install: eine andere Fassung des Skills nur mit --force überschreiben.
			const blocked =
				t.error ??
				(t.part === 'skill' && status === 'veraltet' && !opts.force
					? 'andere Fassung, mit --force überschreiben'
					: t.differs && !opts.force
						? 'eigener zds-Eintrag bleibt, mit --force ersetzen'
						: '');
			const action = blocked
				? 'übersprungen'
				: status === 'fehlt'
					? 'neu'
					: status === 'veraltet'
						? 'geändert'
						: 'unverändert';
			if (!dry && (action === 'neu' || action === 'geändert')) writeTarget(t);
			return {
				part: t.part,
				file: t.file,
				status,
				action,
				...(blocked ? { reason: blocked } : {})
			};
		});
		const mark = { neu: '+', geändert: '~', unverändert: '=', übersprungen: '!' };
		const claude = resolve('CLAUDE.md');
		const hint =
			rows.some((r) => r.part === 'index') &&
			existsSync(claude) &&
			!readFileSync(claude, 'utf8').includes('AGENTS.md')
				? ['', 'Claude Code liest CLAUDE.md: dort die Zeile @AGENTS.md ergänzen.']
				: [];
		out(
			'init',
			{ dryRun: dry, targets: rows, selfTest: SELF_TEST },
			[
				dry ? 'Probelauf, nichts geschrieben. Ohne --dry-run würde init:' : 'Eingerichtet:',
				...rows.map(
					(r) =>
						`${mark[r.action]} ${shortPath(r.file)}  ${r.part}${r.action === 'unverändert' ? ' (aktuell)' : ''}${r.reason ? `: ${r.reason}` : ''}`
				),
				...hint,
				'',
				'Wirkt ab der nächsten Sitzung. Zum Selbsttest den Assistenten fragen:',
				...SELF_TEST.map((q) => `- „${q}“`),
				'',
				'Stand später prüfen: zds doctor'
			].join('\n')
		);
	},
	doctor() {
		const rows = setupTargets().map((t) => ({
			part: t.part,
			file: t.file,
			status: targetStatus(t),
			...(t.error ? { reason: t.error } : {})
		}));
		const open = rows.filter((r) => r.status === 'fehlt' || r.status === 'veraltet');
		out(
			'doctor',
			{ ok: open.length === 0 && !rows.some((r) => r.reason), targets: rows },
			[
				...rows.map(
					(r) =>
						`${r.status.padEnd(10)} ${r.part.padEnd(20)} ${shortPath(r.file)}${r.reason ? `  ${r.reason}` : ''}`
				),
				'',
				open.length ? `${open.length} offen: zds init richtet sie ein.` : 'Alles eingerichtet.'
			].join('\n')
		);
		if (open.length) process.exitCode = 1;
	},
	info() {
		const self = fileURLToPath(import.meta.url);
		const root = fileURLToPath(new URL('../../', import.meta.url));
		// Name und Fassung aus der package.json des Pakets: Das Manifest führt nur den Kurznamen.
		const m = parseJsonFile('package.json', readOrNull(join(root, 'package.json')));
		const dist = join(root, 'dist');
		// Eingebunden: steht das Paket in der package.json des Projekts, und liegt es in node_modules?
		const projectPkg = parseJsonFile('package.json', readOrNull(resolve('package.json')));
		const declared =
			projectPkg.dependencies?.[m.name] ?? projectPkg.devDependencies?.[m.name] ?? null;
		const installedPath = resolve('node_modules', ...m.name.split('/'));
		const where = self.includes(`${sep}node_modules${sep}`)
			? 'node_modules'
			: projectPkg.name === m.name
				? 'repo'
				: 'extern';
		const file = (/** @type {string} */ name) => {
			const path = join(dist, name);
			return existsSync(path) ? path : null;
		};
		const setup = setupTargets().map((t) => ({
			part: t.part,
			file: t.file,
			status: targetStatus(t)
		}));
		const open = setup.filter((r) => r.status === 'fehlt' || r.status === 'veraltet');
		const data = {
			name: m.name,
			version: m.version,
			node: process.version,
			run: cliCall(),
			project: {
				root: process.cwd(),
				packageJson: existsSync(resolve('package.json')),
				declared,
				installed: existsSync(installedPath),
				runsFrom: where
			},
			files: {
				css: file('zds.css'),
				tokens: file('tokens.css'),
				sprite: file('icons-sprite.svg'),
				manifest: file('manifest.json'),
				llms: file('llms.txt')
			},
			contains: {
				components: api.listComponents().length,
				templates: api.listTemplates().length,
				docs: api.listDocs().length,
				icons: api.listIcons().length
			},
			setup: { ok: open.length === 0, targets: setup },
			next: open.length
				? `${cliCall()} init richtet ${open.length} offene Stelle(n) ein.`
				: `${cliCall()} guide nennt Ablauf, Regeln und Befehle.`
		};
		const built = Object.values(data.files).every(Boolean);
		out(
			'info',
			data,
			[
				`${data.name} ${data.version} (Node ${data.node})`,
				`Aufruf: ${data.run}`,
				'',
				`Projekt: ${shortPath(data.project.root) || '.'}`,
				`  Paket eingetragen: ${declared ?? 'nein'}`,
				`  Paket installiert: ${data.project.installed ? 'ja' : 'nein'}`,
				`  läuft aus: ${where === 'repo' ? 'dem Repo des Designsystems' : where === 'node_modules' ? 'node_modules des Projekts' : 'einem Ordner außerhalb des Projekts'}`,
				'',
				built
					? 'Dateien des Pakets:'
					: 'Dateien des Pakets (einige fehlen; im Repo zuerst npm run build):',
				...Object.entries(data.files).map(
					([k, v]) => `  ${k.padEnd(9)} ${v ? shortPath(v) : 'fehlt'}`
				),
				'',
				`Enthält: ${data.contains.components} Komponenten, ${data.contains.templates} Vorlagen, ${data.contains.docs} Leitfäden, ${data.contains.icons} Icons`,
				'',
				'Eingerichtet:',
				...setup.map((r) => `  ${r.status.padEnd(10)} ${r.part.padEnd(20)} ${shortPath(r.file)}`),
				'',
				data.next
			].join('\n')
		);
	},
	// Fläche zeigen: der kurze Weg zu canvas serve.
	board() {
		args.unshift('serve');
		return this.canvas();
	},
	async canvas() {
		const [action, id] = args;
		if (action === 'serve') {
			const { serveCanvas } = await import('../canvas/serve.js');
			const server = await serveCanvas(opts.folder ?? 'zds-canvas', {
				port: Number(opts.port ?? 5345),
				share: Boolean(opts.share)
			});
			// Läuft, bis jemand ihn beendet (Strg+C). Ohne --share nur auf diesem Rechner erreichbar.
			process.stderr.write(
				opts.share
					? `Fläche offen: ${server.url}\nGeteilt im lokalen Netz, Link mit Schlüssel:\n${server.shareUrls.map((u) => `  ${u}`).join('\n') || '  (keine Netzadresse gefunden)'}\nWer den Link hat, kann sehen und kommentieren. Beenden mit Strg+C.\n`
					: `Fläche offen: ${server.url}\nNur auf diesem Rechner erreichbar. Beenden mit Strg+C.\n`
			);
			if (!opts['no-open']) openInBrowser(server.url);
			return;
		}
		if (action === 'watch') {
			// Für Agenten ohne Chat-Oberfläche: wartet, bis ein Auftrag da ist, und endet dann. Im
			// Hintergrund gestartet, weckt das den Agenten genau dann, wenn ihn jemand anspricht.
			const dir = opts.folder ?? 'zds-canvas';
			const until = Date.now() + Number(opts.minutes ?? 30) * 60_000;
			const waiting = () =>
				/** @type {any} */ (api.canvas('tasks', { dir, for: opts.for })).tasks.filter(
					(/** @type {any} */ x) => x.status !== 'claimed'
				);
			let tasks = waiting();
			while (!tasks.length && Date.now() < until) {
				await new Promise((r) => setTimeout(r, 2000));
				tasks = waiting();
			}
			return out(
				'canvas',
				{ action, tasks },
				tasks.length
					? api.canvasText('tasks', { tasks })
					: 'Kein Auftrag in dieser Zeit. Weiter warten: zds canvas watch erneut starten.'
			);
		}
		const plan = opts['plan-file']
			? JSON.parse(readFileSync(resolve(opts['plan-file']), 'utf8'))
			: undefined;
		const r = /** @type {any} */ (
			api.canvas(action, {
				...opts,
				dir: opts.folder ?? 'zds-canvas',
				brief: opts.goal,
				id,
				plan,
				values: opts.set?.length ? parseSet(opts.set) : undefined,
				// Im Terminal sitzt ein Mensch: Schließen ist hier erlaubt, über MCP nicht.
				human: true,
				all: Boolean(opts.all)
			})
		);
		out('canvas', { action, ...r }, api.canvasText(action, r));
	},
	manifest() {
		const m = api.manifest();
		out('manifest', m, JSON.stringify(m, null, 2));
	},
	async mcp() {
		const { start, startHttp, setDocsOnly } = await import('../mcp/server.js');
		setDocsOnly(opts['docs-only']);
		if (!opts.http) return start();
		const port = Number(opts.port ?? 5340);
		const host = opts.host ?? '127.0.0.1';
		startHttp({ port, host, docsOnly: opts['docs-only'] });
		// Auf stderr: stdout bleibt frei für Werkzeuge, die die Ausgabe weiterverarbeiten.
		process.stderr.write(`ZDS-MCP über HTTP: http://${host}:${port}/mcp (Strg+C beendet)\n`);
	}
};

try {
	if (!command || opts.help) {
		if (opts.json) out('manifest', api.manifest(), '');
		else process.stdout.write(`${command && opts.help ? commandHelp(command) : help()}\n`);
	} else if (command in commands) {
		const spec = COMMANDS.find((c) => c.name === command);
		if (spec) checkCommandLine(spec);
		await commands[/** @type {keyof typeof commands} */ (command)]();
	} else {
		// Wörter aus anderen Kommandozeilen führen zum passenden Befehl (nach Astryx, other-cli-words.mjs):
		// Agenten tippen, was sie von anderswo kennen.
		const meant = OTHER_CLI_WORDS[command];
		throw new api.ZdsError(
			'ERR_UNKNOWN_COMMAND',
			`Unbekanntes Kommando „${command}“.${meant ? ` Gemeint ist wohl zds ${meant[0]} (${command} kennt man aus ${meant[1]}).` : ''}`,
			meant
				? [{ name: `zds ${meant[0]}`, reason: `${command} aus ${meant[1]}` }]
				: [
						...similar(
							command,
							COMMANDS.map((c) => c.name)
						).map((s) => ({ ...s, name: `zds ${s.name}` })),
						...COMMANDS.filter((c) => c.name.startsWith(command[0])).map((c) => ({
							name: `zds ${c.name}`,
							reason: 'Kommando'
						}))
					].filter((s, i, all) => all.findIndex((o) => o.name === s.name) === i)
		);
	}
} catch (err) {
	fail(err);
}
