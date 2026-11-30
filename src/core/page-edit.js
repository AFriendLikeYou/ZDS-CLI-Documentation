// @ts-check
// Bestehende Seite ändern: Baustein einsetzen (insertInto) und Text tauschen (setText).
// Prüfen und Ansehen der Seite stehen in page-check.js.
import { parse as parseHtml } from 'node-html-parser';
import { ZdsError } from './errors.js';
import { render } from './render.js';
import { iconSprite } from './icon-lookup.js';

/**
 * Ein Stück Markup in eine bestehende Seite setzen: nach, vor oder an Stelle des ersten Elements, das
 * der Selektor trifft. Der Rest der Datei bleibt Zeichen für Zeichen stehen. Steht die Stelle direkt
 * in <main> und ist das Stück kein Abschnitt, bekommt es einen (section headed=false): Ohne ihn hat
 * es weder Seitenrand noch Abstand (Runde 7, Hinweis vor den Beiträgen).
 * @param {string} html @param {string} fragment
 * @param {{ after?: string, before?: string, replace?: string, wrap?: boolean }} where
 * @returns {{ html: string, wrapped: boolean, matches: number, place: string, icons: string[] }}
 */
export function insertInto(html, fragment, where) {
	const mode = where.replace ? 'replace' : where.before ? 'before' : 'after';
	const selector = String(where.replace ?? where.before ?? where.after ?? '').trim();
	const root = parseHtml(html);
	const main = root.querySelector('main') ?? root.querySelector('.z-page__main');
	const top = () =>
		(main?.childNodes ?? [])
			.filter((/** @type {any} */ n) => n.nodeType === 1)
			.map((/** @type {any} */ n) => {
				const cls = String(n.getAttribute?.('class') ?? '').split(/\s+/)[0];
				return cls ? `.${cls}` : n.rawTagName;
			});
	if (!selector)
		throw new ZdsError(
			'ERR_INVALID_VALUE',
			'Wohin? Eine Stelle angeben: --after, --before oder --replace mit einem CSS-Selektor.',
			[
				{
					name: `--after "${top()[0] ?? '.z-page-header'}"`,
					reason: `direkt in <main> stehen: ${[...new Set(top())].join(', ')}`
				}
			]
		);
	/** @type {any[]} */
	let found = [];
	try {
		found = root.querySelectorAll(selector);
	} catch {
		throw new ZdsError('ERR_INVALID_VALUE', `„${selector}“ ist kein gültiger CSS-Selektor.`);
	}
	if (!found.length)
		throw new ZdsError('ERR_INVALID_VALUE', `„${selector}“ trifft in der Seite nichts.`, [
			{ name: [...new Set(top())].join(', '), reason: 'das steht direkt in <main>' }
		]);
	const el = found[0];
	const [start, end] = el.range;
	const inMain = el.parentNode === main;
	const isSection =
		/^\s*<(?:section|main|header|footer|nav)\b/i.test(fragment) ||
		/class="z-section\b/.test(fragment.slice(0, 200));
	const wrapped = where.wrap !== false && inMain && !isSection;
	const piece = wrapped
		? render('section', { headed: false }, { children: { Inhalt: [fragment.trim()] } })
		: fragment.trim();
	const indent = /(^|\n)([ \t]*)$/.exec(html.slice(0, start))?.[2] ?? '';
	const block = piece
		.split('\n')
		.map((l, i) => (i ? indent + l : l))
		.join('\n');
	const out =
		mode === 'replace'
			? html.slice(0, start) + block + html.slice(end)
			: mode === 'before'
				? html.slice(0, start) + block + '\n' + indent + html.slice(start)
				: html.slice(0, end) + '\n' + indent + block + html.slice(end);
	// Icons des neuen Stücks, die im Sprite der Seite fehlen, kommen dazu: Sonst bleibt das Icon leer
	// und check meldet zds/icon-sprite (Runde 8, Newsletter-Anmeldung).
	const used = [...new Set([...piece.matchAll(/href="#(svg-[\w-]+)"/g)].map((m) => m[1]))];
	const missing = used.filter((id) => !out.includes(`id="${id}"`));
	const lastSymbol = out.lastIndexOf('</symbol>');
	let result = out;
	/** @type {string[]} */
	let icons = [];
	if (missing.length && lastSymbol >= 0) {
		try {
			const symbols = [
				...iconSprite({ names: missing }).matchAll(/<symbol[\s\S]*?<\/symbol>/g)
			].map((m) => m[0]);
			const at = lastSymbol + '</symbol>'.length;
			result = out.slice(0, at) + symbols.join('') + out.slice(at);
			icons = missing;
		} catch {
			// Unbekanntes Icon im Stück: check meldet es.
		}
	}
	return {
		html: result,
		icons,
		wrapped,
		matches: found.length,
		place: `${mode === 'replace' ? 'an Stelle von' : mode === 'before' ? 'vor' : 'nach'} ${selector}`
	};
}

