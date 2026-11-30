import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as api from '../src/core/api.js';
import { MARKUP_RULES } from '../src/core/check.js';
import { REFERENCE_FILE } from '../src/core/guide.js';
import { COMPONENTS } from '../src/core/registry.js';
import { STYLE_RULES } from '../src/core/style-check.js';
import { handle, TOOLS } from '../src/mcp/server.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
// Kern der Anleitung: so klein, dass ein Assistent ihn bei jeder Aufgabe ganz lesen kann.
const CORE_BUDGET = 12 * 1024;
const bytes = (/** @type {string} */ s) => Buffer.byteLength(s, 'utf8');

const commands = new Set(api.manifest().commands.map((/** @type {any} */ c) => c.name));
const tools = new Set(TOOLS.map((t) => t.name));
// Regeln der Test-Komponenten (card) gehören nicht in die Texte für Assistenten.
const ruleIds = new Set([
	...[...COMPONENTS.values()]
		.filter(({ def }) => def.status !== 'test')
		.flatMap(({ def }) => def.rules.map((r) => r.id)),
	...MARKUP_RULES.map((r) => r.id),
	...STYLE_RULES.map((r) => r.id)
]);

/** Befehle, die ein Text nennt: „npx zds <befehl>“ und jeder Eintrag im Abschnitt „Befehle“. */
function namedCommands(/** @type {string} */ text, /** @type {string} */ run) {
	const named = [...text.matchAll(new RegExp(`${run.replace(/ /g, '\\s')}\\s([a-z]+)`, 'g'))].map(
		(m) => m[1]
	);
	const section = text.split(/^## Befehle$/m)[1]?.split(/^## /m)[0] ?? '';
	for (const [, word] of section.matchAll(/`([a-z]+)(?=[ `])/g)) named.push(word);
	return named;
}

