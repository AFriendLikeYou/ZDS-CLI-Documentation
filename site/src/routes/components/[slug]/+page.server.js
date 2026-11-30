import { error } from '@sveltejs/kit';
import tokenList from '@zeitonline/zds/dist/tokens.json';
import { COMPONENTS, findComponent, LEVELS } from '$lib/server/data.js';
import { blockList } from '$lib/server/blocks.js';
import { layoutDemo } from '$lib/server/layout-demo.js';
import { anchor, usageCards } from '$lib/server/guide.js';
import { renderGuidance, renderMarkdown } from '$lib/server/markdown.js';

// EINE Route für alle Komponenten: Eine neue Komponente im Paket bekommt ihre
// Seite, ohne dass hier eine Datei entsteht.
export const entries = () => COMPONENTS.map((c) => ({ slug: c.slug }));

/**
 * Der Steckbrief hat einen festen Platz im Überblick. „Entscheidungen und Verlauf“ kommt getrennt
 * als `history` aus dem Paket (es sortiert die Überschriften), damit Website und Agenten
 * dieselbe Grenze ziehen.
 */
const FACTS = 'Steckbrief';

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
	const { css, doc, guidance, history, ...rest } = component;
	/** @type {{ title: string, text: string }[]} */
	const parts = guidance;
	const usage = parts
		.filter((p) => p.title !== FACTS)
		.map((p) => `## ${p.title}\n\n${p.text}`)
		.join('\n\n');
	// Werte der Tokens, die die Komponente nutzt (hell / dunkel) — für die Vorschau in „Tokens“.
	const used = new Set((component.tokens ?? []).flatMap((g) => g.tokens.map((t) => t.name)));
	const tokenValues = Object.fromEntries(
		tokenList.filter((t) => used.has(t.name)).map((t) => [t.name, { light: t.light, dark: t.dark }])
	);
	return {
		layoutDemo: layoutDemo(params.slug),
		// Ebene für die Brotkrumen: Komponenten / Atome. Layout und Werkzeug haben keine Übersichtsseite.
		level: ['atom', 'molecule', 'organism'].includes(component.level)
			? (LEVELS.find((l) => l.level === component.level) ?? null)
			: null,
		tokenValues,
		component: rest,
		facts: facts(parts.find((p) => p.title === FACTS)?.text ?? ''),
		...guidanceSections(renderGuidance(usage)),
		historyHtml: history ? renderMarkdown(history) : ''
	};
}
