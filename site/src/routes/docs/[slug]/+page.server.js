import { error } from '@sveltejs/kit';
import { DOCS } from '$lib/server/data.js';
import { anchor, renderGuide } from '$lib/server/guide.js';

export const entries = () => DOCS.map((d) => ({ slug: d.slug }));

/**
 * Passende Kapitel der Checklisten-Seite desselben Bereichs: „Checklist statische Medien“ gehört
 * zu „Barrierefreie Medien“, weil der Titel das Thema enthält oder auf dasselbe Wort endet.
 * @param {(typeof DOCS)[number]} doc
 */
function checklists(doc) {
	const page = DOCS.find(
		(d) => d.category === doc.category && /checklist/i.test(d.slug) && d.slug !== doc.slug
	);
	if (!page) return [];
	const lastWord = doc.title.split(' ').at(-1);
	return [...page.body.matchAll(/^## (.+)$/gm)]
		.map(([, title]) => title.trim())
		.filter((title) => {
			const topic = title.replace(/^Checklist\s+/i, '');
			return doc.title.includes(topic) || topic.endsWith(lastWord);
		})
		.map((title) => ({ title, slug: page.slug, hash: anchor(title) }));
}

export function load({ params }) {
	const doc = DOCS.find((d) => d.slug === params.slug);
	if (!doc) error(404, `Kein Leitfaden „${params.slug}“.`);
	const { body, ...meta } = doc;
	return { doc: meta, blocks: renderGuide(body), checklists: checklists(doc) };
}
