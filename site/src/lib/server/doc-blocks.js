// @ts-check
/**
 * Bausteine der Komponenten-Redaktion (<slug>.md). Der Text bleibt reines Markdown, das auch
 * Agenten lesen; hier wird das fertige HTML in die Muster der Seite gebracht:
 *
 *   Zitatblock, der mit **Do** oder **Don’t** beginnt   → Beispielkarte, Nachbarn als Paar
 *   Zitatblock mit anderem fettem Titel                   → Hinweis (Titel mit „Offen …“: Warnung)
 *   Absatz nur aus `slug eigenschaft="wert"`              → Beispielkasten: Vorschau, Befehl, HTML
 *   *Titel* direkt über einer Tabelle                     → Karte mit Titelzeile
 *   Liste, deren Punkte alle mit „Begriff: “ beginnen     → Zeilen aus Begriff und Angabe
 *   Nummerierte Liste mit fettem Einstieg                 → nummerierte Regeln
 */
import { existsSync, readFileSync } from 'node:fs';
import { instantiate } from '@zeitonline/zds/instantiate';
import { findComponent, renderable } from './data.js';

const decode = (/** @type {string} */ s) =>
	s
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&');
const escape = (/** @type {string} */ s) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * `toast-message message="Link kopiert" type=error` → Komponente und Werte. `action="…"` ist die
 * Kurzform für withAction=true und actionLabel="…".
 * @param {string} code  Inhalt des Code-Spans, noch mit HTML-Entities
 */
