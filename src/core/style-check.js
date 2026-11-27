// @ts-check
/**
 * Prüfung des eigenen CSS in einer HTML-Datei (<style>-Blöcke und style-Attribute):
 * feste Farben, Abstände und Radien, wo es einen Token gibt. Pur — die Tokens
 * kommen als Liste herein, gelesen wird hier nichts.
 *
 * Alles Warnungen: Ein fester Wert kann richtig sein, er braucht nur einen Grund.
 */
import postcss from 'postcss';
import { similar } from './errors.js';

/**
 * Die Regeln als Daten — dieselben Sätze stehen in dist/AGENTS.md, die Ausnahmen auch. So kennen
 * Agenten die Ausnahmen, statt sie zu erraten.
 */
export const STYLE_RULES = [
	{
		id: 'style/restyle-component',
		level: /** @type {const} */ ('error'),
		text: 'Eigenes CSS platziert Komponenten, es gestaltet sie nicht um. An Selektoren mit z-Klassen nur Abstand nach außen, Breite und Platz im Layout ändern; alles andere über Varianten und Eigenschaften.',
		exceptions: [
			'Erlaubt an Komponenten: margin, width, min-width, max-width, Position (position, inset, top, right, bottom, left, z-index) und der Platz in Flex und Grid (flex, order, align-self, justify-self, grid-area, grid-column, grid-row).'
		]
	},
	{
		id: 'style/fixed-color',
		level: /** @type {const} */ ('warn'),
		text: 'Farben kommen aus den Tokens (var(--z-ds-color-…)), nicht als fester Wert — sonst stimmen sie im dunklen Modus nicht.',
		exceptions: [
			'Eigene CSS-Variablen (--name: …) dürfen feste Werte tragen; dort wird ein Wert benannt, nicht benutzt.',
			'Der Ersatzwert in var(--z-ds-…, Ersatz) zählt nicht.'
		]
	},
	{
		id: 'style/fixed-spacing',
		level: /** @type {const} */ ('warn'),
		text: 'Abstände (padding, margin, gap) kommen aus der Abstandsskala (var(--z-ds-space-…)).',
		exceptions: ['0 braucht keinen Token.']
	},
	{
		id: 'style/fixed-radius',
		level: /** @type {const} */ ('warn'),
		text: 'Eckenradien kommen aus den Tokens (var(--z-ds-border-radius-…)).',
		exceptions: ['Ganz runde Formen (Pille, Kreis) ab 6rem bzw. 96px: dafür gibt es keinen Token.']
	},
	{
		id: 'style/fixed-font-size',
		level: /** @type {const} */ ('warn'),
		text: 'Schriftgrößen kommen aus den Tokens (var(--z-ds-fontsize-…)).'
	},
	{
		id: 'style/unknown-token',
		level: /** @type {const} */ ('warn'),
		text: 'var(--z-ds-…) nennt nur Tokens, die es gibt. Ein vertippter Name fällt still auf den Ersatzwert oder auf nichts zurück.',
		exceptions: ['Variablen, die in derselben Datei selbst festgelegt werden (--z-ds-name: …).']
	}
];

/** Welche Token-Gruppe zu welcher Eigenschaft passt: Textfarbe zu text, Hintergrund zu background. */
const COLOR_ROLE = [
	[/^(?:color|fill|stroke|caret-color|text-decoration-color)$/, '-text-'],
	[/^background/, '-background-'],
	[/^(?:border|outline|box-shadow|column-rule)/, '-border-']
];

/** Was eigenes CSS an einer Komponente ändern darf: ihren Platz, nicht ihr Aussehen. */
const LAYOUT =
	/^(?:margin(?:-.+)?|width|min-width|max-width|position|inset(?:-.+)?|top|right|bottom|left|z-index|order|flex|flex-grow|flex-shrink|flex-basis|align-self|justify-self|place-self|grid-area|grid-column(?:-.+)?|grid-row(?:-.+)?)$/;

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
	/** @type {{ name: string, rem: number }[]} */
	const fontSizes = [];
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
		if (/^--z-ds-fontsize-\d+$/.test(t.name)) fontSizes.push({ name: t.name, rem: Number(rem[1]) });
	}
	return { colors, spaces, radii, fontSizes, names: new Set(tokens.map((t) => t.name)) };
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
 * @param {Set<string>} [componentClasses]  Klassen der Komponenten; Regeln daran prüft restyle-component
 * @returns {import('./types.js').Finding[]}
 */