test('Kern der Anleitung bleibt unter dem Budget, auch mit dem längeren Aufruf über MCP', () => {
	for (const run of ['npx zds', 'npx --no-install zds']) {
		const size = bytes(api.guide({ run }));
		assert.ok(size <= CORE_BUDGET, `${run}: ${size} Bytes, Budget ${CORE_BUDGET}`);
	}
	assert.ok(bytes(api.index()) <= 8 * 1024, 'Kurzverzeichnis für die AGENTS.md eines Projekts');
	const init = handle({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
	assert.ok(bytes(init.result.instructions) <= 10 * 1024, 'Anleitung beim Verbinden (MCP)');
});

test('Kern nennt nur Befehle, Werkzeuge und Prüfregeln, die es gibt', () => {
	const run = 'npx zds';
	const guide = api.guide({ run });
	const named = namedCommands(guide, run);
	assert.ok(named.length >= 15, 'Befehle gefunden');
	for (const c of named) assert.ok(commands.has(c), `unbekannter Befehl: ${c}`);
	for (const c of ['build', 'template', 'suggest', 'component', 'render', 'check', 'inspect'])
		assert.ok(named.includes(c), `Ablauf nennt ${c}`);
	for (const [t] of guide.matchAll(/zds_[a-z]+/g))
		assert.ok(tools.has(t), `unbekanntes Werkzeug: ${t}`);
	for (const [, id] of guide.matchAll(/`((?:zds|style|page)\/[a-z-]+)`/g))
		assert.ok(ruleIds.has(id), `unbekannte Regel: ${id}`);
	const init = handle({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
	for (const [t] of init.result.instructions.matchAll(/zds_[a-z]+/g))
		assert.ok(tools.has(t), `Server-Anleitung nennt unbekanntes Werkzeug: ${t}`);
	for (const t of TOOLS)
		assert.ok(t.description.length <= 400, `${t.name}: Beschreibung kurz halten`);
});

test('Kern: Ablauf, Änderungsregel, Selbstkontrolle, ehrlicher Bericht, Verweis aufs Nachschlagen', () => {
	const guide = api.guide({ run: 'npx zds' });
	// Kein Widerspruch mehr (30.11.): Startpunkt ist Vorlage oder Seitenrahmen; bestehende Seiten an Ort und Stelle.
	assert.match(
		guide,
		/Eine neue Seite beginnt mit dem Startpunkt aus `build`: einer Vorlage oder, wenn keine passt, dem Seitenrahmen/
	);
	assert.doesNotMatch(guide, /Jede Seite beginnt mit einer Vorlage/);
	assert.match(
		guide,
		/\*\*Bestehende Seite ändern\?\*\*[^\n]*nicht neu bauen\. Den neuen Teil mit `npx zds render/
	);
	// Schritt 2 als nummerierte Unterliste, je eine Anweisung.
	assert.match(guide, /^2\. \*\*Bauplan statt HTML\*\* \(neue Seite\):\n {3}1\. Holen:/m);
	assert.match(guide, /^## Selbstkontrolle vor der Abgabe$/m);
	for (const word of ['Geprüft', 'Ungeprüft', 'Benutzt und erfunden'])
		assert.match(guide, new RegExp(`\\*\\*${word}:\\*\\*`));
	assert.ok(guide.includes(REFERENCE_FILE));
	// Eine Anleitung statt zwei: Selbstkontrolle und Regeln nur im Kern, Namen nur im Kurzverzeichnis.
	const index = api.index({ run: 'npx zds' });
	assert.doesNotMatch(index, /Selbstkontrolle vor dem Abgeben|Lies die Datei noch einmal ganz/);
	assert.doesNotMatch(index, /^Regeln:$/m);
	for (const t of api.listTemplates()) {
		assert.ok(index.includes(`\`${t.name}\``), t.name);
		assert.ok(!guide.includes(`- \`${t.name}\``), `${t.name} nicht doppelt im Kern`);
	}
});

test('Nachschlagen: Was der Kern nur kurz nennt, steht im Paket in voller Länge', () => {
	const out = mkdtempSync(join(tmpdir(), 'zds-guide-'));
	try {
		execFileSync('node', [join(ROOT, 'scripts', 'build.js'), out]);
		assert.equal(readFileSync(join(out, 'AGENTS.md'), 'utf8'), api.guide({ run: 'npx zds' }));
		const ref = readFileSync(join(out, 'reference.md'), 'utf8');
		for (const id of ruleIds) assert.ok(ref.includes(`\`${id}\``), `Regel fehlt: ${id}`);
		for (const r of STYLE_RULES)
			for (const e of r.exceptions ?? []) assert.ok(ref.includes(e), `Ausnahme fehlt: ${r.id}`);
		for (const c of api.listComponents().filter((c) => c.status !== 'test')) {
			assert.ok(ref.includes(c.summary), `Steckbrief fehlt: ${c.slug}`);
			if (c.confusedWith) assert.ok(ref.includes(`**${c.name}** (\`${c.slug}\`)`), c.slug);
		}
		for (const t of api.listTemplates())
			assert.ok(ref.includes(`\`${t.name}\` — ${t.description} (aus: `), t.name);
		for (const d of api.listDocs()) assert.ok(ref.includes(d.summary), d.slug);
		assert.match(ref, /^## Eigenes CSS$/m);
		assert.match(ref, /So nutzen die Komponenten die Farb-Tokens/);
	} finally {
		rmSync(out, { recursive: true, force: true });
	}
});

test('Prüfer urteilt je Bereich mit gut, nacharbeiten oder nicht geprüft, mit Beleg', () => {
	const body = api.agents({ run: 'npx zds' }).find((a) => a.name === 'zds-pruefer')?.body ?? '';
	for (const verdict of ['gut', 'nacharbeiten', 'nicht geprüft'])
		assert.match(body, new RegExp(`\\*\\*${verdict}:\\*\\*`));
	for (const area of [
		'Aufgabe erfüllt',
		'Komponenten statt Nachbau',
		'Tokens statt fester Werte',
		'Layout und Seitenrahmen',
		'Ansicht schmal und breit',
		'Barrierefreiheit',
		'Texte und Platzhalter',
		'Entwürfe und Lücken'
	])
		assert.match(body, new RegExp(`^\\| ${area} \\|`, 'm'), area);
	assert.match(body, /Fehlender Beleg ist kein „gut“/);
	assert.match(body, /320, 768 und 1280 px/);
});
