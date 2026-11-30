import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../src/core/api.js';

// Runde 7: Für das Ändern einer fertigen Seite gab es keinen Befehl; ein Agent fügte per Skript ein
// und vergaß den Abschnitt um den Hinweis.
const page = () => api.pageDocument(api.template('topic').html, { title: 'Thema' });

test('insertInto: nach einem Element direkt in main, mit Abschnitt; der Rest bleibt gleich', () => {
	const html = page();
	const piece = api.render('notice-box', { text: 'Die Wahllokale schließen um 18 Uhr.' });
	const done = api.insertInto(html, piece, { after: '.z-image-header' });
	assert.equal(done.wrapped, true);
	assert.match(done.html, /class="z-section[^"]*"[\s\S]{0,200}Wahllokale/);
	const at = done.html.indexOf('<section', html.indexOf('z-image-header'));
	assert.equal(done.html.slice(0, 200), html.slice(0, 200));
	assert.ok(at > 0);
	assert.equal(
		done.html.replace(
			/\n?[ \t]*<section class="z-section[^>]*>[\s\S]*?Wahllokale[\s\S]*?<\/section>/,
			''
		),
		html
	);
	assert.deepEqual(
		api.check(done.html).findings.filter((f) => f.level === 'error'),
		[]
	);
});

test('insertInto: ersetzen, vor einem Element, ohne Abschnitt tiefer in der Seite', () => {
	const html = page();
	const button = api.render('button', { label: 'Mehr Beiträge laden' });
	const replaced = api.insertInto(html, button, { replace: '.z-pager' });
	assert.ok(!replaced.html.includes('class="z-pager'));
	assert.equal(replaced.wrapped, false);
	const before = api.insertInto(html, button, { before: '.z-pager' });
	assert.ok(before.html.indexOf('Mehr Beiträge laden') < before.html.indexOf('class="z-pager'));
});

test('insertInto: ohne Treffer ein Fehler mit dem, was in main steht', () => {
	assert.throws(
		() => api.insertInto(page(), '<p>x</p>', { after: '.gibt-es-nicht' }),
		(/** @type {any} */ e) =>
			e.code === 'ERR_INVALID_VALUE' && /z-image-header/.test(JSON.stringify(e.suggestions))
	);
	assert.throws(() => api.insertInto(page(), '<p>x</p>', {}), /Wohin/);
});

// Runde 8: Für einen neuen Seitentitel blieb nur Suchen und Ersetzen von Hand.
test('setText: ändert den Text am innersten Element, der <title> zieht mit, der Rest bleibt', () => {
	const html = api.pageDocument(api.render('image-header', { title: 'Wahl in Hessen' }), {
		title: 'Wahl in Hessen'
	});
	const done = api.setText(html, '.z-image-header__title', 'Wahl in Hessen 2027 <neu>');
	assert.equal(done.from, 'Wahl in Hessen');
	assert.equal(done.title, true);
	assert.match(done.html, /<title>Wahl in Hessen 2027 &lt;neu&gt;/);
	assert.equal(done.html.replaceAll(' 2027 &lt;neu&gt;', ''), html);
	assert.throws(() => api.setText(html, 'h1', 'x'), /innersten Element/);
	assert.throws(() => api.setText(html, '.nichts', 'x'), /trifft in der Seite nichts/);
});

test('insertInto: fehlende Icons des neuen Stücks kommen ins Sprite der Seite', () => {
	const html = api.pageDocument(api.template('topic').html, { title: 'Thema' });
	const piece = api.render('newsletter-signup', { name: 'Wahl-Newsletter' });
	const id = /href="#(svg-[\w-]+)"/.exec(piece)?.[1] ?? '';
	const bare = html.replace(new RegExp(`<symbol id="${id}"[\\s\\S]*?</symbol>`), '');
	const done = api.insertInto(bare, piece, { before: '.z-news-list' });
	assert.ok(done.html.includes(`id="${id}"`));
	assert.deepEqual(
		api.check(done.html).findings.filter((f) => f.rule === 'zds/icon-sprite'),
		[]
	);
});
