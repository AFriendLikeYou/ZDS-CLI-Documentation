// @ts-check
/**
 * Gerüst einer Seite (wie Astryx' `template --skeleton`): aus dem fertigen Markup nur die
 * Bausteine mit ihren Varianten, die den Aufbau tragen, eine Zeile je Element, eingerückt nach
 * Verschachtelung. Inhalt (Texte, Bilder, Knöpfe in Teasern) fällt weg; gleiche Geschwister
 * zählen als „3 × teaser“. Welche Klasse welche Variante ist, steht in den Definitionen (Klassen
 * der Auswahlwerte und Schalter), nicht in einer Liste hier.
 *
 * Dazu `proposeSkeleton`: ein vorgeschlagenes Gerüst für Seiten ohne Vorlage, aus den Teilen der
 * Idee und Entscheidungen, die `layoutFacts` aus den an zeit.de gemessenen Seiten-Vorlagen liest.
 */
import { parse } from 'node-html-parser';

/** Höchstzahl Zeilen eines Gerüsts; darüber werden tiefe Ebenen zusammengefasst. */
export const SKELETON_MAX = 35;

/**
 * @typedef {import('./types.js').ComponentDef} ComponentDef
 * @typedef {{ name: string, parentClass: string }} SlotDef
 * @typedef {{
 *   def: ComponentDef,
 *   structural: boolean,
 *   slots: SlotDef[],
 *   detect: (el: any, own: any[]) => string[]
 * }} ComponentInfo
 * @typedef {{
 *   slug?: string,
 *   vars?: string[],
 *   heading?: string,
 *   h1?: boolean,
 *   text?: Record<string, number>,
 *   gap?: string,
 *   note?: string,
 *   slot?: string,
 *   count?: number,
 *   children?: SkeletonNode[]
 * }} SkeletonNode  Ein Element des Gerüsts: Baustein (slug), Text (Zahl der Absätze je Tag)
 *   oder Lücke; slot ist die Stelle im Elternbaustein (Kopf, Inhalt, Fuß)

 * @typedef {'inside' | 'add' | 'gap' | 'frame' | 'section' | 'field' | 'form'} NoteAction  Was mit
 *   einem Teil geschieht: steckt schon drin (inside), wird in der Vorlage ergänzt (add), ist eine Lücke
 *   (gap), steckt im Seitenrahmen (frame), bekommt im Vorschlag einen Abschnitt (section), ist ein Feld
 *   des Ablauf-Formulars (field) oder das Formular selbst (form)
 * @typedef {{ part: string, note: string, action: NoteAction }} SkeletonNote  Notiz des Gerüsts je Teil
 */

/** Klassen in einem Markup-Schnipsel. @param {string} s */
const classTokens = (s) =>
	[...String(s).matchAll(/class="([^"]*)"/g)]
		.flatMap((m) => m[1].replace(/\{[^}]*\}/g, ' ').split(/\s+/))
		.filter((c) => c.startsWith('z-'));

/** Klassen einer Auswahl, die nur als Teil eines Platzhalters stehen („ z-teaser__title--large“). @param {Record<string, string>} [vars] */
const varTokens = (vars = {}) =>
	Object.values(vars).flatMap((v) =>
		/class="/.test(v)
			? classTokens(v)
			: String(v)
					.split(/\s+/)
					.filter((c) => /^z-[\w-]+--[\w-]+$/.test(c))
	);

/**
 * Stellen für Inhalt (`<!-- Kopf: … -->`) im Template und in den Platzhaltern, mit der Klasse
 * des Elements, in dem sie stehen.
 * @param {ComponentDef} def
 * @returns {SlotDef[]}
 */
function slotsOf(def) {
	const fragments = [
		def.template,
		...Object.values(def.props).flatMap((p) =>
			p.type === 'boolean' && p.vars
				? Object.values(p.vars).map((v) => v[1])
				: p.type === 'enum'
					? Object.values(p.options).flatMap((o) => Object.values(o.vars ?? {}))
					: []
		)
	];
	/** @type {SlotDef[]} */
	const slots = [];
	for (const fragment of fragments) {
		const re = /<!--\s*([A-ZÄÖÜ][\wäöüß]*):/g;
		for (const m of String(fragment).matchAll(re)) {
			// Das nächste offene Element vor dem Kommentar trägt die Stelle.
			const before = String(fragment).slice(0, m.index);
			let depth = 0;
			let parentClass = def.root;
			const tags = [...before.matchAll(/<(\/?)([a-z][\w-]*)([^>]*)>/g)].reverse();
			for (const t of tags) {
				if (/\/$/.test(t[3]) || ['img', 'input', 'br', 'meta', 'link'].includes(t[2])) continue;
				if (t[1]) depth++;
				else if (depth) depth--;
				else {
					parentClass = classTokens(`class="${/class="([^"]*)"/.exec(t[3])?.[1] ?? ''}"`)[0] ?? '';
					break;
				}
			}
			if (parentClass && !slots.some((s) => s.name === m[1]))
				slots.push({ name: m[1], parentClass });
		}
	}
	return slots;
}

/**
 * Erkennung der Varianten einer Komponente aus ihrer Definition: Auswahlwerte über ihre Klasse
 * an der Wurzel (oder eine Modifier-Klasse im eigenen Markup, etwa die Titelgröße), Schalter über
 * ihre Klasse. Bei Layout-Bausteinen auch Schalter, die nur Markup einsetzen (Section: Überschrift,
 * Link, Themen): Sie bestimmen den Aufbau. Vorgabewerte erscheinen nicht.
 * @param {ComponentDef} def @param {boolean} structural
 */
