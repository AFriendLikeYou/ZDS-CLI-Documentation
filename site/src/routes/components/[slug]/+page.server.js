import { error } from '@sveltejs/kit';
import { COMPONENTS, findComponent } from '$lib/server/data.js';
import { blockList } from '$lib/server/blocks.js';
import { anchor, usageCards } from '$lib/server/guide.js';
import { renderGuidance, renderMarkdown } from '$lib/server/markdown.js';

// EINE Route für alle Komponenten: Eine neue Komponente im Paket bekommt ihre
// Seite, ohne dass hier eine Datei entsteht.
export const entries = () => COMPONENTS.map((c) => ({ slug: c.slug }));

/** Abschnitte mit festem Namen haben einen festen Platz auf der Seite. */
const FACTS = 'Steckbrief';
const HISTORY = ['Entscheidungen und Verlauf', 'Entscheidungen', 'Verlauf'];

/**
 * Teilt den Redaktionstext an den Überschriften zweiter Ebene.
 * @param {string} md
 * @returns {{ title: string, body: string }[]}
 */
const sections = (md) =>
	(md ?? '')
		.split(/^(?=## )/m)
		.filter((part) => part.trim())
		.map((part) => {
			const [, title = '', body = part] = part.match(/^## (.+)\n([\s\S]*)$/) ?? [];
			return { title: title.trim(), body };
		});

/**
 * Steckbrief aus der Redaktion: je Eintrag „### Begriff“ und darunter der Text (Synonyme,
 * Abgrenzung …). Was das Paket ohnehin weiß (Kategorie, Varianten, Zustände, Bauteile), zeigt
 * die Seite an anderer Stelle; ohne geschriebenen Steckbrief entfällt der Abschnitt.
 * @param {string} md
 */
const facts = (md) =>
	md
		.split(/^(?=### )/m)
		.filter((part) => part.startsWith('### '))
		.map((part) => {
			const [, key = '', body = ''] = part.match(/^### (.+)\n([\s\S]*)$/) ?? [];
			return { key: key.trim(), html: renderMarkdown(body.trim()) };
		});

/**
 * Redaktionstext der Komponente: Jeder Abschnitt bekommt eine Sprungmarke und einen Eintrag in
 * der Sprungliste; „Wann verwenden / Wann nicht“ wird ein Do/Don’t-Paar (Bausteine für Blocks.svelte).
 * @param {string} html
 */
function guidanceSections(html) {
	const blocks = blockList();
	/** @type {[string, string][]} */
	const toc = [];
	// Erst das Kartenpaar einsetzen (es ersetzt zwei Überschriften durch eine), dann Sprungmarken.
	const out = usageCards(html, blocks).replace(/<h2>([^<]+)<\/h2>/g, (_, text) => {
		const id = `g-${anchor(text)}`;
		toc.push([id, text]);
		return `<h2 id="${id}">${text}</h2>`;
	});
	return { guidance: blocks.split(out), guidanceToc: toc };
}

export function load({ params }) {
	const component = findComponent(params.slug);
	if (!component) error(404, `Keine Komponente „${params.slug}“.`);
	// Rohes CSS, Markdown-Doku und Redaktionstext braucht der Browser nicht.
	const { css, doc, guidance, ...rest } = component;
	const parts = sections(guidance);
	const pick = (/** @type {string[]} */ names) => parts.find((p) => names.includes(p.title));
	const history = pick(HISTORY);
	const usage = parts
		.filter((p) => p.title !== FACTS && !HISTORY.includes(p.title))
		.map((p) => `## ${p.title}\n${p.body}`)
		.join('\n');
	return {
		component: rest,
		facts: facts(pick([FACTS])?.body ?? ''),
		...guidanceSections(renderGuidance(usage)),
		historyHtml: history ? renderMarkdown(history.body) : ''
	};
}
