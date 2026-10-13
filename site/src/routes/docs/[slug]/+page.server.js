import { error } from '@sveltejs/kit';
import { DOCS } from '$lib/server/data.js';
import { renderMarkdown } from '$lib/server/markdown.js';

export const entries = () => DOCS.map((d) => ({ slug: d.slug }));

export function load({ params }) {
	const doc = DOCS.find((d) => d.slug === params.slug);
	if (!doc) error(404, `Kein Leitfaden „${params.slug}“.`);
	const { body, ...meta } = doc;
	return { doc: meta, html: renderMarkdown(body) };
}
