import { error } from '@sveltejs/kit';
import { BRAND, FONT_PLAYGROUND, renderBrand } from '$lib/server/brand.js';

export const entries = () => BRAND.map(({ slug }) => ({ slug }));

export function load({ params }) {
	const page = BRAND.find((p) => p.slug === params.slug);
	if (!page) error(404, `Keine Seite „${params.slug}“.`);
	const { body, ...meta } = page;
	// Interaktive Bausteine teilen den Text; die Seite setzt sie dazwischen ein.
	return { page: meta, parts: renderBrand(body).split(FONT_PLAYGROUND) };
}
