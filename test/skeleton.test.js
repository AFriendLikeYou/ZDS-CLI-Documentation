// Gerüst einer Vorlage (template --skeleton) und vorgeschlagenes Gerüst für Seiten ohne Vorlage
// (build). Geprüft wird der Aufbau, nicht der genaue Wortlaut.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { handle } from '../src/mcp/server.js';
import { COMPONENTS } from '../src/core/registry.js';

/** Einrückung einer Zeile in Stufen zu zwei Leerzeichen. @param {string} line */
const depth = (line) => (/^ */.exec(line)?.[0].length ?? 0) / 2;

/** Bausteine einer Zeile („3 × teaser layout=list“ → teaser). @param {string[]} lines */
const slugs = (lines) =>
	new Set(
		lines.flatMap((l) =>
			l
				.replace(/^\s*(Kopf|Inhalt|Fuß|Themen|Aktion):/, '')
				.split(',')
				.map((p) => /^\s*(?:\d+ × )?([a-z][a-z-]*)/.exec(p)?.[1])
				.filter(Boolean)
		)
	);

const LAYOUT = new Set(
	[...COMPONENTS.values()].filter((e) => e.def.category === 'Layout').map((e) => e.def.slug)
);

test('Gerüst jeder Vorlage: nicht leer, kurz, eingerückt, nennt jeden Layout-Baustein, stabil', () => {
	for (const t of api.listTemplates()) {
		const lines = /** @type {string[]} */ (api.template(t.name, { skeleton: true }).skeleton);
		assert.ok(lines.length > 0, `${t.name}: leer`);
		assert.ok(lines.length <= 40, `${t.name}: ${lines.length} Zeilen`);
		lines.forEach((l, i) => {
			assert.ok(l.trim(), `${t.name}: leere Zeile`);
			if (i) assert.ok(depth(l) <= depth(lines[i - 1]) + 1, `${t.name}: Sprung in „${l}“`);
		});
		const named = slugs(lines);
		for (const slug of t.uses.filter((u) => LAYOUT.has(u)))
			assert.ok(named.has(slug), `${t.name}: ${slug} fehlt im Gerüst`);
		// Kein Inhalt außer Überschriften: keine Platzhalter der Teaser, kein Markup.
		assert.ok(!lines.some((l) => /<|\[Titel|\[Anriss|Kicker\]/.test(l)), `${t.name}: Inhalt`);
		if (t.kind === 'page') assert.match(lines[0], /^page\b/, `${t.name}: beginnt mit dem Rahmen`);
		assert.deepEqual(api.template(t.name, { skeleton: true }).skeleton, lines, `${t.name}: stabil`);
	}
});

test('Gerüst: Varianten kommen aus den Klassen der Definitionen, Wiederholungen als Zähler', () => {
	const ressort = /** @type {string[]} */ (api.template('ressort', { skeleton: true }).skeleton);
	const text = ressort.join('\n');
	assert.match(text, /Kopf: skip-link, header \(h1\)/);
	assert.match(text, /section headed=false\n\s+teaser layout=wide titleSize=large\n\s+3 × teaser/);
	assert.match(text, /grid columns=featured\n\s+3 × teaser layout=ranked/);
	assert.match(text, /Fuß: breadcrumbs, footer/);
	const video = api.template('video', { skeleton: true }).skeleton?.join('\n') ?? '';
	assert.match(video, /section width=bleed „[^“]+“\n\s+carousel\n\s+\d+ × teaser layout=poster/);
	const article = api.template('article', { skeleton: true }).skeleton?.join('\n') ?? '';
	assert.match(article, /Kopf: article-header layout=fullwidth \(h1\)/);
	assert.match(article, /Text \(\d+ p, \d+ h2\)/);
	// Ohne --skeleton bleibt die Antwort, wie sie war.
	assert.equal(api.template('ressort').skeleton, undefined);
});

test('Entscheidungen für Seiten ohne Vorlage stammen aus den Seiten-Vorlagen', () => {
	const facts = api.layoutDecisions();
	assert.deepEqual(facts.frame.Kopf, ['skip-link', 'header']);
	assert.deepEqual(facts.frame.Fuß, ['footer']);
	assert.equal(facts.title?.slug, 'page-header');
	assert.equal(facts.lead?.template, 'ressort');
	assert.ok(facts.lead?.vars.includes('layout=wide'));
	assert.ok(facts.last.includes('pager'));
	assert.ok(facts.carousels.every((c) => c.template));
	assert.ok(
		facts.carousels.some((c) => c.section.includes('width=bleed')),
		'Karussell steht in einer randlosen Section'
	);
	// Rangliste: drei im Raster „featured“, so wie die Ressortseite sie zeigt.
	const ranked = facts.runs.find((r) => r.item === 'teaser layout=ranked');
	assert.equal(ranked?.count, 3);
	assert.ok(ranked?.chain.includes('grid columns=featured'));
});

/** @param {string} idea */
const proposal = (idea) => {
	const kit = /** @type {any} */ (api.build(idea));
	assert.equal(kit.skeleton?.basis, 'proposal', `${idea}: ${kit.start.basis} ${kit.start.name}`);
	return { kit, lines: /** @type {string[]} */ (kit.skeleton.lines) };
};

test('Autorenseite: seit 30.11. eine Vorlage nach zeit.de, kein Gerüst ohne Vorlage mehr', () => {
	const kit = /** @type {any} */ (
		api.build(
			'Profilseite einer Autorin: Porträt, Name, Funktion, neueste Artikel, Themen, Blättern'
		)
	);
	assert.equal(kit.start.name, 'author');
	assert.equal(kit.start.basis, 'direct');
});

for (const idea of [
	'Wahlseite zur Bundestagswahl: Ergebnisse, Hochrechnung, Analysen, Videos, Fragen und Antworten',
	'Börsenseite: Börsenticker, Aktienkurse als Tabelle, Aufmacher, vier Artikel, Meistgelesen'
])
	test(`Gerüst ohne Vorlage: ${idea.split(':')[0]}`, () => {
		const { kit, lines } = proposal(idea);
		const text = lines.join('\n');
		assert.equal(lines[0], 'page');
		assert.match(text, /Kopf: skip-link, header/);
		// Seit 30.11. haben 9 von 21 Seiten-Vorlagen Brotkrumen (Merkliste, Feed, Startseite live ohne):
		// Der Rahmen ohne Vorlage folgt der Mehrheit der Live-Seiten und lässt sie weg.
		assert.match(text, /Fuß: footer/);
		assert.match(text, /page-header „\[[^\]]+\]“ \(h1\)/, 'Seitentitel im Page Header');
		assert.ok(lines.length <= 40);
		assert.ok(
			lines.filter((l) => /\blead\b|layout=wide/.test(l)).length <= 1,
			'höchstens ein Aufmacher'
		);
		assert.ok(
			lines.some((l) => /^\s+gap-marker name=".+" \(Lücke\)/.test(l)),
			'Lücke sichtbar im Gerüst'
		);
		// Je Teil ein Abschnitt in der Reihenfolge der Idee (mit Überschrift oder benannt).
		const at = kit.parts
			.map((/** @type {any} */ p) =>
				lines.findIndex((l) => l.toLowerCase().includes(p.part.toLowerCase()))
			)
			.filter((/** @type {number} */ i) => i >= 0);
		assert.ok(at.length >= kit.parts.length - 1, `Teile im Gerüst: ${at}`);
		assert.deepEqual(
			at,
			[...at].sort((a, b) => a - b),
			'Reihenfolge der Teile'
		);
		// Ein Karussell nur in einer randlosen Section.
		lines.forEach((l, i) => {
			if (/^\s*carousel\b/.test(l)) assert.match(lines[i - 1], /width=bleed/);
		});
		assert.equal(kit.skeleton.notes.length, kit.parts.length);
	});

