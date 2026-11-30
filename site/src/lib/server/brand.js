// @ts-check
/**
 * Brandhub — redaktionelle Seiten der WEBSITE, getrennt vom Paket.
 *
 * Sie liegen unter docs/content/brand/*.md (Sveltia-Sammlung „Brandhub“) und
 * brauchen weder Paket-Build noch Release: speichern, und die Seite zeigt es.
 * Vom Paket nutzen sie nur öffentliche Teile — die Tokens als Daten und die
 * Komponenten aus dem Manifest —, damit Marke und Produkt dieselben Werte zeigen.
 */
import tokens from '@zeitonline/zds/dist/tokens.json';
import { splitFrontmatter } from '@zeitonline/zds/frontmatter';
import { escapeHtml, instantiate } from '@zeitonline/zds/instantiate';
import { parse } from 'yaml';
import markenfarbenRaw from '/content/markenfarben.yml?raw';
import galerienRaw from '/content/bildergalerien.yml?raw';
import downloadsRaw from '/content/downloads.yml?raw';
import { statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { blockList } from '$lib/server/blocks.js';
import { findComponent, renderable } from '$lib/server/data.js';
import { renderMarkdown } from '$lib/server/markdown.js';

const MONTH = { month: 'long', year: 'numeric' };
/**
 * „04.06.2025“ oder „2025-06-04“ → „Juni 2025“, wie bei den Leitfäden; anderes bleibt, wie es ist.
 * @param {string} text
 */
function monthYear(text) {
	const de = text.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
	const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
	const [y, m] = de ? [de[3], de[2]] : iso ? [iso[1], iso[2]] : [];
	return y ? new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('de-DE', MONTH) : text;
}

/**
 * Stand einer Seite: Monat der letzten Änderung laut Git („November 2026“), wie bei den Leitfäden.
 * In der Redaktion lässt er sich mit „Stand“ überschreiben. Ohne Git oder in einer flachen Kopie
 * (dort hätte jede Datei das Datum des letzten Commits) bleibt er leer.
 * @param {string} file Pfad relativ zu site/
 */
function lastChange(file) {
	try {
		const git = (/** @type {string[]} */ ...args) =>
			execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
		if (git('rev-parse', '--is-shallow-repository') === 'true') return '';
		const iso = git('log', '-1', '--format=%cI', '--', file);
		return iso ? new Date(iso).toLocaleDateString('de-DE', MONTH) : '';
	} catch {
		return '';
	}
}

const files = import.meta.glob('/content/brand/*.md', {
	eager: true,
	query: '?raw',
	import: 'default'
});

export const BRAND = Object.entries(files)
	.map(([path, raw]) => {
		const slug = (path.split('/').at(-1) ?? '').replace(/\.md$/, '');
		const { data, body } = splitFrontmatter(/** @type {string} */ (raw));
		return {
			slug,
			title: data.title ?? slug,
			order: data.order ?? 99,
			...data,
			updated: data.updated
				? monthYear(String(data.updated))
				: lastChange(`content/brand/${slug}.md`),
			body
		};
	})
	.sort((a, b) => a.order - b.order);

/**
 * Live-Bausteine, je auf eigener Zeile:
 *   {{farben:background}}                        Farbfelder aus den Tokens (hell · dunkel)
 *   {{komponente:button variant=zplus label=Z+}} eine echte Komponente aus dem Paket
 *   {{markenfarben:Akzente}}                     Corporate-Farben mit Druckwerten (content/markenfarben.yml)
 */
const DIRECTIVE = /^\{\{(\w+):([^}]*)\}\}\s*$/gm;

/** @param {string} group */
function swatches(group) {
	const list = tokens.filter(
		(t) => t.name.startsWith(`--z-ds-color-${group}-`) && !t.name.endsWith('--rgb')
	);
	if (!list.length) return null;
	return `<div class="swatches">${list
		.map(
			(t) => `<figure class="swatch-card">
<div class="swatch-card__chips"><span style="background:${escapeHtml(t.light)}" title="hell"></span><span style="background:${escapeHtml(t.dark)}" title="dunkel"></span></div>
<figcaption><code>${escapeHtml(t.name.replace('--z-ds-color-', ''))}</code><span>${escapeHtml(t.light)}${t.dark !== t.light ? ` · ${escapeHtml(t.dark)}` : ''}</span></figcaption>
</figure>`
		)
		.join('')}</div>`;
}

