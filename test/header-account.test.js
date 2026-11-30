import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as api from '../src/core/api.js';

const SIGNED_IN = [
	'z-header__promo-title',
	'z-header__promo-text',
	'z-header__icon-link',
	'z-header__username',
	'Merkliste',
	'Gefolgte Inhalte',
	'Abmelden',
	'Inhalte entdecken'
];

test('header: Vorgabe bleibt ausgeloggt, ohne Teile des eingeloggten Menüs', () => {
	for (const html of [
		api.render('header'),
		api.render('header', { openMenu: 'account' }),
		api.render('header', { signedIn: false })
	]) {
		assert.match(html, /<span>Abo testen<\/span>/);
		assert.match(html, /<span>Anmelden<\/span><\/a>/);
		assert.match(html, /class="z-button z-button--primary z-button--fullwidth">Anmelden<\/button>/);
		for (const part of SIGNED_IN) assert.ok(!html.includes(part), part);
	}
	assert.equal(api.render('header', { signedIn: false }), api.render('header'));
});

test('header: signedIn zeigt Konto statt Abo testen und Anmelden', () => {
	const html = api.render('header', { signedIn: true });
	assert.ok(!html.includes('Abo testen'));
	assert.ok(!html.includes('Anmelden'));
	assert.match(html, /z-header__button--account"[^>]*><span>Konto<\/span><\/a>/);
	for (const part of SIGNED_IN) assert.ok(html.includes(part), part);
});

test('header: Nutzermenü eingeloggt in der Reihenfolge von zeit.de', () => {
	const html = api.render('header', { signedIn: true, openMenu: 'account' });
	const order = [
		'Danke, dass Sie DIE ZEIT nutzen.',
		'Mit Ihrem Digital-Abonnement',
		'Inhalte entdecken',
		'Merkliste',
		'Gefolgte Inhalte',
		'Kommentare',
		'Ihr ZEIT Konto',
		'Mein Konto',
		'E-Paper',
		'Ausgabenarchiv',
		'Abmelden',
		'Erscheinungsbild'
	].map((text) => html.indexOf(text));
	assert.ok(order.every((i) => i > 0));
	assert.deepEqual(
		order,
		[...order].sort((a, b) => a - b)
	);
	// Bausteine des Pakets: Z+-Button als Link, Text Buttons mit Icons aus dem Sprite.
	assert.match(
		html,
		/<a href="https:\/\/www\.zeit\.de\/exklusive-zeit-artikel" class="z-button z-button--zplus z-button--fullwidth">Inhalte entdecken<\/a>/
	);
	for (const name of ['bookmarks-filled', 'checkmarks-filled', 'comment'])
		assert.match(
			html,
			new RegExp(
				`class="z-header__icon-link z-text-button"[^>]*><svg[^>]*><use href="#svg-${name}">`
			)
		);
	assert.match(html, /id="z-header-account" aria-label="Nutzermenü" aria-hidden="false"/);
});

test('header: Zustand account öffnet das Nutzermenü, Dank-Text ist setzbar und escaped', () => {
	const html = api.render(
		'header',
		{ signedIn: true, promoText: 'Schön, <dass> Sie da sind.' },
		{ state: 'account' }
	);
	assert.match(html, /aria-controls="z-header-account" aria-expanded="true"/);
	assert.match(html, /<p class="z-header__promo-text">Schön, &lt;dass&gt; Sie da sind\.<\/p>/);
	const findings = api.check(html).findings.filter((f) => f.level === 'error');
	assert.deepEqual(findings, []);
});

test('following-Vorlage rendert den Kopf eingeloggt', () => {
	const { html } = api.template('following');
	assert.match(html, /<span>Konto<\/span>/);
	assert.ok(!html.includes('Abo testen'));
});
