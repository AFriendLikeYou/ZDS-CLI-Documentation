// @ts-check
/**
 * Prüfung des eigenen CSS in einer HTML-Datei (<style>-Blöcke und style-Attribute):
 * feste Farben, Abstände und Radien, wo es einen Token gibt. Pur — die Tokens
 * kommen als Liste herein, gelesen wird hier nichts.
 *
 * Alles Warnungen: Ein fester Wert kann richtig sein, er braucht nur einen Grund.
 */
import postcss from 'postcss';

/** Die Regeln als Daten — dieselben Sätze stehen in dist/AGENTS.md. */
export const STYLE_RULES = [
	{
		id: 'style/fixed-color',
		level: /** @type {const} */ ('warn'),
		text: 'Farben kommen aus den Tokens (var(--z-ds-color-…)), nicht als fester Wert — sonst stimmen sie im dunklen Modus nicht.'
	},
	{
		id: 'style/fixed-spacing',
		level: /** @type {const} */ ('warn'),
		text: 'Abstände (padding, margin, gap) kommen aus der Abstandsskala (var(--z-ds-space-…)).'
	},
	{
		id: 'style/fixed-radius',
		level: /** @type {const} */ ('warn'),
		text: 'Eckenradien kommen aus den Tokens (var(--z-ds-border-radius-…)).'
	}
];

const COLOR =
	/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\([^)]*\)|\b(?:white|black)\b/gi;
const SPACING = /^(?:padding|margin|gap|row-gap|column-gap)(?:-|$)/;
const LENGTH = /(-?\d*\.?\d+)(px|rem)\b/g;
/** Ab hier ist ein Radius als „ganz rund“ gemeint (Pille, Kreis) — dafür gibt es keinen Token. */
const PILL_REM = 6;

/** „#FFF“, „#ffffff“ und „rgb(255, 255, 255)“ sollen als derselbe Wert gelten. */
function colorKey(/** @type {string} */ value) {
	const v = value.toLowerCase().replace(/\s+/g, '');
	if (v === 'white') return '#ffffff';
	if (v === 'black') return '#000000';
	const hex = v.match(/^#([0-9a-f]{3,4})$/);
	if (hex) return `#${[...hex[1]].map((c) => c + c).join('')}`;
	const rgb = v.match(/^rgba?\((\d+),(\d+),(\d+)\)$/);
	if (rgb)
		return `#${rgb
			.slice(1)
			.map((n) => Number(n).toString(16).padStart(2, '0'))
			.join('')}`;
	return v;
}

const toRem = (/** @type {string} */ n, /** @type {string} */ unit) =>
	unit === 'px' ? Number(n) / 16 : Number(n);

/**
 * Nachschlagetabellen aus der Token-Liste.
 * @param {{ name: string, light: string }[]} tokens
 */
function tables(tokens) {
	/** @type {Map<string, string[]>} */
	const colors = new Map();
	/** @type {{ name: string, rem: number }[]} */
	const spaces = [];
	/** @type {{ name: string, rem: number }[]} */
	const radii = [];
	for (const t of tokens) {
		if (t.name.startsWith('--z-ds-color-') && !t.name.endsWith('--rgb')) {
			const key = colorKey(t.light);
			colors.set(key, [...(colors.get(key) ?? []), t.name]);
		}
		const rem = t.light.match(/^(\d*\.?\d+)rem$/);
		if (!rem) continue;
		// Nur die Stufen mit Zahl im Namen (space-16): Die Namen sagen den Wert gleich mit.
		if (/^--z-ds-space-\d+$/.test(t.name)) spaces.push({ name: t.name, rem: Number(rem[1]) });
		if (t.name.startsWith('--z-ds-border-radius-'))
			radii.push({ name: t.name, rem: Number(rem[1]) });
	}
	return { colors, spaces, radii };
}

/** @param {{ name: string, rem: number }[]} scale @param {number} rem */
const nearest = (scale, rem) =>
	scale.reduce((best, s) => (Math.abs(s.rem - rem) < Math.abs(best.rem - rem) ? s : best));

/**
 * Feste Längen in einem Wert, die nicht genau auf der Skala liegen oder keinen Token nutzen.
 * @param {string} value @param {{ name: string, rem: number }[]} scale @param {number} [max]
 */
function fixedLengths(value, scale, max = Infinity) {
	const hits = [];
	for (const [text, n, unit] of value.matchAll(LENGTH)) {
		const rem = Math.abs(toRem(n, unit));
		if (rem === 0 || rem >= max) continue;
		const token = nearest(scale, rem);
		hits.push({ text, token: token.name, exact: token.rem === rem });
	}
	return hits;
}

/**
 * @param {import('node-html-parser').HTMLElement} root
 * @param {(el: import('node-html-parser').HTMLElement) => number | undefined} line
 * @param {{ name: string, light: string }[]} tokens
 * @returns {import('./types.js').Finding[]}
 */
export function checkStyles(root, line, tokens) {
	if (!tokens.length) return [];
	const { colors, spaces, radii } = tables(tokens);
	/** @type {import('./types.js').Finding[]} */
	const findings = [];

	/** @param {string} css @param {number | undefined} firstLine */
	const scan = (css, firstLine) => {
		let ast;
		try {
			ast = postcss.parse(css);
		} catch {
			return; // Kaputtes CSS ist nicht Sache dieser Prüfung.
		}
		ast.walkDecls((decl) => {
			// Eigene Variablen dürfen feste Werte tragen — dort wird ein Wert benannt, nicht benutzt.
			if (decl.prop.startsWith('--')) return;
			const at =
				firstLine === undefined ? undefined : firstLine + (decl.source?.start?.line ?? 1) - 1;
			// Was schon aus einem Token kommt, zählt nicht — auch nicht dessen Ersatzwert.
			const value = decl.value.replace(/var\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '');
			const prop = decl.prop.toLowerCase();

			for (const [color] of value.matchAll(COLOR)) {
				const names = colors.get(colorKey(color)) ?? [];
				findings.push({
					rule: 'style/fixed-color',
					level: 'warn',
					line: at,
					message: `Feste Farbe ${color} bei ${prop}.`,
					suggestion: names.length
						? `Gleicher Wert als Token: ${names
								.slice(0, 3)
								.map((n) => `var(${n})`)
								.join(' oder ')}`
						: 'Den passenden Farb-Token wählen (Liste in tokens.json).'
				});
			}
			if (SPACING.test(prop))
				for (const hit of fixedLengths(value, spaces))
					findings.push({
						rule: 'style/fixed-spacing',
						level: 'warn',
						line: at,
						message: `Fester Abstand ${hit.text} bei ${prop}.`,
						suggestion: hit.exact
							? `Gleicher Wert als Token: var(${hit.token})`
							: `Nicht auf der Skala. Nächste Stufe: var(${hit.token})`
					});
			if (/^border(?:-\w+)*-radius$/.test(prop))
				for (const hit of fixedLengths(value, radii, PILL_REM))
					findings.push({
						rule: 'style/fixed-radius',
						level: 'warn',
						line: at,
						message: `Fester Radius ${hit.text}.`,
						suggestion: hit.exact
							? `Gleicher Wert als Token: var(${hit.token})`
							: `Nicht auf der Skala. Nächste Stufe: var(${hit.token})`
					});
		});
	};

	for (const el of root.querySelectorAll('style')) scan(el.text, line(el));
	for (const el of root.querySelectorAll('[style]')) scan(el.getAttribute('style') ?? '', line(el));
	return findings;
}
