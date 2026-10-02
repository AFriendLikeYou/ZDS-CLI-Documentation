import { error } from '@sveltejs/kit';
import { marked } from 'marked';
import { DOCS } from '$lib/data.js';

export const entries = () => DOCS.map((d) => ({ slug: d.slug }));

export function load({ params }) {
	const doc = DOCS.find((d) => d.slug === params.slug);
	if (!doc) error(404, `Kein Leitfaden „${params.slug}“.`);
	const { body, ...meta } = doc;
	return { doc: meta, html: marked.parse(body, { async: false }) };
}
