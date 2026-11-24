import { error } from '@sveltejs/kit';
import { DOCS } from '$lib/server/data.js';
import { renderGuide } from '$lib/server/guide.js';

export const entries = () => DOCS.map((d) => ({ slug: d.slug }));

export function load({ params }) {
	const doc = DOCS.find((d) => d.slug === params.slug);
	if (!doc) error(404, `Kein Leitfaden „${params.slug}“.`);
	const { body, ...meta } = doc;
	// Zur Checkliste verweist jeder Leitfaden desselben Bereichs, wenn es dort eine gibt.
	const checklist = DOCS.find(
		(d) => d.category === doc.category && /checklist/i.test(d.slug) && d.slug !== doc.slug
	);
	return {
		doc: meta,
		html: renderGuide(body),
		checklist: checklist ? { slug: checklist.slug, title: checklist.title } : null
	};
}
