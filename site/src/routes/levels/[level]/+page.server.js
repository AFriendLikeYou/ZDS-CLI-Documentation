import { error } from '@sveltejs/kit';
import { instantiate } from '@zeitonline/zds/instantiate';
import { EMBEDDED_ATOMS, LEVELS, LISTED, renderable } from '$lib/server/data.js';

/** Übersichtsseiten nur für die drei Ebenen der Komponenten; Layout und Werkzeug stehen woanders. */
const PAGES = ['atom', 'molecule', 'organism'];
/** Zweck-Gruppen wie in der Seitenleiste: vom Seitenrahmen nach innen. */
const GROUP_ORDER = [
	'Navigation',
	'Inhalt',
	'Aktionen',
	'Formular',
	'Rückmeldung',
	'Medien',
	'Layout'
];
const rank = (/** @type {string} */ g) => {
	const i = GROUP_ORDER.indexOf(g);
	return i === -1 ? GROUP_ORDER.length : i;
};

export const entries = () => PAGES.map((level) => ({ level }));

export function load({ params }) {
	const meta = LEVELS.find((l) => l.level === params.level);
	if (!meta || !PAGES.includes(params.level)) error(404, `Keine Ebene „${params.level}“.`);
	const list = LISTED.filter((c) => c.level === params.level);
	const groups = Object.entries(Object.groupBy(list, (c) => c.category))
		.sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b, 'de'))
		.map(([title, items = []]) => ({
			title,
			items: items
				.sort((a, b) => a.name.localeCompare(b.name, 'de'))
				.map((c) => ({
					slug: c.slug,
					name: c.name,
					summary: c.summary,
					preview: c.preview,
					proposal: Boolean(c.proposal),
					html: instantiate(renderable(c))
				}))
		}));
	return {
		meta,
		count: list.length,
		groups,
		levels: LEVELS.filter((l) => PAGES.includes(l.level)).map(({ level, name }) => ({
			level,
			name
		})),
		embedded: params.level === 'atom' ? EMBEDDED_ATOMS : [],
		names: Object.fromEntries(LISTED.map((c) => [c.slug, c.name]))
	};
}
