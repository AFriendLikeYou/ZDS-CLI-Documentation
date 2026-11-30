import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { exampleTexts } from '../src/core/check.js';
import { nest } from '../src/core/instantiate.js';

const FRAME = ['page/site-header', 'page/site-footer', 'page/breadcrumbs-place'];
/** Befunde einer Regel. @param {string} html @param {string} rule */
const hits = (html, rule) => api.check(html).findings.filter((f) => f.rule === rule);

const section = (/** @type {string} */ body) =>
	nest(api.render('section', { title: 'Politik', headingId: 'politik' }), [body]);
// Ohne Themenleiste: Ihre Beispielthemen (Ukraine-Liveblog …) meldet zds/default-text auf fertigen Seiten.
const head = () => [
	api.render('skip-link'),
	api.render('header', { logoHeading: false, withTopics: false })
];
const foot = () => [api.render('breadcrumbs', { current: 'Politik' }), api.render('footer')];

/**
 * Ganze Seite aus Page; leere Stellen bleiben als Kommentar stehen.
 * @param {{ head?: string[], main?: string[], foot?: string[] | false }} parts
 */
function page({ head = [], main = [section('<p>Ein Absatz.</p>')], foot = [] }) {
	let html = nest(api.render('page', { withFooter: foot !== false }), main);
	if (head.length) html = nest(html, head, 'Kopf');
	if (foot && foot.length) html = nest(html, foot, 'Fuß');
	return html;
}

test('Seitenrahmen: vollständig still, fehlender Kopf und Fuß gemeldet', () => {
	const full = page({ head: head(), foot: foot() });
	for (const rule of FRAME) assert.deepEqual(hits(full, rule), [], rule);

	const [noHead] = hits(page({ foot: foot() }), 'page/site-header');
	assert.match(noHead.message, /ohne Skip Link und Seitenkopf vor <main>/);
	assert.equal(noHead.level, 'warn');
	const [onlySkip] = hits(
		page({ head: [api.render('skip-link')], foot: foot() }),
		'page/site-header'
	);
	assert.match(onlySkip.message, /ohne Seitenkopf/);

	const [noFoot] = hits(page({ head: head(), foot: false }), 'page/site-footer');
	assert.match(noFoot.message, /ohne Footer nach <main>/);
	// Fuß da, aber nur Brotkrumen: Footer fehlt trotzdem.
	assert.equal(
		hits(page({ head: head(), foot: [api.render('breadcrumbs')] }), 'page/site-footer').length,
		1
	);
});

test('Seitenrahmen: Kopf, Footer oder Brotkrumen in <main> am falschen Ort', () => {
	const inMain = page({
		main: [
			...head(),
			section('<p>Ein Absatz.</p>'),
			api.render('breadcrumbs'),
			api.render('footer')
		],
		foot: []
	});
	assert.match(hits(inMain, 'page/site-header')[0].message, /steht in <main>/);
	assert.match(hits(inMain, 'page/site-footer')[0].message, /steht in <main>/);
	assert.equal(hits(inMain, 'page/breadcrumbs-place').length, 1);
});

test('Seitenrahmen: keine Fehlalarme bei leerem Rahmen und Bruchstücken; zds-ignore wirkt', () => {
	// Der leere Rahmen aus render page und ein einzelner Abschnitt sind keine ganze Seite.
	for (const html of [api.render('page'), section('<p>Ein Absatz.</p>'), api.render('breadcrumbs')])
		for (const rule of FRAME)
			assert.deepEqual(hits(html, rule), [], `${rule}: ${html.slice(0, 40)}`);

	const embedded =
		'<!-- zds-ignore page/site-header – läuft eingebettet in der App -->\n<!-- zds-ignore page/site-footer – läuft eingebettet in der App -->\n' +
		page({ foot: false });
	const result = api.check(embedded);
	assert.deepEqual(
		result.findings.filter((f) => FRAME.includes(f.rule)),
		[]
	);
	assert.deepEqual(result.ignored.map((i) => i.rule).sort(), [
		'page/site-footer',
		'page/site-header'
	]);
});