/** @param {string} args 'button variant=zplus label=Z+ lesen' */
function component(args) {
	const [slug, ...rest] = args.trim().split(/\s+/);
	const c = findComponent(slug);
	if (!c) return null;
	/** @type {Record<string, string|boolean>} */
	const values = {};
	for (const m of rest.join(' ').matchAll(/(\w+)=((?:(?!\s\w+=).)+)/g))
		values[m[1]] = m[2] === 'true' ? true : m[2] === 'false' ? false : m[2];
	return `<div class="live-block"><div class="stage zds-stage--light${c.preview === 'fill' ? ' stage--fill' : ''}${c.preview === 'frame' ? ' stage--frame' : ''}">${instantiate(renderable(c), values)}</div><a class="live-block__link" href="/components/${c.slug}">${escapeHtml(c.name)} im Designsystem →</a></div>`;
}

/** Platzhalter, an dem die Seite den interaktiven Schrift-Playground einsetzt. */

/** Schriftgrößen-Skala aus den Tokens, jede Stufe in ihrer echten Größe. */
function fontScale() {
	return `<div class="type-scale">${tokens
		.filter((t) => /^--z-ds-fontsize-\d+$/.test(t.name))
		.map((t) => {
			const px = Math.round(parseFloat(t.light) * 16);
			return `<div class="type-scale__row"><code>${escapeHtml(t.name.replace('--z-ds-', ''))}</code><span class="type-scale__value">${px} px</span><span class="type-scale__sample" style="font-size:var(${t.name})">Die Zeit</span></div>`;
		})
		.join('')}</div>`;
}

/** @param {string} args */
const typeBlock = (args) => (args === 'groessen' ? fontScale() : null);

/** Vektorgrafiken (content/grafiken/*.svg) — eingebettet, damit sie die Textfarbe und damit Hell/Dunkel übernehmen. */
const graphics = import.meta.glob('/content/grafiken/*.svg', {
	eager: true,
	query: '?raw',
	import: 'default'
});
/** @param {string} name */
const graphic = (name) => {
	const svg = graphics[`/content/grafiken/${name}.svg`];
	return svg ? `<figure class="brand-graphic-figure">${svg}</figure>` : null;
};

/** Bildergalerien aus content/bildergalerien.yml — Bilder und Texte pflegt die Redaktion. */
const galleries = parse(galerienRaw)?.galerien ?? [];
// Bewertete Bilder werden zu denselben Do/Don’t-Karten wie in den Leitfäden.
const RATING = {
	erlaubt: { label: 'Erlaubt', tone: 'do' },
	'nicht-erlaubt': { label: 'Nicht erlaubt', tone: 'dont' },
	abnahme: { label: 'Nur nach Abnahme', tone: 'check' }
};
/**
 * Galerie als Baustein: bewertete Bilder werden Do/Don’t-Karten (DoDont.svelte).
 * @param {string} id
 * @returns {import('./blocks.js').Block | null}
 */
function gallery(id) {
	const g = galleries.find((/** @type {any} */ x) => x.id === id);
	if (!g) return null;
	return {
		type: 'gallery',
		ratio: g.format ? String(g.format).replace('/', ' / ') : undefined,
		items: g.bilder.map((/** @type {any} */ b) => {
			const r = RATING[/** @type {keyof typeof RATING} */ (b.bewertung)];
			const image = `<img src="${escapeHtml(b.bild)}" alt="${escapeHtml(b.alt ?? '')}" loading="lazy">`;
			const caption = `<p>${escapeHtml(b.text ?? '')}</p>${b.quelle ? `<span class="image-gallery__source">${escapeHtml(b.quelle)}</span>` : ''}`;
			return {
				image,
				caption,
				card: r ? { tone: r.tone, label: r.label, example: image, note: caption } : undefined
			};
		})
	};
}