function detector(def, structural) {
	/** @type {((el: any, own: Set<string>) => string | null)[]} */
	const tests = [];
	for (const [key, p] of Object.entries(def.props)) {
		if (p.type === 'enum') {
			const options = Object.entries(p.options).map(([value, o]) => ({
				value,
				root: (o.class ?? '').split(/\s+/).filter(Boolean),
				inner: varTokens(o.vars)
			}));
			// Nur Klassen, die genau diesen Wert kennzeichnen.
			for (const o of options)
				o.inner = o.inner.filter(
					(c) => !options.some((x) => x !== o && (x.inner.includes(c) || x.root.includes(c)))
				);
			tests.push((el, own) => {
				const hit = options
					.filter((o) => o.value !== p.default)
					.map((o) => ({
						o,
						n: o.root.length
							? o.root.every((c) => el.classList.contains(c))
								? o.root.length
								: 0
							: o.inner.some((c) => own.has(c))
								? 0.5
								: 0
					}))
					.filter((x) => x.n > 0)
					.sort((a, b) => b.n - a.n)[0];
				return hit ? `${key}=${hit.o.value}` : null;
			});
		} else if (p.type === 'boolean') {
			if (p.class) {
				const cls = p.class.split(/\s+/);
				tests.push((el) => {
					const on = cls.every((c) => el.classList.contains(c));
					return on === p.default ? null : on ? key : `${key}=false`;
				});
			} else if (structural && p.vars) {
				const on = Object.values(p.vars).flatMap((v) => classTokens(v[1]));
				const off = new Set(Object.values(p.vars).flatMap((v) => classTokens(v[0])));
				const marks = on.filter((c) => !off.has(c) && c.startsWith(`${def.root}__`));
				if (!marks.length) continue;
				tests.push((_el, own) => {
					const isOn = marks.some((c) => own.has(c));
					return isOn === p.default ? null : isOn ? key : `${key}=false`;
				});
			}
		}
	}
	return (/** @type {any} */ el, /** @type {any[]} */ ownEls) => {
		const own = new Set(ownEls.flatMap((e) => [...e.classList.values()]));
		return tests.map((t) => t(el, own)).filter((v) => v !== null);
	};
}

/**
 * Verzeichnis der Komponenten nach Wurzel-Klasse. Layout-Bausteine (Kategorie Layout) sind
 * Gerüst: Ihr Inhalt erscheint. Alle anderen sind Inhalt und stehen als eine Zeile.
 * @param {ComponentDef[]} defs
 * @returns {Map<string, ComponentInfo>}
 */
export function componentIndex(defs) {
	/** @type {Map<string, ComponentInfo>} */
	const map = new Map();
	for (const def of defs) {
		const structural = def.category === 'Layout';
		map.set(def.root, { def, structural, slots: slotsOf(def), detect: detector(def, structural) });
	}
	return map;
}

/** @param {any} el @param {Map<string, ComponentInfo>} index */
const componentOf = (el, index) => {
	for (const c of el.classList?.values?.() ?? []) {
		const info = index.get(c);
		if (info) return info;
	}
	return null;
};

/** Eigene Elemente einer Komponente: alle Nachfahren bis zur nächsten Komponente. @param {any} el @param {Map<string, ComponentInfo>} index */
function ownElements(el, index) {
	/** @type {any[]} */
	const out = [];
	const visit = (/** @type {any} */ n) => {
		for (const c of n.childNodes ?? [])
			if (c.nodeType === 1 && !componentOf(c, index)) {
				out.push(c);
				visit(c);
			}
	};
	visit(el);
	return out;
}

/** Enthält das Element irgendwo eine Komponente? @param {any} el @param {Map<string, ComponentInfo>} index */
const holdsComponent = (el, index) =>
	(el.querySelectorAll?.('[class*="z-"]') ?? []).some((/** @type {any} */ n) =>
		componentOf(n, index)
	);

/**
 * Gerüst aus Markup.
 * @param {string} html @param {Map<string, ComponentInfo>} index
 * @returns {SkeletonNode[]}
 */
export function outline(html, index) {
	const root = parse(html, { comment: false });
	return children(root, null, index);
}

/** Was nie zum Gerüst gehört: Grafik, Skript, Icons. */
const SKIP_TAGS = /^(svg|script|style|template|noscript)$/i;
const SKIP_SLUGS = new Set(['icon']);

/** Element einer Komponente selbst (z-section__body)? @param {any} el @param {string} root */
const isPartOf = (el, root) =>
	[...(el.classList?.values?.() ?? [])].some((/** @type {string} */ c) =>
		c.startsWith(`${root}__`)
	);

/**
 * @param {any} el  Element, dessen Kinder gelesen werden
 * @param {ComponentInfo | null} owner  Komponente, in der das Element liegt
 * @param {Map<string, ComponentInfo>} index
 * @param {string} [inherited]  Stelle, in der el selbst schon liegt
 * @returns {SkeletonNode[]}
 */
function children(el, owner, index, inherited) {
	/** @type {SkeletonNode[]} */
	const out = [];
	const slot = owner?.slots.find((s) => el.classList?.contains(s.parentClass))?.name ?? inherited;
	for (const child of el.childNodes ?? []) {
		if (child.nodeType !== 1 || SKIP_TAGS.test(child.tagName)) continue;
		const info = componentOf(child, index);
		if (info) {
			if (SKIP_SLUGS.has(info.def.slug)) continue;
			const own = ownElements(child, index);
			const root = info.def.root;
			// Überschrift: bei Layout-Bausteinen nur ihre eigene (Section-Titel), nicht die im Text.
			const heading = info.structural
				? own.find((e) => /^h[1-6]$/i.test(e.tagName) && isPartOf(e, root))
				: undefined;
			const h1 = own.some((e) => e.tagName === 'H1' && (!info.structural || isPartOf(e, root)));
			/** @type {SkeletonNode} */
			const node = {
				slug: info.def.slug,
				vars: info.detect(child, own),
				...(heading?.text.trim()
					? { heading: heading.text.trim().replace(/\s+/g, ' ').slice(0, 48) }
					: {}),
				...(h1 ? { h1: true } : {}),
				...(slot ? { slot } : {})
			};
			if (info.structural) node.children = children(child, info, index);
			out.push(node);
		} else if ((owner && isPartOf(child, owner.def.root)) || holdsComponent(child, index)) {
			// Ein Element der Komponente selbst (z-section__body) oder eine Hülle (li): durchsichtig.
			out.push(...children(child, owner, index, slot));
		} else if (owner?.structural && slot) {
			// Freier Inhalt an einer Stelle eines Layout-Bausteins (Absätze im Artikel): als Text zählen.
			const tag = child.tagName.toLowerCase();
			const last = out[out.length - 1];
			if (last?.text && last.slot === slot) last.text[tag] = (last.text[tag] ?? 0) + 1;
			else out.push({ text: { [tag]: 1 }, slot });
		}
	}
	return out;
}

