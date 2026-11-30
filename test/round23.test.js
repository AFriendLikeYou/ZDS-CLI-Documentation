// @ts-check
// Runde 23 (30.11.): Seiten nur über CLI und Bauplan. Titel im Plan, kurze Fehler bei falschen
// Schaltern, Anleitung zu children und zds-ignore, weniger Fehlalarme bei zds/default-text, build
// ohne Bruchstücke als Überschriften, Bild „oben“ bei langen Ansichten.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
	existsSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	rmSync,
	writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as api from '../src/core/api.js';
import { nest } from '../src/core/instantiate.js';
import { cropHeight, TOP_HEIGHT, writeTopImage } from '../src/core/png-crop.js';
import { handle } from '../src/mcp/server.js';

const CLI = fileURLToPath(new URL('../src/cli/zds.js', import.meta.url));
const run = (/** @type {string} */ cwd, /** @type {string[]} */ args) =>
	spawnSync('node', [CLI, ...args], { cwd, encoding: 'utf8' });
const temp = () => realpathSync(mkdtempSync(join(tmpdir(), 'zds-r23-')));
const call = (/** @type {string} */ name, /** @type {object} */ args) =>
	/** @type {any} */ (
		handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })
	).result;
const titleOf = (/** @type {string} */ html) => /<title>([^<]*)<\/title>/.exec(html)?.[1];

