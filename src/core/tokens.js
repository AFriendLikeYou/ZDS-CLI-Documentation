// @ts-check
// Design-Tokens: Liste mit Ebene, Zweck und Verwendung, dazu der Theme-Vertrag.
// Was ein einzelner Baustein an Tokens nutzt, steht in anatomy.js.
import { COMPONENTS, TOKENS } from './registry.js';
import { themeContract as buildContract, themeContractDoc } from './theme-contract.js';

/**
 * Tokens mit Ebene und Zweck. Ebene „rolle“: nach Bedeutung benannt (Text, Fläche, Linie …) und
 * erste Wahl. Ebene „palette“: Grundfarben ohne Bedeutung, nur wenn keine Rolle passt.
 * @param {{ purpose?: string, query?: string }} [opts]
 */
export function tokens({ purpose, query } = {}) {
	const usage = tokenUsage();
	const list = TOKENS.map((t) => {
		const role = tokenRole(t.name);
		// Stellen, die zum Zweck passen, zuerst: bei Text-Tokens die Schriftfarbe, nicht die Fläche.
		const fits = { Text: /^color$/, Fläche: /^background/, Linie: /^(border|outline)/ }[
			role.purpose
		];
		const uses = [...(usage.get(t.name) ?? [])].sort(
			(a, b) => Number(!!fits?.test(b.property)) - Number(!!fits?.test(a.property))
		);
		return {
			...t,
			...role,
			...(TOKEN_USE[t.name] ? { use: TOKEN_USE[t.name] } : {}),
			// Wo das Paket den Token schon nutzt, aus dem CSS gelesen: der beste Hinweis, wofür er gedacht ist.
			// Je Komponente die erste (passendste) Stelle, damit vier Einträge vier Komponenten zeigen.
			usedIn: uses
				.filter((u, i) => uses.findIndex((v) => v.component === u.component) === i)
				.slice(0, 4)
				.map((u) => `${u.component}: ${u.selector} (${u.property})`),
			usedCount: uses.length
		};
	});
	const q = String(query ?? '')
		.toLowerCase()
		.trim();
	// Auch nach dem Wert suchen: Ein Agent hat oft „24px“ oder „#e3e3e3“ aus einem Entwurf und sucht
	// den Token dazu. In Runde 21 fand „24“ nichts. Zahlen in px oder rem gelten als gleich (1rem = 16px).
	const px = (/** @type {string} */ v) => {
		const m = /^(-?[\d.]+)(px|rem)?$/.exec(String(v ?? '').trim());
		return m ? Number(m[1]) * (m[2] === 'rem' ? 16 : 1) : null;
	};
	const wanted = px(q);
	const byValue = (/** @type {any} */ t) =>
		wanted !== null
			? px(t.light) === wanted
			: q.startsWith('#') && String(t.light).toLowerCase() === q;
	return list.filter(
		(t) =>
			(!purpose || t.purpose.toLowerCase() === String(purpose).toLowerCase()) &&
			(!q ||
				t.name.includes(q) ||
				t.purpose.toLowerCase().includes(q) ||
				String(t.use ?? '')
					.toLowerCase()
					.includes(q) ||
				byValue(t))
	);
}

/**
 * Theme-Vertrag: welche Tokens ein Entwurf nutzen darf, wofür und in welchen Stufen (theme-contract.js).
 * Dieselben Stufen nutzt das Bedienfeld der Vorschau.
 */
export function themeContract() {
	const contract = buildContract(tokens({}));
	return { ...contract, text: themeContractDoc(contract) };
}

/**
 * Wofür die Rollen-Stufen gedacht sind (Krehel: primary/secondary/tertiary-foreground). Die Namen
 * kommen von zeit.de und bleiben; der Zweck ist aus den Stellen abgeleitet, an denen das Paket die
 * Tokens nutzt (usedIn), und steht deshalb hier, nicht an zweiter Stelle im CSS.
 */