/** Zeile eines Knotens ohne Kinder. @param {SkeletonNode} n */
export function nodeLabel(n) {
	if (n.gap) return `gap-marker name="${n.gap}" (Lücke)`;
	if (n.text)
		return `Text (${Object.entries(n.text)
			.map(([tag, k]) => `${k} ${tag}`)
			.join(', ')})`;
	return [
		n.slug,
		...(n.vars ?? []),
		n.heading ? `„${n.heading}“` : '',
		n.h1 ? '(h1)' : '',
		n.note ? `— ${n.note}` : ''
	]
		.filter(Boolean)
		.join(' ');
}

/** Gleiche Gestalt (ohne Zähler): Zeile und Kinder. @param {SkeletonNode} n @returns {string} */
const shape = (n) =>
	`${nodeLabel(n)}${n.slot ?? ''}[${(n.children ?? []).map((c) => `${c.count ?? 1}×${shape(c)}`).join('|')}]`;

/** Gleiche Geschwister zusammenfassen („3 × teaser“), auch in der Tiefe. @param {SkeletonNode[]} nodes @returns {SkeletonNode[]} */
export function collapse(nodes) {
	/** @type {SkeletonNode[]} */
	const out = [];
	for (const raw of nodes) {
		const n = raw.children ? { ...raw, children: collapse(raw.children) } : { ...raw };
		const last = out[out.length - 1];
		if (last && !n.text && !n.gap && shape(last) === shape(n))
			last.count = (last.count ?? 1) + (n.count ?? 1);
		else out.push(n);
	}
	return out;
}

/** Zahl der Bausteine darunter, nach Slug. @param {SkeletonNode[]} nodes @param {Map<string, number>} [acc] */
function tally(nodes, acc = new Map()) {
	for (const n of nodes) {
		if (n.slug) acc.set(n.slug, (acc.get(n.slug) ?? 0) + (n.count ?? 1));
		if (n.children) tally(n.children, acc);
	}
	return acc;
}

/**
 * Zeilen eines Gerüsts. Stellen eines Bausteins mit mehreren Stellen (Seite: Kopf, Inhalt, Fuß)
 * stehen als eigene Zeile; Stellen nur mit einfachen Bausteinen in einer Zeile. Wird es länger
 * als `max`, werden tiefe Ebenen zu einer Zählzeile.
 * @param {SkeletonNode[]} nodes @param {{ max?: number }} [opts]
 * @returns {string[]}
 */
export function skeletonLines(nodes, { max = SKELETON_MAX } = {}) {
	const tree = collapse(nodes);
	for (let depth = 12; depth >= 1; depth--) {
		const lines = render(tree, 0, depth);
		if (lines.length <= max || depth === 1) return lines.slice(0, max);
	}
	return [];
}

/** @param {SkeletonNode[]} nodes @param {number} level @param {number} depth @returns {string[]} */
function render(nodes, level, depth) {
	const pad = '  '.repeat(level);
	/** @type {string[]} */
	const lines = [];
	const line = (/** @type {SkeletonNode} */ n) =>
		`${n.count && n.count > 1 ? `${n.count} × ` : ''}${nodeLabel(n)}`;
	const slotted = nodes.some((n) => n.slot) && new Set(nodes.map((n) => n.slot)).size > 1;
	/** @type {{ slot: string | undefined, nodes: SkeletonNode[] }[]} */
	const groups = [];
	for (const n of nodes) {
		const g = groups[groups.length - 1];
		if (g && g.slot === n.slot) g.nodes.push(n);
		else groups.push({ slot: n.slot, nodes: [n] });
	}
	for (const g of groups) {
		let inner = level;
		if (slotted && g.slot) {
			if (g.nodes.every((n) => !n.children?.length) && g.nodes.length <= 4) {
				lines.push(`${pad}${g.slot}: ${g.nodes.map(line).join(', ')}`);
				continue;
			}
			lines.push(`${pad}${g.slot}:`);
			inner = level + 1;
		}
		const ipad = '  '.repeat(inner);
		for (const n of g.nodes) {
			lines.push(`${ipad}${line(n)}`);
			if (!n.children?.length) continue;
			if (inner + 1 >= depth) {
				const t = [...tally(n.children)].map(([slug, k]) => `${k} × ${slug}`);
				if (t.length) lines.push(`${ipad}  … ${t.join(', ')}`);
			} else lines.push(...render(n.children, inner + 1, depth));
		}
	}
	return lines;
}

/* ------------------------------------------------------------------------------------------------
 * Entscheidungen aus den Seiten-Vorlagen: Sie sind an gespeicherten zeit.de-Seiten gemessen, also
 * liest das Gerüst für Seiten ohne Vorlage seine Regeln aus ihnen und nicht aus einer eigenen Liste.
 * --------------------------------------------------------------------------------------------- */

/**
 * @typedef {{ name: string, kind: string, title: string, keywords: string[], nodes: SkeletonNode[] }} OutlinedTemplate
 * @typedef {{ item: string, slug: string, count: number, chain: string[], template: string }} Run
 * @typedef {{
 *   frame: { Kopf: string[], Fuß: string[], from: string[] },
 *   title: { slug: string, vars: string[], from: string[] } | null,
 *   lead: { vars: string[], section: string[], template: string } | null,
 *   runs: Run[],
 *   sections: { key: string, slug: string, vars: string[], template: string }[],
 *   carousels: { template: string, words: string[], section: string[], vars: string[], slide: string, count: number }[],
 *   last: string[]
 * }} LayoutFacts
 */

/** Zeile ohne Überschrift und Zähler: Baustein mit Varianten. @param {SkeletonNode} n */
const keyOf = (n) => [n.slug, ...(n.vars ?? [])].join(' ');

/** Baum mit Pfad durchlaufen. @param {SkeletonNode[]} nodes @param {SkeletonNode[]} [path] @returns {Generator<{ n: SkeletonNode, path: SkeletonNode[] }>} */
function* walk(nodes, path = []) {
	for (const n of nodes) {
		yield { n, path };
		if (n.children) yield* walk(n.children, [...path, n]);
	}
}

/** Häufigster Wert. @template T @param {T[]} list @param {(x: T) => string} key */
function most(list, key) {
	/** @type {Map<string, { x: T, k: number }>} */
	const count = new Map();
	for (const x of list) {
		const k = key(x);
		count.set(k, { x, k: (count.get(k)?.k ?? 0) + 1 });
	}
	return [...count.values()].sort((a, b) => b.k - a.k)[0]?.x;
}

/** Inhalt-Stelle einer Seite (Kinder des Seitenrahmens mit slot Inhalt). @param {SkeletonNode[]} nodes */
const mainOf = (nodes) => {
	const page = nodes.find((n) => n.slug === 'page');
	return (page?.children ?? []).filter((n) => n.slot === 'Inhalt');
};

