// Jedes Beispiel aus der Hilfe (src/cli/commands.js) läuft wie gezeigt und endet mit Exit 0. Bis 30.11.
// waren vier kaputt (preview --state auf, template newsletter-signup, index install --to docs/…,
// render --name). Alles in einem Temp-Ordner, HOME zeigt dorthin: Nichts landet im Repo oder im echten
// Home-Ordner. Dazu: Schalter je Befehl, unbekannte Aktionen und Werte, Dateifehler.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as api from '../src/core/api.js';
import { COMMANDS, ERROR_CODES } from '../src/cli/commands.js';
import { findChrome } from '../src/core/inspect.js';
import { TOOLS } from '../src/mcp/server.js';

const CLI = fileURLToPath(new URL('../src/cli/zds.js', import.meta.url));
const ROOT = fileURLToPath(new URL('..', import.meta.url));

/**
 * Beispiele, die hier nicht laufen, mit Grund. `new` legt eine Komponente im Paket selbst an
 * (src/components), das darf ein Test nicht.
 */
const NOT_RUN = {
	'npm run new -- fact-box --name "Fact Box" --category Inhalt': 'legt im Paket an'
};

let dir = '';
const env = () => ({ ...process.env, HOME: join(dir, 'home') });

before(() => {
	dir = realpathSync(mkdtempSync(join(tmpdir(), 'zds-examples-')));
	mkdirSync(join(dir, 'home'));
	mkdirSync(join(dir, 'src'));
	// Dateien, die die Beispiele voraussetzen: Bauplan, eine Seite, ein Entwurf, ein Teaser.
	const cli = (/** @type {string[]} */ args) => {
		const r = spawnSync('node', [CLI, ...args], { cwd: dir, encoding: 'utf8', env: env() });
		assert.equal(r.status, 0, r.stderr);
		return r.stdout;
	};
	cli(['template', 'faq', '--plan', '--out', 'plan.json']);
	cli([
		'render',
		'--from-plan',
		'plan.json',
		'--document',
		'--title',
		'Fragen',
		'--out',
		'seite.html'
	]);
	writeFileSync(
		join(dir, 'src', 'page.html'),
		cli(['render', 'button', '--set', 'label=Speichern'])
	);
	writeFileSync(join(dir, 'entwurf.html'), cli(['render', 'button', '--set', 'label=Speichern']));
	writeFileSync(join(dir, 'teaser.html'), cli(['render', 'teaser']));
});
after(() => rmSync(dir, { recursive: true, force: true }));

/** Ein Beispiel als Shell-Zeile: `zds` ist diese CLI; preview öffnet keinen Browser. */
function line(/** @type {string} */ example, /** @type {string} */ command) {
	const shell = example.replace(/(^|\| )zds /g, `$1node ${JSON.stringify(CLI)} `);
	return command === 'preview' ? `${shell} --no-open --no-shot` : shell;
}

/**
 * Server starten und wieder beenden: stdio endet mit dem Ende der Eingabe, HTTP nach der Meldung
 * „ZDS-MCP über HTTP“. Belegter Port: übersprungen, nicht falsch.
 */
function runServer(/** @type {string} */ shell, /** @type {boolean} */ http) {
	return new Promise((done) => {
		const child = spawn('/bin/sh', ['-c', `exec ${shell}`], { cwd: dir, env: env() });
		let err = '';
		child.stderr.on('data', (d) => {
			err += d;
			if (http && err.includes('ZDS-MCP über HTTP')) setTimeout(() => child.kill(), 300);
		});
		if (!http) {
			child.stdin.write('{"jsonrpc":"2.0","id":1,"method":"ping"}\n');
			child.stdin.end();
		}
		child.on('exit', (code, signal) =>
			done({ ok: code === 0 || (http && signal === 'SIGTERM'), busy: /EADDRINUSE/.test(err), err })
		);
	});
}

for (const c of COMMANDS)
	for (const example of c.examples ?? [])
		test(`Beispiel läuft: ${example}`, async (t) => {
			if (example in NOT_RUN) return t.skip(NOT_RUN[/** @type {keyof NOT_RUN} */ (example)]);
			if (c.name === 'inspect' && !findChrome()) return t.skip('kein Chrome');
			const shell = line(example, c.name);
			if (c.name === 'mcp') {
				const r = /** @type {{ ok: boolean, busy: boolean, err: string }} */ (
					await runServer(shell, example.includes('--http'))
				);
				if (r.busy) return t.skip('Port belegt');
				return assert.ok(r.ok, r.err);
			}
			const r = spawnSync('/bin/sh', ['-c', shell], {
				cwd: dir,
				encoding: 'utf8',
				// inspect braucht das echte HOME, Chrome startet sonst nicht sauber (schreibt dort nichts).
				env: c.name === 'inspect' ? process.env : env(),
				maxBuffer: 1e8,
				// inspect startet Chrome je Breite; laufen nebenher andere Tests, dauert das Minuten.
				timeout: c.name === 'inspect' ? 360000 : 120000
			});
			assert.equal(r.status, 0, `${example}\n${r.stderr.slice(0, 600)}`);
		});

