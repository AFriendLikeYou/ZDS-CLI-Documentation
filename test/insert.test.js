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