/**
 * Liest aus den Gerüsten der Seiten-Vorlagen: Rahmen (Kopf und Fuß, die die meisten Seiten
 * haben), Seitentitel, Aufmacher, welche Behälter wie viele gleiche Einträge tragen, welche
 * Section-Varianten vor welchem Inhalt stehen, Karussells mit ihren Folien und was immer am Ende
 * steht.
 * @param {OutlinedTemplate[]} templates
 * @returns {LayoutFacts}
 */
export function layoutFacts(templates) {
	const pages = templates.filter((t) => t.kind === 'page');
	/** @param {'Kopf' | 'Fuß'} slot */
	const frameSlot = (slot) => {
		/** @type {Map<string, number[]>} */
		const at = new Map();
		for (const p of pages) {
			const page = p.nodes.find((n) => n.slug === 'page');
			(page?.children ?? [])
				.filter((n) => n.slot === slot && n.slug)
				.forEach((n, i) =>
					at.set(/** @type {string} */ (n.slug), [...(at.get(n.slug ?? '') ?? []), i])
				);
		}
		return [...at]
			.filter(([, list]) => list.length >= pages.length / 2)
			.sort(
				(a, b) =>
					a[1].reduce((s, i) => s + i, 0) / a[1].length -
					b[1].reduce((s, i) => s + i, 0) / b[1].length
			)
			.map(([slug]) => slug);
	};

	// Seitentitel: der Baustein mit der h1 im Inhalt, wo eine Seite ihn sichtbar trägt.
	const titles = pages.flatMap((p) =>
		mainOf(p.nodes)
			.filter((n) => n.h1 && n.slug)
			.map((n) => ({ slug: /** @type {string} */ (n.slug), vars: n.vars ?? [], template: p.name }))
	);
	const titleSlug = most(titles, (t) => t.slug)?.slug;
	const titleFrom = titles.filter((t) => t.slug === titleSlug);

	// Aufmacher: der erste Teaser im Inhalt, wenn er größer ist als ein Standard-Teaser (lead oder
	// ein großer Titel). Von den häufigsten Layouts die Grundform mit den wenigsten Varianten.
	const leads = pages.flatMap((p) => {
		const first = [...walk(mainOf(p.nodes))].find((x) => x.n.slug === 'teaser');
		if (!first) return [];
		const vars = first.n.vars ?? [];
		if (!vars.some((v) => v === 'lead' || /large$/.test(v))) return [];
		const section = [...first.path].reverse().find((n) => n.slug === 'section');
		return [{ vars, section: section?.vars ?? [], template: p.name }];
	});
	const layoutOf = (/** @type {string[]} */ vars) =>
		vars.find((v) => v.startsWith('layout=')) ?? '';
	const leadLayout = most(leads, (l) => layoutOf(l.vars));
	const lead =
		leads
			.filter((l) => layoutOf(l.vars) === layoutOf(leadLayout?.vars ?? []))
			.sort((a, b) => a.vars.length - b.vars.length)[0] ?? null;

	/** @type {Run[]} */
	const runs = [];
	/** @type {LayoutFacts['sections']} */
	const sections = [];
	/** @type {LayoutFacts['carousels']} */
	const carousels = [];
	for (const p of pages) {
		for (const { n, path } of walk(p.nodes)) {
			if (!n.children?.length) continue;
			// Gleiche Einträge hintereinander in einem Behälter: Zahl und Behälter merken.
			const content = n.children.filter((c) => c.slug);
			for (let i = 0; i < content.length;) {
				let j = i;
				while (j < content.length && keyOf(content[j]) === keyOf(content[i])) j++;
				const from = [...path, n];
				const at = from.map((x) => x.slug).lastIndexOf('section');
				runs.push({
					item: keyOf(content[i]),
					slug: /** @type {string} */ (content[i].slug),
					count: j - i,
					chain: (at >= 0 ? from.slice(at) : [n]).map(keyOf),
					template: p.name
				});
				i = j;
			}
			if (n.slug === 'section' && content[0])
				sections.push({
					key: keyOf(content[0]),
					slug: /** @type {string} */ (content[0].slug),
					vars: n.vars ?? [],
					template: p.name
				});
			if (n.slug === 'carousel' && content[0]) {
				const section = [...path].reverse().find((x) => x.slug === 'section');
				carousels.push({
					template: p.name,
					words: [p.name, p.title, ...p.keywords].map((w) => w.toLowerCase()),
					section: section?.vars ?? [],
					vars: n.vars ?? [],
					slide: keyOf(content[0]),
					count: content.filter((c) => keyOf(c) === keyOf(content[0])).length
				});
			}
		}
	}

	// Was auf fast allen Seiten, die es haben (mindestens zwei, drei Viertel davon), im letzten Abschnitt
	// steht: Blättern. Nicht „allen“: Auf der Themenseite folgen nach dem Blättern noch Ranglisten und
	// Meldungen (gespeicherte Seite von zeit.de, 30.11.2026).
	/** @type {Map<string, boolean[]>} */
	const atEnd = new Map();
	for (const p of pages) {
		const main = mainOf(p.nodes);
		if (main.length < 2) continue;
		main.forEach((top, i) => {
			for (const { n } of walk([top]))
				if (n.slug) atEnd.set(n.slug, [...(atEnd.get(n.slug) ?? []), i === main.length - 1]);
		});
	}
	const last = [...atEnd]
		.filter(([, list]) => list.length >= 2 && list.filter(Boolean).length >= list.length * 0.75)
		.map(([slug]) => slug);

	// Section-Varianten, die nur eine Vorlage nutzt (Schmuckschrift der Ausgabe, verlinkter
	// Ressort-Kopf), gehören zu ihrem Inhalt und gehen nicht auf andere Seiten über.
	/** @type {Map<string, Set<string>>} */
	const usedBy = new Map();
	for (const s of sections)
		for (const v of s.vars) usedBy.set(v, new Set([...(usedBy.get(v) ?? []), s.template]));
	const shared = (/** @type {string[]} */ vars) =>
		vars.filter((v) => (usedBy.get(v)?.size ?? 0) >= 2);
	for (const s of sections) s.vars = shared(s.vars);
	for (const c of carousels) c.section = shared(c.section);
	if (lead) lead.section = shared(lead.section);

	return {
		frame: {
			Kopf: frameSlot('Kopf'),
			Fuß: frameSlot('Fuß'),
			from: pages.filter((p) => p.nodes.some((n) => n.slug === 'page')).map((p) => p.name)
		},
		title: titleSlug
			? {
					slug: titleSlug,
					vars: most(titleFrom, (t) => t.vars.join(' '))?.vars ?? [],
					from: titleFrom.map((t) => t.template)
				}
			: null,
		lead,
		runs,
		sections,
		carousels,
		last
	};
}

