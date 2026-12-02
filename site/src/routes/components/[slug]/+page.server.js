import { error } from '@sveltejs/kit';
import tokenList from '@zeitonline/zds/dist/tokens.json';
import { COMPONENTS, findComponent, LEVELS } from '$lib/server/data.js';
import { blockList } from '$lib/server/blocks.js';
import { layoutDemo } from '$lib/server/layout-demo.js';
import { anchor, usageCards } from '$lib/server/guide.js';
import { docBlocks } from '$lib/server/doc-blocks.js';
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
	// Erst das Kartenpaar einsetzen (es ersetzt zwei Überschriften durch eine), dann die Bausteine.
	const out = docBlocks(usageCards(html, blocks), blocks);
	/**
	 * Kapitel der Redaktion: je „## Titel“ eines, ohne die Überschrift selbst (die setzt die Seite).
	 * „Verhalten“ wird an seinen Zwischenüberschriften weiter geteilt: Jede wird ein eigenes Kapitel
	 * im Reiter Umsetzung oder Accessibility.
	 * @type {{ id: string, title: string, source: string, blocks: import('$lib/server/blocks.js').Block[] }[]}
	 */
	const chapters = [];
	for (const part of out.split(/(?=<h2>)/)) {
		const [, title = '', body = ''] = part.match(/^<h2>([^<]+)<\/h2>([\s\S]*)$/) ?? [];
		if (!title) continue;
		if (title === 'Varianten' && /<h3>/.test(body)) {
			const [intro, ...subs] = body.split(/(?=<h3>)/);
			chapters.push({
				id: `g-${anchor(title)}`,
				title,
				source: title,
				blocks: [
					...blocks.split(intro),
					...subs.map((sub, i) => {
						const [, subTitle = '', subBody = ''] = sub.match(/^<h3>([^<]+)<\/h3>([\s\S]*)$/) ?? [];
						return /** @type {const} */ ({
							type: 'group',
							label: `${i + 1} von ${subs.length}`,
							title: subTitle,
							body: blocks.split(subBody)
						});
					})
				]
			});
			continue;
		}
		if (title !== 'Verhalten') {
			chapters.push({ id: `g-${anchor(title)}`, title, source: title, blocks: blocks.split(body) });
			continue;
		}
		const [intro, ...subs] = body.split(/(?=<h3>)/);
		if (!subs.length)
			chapters.push({ id: 'g-verhalten', title, source: title, blocks: blocks.split(intro) });
		for (const sub of subs) {
			const [, subTitle = '', subBody = ''] = sub.match(/^<h3>([^<]+)<\/h3>([\s\S]*)$/) ?? [];
			chapters.push({
				id: `g-${anchor(subTitle)}`,
				title: subTitle,
				source: title,
				blocks: blocks.split(subBody)
			});
		}
	}
	// Voreinstellungen der Bühne im Seitenkopf: je Variante ihr erstes Beispiel (Name, Werte, Action).
	const presets = chapters
		.flatMap((ch) => ch.blocks)
		.flatMap((b) => {
			if (b.type !== 'group') return [];
			const ex = b.body.find((x) => x.type === 'example');
			return ex?.type === 'example'
				? [{ label: b.title, values: ex.values, action: ex.action }]
				: [];
		});
	return { chapters, presets };
}

/**
 * Karten „Verwandte Komponenten“. Der kurze Satz kommt aus dem Steckbrief („[Modal](modal): verlangt
 * eine Entscheidung.“); fehlt er dort, ist es der erste Satz der Zusammenfassung.
 * @param {any} component
 * @param {string} factsText
 */
function relatedCards(component, factsText) {
	const confused =
		factsText.split(/^### /m).find((t) => t.startsWith('Nicht verwechseln mit')) ?? '';
	const slugs = [
		...new Set([
			...[...confused.matchAll(/\]\(([a-z][a-z0-9-]*)\)/g)].map((m) => m[1]),
			...(component.related ?? [])
		])
	];
	return slugs
		.map((slug) => findComponent(slug))
		.filter((r) => r && r.slug !== component.slug)
		.map((/** @type {any} */ r) => {
			const own = confused.match(new RegExp(`\\]\\(${r.slug}\\):\\s*([^.\\[]+)`))?.[1].trim();
			const note = own ?? String(r.summary).split(/(?<=[a-zäöüß)])[.:] | — /)[0];
			return { slug: r.slug, name: r.name, note: note.charAt(0).toUpperCase() + note.slice(1) };
		});
}
export function load({ params }) {
	const component = findComponent(params.slug);
	if (!component) error(404, `Keine Komponente „${params.slug}“.`);
	// Rohes CSS, Markdown-Doku und Redaktionstext braucht der Browser nicht.
	const { css, doc, guidance, history, ...rest } = component;
	// Auswahlwerte, die es nur im CSS von zeit.de gibt und nicht in Figma (figma: false), zeigt die
	// Seite nicht: Bühne, Anatomie und Varianten folgen der Vorlage. Im Paket bleiben sie gültig.
	rest.props = Object.fromEntries(
		Object.entries(rest.props).map(([name, p]) => [
			name,
			/** @type {any} */ (p).type === 'enum'
				? {
						.../** @type {any} */ (p),
						options: Object.fromEntries(
							Object.entries(/** @type {any} */ (p).options).filter(
								([, o]) => /** @type {any} */ (o).figma !== false
							)
						)
					}
				: p
		])
	);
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
		// Verwandte Komponenten für die kompakten Karten am Ende von „Anwendung“: erst die Alternativen
		// aus dem Steckbrief („Nicht verwechseln mit“), dann, was das Paket als verwandt führt.
		related: relatedCards(component, parts.find((p) => p.title === FACTS)?.text ?? ''),
		historyHtml: history ? renderMarkdown(history) : ''
	};
}
