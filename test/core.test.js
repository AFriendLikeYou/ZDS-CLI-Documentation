import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { forcedStatesCss, topLevelRules } from '../src/core/forced-states.js';
import { examples, instantiate, instantiateState, matrix } from '../src/core/instantiate.js';
import { COMPONENTS, TEMPLATES } from '../src/core/registry.js';

const button = COMPONENTS.get('button').def;
const accordion = COMPONENTS.get('accordion').def;

test('Registry findet jede Komponente über ihren Ordner', () => {
	// Keine feste Liste: Eine neue Komponente (npm run new) soll keinen Test brechen.
	const slugs = [...COMPONENTS.keys()];
	for (const slug of ['accordion', 'button', 'icon', 'notification', 'text-button', 'topic'])
		assert.ok(slugs.includes(slug), `${slug} fehlt`);
	assert.deepEqual(slugs, [...slugs].sort(), 'alphabetisch nach Ordner');
	assert.deepEqual([...TEMPLATES.keys()], ['faq']);
});

test('instantiate: Default, Varianten, Attribute', () => {
	assert.equal(instantiate(button), '<button type="button" class="z-button">Speichern</button>');
	assert.equal(
		instantiate(button, { variant: 'primary', fullwidth: true, disabled: true }),
		'<button type="button" class="z-button z-button--primary z-button--fullwidth" disabled>Speichern</button>'
	);
});

test('instantiate maskiert Text und setzt keine Platzhalter aus Eingaben ein', () => {
	const html = instantiate(button, { label: '<img src=x onerror=alert(1)> {classes}' });
	assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt; \{classes\}/);
	assert.doesNotMatch(html, /<img/);
});

test('instantiate: Boolean mit Variablen hält Klasse und ARIA gemeinsam', () => {
	const open = instantiate(accordion, { offen: true });
	assert.match(open, /class="z-accordion is-active"/);
	assert.match(open, /aria-expanded="true"/);
	assert.match(instantiate(accordion), /aria-expanded="false"/);
});

test('Fehler tragen stabile Codes und Vorschläge', () => {
	assert.throws(
		() => api.component('buton'),
		(e) => e.code === 'ERR_UNKNOWN_COMPONENT' && e.suggestions[0].name === 'button'
	);
	assert.throws(
		() => instantiate(button, { variant: 'primay' }),
		(e) => e.code === 'ERR_INVALID_VALUE' && e.suggestions[0].name === 'primary'
	);
	assert.throws(
		() => instantiate(button, { farbe: 'rot' }),
		(e) => e.code === 'ERR_UNKNOWN_PROP'
	);
	assert.throws(
		() => api.component('button', { detail: 'kurz' }),
		(e) => e.code === 'ERR_INVALID_DETAIL'
	);
});

test('Erzwungene Zustände: Klasse am Zielelement, CSS aus dem Original geklont', () => {
	assert.match(instantiateState(button, 'hover'), /class="z-button zds-force-hover"/);
	assert.match(instantiateState(accordion, 'focus'), /class="z-accordion__button zds-force-focus"/);
	const css = forcedStatesCss(COMPONENTS.get('button').css, button);
	assert.match(css, /\.z-button--primary\.zds-force-hover/);
	assert.match(css, /\.z-button\.zds-force-focus/);
	assert.doesNotMatch(css, /:hover/);
});

test('topLevelRules überspringt At-Rules', () => {
	const rules = topLevelRules('.a:hover{color:red}@media (x){.b:hover{color:blue}}.c{x:1}');
	assert.deepEqual(
		rules.map((r) => r.selectors[0]),
		['.a:hover', '.c']
	);
});

test('Raster: Enum-Achse × umgesetzte Zustände, Fehlendes benannt', () => {
	const m = matrix(button);
	assert.deepEqual(
		m.rows.map((r) => r.label),
		['Default', 'Primary', 'Z+']
	);
	assert.deepEqual(
		m.columns.map((c) => c.key),
		['ruhe', 'hover', 'focus', 'disabled', 'active']
	);
	// Active kommt seit dem Abgleich mit zeit.de aus dem echten CSS; Loading gibt es nirgends.
	assert.deepEqual(
		m.missing.map((s) => s.key),
		['loading']
	);
});

