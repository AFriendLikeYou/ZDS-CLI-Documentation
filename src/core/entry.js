// @ts-check
// Grundzugriff auf Bausteine: Eintrag zu einem Slug, Prüfung der Detailstufe, Liste aller Bausteine.
// Keine Doku-Texte und kein Markup — das steht in component-doc.js und render.js.
import { DETAILS } from '../cli/commands.js';
import { ZdsError, similar } from './errors.js';
import { aliasesOf, factsOf } from './markdown.js';
import { COMPONENTS } from './registry.js';

/** @param {string} slug */
export function entry(slug) {
	const q = String(slug ?? '').toLowerCase();
	const e = COMPONENTS.get(q);
	if (!e) {
		// Heißt die Komponente anders („Notification“ → toast-message), zuerst diesen Treffer vorschlagen.
		const byAlias = [...COMPONENTS.values()]
			.filter((c) => aliasesOf(c.md).some((a) => a.toLowerCase() === q))
			.map((c) => ({ name: c.def.slug, reason: `heißt auch „${slug}“` }));
		throw new ZdsError('ERR_UNKNOWN_COMPONENT', `Keine Komponente „${slug}“.`, [
			...byAlias,
			...similar(q, [...COMPONENTS.keys()]).filter((s) => !byAlias.some((a) => a.name === s.name))
		]);
	}
	return e;
}

/** @param {string} detail */
export function assertDetail(detail) {
	if (!(/** @type {readonly string[]} */ (DETAILS).includes(detail)))
		throw new ZdsError(
			'ERR_INVALID_DETAIL',
			`Detailstufe „${detail}“ gibt es nicht (${DETAILS.join(', ')}).`,
			similar(detail, DETAILS)
		);
	return /** @type {'brief'|'compact'|'full'} */ (detail);
}

export function listComponents() {
	return [...COMPONENTS.values()].map(({ def, md }) => ({
		slug: def.slug,
		name: def.name,
		category: def.category,
		level: def.level,
		status: def.status,
		summary: def.summary,
		aliases: aliasesOf(md),
		confusedWith: factsOf(md)['Nicht verwechseln mit'] ?? null,
		missingStates: Object.values(def.states)
			.filter((s) => !s.implemented)
			.map((s) => s.label)
	}));
}
