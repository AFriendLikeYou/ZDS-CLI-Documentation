// CLI-Ergonomie aus den Läufen vom 29.11.: saubere stdout, --out statt Umleiten, Bauplan im Ablauf,
// Kurzfassung der Anleitung, init/doctor und inspect im Projektordner. Alles in Temp-Ordnern, HOME
// zeigt dorthin: Kein Test schreibt ins Repo oder in den echten Home-Ordner.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	rmSync,
	writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as api from '../src/core/api.js';
import { findChrome, ignoredRules } from '../src/core/inspect.js';

const CLI = fileURLToPath(new URL('../src/cli/zds.js', import.meta.url));

/** CLI in einem Ordner aufrufen; HOME zeigt in denselben Temp-Ordner. */
const run = (/** @type {string} */ cwd, /** @type {string[]} */ args, home = true) =>
	spawnSync('node', [CLI, ...args], {
		cwd,
		encoding: 'utf8',
		// inspect braucht das echte HOME: Chrome startet sonst nicht sauber (schreibt dort nichts).
		env: home ? { ...process.env, HOME: join(cwd, 'home') } : process.env
	});

const temp = () => realpathSync(mkdtempSync(join(tmpdir(), 'zds-cli-')));

test('stdout ist reines Markup: Hinweise von template, render und icon gehen auf stderr', () => {
	const dir = temp();
	try {
		const page = run(dir, ['template', 'ressort', '--document']);
		assert.equal(page.status, 0);
		assert.match(page.stdout, /^<!doctype html>/);
		assert.match(page.stdout, /<\/html>\n$/);
		assert.doesNotMatch(page.stdout, /Die h1 dieser Seite/);
		assert.match(page.stderr, /Die h1 dieser Seite/);
		// Auch wenn beide Ströme in einer Datei landen (2>&1), entsteht kein halbes Element.
		const merged = api.check(page.stdout + page.stderr);
		assert.ok(!merged.findings.some((f) => f.rule === 'zds/unclosed'));
		const button = run(dir, ['render', 'button', '--set', 'label=Speichern']);
		assert.equal(button.stdout, `${api.render('button', { label: 'Speichern' })}\n`);
		const icon = run(dir, ['icon', 'close']);
		assert.match(icon.stdout, /^<svg[^]*<\/svg>\n$/);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('--out: Bauplan und Seite landen ohne Umleiten in Dateien, stdout bleibt leer', () => {
	const dir = temp();
	try {
		const plan = run(dir, ['template', 'ressort', '--plan', '--out', 'plan.json']);
		assert.equal(plan.stdout, '');
		assert.match(plan.stderr, /^Geschrieben: plan\.json$/m);
		const items = JSON.parse(readFileSync(join(dir, 'plan.json'), 'utf8'));
		// Seit 30.11. trägt der Plan die erlaubten Werte je Baustein: { allowed, nodes }.
		assert.equal(items.nodes[0].slug, 'page');
		assert.ok(items.allowed.teaser);
		const page = run(dir, [
			'render',
			'--from-plan',
			'plan.json',
			'--document',
			'--out',
			'out/seite.html'
		]);
		assert.equal(page.stdout, '');
		assert.match(readFileSync(join(dir, 'out', 'seite.html'), 'utf8'), /^<!doctype html>/);
		const doc = run(dir, ['template', 'faq', '--document', '--out', 'faq.html', '--json']);
		assert.equal(JSON.parse(doc.stdout).data.file, join(dir, 'faq.html'));
		assert.ok(existsSync(join(dir, 'faq.html')));
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('Anleitung: Bauplan zuerst, selbst entscheiden ohne Rückfrage, Shell-Tipp; brief ohne Verzeichnis', () => {
	const full = api.guide({ run: 'npx zds' });
	// Seit Runde 7 kommt der Plan aus build: Vorlage oder, ohne passende Vorlage, das Gerüst.
	const plan = full.indexOf('--plan --out plan.json');
	assert.match(full, /build "<dieselbe Idee>" --plan --out plan\.json/);
	assert.ok(plan > 0 && plan < full.indexOf('**Einzelteile:**'), 'Bauplan vor den Einzelteilen');
	assert.match(full, /render --from-plan plan\.json --document --out seite\.html/);
	assert.match(full, /template <name> --plan/);
	assert.match(full, /`children`/);
	assert.match(
		full,
		/Kannst du nicht fragen, hör nicht auf: entscheide selbst, setz Lücken als `gap-marker`/
	);
	assert.match(full, /zds\(\) \{ npx --no-install zds "\$@"; \}/);
	assert.match(full, /gilt nur innerhalb eines Aufrufs/);
	assert.match(full, /--repeat teaser=6/);
	assert.match(full, /--behavior/);
	const brief = api.guideBrief({ run: 'npx zds' });
	// Kurzfassung gegen die Fassung mit Verzeichnis: höchstens gut die Hälfte.
	const withDirectory = api.guide({ run: 'npx zds', directory: true });
	assert.ok(
		brief.length < withDirectory.length * 0.55,
		`brief ${brief.length}, mit Verzeichnis ${withDirectory.length}`
	);
	// Namen nur an einer Stelle (30.11.): im Kern ein Verweis, das Verzeichnis nur mit --detail full.
	assert.match(withDirectory, /^## Verzeichnis$/m);
	assert.doesNotMatch(full, /^## Verzeichnis$/m);
	assert.doesNotMatch(brief, /^## Verzeichnis$/m);
	assert.match(brief, /^## Einbinden$/m, 'brief behält Einbinden, sonst fehlen Stylesheets');
	assert.match(brief, /^## Ablauf$/m);
	assert.match(brief, /^## Regeln$/m);
	assert.match(brief.trimEnd().split('\n').at(-1) ?? '', /npx zds guide/);
	assert.match(brief, /npx zds list/);
	const cli = run(tmpdir(), ['guide', '--detail', 'brief']);
	assert.doesNotMatch(cli.stdout, /^## Verzeichnis$/m);
});

test('init richtet alles ein, ergänzt vorhandene Dateien und überschreibt nichts; doctor zeigt den Stand', () => {
	const dir = temp();
	try {
		mkdirSync(join(dir, '.cursor'));
		writeFileSync(
			join(dir, '.cursor', 'mcp.json'),
			JSON.stringify({ mcpServers: { other: { command: 'x' } }, extra: 1 })
		);
		mkdirSync(join(dir, '.vscode'));
		const own = { type: 'stdio', command: 'node', args: ['eigen.js'] };
		writeFileSync(join(dir, '.vscode', 'mcp.json'), JSON.stringify({ servers: { zds: own } }));

		const before = run(dir, ['doctor', '--json']);
		assert.equal(before.status, 1);
		assert.ok(JSON.parse(before.stdout).data.targets.some((t) => t.status === 'fehlt'));

		const dry = run(dir, ['init', '--dry-run']);
		assert.equal(dry.status, 0);
		assert.match(dry.stdout, /Probelauf/);
		assert.ok(!existsSync(join(dir, 'AGENTS.md')) && !existsSync(join(dir, '.mcp.json')));

		const init = run(dir, ['init']);
		assert.equal(init.status, 0, init.stderr);
		for (const q of ['Meldung nach dem Speichern', 'Primary-Button', 'vor der Abgabe'])
			assert.ok(init.stdout.includes(q), q);
		assert.match(readFileSync(join(dir, 'AGENTS.md'), 'utf8'), /zds:start/);
		assert.ok(existsSync(join(dir, 'home', '.claude', 'skills', 'zds', 'SKILL.md')));
		assert.ok(existsSync(join(dir, '.claude', 'agents', 'zds-pruefer.md')));
		const settings = JSON.parse(readFileSync(join(dir, '.claude', 'settings.json'), 'utf8'));
		assert.match(settings.hooks.PostToolUse[0].hooks[0].command, /check --hook$/);
		const entry = { command: 'npx', args: ['--no-install', 'zds', 'mcp'] };
		assert.deepEqual(JSON.parse(readFileSync(join(dir, '.mcp.json'), 'utf8')), {
			mcpServers: { zds: entry }
		});
		assert.deepEqual(JSON.parse(readFileSync(join(dir, '.cursor', 'mcp.json'), 'utf8')), {
			mcpServers: { other: { command: 'x' }, zds: entry },
			extra: 1
		});
		// Ein eigener zds-Eintrag bleibt ohne --force stehen.
		assert.deepEqual(
			JSON.parse(readFileSync(join(dir, '.vscode', 'mcp.json'), 'utf8')).servers.zds,
			own
		);
		assert.match(init.stdout, /eigener zds-Eintrag bleibt/);

		const again = run(dir, ['init', '--json']);
		assert.ok(
			JSON.parse(again.stdout).data.targets.every(
				(t) => t.action === 'unverändert' || t.action === 'übersprungen'
			)
		);
		const after = run(dir, ['doctor']);
		assert.equal(after.status, 0, after.stdout);
		assert.match(after.stdout, /abweichend\s+mcp \(VS Code\)/);

		const forced = run(dir, ['init', '--force', '--skip', 'index,skill,hook,agents']);
		assert.equal(forced.status, 0);
		assert.deepEqual(
			JSON.parse(readFileSync(join(dir, '.vscode', 'mcp.json'), 'utf8')).servers.zds,
			{
				type: 'stdio',
				...entry
			}
		);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('init: kaputtes JSON wird gemeldet und nicht angefasst', () => {
	const dir = temp();
	try {
		writeFileSync(join(dir, '.mcp.json'), '{ kaputt');
		const r = run(dir, ['init', '--skip', 'skill,agents,index,hook']);
		assert.equal(r.status, 0);
		assert.match(r.stdout, /! \.mcp\.json/);
		assert.equal(readFileSync(join(dir, '.mcp.json'), 'utf8'), '{ kaputt');
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('inspect: zds-ignore mit Grund gilt wie bei check', () => {
	assert.deepEqual(
		[
			...ignoredRules(
				'<!-- zds-ignore layout/long-line – Lesetext bewusst breit gesetzt --><!-- zds-ignore layout/grid-orphan – kurz -->'
			)
		],
		['layout/long-line']
	);
});

test(
	'inspect: Bilder im Projekt unter .zds/inspect, zds-ignore unterdrückt die Warnung (nur mit Chrome)',
	{
		skip: !findChrome() || !existsSync(fileURLToPath(new URL('../dist/zds.css', import.meta.url)))
	},
	() => {
		const dir = temp();
		try {
			const long = 'Ein langer Absatz, der über die ganze Breite läuft. '.repeat(8);
			const body = `<div class="z-page"><main class="z-page__main" id="main"><section class="z-section"><div class="z-section__body"><p>${long}</p></div></section></main></div>`;
			const page = (/** @type {string} */ extra) =>
				`<!doctype html><html lang="de"><head><meta charset="utf-8"><link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/tokens.css"><link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/zds.css"></head><body>${extra}${body}</body></html>`;
			writeFileSync(join(dir, 'a.html'), page(''));
			writeFileSync(
				join(dir, 'b.html'),
				page('<!-- zds-ignore layout/long-line – Testseite mit absichtlich langen Zeilen -->')
			);
			const a = JSON.parse(
				run(dir, ['inspect', 'a.html', '--widths', '1280', '--json'], false).stdout
			).data;
			assert.ok(a.views[0].png.startsWith(join(dir, '.zds', 'inspect', 'a')), a.views[0].png);
			assert.ok(a.views[0].layout.some((/** @type {any} */ f) => f.rule === 'layout/long-line'));
			const b = JSON.parse(
				run(dir, ['inspect', 'b.html', '--widths', '1280', '--json'], false).stdout
			).data;
			assert.ok(!b.views[0].layout.some((/** @type {any} */ f) => f.rule === 'layout/long-line'));
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	}
);

test('init und doctor stehen in der Befehlsliste', () => {
	const names = api.manifest().commands.map((/** @type {any} */ c) => c.name);
	assert.ok(names.includes('init') && names.includes('doctor'));
});

test('info nennt Fassung, Dateien, Inhalt und was eingerichtet ist; skill install legt guide.md daneben', () => {
	const dir = temp();
	try {
		const r = run(dir, ['info', '--json']);
		assert.equal(r.status, 0, r.stderr);
		const { type, data } = JSON.parse(r.stdout);
		assert.equal(type, 'info');
		assert.equal(data.name, '@zeitonline/zds');
		assert.match(data.version, /^\d+\.\d+\.\d+/);
		assert.equal(data.project.declared, null);
		assert.ok(data.contains.components > 50 && data.contains.templates > 10);
		assert.equal(data.setup.ok, false);
		assert.ok(data.setup.targets.some((t) => t.file.endsWith('guide.md') && t.status === 'fehlt'));
		assert.match(data.next, /init/);

		const to = join(dir, 'skills');
		const s = run(dir, ['skill', 'install', '--to', to]);
		assert.equal(s.status, 0, s.stderr);
		const skill = readFileSync(join(to, 'zds', 'SKILL.md'), 'utf8');
		const guide = readFileSync(join(to, 'zds', 'guide.md'), 'utf8');
		assert.match(skill, /guide\.md/);
		assert.match(guide, /zds check/);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