test('Seitenrahmen: jede Seiten-Vorlage hat Kopf und Fuß an der richtigen Stelle', () => {
	const pages = api.listTemplates({ kind: 'page' });
	assert.ok(pages.length >= 10);
	for (const t of pages) {
		const findings = api.check(api.template(t.name).html).findings;
		assert.deepEqual(
			findings.filter((f) => FRAME.includes(f.rule) || f.rule === 'zds/default-text'),
			[],
			t.name
		);
	}
});

test('zds/default-text: stehen gebliebene Beispieltexte und gleiche Kommentarzahlen', () => {
	const teasers = [1, 2, 3].map((n) =>
		api.render('teaser', { title: `Titel ${n}`, kicker: 'Wahl' })
	);
	const html = page({ head: head(), main: [section(teasers.join('\n'))], foot: foot() });
	const found = hits(html, 'zds/default-text');
	assert.ok(found.length >= 2, JSON.stringify(found));
	assert.ok(found.every((f) => f.level === 'warn'));
	const author = found.find((f) => /\(author\)/.test(f.message));
	assert.ok(author, JSON.stringify(found));
	assert.match(author.message, /3-mal/);
	assert.match(author.suggestion ?? '', /zds render teaser --set author=/);
	assert.ok(found.some((f) => /3 Teaser tragen dieselbe Kommentarzahl/.test(f.message)));

	// Mit Platzhaltern meldet zuerst zds/placeholder-text, Bruchstücke ohne <main> nie.
	const withPlaceholder = page({
		head: head(),
		main: [section([api.render('teaser', { title: '[TITEL 1]' }), ...teasers].join('\n'))],
		foot: foot()
	});
	// Attribute bekommen keine Platzhalter und werden deshalb immer geprüft (30.11.): nur sie bleiben.
	assert.ok(
		hits(withPlaceholder, 'zds/default-text').every((x) =>
			/steht noch in (?:href|datetime)/.test(x.message)
		)
	);
	assert.deepEqual(hits(section(teasers.join('\n')), 'zds/default-text'), []);

	// Eigene Texte: still.
	const own = api.render('teaser', {
		title: 'Eigener Titel',
		kicker: 'Wahl',
		summary: 'Ein eigener Anriss.',
		author: 'Jana Muster',
		date: '12. März 2026',
		href: '/wahl/eigener-artikel',
		datetime: '2026-03-12',
		comments: false
	});
	assert.deepEqual(
		hits(page({ head: head(), main: [section(own)], foot: foot() }), 'zds/default-text'),
		[]
	);

	const ignored = `<!-- zds-ignore zds/default-text – Beispielseite für die Doku -->\n${html}`;
	assert.deepEqual(hits(ignored, 'zds/default-text'), []);
});

test('zds/default-text: das Feld example geht vor, die Ableitung gilt nur, wo es fehlt', () => {
	const defs = /** @type {any} */ ([
		{
			slug: 'probe',
			name: 'Probe',
			props: {
				label: { type: 'text', default: 'Mehr lesen', example: true },
				title: { type: 'text', default: 'Zwei Worte hier', example: false },
				summary: { type: 'text', default: 'Drei Wörter Text' },
				button: { type: 'text', default: 'Jetzt abonnieren' },
				brand: { type: 'text', default: 'ZEIT ONLINE Newsletter' }
			}
		}
	]);
	const texts = exampleTexts(defs);
	assert.ok(texts.has('Mehr lesen'), 'example: true trotz Beschriftungsname');
	assert.ok(!texts.has('Zwei Worte hier'), 'example: false trotz Ableitung');
	assert.ok(texts.has('Drei Wörter Text'), 'Ableitung ohne Feld');
	assert.ok(!texts.has('Jetzt abonnieren'), 'Beschriftung ohne Feld');
	assert.ok(!texts.has('ZEIT ONLINE Newsletter'), 'Marke ohne Feld');
});
