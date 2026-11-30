import { BRAND } from '$lib/server/brand.js';
import { DOCS, LISTED, TEMPLATES, VERSION } from '$lib/server/data.js';

const A11Y = 'Accessibility';
/**
 * Ebenen nach Atomic Design (Entscheidung 29.11.2026): Die Seitenleiste gliedert Komponenten nach
 * `level`, darin nach Zweck (`category`), darin alphabetisch. Layout-Bausteine stehen unter
 * Grundlagen, Hilfsmittel wie der Gap Marker am Ende.
 */
const LEVELS = [
	{ level: 'atom', title: 'Atome' },
	{ level: 'molecule', title: 'Moleküle' },
	{ level: 'organism', title: 'Organismen' }
];
/** Zweck-Gruppen innerhalb einer Ebene: vom Seitenrahmen nach innen, Unbekanntes alphabetisch dahinter. */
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
/** @param {{ slug: string, name: string, proposal?: unknown }[]} list */
const byName = (list) =>
	list
		// proposal: Entwurf ohne Figma-Vorlage; die Leiste kennzeichnet ihn.
		.map(({ slug, name, proposal }) => ({ slug, name, proposal: Boolean(proposal) }))
		.sort((a, b) => a.name.localeCompare(b.name, 'de'));

// Nur, was die Menüs brauchen; das Manifest selbst bleibt auf dem Server.
const nav = {
	brand: BRAND.map(({ slug, title }) => ({ slug, title })),
	// Accessibility ist ein eigener Bereich mit eigener Leiste.
	a11y: DOCS.filter((d) => d.category === A11Y).map(({ slug, title }) => ({ slug, title })),
	// Leitfäden des Design-Systems nach Bereich, Reihenfolge wie im Paket.
	docGroups: Object.entries(
		Object.groupBy(
			DOCS.filter((d) => d.category !== A11Y),
			(d) => d.category
		)
	).map(([title, items = []]) => ({
		title,
		items: items.map(({ slug, title }) => ({ slug, title }))
	})),
	// Layout-Bausteine (Seitengerüst) unter Grundlagen.
	layoutComponents: byName(LISTED.filter((c) => c.level === 'layout')),
	// Komponenten nach Ebene, darin nach Zweck, darin alphabetisch.
	componentLevels: LEVELS.map(({ level, title }) => ({
		level,
		title,
		groups: Object.entries(
			Object.groupBy(
				LISTED.filter((c) => c.level === level),
				(c) => c.category
			)
		)
			.sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b, 'de'))
			.map(([group, items = []]) => ({ title: group, items: byName(items) }))
	})).filter((l) => l.groups.length),
	// Hilfsmittel außerhalb der Ebenen.
	tools: byName(LISTED.filter((c) => c.level === 'tool')),
	// Vorlagen wie bei Astryx: ganze Seiten und Blocks (Kombinationen weniger Komponenten).
	templates: {
		pages: TEMPLATES.filter((t) => t.kind === 'page').map(({ name, title }) => ({ name, title })),
		blocks: TEMPLATES.filter((t) => t.kind !== 'page').map(({ name, title }) => ({ name, title }))
	}
};

export const load = () => ({ version: VERSION, nav });