test('build: keine falsche Lücke „Videos“, Teile an „und“ nur, wo es zwei Bausteine sind', () => {
	const kit = /** @type {any} */ (
		// Ressort statt Thema: Die Vorlage topic enthält seit 30.11. Ranglisten als Akkordeon, und build hält
		// „Fragen und Antworten“ dort für schon enthalten (bekannte Unschärfe, siehe ÜBERGABE).
		api.build('Ressortseite Klima: Aufmacher, Analysen, Videos, Fragen und Antworten')
	);
	assert.ok(
		!kit.gaps.some((/** @type {any} */ g) => /Videos/.test(g.part)),
		'Videos ist keine Lücke'
	);
	assert.ok(kit.parts.some((/** @type {any} */ p) => p.part === 'Fragen und Antworten'));
	// Mit Vorlage: Gerüst der Vorlage und je Teil, wo er hingehört.
	assert.equal(kit.skeleton.basis, 'template');
	const notes = new Map(kit.skeleton.notes.map((/** @type {any} */ n) => [n.part, n.note]));
	assert.match(notes.get('Aufmacher'), /^steckt in der Vorlage/);
	assert.match(notes.get('Fragen und Antworten'), /^ergänzen nach /);
	const split = /** @type {any} */ (api.build('Wirtschaft mit Aufmacher und Artikeln'));
	assert.deepEqual(
		split.parts.map((/** @type {any} */ p) => p.part),
		['Aufmacher', 'Artikeln']
	);
	const whole = /** @type {any} */ (api.build('Abo-Bestellung mit Plus und Minus für die Anzahl'));
	assert.equal(whole.parts.length, 1);
	// Tabs bleiben eine Lücke: Dafür gibt es weder Komponente noch Seite.
	const tabs = /** @type {any} */ (
		api.build('Einstellungen mit Schaltern, Tabs für Profil und Abo')
	);
	assert.ok(tabs.gaps.some((/** @type {any} */ g) => /Tabs/.test(g.part)));
	// Ein einzelner Teil ist keine Seite: kein Gerüst.
	assert.equal(
		/** @type {any} */ (api.build('Eine Knopfreihe mit Speichern und Abbrechen')).skeleton,
		null
	);
});

test('MCP: zds_template mit skeleton und zds_build mit Gerüst', () => {
	const call = (/** @type {string} */ name, /** @type {any} */ args) =>
		handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })
			.result.content[0].text;
	const sk = call('zds_template', { name: 'ressort', skeleton: true });
	assert.match(sk, /^page\n/);
	assert.ok(!sk.includes('<'));
	// Seit 29.11. antwortet zds_build mit knappem JSON; die Herkunft des Gerüsts steht in skeletonFrom.
	const plan = JSON.parse(
		call('zds_build', { idea: 'Ressortseite Wirtschaft mit Aufmacher und Artikeln' })
	);
	assert.match(plan.skeletonFrom, /^Vorlage ressort/);
});