/** Zahlwörter bis zwölf; „vier Artikel“ sind vier Einträge. */
const NUMBERS = [
	'zwei',
	'drei',
	'vier',
	'fünf',
	'sechs',
	'sieben',
	'acht',
	'neun',
	'zehn',
	'elf',
	'zwölf'
];

/** Zahl der Einträge, die ein Teil nennt, sonst 0. @param {string} text */
export function countOf(text) {
	const t = text.toLowerCase();
	const digit = /\b(\d{1,2})\b/.exec(t);
	if (digit) return Number(digit[1]);
	const i = NUMBERS.findIndex((w) => new RegExp(`(^|[^a-zäöüß])${w}([^a-zäöüß]|$)`).test(t));
	return i >= 0 ? i + 2 : 0;
}

/**
 * Varianten, die ein Teil mit Worten nennt („Liste“, „großem Poster“): Auswahlwerte der Komponente,
 * deren Bezeichnung ein Wort des Teils beginnt. Vorgabewerte zählen nicht.
 * @param {ComponentDef | undefined} def @param {string} text
 */
export function namedVariants(def, text) {
	const words = text.toLowerCase().match(/[a-zäöüß]{4,}/g) ?? [];
	/** @type {string[]} */
	const out = [];
	for (const [key, p] of Object.entries(def?.props ?? {})) {
		if (p.type !== 'enum') continue;
		const hit = Object.entries(p.options).find(
			([value, o]) =>
				value !== p.default &&
				[o.label, value]
					.map((l) => l.toLowerCase())
					.some((l) => l.length >= 4 && !/\s/.test(l) && words.some((w) => w.startsWith(l)))
		);
		if (hit) out.push(`${key}=${hit[0]}`);
	}
	return out;
}

/**
 * @typedef {{
 *   part: string,
 *   slug?: string,
 *   kind?: string,
 *   gap?: boolean,
 *   lead?: boolean
 * }} ProposedPart  kind: component, block oder template (Seite); gap: keine Komponente; lead: der Teil nennt den Aufmacher
 * @typedef {{
 *   title: string,
 *   parts: ProposedPart[],
 *   facts: LayoutFacts,
 *   defs: Map<string, ComponentDef>,
 *   outlineOf: (name: string) => SkeletonNode[]
 * }} ProposalInput  outlineOf: Gerüst einer Vorlage (Block oder Seite)
 */

/** Erster Buchstabe groß, für Überschriften aus Teilen. @param {string} s */
const heading = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Vorgeschlagenes Gerüst für eine Seite ohne Vorlage: Rahmen wie die meisten Seiten-Vorlagen,
 * Seitentitel, je Teil ein Abschnitt in der genannten Reihenfolge (was die Vorlagen immer ans Ende
 * setzen, steht am Ende), Bausteine und Behälter nach den Vorlagen. Teile ohne Komponente
 * stehen als Lücke im Gerüst.
 * @param {ProposalInput} input
 * @returns {{ nodes: SkeletonNode[], notes: SkeletonNote[] }}
 */
/** Ein Teil, der nur die Einleitung der Seite meint: Sie steht im Seitenkopf, nicht in einem Abschnitt. */
const INTRO_PART =
	/^(?:(?:ein|eine|einen|einem|kurze[rnm]?|knappe[rnm]?|oben)\s+)*(?:einleitung|einleitende[rnm]?\s+(?:satz|text|absatz)|intro|vorspann)(?:\s+(?:oben|darunter))?$/i;

/** Ein Teil, der nur die Aktion eines Formulars nennt. */
const ACTION_ONLY = /absenden|abschicken|\bsenden\b/i;

/** Felder und Aktion eines Formulars, wie Ideen sie nennen; Reihenfolge wie im Text. */
const FORM_FIELDS = /** @type {[RegExp, string, string[]][]} */ ([
	[/vorname/i, 'input', ['label=Vorname']],
	[/nachname/i, 'input', ['label=Nachname']],
	[/(?<![a-zäöüß])name\b/i, 'input', ['label=Name']],
	[/e-?mail/i, 'input', ['label=E-Mail']],
	[/telefon/i, 'input', ['label=Telefon']],
	[/stra(?:ß|ss)e|adresse/i, 'input', ['label=Straße und Hausnummer']],
	[/\bplz\b|postleitzahl/i, 'input', ['label=PLZ']],
	[/wohnort|(?<![a-zäöüß])ort\b/i, 'input', ['label=Ort']],
	[/auswahl|auswählen|wählen/i, 'select', []],
	[/betreff/i, 'input', ['label=Betreff']],
	[
		/nachricht|textfeld|gro(?:ß|ss)e[snm]?\s+feld|freitext|mehrzeilig|kurze[nrm]?\s+text|anmerkung|kommentar/i,
		'textarea',
		['label=Nachricht']
	],
	[/einwilligung|datenschutz|häkchen|checkbox|zustimm/i, 'checkbox', []],
	[/absenden|abschicken|\bsenden\b|knopf|button/i, 'button', ['variant=primary', 'type=submit']]
]);

/**
 * Nennt der Teil mindestens zwei Felder, ist er ein Formular: die Felder in der Reihenfolge des
 * Texts, Vor- und Nachname sowie PLZ und Ort als Paar nebeneinander (Rezept form), die Aktion am Ende.
 * @param {string} part
 * @returns {SkeletonNode[]}
 */
