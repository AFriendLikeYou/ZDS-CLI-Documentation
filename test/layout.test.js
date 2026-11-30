// Layout-Befunde von inspect: je Prüfung ein kleiner Fall, der anschlägt, und einer, der still
// bleibt; dazu alle Seiten-Vorlagen ohne Befund. Braucht Chrome, sonst übersprungen.
import assert from 'node:assert/strict';
import { readdirSync, rmSync } from 'node:fs';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { findChrome, layoutLines } from '../src/core/inspect.js';

const skip = !findChrome();

const gif = (/** @type {number} */ w) =>
	`<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="${w}" height="20" alt="">`;
const long =
	'Dieser Absatz ist absichtlich lang, damit er auf der vollen Inhaltsbreite mehr als hundertzwanzig Zeichen in einer Zeile hat und so deutlich breiter läuft als die Textspalte von Artikel und Text Block. Ein zweiter Satz sorgt dafür, dass er umbricht.';
const section = (/** @type {string} */ title, /** @type {string} */ body) =>
	`<section class="z-section">${title ? `<header class="z-section__head"><h2 class="z-section__title">${title}</h2></header>` : ''}<div class="z-section__body">${body}</div></section>`;
const carousel = (/** @type {string} */ slides) =>
	`<section class="z-section z-section--bleed"><header class="z-section__head"><h2 class="z-section__title">Reihe</h2></header><div class="z-section__body">${api
		.render('carousel')
		.replace(/<!-- Inhalt:[^>]*-->/, slides)}</div></section>`;
const poster = api.render('teaser', { layout: 'poster' });
const standard = api.render('teaser');

/** Ganze Seite mit Paket-CSS; frame: Skip Link, Seitenkopf und Footer. */
const page = (/** @type {string[]} */ parts, { frame = true, header = true } = {}) =>
	`<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/tokens.css"><link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/zds.css"></head><body><div class="z-page">${frame ? api.render('skip-link') : ''}${header ? api.render('header') : ''}<main class="z-page__main" id="main">${parts.join('\n')}</main>${frame ? `<footer class="z-page__footer">${api.render('footer')}</footer>` : ''}</div></body></html>`;

// Je Prüfung: der Teil von main, der anschlägt, und der, der still bleibt. Die Teile stehen in
// derselben Reihenfolge in je einer Seite; so prüft ein Aufruf alle Fälle.
const CASES = [
	{
		rule: 'heading-at-header',
		bad: section('Gleich unter dem Kopf', '<p>Text</p>'),
		good: api.render('page-header', { title: 'Seitentitel' })
	},
	{
		rule: 'grid-orphan',
		bad: section(
			'Restzeile',
			`<div class="z-grid z-grid--auto">${'<p>Eintrag</p>'.repeat(4)}</div>`
		),
		good: section('Voll', `<div class="z-grid z-grid--auto">${'<p>Eintrag</p>'.repeat(6)}</div>`)
	},
	{
		rule: 'overflow-cell',
		bad: section(
			'Zu breit',
			`<div class="z-grid z-grid--halves"><div>${gif(600)}</div><div>B</div></div>`
		),
		good: section(
			'Passt',
			`<div class="z-grid z-grid--halves"><div>${gif(200)}</div><div>B</div></div>`
		)
	},
	{
		rule: 'uneven-dividers',
		bad: section(
			'Linien',
			// Seit 30.11. stehen Listen-Teaser im Raster wie auf zeit.de ohne Linie; der Fall braucht deshalb
			// eine eigene Linie an nur einem der beiden Einträge (so entsteht der Fehler in fremdem CSS).
			`<div class="z-grid z-grid--halves"><div><p>A</p></div><div style="border-top: 1px solid currentColor"><p>B</p></div></div>`
		),
		good: section(
			'Linien',
			`<div class="z-grid z-grid--halves"><div><article class="z-teaser z-teaser--list"><p>A</p></article></div><div><article class="z-teaser z-teaser--list"><p>B</p></article></div></div>`
		)
	},
	{
		rule: 'section-rhythm',
		bad: `<div class="z-section__body"><p>Lose in main</p></div>`,
		good: section('Mit Abschnitt', '<p>In einer Section</p>')
	},
	{
		rule: 'empty-section',
		bad: section('Leer', '<!-- Lücke: Wahlergebnis -->'),
		good: section('Mit Inhalt', '<p>Lücke: Wahlergebnis. Vorschlag: Diagramm.</p>')
	},
	{
		rule: 'long-line',
		bad: section('Lang', `<p>${long}</p>`),
		good: section(
			'Lang im Text Block',
			api.render('text-block').replace(/<p>[^<]*<\/p>/, `<p>${long}</p>`)
		)
	},
	{
		rule: 'clipped',
		bad: section(
			'Abgeschnitten',
			'<div style="overflow: hidden; width: 12rem"><p style="white-space: nowrap; margin: 0">Ein Satz, der nicht in die schmale Box passt</p></div>'
		),
		good: section(
			'Zum Wischen',
			'<div style="overflow-x: auto; width: 12rem"><p style="white-space: nowrap; margin: 0">Ein Satz, der nicht in die schmale Box passt</p></div>'
		)
	},
	{
		rule: 'many-primary',
		bad: section(
			'Zwei Hauptaktionen',
			'<button class="z-button z-button--primary" type="button">Eins</button> <button class="z-button z-button--primary" type="button">Zwei</button>'
		),
		good: section(
			'Eine Hauptaktion',
			`<button class="z-button z-button--primary" type="button">Eins</button>${api.render('pager')}`
		)
	},
	{
		rule: 'carousel-slides',
		bad: carousel(standard.repeat(2)),
		good: carousel(poster.repeat(3))
	}
];

