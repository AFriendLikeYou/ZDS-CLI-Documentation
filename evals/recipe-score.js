// @ts-check
/**
 * Misst, ob eine gebaute Seite ihr Layout-Rezept einhält (src/templates/recipes.js). Für den
 * Vergleich mit und ohne Rezepte (ZDS_RECIPES=off): Die Prüfung ist für beide Gruppen dieselbe und
 * kennt die Bedingung nicht.
 *
 *   node evals/recipe-score.js <ordner-mit-läufen> [--json]
 *
 * Läufe heißen <aufgabe>-<nr>; die Aufgabe nennt in tasks.json ihr Rezept (recipe).
 * Je Rezept einige feste, aus dem Rezept abgeleitete Kriterien; Ergebnis: erfüllt / geprüft.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'node-html-parser';
import * as api from '../src/core/api.js';

const TASKS = JSON.parse(readFileSync(new URL('./tasks.json', import.meta.url), 'utf8'));
const [dir] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const json = process.argv.includes('--json');

/** @param {any} el @param {string} cls */
const inside = (el, cls) => {
	for (let n = el.parentNode; n; n = n.parentNode) if (n.classList?.contains(cls)) return true;
	return false;
};
/** Dokument-Reihenfolge: Index im flachen Baum. @param {any} root */
const order = (root) => {
	const all = root.querySelectorAll('*');
	const at = new Map(all.map((/** @type {any} */ el, /** @type {number} */ i) => [el, i]));
	return (/** @type {any} */ el) => at.get(el) ?? -1;
};
const FREE =
	'input:not([type]), input[type=text], input[type=email], input[type=search], input[type=tel], textarea';