/** Downloads aus content/downloads.yml — Dateien liegen unter static/downloads/. */
const downloadGroups = parse(downloadsRaw)?.gruppen ?? [];
/** @param {string} path '/downloads/logo/x.svg' → '70 KB', oder '' wenn die Datei fehlt */
const fileSize = (path) => {
	try {
		const kb = statSync(join('static', path)).size / 1024;
		return kb > 1024
			? `${(kb / 1024).toFixed(1).replace('.', ',')} MB`
			: `${Math.max(1, Math.round(kb))} KB`;
	} catch {
		return '';
	}
};
/** @param {string} title Gruppentitel aus downloads.yml */
function downloads(title) {
	const group = downloadGroups.find((/** @type {any} */ g) => g.titel === title);
	if (!group) return null;
	return `<div class="download-list">${group.dateien
		.map((/** @type {any} */ d) => {
			const files = (d.formate ?? []).filter((/** @type {any} */ f) => fileSize(f.datei));
			const state = files.length ? '' : d.anfrage ? 'Auf Anfrage' : 'Ausstehend';
			const preview = d.vorschau
				? `<div class="download-card__preview download-card__preview--${d.hintergrund === 'dunkel' ? 'dark' : 'light'}"><img src="${escapeHtml(d.vorschau)}" alt=""></div>`
				: '';
			const actions = files.length
				? `<div class="download-card__actions">${files
						.map(
							(/** @type {any} */ f) =>
								`<a class="action" href="${escapeHtml(f.datei)}" download>${escapeHtml(f.format)} <small>${fileSize(f.datei)}</small></a>`
						)
						.join('')}</div>`
				: `<p class="download-card__state">${state}${d.anfrage ? ` · ${escapeHtml(d.anfrage)}` : ''}</p>`;
			return `<article class="download-card${files.length ? '' : ' download-card--pending'}">${preview}<div class="download-card__body"><h3>${escapeHtml(d.titel)}</h3>${d.beschreibung ? `<p>${escapeHtml(d.beschreibung)}</p>` : ''}${d.hinweis ? `<p class="download-card__note">${escapeHtml(d.hinweis)}</p>` : ''}${actions}</div></article>`;
		})
		.join('')}</div>`;
}

/** Corporate-Farben aus content/markenfarben.yml — Druckwerte pflegt die Redaktion. */
const brandColors = parse(markenfarbenRaw)?.gruppen ?? [];

/** @param {string} hex '#B91109' → 'R 185 · G 17 · B 9' */
const rgbOf = (hex) => {
	const n = hex.replace('#', '');
	return ['R', 'G', 'B']
		.map((c, i) => `${c} ${parseInt(n.slice(i * 2, i * 2 + 2), 16)}`)
		.join(' · ');
};

/** @param {string} title Gruppentitel aus markenfarben.yml */
function brandSwatches(title) {
	const group = brandColors.find((/** @type {any} */ g) => g.titel === title);
	if (!group) return null;
	const row = (/** @type {string} */ label, /** @type {string|undefined} */ value) =>
		`<dt>${label}</dt><dd${value ? '' : ' class="brand-swatch__missing"'}>${value ? escapeHtml(value) : 'ausstehend'}</dd>`;
	return `<div class="swatches swatches--brand">${group.farben
		.map(
			(/** @type {any} */ f) => `<figure class="swatch-card brand-swatch">
<div class="swatch-card__chips"><span style="background:${escapeHtml(f.hex)}"></span></div>
<figcaption><strong>${escapeHtml(f.name)}</strong><dl class="brand-swatch__values">${row('HEX', f.hex)}${row('RGB', rgbOf(f.hex))}${row('CMYK', f.cmyk)}${row('RAL', f.ral)}${row('Pantone', f.pantone)}</dl>${f.hinweis ? `<span>${escapeHtml(f.hinweis)}</span>` : ''}</figcaption>
</figure>`
		)
		.join('')}</div>`;
}

/** @param {string} body */
export function renderBrand(body) {
	const blocks = blockList();
	const html = body.replace(DIRECTIVE, (match, kind, args) => {
		// Galerie und Schrift-Playground zeichnet Svelte (Blocks.svelte), der Rest bleibt HTML.
		if (kind === 'bilder') {
			const g = gallery(args.trim());
			if (g) return `\n\n${blocks.add(g)}\n\n`;
		}
		if (kind === 'schrift' && args.trim() === 'playground')
			return `\n\n${blocks.add({ type: 'fontPlayground' })}\n\n`;
		const block =
			kind === 'farben'
				? swatches(args.trim())
				: kind === 'komponente'
					? component(args)
					: kind === 'downloads'
						? downloads(args.trim())
						: kind === 'grafik'
							? graphic(args.trim())
							: kind === 'markenfarben'
								? brandSwatches(args.trim())
								: kind === 'schrift'
									? typeBlock(args.trim())
									: null;
		return block
			? `\n\n${block}\n\n`
			: `\n\n<p class="directive-error">Unbekannter Baustein: <code>${escapeHtml(match.trim())}</code></p>\n\n`;
	});
	return blocks.split(renderMarkdown(html));
}