/**
 * Den Text eines Elements in einer bestehenden Seite ändern, ohne den Baustein neu zu rendern: Der
 * Rest der Datei bleibt Zeichen für Zeichen stehen. Ist das Element die Seitenüberschrift (oder liegt
 * in ihr) und stand ihr alter Text im <title>, zieht der <title> mit. Runde 8: Für einen neuen
 * Seitentitel blieb sonst nur Suchen und Ersetzen von Hand.
 * @param {string} html @param {string} selector @param {string} text
 * @returns {{ html: string, from: string, matches: number, title: boolean }}
 */
export function setText(html, selector, text) {
	const root = parseHtml(html);
	/** @type {any[]} */
	let found = [];
	try {
		found = root.querySelectorAll(String(selector ?? '').trim() || '*:not(*)');
	} catch {
		throw new ZdsError('ERR_INVALID_VALUE', `„${selector}“ ist kein gültiger CSS-Selektor.`);
	}
	if (!found.length)
		throw new ZdsError('ERR_INVALID_VALUE', `„${selector}“ trifft in der Seite nichts.`, [
			{
				name: 'h1',
				reason: 'die Seitenüberschrift; sonst die Klasse des Teils, etwa .z-section__title'
			}
		]);
	const el = found[0];
	if (el.childNodes.some((/** @type {any} */ n) => n.nodeType === 1))
		throw new ZdsError(
			'ERR_INVALID_VALUE',
			`„${selector}“ enthält weitere Elemente; den Text ändert man am innersten Element.`,
			el.childNodes
				.filter((/** @type {any} */ n) => n.nodeType === 1)
				.slice(0, 4)
				.map((/** @type {any} */ n) => {
					const cls = String(n.getAttribute?.('class') ?? '').split(/\s+/)[0];
					return { name: cls ? `.${cls}` : n.rawTagName, reason: n.text.trim().slice(0, 40) };
				})
		);
	const esc = (/** @type {string} */ s) =>
		s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
	const [start, end] = el.range;
	const open = html.indexOf('>', start) + 1;
	const close = html.lastIndexOf('</', end);
	const from = html.slice(open, close);
	let out = html.slice(0, open) + esc(text) + html.slice(close);
	// Der <title> der Seite trägt denselben Text wie die Überschrift: mitziehen.
	const inHeading = el.rawTagName === 'h1' || Boolean(el.closest?.('h1'));
	const titleEl = root.querySelector('title');
	const old = from.trim();
	let title = false;
	if (inHeading && titleEl && old && titleEl.text.includes(old) && titleEl !== el) {
		const [ts, te] = titleEl.range;
		const before = out.slice(ts, te);
		out = out.slice(0, ts) + before.replace(old, esc(text)) + out.slice(te);
		title = true;
	}
	return { html: out, from: old, matches: found.length, title };
}
