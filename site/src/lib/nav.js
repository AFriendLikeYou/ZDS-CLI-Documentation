// @ts-check
// Einträge der Navigation, die nicht aus dem Manifest kommen. Seitenleiste und Suche lesen beide von hier.

/**
 * Grundlagen: die Abschnitte der Token-Seite als eigene Einträge, dazu Icons und Bewegung.
 * @type {[path: string, hash: string, label: string][]}
 */
export const FOUNDATIONS = [
	['/product/tokens', 'farben', 'Farben'],
	['/product/tokens', 'typografie', 'Typografie'],
	['/product/tokens', 'abstaende', 'Abstände'],
	['/product/tokens', 'radien', 'Formen'],
	['/product/icons', '', 'Icons'],
	['/product/motion', '', 'Bewegung']
];

/**
 * @typedef {{ slug: string, title: string }} Doc
 * @typedef {{
 *   brand: Doc[],
 *   a11y: Doc[],
 *   docGroups: { title: string, items: Doc[] }[],
 *   componentGroups: { title: string, items: { slug: string, name: string }[] }[],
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
	for (const g of nav.componentGroups)
		for (const c of g.items)
			list.push({ label: c.name, href: `/components/${c.slug}`, area: 'Design-System' });
	list.push({ label: 'Vorlagen', href: '/templates', area: 'Design-System' });
	for (const t of [...nav.templates.pages, ...nav.templates.blocks])
		list.push({ label: t.title, href: `/templates/${t.name}`, area: 'Design-System' });
	list.push({ label: 'Übersicht', href: '/accessibility', area: 'Accessibility' });
	for (const d of nav.a11y)
		list.push({ label: d.title, href: `/docs/${d.slug}`, area: 'Accessibility' });
	return list;
}
