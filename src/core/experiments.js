// @ts-check
// Schalter für Ideen, die noch gemessen werden (A/B, evals/ab.mjs). Jede Idee ist aus, bis sie
// eingeschaltet wird: ZDS_EXP=examples,no-margin (oder ZDS_EXP=all). So läuft die Basis unverändert,
// und jede Idee lässt sich einzeln gegen sie messen. Bewährt sich eine, wird der Schalter entfernt und
// sie gilt immer; fällt sie durch, fliegt sie samt Schalter raus. Stand und Ergebnisse: evals/AB.md.

/** Ideen mit Herkunft und was sie ändern. */
export const EXPERIMENTS = /** @type {const} */ ({
	examples: {
		source: 'BELLA AGENTS.md (BAD/GOOD/WHY je Regel)',
		changes: 'Anleitung: Gegenbeispiele zu den häufigsten Regeln; check: BAD/GOOD am Befund',
		group: 'A'
	},
	'no-margin': {
		source: 'Braid (SEEK): Komponenten bringen keinen Weißraum um sich mit',
		changes:
			'check: margin an z-Klassen meldet style/component-margin; Anleitung Regel 3 ohne margin',
		group: 'A'
	},
	'strict-layout': {
		source: 'OpenUI Chat-Bibliothek: Card einziger Container, Stack verboten',
		changes:
			'Anleitung: Layout nur aus Vorlage, Section und Block; grid und stack nur, wo eine Vorlage sie setzt',
		group: 'A'
	},
	sibling: {
		source: 'OpenUI: Einträge eines Kartenblocks haben dieselbe Struktur',
		changes:
			'check: grid/sibling-structure, wenn gleiche Bausteine nebeneinander verschieden gebaut sind',
		group: 'B'
	},
	layout2: {
		source: 'BELLA (Nähe, gleich hohe Karten), impeccable (Reihenfolge), AIM (Fluchtlinien)',
		changes:
			'inspect: layout/proximity, layout/order, layout/uneven-cards, layout/cut-text, layout/edges',
		group: 'B'
	}
});

/** @typedef {keyof typeof EXPERIMENTS} Experiment */

/** Eingeschaltete Ideen aus ZDS_EXP. @param {string} [raw] */
export function activeExperiments(raw = process.env.ZDS_EXP ?? '') {
	const names = raw
		.split(',')
		.map((s) => s.trim())
		.filter(Boolean);
	if (names.includes('all')) return /** @type {Experiment[]} */ (Object.keys(EXPERIMENTS));
	return /** @type {Experiment[]} */ (names.filter((n) => n in EXPERIMENTS));
}

/** Ist die Idee eingeschaltet? @param {Experiment} name */
export const exp = (name) => activeExperiments().includes(name);
