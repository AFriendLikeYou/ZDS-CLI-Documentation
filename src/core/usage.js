// @ts-check
// Was eine Seite benutzt und was sie erfindet, aus dem Code gezählt (nach Christine Vallaure: „a
// short list of what it used and what it had to make up“). Weil die Liste aus dem Markup entsteht,
// kann sie nicht vom Code abweichen; Agenten hängen sie an ihren Bericht.

import { parse } from 'node-html-parser';
import { FORMATS } from '../foundations/layout.js';

/** Klassen der Grundlagen (Bildformate): gehören zum Paket, sind also nicht erfunden. */
const FOUNDATION_CLASSES = new Set(FORMATS.flatMap((f) => [f.mobile, f.desktop]));

/** Voriges Element auf derselben Ebene (Textknoten zählen nicht). @param {any} el */
const previousElement = (el) => {
	const siblings = (el.parentNode?.childNodes ?? []).filter(
		(/** @type {any} */ n) => n.nodeType === 1
	);
	return siblings[siblings.indexOf(el) - 1] ?? null;
};

/** Elemente, die nicht zum sichtbaren Inhalt gehören. */
const SKIP = new Set([
	'html',
	'head',
	'body',
	'script',
	'style',
	'link',
	'meta',
	'title',
	'noscript',
	'br',
	'template'
]);

/** Gliederung, die zum Formular oder zur Seite gehört und kein eigenes Aussehen erfindet. */
const STRUCTURE = new Set(['main', 'form', 'fieldset', 'legend', 'label']);

/**
 * @typedef {{ slug: string, name: string, count: number, total?: number, parts: string[], variants: string[] }} UsedComponent
 * @typedef {{
 *   components: UsedComponent[],
 *   blocks: string[],
 *   plain: { tag: string, count: number }[],
 *   drafts: { name: string, count: number, classes: string[] }[],
 *   gaps: string[],
 *   ownClasses: string[],
 *   unknown: string[]
 * }} Usage
 */

/**
 * @param {string} html
 * @param {import('./types.js').ComponentDef[]} defs
 * @param {string[]} [blockNames] Blocks aus den Vorlagen: Ihre Hülle trägt den Namen als Klasse
 *   (class="newsletter-form") und ist kein eigener Seitenabschnitt (Runde 21).
 * @returns {Usage}
 */
