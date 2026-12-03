import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as api from '../src/core/api.js';
import { forcedStatesCss, topLevelRules } from '../src/core/forced-states.js';
import { examples, instantiate, instantiateState, matrix } from '../src/core/instantiate.js';
import { COMPONENTS, ROOT, TEMPLATES } from '../src/core/registry.js';
import { DEFAULT_DETAIL, DETAILS, GLOBAL_OPTIONS } from '../src/cli/commands.js';
import { editorialSections, MAINTENANCE, SECTION_TITLES } from '../src/core/markdown.js';

const button = COMPONENTS.get('button').def;
const accordion = COMPONENTS.get('accordion').def;

test('Registry findet jede Komponente über ihren Ordner', () => {
	// Keine feste Liste: Eine neue Komponente (npm run new) soll keinen Test brechen.
	const slugs = [...COMPONENTS.keys()];
	for (const slug of ['accordion', 'button', 'icon', 'toast-message', 'text-button', 'topic'])
		assert.ok(slugs.includes(slug), `${slug} fehlt`);
	assert.deepEqual(slugs, [...slugs].sort(), 'alphabetisch nach Ordner');
	for (const name of ['faq', 'ressort', 'newsletter-form', 'order-form'])
		assert.ok(TEMPLATES.has(name), `Vorlage ${name} fehlt`);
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
	const open = instantiate(accordion, { open: true });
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
		['default', 'hover', 'focus', 'disabled', 'active']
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
			// Entwürfe ohne Figma-Vorlage melden sich absichtlich immer (zds/proposal).
			const findings = api.check(ex.html).findings.filter((f) => f.rule !== 'zds/proposal');
			assert.equal(findings.length, 0, `${def.slug}/${ex.title}: ${JSON.stringify(findings)}`);
		}
	// Vorlagen tragen absichtlich auffällige Platzhalter ([TITEL 1]); nur diese Warnung ist erlaubt.
	for (const t of api.listTemplates()) {
		const rest = api
			.check(api.template(t.name).html)
			.findings.filter((f) => !['zds/placeholder-text', 'zds/proposal'].includes(f.rule));
		assert.equal(rest.length, 0, `${t.name}: ${JSON.stringify(rest)}`);
	}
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
		// Im Formular meldet die strengere Regel aus grammar.js, nicht button/one-primary.
		'form/one-primary',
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
	const a = api.component('button', { detail: 'full' }).anatomy;
	assert.deepEqual(
		a.parts.map((p) => p.label),
		['Fläche', 'Beschriftung']
	);
	const flaeche = a.parts[0].declarations;
	assert.deepEqual(
		flaeche.find((d) => d.prop === 'background-color'),
		{ prop: 'background-color', value: 'var(--z-ds-color-background-10)', token: true }
	);
	const acc = api.component('accordion', { detail: 'full' }).anatomy;
	assert.deepEqual(acc.values, { open: true });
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
	assert.match(e.md, /^## (Steckbrief|Wann verwenden)\n/);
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
	assert.match(instantiateState(tb, 'active'), /class="z-text-button z-text-button--active"/);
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
			['style/token-fallback', 3],
			['style/fixed-color', 6]
		]
	);
	assert.match(findings[0].suggestion ?? '', /--z-ds-color-text-100/);
	assert.match(findings[1].suggestion ?? '', /Nicht auf der Skala.*--z-ds-space-12/);
	assert.match(findings[2].suggestion ?? '', /Gleicher Wert.*--z-ds-space-16/);
	assert.match(findings[5].suggestion ?? '', /--z-ds-color-background-0/);
});

