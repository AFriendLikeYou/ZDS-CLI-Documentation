// @ts-check
/**
 * Vorlage für eine neue Komponente: die drei Dateien, die es braucht — Definition
 * (Maschine), CSS (Aussehen) und Markdown (Redaktion). Pur: gibt Text zurück, schreibt
 * nichts. `zds new` legt die Dateien an; alles Weitere (Seite, Navigation, CLI, MCP,
 * Manifest) entsteht danach von selbst.
 */

/** 'fact-box' → 'Fact Box' */
export const titleFromSlug = (/** @type {string} */ slug) =>
	slug
		.split('-')
		.map((w) => w.charAt(0).toUpperCase() + w.slice(1))
		.join(' ');

/**
 * @param {{ slug: string, name?: string, category?: string, level?: string, date?: string }} input
 * @returns {Record<string, string>}  Dateiname → Inhalt
 */
export function scaffold({
	slug,
	name = titleFromSlug(slug),
	category = 'Inhalt',
	level = 'molecule',
	date = ''
}) {
	const root = `z-${slug}`;
	const q = (/** @type {string} */ s) => s.replaceAll("'", "\\'");
	const def = `// @ts-check
// Angelegt mit \`npm run new -- ${slug}\`. Alles, was hier steht, erscheint automatisch auf der
// Doku-Seite, in der CLI, im MCP-Server und im Manifest.

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: '${slug}',
	name: '${q(name)}',
	category: '${q(category)}',
	// Ebene nach Atomic Design: atom (enthält keine andere Komponente außer icon), molecule
	// (nur aus Atomen, eine Aufgabe) oder organism (enthält Moleküle oder ist ein Seitenbereich).
	level: '${q(level)}',
	root: '${root}',
	extraClasses: ['${root}__text'],
	files: { css: '${slug}.css' },
	// Das Markup. {classes} setzt die Klassen der Varianten ein, {text} den Text.
	template: '<div class="${root}{classes}"><p class="${root}__text">{text}</p></div>',
	props: {
		variant: {
			type: 'enum',
			default: 'default',
			description: 'Wie auffällig die Komponente ist.',
			options: {
				default: { label: 'Standard' },
				emphasized: { label: 'Betont', class: '${root}--emphasized' }
			}
		},
		text: {
			type: 'text',
			default: 'Beispieltext',
			description: 'Der sichtbare Text.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true }
	},
	rules: [],
	related: [],
	provenance: { source: 'Neu im Paket${date ? ` (${date})` : ''}' }
};
`;
	const css = `/* ${root} — neu im Paket. Nur Tokens verwenden (var(--z-ds-…)), keine festen Werte. */
.${root} {
	padding: var(--z-ds-space-16);
	border-radius: var(--z-ds-border-radius-4);
	background-color: var(--z-ds-color-background-10);
	color: var(--z-ds-color-text-100);
}
.${root}--emphasized {
	background-color: var(--z-ds-color-text-100);
	color: var(--z-ds-color-background-0);
}
.${root}__text {
	margin: 0;
	font-size: var(--z-ds-fontsize-16);
	line-height: var(--z-ds-lineheight-15);
}
`;
	const md = `---
status: draft
summary: "${name}: hier in einem Satz beschreiben, wofür die Komponente da ist."
a11y:
  - topic: Rolle
    text: Hier beschreiben, wie Screenreader die Komponente erleben.
---

## Wann verwenden

- Hier die typischen Einsätze aufzählen.

## Wann nicht

- Hier sagen, wofür es etwas Besseres gibt, in der Form „Situation: was stattdessen gilt“, zum Beispiel „Für eine Rückmeldung nach einer Handlung: dafür die [Toast Message](toast-message).“
`;
	return { [`${slug}.def.js`]: def, [`${slug}.css`]: css, [`${slug}.md`]: md };
}