test('INVARIANTE: Jedes abgeleitete Beispiel und jedes Template besteht den eigenen Check', () => {
	for (const { def } of COMPONENTS.values())
		for (const ex of examples(def)) {
			const result = api.check(ex.html);
			assert.equal(
				result.findings.length,
				0,
				`${def.slug}/${ex.title}: ${JSON.stringify(result.findings)}`
			);
		}
	for (const t of api.listTemplates())
		assert.equal(api.check(api.template(t.name).html).findings.length, 0, t.name);
});

test('check findet die typischen Fehler — mit Zeile und Vorschlag', () => {
	const html = [
		'<form>',
		'  <button class="z-button z-button--primery">A</button>',
		'  <button type="button" class="z-button z-button--primary">B</button>',
		'  <button type="button" class="z-button z-button--primary">C</button>',
		'  <a class="z-button" href="/x" disabled>D</a>',
		'</form>',
		'<section class="z-accordion is-active"><div class="z-accordion__title"><button class="z-accordion__button" aria-expanded="false" aria-controls="weg">T</button></div><div class="z-accordion__content" id="da"></div></section>'
	].join('\n');
	const { ok, findings } = api.check(html);
	const rules = findings.map((f) => f.rule);
	assert.equal(ok, false);
	for (const r of [
		'button/unknown-class',
		'button/type',
		'button/one-primary',
		'button/link-disabled',
		'accordion/expanded-sync',
		'accordion/controls-target',
		'accordion/heading'
	])
		assert.ok(rules.includes(r), `fehlt: ${r} in ${rules.join(', ')}`);
	const typo = findings.find((f) => f.rule === 'button/unknown-class');
	assert.equal(typo.line, 2);
	assert.match(typo.suggestion, /z-button--primary/);
});

test('search rankt Name vor Beschreibung und findet Templates', () => {
	assert.equal(api.search('button')[0].name, 'button');
	assert.ok(api.search('faq').some((r) => r.kind === 'template'));
	assert.throws(
		() => api.search('  '),
		(e) => e.code === 'ERR_NO_INPUT'
	);
});

test('manifest beschreibt jedes Kommando und jeden Fehlercode', () => {
	const m = api.manifest();
	assert.ok(m.commands.some((c) => c.name === 'check'));
	assert.ok('ERR_UNKNOWN_COMPONENT' in m.errorCodes);
	assert.ok(m.responseTypes.includes('component'));
});

test('Figma-Abgleich: Zuordnung aus der Momentaufnahme belegt, Lücken benannt', () => {
	const info = api.figma('button');
	const variant = info.diff.props.find((p) => p.code === 'variant');
	assert.equal(variant.status, 'ok');
	assert.deepEqual(
		variant.options.map((o) => `${o.code}=${o.figma}`),
		['default=Secondary', 'primary=Primary', 'zplus=Premium']
	);
	assert.equal(info.diff.props.find((p) => p.code === 'label').figma, 'Button Text');
	assert.equal(info.diff.props.find((p) => p.code === 'disabled').status, 'ok');
	const onlyFigma = info.diff.props.filter((p) => p.status === 'nur-figma').map((p) => p.figma);
	assert.ok(onlyFigma.includes('Leading Icon') && onlyFigma.includes('Trailing Icon'));
	const state = (/** @type {string} */ label) =>
		info.diff.states.find((s) => s.label === label).status;
	assert.equal(state('Hover'), 'ok');
	assert.equal(state('Focus'), 'nur-code');
	assert.equal(state('Active'), 'nur-code');
	assert.equal(state('Loading'), 'weder');
	// Jede der 9 Figma-Varianten lässt sich auf Code-Werte abbilden.
	assert.equal(info.diff.variants.length, 9);
	assert.ok(info.diff.variants.every((v) => v.code));
	assert.deepEqual(
		info.diff.variants.find((v) => v.name.includes('Premium') && v.name.includes('Hover')).code,
		{ values: { variant: 'zplus' }, state: 'hover' }
	);
	assert.throws(
		() => api.figma('accordion'),
		(e) => e.code === 'ERR_NO_FIGMA'
	);
});