const TOKEN_USE = {
	'--z-ds-color-text-100': 'Haupttext: Fließtext, Überschriften, Titel; erste Wahl für Schrift.',
	'--z-ds-color-text-70': 'Nebentext: Einleitung, Beschriftungen von Feldern, leise Symbole.',
	'--z-ds-color-text-55':
		'Metadaten und Zurückhaltendes: Datum, Zähler, Platzhalter, inaktive Einträge.',
	'--z-ds-color-text-40':
		'Deaktiviert: Schrift und Ränder von Elementen, die gerade nicht bedienbar sind.',
	'--z-ds-color-background-0': 'Seitengrund und Flächen, die auf dem Grund liegen (Dialog, Kopf).',
	'--z-ds-color-background-10': 'Getönte Fläche: Box, Knopf in Ruhe, Hover auf hellem Grund.',
	'--z-ds-color-background-20': 'Stärker getönt: Hover auf getönter Fläche, Bildplatzhalter.',
	'--z-ds-color-border-70': 'Trennlinie: zwischen Abschnitten, unter Kopf und Listeneinträgen.',
	'--z-ds-color-border-100':
		'Rand von Eingaben: Feld, Häkchen, Auswahl; deutlich genug für Bedienelemente.',
	'--z-ds-color-accent-100': 'Markenrot: Kicker, Hervorhebung, Hover von Links im Text; sparsam.',
	'--z-ds-color-data-ground':
		'ENTWURF, in Figma anlegen: Grund einer Grafik (warmes Weiß). Aus den ZDS-Tokens v3 (viz/ground).',
	'--z-ds-color-data-track':
		'ENTWURF, in Figma anlegen: Spur hinter einem Balken, inaktiver Balken (viz/bar-idle).',
	'--z-ds-color-data-bar': 'ENTWURF, in Figma anlegen: Balken, Linie oder Wert, der zählt.',
	'--z-ds-color-data-label':
		'ENTWURF, in Figma anlegen: Beschriftung und Achsen in Grafiken (viz/label, 4,6:1 auf ground).',
	'--z-ds-color-data-marker':
		'ENTWURF, in Figma anlegen: eine Hervorhebung je Grafik (aktueller Wert, Markierung). Parteifarben fehlen: als Lücke nennen.'
};

/** @type {Map<string, { component: string, selector: string, property: string }[]> | undefined} */
let usageCache;
/**
 * Jede Stelle im Komponenten-CSS, an der ein Token steht (Komponente, Selektor, Eigenschaft).
 * Gelesen, nicht eingetragen, wie die Token-Doku bei Astryx aus dem Code entsteht.
 */
function tokenUsage() {
	if (usageCache) return usageCache;
	/** @type {Map<string, { component: string, selector: string, property: string }[]>} */
	const map = new Map();
	for (const { def, css } of COMPONENTS.values()) {
		if (def.status === 'test') continue;
		const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
		for (const [, selector, body] of plain.matchAll(/([^{}@]+)\{([^{}]*)\}/g))
			for (const [, property, value] of body.matchAll(/([a-z-]+)\s*:\s*([^;]+)/g))
				for (const [, name] of value.matchAll(/var\((--z-[\w-]+)/g)) {
					const list = map.get(name) ?? [];
					const sel = selector.trim().split(/\s*,\s*/)[0];
					if (!list.some((u) => u.component === def.slug && u.property === property))
						list.push({ component: def.slug, selector: sel, property });
					map.set(name, list);
				}
	}
	return (usageCache = map);
}

/** Ebene und Zweck aus dem Namen eines Tokens. @param {string} name */
function tokenRole(name) {
	const n = name.replace(/^--z-ds-/, '');
	const rules = /** @type {[RegExp, string, "rolle" | "palette"][]} */ ([
		[/^color-general-/, 'Grundfarbe', 'palette'],
		[/^color-background-/, 'Fläche', 'rolle'],
		[/^color-text-/, 'Text', 'rolle'],
		[/^color-border-/, 'Linie', 'rolle'],
		[/^color-focus-/, 'Fokus', 'rolle'],
		[/^color-(error|success|warning)/, 'Status', 'rolle'],
		[/^color-data-/, 'Grafik', 'rolle'],
		[/^color-/, 'Farbe', 'rolle'],
		[/^space-/, 'Abstand', 'rolle'],
		[/^fontsize-/, 'Schriftgröße', 'rolle'],
		[/^lineheight-/, 'Zeilenhöhe', 'rolle'],
		[/^border-radius-/, 'Rundung', 'rolle'],
		[/^(content|page)-width$|^--z-gap$/, 'Layout', 'rolle']
	]);
	const [, purpose, tier] = rules.find(([re]) => re.test(n)) ?? [null, 'Sonstiges', 'rolle'];
	return { purpose, tier };
}
