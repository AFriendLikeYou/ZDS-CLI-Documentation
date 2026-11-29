import { TEMPLATES } from '$lib/server/data.js';

/** Vorlagen aus dem Paket: ganze Seiten und Blocks, mit fertigem Markup für die Vorschau. */
const card = ({ name, title, category, description, uses, html }) => ({
	name,
	title,
	category,
	description,
	uses,
	html
});

export const load = () => ({
	pages: TEMPLATES.filter((t) => t.kind === 'page').map(card),
	blocks: TEMPLATES.filter((t) => t.kind !== 'page').map(card)
});
