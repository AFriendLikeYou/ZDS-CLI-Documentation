// @ts-check
// Suchen und Vorschlagen: Volltextsuche über Bausteine, Leitfäden, Icons und Vorlagen, dazu suggest.
// Die Bewertung selbst steht in suggest.js; hier nur die Hülle für die Oberflächen.
import { suggestFor } from './suggest.js';
import { ZdsError } from './errors.js';
import { editorialSections, factsOf } from './markdown.js';
import { COMPONENTS, DOCS, ICONS, TEMPLATES } from './registry.js';
import { listTemplates } from './templates.js';
import { lookFor, withoutLooks } from './appearance.js';

/**
 * @param {string} query
 * @param {{ limit?: number }} [opts]
 */
export function search(query, { limit = 10 } = {}) {
	const q = String(query ?? '')
		.toLowerCase()
		.trim();
	if (!q) throw new ZdsError('ERR_NO_INPUT', 'Suchbegriff fehlt.');
	/** @param {string} text @param {number} weight */
	const hit = (text, weight) => (text.toLowerCase().includes(q) ? weight : 0);
	const results = [];
	for (const { def, md } of COMPONENTS.values()) {
		// Test-Komponenten zeigen nur den Aufbau; wer sucht, soll sie nicht als Lösung finden.
		if (def.status === 'test') continue;
		// „### Andere Namen“ im Steckbrief zählt fast wie der Name; Pflege-Wissen wird nicht durchsucht.
		const { decide, guide } = editorialSections(md);
		const facts = factsOf(md)['Andere Namen'] ?? '';
		const text = [...decide, ...guide].map((s) => s.text).join('\n');
		const score =
			(def.slug === q || def.name.toLowerCase() === q ? 100 : 0) +
			hit(def.name, 50) +
			hit(def.category, 15) +
			hit(def.summary, 20) +
			hit(Object.keys(def.props).join(' '), 15) +
			hit(
				JSON.stringify(
					Object.values(def.props).map((p) => (p.type === 'enum' ? Object.keys(p.options) : []))
				),
				15
			) +
			hit(def.rules.map((r) => r.text).join(' '), 10) +
			hit(facts, 40) +
			hit(text, 5);
		if (score)
			results.push({
				kind: 'component',
				name: def.slug,
				title: def.name,
				summary: def.summary,
				...(def.figma?.url ? { figma: def.figma.url } : {}),
				score
			});
	}
	for (const d of DOCS.values()) {
		const score = (d.slug === q ? 100 : 0) + hit(d.title, 50) + hit(d.summary, 20) + hit(d.body, 5);
		if (score)
			results.push({ kind: 'doc', name: d.slug, title: d.title, summary: d.summary, score });
	}
	for (const i of ICONS.icons) {
		const score = (i.name === q ? 60 : 0) + hit(i.name, 25) + hit(i.title, 15);
		if (score)
			results.push({
				kind: 'icon',
				name: i.name,
				title: i.title,
				summary: `Icon ${i.group}`,
				score
			});
	}
	for (const t of TEMPLATES.values()) {
		const score =
			(t.name === q ? 100 : 0) +
			hit(t.title, 50) +
			hit(t.description, 20) +
			hit(t.uses.join(' '), 10);
		if (score)
			results.push({
				kind: 'template',
				name: t.name,
				title: t.title,
				summary: t.description,
				score
			});
	}
	return results.sort((a, b) => b.score - a.score).slice(0, Math.max(1, Math.min(50, limit)));
}

/**
 * Vorauswahl für ein beschriebenes Element: passende Komponenten und Vorlagen aus dem Katalog,
 * mit Treffern, Begründung und Warnhinweisen aus „Wann nicht“. Grundlage des Vorschlags-Agenten.
 * @param {string} text
 * @param {{ limit?: number }} [opts]
 */
export function suggest(text, { limit = 3 } = {}) {
	if (!String(text ?? '').trim())
		throw new ZdsError(
			'ERR_NO_INPUT',
			'Beschreibung des Elements fehlt, z. B. „Meldung nach dem Speichern“.'
		);
	const entries = [...COMPONENTS.values()];
	const templates = listTemplates();
	// Nach dem Aussehen gefragt: der Zweck ohne Formwörter, die Form beantwortet appearance
	const look = lookFor(String(text));
	const plain = look ? withoutLooks(String(text)) : '';
	if (look && plain) text = plain;
	const found = headFirst(String(text), suggestFor(text, entries, templates, { limit }), limit, {
		entries,
		templates
	});
	// Figma-Link je Baustein, damit man ihn dort findet; dazu Formen, wenn nach dem Aussehen gefragt ist
	const candidates = found.candidates.map((c) => {
		const url = c.kind === 'component' ? COMPONENTS.get(c.slug)?.def.figma?.url : undefined;
		return url ? { ...c, figma: url } : c;
	});
	return { ...found, candidates, ...(look ? { appearance: look } : {}) };
}

/**
 * Nennt das Kopfwort einen Baustein eindeutig („Karussell“ in „Karussell mit Folgen“), steht er vorn:
 * Was nach „mit“, „für“, „zum“ folgt, sagt nur, was drin ist. Sonst gewann der Inhalt („Folgen“ →
 * Teaser) gegen den Behälter, den die Person beim Namen nennt.
 * @template {{ result: string, candidates: any[] }} T
 * @param {string} text @param {T} found @param {number} limit
 * @param {{ entries: any[], templates: any[] }} catalog  derselbe Katalog wie für found
 * @returns {T}
 */
function headFirst(text, found, limit, { entries, templates }) {
	const head = text.split(/\s(?:mit|für|zum|zur|zu|von|vom|aus|als)\s/i)[0].trim();
	if (!head || head === text.trim() || head.split(/\s+/).length > 3) return found;
	const alone = suggestFor(head, entries, templates, { limit });
	const named = alone.candidates[0];
	if (!named || named.kind !== 'component') return found;
	// Mit dem Zusatz nichts gefunden, das Kopfwort allein schon („Teaser mit Bild“): dessen Ergebnis.
	if (!found.candidates.length) return { ...found, ...alone };
	if (found.candidates[0].slug === named.slug) return found;
	// Steht der Baustein des Kopfworts schon in der Auswahl, rückt er nach vorn („Hinweis zur Wahl“ ist
	// ein Hinweis, kein Auswahlfeld); sonst nur, wenn das Kopfwort ihn eindeutig nennt.
	const listed = found.candidates.some((c) => c.slug === named.slug);
	if (!listed && !(alone.result === 'eindeutig' && named.confidence === 'hoch')) return found;
	return {
		...found,
		candidates: [named, ...found.candidates.filter((c) => c.slug !== named.slug)].slice(0, limit)
	};
}