export function usageOf(html, defs, blockNames = []) {
	const blockSet = new Set(blockNames);
	const blocks = new Set();
	const root = parse(String(html ?? ''), { comment: false });
	const byRoot = new Map(defs.filter((d) => d.status !== 'test').map((d) => [d.root, d]));
	// Alle Klassen, die zu einer Komponente gehören (Wurzel, Teile, Varianten, Zusatzklassen).
	const known = new Set(defs.flatMap((d) => [d.root, ...(d.extraClasses ?? [])]).filter(Boolean));
	// Layout-Behälter (Seite, Abschnitt, Raster, Stack, Karussell) verdecken einfaches HTML nicht: Eine selbst
	// gebaute Überschrift in einem Abschnitt ist trotzdem erfunden (Runde 22, Konto-Seite).
	const containers = new Set(
		defs
			.filter((d) => /** @type {any} */ (d).level === 'layout' || d.slug === 'carousel')
			.map((d) => d.root)
	);
	const ownerOf = (/** @type {string} */ cls) =>
		[...byRoot.keys()]
			.filter((r) => cls === r || cls.startsWith(`${r}__`) || cls.startsWith(`${r}--`))
			.sort((a, b) => b.length - a.length)[0];

	/** @type {Map<string, UsedComponent>} */
	const used = new Map();
	/** @type {Map<string, number>} */
	const plain = new Map();
	/** @type {Map<string, { name: string, count: number, classes: Set<string> }>} */
	const drafts = new Map();
	const gaps = new Set();
	const own = new Set();
	const unknown = new Set();

	/** @param {any} el @param {boolean} inComponent @param {string | null} draft */
	const walk = (el, inComponent, draft) => {
		for (const child of el.childNodes ?? []) {
			if (child.nodeType !== 1) continue;
			const tag = child.tagName.toLowerCase();
			if (SKIP.has(tag) && tag !== 'html' && tag !== 'body' && tag !== 'head') continue;
			// Icons und Sprites gehören zum Paket; ihr Innenleben zählt nicht.
			if (tag === 'svg') continue;
			const classes = (child.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
			const name = child.getAttribute('data-zds-draft');
			let here = draft;
			if (name) {
				here = name;
				const d = drafts.get(name) ?? { name, count: 0, classes: new Set() };
				d.count++;
				drafts.set(name, d);
			}
			const gap = child.getAttribute('data-zds-gap');
			if (gap) gaps.add(gap);
			let isComponent = false;
			for (const cls of classes) {
				const rootClass = byRoot.has(cls) ? cls : ownerOf(cls);
				if (rootClass) {
					const def = /** @type {any} */ (byRoot.get(rootClass));
					const entry = used.get(def.slug) ?? {
						slug: def.slug,
						name: def.name,
						count: 0,
						parts: [],
						variants: []
					};
					if (cls === rootClass) {
						// Eine Wiederholung in einer Liste (Teaser unter Teaser) ist dieselbe Stelle.
						// In Listen steht der Baustein allein in seinem <li>: dann das Listenelement vergleichen.
						let node = child;
						for (let up = 0; up < 2 && !previousElement(node) && node.parentNode?.tagName; up++)
							node = node.parentNode;
						const prev = previousElement(node);
						const repeat =
							prev &&
							(prev.classList?.contains(rootClass) ||
								Boolean(prev.querySelector?.(`.${rootClass}`)));
						if (!repeat) entry.count++;
						entry.total = (entry.total ?? 0) + 1;
						if (!containers.has(rootClass)) isComponent = true;
					} else if (cls.startsWith(`${rootClass}__`)) {
						const part = cls.slice(rootClass.length + 2).replace(/--.*$/, '');
						if (!entry.parts.includes(part)) entry.parts.push(part);
					} else {
						const variant = cls.slice(rootClass.length + 2);
						if (!entry.variants.includes(variant)) entry.variants.push(variant);
					}
					used.set(def.slug, entry);
				} else if ([...blockSet].some((b) => cls === b || cls.startsWith(`${b}__`))) {
					if (blockSet.has(cls)) blocks.add(cls);
				} else if (cls.startsWith('z-') && !known.has(cls) && !FOUNDATION_CLASSES.has(cls)) {
					// Entwürfe tragen z-<name>: das ist gewollt und steht beim Entwurf.
					if (here) drafts.get(here)?.classes.add(cls);
					else unknown.add(cls);
				} else if (
					!cls.startsWith('z-') &&
					!/^(?:svg-symbol|visually-hidden|js|no-js)$/.test(cls)
				) {
					if (here) drafts.get(here)?.classes.add(cls);
					else own.add(cls);
				}
			}
			const inside = inComponent || isComponent;
			// Nur Markup ohne Klasse des Systems zählt als einfach; Teile eines Behälters (z-section__title) nicht.
			const classed = classes.some((c) => c.startsWith('z-') || blockSet.has(c));
			// Reine Hülle um Bausteine (<li> um einen Themen-Link): kein eigenes Aussehen, zählt nicht.
			const kids = (child.childNodes ?? []).filter((/** @type {any} */ n) => n.nodeType === 1);
			const wrapper =
				kids.length > 0 &&
				kids.every((/** @type {any} */ k) => /(^|\s)z-/.test(k.getAttribute('class') ?? ''));
			if (!inside && !here && !classed && !wrapper && !SKIP.has(tag) && !STRUCTURE.has(tag))
				plain.set(tag, (plain.get(tag) ?? 0) + 1);
			walk(child, inside, here);
		}
	};
	walk(root, false, null);

	return {
		components: [...used.values()].filter((c) => c.count > 0).sort((a, b) => b.count - a.count),
		blocks: [...blocks],
		plain: [...plain].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count),
		drafts: [...drafts.values()].map((d) => ({ ...d, classes: [...d.classes] })),
		gaps: [...gaps],
		ownClasses: [...own],
		unknown: [...unknown]
	};
}

/**
 * Die Liste als Text unter dem Bericht.
 * @param {Usage} u
 */
/** Lange Aufzählungen kürzen: die ersten Einträge und die Zahl. @param {string[]} list @param {number} [max] */
const short = (list, max = 5) =>
	list.length > max ? `${list.slice(0, max - 1).join(', ')} … (${list.length})` : list.join(', ');

export function usageText(u) {
	const lines = ['Benutzt und erfunden (aus dem Code gezählt):', ''];
	if (u.components.length) {
		lines.push(
			'Wiederholte Einträge einer Liste (Teaser unter Teaser) zählen als eine Stelle.',
			'',
			'| Baustein | Stellen | Teile | Varianten |',
			'| --- | --- | --- | --- |'
		);
		for (const c of u.components)
			lines.push(
				`| ${c.slug} | ${c.count}${c.total && c.total > c.count ? ` (${c.total} Einträge)` : ''} | ${short(c.parts) || '—'} | ${short(c.variants) || '—'} |`
			);
	} else lines.push('Keine Bausteine aus dem System.');
	lines.push(
		'',
		...(u.blocks?.length ? [`Blocks aus den Vorlagen: ${u.blocks.join(', ')}.`] : []),
		`Einfaches HTML, kein Baustein: ${u.plain.length ? u.plain.map((p) => `<${p.tag}> ×${p.count}`).join(', ') : 'keins'}. Jedes ist Inhalt (Fließtext, Liste) oder gehört als Lücke genannt.`,
		`Hier erfunden, nicht im System: ${
			[
				...u.drafts.map(
					(d) =>
						`Entwurf „${d.name}“${d.count > 1 ? ` (${d.count} Stellen)` : ''}${d.classes.length ? ` mit ${d.classes.length} eigenen Klassen` : ''}`
				),
				...(u.ownClasses.length
					? [`Seitenabschnitte, keine Bausteine: ${short(u.ownClasses)}`]
					: []),
				...(u.unknown.length ? [`unbekannte z-Klassen ${short(u.unknown)}`] : [])
			].join('; ') || 'nichts'
		}.`,
		`Lücken: ${u.gaps.length ? u.gaps.join(', ') : 'keine'}.`
	);
	return lines.join('\n');
}