export function formFields(part) {
	const found = FORM_FIELDS.map(([re, slug, vars]) => ({ at: part.search(re), slug, vars }))
		.filter((f) => f.at >= 0)
		.sort((a, b) => a.at - b.at);
	if (found.filter((f) => f.slug !== 'button').length < 2) return [];
	const action = found.filter((f) => f.slug === 'button');
	const fields = found.filter((f) => f.slug !== 'button');
	/** @type {SkeletonNode[]} */
	const out = [];
	const label = (/** @type {{ vars: string[] }} */ f) => f.vars[0] ?? '';
	for (let i = 0; i < fields.length; i++) {
		const pair = `${label(fields[i])}|${label(fields[i + 1] ?? { vars: [] })}`;
		if (pair === 'label=Vorname|label=Nachname' || pair === 'label=PLZ|label=Ort') {
			out.push({
				slug: 'grid',
				vars: ['columns=halves'],
				children: [fields[i], fields[i + 1]].map(({ slug, vars }) => ({ slug, vars }))
			});
			i++;
		} else out.push({ slug: fields[i].slug, vars: fields[i].vars });
	}
	// Ohne genannten Knopf gehört trotzdem einer ans Ende: Ein Formular ohne Aktion gibt es nicht.
	out.push({
		slug: 'button',
		vars: (action[0] ?? { vars: ['variant=primary', 'type=submit'] }).vars
	});
	return out;
}

/**
 * Was ein kurzer Teil in einem Ablauf mit Formular meint („Grund auswählen“, „Anmerkung“, „Link zurück“):
 * In einem Formular kommen nur Felder, Hinweis und Aktion vor. Die Wortsuche über alle Bausteine
 * führte hier zu Ausgaben-Navigation und Newsletter-Anmeldung (Runde 6, Gutachten 30.11.2026).
 * Reihenfolge zählt: der erste Treffer gilt. `slug: null` heißt: dafür gibt es keinen Baustein.
 */
const FLOW_CONTROLS = /** @type {[RegExp, string | null, string][]} */ ([
	[
		/datum|kalender|termin|\bab wann\b|\btag\b.*w(?:ä|ae)hl/i,
		null,
		'Für einen Kalendertag gibt es keinen Baustein (date-picker wählt nur Jahrgänge): als Lücke nennen'
	],
	[
		/schalter|h(?:ä|ae)kchen|checkbox|einwillig|zustimm|datenschutz|abw(?:ä|ae)hl|mehrere\s+ausw/i,
		'checkbox',
		'eine einzelne steht für sich, mehrere zusammen in einem rohen <fieldset> mit <legend>; Link in der Beschriftung über linkText und href; toggle nur, wenn es sofort ohne Absenden wirkt'
	],
	[
		/zur(?:ü|ue)ck|abbrechen|\blink\b/i,
		'text-button',
		'element=link mit href; neben der Aktion in der action-row'
	],
	[
		/dauer|wie lange|h(?:ä|ae)ufigkeit|entweder|\bbis\b.*(?:wochen|monate|tage)|ja oder nein/i,
		'radio',
		'wenige feste Möglichkeiten: je eine, in einem rohen <fieldset> mit <legend>'
	],
	[
		/grund|ausw(?:ä|ae)hl|auswahl|w(?:ä|ae)hlen|anrede|\bland\b/i,
		'select',
		'ab etwa fünf Möglichkeiten; bei weniger radio'
	],
	[
		/anmerkung|nachricht|kommentar|begr(?:ü|ue)ndung|freitext|mitteilung|textfeld/i,
		'textarea',
		'Beschriftung über dem Feld'
	],
	[/hinweis|\binfo\b/i, 'notice-box', 'höchstens eine, am Anfang des Abschnitts, den sie betrifft'],
	[
		/vorname|nachname|(?<![a-zäöüß])name\b|e-?mail|telefon|stra(?:ß|ss)e|adresse|\bplz\b|postleitzahl|(?<![a-zäöüß])ort\b|betreff|passwort|kundennummer/i,
		'input',
		'Beschriftung über dem Feld, volle Breite'
	],
	[
		/knopf|button|best(?:ä|ae)tig|absenden|abschicken|\bsenden\b|speichern/i,
		'button',
		'genau einer mit variant=primary type=submit, am Ende in der action-row'
	]
]);

/**
 * Das vorgeschlagene Gerüst als Bauplan, wie `zds template <name> --plan` ihn ausgibt: Der Agent
 * füllt Werte, statt das Gerüst von Hand in einen Plan zu übersetzen (Runde 7: „template page --plan“
 * gibt es nicht, also wurde eine fremde Vorlage umgebaut). Kopf und Fuß bringt page selbst mit.
 * @param {SkeletonNode[]} nodes
 * @returns {any[]}
 */
export function skeletonPlan(nodes) {
	const values = (/** @type {SkeletonNode} */ n) => {
		/** @type {Record<string, unknown>} */
		const out = {};
		for (const v of n.vars ?? []) {
			const at = v.indexOf('=');
			if (at < 0) continue;
			const raw = v.slice(at + 1);
			out[v.slice(0, at)] = raw === 'true' ? true : raw === 'false' ? false : raw;
		}
		if (n.heading && (n.slug === 'section' || n.slug === 'page-header'))
			out.title = n.heading.startsWith('[') ? n.heading : `[${n.heading}]`;
		return out;
	};
	/** @param {SkeletonNode} n @returns {any[]} */
	const one = (n) => {
		if (/** @type {any} */ (n).gap)
			return [{ slug: 'gap-marker', values: { name: /** @type {any} */ (n).gap } }];
		if (!n.slug) return [];
		const kids = (n.children ?? []).filter((c) => !c.slot || c.slot === 'Inhalt').flatMap(one);
		const inner = /** @type {any} */ (n).form
			? ['<form action="" method="post">', ...kids, '</form>']
			: kids;
		const node = {
			slug: n.slug,
			values: values(n),
			...(inner.length ? { children: { Inhalt: inner } } : {})
		};
		return Array.from({ length: Math.max(1, /** @type {any} */ (n).count ?? 1) }, () =>
			structuredClone(node)
		);
	};
	return nodes.flatMap(one);
}

/**
 * @param {string} part
 * @returns {{ slug: string | null, note: string } | null}
 */
export function flowControl(part) {
	// Lange Teile beschreiben mehr als ein Feld: Dort bleibt die Suche zuständig.
	if (part.trim().split(/\s+/).length > 7) return null;
	const hit = FLOW_CONTROLS.find(([re]) => re.test(part));
	return hit ? { slug: hit[1], note: hit[2] } : null;
}

