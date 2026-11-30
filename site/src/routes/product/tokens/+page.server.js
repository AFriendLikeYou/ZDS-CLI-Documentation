import tokens from '@zeitonline/zds/dist/tokens.json';
import { manifest } from '$lib/server/data.js';

/**
 * Farbfamilien in Lesereihenfolge. Was das Upstream-Paket neu mitbringt und hier
 * nicht steht, landet unter „Weitere Farben“ — es geht nichts stillschweigend verloren.
 */
const COLOR_GROUPS = [
	['text', 'Text', 'Schrift in vier Abstufungen, von kräftig (100) bis zurückhaltend (40).'],
	['background', 'Flächen', 'Hintergründe, Ebenen und Hinweisflächen.'],
	['border', 'Rahmen', 'Linien und Ränder, dazu der Hover-Zustand.'],
	['accent', 'Akzent', 'Das ZEIT-Rot für Hervorhebungen.'],
	['error', 'Fehler', 'Fehlermeldungen und ungültige Eingaben.'],
	['focus', 'Fokus', 'Der Fokusrahmen für die Tastaturbedienung.'],
	['general', 'Schwarz und Weiß', 'Feste Werte, die im Dunkelmodus nicht wechseln.'],
	[
		'data',
		'Grafik',
		'Entwurf ohne Figma-Vorlage: Farben für Diagramme. Vor dem Livegang in Figma anlegen.'
	],
	['hey-studium', 'Hey Studium', 'Eigene Farben des Studienangebots.']
];

const short = (/** @type {string} */ name) => name.replace(/^--z-ds-/, '');
/** '0.875rem' → '14px' (Basis 16px), sonst null */
const px = (/** @type {string} */ v) =>
	/^[\d.]+rem$/.test(v) ? `${Math.round(parseFloat(v) * 16 * 100) / 100}px` : null;
const withPx = (/** @type {(typeof tokens)[number]} */ t) => ({
	...t,
	short: short(t.name),
	px: px(t.light)
});
const startsWith = (/** @type {string} */ prefix) =>
	tokens.filter((t) => t.name.startsWith(prefix)).map(withPx);

// Hilfswerte für Transparenzen (r, g, b) zeigt die Seite nicht als eigene Farbe.
const colors = tokens.filter(
	(t) => t.name.startsWith('--z-ds-color-') && !t.name.endsWith('--rgb')
);
const known = new Set();
const colorGroups = COLOR_GROUPS.map(([key, title, text]) => {
	const list = colors.filter((t) => t.name.startsWith(`--z-ds-color-${key}-`));
	for (const t of list) known.add(t.name);
	return { key, title, text, tokens: list.map(withPx) };
}).filter((g) => g.tokens.length);
const otherColors = colors.filter((t) => !known.has(t.name));
if (otherColors.length)
	colorGroups.push({
		key: 'weitere',
		title: 'Weitere Farben',
		text: 'Neu im Paket und noch keiner Familie zugeordnet.',
		tokens: otherColors.map(withPx)
	});

// Benannte Abstände (xs, m, teaser …) sind Aliase der Pixel-Skala: zeigen, welchem Wert sie entsprechen.
const space = startsWith('--z-ds-space-');
const scale = space.filter((t) => /^space-\d+$/.test(t.short));
const named = space
	.filter((t) => !/^space-\d+$/.test(t.short))
	.map((t) => ({ ...t, same: scale.find((s) => s.light === t.light)?.short ?? null }));

const background = tokens.find((t) => t.name === '--z-ds-color-background-0');

const shown = new Set(
	[
		...colors,
		...space,
		...startsWith('--z-ds-fontsize-'),
		...startsWith('--z-ds-lineheight-'),
		...startsWith('--z-ds-letter-spacing-'),
		...startsWith('--z-ds-border-radius-'),
		...startsWith('--z-ds-boxshadow-'),
		...startsWith('--z-ds-filter-')
	].map((t) => t.name)
);

export const load = () => ({
	tokens: manifest.tokens,
	// Halbtransparente Farben liegen im Produkt auf dem Seitenhintergrund — die Felder auch.
	pageBackground: { light: background?.light ?? '#ffffff', dark: background?.dark ?? '#121212' },
	colorGroups,
	rgbHelpers: tokens.filter((t) => t.name.endsWith('--rgb')).length,
	fontSizes: startsWith('--z-ds-fontsize-'),
	lineHeights: startsWith('--z-ds-lineheight-'),
	letterSpacings: startsWith('--z-ds-letter-spacing-'),
	spaceScale: scale,
	spaceNamed: named,
	radii: startsWith('--z-ds-border-radius-'),
	shadows: startsWith('--z-ds-boxshadow-'),
	filters: startsWith('--z-ds-filter-'),
	// Alles, was keine der Gruppen oben erfasst — damit neue Token-Arten sichtbar werden.
	rest: tokens.filter((t) => !shown.has(t.name) && !t.name.endsWith('--rgb')).map(withPx)
});