/** Befunde je Breite, die zum Kind von main an Stelle n gehören. */
const at = (/** @type {any[]} */ layout, /** @type {number} */ n) =>
	layout.filter((f) => f.element.includes(`:nth-child(${n})`)).map((f) => f.rule);

test('layout: jede Prüfung schlägt bei ihrem Fall an (nur mit Chrome)', { skip }, () => {
	const r = api.inspect(
		page(
			CASES.map((c) => c.bad),
			{ frame: false }
		)
	);
	// Das Chrome-Profil ist nach dem Lauf gelöscht, die Bilder bleiben.
	assert.deepEqual(readdirSync(r.outDir).sort(), [
		'ansicht-1280-dunkel.png',
		'ansicht-1280.png',
		'ansicht-320.png',
		'ansicht-768.png',
		'ergebnis.json'
	]);
	rmSync(r.outDir, { recursive: true, force: true });
	const wide = r.views.find((v) => v.width === 1280);
	const narrow = r.views.find((v) => v.width === 320);
	assert.ok(wide && narrow);
	CASES.forEach((c, i) =>
		assert.ok(
			at(wide.layout, i + 1).includes(`layout/${c.rule}`),
			`${c.rule} fehlt bei 1280 px: ${JSON.stringify(wide.layout.map((f) => [f.rule, f.element]))}`
		)
	);
	// Auf dem Handy hat das Raster eine Spalte: keine Restzeile, keine Linien nebeneinander.
	assert.ok(!narrow.layout.some((f) => /grid-orphan|uneven-dividers/.test(f.rule)));
	assert.ok(narrow.layout.some((f) => f.rule === 'layout/heading-at-header'));
	for (const f of wide.layout) {
		assert.match(f.suggestion, /\S/);
		assert.equal(typeof f.measured, 'object');
	}
	// Rahmen und Seitentitel nur als Hinweis.
	const info = wide.layout.filter((f) => f.level === 'info').map((f) => f.rule);
	assert.deepEqual(info.sort(), ['layout/no-visible-h1', 'layout/page-frame']);
	assert.ok(wide.outline.length === CASES.length && wide.outline[1].gap !== null);
	assert.match(layoutLines(wide).join('\n'), /layout\/grid-orphan[\s\S]*→/);
});

test('layout: die passenden Fälle bleiben still (nur mit Chrome)', { skip }, () => {
	const r = api.inspect(page(CASES.map((c) => c.good)));
	rmSync(r.outDir, { recursive: true, force: true });
	for (const v of r.views)
		assert.deepEqual(
			v.layout
				// Seitenzahlen im Pager: Farbe aus dem Baustein wie auf zeit.de (siehe Test unten).
				.filter((f) => !(f.rule === 'view/contrast' && f.measured?.component === 'z-pager'))
				.map((f) => `${f.rule} ${f.element}: ${f.message}`),
			[],
			`bei ${v.width} px`
		);
});

test(
	'layout: alle Seiten-Vorlagen ohne Befund bei 320 und 1280 px und dunkel ohne schwachen Kontrast (nur mit Chrome)',
	{ skip },
	() => {
		const pages = api.listTemplates({ kind: 'page' });
		assert.ok(pages.length >= 12);
		const found = [];
		const packageColors = new Set();
		for (const t of pages) {
			// Zwei Breiten wie bisher (drei Breiten je Vorlage dauern zu lang), dazu 1280 px dunkel.
			const r = api.inspect(api.template(t.name, { document: true }).document ?? '', {
				widths: [320, 1280]
			});
			rmSync(r.outDir, { recursive: true, force: true });
			for (const v of r.views)
				for (const f of v.layout) {
					// Farben aus Bausteinen, wie zeit.de sie setzt (Markenfarben sind gesetzt): Warnung mit
					// Verweis, aber kein Fehler der Vorlage. Heute nur die Seitenzahlen im Pager (text-40,
					// 2,85:1 auf Weiß, so auch auf zeit.de).
					if (f.rule === 'view/contrast' && f.measured?.component) {
						packageColors.add(`${f.measured.component} ${f.measured.color}`);
						continue;
					}
					found.push(`${t.name} ${v.width}: ${f.rule} ${f.element} ${f.message}`);
				}
			for (const d of r.dark)
				for (const f of d.contrast) found.push(`${t.name} ${d.width} dunkel: ${f.message}`);
		}
		assert.deepEqual(found, []);
		assert.deepEqual([...packageColors].sort(), ['z-pager #999999']);
	}
);