export function checkStyles(root, line, tokens, componentClasses = new Set()) {
	const { colors, spaces, radii, fontSizes, names: tokenNames } = tables(tokens);
	// Selbst festgelegte --z-ds-Variablen gelten als bekannt (Ausnahme zu unknown-token).
	const ownVars = new Set(
		[
			...root.querySelectorAll('style').map((el) => el.text),
			...root.querySelectorAll('[style]').map((el) => el.getAttribute('style') ?? '')
		].flatMap((css) => [...css.matchAll(/(--z-ds-[\w-]+)\s*:/g)].map((m) => m[1]))
	);
	/** @type {import('./types.js').Finding[]} */
	const findings = [];
	/** @param {string} text */
	const componentsIn = (text) =>
		[...text.matchAll(/\.?(z-[\w-]+)/g)].map((m) => m[1]).filter((c) => componentClasses.has(c));

	/**
	 * @param {string} css @param {number | undefined} firstLine
	 * @param {string[]} [owner]  Komponenten-Klassen des Elements (bei style-Attributen)
	 */
	const scan = (css, firstLine, owner) => {
		let ast;
		try {
			ast = postcss.parse(css);
		} catch {
			return; // Kaputtes CSS ist nicht Sache dieser Prüfung.
		}
		ast.walkDecls((decl) => {
			const at =
				firstLine === undefined ? undefined : firstLine + (decl.source?.start?.line ?? 1) - 1;
			if (tokens.length)
				for (const [, name] of decl.value.matchAll(/var\(\s*(--z-ds-[\w-]+)/g))
					if (!tokenNames.has(name) && !ownVars.has(name)) {
						const [hint] = similar(name, [...tokenNames]);
						findings.push({
							rule: 'style/unknown-token',
							level: 'warn',
							line: at,
							message: `Token ${name} gibt es nicht.`,
							suggestion: hint
								? `Gemeint: var(${hint.name})?`
								: 'Passenden Token mit zds tokens suchen.'
						});
					}
			// Eigene Variablen dürfen feste Werte tragen — dort wird ein Wert benannt, nicht benutzt.
			if (decl.prop.startsWith('--')) return;
			// Was schon aus einem Token kommt, zählt nicht — auch nicht dessen Ersatzwert.
			const value = decl.value.replace(/var\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '');
			const prop = decl.prop.toLowerCase();

			const parent = /** @type {any} */ (decl.parent);
			const targets =
				owner ?? (parent?.type === 'rule' ? componentsIn(String(parent.selector)) : []);
			if (targets.length && !LAYOUT.test(prop))
				findings.push({
					rule: 'style/restyle-component',
					level: 'error',
					line: at,
					message: `Eigenes CSS ändert .${targets[0]} (${prop}).`,
					suggestion:
						'Passende Variante oder Eigenschaft nehmen (zds component <slug>). Fehlt sie, die Lücke nennen, statt die Komponente umzubauen.'
				});
			if (!tokens.length) return;

			const role = COLOR_ROLE.find(([re]) => re.test(prop))?.[1];
			for (const [color] of value.matchAll(COLOR)) {
				// Erst Tokens der passenden Rolle, dann Grundfarben; Rollen anderer Art fallen weg.
				const names = (colors.get(colorKey(color)) ?? [])
					.filter((n) => !role || n.includes(role) || n.includes('-general-'))
					.sort((a, b) => Number(!role || !a.includes(role)) - Number(!role || !b.includes(role)));
				findings.push({
					rule: 'style/fixed-color',
					level: 'warn',
					line: at,
					message: `Feste Farbe ${color} bei ${prop}.`,
					suggestion: names.length
						? `Gleicher Wert als Token: ${names
								.slice(0, 3)
								.map((n) => `var(${n})`)
								.join(' oder ')}${
								names.every((n) => n.includes('-general-'))
									? '. Das ist eine Grundfarbe; passt eine Rolle (zds tokens), die nehmen, sonst stimmt der dunkle Modus nicht.'
									: ''
							}`
						: 'Den passenden Farb-Token wählen: zds tokens zeigt sie mit Zweck.'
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
			if (prop === 'font-size' || prop === 'font')
				for (const hit of fixedLengths(value, fontSizes))
					findings.push({
						rule: 'style/fixed-font-size',
						level: 'warn',
						line: at,
						message: `Feste Schriftgröße ${hit.text}.`,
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
	for (const el of root.querySelectorAll('[style]'))
		scan(
			el.getAttribute('style') ?? '',
			line(el),
			(el.getAttribute('class') ?? '').split(/\s+/).filter((c) => componentClasses.has(c))
		);
	return findings;
}