test('Anatomie: Deklarationen kommen aus dem Pattern-CSS', () => {
	const a = api.component('button').anatomy;
	assert.deepEqual(
		a.parts.map((p) => p.label),
		['Fläche', 'Beschriftung']
	);
	const flaeche = a.parts[0].declarations;
	assert.deepEqual(
		flaeche.find((d) => d.prop === 'background-color'),
		{ prop: 'background-color', value: 'var(--z-ds-color-background-10)', token: true }
	);
	const acc = api.component('accordion').anatomy;
	assert.deepEqual(acc.values, { offen: true });
	assert.equal(acc.parts.length, 4);
	assert.ok(
		acc.parts.every((p) => p.declarations.length > 0),
		'jedes Bauteil hat mindestens eine Deklaration'
	);
});

test('Redaktion im Frontmatter überschreibt die Definition, Text bleibt getrennt', () => {
	const e = COMPONENTS.get('button');
	assert.equal(e.def.status, 'ready');
	assert.match(e.def.summary, /^Löst eine Aktion aus/);
	assert.equal(e.def.a11y[0].topic, 'Rolle');
	assert.doesNotMatch(e.md, /^---/, 'Frontmatter gehört nicht in den Redaktionstext');
	assert.match(e.md, /^## Wann verwenden/);
});

test('Leitfäden: geladen, gesucht, im Manifest', () => {
	assert.equal(api.docs('a11y-basics').title, 'Accessibility Basics');
	assert.ok(api.search('barrieren').some((r) => r.kind === 'doc' && r.name === 'a11y-basics'));
	assert.throws(
		() => api.docs('a11y'),
		(e) => e.code === 'ERR_UNKNOWN_DOC'
	);
});

test('Zustand über Klasse (Text-Button aktiv) und zwei Figma-Achsen', () => {
	const tb = COMPONENTS.get('text-button').def;
	assert.match(instantiateState(tb, 'aktiv'), /class="z-text-button z-text-button--active"/);
	const v = api
		.figma('text-button')
		.diff.variants.find((x) => x.name === 'State=Hover, Size=Large, Weight=Bold');
	assert.deepEqual(v.code, { values: { size: 'large', weight: 'bold' }, state: 'hover' });
	const size = api.figma('text-button').diff.props.find((p) => p.code === 'size');
	assert.equal(
		size.options.find((o) => o.code === 'slim').status,
		'fehlt',
		'Slim gibt es nur im Code'
	);
});

test('Topic: Regeln greifen bei falschem Element und fehlendem rel', () => {
	const rules = api
		.check('<span class="z-topic">A</span><a class="z-topic" href="/x">B</a>')
		.findings.map((f) => f.rule);
	assert.deepEqual(rules, ['topic/link', 'topic/rel']);
});

test('Keine Fehlalarme: Klasse im Link, Label mit Feld, Button außerhalb eines Formulars', () => {
	const html = [
		'<a href="/abo"><span class="z-button z-button--primary">Abo</span></a>',
		'<label class="z-text-button" for="x">Merken</label><input id="x" type="checkbox">',
		'<div><button class="z-text-button">Teilen</button></div>'
	].join('\n');
	assert.deepEqual(api.check(html).findings, []);
	assert.equal(
		api.check('<span class="z-text-button">Nur Optik</span>').findings[0].rule,
		'text-button/element'
	);
});

test('Icons: aus @zeitonline/icons, Markup wie auf zeit.de, Sprite ohne doppelte ids', () => {
	const all = api.listIcons();
	assert.equal(all.length, 95);
	assert.equal(
		api.icon('bookmark').markup,
		'<svg class="svg-symbol z-icon z-icon-stroke" aria-hidden="true"><use href="#svg-bookmark"></use></svg>'
	);
	assert.match(
		api.icon('close', { label: 'Schließen' }).markup,
		/role="img" aria-label="Schließen"/
	);
	assert.deepEqual(api.icon('sudoku').alternatives, ['games/120']);
	assert.throws(
		() => api.icon('bookmar'),
		(e) => e.code === 'ERR_UNKNOWN_ICON' && e.suggestions[0].name === 'bookmark'
	);
	const sprite = api.iconSprite();
	const ids = [...sprite.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]);
	assert.equal(new Set(ids).size, ids.length);
	assert.doesNotMatch(
		sprite.match(/<symbol id="svg-bookmark"[\s\S]*?<\/symbol>/)[0],
		/stroke=/,
		'Linienfarbe kommt per CSS'
	);
});

