import { error } from '@sveltejs/kit';
import { BRAND } from '$lib/server/brand.js';

export const prerender = true;
export const entries = () => BRAND.map(({ slug }) => ({ slug }));

export function GET({ params }) {
	const p = BRAND.find((x) => x.slug === params.slug);
	if (!p) error(404, 'Nicht gefunden.');
	return new Response(`# ${p.title}\n\n${p.summary ? `> ${p.summary}\n\n` : ''}${p.body}\n`, {
		headers: { 'content-type': 'text/markdown; charset=utf-8' }
	});
}
