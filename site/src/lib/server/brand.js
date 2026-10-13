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
import { escapeHtml, instantiate } from '@zeitonline/zds/instantiate';
import { parse } from 'yaml';
import { findComponent } from '$lib/server/data.js';
import { renderMarkdown } from '$lib/server/markdown.js';

const files = import.meta.glob('/content/brand/*.md', {
	eager: true,
	query: '?raw',
	import: 'default'
});

/** @param {string} raw */
function splitFrontmatter(raw) {
	const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
	return m
		? { data: parse(m[1]) ?? {}, body: raw.slice(m[0].length).trim() }
		: { data: {}, body: raw.trim() };
}

export const BRAND = Object.entries(files)
	.map(([path, raw]) => {
		const slug = (path.split('/').at(-1) ?? '').replace(/\.md$/, '');
		const { data, body } = splitFrontmatter(/** @type {string} */ (raw));
		return { slug, title: data.title ?? slug, order: data.order ?? 99, ...data, body };
	})
	.sort((a, b) => a.order - b.order);

/**
 * Live-Bausteine, je auf eigener Zeile:
 *   {{farben:background}}                        Farbfelder aus den Tokens (hell · dunkel)
 *   {{komponente:button variant=zplus label=Z+}} eine echte Komponente aus dem Paket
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
	return `<div class="live-block"><div class="stage zds-stage--light${c.preview === 'fill' ? ' stage--fill' : ''}${c.preview === 'frame' ? ' stage--frame' : ''}">${instantiate(c, values)}</div><a class="live-block__link" href="/components/${c.slug}">${escapeHtml(c.name)} im Designsystem →</a></div>`;
}

/** @param {string} body */
export function renderBrand(body) {
	const html = body.replace(DIRECTIVE, (match, kind, args) => {
		const block =
			kind === 'farben' ? swatches(args.trim()) : kind === 'komponente' ? component(args) : null;
		return block
			? `\n\n${block}\n\n`
			: `\n\n<p class="directive-error">Unbekannter Baustein: <code>${escapeHtml(match.trim())}</code></p>\n\n`;
	});
	return renderMarkdown(html);
}