test('Icon-Regel: schmückend oder benannt — und wie auf zeit.de keine Befunde', () => {
	assert.equal(
		api.check('<svg class="svg-symbol z-icon z-icon-stroke"><use href="#svg-x"></use></svg>')
			.findings[0].rule,
		'icon/a11y'
	);
	assert.deepEqual(
		api.check(
			'<svg class="z-icon" aria-hidden="true"></svg><svg class="z-icon-stroke" role="img" aria-label="Suche"></svg>'
		).findings,
		[]
	);
});

test('check meldet feste Werte im eigenen CSS als Warnung — mit passendem Token', () => {
	const html = [
		'<style>',
		'  .kachel { color: #252525; padding: 13px 1rem; border-radius: 7px; }',
		'  .pille { border-radius: 999px; margin: 0 auto; gap: var(--z-ds-space-16, 16px); }',
		'  .eigen { --kachel-farbe: #123456; }',
		'</style>',
		'<p style="background: rgb(255, 255, 255)">Text</p>'
	].join('\n');
	const { ok, findings } = api.check(html);
	assert.equal(ok, true, 'feste Werte sind Warnungen, keine Fehler');
	assert.deepEqual(
		findings.map((f) => [f.rule, f.line]),
		[
			['style/fixed-color', 2],
			['style/fixed-spacing', 2],
			['style/fixed-spacing', 2],
			['style/fixed-radius', 2],
			['style/fixed-color', 6]
		]
	);
	assert.match(findings[0].suggestion ?? '', /--z-ds-color-text-100/);
	assert.match(findings[1].suggestion ?? '', /Nicht auf der Skala.*--z-ds-space-12/);
	assert.match(findings[2].suggestion ?? '', /Gleicher Wert.*--z-ds-space-16/);
	assert.match(findings[4].suggestion ?? '', /--z-ds-color-background-0/);
});

test('guide nennt jede Komponente und jeden Leitfaden, skill verweist nur darauf', () => {
	const guide = api.guide({ run: 'npx zds' });
	for (const c of api.listComponents()) assert.ok(guide.includes(`\`${c.slug}\``), c.slug);
	for (const d of api.listDocs()) assert.ok(guide.includes(`\`${d.slug}\``), d.slug);
	assert.match(guide, /npx zds check/);
	const skill = api.skill({ run: 'npx zds' });
	assert.match(skill, /^---\nname: zds\ndescription: /);
	assert.match(skill, /npx zds guide/);
	assert.ok(skill.length < 1200, 'der Skill bleibt ein Verweis, keine zweite Anleitung');
});

test('Auftrag zum Einrichten nennt nur Befehle und Werkzeuge, die es gibt', () => {
	const prompt = api.setupPrompt();
	const known = api.manifest().commands.map((c) => c.name);
	for (const [, cmd] of prompt.matchAll(/(?:npx zds|npm run zds --) ([a-z]+)/g))
		assert.ok(known.includes(cmd), `zds ${cmd} gibt es nicht`);
	for (const [tool] of prompt.matchAll(/zds_[a-z]+/g))
		assert.ok(['zds_search', 'zds_component', 'zds_check'].includes(tool), tool);
	assert.match(prompt, /Brandhub[^.]*kennst du noch nicht/);
});
