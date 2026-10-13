// @ts-check
import { parse } from 'yaml';

/**
 * `---\nyaml\n---\nText` → { data, body }. Redaktionelle Felder stehen im
 * Frontmatter, damit ein Git-CMS (Sveltia) sie als Formular bearbeiten kann.
 * @param {string} raw
 */
export function splitFrontmatter(raw) {
	const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
	return m
		? { data: parse(m[1]) ?? {}, body: raw.slice(m[0].length).trim() }
		: { data: {}, body: raw.trim() };
}

/** Felder, die die Redaktion pflegt — sie überschreiben die Definition. */
export const EDITORIAL_FIELDS = ['name', 'category', 'status', 'summary', 'a11y', 'related'];