test('Falscher Schalter: nur die kurze Meldung, Exit 1, der Befehl läuft nicht', () => {
	const dir = temp();
	try {
		run(dir, ['template', 'ressort', '--plan', '--out', 'plan.json']);
		const r = run(dir, [
			'render',
			'--from-plan',
			'plan.json',
			'--document',
			'--titel',
			'x',
			'--out',
			'seite.html'
		]);
		assert.equal(r.status, 1);
		assert.equal(r.stdout, '');
		assert.match(r.stderr, /^ERR_UNKNOWN_ARGUMENT: /);
		assert.match(r.stderr, /Meinten Sie: --title\?/);
		assert.ok(r.stderr.length < 500, `${r.stderr.length} Bytes auf stderr`);
		assert.ok(!existsSync(join(dir, 'seite.html')), 'nichts geschrieben');
		const json = run(dir, ['render', '--from-plan', 'plan.json', '--titel', 'x', '--json']);
		assert.equal(json.status, 1);
		assert.equal(JSON.parse(json.stdout).code, 'ERR_UNKNOWN_ARGUMENT');
		assert.ok(json.stdout.length < 800);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('Bauplan mit Titel: {"title", "nodes"} neben der Liste, --title geht vor', () => {
	const nodes = api.templatePlan('faq');
	assert.equal(api.renderPlan({ title: 'FAQ', nodes }), api.renderPlan(nodes));
	assert.equal(api.planTitle({ title: 'FAQ', nodes }), 'FAQ');
	assert.equal(api.planTitle(nodes), undefined);
	assert.throws(() => api.renderPlan(/** @type {any} */ ({ title: 'x' })), /nodes/);
	const dir = temp();
	try {
		writeFileSync(join(dir, 'plan.json'), JSON.stringify({ title: 'Fragen', nodes }));
		const fromPlan = run(dir, ['render', '--from-plan', 'plan.json', '--document']);
		assert.equal(fromPlan.status, 0, fromPlan.stderr);
		assert.equal(titleOf(fromPlan.stdout), 'Fragen');
		const flag = run(dir, ['render', '--from-plan', 'plan.json', '--document', '--title', 'Hilfe']);
		assert.equal(titleOf(flag.stdout), 'Hilfe');
		// Mit --bare gibt die Vorlage weiter die bloße Liste aus; ohne kommt { allowed, nodes } (30.11.).
		// Alte Pläne als Liste bleiben baubar (oben geprüft).
		run(dir, ['template', 'faq', '--plan', '--bare', '--out', 'list.json']);
		assert.ok(Array.isArray(JSON.parse(readFileSync(join(dir, 'list.json'), 'utf8'))));
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
	const mcp = call('zds_render', { plan: { title: 'Fragen', nodes }, document: true });
	assert.equal(titleOf(mcp.content[0].text), 'Fragen');
	const both = call('zds_render', { plan: { title: 'Fragen', nodes }, document: true, title: 'X' });
	assert.equal(titleOf(both.content[0].text), 'X');
	// Rohes HTML und zds-ignore als Text im Plan.
	const raw = api.renderPlan([
		{
			slug: 'section',
			values: { title: 'Abschnitt' },
			children: { Inhalt: ['<p>Roh</p>', '<!-- zds-ignore zds/default-text – Beispielseite -->'] }
		}
	]);
	assert.match(raw, /<p>Roh<\/p>/);
	assert.match(raw, /zds-ignore zds\/default-text/);
});

test('Anleitung: zsh-Hinweis ganz oben, children-Syntax, Stellen von page, --title, zds-ignore', () => {
	for (const run of ['npx zds', 'npx --no-install zds']) {
		const guide = api.guide({ run });
		const head = guide.split('\n## ')[0];
		assert.match(
			head,
			/immer ausschreiben; eine Shell-Funktion/,
			'Hinweis beim Aufruf, nicht unter „Befehle“'
		);
		assert.doesNotMatch(guide.split('## Befehle')[1] ?? '', /zsh/);
		assert.match(guide, /"children":\{"Inhalt":\[\{"slug":"teaser"/);
		assert.match(guide, /`page` hat `Kopf`, `Inhalt`, `Fuß`/);
		assert.match(guide, /render --from-plan plan\.json --document --out seite\.html --title/);
		assert.match(
			guide,
			/zds-ignore <regel> – Grund -->` \(direkt vor dem Element, im Plan als Text/
		);
	}
	const slots = Object.keys(/** @type {any} */ (api.templatePlan('ressort')[0]).children);
	assert.deepEqual(slots.sort(), ['Fuß', 'Inhalt', 'Kopf']);
});

const section = (/** @type {string} */ body) =>
	nest(api.render('section', { title: 'Politik', headingId: 'politik' }), [body]);
/** @param {string[]} main @param {string} [current] */
const page = (main, current = 'Politik') => {
	let html = nest(api.render('page'), main);
	html = nest(
		html,
		[api.render('skip-link'), api.render('header', { logoHeading: false })],
		'Kopf'
	);
	return nest(html, [api.render('breadcrumbs', { current }), api.render('footer')], 'Fuß');
};
// Die Themen im Seitenkopf sind feste Beispieltexte des Headers; hier geht es um die anderen.
const defaultHits = (/** @type {string} */ html) =>
	api
		.check(html)
		.findings.filter((f) => f.rule === 'zds/default-text' && !/aus Header \(/.test(f.message));
const ownTeaser = (/** @type {Record<string, unknown>} */ values = {}) =>
	api.render('teaser', {
		title: 'Eigener Titel',
		kicker: 'Klima',
		summary: 'Ein eigener Anriss.',
		author: 'Jana Muster',
		date: '12. März 2026',
		// Seit 30.11. meldet die Prüfung Beispielwerte auch in Attributen: eigene Adresse, eigenes Datum.
		href: '/klima/eigener-artikel',
		datetime: '2026-03-12',
		comments: false,
		...values
	});

test('zds/default-text: nur innerhalb der eigenen Komponente', () => {
	// „Wissen“ ist der Vorgabetitel des Page Headers; im Breadcrumb ist es ein Ressort.
	assert.deepEqual(defaultHits(page([section(ownTeaser())], 'Wissen')), []);
	// Ein Text, den zwei Komponenten vorgeben, nennt die, in der er steht.
	const [hit] = defaultHits(page([api.render('podcast-header'), section(ownTeaser())]));
	assert.ok(hit, 'Vorgabe im Podcast-Kopf gemeldet');
	assert.ok(
		defaultHits(page([api.render('podcast-header'), section(ownTeaser())])).every(
			(f) => !/Article Header|Artikelkopf/.test(f.message)
		)
	);
});

test('zds/default-text: kurze Vorgaben erst mit einer zweiten Vorgabe in derselben Instanz', () => {
	// Eigener Teaser mit plausiblem „Vor 2 Stunden“ und Kicker „Wissen“: still.
	const plausible = ownTeaser({ date: 'Vor 2 Stunden', kicker: 'Wissen' });
	assert.deepEqual(defaultHits(page([section(plausible)])), []);
	// Autorin und Datum aus der Vorgabe im selben Teaser: gemeldet, auch das kurze Datum.
	const leftover = api.render('teaser', {
		title: 'Eigener Titel',
		kicker: 'Klima',
		summary: 'Ein eigener Anriss.',
		comments: false
	});
	const found = defaultHits(page([section(leftover)]));
	assert.ok(
		found.some((f) => /\(author\)/.test(f.message)),
		JSON.stringify(found)
	);
	assert.ok(
		found.some((f) => /\(date\)/.test(f.message)),
		JSON.stringify(found)
	);
});

test('build: Stücke des Artikelkopfs stecken in der Vorlage, ohne andere Kandidaten', () => {
	const kit = /** @type {any} */ (api.build('Artikelseite mit Titel, Autorin, Vorspann, Datum'));
	assert.equal(kit.start.name, 'article');
	for (const part of ['Titel', 'Autorin', 'Vorspann', 'Datum']) {
		const p = kit.parts.find((/** @type {any} */ x) => x.part === part);
		assert.equal(p.result, 'vorlage', part);
		assert.equal(p.top, null, part);
		const note = kit.skeleton.notes.find((/** @type {any} */ n) => n.part === part)?.note;
		assert.equal(note, 'steckt in der Vorlage article (in article-header)', part);
	}
	assert.deepEqual(kit.gaps, []);
	const slugs = kit.components.map((/** @type {any} */ c) => c.slug);
	assert.ok(!slugs.includes('page-header') && !slugs.includes('author-header'), slugs.join());
});

test('build: Gerüst-Vorschlag mit neutralen Überschriften, Lücke ohne eigenen Abschnitt', () => {
	const kit = /** @type {any} */ (
		// Ohne Vorlage: „Abo verwalten“ führt seit 30.11. zur Konto-Seite, deshalb eine Seite ohne Vorlage.
		api.build('Seite Hundesteuer verwalten mit Hinweis Frist endet, Tabs für Bescheide')
	);
	assert.equal(kit.skeleton.basis, 'proposal');
	const text = kit.skeleton.lines.join('\n');
	assert.match(text, /page-header „\[Titel\]“ \(h1\)/);
	assert.doesNotMatch(text, /section „Hinweis/, 'kein Bruchstück als Überschrift');
	assert.match(text, /section „\[Titel\]“ — für „Hinweis Frist endet“/);
	assert.match(text, /^ {4}gap-marker name="Tabs für Bescheide" \(Lücke\)$/m);
	assert.doesNotMatch(text, /section „Tabs/);
	const named = /** @type {any} */ (api.build('Seite „Meine Hundesteuer“ mit Hinweis Frist endet'));
	assert.match(named.skeleton.lines.join('\n'), /page-header „Meine Hundesteuer“ \(h1\)/);
});

test('inspect: das obere Stück einer langen Ansicht als eigenes Bild', () => {
	// Kleines RGB-PNG ohne Filter: 2 × 3000 px.
	const [w, h] = [2, 3000];
	const chunk = (/** @type {string} */ type, /** @type {Buffer} */ data) => {
		const len = Buffer.alloc(4);
		len.writeUInt32BE(data.length);
		return Buffer.concat([len, Buffer.from(type, 'ascii'), data, Buffer.alloc(4)]);
	};
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(w, 0);
	ihdr.writeUInt32BE(h, 4);
	ihdr[8] = 8;
	ihdr[9] = 2;
	const raw = Buffer.alloc(h * (1 + w * 3), 7);
	for (let y = 0; y < h; y++) raw[y * (1 + w * 3)] = 0;
	const png = Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk('IHDR', ihdr),
		chunk('IDAT', deflateSync(raw)),
		chunk('IEND', Buffer.alloc(0))
	]);
	const top = cropHeight(png, TOP_HEIGHT);
	assert.ok(top);
	assert.equal(top.readUInt32BE(16), w);
	assert.equal(top.readUInt32BE(20), TOP_HEIGHT);
	assert.equal(cropHeight(top, TOP_HEIGHT), null, 'nicht höher: nichts zu tun');
	/** @type {Map<string, Buffer>} */
	const files = new Map([['/x/ansicht-320.png', png]]);
	const fs = {
		read: (/** @type {string} */ f) => /** @type {Buffer} */ (files.get(f)),
		write: (/** @type {string} */ f, /** @type {Buffer} */ b) => void files.set(f, b)
	};
	assert.equal(writeTopImage('/x/ansicht-320.png', fs), '/x/ansicht-320-oben.png');
	files.set('/x/kurz.png', top);
	assert.equal(writeTopImage('/x/kurz.png', fs), null);
});
