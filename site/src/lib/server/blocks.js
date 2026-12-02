// @ts-check
/**
 * Bausteine einer Textseite. Der Server macht aus Markdown HTML; was eine Svelte-Komponente
 * zeichnen soll (Do/Don’t, Galerien, Schrift-Playground), wird als Platzhalter eingesetzt und
 * hier wieder herausgelöst. Blocks.svelte zeichnet die Liste.
 *
 * @typedef {{ tone: 'do' | 'dont' | 'check', label: string, note: string, example?: string, variant?: 'complete' | 'text' }} Card
 * @typedef {{ type: 'html', html: string }
 *   | { type: 'row', topic: string, body: Block[] }
 *   | { type: 'dodont', cards: Card[] }
 *   | { type: 'gallery', ratio?: string, items: { card?: Card, image: string, caption: string }[] }
 *   | { type: 'example', values: Record<string, unknown>, action: string, preview: string, command: string, markup: string, note: string }
 *   | { type: 'demo', name: 'stacking', items: { label: string, html: string, lasting: boolean }[] }
 *   | { type: 'demo', name: 'motion', enter: string, timer: string }
 *   | { type: 'group', label: string, title: string, body: Block[] }
 *   | { type: 'fontPlayground' }} Block
 */

/** Sammelt Bausteine und gibt für jeden einen Platzhalter fürs HTML zurück. */
export function blockList() {
	/** @type {Block[]} */
	const list = [];
	return {
		/** @param {Block} block */
		add: (block) => `<div data-block="${list.push(block) - 1}"></div>`,
		/**
		 * HTML an den Platzhaltern teilen: Text bleibt HTML, Platzhalter werden ihr Baustein.
		 * @param {string} html
		 * @returns {Block[]}
		 */
		split: (html) =>
			html
				.split(/<div data-block="(\d+)"><\/div>/)
				.flatMap((part, i) =>
					i % 2 ? [list[Number(part)]] : part.trim() ? [{ type: 'html', html: part }] : []
				)
	};
}