test('guide nennt jede Komponente und jeden Leitfaden, skill verweist nur darauf', () => {
	// Namen stehen an einer Stelle: im Kurzverzeichnis (index). Der Kern verweist darauf; mit
	// Verzeichnis (--detail full) eine Zeile je Baustein.
	const guide = api.guide({ run: 'npx zds' });
	const full = api.guide({ run: 'npx zds', directory: true });
	const index = api.index({ run: 'npx zds' });
	for (const c of api.listComponents()) {
		assert.equal(full.includes(`- \`${c.slug}\``), c.status !== 'test', c.slug);
		assert.equal(index.includes(`- \`${c.slug}\``), c.status !== 'test', c.slug);
	}
	for (const t of api.listTemplates()) assert.ok(index.includes(`\`${t.name}\``), t.name);
	assert.match(guide, /Kurzverzeichnis der AGENTS\.md \(`npx zds index`\)/);
	assert.ok(!guide.includes('`toast-message`'), 'keine zweite Namensliste im Kern');
	// Lange Reihen (Accessibility) reißt die Anleitung seit 30.11. nur an und verweist auf docs --list.
	for (const d of api.listDocs().filter((x) => !x.slug.startsWith('a11y-')))
		assert.ok(guide.includes(`\`${d.slug}\``), d.slug);
	assert.match(guide, /`a11y-basics` und \d+ weitere \(`docs --list`\)/);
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

test('Redaktion: jede Komponente sagt, wann sie passt, und hat keine Platzhalter', () => {
	for (const c of api.listComponents()) {
		const md = /** @type {string} */ (COMPONENTS.get(c.slug)?.md);
		assert.match(md, /^## Wann verwenden$/m, `${c.slug}: „Wann verwenden“ fehlt`);
		assert.match(md, /^## Wann nicht$/m, `${c.slug}: „Wann nicht“ fehlt`);
		assert.doesNotMatch(
			`${c.summary} ${md}`,
			/hier in einem Satz|Hier (beschreiben|aufzählen|sagen)/,
			`${c.slug}: Platzhalter aus der Vorlage`
		);
	}
});

test('Redaktion: nur feste Überschriften, Verweise zeigen auf echte Komponenten', () => {
	for (const [slug, { md }] of COMPONENTS) {
		for (const [, title] of md.matchAll(/^## (.+)$/gm))
			assert.ok(
				SECTION_TITLES.includes(title.trim()),
				`${slug}: Überschrift „${title}“ ist nicht vorgesehen (erlaubt: ${SECTION_TITLES.join(', ')})`
			);
		for (const [link, target] of md.matchAll(/\[[^\]]+\]\(([a-z0-9-]+)\)/g))
			assert.ok(COMPONENTS.has(target), `${slug}: ${link} zeigt auf keine Komponente`);
	}
});

test('Redaktion: „Wann nicht“ in der Form „Situation: was stattdessen gilt“', (t) => {
	// Ob hinter dem Doppelpunkt wirklich eine Alternative steht, prüft die Redaktion. Der Test
	// meldet Punkte ohne diese Form als Hinweis; als Fehler gilt nur die Box, das Vorzeigebeispiel.
	for (const [slug, { md }] of COMPONENTS) {
		const section = editorialSections(md).decide.find((s) => s.title === 'Wann nicht');
		for (const line of section?.text.split('\n') ?? [])
			if (line.startsWith('- ') && !line.includes(': ')) {
				assert.notEqual(slug, 'box', `box: „${line}“ nennt nicht, was stattdessen gilt`);
				t.diagnostic(`${slug}: „Wann nicht“ ohne Alternative: ${line.slice(2)}`);
			}
	}
});

test('Agenten-Fassung: erst entscheiden, dann bauen; Pflege-Wissen nie, in keiner Stufe', () => {
	for (const slug of COMPONENTS.keys())
		for (const detail of DETAILS) {
			const md = api.componentDoc(slug, { detail });
			const json = JSON.stringify(api.component(slug, { detail }));
			assert.ok(
				// Einbinden: in full als Abschnitt, sonst als eine Zeile (R6).
				md.indexOf('## Wann verwenden') < md.search(/^(## )?Einbinden/m),
				`${slug}/${detail}: Entscheidung steht nicht vor dem Code`
			);
			for (const title of MAINTENANCE) {
				// Auch kein Verweis darauf: Assistenten können den Abschnitt nicht nachlesen.
				assert.ok(!md.includes(title), `${slug}/${detail}: „${title}“ im Text`);
				assert.ok(!json.includes(title), `${slug}/${detail}: „${title}“ im JSON`);
			}
			assert.doesNotMatch(md, /\]\([a-z0-9-]+\)/, `${slug}/${detail}: Link statt Slug`);
		}
	assert.match(api.componentHistory('box'), /Stylesheet/);
});

test('Stufen: compact ist überall die Vorgabe und enthält, was die Anleitung verspricht', () => {
	assert.equal(DEFAULT_DETAIL, 'compact');
	assert.equal(GLOBAL_OPTIONS.find((o) => o.flag === '--detail')?.default, DEFAULT_DETAIL);
	assert.equal(api.componentDoc('box'), api.componentDoc('box', { detail: 'compact' }));
	const compact = api.componentDoc('box');
	for (const title of ['Beispiele', 'Regeln', 'Barrierefreiheit', 'Häufige Fragen'])
		assert.match(compact, new RegExp(`^## ${title}$`, 'm'), `compact ohne ${title}`);
	assert.doesNotMatch(compact, /^## (Tokens|Anatomie|Herkunft)$/m);
	// Das Beispiel, das die Regel box/close-label zeigt, fehlt nicht.
	assert.match(compact, /z-box__close-button" type="button" aria-label=/);
	assert.match(compact, /Nicht in dieser Fassung: .*--detail full/);
	assert.match(
		api.componentDoc('box', { detail: 'brief' }),
		/^Nicht in dieser Fassung: .*--detail full/m
	);
	assert.match(api.componentDoc('box', { detail: 'full' }), /^## Tokens$/m);
	assert.match(api.guide(), /--detail full` ergänzt Tokens, Anatomie und Herkunft/);
});

test('Erklärseite „Aufbau der Komponenten-Doku“ zeigt die echte Datei und die echte Ausgabe', () => {
	const page = readFileSync(
		fileURLToPath(new URL('../src/docs/aufbau-der-komponenten-doku.md', import.meta.url)),
		'utf8'
	);
	const blocks = [...page.matchAll(/^```markdown\n([\s\S]*?)^```$/gm)].map((m) => m[1]);
	const boxFile = readFileSync(
		fileURLToPath(new URL('../src/components/box/box.md', import.meta.url)),
		'utf8'
	);
	assert.equal(blocks[0], boxFile, 'Beispiel box.md weicht von der echten Datei ab');
	// Die gekürzte Ausgabe auf der Seite: jede Zeile kommt vor, in derselben Reihenfolge.
	const output = api.componentDoc('box').split('\n');
	let at = -1;
	for (const line of blocks[1].split('\n'))
		if (line.trim() && !line.includes('…')) {
			const found = output.indexOf(line, at + 1);
			assert.ok(found > at, `Ausgabe für Assistenten enthält nicht (an dieser Stelle): ${line}`);
			at = found;
		}
});

test('Pflichtteile: errechnet aus den Varianten, fehlender Teil ist ein Fehler', () => {
	const rule = COMPONENTS.get('accordion').def.rules.find((r) => r.id === 'accordion/missing-part');
	assert.ok(rule, 'Accordion hat die Regel');
	assert.match(rule.text, /\.z-accordion__content/);
	const full = api.check(api.render('accordion'));
	assert.ok(!full.findings.some((f) => f.rule === 'accordion/missing-part'));
	const broken = api.render('accordion').replace(/class="z-accordion__content"/, 'class="inhalt"');
	assert.ok(api.check(broken).findings.some((f) => f.rule === 'accordion/missing-part'));
	// Optional ist, was eine Eigenschaft abschalten kann (Icon der Toast Message).
	const parts = api.component('toast-message', { detail: 'full' }).anatomy.parts;
	assert.equal(parts.find((p) => p.selector === '.z-notification__icon').required, false);
	assert.equal(parts.find((p) => p.selector === '.z-notification__message').required, true);
});

test('Eigenes CSS platziert Komponenten, gestaltet sie aber nicht um', () => {
	const rule = (html) =>
		api.check(html).findings.filter((f) => f.rule === 'style/restyle-component');
	const button = api.render('button');
	assert.equal(rule(`<style>.z-button { margin-top: 0; width: 100%; }</style>${button}`).length, 0);
	assert.equal(rule(`<style>.z-button { border-radius: 0; }</style>${button}`).length, 1);
	assert.equal(rule(`<style>.liste .z-button { color: red; }</style>`).length, 1);
	assert.equal(
		rule(button.replace('class="z-button', 'style="padding: 0" class="z-button')).length,
		1
	);
	assert.equal(rule('<style>.eigen { border-radius: 0; }</style>').length, 0);
});

test('Erfundene z-Klassen fallen auf, bekannte nicht', () => {
	const unknown = (html) => api.check(html).findings.filter((f) => f.rule === 'zds/unknown-class');
	assert.equal(unknown('<div class="z-card-pro"></div>').length, 1);
	assert.equal(unknown(api.render('toast-message')).length, 0);
});

test('Andere Namen: Suche und Fehlermeldung führen zur Komponente; Test-Komponenten fehlen', () => {
	assert.equal(api.search('toast')[0].name, 'toast-message');
	assert.throws(
		() => api.component('snackbar'),
		(e) => e.code === 'ERR_UNKNOWN_COMPONENT' && e.suggestions[0].name === 'toast-message'
	);
	// Früherer Name im Paket: führt zur umbenannten Komponente.
	assert.throws(
		() => api.component('notification'),
		(e) => e.code === 'ERR_UNKNOWN_COMPONENT' && e.suggestions[0].name === 'toast-message'
	);
	assert.ok(!api.search('card').some((r) => r.kind === 'component' && r.name === 'card'));
	assert.ok(!api.index().includes('`card`'));
});

test('Kurzverzeichnis ersetzt den eigenen Block und lässt den Rest der AGENTS.md stehen', () => {
	const first = api.index({ existing: '# Projekt\n\nEigene Regeln.\n' });
	assert.match(first, /^# Projekt\n\nEigene Regeln\.\n\n<!-- zds:start/);
	const again = api.index({ existing: first.replace('Komponenten:', 'Alt:') });
	assert.equal(again, first, 'ein zweiter Lauf ersetzt nur den Block');
	assert.match(api.index(), /npx zds guide/);
});

test('Hook: einmal eintragen, andere Einstellungen bleiben; Prüfung nur für lesbare Dateien', () => {
	const settings = { permissions: { allow: ['Bash(ls)'] } };
	const once = api.hook({ settings });
	assert.equal(once.changed, true);
	assert.deepEqual(once.settings.permissions, settings.permissions);
	assert.equal(once.settings.hooks.PostToolUse[0].hooks[0].command, 'npx zds check --hook');
	assert.equal(api.hook({ settings: once.settings }).changed, false);
	const input = (file) => JSON.stringify({ tool_input: { file_path: file } });
	assert.equal(
		api.hookCheck(input('notes.md'), () => ''),
		null
	);
	assert.equal(
		api.hookCheck('kein json', () => ''),
		null
	);
	const result = api.hookCheck(input('page.html'), () => '<div class="z-card-pro"></div>');
	assert.ok(result?.findings.some((f) => f.rule === 'zds/unknown-class'));
});

test('Ebenen: Templates nutzen nur Komponenten, die sie nennen, und bestehen die Prüfung', () => {
	const owner = new Map([...COMPONENTS.values()].flatMap(({ def }) => [[def.root, def.slug]]));
	for (const t of TEMPLATES.values()) {
		// Vorlagen mit Zuständen (Vertrag v2): alle Zustände zusammen, die Bestätigung nutzt eigene Bausteine.
		const html = (t.contract?.states ?? [undefined])
			.map((state) => api.template(t.name, { state }).html)
			.join('\n');
		for (const [, cls] of html.matchAll(/class="([^"]*)"/g))
			for (const c of cls.split(/\s+/))
				if (owner.has(c)) assert.ok(t.uses.includes(owner.get(c)), `${t.name} nutzt ${c}`);
		// Und umgekehrt: Was die Liste nennt, steckt auch drin (wie componentsUsed bei Astryx).
		for (const slug of t.uses) {
			const root = COMPONENTS.get(slug)?.def.root;
			assert.ok(
				root && new RegExp(`class="[^"]*\\b${root}\\b`).test(html),
				`${t.name} nennt ${slug}, nutzt es aber nicht`
			);
		}
		assert.ok(api.check(api.template(t.name).html).ok, `${t.name} besteht zds check`);
	}
});

test('Vorauswahl (suggest): nur aus dem Katalog, ehrlich „keine“, Test-Komponenten nie', () => {
	const toast = api.suggest('Meldung nach dem Speichern, die von selbst verschwindet');
	assert.equal(toast.candidates[0].slug, 'toast-message');
	assert.notEqual(toast.result, 'keine');
	assert.ok(toast.candidates.length <= 3);
	const known = new Set([...COMPONENTS.keys(), ...TEMPLATES.keys()]);
	for (const c of toast.candidates) assert.ok(known.has(c.slug), `${c.slug} steht im Katalog`);
	// Was es nicht gibt, wird nicht passend gemacht.
	const none = api.suggest('Tabs mit Reitern zum Umschalten');
	assert.equal(none.result, 'keine');
	assert.deepEqual(none.candidates, []);
	assert.match(none.next, /Lücke/);
	// Test-Komponenten sind keine Lösung, auch wenn der Name passt.
	assert.ok(!api.suggest('Link kopieren').candidates.some((c) => c.slug === 'copy-link'));
	assert.equal(api.suggest('Anzahl erhöhen und verringern').candidates[0].slug, 'stepper');
	assert.throws(
		() => api.suggest(' '),
		(e) => e.code === 'ERR_NO_INPUT'
	);
});

test('Vorauswahl: fester Satz von Anfragen (Tippfehler, Wortteile, bekannte Lücken)', () => {
	// [Anfrage, erwarteter erster Kandidat oder „keine“, Komponente mit dem Lücken-Satz]
	const cases = [
		['Meldung nach dem Speichern', 'toast-message'],
		['Akordeon', 'accordion'],
		// Ein fertiger Block schlägt die einzelne Komponente, wenn er die Aufgabe ganz abdeckt.
		['aufklappbarer Bereich Häufige Fragen', 'faq'],
		['Häkchen', 'checkbox'],
		['Suchfeld', 'input'],
		['E-Mail-Feld', 'input'],
		['Schalter an aus', 'toggle'],
		['Dialog mit Rückfrage', 'modal'],
		['Schlagwort', 'topic'],
		['Plus und Minus für die Anzahl', 'stepper'],
		// Mehrteiliger anderer Name trifft, auch wenn seine Wörter einzeln Füllwörter sind (Runde 10).
		['„Mehr zum Thema: Gucci“ mit drei weiteren Artikeln', 'topicbox'],
		// Zahlwörter allein lösen keine Lücke aus (früher: „drei“ traf den Video-Satz im Grid).
		['drei weitere Artikel', 'keine'],
		// Personen (Runde 12): früher führte das zuerst zum Eingabefeld.
		['Moderatoren mit Bild, Name und Funktion', 'teaser'],
		['für', 'keine'],
		['Karussell', 'carousel'],
		// Seit 29.11. gibt es das Auswahlfeld als Entwurf.
		['Dropdown', 'select'],
		['Tabs', 'keine', 'accordion'],
		['Fortschrittsanzeige', 'keine', 'stepper'],
		['Schritte im Bestellprozess', 'keine', 'stepper']
	];
	for (const [query, expected, gapSource] of cases) {
		const r = api.suggest(query);
		const got = r.result === 'keine' ? 'keine' : r.candidates[0]?.slug;
		assert.equal(got, expected, `„${query}“`);
		if (gapSource)
			assert.ok(
				r.knownGaps.some((g) => g.source === gapSource),
				`„${query}“: Lücken-Satz aus ${gapSource}`
			);
	}
	// Wer mehr Wörter abdeckt, steht vorn; ein Tippfehler im Namen ist so gut wie der Name.
	assert.equal(api.suggest('Akordeon').result, 'eindeutig');
	// Ein klarer Treffer kommt ohne Mitläufer; ein schwacher einzelner heißt „unsicher“.
	assert.equal(api.suggest('Häkchen').candidates.length, 1);
	for (const q of ['Plus und Minus für die Anzahl', 'Seitenblättern unten', 'Schalter an aus']) {
		const r = api.suggest(q);
		assert.equal(
			r.result === 'mehrere',
			r.candidates.length > 1,
			`„${q}“: mehrere ⇔ mehr als einer`
		);
	}
	// „Anmeldung“ ist keine „Meldung“.
	assert.ok(
		!api.suggest('Newsletter-Anmeldung').candidates.some((c) => c.slug === 'toast-message')
	);
});

test('Tokens mit Ebene und Zweck: Rollen vor Grundfarben', () => {
	const all = api.tokens();
	assert.ok(all.length > 50);
	assert.ok(all.every((t) => t.purpose && (t.tier === 'rolle' || t.tier === 'palette')));
	assert.ok(
		all.filter((t) => t.tier === 'palette').every((t) => t.name.includes('color-general-'))
	);
	assert.ok(api.tokens({ purpose: 'Abstand' }).every((t) => t.name.startsWith('--z-ds-space-')));
});

test('Agenten: Prüfer und Co-Designer, beide ohne Schreibrechte', () => {
	const list = api.agents({ run: 'npx zds' });
	assert.deepEqual(
		list.map((a) => a.name),
		['zds-pruefer', 'zds-co-designer']
	);
	for (const a of list) {
		assert.doesNotMatch(a.tools, /Edit|Write/, `${a.name} darf nichts schreiben`);
		assert.match(a.content, /^---\nname: /);
		assert.match(a.body, /ungeprüft/);
	}
	const co = list.find((a) => a.name === 'zds-co-designer');
	assert.match(co.body, /npx zds suggest/);
	assert.match(co.body, /entscheidest nie/);
});

test('Lücke festhalten: Eintrag mit den nächsten Kandidaten', () => {
	const g = api.gapEntry('Bildstrecke zum Wischen', { context: 'Startseite', date: '2026-11-27' });
	assert.match(g.markdown, /^## Bildstrecke zum Wischen/);
	assert.match(g.markdown, /2026-11-27/);
	assert.match(g.markdown, /Entscheidung: offen/);
	assert.throws(
		() => api.gapEntry(''),
		(e) => e.code === 'ERR_NO_INPUT'
	);
});

test('Prüfregeln nach outtrue: nachgebaut, Icon ohne Namen, !important, Ausnahme nur mit Grund, CSS', () => {
	const rules = (/** @type {string} */ html) => api.check(html).findings.map((f) => f.rule);
	assert.ok(rules('<button>Speichern</button>').includes('zds/rebuilt-element'));
	assert.ok(rules('<input type="checkbox">').includes('zds/rebuilt-element'));
	// Kontaktformular vom 02.12.2026: nacktes mehrzeiliges Feld und Beispiel im fremden Feld.
	for (const raw of ['<textarea></textarea>', '<select></select>', '<input type="radio">'])
		assert.ok(rules(raw).includes('zds/rebuilt-element'), raw);
	for (const slug of ['textarea', 'select', 'radio'])
		assert.ok(!rules(api.render(slug)).includes('zds/rebuilt-element'), slug);
	assert.ok(rules(api.render('input', { label: 'Betreff' })).includes('zds/default-text'));
	assert.ok(!rules(api.render('input')).includes('zds/default-text'));
	assert.ok(
		rules('<button class="z-button"><svg aria-hidden="true"></svg></button>').includes(
			'zds/icon-button-label'
		)
	);
	assert.ok(
		!rules(
			'<button class="z-button" aria-label="Teilen"><svg aria-hidden="true"></svg></button>'
		).includes('zds/icon-button-label')
	);
	assert.ok(rules('<p style="margin: 0 !important">x</p>').includes('style/important'));
	// Ausnahme gilt nur mit Grund.
	assert.ok(
		!rules(
			'<button>X</button><!-- zds-ignore zds/rebuilt-element – Altformular bleibt so -->'
		).includes('zds/rebuilt-element')
	);
	assert.ok(
		rules('<button>X</button><!-- zds-ignore zds/rebuilt-element -->').includes(
			'zds/rebuilt-element'
		)
	);
	// Reines CSS wird wie ein <style>-Block geprüft.
	assert.ok(rules('.z-button { background: red; }').includes('style/restyle-component'));
	// Nachgebaute Bedienelemente und Links ohne Ziel; ein Anker ohne href ist in Ordnung.
	assert.ok(rules('<div role="button">Speichern</div>').includes('zds/fake-control'));
	assert.ok(rules('<span onclick="go()">Weiter</span>').includes('zds/fake-control'));
	assert.ok(rules('<a href="#">Weiter</a>').includes('zds/fake-control'));
	assert.ok(!rules('<a id="oben"></a><a href="/abo">Abo</a>').includes('zds/fake-control'));
	// Mit Dateiart: CSS bleibt CSS, auch mit < im Kommentar.
	assert.ok(
		api
			.check('/* a < b */ .z-button { background: red; }', { type: 'css' })
			.findings.some((f) => f.rule === 'style/restyle-component')
	);
});

test('Prüfung aus dem Agenten-Test: Bild ohne alt, erfundener Token, Schriftgröße, Sprite, falsch benannter Teil', () => {
	const rules = (/** @type {string} */ html, /** @type {any} */ opts) =>
		api.check(html, opts).findings.map((f) => f.rule);
	assert.ok(rules('<img src="a.jpg">').includes('zds/img-alt'));
	assert.ok(!rules('<img src="a.jpg" alt="">').includes('zds/img-alt'));
	const css = api.check(
		'.a { color: var(--z-ds-color-txt-100); font-size: 16px; color: #252525 }',
		{
			type: 'css'
		}
	);
	const unknown = css.findings.find((f) => f.rule === 'style/unknown-token');
	assert.match(unknown?.suggestion ?? '', /--z-ds-color-text-100/);
	assert.match(
		css.findings.find((f) => f.rule === 'style/fixed-font-size')?.suggestion ?? '',
		/--z-ds-fontsize-16/
	);
	// Textfarbe schlägt Text-Tokens vor, keine Flächen.
	assert.doesNotMatch(
		css.findings.find((f) => f.rule === 'style/fixed-color')?.suggestion ?? '',
		/background/
	);
	assert.ok(
		!rules(':root { --z-ds-eigen: 4px } .a { margin: var(--z-ds-eigen) }', {
			type: 'css'
		}).includes('style/unknown-token')
	);
	const page = '<html><body><svg><use href="#svg-bookmark"></use></svg></body></html>';
	assert.ok(rules(page).includes('zds/icon-sprite'));
	assert.ok(!rules('<svg><use href="#svg-bookmark"></use></svg>').includes('zds/icon-sprite'));
	const wrong = api.render('accordion').replace('z-accordion__button', 'z-accordion__trigger');
	const parts = api.check(wrong).findings.filter((f) => f.rule === 'accordion/missing-part');
	assert.equal(parts.length, 1, 'ein Befund je Komponente, nicht je fehlendem Teil');
	assert.match(parts[0].message, /falsch benannt: \.z-accordion__trigger/);
});

test('render nennt Texte, die auf der Vorgabe stehen geblieben sind', () => {
	const kept = api.keptDefaults('input', { label: 'E-Mail', type: 'email' });
	assert.ok(kept.some((k) => k.key === 'placeholder'));
	assert.ok(!kept.some((k) => k.key === 'label'));
});

test('Schalter-Werte sind streng: true oder false, sonst Fehler mit Vorschlag', () => {
	assert.match(api.render('toggle', { checked: 'true' }), /checked/);
	assert.throws(
		() => api.render('toggle', { checked: 'yes' }),
		(e) => e.code === 'ERR_INVALID_VALUE' && e.suggestions[0].name === 'true'
	);
});

test('Namen englisch: Eigenschaften, Werte und Zustände; kein Platzhalter bleibt leer', () => {
	// Häufige deutsche Bezeichner aus früheren Fassungen; sichtbare Texte und Labels bleiben deutsch.
	const GERMAN = new Set(
		'offen titel inhalt ebene kennung beschriftung platzhalter wert typ hinweis hinweistext fehler fehlertext variante aktion abbrechen unterzeile nachricht stil schliessen ruhe aktiv kopiert gefuellt fokus erfolg warnung rahmen betont unten oben zu auf an gross kleiner erste mitte seite weiter gemerkt aktuell jahrgang anriss autor bildtext standard'.split(
			' '
		)
	);
	for (const { def } of COMPONENTS.values()) {
		const names = [
			...Object.keys(def.props),
			...Object.values(def.props).flatMap((p) => (p.type === 'enum' ? Object.keys(p.options) : [])),
			...Object.keys(def.states)
		];
		for (const n of names)
			assert.ok(!GERMAN.has(n.toLowerCase()), `${def.slug}: „${n}“ ist deutsch, bitte englisch`);
		for (const ex of examples(def))
			assert.doesNotMatch(ex.html, /\{[A-Za-z]\w*\}/, `${def.slug}/${ex.title}: Platzhalter leer`);
	}
});

test('Icon-Sprite: jede id nur einmal, jeder Verweis hat ein Ziel', () => {
	const sprite = api.iconSprite();
	const ids = [...sprite.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
	assert.equal(new Set(ids).size, ids.length);
	const refs = [...sprite.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)].map((m) => m[1] ?? m[2]);
	assert.ok(refs.every((r) => ids.includes(r)));
	assert.ok(api.check(`<html lang="de"><body>${sprite}</body></html>`).ok);
});

test('Sprite nur mit den gebrauchten Icons; offene Behälter werden gemeldet', () => {
	const small = api.iconSprite({ names: ['bookmark', 'svg-comment'] });
	assert.equal((small.match(/<symbol/g) ?? []).length, 2);
	assert.ok(small.length < 2000);
	assert.throws(
		() => api.iconSprite({ names: ['bookmrk'] }),
		(e) => e.code === 'ERR_UNKNOWN_ICON' && e.suggestions[0].name === 'bookmark'
	);
	const cut = `<html><body>${small.slice(0, 300)}<main><p>Text</p></main></body></html>`;
	assert.ok(api.check(cut).findings.some((f) => f.rule === 'zds/unclosed'));
	const page = '<html><body><svg><use href="#svg-bookmark"></use></svg></body></html>';
	assert.match(
		api.check(page).findings.find((f) => f.rule === 'zds/icon-sprite')?.suggestion ?? '',
		/--sprite bookmark/
	);
});

test('Regeln nach outtrue, Runde 2: Varianten-Konflikt, Dunkelmodus-Override, eigenes Overlay', () => {
	const rules = (/** @type {string} */ html, /** @type {any} */ opts) =>
		api.check(html, opts).findings.map((f) => f.rule);
	assert.ok(
		rules(
			'<button type="button" class="z-button z-button--primary z-button--zplus">x</button>'
		).includes('zds/variant-conflict')
	);
	// Printbox trägt die Klasse von „standard“ mit: kein Widerspruch.
	assert.ok(!rules(api.render('teaser', { layout: 'printbox' })).includes('zds/variant-conflict'));
	const css =
		'@media (prefers-color-scheme: dark) { .box { color: #fff } } .layer { position: fixed; inset: 0 }';
	const found = rules(css, { type: 'css' });
	assert.ok(found.includes('style/theme-override'));
	assert.ok(found.includes('style/overlay-rebuilt'));
	assert.ok(
		!rules('.bar { position: fixed; bottom: 0; left: 0 }', { type: 'css' }).includes(
			'style/overlay-rebuilt'
		)
	);
});

test('Layout-Ebene: Page, Page Header, Section, Grid, nest und die Ressort-Vorlage', () => {
	const section = api.render('section', { title: 'Themen', headingId: 'themen' });
	assert.match(section, /aria-labelledby="themen"/);
	assert.match(section, /<h2 class="z-section__title" id="themen">Themen<\/h2>/);
	assert.doesNotMatch(api.render('section', { headed: false }), /aria-labelledby|z-section__head/);
	const filled = api.nest(api.render('grid', { columns: 'auto' }), [api.render('topic')]);
	assert.match(filled, /<div class="z-grid z-grid--auto">\n\t<a class="z-topic"/);
	assert.throws(
		() => api.nest('<div></div>', 'x'),
		(e) => e.code === 'ERR_NO_SLOT'
	);
	const page = api.template('ressort').html;
	assert.ok(api.check(page).ok, 'Ressort-Vorlage besteht die Prüfung');
	assert.equal((page.match(/<main/g) ?? []).length, 1);
	assert.equal((page.match(/<h1/g) ?? []).length, 1);
	// Layout-Grundwerte sind Tokens; eigene Raster werden gemeldet.
	assert.ok(api.tokens({ purpose: 'Layout' }).some((t) => t.name === '--z-ds-content-width'));
	const rules = (/** @type {string} */ css) =>
		api.check(css, { type: 'css' }).findings.map((f) => f.rule);
	assert.ok(rules('.page { max-width: 48rem; margin: 0 auto }').includes('style/own-layout'));
	assert.ok(rules('.g { grid-template-columns: 1fr 1fr }').includes('style/own-layout'));
	assert.ok(!rules('.x { max-width: 40rem }').includes('style/own-layout'));
	assert.ok(
		rules('.s { display: flex; flex-direction: column; gap: 1rem }').includes('style/own-layout')
	);
	assert.match(
		api.render('stack', { gap: 'small', stretch: true }),
		/z-stack z-stack--small z-stack--stretch/
	);
});

test('Agenten-Doku: Varianten als Änderung, Zustände mit Auslöser, Regeln mit Lösung, Zahlen geprüft', () => {
	const doc = api.componentDoc('input', { detail: 'compact' });
	assert.match(doc, /E-Mail \(`--set type=email`\): `<input \.z-input__field>` `type="email"`/);
	assert.match(doc, /\| Zustand \| Auslöser \| Umgesetzt \|/);
	assert.match(doc, /Lösung: Dem Feld eine id geben/);
	assert.match(api.componentDoc('accordion', { detail: 'brief' }), /Pflichtteile/);
	assert.match(api.componentDoc('toast-message'), /warning-contrast.*von Hand prüfen/);
	assert.throws(
		() => api.render('stepper', { value: 'fünf' }),
		(e) => e.code === 'ERR_INVALID_VALUE'
	);
	// Jede Regel nennt ihre Lösung (Krehel: jede Meldung sagt, was stattdessen gilt).
	for (const { def } of COMPONENTS.values())
		for (const r of def.rules) assert.ok(r.fix, `${r.id} hat eine Lösung`);
});

test('Ganze Seiten: tokens.css muss dabei sein; Platzhalter werden gemeldet', () => {
	const rules = (/** @type {string} */ html) => api.check(html).findings.map((f) => f.rule);
	const head = (/** @type {string} */ links) =>
		`<html><head>${links}</head><body><p>Text</p></body></html>`;
	assert.ok(
		rules(
			head('<link rel="stylesheet" href="@zeitonline/zds/dist/components/button/button.css">')
		).includes('zds/tokens-missing')
	);
	assert.ok(
		!rules(
			head(
				'<link rel="stylesheet" href="@zeitonline/zds/dist/tokens.css"><link rel="stylesheet" href="@zeitonline/zds/dist/zds.css">'
			)
		).includes('zds/tokens-missing')
	);
	assert.ok(rules('<h2>[Titel 1]</h2>').includes('zds/placeholder-text'));
	assert.match(api.componentDoc('button', { detail: 'compact' }), /dist\/tokens\.css/);
});

test('Blocks und Seiten-Vorlagen: Steckbrief vollständig, build liefert Startpunkt, Blocks und Lücken', () => {
	for (const t of api.listTemplates()) {
		const def = TEMPLATES.get(t.name);
		assert.ok(def?.kind, `${t.name}: Art (page oder block) ausdrücklich angeben`);
		assert.ok(t.keywords.length >= 3, `${t.name}: mindestens drei Schlüsselwörter`);
		// Wie die Bewertung bei Astryx: Die Beschreibung sagt Aufbau und Aufgabe, nicht nur den Namen.
		assert.ok(t.description.split(/\s+/).length >= 12, `${t.name}: Beschreibung zu knapp`);
	}
	const playbook = api.build('');
	assert.equal(playbook.type, 'playbook');
	assert.ok(playbook.rules.some((r) => /Vorlage/.test(r)));
	const kit = api.build(
		'Digitalabo bestellen, Anzahl mit Plus und Minus, Häkchen für die AGB, Häufige Fragen'
	);
	assert.equal(kit.start.name, 'subscription-order');
	assert.ok(kit.blocks.some((b) => b.name === 'order-form'));
	assert.ok(kit.blocks.some((b) => b.name === 'faq'));
	const settings = api.build('Einstellungen mit Schaltern, Tabs für Profil und Abo');
	assert.ok(
		settings.gaps.some((g) => /Tabs/.test(g.part)),
		'Tabs als Lücke'
	);
	const none = api.build('Wetterkarte mit Radarfilm');
	assert.equal(none.start.basis, 'fallback');
	assert.ok(none.hint);
	assert.deepEqual(none.ideas, [], 'ohne Vorlage keine Vorschläge');
	// Vorschläge: Ergänzungen der Start-Vorlage, die die Idee nicht nennt; Genanntes nicht doppelt.
	const article = api.build('Artikelseite mit Text, Zwischenüberschriften und Schlagwörtern');
	assert.equal(article.start.name, 'article');
	assert.ok(article.ideas.some((i) => i.slug === 'newsletter-signup'));
	assert.ok(!article.ideas.some((i) => i.slug === 'article' || i.slug === 'article-header'));
	assert.match(api.componentDoc('checkbox', { detail: 'brief' }), /In Blocks.*newsletter-form/);
});

test('Ebenen nur nach unten: Blocks enthalten keinen Seitenrahmen und keinen Seitenkopf', () => {
	for (const t of api.listTemplates({ kind: 'block' }))
		for (const slug of ['page', 'page-header'])
			assert.ok(
				!t.uses.includes(slug),
				`Block ${t.name} nutzt ${slug}; das gehört in eine Seiten-Vorlage`
			);
	for (const t of api.listTemplates({ kind: 'page' }))
		assert.ok(t.uses.includes('page'), `Seite ${t.name} beginnt mit dem Seitenrahmen`);
});

test('Teaser nach zeit.de: direkt untereinander, nie im Stack (sonst doppelter Abstand)', () => {
	const inStack = api.nest(api.render('stack'), [api.render('teaser'), api.render('teaser')]);
	assert.ok(api.check(inStack).findings.some((f) => f.rule === 'stack/no-teasers'));
	const inGrid = api.nest(api.render('grid', { columns: 'halves' }), [
		api.render('teaser'),
		api.render('teaser')
	]);
	assert.ok(api.check(inGrid).findings.some((f) => f.rule === 'grid/no-standard-teaser'));
	const listInGrid = api.nest(api.render('grid', { columns: 'wideNarrow' }), [
		api.render('teaser', { layout: 'list' })
	]);
	assert.ok(!api.check(listInGrid).findings.some((f) => f.rule === 'grid/no-standard-teaser'));
	for (const name of ['teaser-list', 'ressort-area', 'ressort'])
		assert.ok(
			!api.check(api.template(name).html).findings.some((f) => f.rule === 'stack/no-teasers'),
			name
		);
	// Ressortseite wie gemessen: Aufmacher und Standard-Teaser in einem Abschnitt, ohne Linie dazwischen.
	const page = api.template('ressort').html;
	const firstSection = page.split('<section')[1];
	assert.ok((firstSection.match(/<article class="z-teaser/g) ?? []).length >= 4);
});

test('Tokens sagen, wo das Paket sie nutzt: passende Stellen zuerst, ehrlich „nicht genutzt“', () => {
	const text = api
		.tokens({ query: 'color-text-100' })
		.find((t) => t.name === '--z-ds-color-text-100');
	assert.ok(text && text.usedCount > 0 && /\(color\)$/.test(text.usedIn[0]), text?.usedIn[0]);
	const gap = api.tokens({ purpose: 'Layout' }).find((t) => t.name === '--z-gap');
	// Je Komponente höchstens ein Eintrag; gezählt werden alle Stellen.
	const owners = (gap?.usedIn ?? []).map((u) => u.split(':')[0]);
	assert.ok(gap && owners.length > 1 && new Set(owners).size === owners.length, owners.join());
	assert.ok(gap.usedCount >= owners.length);
	assert.ok(
		api.tokens({}).some((t) => t.usedCount === 0),
		'ungenutzte Tokens bleiben sichtbar'
	);
});

test('Interne Werte einer Komponente werden gemeldet, Stellschrauben mit --z- nicht (Primer)', () => {
	const rules = (/** @type {string} */ css) =>
		api.check(css, { type: 'css' }).findings.map((f) => f.rule);
	assert.ok(rules('.x { --teaser-padding: 4px }').includes('style/private-property'));
	assert.ok(!rules('.x { --z-teaser-tile-color: red }').includes('style/private-property'));
	assert.ok(!rules('.x { --mein-wert: 4px }').includes('style/private-property'));
});

test('Doku-Links zeigen auf etwas, das es gibt (wie die Doku-Prüfung bei Astryx)', () => {
	const components = new Set(api.listComponents().map((c) => c.slug));
	const docs = new Set(api.listDocs().map((d) => d.slug));
	const broken = [];
	const scan = (/** @type {string} */ dir, /** @type {(t: string) => boolean} */ ok) => {
		for (const file of readdirSync(dir, { recursive: true }))
			if (String(file).endsWith('.md'))
				for (const [, target] of readFileSync(join(dir, String(file)), 'utf8').matchAll(
					/\]\(([a-z0-9-]+)(?:#[^)]*)?\)/g
				))
					if (!ok(target)) broken.push(`${file} → ${target}`);
	};
	// Auf Komponentenseiten meint ein kurzer Link eine Komponente, in Leitfäden auch einen Leitfaden.
	scan(join(ROOT, 'src', 'components'), (t) => components.has(t));
	scan(join(ROOT, 'src', 'docs'), (t) => components.has(t) || docs.has(t));
	assert.deepEqual(broken, []);
});

test('Redaktionstexte nennen nur Klassen, die es gibt (veraltete Doku fällt auf)', async () => {
	const { allowedClasses } = await import('../src/core/check.js');
	const known = new Set();
	for (const { def } of COMPONENTS.values()) {
		known.add(def.root);
		for (const c of allowedClasses(def)) known.add(c);
	}
	// Gewollt: ein Ereignisname, zwei ältere zeit.de-Klassen, über die der Text spricht, ein Tippfehler als Beispiel.
	const intended = new Set([
		'z-date-picker-change',
		'z-toast-bottom',
		'z-toast-inline',
		'z-button--primery'
	]);
	const unknown = [];
	for (const dir of ['components', 'docs'])
		for (const file of readdirSync(join(ROOT, 'src', dir), { recursive: true }))
			if (String(file).endsWith('.md'))
				for (const [, cls] of readFileSync(join(ROOT, 'src', dir, String(file)), 'utf8').matchAll(
					/(?<![\w-])\.?(z-[a-z0-9]+(?:[_-]{1,2}[a-z0-9]+)*)/g
				))
					if (!/^z-(ds-|index|gap|icon)/.test(cls) && !known.has(cls) && !intended.has(cls))
						unknown.push(`${file}: ${cls}`);
	assert.deepEqual(unknown, []);
});

test('Karussell: randlose Section, Name, keine Lücke mehr; Absenden-Knopf nicht sperren', () => {
	const slides = [api.render('teaser', { layout: 'poster' })];
	const inContent = api.nest(api.render('section', { title: 'Videos' }), [
		api.nest(api.render('carousel'), slides)
	]);
	const inBleed = api.nest(api.render('section', { title: 'Videos', width: 'bleed' }), [
		api.nest(api.render('carousel'), slides)
	]);
	const rules = (/** @type {string} */ html) => api.check(html).findings.map((f) => f.rule);
	assert.ok(rules(inContent).includes('carousel/section-bleed'));
	assert.ok(!rules(inBleed).includes('carousel/section-bleed'));
	assert.equal(api.suggest('Karussell').candidates[0].slug, 'carousel');
	assert.ok(
		rules('<button class="z-button" type="submit" disabled>Bestellen</button>').includes(
			'button/submit-disabled'
		)
	);
});

test('Galerie: Zähler und Knöpfe über den Bildern, eine Folie, sonst Knöpfe unter der Reihe', () => {
	const gallery = api.render('carousel', { variant: 'gallery', label: 'Bilder' });
	assert.match(gallery, /z-carousel--gallery/);
	assert.ok(gallery.indexOf('z-carousel__meter') < gallery.indexOf('z-carousel__scroll-container'));
	const row = api.render('carousel');
	assert.ok(!row.includes('z-carousel__meter'));
	assert.ok(
		row.indexOf('z-carousel__scroll-container') < row.indexOf('z-carousel__slide-control-wrapper')
	);
	assert.ok(api.check(gallery).ok);
});

test('Pager: Seitenzahlen aus current und total, „Nächste Seite“ nur vor der letzten', () => {
	const numbers = (/** @type {string} */ html) =>
		[...html.matchAll(/<li[^>]*>(?:<span[^>]*>|<a[^>]*>)([^<]*)/g)].map((m) => m[1]).join(' ');
	const middle = String(api.render('pager', { current: '6', total: '12' }));
	assert.equal(numbers(middle), '1 … 5 6 7 … 12');
	assert.match(middle, /<span aria-current="page">6<\/span>/);
	assert.match(middle, /href="\?p=7">Nächste Seite/);
	const last = String(api.render('pager', { current: '3', total: '3' }));
	assert.equal(numbers(last), '1 2 3');
	assert.doesNotMatch(last, /Nächste Seite/);
	assert.ok(api.check(middle).ok);
	assert.throws(() => api.render('pager', { current: 'zwei' }), /Zahl/);
});

test('imagine: Bauauftrag für Fehlendes, Entwürfe meldet check immer', () => {
	const brief = api.imagine(
		'Börsenticker: Kurse mit Veränderung, steigend oder fallend, laufendes Band'
	);
	assert.equal(brief.type, 'draft-brief');
	assert.ok(brief.tokens.text.some((t) => t.name === '--z-ds-color-text-100'));
	assert.ok(
		brief.tokens.space.length > 0 && !brief.tokens.text.some((t) => t.name.endsWith('--rgb'))
	);
	assert.ok(brief.rules.some((r) => /nur über Farbe/.test(r)));
	assert.throws(() => api.imagine(''), /Beschreibung fehlt/);
	const draft =
		'<div class="z-stock-ticker" data-zds-draft="stock-ticker" role="region" aria-label="Kurse">' +
		'<span class="z-stock-ticker__item z-stock-ticker__item--up">DAX ▲ 0,4 %</span></div>' +
		'<style>.z-stock-ticker { display: flex; gap: var(--z-ds-space-s); } .z-stock-ticker__item { font-size: 14px; }</style>';
	const rules = api.check(draft).findings.map((f) => f.rule);
	assert.ok(rules.includes('zds/draft'), 'Entwurf wird gemeldet');
	assert.ok(!rules.includes('zds/unknown-class'), 'Klassen des Entwurfs sind gewollt neu');
	assert.ok(!rules.includes('style/restyle-component'), 'Entwurf darf gestalten');
	assert.ok(rules.includes('style/fixed-font-size'), 'Tokens gelten trotzdem');
	const taken = api.check('<div class="z-button" data-zds-draft="button"></div>').findings;
	assert.ok(taken.some((f) => f.rule === 'zds/draft-exists' && f.level === 'error'));
});
