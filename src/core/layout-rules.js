// @ts-check
// Layout-Regeln am Markup (ohne Browser), im Format der Kompositionsregeln (grammar.js). Herkunft:
// OpenUI („every item in a block must have the same structure“). Hinter Schaltern aus
// experiments.js, bis die A/B-Messung entschieden hat.
import { exp } from './experiments.js';

/** @typedef {import('./check.js').CheckContext} Ctx */
/** @typedef {import('./types.js').Finding} Finding */

const classesOf = (/** @type {any} */ el) =>
	String(el.getAttribute?.('class') ?? '')
		.split(/\s+/)
		.filter(Boolean);
/** Wurzelklasse eines Bausteins: z-name ohne __ und --. */
const rootOf = (/** @type {any} */ el) =>
	classesOf(el).find((c) => /^z-[a-z0-9-]+$/.test(c) && !c.includes('__')) ?? null;

/** Der Baustein in einer Rasterzelle: die Zelle selbst oder ihr erster Baustein darin. */
function unitOf(/** @type {any} */ cell) {
	if (rootOf(cell)) return cell;
	for (const el of cell.querySelectorAll('[class]')) if (rootOf(el)) return el;
	return null;
}

/** Varianten (ohne Inhaltsart is-…, die sagt was, nicht wie) und vorhandene Teile eines Bausteins. */
function signature(/** @type {any} */ el, /** @type {string} */ root) {
	const mods = classesOf(el)
		.filter((c) => c.startsWith(`${root}--`) && !c.startsWith(`${root}--is-`))
		.map((c) => c.slice(root.length + 2));
	const parts = new Set();
	for (const d of el.querySelectorAll('[class]'))
		for (const c of classesOf(d))
			if (c.startsWith(`${root}__`) && !c.includes('--')) parts.add(c.slice(root.length + 2));
	return { mods: mods.sort(), parts: [...parts].sort() };
}

const diff = (/** @type {string[]} */ a, /** @type {string[]} */ b) =>
	a.filter((x) => !b.includes(x));

/** @type {import('./grammar.js').COMPOSITION_RULES} */
export const LAYOUT_RULES = [
	{
		id: 'grid/sibling-structure',
		scope: 'grid',
		kind: 'dependency',
		rule: 'same(component, variants, parts) for siblings in a grid',
		severity: 'warn',
		text: 'Gleiche Bausteine nebeneinander im Grid sind gleich gebaut: dieselben Varianten und dieselben Teile (etwa alle mit Bild oder alle ohne).',
		why: 'Nebeneinander vergleicht das Auge: Fehlt einem Teaser das Bild oder hat er ein anderes Layout, werden die Karten ungleich hoch und die Zeile wirkt zufällig.',
		fix: 'Alle Einträge der Zeile mit denselben Werten bauen (layout, image, Teile). Ist einer bewusst anders (Aufmacher), ihn aus dem Grid nehmen oder grid columns=featured setzen.',
		source: 'OpenUI (thesysdev/openui) Prompt-Regeln für Kartenblöcke; Schalter ZDS_EXP=sibling',
		components: ['grid', 'teaser'],
		check: ({ root, line }) => {
			if (!exp('sibling')) return [];
			/** @type {Finding[]} */
			const out = [];
			for (const grid of root.querySelectorAll('.z-grid')) {
				if (classesOf(grid).includes('z-grid--featured')) continue;
				/** @type {Map<string, any[]>} */
				const groups = new Map();
				for (const cell of grid.childNodes.filter((/** @type {any} */ n) => n.tagName)) {
					const unit = unitOf(cell);
					const r = unit && rootOf(unit);
					if (!r || r === 'z-gap-marker') continue;
					groups.set(r, [...(groups.get(r) ?? []), unit]);
				}
				for (const [r, units] of groups) {
					if (units.length < 2) continue;
					const sigs = units.map((u) => signature(u, r));
					const key = (/** @type {{mods: string[], parts: string[]}} */ s) =>
						`${s.mods.join(',')}|${s.parts.join(',')}`;
					const counts = new Map();
					for (const s of sigs) counts.set(key(s), (counts.get(key(s)) ?? 0) + 1);
					if (counts.size < 2) continue;
					const common = [...counts].sort((a, b) => b[1] - a[1])[0][0];
					const base = sigs.find((s) => key(s) === common);
					const odd = sigs.findIndex((s) => key(s) !== common);
					const s = sigs[odd];
					const what = [
						...diff(s.mods, base.mods).map((m) => `Variante ${m}`),
						...diff(base.mods, s.mods).map((m) => `ohne Variante ${m}`),
						...diff(s.parts, base.parts).map((p) => `zusätzlich ${p}`),
						...diff(base.parts, s.parts).map((p) => `ohne ${p}`)
					];
					out.push({
						rule: 'grid/sibling-structure',
						level: 'warn',
						line: line(units[odd]),
						message: `${units.length} × .${r} im Grid, Eintrag ${odd + 1} ist anders gebaut (${what.join(', ')}).`,
						suggestion:
							'Alle Einträge der Zeile gleich bauen (dieselben Werte für layout, image und Teile). Ist einer bewusst anders, ihn aus dem Grid nehmen oder grid columns=featured setzen.'
					});
				}
			}
			return out;
		}
	}
];
