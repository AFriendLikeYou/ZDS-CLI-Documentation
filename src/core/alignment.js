// @ts-check
// Abgleich mit den Quellen außerhalb des Pakets: zeit.de-CSS, Figma-Schnappschüsse und Bewegung.
// Nur Befunde, keine Doku-Texte; component-doc.js hängt sie an die Bausteinauskunft.
import { allowedClasses } from './check.js';
import { figmaDiff, normalizeSnapshot } from './figma.js';
import { ZdsError } from './errors.js';
import { COMPONENTS, ZEITDE } from './registry.js';
import { motionDeclarations } from './motion.js';
import { blockOf, classesInCss, compareCss } from './zeitde.js';
import { durationToken, EASINGS, easingToken, PROPOSAL } from '../foundations/motion.js';
import { entry } from './entry.js';

/** zeit.de ändert sein CSS mit jedem Release; ältere Abgleiche gelten als veraltet. */
const MAX_ZEITDE_DAYS = 14;

/**
 * Abgleich mit zeit.de (null, solange nie abgerufen wurde). Das Paket ist die
 * Quelle; der Befund zeigt nur, wo das Live-CSS davon abweicht — so wie der
 * Figma-Abgleich zeigt, wo das Design abweicht.
 * @param {import('./registry.js').Entry} e
 */
export function zeitdeInfo(e) {
	const z = e.zeitde;
	if (!z) return null;
	const pulledAt = z.meta?.pulledAt ?? null;
	const ageDays = pulledAt ? Math.floor((Date.now() - Date.parse(pulledAt)) / 864e5) : Infinity;
	// Klassen, die zeit.de für die Komponente kennt, die Definition aber nicht beschreibt.
	const known = allowedClasses(e.def);
	const undocumented = [...classesInCss(z.css)]
		.filter((c) => z.blocks.includes(blockOf(c)) && !known.has(c))
		.sort();
	return {
		pulledAt,
		stale: ageDays > MAX_ZEITDE_DAYS,
		file: z.meta?.file ?? null,
		url: z.meta?.url ?? null,
		rules: z.rules,
		...compareCss(e.css, z.css),
		undocumented,
		adjustedFromOutside: z.elsewhere.reduce(
			(/** @type {number} */ n, /** @type {{ fromOutside: number }} */ x) => n + x.fromOutside,
			0
		),
		elsewhere: z.elsewhere
	};
}

/**
 * Bewegung: was zeit.de und die Komponenten heute an Dauern und Kurven nutzen,
 * und der Vorschlag für einheitliche Tokens — mit Zuordnung jedes heutigen Werts.
 */
export function motion() {
	const live = ZEITDE?.motion ?? null;
	/** @type {{ ms: number, count: number, token: string|null }[]} */
	const durations = (live?.durations ?? []).map(
		(/** @type {{ ms: number, count: number }} */ d) => ({ ...d, token: durationToken(d.ms) })
	);
	/** @type {{ value: string, count: number, token: string|null }[]} */
	const easings = (live?.easings ?? []).map(
		(/** @type {{ value: string, count: number }} */ e) => ({ ...e, token: easingToken(e.value) })
	);
	const sum = (
		/** @type {{ count: number, token: string|null }[]} */ list,
		/** @type {string} */ token
	) => list.filter((x) => x.token === token).reduce((n, x) => n + x.count, 0);
	return {
		status: 'vorschlag',
		pulledAt: ZEITDE?.meta?.pulledAt ?? null,
		zeitde: live
			? {
					declarations: live.declarations,
					distinctDurations: durations.filter((d) => d.ms > 0).length,
					distinctEasings: easings.length
				}
			: null,
		easings: EASINGS.map((e) => ({
			...e,
			zeitde: easings.find((x) => x.value === e.value)?.count ?? 0,
			token: easingToken(e.value)
		})),
		durations,
		proposal: {
			durations: PROPOSAL.durations.map((d) => ({
				...d,
				replaces: sum(durations, d.token),
				values: durations.filter((x) => x.token === d.token).map((x) => x.ms)
			})),
			easings: PROPOSAL.easings.map((e) => ({ ...e, replaces: sum(easings, e.token) })),
			timerFrom: PROPOSAL.timerFrom,
			open: PROPOSAL.open
		},
		components: [...COMPONENTS.values()].flatMap(({ def, css }) =>
			motionDeclarations(css)
				.filter((d) => d.duration !== null || d.easing)
				.map((d) => ({
					component: def.slug,
					...d,
					durationToken: d.duration === null ? null : durationToken(d.duration),
					easingToken: d.easing ? easingToken(d.easing) : null
				}))
		)
	};
}

/**
 * Bestand von zeit.de gegen das Paket: Welche z-*-Bausteine laufen live, welche
 * davon sind hier als Komponente beschrieben? (null, solange nie abgerufen wurde)
 */
export function zeitdeInventory() {
	if (!ZEITDE) return null;
	const owner = new Map(
		[...COMPONENTS.values()].flatMap(({ def }) =>
			[def.root, ...(def.extraClasses ?? [])].map((cls) => [cls, def.slug])
		)
	);
	const blocks = ZEITDE.blocks.map(
		(/** @type {{ block: string, selectors: number, files: string[] }} */ b) => ({
			block: b.block,
			component: owner.get(b.block) ?? null,
			selectors: b.selectors,
			stylesheets: b.files.length
		})
	);
	return {
		pulledAt: ZEITDE.meta?.pulledAt ?? null,
		blocks,
		missing: blocks
			.filter((/** @type {{ component: string|null }} */ b) => !b.component)
			.map((/** @type {{ block: string }} */ b) => b.block)
	};
}

/**
 * Figma-Verknüpfung samt berechnetem Abgleich (null ohne Figma-Gegenstück).
 * @param {import('./registry.js').Entry} e
 */
export function figmaInfo(e) {
	const { def } = e;
	if (!def.figma) return null;
	const snapshot = e.figmaSnapshot ? normalizeSnapshot(e.figmaSnapshot) : null;
	return {
		url: def.figma.url,
		stateProp: def.figma.stateProp ?? null,
		snapshot: snapshot
			? { fetchedAt: snapshot.meta.fetchedAt ?? null, set: snapshot.set, props: snapshot.props }
			: null,
		diff: snapshot ? figmaDiff(def, snapshot) : null
	};
}

/**
 * Figma-Stand aller Komponenten auf einen Blick — Grundlage für den automatischen Abgleich.
 * `status`: 'nicht-in-figma' | 'keine-momentaufnahme' | 'deckungsgleich' | 'abweichend'
 */
export function figmaOverview() {
	return [...COMPONENTS.values()].map((e) => {
		const info = figmaInfo(e);
		const issues = info?.diff?.issues ?? [];
		return {
			slug: e.def.slug,
			name: e.def.name,
			url: info?.url ?? null,
			fetchedAt: info?.snapshot?.fetchedAt ?? null,
			status: !info
				? 'nicht-in-figma'
				: !info.diff
					? 'keine-momentaufnahme'
					: issues.length
						? 'abweichend'
						: 'deckungsgleich',
			issues
		};
	});
}

/** @param {string} slug */
export function figma(slug) {
	const e = entry(slug);
	const info = figmaInfo(e);
	if (!info)
		throw new ZdsError(
			'ERR_NO_FIGMA',
			`${e.def.name} hat kein Figma-Gegenstück (figma.url fehlt in der Definition).`
		);
	return info;
}