/** Kriterien für jede ganze Seite: echte Themen im Seitenkopf, keine Lücke statt eines Bausteins, den es gibt. */
const COMMON = (/** @type {any} */ root) => {
	const topics = root
		.querySelectorAll('.z-header__topics-link')
		.map((/** @type {any} */ a) => a.text.trim());
	return {
		'Themenleiste ersetzt oder abgeschaltet': !topics.some((t) =>
			/Ukraine-Liveblog|Donald Trump|Schwarz-rote Koalition|^\[/.test(t)
		)
	};
};
/** @type {Record<string, (root: any, rules: Set<string>) => Record<string, boolean>>} */
const CRITERIA = {
	form: (root, rules) => {
		const main = root.querySelector('main') ?? root;
		const pos = order(root);
		const fields = main
			.querySelectorAll('input, textarea, select')
			.filter((f) => f.getAttribute('type') !== 'hidden');
		const primaries = main.querySelectorAll('.z-button--primary');
		const lastField = Math.max(...fields.map(pos), -1);
		const grids = main.querySelectorAll('.z-grid');
		return {
			'Höchstens zwei Freitext-Felder je Reihe': !rules.has('grid/form-fields'),
			'Felder in Stack, Grid oder Gruppe': fields.every(
				(f) => inside(f, 'z-stack') || inside(f, 'z-grid') || f.closest?.('fieldset')
			),
			'Genau eine Hauptaktion': primaries.length === 1,
			'Hauptaktion nach dem letzten Feld': primaries.length > 0 && pos(primaries[0]) > lastField,
			'Paar nebeneinander (grid halves mit zwei Feldern)': grids.some(
				(g) => g.classList.contains('z-grid--halves') && g.querySelectorAll(FREE).length === 2
			),
			'Kein eigenes Layout-CSS': !rules.has('style/own-layout'),
			'Auswahl als Gruppe mit legend': main
				.querySelectorAll('input[type=radio]')
				.every((/** @type {any} */ r) => r.closest?.('fieldset')?.querySelector('legend')),
			...COMMON(root)
		};
	},
	'list-with-filter': (root, rules) => {
		const main = root.querySelector('main') ?? root;
		const pos = order(root);
		const teasers = main.querySelectorAll('.z-teaser');
		const firstTeaser = Math.min(...teasers.map(pos), Infinity);
		const lastTeaser = Math.max(...teasers.map(pos), -1);
		const form = main.querySelector('.z-search-form, form, input[type=search]');
		const counter = main.querySelector('.z-search-counter');
		const pager = main.querySelector('.z-pager');
		const grids = main.querySelectorAll('.z-grid');
		const sections = main.querySelectorAll('.z-section');
		const empty = sections.find((s) => /ohne Treffer|keine Treffer|nichts gefunden/i.test(s.text));
		return {
			'Suche und Filter vor den Treffern': Boolean(form) && pos(form) < firstTeaser,
			'Keine Filterspalte neben den Treffern': !grids.some(
				(g) =>
					g.querySelector('input, select, .z-search-form, .z-filter-chips') &&
					g.querySelector('.z-teaser')
			),
			'Treffer ohne Behälter': !teasers.some(
				(t) => inside(t, 'z-grid') || inside(t, 'z-stack') || inside(t, 'z-box')
			),
			'Trefferzahl über den Treffern': Boolean(counter) && pos(counter) < firstTeaser,
			'Blättern nach den Treffern': Boolean(pager) && pos(pager) > lastTeaser,
			'Leerer Zustand ohne Raster und Teaser':
				Boolean(empty) && !empty.querySelector('.z-teaser, .z-grid, .z-pager'),
			'Leerer Zustand als Baustein statt Lücke':
				Boolean(empty) && !empty.querySelector('.z-gap-marker'),
			'Alle Filter in einem Suchformular': main
				.querySelectorAll('input, select')
				.filter((/** @type {any} */ f) => pos(f) < firstTeaser)
				.every((/** @type {any} */ f) => inside(f, 'z-search-form')),
			...COMMON(root)
		};
	},
	overview: (root, rules) => {
		const main = root.querySelector('main') ?? root;
		const pos = order(root);
		const teasers = main.querySelectorAll('.z-teaser');
		const carousels = main.querySelectorAll('.z-carousel');
		const pager = main.querySelector('.z-pager');
		return {
			'Erster Teaser ist der breite': teasers[0]?.classList.contains('z-teaser--wide') ?? false,
			'Karussell randlos (section bleed)':
				carousels.length > 0 && carousels.every((c) => inside(c, 'z-section--bleed')),
			'Raster passt zur Aufteilung': !rules.has('grid/columns-fit'),
			'Höchstens eine Fläche': !rules.has('page/one-surface'),
			'Keine Standard-Teaser in Spalten': !rules.has('grid/no-standard-teaser'),
			'Teaser nicht im Stack': !rules.has('stack/no-teasers'),
			'Blättern am Ende': Boolean(pager) && pos(pager) > Math.max(...teasers.map(pos), -1),
			'Unterthemen-Links vorhanden':
				main.querySelectorAll('.z-topic, .z-section__topics a, .z-section__link').length > 0,
			...COMMON(root)
		};
	}
};

const rows = [];
for (const run of existsSync(dir) ? readdirSync(dir).sort() : []) {
	const task = TASKS.find((/** @type {any} */ t) => run.startsWith(`${t.id}-`) && t.recipe);
	const page = join(dir, run, 'page.html');
	if (!task || !existsSync(page)) continue;
	const html = readFileSync(page, 'utf8');
	const rules = new Set(api.check(html).findings.map((f) => f.rule));
	const result = CRITERIA[task.recipe](parse(html), rules);
	const passed = Object.values(result).filter(Boolean).length;
	rows.push({ run, recipe: task.recipe, passed, total: Object.keys(result).length, result });
}
if (json) console.log(JSON.stringify(rows, null, 2));
else
	for (const r of rows)
		console.log(
			`${r.run}: ${r.passed}/${r.total}  ${Object.entries(r.result)
				.filter(([, ok]) => !ok)
				.map(([k]) => `✗ ${k}`)
				.join(' · ')}`
		);
