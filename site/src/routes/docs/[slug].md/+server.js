import { error } from '@sveltejs/kit';
import { DOCS } from '$lib/server/data.js';

export const prerender = true;
export const entries = () => DOCS.map((d) => ({ slug: d.slug }));

export function GET({ params }) {
	const d = DOCS.find((x) => x.slug === params.slug);
	if (!d) error(404, 'Nicht gefunden.');
	return new Response(`# ${d.title}\n\n> ${d.summary}\n\n${d.body}\n`, {
		headers: { 'content-type': 'text/markdown; charset=utf-8' }
	});
}