test('Nur das eine Beispiel bleibt ungelaufen, und es steht wirklich in der Hilfe', () => {
	const all = COMMANDS.flatMap((c) => c.examples ?? []);
	for (const example of Object.keys(NOT_RUN)) assert.ok(all.includes(example), example);
});

test('Das Namensbeispiel im MCP-Schema von zds_template ist eine Vorlage', () => {
	const schema = /** @type {any} */ (TOOLS.find((t) => t.name === 'zds_template')?.inputSchema);
	const names = [
		...String(schema.properties.name.description).matchAll(/[a-z]+(?:-[a-z]+)+|[a-z]{4,}/g)
	]
		.map((m) => m[0])
		.filter((n) => !['oder'].includes(n));
	const templates = api.listTemplates().map((t) => t.name);
	assert.ok(names.length >= 1);
	for (const n of names) assert.ok(templates.includes(n), `${n} ist keine Vorlage`);
});

/** CLI-Aufruf im Temp-Ordner, Fehler als JSON. */
const fail = (/** @type {string[]} */ args) => {
	const r = spawnSync('node', [CLI, ...args, '--json'], { cwd: dir, encoding: 'utf8', env: env() });
	assert.equal(r.status, 1, `${args.join(' ')} sollte scheitern`);
	return JSON.parse(r.stdout);
};

test('Schalter je Befehl: fremde Schalter sind ein Fehler mit den erlaubten', () => {
	const e = fail(['render', 'button', '--name', 'x']);
	assert.equal(e.code, 'ERR_UNKNOWN_ARGUMENT');
	assert.match(e.error, /zds render kennt --name nicht\. Erlaubt: .*--set/);
	assert.match(fail(['render', 'button', '--widths', '3']).error, /kennt --widths nicht/);
	// Unbekannter Schalter: Vorschläge nur aus dem eigenen Befehl.
	const list = fail(['list', '--foo']);
	assert.ok(!list.suggestions.some((/** @type {any} */ s) => ['--to', '--hook'].includes(s.name)));
	assert.match(list.error, /bei zds list/);
	assert.match(fail(['guide', 'brief']).error, /nimmt keine Angabe ohne Schalter/);
});

test('Unbekannte Aktionen und Werte: Fehler mit den erlaubten', () => {
	for (const cmd of ['skill', 'index', 'hook', 'agents']) {
		const e = fail([cmd, 'installieren']);
		assert.equal(e.code, 'ERR_UNKNOWN_ARGUMENT');
		assert.equal(e.suggestions[0].name, `zds ${cmd} install`);
	}
	assert.match(fail(['template', '--list', '--type', 'seite']).error, /erlaubt: page, block/);
	assert.match(fail(['guide', '--detail', 'kurz']).error, /erlaubt: brief, compact, full/);
	assert.match(fail(['init', '--skip', 'foo', '--dry-run']).error, /--skip kennt „foo“/);
	assert.match(fail(['preview', 'button', '--theme', 'dunkel']).error, /light, dark/);
	assert.equal(fail(['search', 'x', '--limit', 'viele']).code, 'ERR_INVALID_VALUE');
});

test('Dateifehler einheitlich ERR_FILE_NOT_FOUND; Zielordner werden angelegt', () => {
	for (const args of [
		['render', '--from-plan', 'nichtda.json'],
		['render', 'section', '--inner', 'nichtda.html'],
		['usage', 'nichtda.html'],
		['check', 'nichtda.html']
	]) {
		const e = fail(args);
		assert.equal(e.code, 'ERR_FILE_NOT_FOUND', args.join(' '));
		assert.doesNotMatch(e.error, /ENOENT|\/private\//);
	}
	writeFileSync(join(dir, 'kaputt.json'), '[{');
	assert.equal(fail(['render', '--from-plan', 'kaputt.json']).code, 'ERR_INVALID_VALUE');
	const r = spawnSync('node', [CLI, 'index', 'install', '--to', 'neu/tief/AGENTS.md'], {
		cwd: dir,
		encoding: 'utf8',
		env: env()
	});
	assert.equal(r.status, 0, r.stderr);
	for (const code of ['ERR_INTERNAL', 'ERR_FILE_NOT_FOUND', 'ERR_UNKNOWN_ARGUMENT'])
		assert.ok(code in ERROR_CODES, code);
});

test('Skill ohne festen Pfad: auch aus dem Repo heraus über npx --no-install', () => {
	const r = spawnSync('node', [CLI, 'skill'], { cwd: ROOT, encoding: 'utf8' });
	assert.equal(r.status, 0);
	assert.match(r.stdout, /`npx --no-install zds guide`/);
	assert.doesNotMatch(r.stdout, /node \//);
});