function parseSpec(code) {
	const text = decode(code).trim();
	const [, slug, rest = ''] =
		text.match(/^([a-z][a-z0-9-]*)((?:\s+[a-zA-Z]+=(?:"[^"]*"|\S+))*)$/) ?? [];
	const component = slug ? findComponent(slug) : null;
	if (!component) return null;
	/** @type {Record<string, unknown>} */
	const values = {};
	let action = '';
	for (const [, key, quoted, bare] of rest.matchAll(/([a-zA-Z]+)=(?:"([^"]*)"|(\S+))/g)) {
		const value = quoted ?? bare;
		if (key === 'action') {
			action = value;
			values.withAction = true;
			values.actionLabel = value;
		} else values[key] = value === 'true' ? true : value === 'false' ? false : value;
	}
	return { slug, component, values, action };
}

/**
 * Vorschau, Befehl und Markup zu einem Beispiel. Die Vorschau steht im Fluss der Seite: ohne
 * popover-Attribut (sonst bliebe sie unsichtbar), die Action als Text statt als Link.
 * @param {NonNullable<ReturnType<typeof parseSpec>>} spec
 */
function example(spec) {
	const markup = instantiate(/** @type {any} */ (renderable(spec.component)), spec.values);
	let preview = markup.replace(/ popover="[^"]*"/, '');
	if (spec.action)
		preview = preview.replace(
			/<a class="([^"]*__action-btn[^"]*)"[^>]*>[\s\S]*?<\/a>/,
			(_, cls) => `<span class="${cls}">${escape(spec.action)}</span>`
		);
	const command =
		`npx zds render ${spec.slug}` +
		Object.entries(spec.values)
			.map(([k, v]) => ` --set ${k}=${typeof v === 'string' ? `"${v}"` : v}`)
			.join('');
	return {
		values: spec.values,
		action: spec.action,
		preview,
		command,
		markup,
		note: ''
	};
}

/** Beispiel ohne Komponente: Text, `[Wort]` wird eine Action. */
function specimen(/** @type {string} */ code) {
	const text = decode(code);
	const actions = [...text.matchAll(/\[([^\]]+)\]/g)].map((m) => `<span>${escape(m[1])}</span>`);
	const body = escape(text.replace(/\s*\[[^\]]+\]/g, '').trim());
	return `<div class="specimen"><p>${body}</p>${actions.length ? `<p class="specimen__actions">${actions.join('')}</p>` : ''}</div>`;
}

/**
 * Vorführungen der Toast Message (`demo:stacking`, `demo:motion` als eigener Absatz): Das Markup
 * kommt wie bei den Beispielen aus dem Paket.
 * @param {'stacking' | 'motion'} name
 * @returns {import('./blocks.js').Block}
 */
function toastDemo(name) {
	const preview = (/** @type {string} */ spec) => {
		const parsed = parseSpec(`toast-message ${spec}`);
		return parsed ? example(parsed).preview : '';
	};
	if (name === 'motion')
		return {
			type: 'demo',
			name,
			enter: preview('message="Zur Merkliste hinzugefügt" action="Merkliste öffnen"'),
			timer: preview('message="Link kopiert" iconName=link countdown=true')
		};
	return {
		type: 'demo',
		name,
		items: [
			{
				label: 'Bestätigung',
				html: preview('message="Link kopiert" iconName=link countdown=true'),
				lasting: false
			},
			{
				label: 'Mit Rückgängig',
				html: preview('message="Aus Merkliste entfernt" action="Rückgängig" countdown=true'),
				lasting: false
			},
			{
				label: 'Stehender Hinweis',
				html: preview('message="Neue Artikel verfügbar" action="Neu laden"'),
				lasting: true
			},
			{
				label: 'Fehler',
				html: preview('message="Nicht gemerkt. Bitte Verbindung prüfen." type=error'),
				lasting: true
			}
		]
	};
}

/**
 * Breite und Höhe eines JPEG aus seinen Markern (liegt unter site/static). So steht das Bild mit
 * festen Maßen im Markup, und die Seite springt beim Laden nicht.
 * @param {string} src  z. B. /media/toast-message/anatomie.jpg
 */
function jpegSize(src) {
	const file = `static${src}`;
	if (!/\.jpe?g$/.test(src) || !existsSync(file)) return null;
	const buf = readFileSync(file);
	for (let i = 2; i < buf.length - 9;) {
		if (buf[i] !== 0xff) return null;
		const marker = buf[i + 1];
		if (marker >= 0xc0 && marker <= 0xc3)
			return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
		i += 2 + buf.readUInt16BE(i + 2);
	}
	return null;
}

const OPEN = '\u0001';
const CLOSE = '\u0002';
const CODE_ONLY = /<p><code>([^<]+)<\/code><\/p>/;
// Ein Absatz nur aus einem Bild: in einem Do / Don’t ist das die Abbildung aus Figma.
const IMAGE_ONLY = /<p><img src="([^"]+)" alt="([^"]*)"[^>]*><\/p>/;

/**
 * @param {string} html  Redaktion als HTML (aus renderGuidance)
 * @param {ReturnType<typeof import('./blocks.js').blockList>} blocks
 */
export function docBlocks(html, blocks) {
	/** @type {import('./blocks.js').Card[]} */
	const cards = [];
	let out = html.replace(
		/<blockquote>\s*<p><strong>(Do|Don’t)<\/strong><\/p>([\s\S]*?)<\/blockquote>/g,
		(_, kind, body) => {
			const code = body.match(CODE_ONLY)?.[1];
			const spec = code ? parseSpec(code) : null;
			const image = body.match(IMAGE_ONLY);
			const size = image ? jpegSize(image[1]) : null;
			cards.push({
				tone: kind === 'Do' ? 'do' : 'dont',
				label: kind,
				note: body.replace(CODE_ONLY, '').replace(IMAGE_ONLY, '').trim(),
				example: image
					? `<img class="do-dont__figure" src="${image[1]}" alt="${image[2]}"${
							size
								? ` width="${Math.round(size.width / 2)}" height="${Math.round(size.height / 2)}"`
								: ''
						} loading="lazy">`
					: code
						? spec
							? example(spec).preview
							: specimen(code)
						: undefined
			});
			return `${OPEN}${cards.length - 1}${CLOSE}`;
		}
	);
	out = out.replace(new RegExp(`(?:${OPEN}\\d+${CLOSE}\\s*)+`, 'g'), (run) =>
		blocks.add({
			type: 'dodont',
			cards: [...run.matchAll(new RegExp(`${OPEN}(\\d+)${CLOSE}`, 'g'))].map(
				(m) => cards[Number(m[1])]
			)
		})
	);
	// Abbildungen: ein Absatz nur aus einem Bild wird eine Figur mit Unterzeile (der Alt-Text).
	// Beginnt der Text mit „Web“ oder „App“, gilt das Bild nur für diese Plattform.
	out = out.replace(/<p><img src="([^"]+)" alt="([^"]*)"[^>]*><\/p>/g, (_, src, alt) => {
		const size = jpegSize(src);
		const platform = /^(Apps?|iOS|Android)\b/.test(alt) ? 'app' : /^Web\b/.test(alt) ? 'web' : '';
		// Die Exporte sind in doppelter Auflösung: halbe Breite ist die gezeichnete Größe.
		const dims = size
			? ` width="${Math.round(size.width / 2)}" height="${Math.round(size.height / 2)}"`
			: '';
		return `<figure class="doc-figure"${platform ? ` data-platform="${platform}"` : ''}><a class="doc-figure__media" href="${src}" target="_blank" rel="noopener" aria-label="Bild in voller Größe öffnen"><img src="${src}" alt="${alt}"${dims} loading="lazy"></a><figcaption><span>${alt}</span><span class="doc-figure__source">Bild aus Figma</span></figcaption></figure>`;
	});
	// Hinweise
	out = out.replace(
		/<blockquote>\s*<p><strong>([^<]+)<\/strong><\/p>([\s\S]*?)<\/blockquote>/g,
		(_, title, body) =>
			`<aside class="callout${/^Offen/.test(title) ? ' callout--warn' : ''}"><p class="callout__title">${title}</p>${body.trim()}</aside>`
	);
	// Beispielkästen
	out = out.replace(new RegExp(CODE_ONLY, 'g'), (match, code) => {
		const demo = decode(code).match(/^demo:(stacking|motion)$/)?.[1];
		if (demo) return blocks.add(toastDemo(/** @type {'stacking' | 'motion'} */ (demo)));
		const spec = parseSpec(code);
		return spec ? blocks.add({ type: 'example', ...example(spec) }) : match;
	});
	// Tabellen als Karte, mit Titelzeile, wenn ein kursiver Absatz direkt davor steht
	out = out.replace(
		/(?:<p><em>([^<]+)<\/em><\/p>\s*)?(<table>[\s\S]*?<\/table>)/g,
		(_, title, table) =>
			`<figure class="table-card">${title ? `<figcaption>${title}</figcaption>` : ''}<div class="table-card__scroll">${table}</div></figure>`
	);
	// Listen aus „Begriff: Angabe“
	out = out.replace(/<ul>\s*((?:<li>[\s\S]*?<\/li>\s*)+)<\/ul>/g, (match, items) => {
		const rows = [...items.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) =>
			m[1].match(/^([^<:]{2,24}): ([\s\S]+)$/)
		);
		if (rows.length < 2 || rows.some((r) => !r)) return match;
		return `<dl class="kv">${rows.map((r) => `<div><dt>${r?.[1]}</dt><dd>${r?.[2]}</dd></div>`).join('')}</dl>`;
	});
	// Plattform: Zeilen und Hinweise, die mit „Web“ oder „App“ (iOS, Android) beginnen, tragen ein
	// Merkmal; der Schalter der Seite blendet die jeweils andere Plattform aus.
	const platformOf = (/** @type {string} */ text) =>
		/^(Apps?|iOS|Android)\b/.test(text) ? 'app' : /^Web\b/.test(text) ? 'web' : '';
	out = out
		.replace(/<tr>(\s*<td>)([^<]*)/g, (match, open, text) => {
			const p = platformOf(text.trim());
			return p ? `<tr data-platform="${p}">${open}${text}` : match;
		})
		.replace(/<div><dt>([^<]*)<\/dt>/g, (match, text) => {
			const p = platformOf(text.trim());
			return p ? `<div data-platform="${p}"><dt>${text}</dt>` : match;
		})
		.replace(
			/<aside class="callout([^"]*)"><p class="callout__title">([^<]*)/g,
			(match, cls, text) => {
				const p = platformOf(text.trim());
				return p
					? `<aside class="callout${cls}" data-platform="${p}"><p class="callout__title">${text}`
					: match;
			}
		);
	// Nummerierte Regeln
	// Regeln: nummerierte Liste mit fettem Einstieg. Steht zwischen zwei Regeln ein Do / Don’t,
	// beginnt Markdown danach eine neue Liste (start="3"); der Zähler läuft dort weiter.
	out = out.replace(
		/<ol(?: start="(\d+)")?>(\s*<li><strong>)/g,
		(_, start, rest) =>
			`<ol class="rules"${start ? ` start="${start}" style="counter-reset: rule ${start - 1}"` : ''}>${rest}`
	);
	return out;
}