export function proposeSkeleton({ title, parts, facts, defs, outlineOf }) {
	/** @type {SkeletonNote[]} */
	const notes = [];
	/** @type {SkeletonNode[]} */
	const main = [];
	/** @type {SkeletonNode[]} */
	const tail = [];
	const frameSlugs = [...facts.frame.Kopf, ...facts.frame.Fuß];
	/** @type {SkeletonNode | null} */
	let leadSection = null;
	if (facts.title)
		main.push({ slug: facts.title.slug, vars: facts.title.vars, heading: `[${title}]`, h1: true });
	// Der Aufmacher: der Teil, der ihn nennt, sonst der erste Teil mit einer Liste von Teasern.
	const teaserParts = parts.filter((p) => p.slug === 'teaser' || p.slug === 'teaser-list');
	const leadPart =
		facts.lead &&
		(parts.find((p) => p.lead && teaserParts.includes(p)) ??
			teaserParts.find((p) => p.slug === 'teaser-list' || countOf(p.part) > 1));

	/**
	 * Section-Varianten, wie die Vorlagen sie vor diesem Inhalt setzen: erst nach genau diesem
	 * Baustein mit Varianten, dann nach dem Baustein. Nur wenn mindestens zwei Vorlagen ihn so
	 * zeigen; sonst ein Abschnitt mit Überschrift, wie für jeden neuen Inhalt.
	 * @param {string} key @param {string} slug
	 */
	const sectionVars = (key, slug) => {
		for (const pick of [
			(/** @type {any} */ x) => x.key === key,
			(/** @type {any} */ x) => x.slug === slug
		]) {
			const seen = facts.sections.filter(pick);
			if (new Set(seen.map((x) => x.template)).size >= 2)
				return most(seen, (x) => x.vars.join(' '))?.vars ?? [];
		}
		return [];
	};
	/** @param {string[]} vars @param {string} part @param {SkeletonNode[]} children */
	const section = (vars, part, children) => ({
		slug: 'section',
		vars,
		...(vars.includes('headed=false') ? { note: `„${part}“` } : { heading: heading(part) }),
		children
	});
	/** Behälter für n gleiche Einträge: der aus der Vorlage mit der nächsten Zahl. @param {string} item @param {number} n */
	const container = (item, n) =>
		facts.runs
			.filter((r) => r.item === item)
			.sort((a, b) => Math.abs(a.count - n) - Math.abs(b.count - n))[0];
	/** Kette „section … > grid …“ um n Einträge. @param {Run | undefined} run @param {string} part @param {SkeletonNode} item @param {number} n */
	const wrap = (run, part, item, n) => {
		const chain = run?.chain ?? ['section'];
		const parse = (/** @type {string} */ k) => {
			const [slug, ...vars] = k.split(' ');
			return { slug, vars };
		};
		/** @type {SkeletonNode} */
		let node = { ...item, count: n };
		for (const k of chain.slice(1).reverse()) node = { ...parse(k), children: [node] };
		const first = chain[1] ?? keyOf(item);
		return section(sectionVars(first, first.split(' ')[0]), part, [node]);
	};

	let afterForm = false;
	/** @type {SkeletonNode | null} */
	let flowStack = null;
	/** @type {SkeletonNode[]} */
	const flowActions = [];
	for (const p of parts) {
		const n = countOf(p.part);
		// Die Einleitung steht im Seitenkopf (withIntro), nicht in einem eigenen Abschnitt.
		if (INTRO_PART.test(p.part.trim()) && main[0]?.h1 && main[0].slug === 'page-header') {
			main[0] = {
				...main[0],
				vars: [...(main[0].vars ?? []).filter((v) => !v.startsWith('withIntro')), 'withIntro=true']
			};
			notes.push({
				part: p.part,
				note: 'Einleitung im Seitenkopf: withIntro=true und introText',
				action: 'inside'
			});
			continue;
		}
		// Der Knopf direkt nach einem Formular gehört zu ihm („… und dem Knopf zum Absenden“).
		if (afterForm && ACTION_ONLY.test(p.part) && p.part.trim().split(/\s+/).length <= 6) {
			notes.push({ part: p.part, note: 'steht schon am Ende des Formulars', action: 'inside' });
			continue;
		}
		// Ablauf mit Formular: Alle Felder der Idee stehen in EINEM Abschnitt untereinander, Aktion und
		// Abbrechen-Link gemeinsam am Ende (Rezept form), nicht je Feld ein Abschnitt.
		if (p.control) {
			if (!flowStack) {
				flowStack = { slug: 'stack', vars: ['gap=medium'], children: [] };
				// Ohne eigene Überschrift: Die Seite hat ihren Titel, und „Formular“ wäre keiner (Runde 9).
				main.push({ slug: 'section', vars: ['headed=false'], children: [flowStack], form: true });
			}
			// Beschriftung als Platzhalter aus dem Teil, ohne das Wort für den Baustein („Knopf Absenden“).
			const name =
				p.part
					.replace(/^(?:knopf|button|link|schalter)\s+/i, '')
					.replace(/[-\s]+(?:knopf|button)$/i, '') || p.part;
			const labelled = p.slug && p.slug !== 'notice-box' ? [`label=[${name}]`] : [];
			if (p.gap) flowStack.children.push({ gap: p.part });
			else if (p.slug === 'button')
				flowActions.unshift({
					slug: 'button',
					vars: ['variant=primary', 'type=submit', ...labelled]
				});
			else if (p.slug === 'text-button')
				flowActions.push({
					slug: 'text-button',
					vars: ['element=link', ...labelled, 'href=[Adresse]']
				});
			// Einwilligung mit Link (Datenschutz): der Link gehört in die Beschriftung der Checkbox.
			else if (p.slug === 'checkbox' && /link|datenschutz|agb|bedingungen/i.test(p.part))
				flowStack.children.push({
					slug: 'checkbox',
					vars: [...labelled, 'linkText=[Linktext]', 'href=[Adresse]']
				});
			// Der Hinweis steht am Anfang des Abschnitts, den er betrifft (Rezept form).
			else if (p.slug === 'notice-box') flowStack.children.unshift({ slug: p.slug, vars: [] });
			else flowStack.children.push({ slug: p.slug, vars: labelled });
			notes.push({
				part: p.part,
				note: p.gap ? 'Lücke' : (p.note ?? ''),
				action: p.gap ? 'gap' : 'field'
			});
			continue;
		}
		afterForm = false;
		// Ein Formular: alle Felder in einem Abschnitt untereinander, die Aktion am Ende.
		const fields = formFields(p.part);
		if (fields.length) {
			afterForm = true;
			main.push(section([], p.part, [{ slug: 'stack', vars: ['gap=medium'], children: fields }]));
			notes.push({
				part: p.part,
				note: 'Formular (Rezept form): Felder untereinander, Paare im grid, Aktion am Ende; im Bauplan mit den rohen Zeilen "<form>" und "</form>" in children umschließen',
				action: 'form'
			});
			continue;
		}
		if (p.gap) {
			main.push(section([], p.part, [{ gap: p.part }]));
			notes.push({ part: p.part, note: 'Lücke', action: 'gap' });
			continue;
		}
		if (!p.slug) {
			notes.push({ part: p.part, note: 'steckt in der Vorlage', action: 'inside' });
			continue;
		}
		if (frameSlugs.includes(p.slug)) {
			notes.push({ part: p.part, note: 'steckt im Rahmen', action: 'frame' });
			continue;
		}
		const target = p.kind === 'component' && facts.last.includes(p.slug) ? tail : main;
		if (p === leadPart && facts.lead) {
			const rest = Math.max(0, (n || 4) - 1);
			const item = { slug: 'teaser', vars: [] };
			main.push(
				(leadSection = section(facts.lead.section, p.part, [
					{ slug: 'teaser', vars: facts.lead.vars },
					...(rest && (p.slug === 'teaser-list' || n > 1) ? [{ ...item, count: rest }] : [])
				]))
			);
			notes.push({
				part: p.part,
				note: `Aufmacher wie Vorlage ${facts.lead.template}`,
				action: 'section'
			});
			continue;
		}
		if (p.kind === 'block' && p.slug !== 'teaser-list') {
			const nodes = outlineOf(p.slug);
			const own = nodes.length === 1 && nodes[0].slug === 'section' ? nodes[0] : null;
			target.push(
				own
					? { ...own, heading: heading(p.part) }
					: section(sectionVars(keyOf(nodes[0] ?? {}), nodes[0]?.slug ?? ''), p.part, nodes)
			);
			notes.push({ part: p.part, note: '', action: 'section' });
			continue;
		}
		if (p.kind === 'template') {
			// Eine Seite als Teil („Videos“): Teaser auf solche Seiten, so wie die Vorlage sie zeigt.
			const shown = mainOf(outlineOf(p.slug)).find(
				(x) =>
					x.slug === 'section' && [...walk(x.children ?? [])].some((y) => y.n.slug === 'teaser')
			);
			target.push(
				shown
					? { ...shown, heading: heading(p.part), note: undefined }
					: wrap(container('teaser', n || 3), p.part, { slug: 'teaser', vars: [] }, n || 3)
			);
			notes.push({ part: p.part, note: `Teaser wie Vorlage ${p.slug}`, action: 'section' });
			continue;
		}
		if (p.slug === 'carousel') {
			const words = p.part.toLowerCase().match(/[a-zäöüß]{4,}/g) ?? [];
			const fit = (/** @type {LayoutFacts['carousels'][number]} */ c) =>
				words.filter((w) => c.words.some((k) => k.startsWith(w.slice(0, 5)))).length;
			// Ohne Wort, das eine Vorlage nennt: die häufigste Folie in einem Abschnitt (nicht die
			// Galerie im Artikeltext).
			const often = (/** @type {LayoutFacts['carousels'][number]} */ c) =>
				facts.carousels.filter((x) => x.slide === c.slide).length;
			const inSection = (/** @type {LayoutFacts['carousels'][number]} */ c) =>
				facts.sections.some((x) => x.template === c.template && x.slug === 'carousel') ? 1 : 0;
			const c = [...facts.carousels].sort(
				(a, b) => fit(b) - fit(a) || inSection(b) - inSection(a) || often(b) - often(a)
			)[0];
			if (c) {
				const [slug, ...vars] = c.slide.split(' ');
				target.push(
					section(c.section, p.part, [
						{
							slug: 'carousel',
							vars: c.vars,
							children: [{ slug, vars, count: Math.max(n, c.count) }]
						}
					])
				);
				notes.push({
					part: p.part,
					note: `Karussell wie Vorlage ${c.template}`,
					action: 'section'
				});
				continue;
			}
		}
		if (p.slug === 'teaser' || p.slug === 'teaser-list') {
			const vars = namedVariants(defs.get('teaser'), p.part);
			const item = { slug: 'teaser', vars };
			const count = n || (p.slug === 'teaser-list' ? 3 : 1);
			// Teaser direkt nach dem Aufmacher stehen in seinem Abschnitt, wie auf der Vorlage.
			if (
				leadSection &&
				main[main.length - 1] === leadSection &&
				leadSection.children?.length === 1 &&
				!vars.length
			) {
				leadSection.children.push({ ...item, count });
				leadSection.note = `${leadSection.note} und „${p.part}“`;
				notes.push({
					part: p.part,
					note: `im Abschnitt des Aufmachers wie Vorlage ${facts.lead?.template}`,
					action: 'section'
				});
				continue;
			}
			const run = container(keyOf(item), count);
			target.push(wrap(run, p.part, item, count));
			notes.push({
				part: p.part,
				note: run ? `wie Vorlage ${run.template}` : 'Teaser',
				action: 'section'
			});
			continue;
		}
		const item = { slug: p.slug, vars: namedVariants(defs.get(p.slug), p.part) };
		target.push(section(sectionVars(keyOf(item), p.slug), p.part, [item]));
		notes.push({ part: p.part, note: '', action: 'section' });
	}
	// Die Aktion des Ablaufs: ein Hauptknopf, der Abbrechen-Link daneben (Block action-row). Ohne
	// genannten Knopf gehört trotzdem einer ans Ende.
	if (flowStack) {
		if (!flowActions.some((a) => a.slug === 'button'))
			flowActions.unshift({ slug: 'button', vars: ['variant=primary', 'type=submit'] });
		flowStack.children?.push({
			slug: 'stack',
			vars: ['direction=horizontal'],
			children: flowActions
		});
		notes.push({
			part: 'Formular',
			note: 'ein Abschnitt für alle Felder; im Bauplan mit den rohen Zeilen "<form>" und "</form>" in children umschließen',
			action: 'form'
		});
	}
	const slot = (/** @type {string} */ s) => (/** @type {SkeletonNode} */ n) => ({ ...n, slot: s });
	return {
		nodes: [
			{
				slug: 'page',
				vars: [],
				children: [
					...facts.frame.Kopf.map((slug) => slot('Kopf')({ slug })),
					...[...main, ...tail].map(slot('Inhalt')),
					...facts.frame.Fuß.map((slug) => slot('Fuß')({ slug }))
				]
			}
		],
		notes
	};
}
