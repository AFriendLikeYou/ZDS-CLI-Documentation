// @ts-check
// Einträge der Navigation, die nicht aus dem Manifest kommen. Seitenleiste und Suche lesen beide von hier.

/**
 * Für die Präsentation zeigt die Seitenleiste des Design-Systems vorerst nur Erste Schritte,
 * Grundlagen und die Kern-Komponenten (Atome und Moleküle) als eine Liste von A bis Z, ohne
 * Zwischenüberschriften. Organismen, Vorlagen und Werkzeug bleiben über Suche und Übersicht
 * erreichbar. Auf false stellen, und die Leiste zeigt wieder alles nach Ebene und Zweck.
 */
export const PRESENTATION = true;

/**
 * Kern-Komponenten für die Leiste der Präsentation: allgemeine Bausteine, die auch andere
 * Designsysteme (Carbon, Primer, Polaris, Material) als Grundausstattung führen, unabhängig vom
 * Inhalt. Redaktionelle und zusammengesetzte Bausteine (Teaser, Autorenliste, Player …) fehlen
 * hier bewusst; ihre Seiten gibt es weiter. Auswahl vom 02.12.2026, Ebene egal.
 */
export const CORE = [
	'accordion',
	'breadcrumbs',
	'button',
	'button-group',
	'checkbox',
	'date-picker',
	'filter-chips',
	'icon',
	'modal',
	'pager',
	'popover',
	'radio',
	'search-form',
	'select',
	'skip-link',
	'stepper',
	'tag',
	'text-button',
	'textarea',
	'toast-message',
	'toggle'
];

/**
 * Grundlagen: die Abschnitte der Token-Seite als eigene Einträge, dazu Icons, Logos, Bewegung und Layout.
 * @type {[path: string, hash: string, label: string][]}
 */
export const FOUNDATIONS = [
	['/product/tokens', 'farben', 'Farben'],
	['/product/tokens', 'typografie', 'Typografie'],
	['/product/tokens', 'abstaende', 'Abstände'],
	['/product/tokens', 'radien', 'Formen'],
	['/product/icons', '', 'Icons'],
	['/product/logos', '', 'Logos'],
	['/product/motion', '', 'Bewegung'],
	['/product/layout', '', 'Layout']
];

/**
 * @typedef {{ slug: string, title: string }} Doc
 * @typedef {{
 *   brand: Doc[],
 *   a11y: Doc[],
 *   docGroups: { title: string, items: Doc[] }[],
 *   layoutComponents: { slug: string, name: string, proposal?: boolean }[],
 *   componentLevels: { level: string, title: string, groups: { title: string, items: { slug: string, name: string }[] }[] }[],
 *   tools: { slug: string, name: string }[],
 *   templates: { pages: { name: string, title: string }[], blocks: { name: string, title: string }[] }
 * }} SiteNav
 * @typedef {{ label: string, href: string, area: string }} SearchEntry
 */

/**
 * Alle Seiten in einer Liste für die Suche (⌘K), in der Reihenfolge der Seitenleisten.
 * @param {SiteNav} nav
 * @returns {SearchEntry[]}
 */
export function searchIndex(nav) {
	/** @type {SearchEntry[]} */
	const list = [{ label: 'Startseite', href: '/', area: 'Übersicht' }];
	list.push({ label: 'Übersicht', href: '/brand', area: 'Brandhub' });
	for (const p of nav.brand)
		list.push({ label: p.title, href: `/brand/${p.slug}`, area: 'Brandhub' });
	list.push({ label: 'Übersicht', href: '/product', area: 'Design-System' });
	for (const g of nav.docGroups)
		for (const d of g.items)
			list.push({ label: d.title, href: `/docs/${d.slug}`, area: 'Design-System' });
	for (const [path, hash, label] of FOUNDATIONS)
		list.push({ label, href: hash ? `${path}#${hash}` : path, area: 'Design-System' });
	const components = [
		...nav.layoutComponents,
		...nav.componentLevels.flatMap((l) => l.groups.flatMap((g) => g.items)),
		...nav.tools
	];
	for (const c of components)
		list.push({ label: c.name, href: `/components/${c.slug}`, area: 'Design-System' });
	list.push({ label: 'Vorlagen', href: '/templates', area: 'Design-System' });
	for (const t of [...nav.templates.pages, ...nav.templates.blocks])
		list.push({ label: t.title, href: `/templates/${t.name}`, area: 'Design-System' });
	list.push({ label: 'Übersicht', href: '/accessibility', area: 'Accessibility' });
	for (const d of nav.a11y)
		list.push({ label: d.title, href: `/docs/${d.slug}`, area: 'Accessibility' });
	return list;
}
