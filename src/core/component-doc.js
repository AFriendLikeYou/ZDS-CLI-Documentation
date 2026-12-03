// @ts-check
// Baustein-Auskunft: component als Daten, componentDoc und propsDoc als Text, Bedienung und Verlauf.
// Kein Markup (render.js) und keine Abgleiche mit zeit.de oder Figma (alignment.js).
import { DEFAULT_DETAIL } from '../cli/commands.js';
import { anatomy, componentTokens } from './anatomy.js';
import { conditionText } from './instantiate.js';
import { componentMarkdown, editorialSections, examplesFor } from './markdown.js';
import { COMPONENTS } from './registry.js';
import { assertDetail, entry } from './entry.js';
import { render } from './render.js';
import { childrenText } from './slot-rules.js';
import { compositionRulesFor } from './grammar.js';
import { figmaInfo, zeitdeInfo } from './alignment.js';

/**
 * Komponente als Daten (für --json, MCP structuredContent und manifest.json). Dieselben Stufen
 * wie der Text: `guidance` sind die Abschnitte der Redaktion, die die Stufe zeigt, als
 * { title, text } (Verweise als `[Name](slug)`), nie „Entscheidungen und Verlauf“.
 * @param {string} slug
 * @param {{ detail?: string }} [opts]
 */
export function component(slug, { detail = DEFAULT_DETAIL } = {}) {
	const level = assertDetail(detail);
	const e = entry(slug);
	const { def } = e;
	/** @type {Record<string, unknown>} */
	const data = {
		slug: def.slug,
		name: def.name,
		category: def.category,
		level: def.level,
		status: def.status,
		// Doc Spec: Veraltetes nennt seinen Nachfolger.
		...(def.replacedBy ? { replacedBy: def.replacedBy } : {}),
		// Entwürfe ohne Figma-Vorlage (29.11.): sichtbar markiert, mit Erinnerung.
		...(def.proposal ? { proposal: def.proposal } : {}),
		summary: def.summary,
		props: def.props,
		files: {
			css: `dist/components/${def.slug}/${def.files.css}`,
			...(def.files.js ? { js: `dist/components/${def.slug}/${def.files.js}` } : {})
		},
		provenance: def.provenance
	};
	// Bedienung in einer Zeile auf jeder Stufe: ob ein Knopf etwas tut, steht so schon in brief.
	const note = behaviorNote(def.slug);
	if (note) data.behaviorNote = note;
	const { decide, guide } = editorialSections(e.md);
	const sections = level === 'brief' ? decide : [...decide, ...guide];
	data.guidance = sections.map((s) => ({
		title: s.title,
		text: s.text.replace(/^## .+\n+/, '')
	}));
	if (level === 'brief') return data;
	data.examples = examplesFor(def, level);
	// Doc Spec: je Regel, ob zds check sie prüft oder ob der Agent selbst darauf achten muss.
	data.rules = def.rules.map(({ id, level: l, text, check }) => ({
		id,
		level: l,
		text,
		checkedBy: check ? 'zds check' : 'selbst beachten'
	}));
	// Regeln über den Baustein hinaus (Anzahl, Reihenfolge, Abhängigkeit) aus grammar.js.
	const composition = compositionRulesFor(def.slug);
	if (composition.length) data.composition = composition;
	data.a11y = def.a11y;
	data.states = def.states;
	// Was Klick und Tasten bewirken (source: paket, zeit.de oder beides), belegt im Skript.
	if (def.behavior) data.behavior = def.behavior;
	if (level === 'compact') return data;
	return {
		...data,
		root: def.root,
		preview: def.preview ?? 'center',
		template: def.template,
		related: def.related,
		anatomy: anatomy(def, e.css),
		tokens: componentTokens(e.css),
		figma: figmaInfo(e),
		// Zielbild aus Figma, von Hand abgelesen; fehlt bei den meisten Komponenten.
		...(def.figmaTokens ? { figmaTokens: def.figmaTokens } : {}),
		zeitde: zeitdeInfo(e),
		css: e.css
	};
}

/**
 * @param {string} slug
 * @param {{ detail?: string }} [opts]
 */
/**
 * Nur die Bedienung eines Bausteins, kurz: was Klick und Taste im Paket bewirken, was fehlt.
 * Für Berichte („Bedienung“) und zum schnellen Nachsehen, ohne die ganze Doku zu laden.
 * @param {string} slug
 */
export function behaviorDoc(slug) {
	const data = component(slug, { detail: 'compact' });
	const behavior = /** @type {any} */ (data).behavior;
	if (!behavior)
		return `${data.slug}: keine Bedienung beschrieben (kein Skript im Paket; es gilt das Verhalten des Browsers für Links, Knöpfe und Felder).`;
	const own = behavior.entries.filter((/** @type {any} */ e) => e.source !== 'zeit.de');
	const missing = behavior.entries.filter((/** @type {any} */ e) => e.source === 'zeit.de');
	return [
		`${data.slug}: Bedienung`,
		...own.map(
			(/** @type {any} */ e) =>
				`- ${e.trigger} → ${e.effect}${e.keys?.length ? ` (Tasten: ${e.keys.map((/** @type {string} */ k) => (k === ' ' ? 'Leertaste' : k)).join(', ')})` : ''}`
		),
		...(own.length ? [] : ['- Das Paket bringt kein Skript mit.']),
		...(missing.length
			? [
					'Nur auf zeit.de, im Paket nicht:',
					...missing.map((/** @type {any} */ e) => `- ${e.trigger} → ${e.effect}`)
				]
			: []),
		...(behavior.notHandled?.length
			? ['Nicht abgedeckt:', ...behavior.notHandled.map((/** @type {string} */ n) => `- ${n}`)]
			: [])
	].join('\n');
}

/** Bausteine mit eigenem Skript (Wurzelklasse → Definition), für eingebettete Bausteine. */
const scriptedRoots = () =>
	[...COMPONENTS.values()].filter((c) => c.def.files.js).map((c) => c.def);

/**
 * Bedienung in einer Zeile, für brief und --props: ob ein Skript dabei ist und was die Seite selbst
 * verdrahten muss. null, wenn der Baustein nichts zu bedienen hat (nur Links und Felder des Browsers).
 * @param {string} slug
 * @returns {string | null}
 */
export function behaviorNote(slug) {
	const { def } = entry(slug);
	const own = (def.behavior?.entries ?? []).filter((b) => b.source !== 'zeit.de');
	const open = (def.behavior?.notHandled ?? []).map((n) =>
		n.replace(/^Kein Skript im Paket:\s*/i, '')
	);
	// Bausteine mit Skript im Markup (teaser enthält follow-button, podcast-player den Audio Player).
	const html = render(slug);
	const inner = scriptedRoots()
		.filter((d) => d.slug !== slug && new RegExp(`class="${d.root}[ "]`).test(html))
		.map((d) => d.name);
	const more = (/** @type {string[]} */ list) =>
		list.length > 1 ? ` (dazu ${list.length - 1} weitere: zds component ${slug} --behavior)` : '';
	if (def.files.js || own.length) {
		const first = own[0] ? `${own[0].trigger} → ${own[0].effect}` : 'siehe --behavior';
		return `Skript dabei (dist/behaviors.js): ${first}${more(own)}.${open.length ? ` Selbst verdrahten: ${open[0]}${more(open)}.` : ''}`;
	}
	if (open.length)
		return `Kein Skript: ${open[0]}${more(open)}.${inner.length ? ` Skript dabei für ${inner.join(', ')}.` : ''}`;
	if (inner.length) return `Skript dabei für ${inner.join(', ')} (dist/behaviors.js).`;
	return null;
}

/** Erster Satz einer Beschreibung, höchstens 80 Zeichen. „z. B.“ und „etwa“ beenden keinen Satz. */
function firstSentence(/** @type {string} */ text) {
	const m = /^.*?[^A-Zz]\.(?=\s+[A-ZÄÖÜ„(])|^.*?[!?](?=\s)/.exec(text);
	let s = (m ? m[0] : text).trim();
	// Lange Sätze bis zum ersten Semikolon: Die Hauptsache steht davor, der Zusatz in der Beschreibung.
	const head = /^(.{24,}?);\s/.exec(s);
	if (s.length > 80 && head) s = `${head[1]}.`;
	return s.length > 80 ? `${s.slice(0, 78).replace(/\s+\S*$/, '')} …` : s;
}

/**
 * Form einer Liste für --props: im Bauplan als Array, als Text mit „;“ und „|“ (listEntries).
 * @param {string[]} fields  Namen der Felder je Eintrag
 */
export const listShape = (fields) =>
	fields.length > 1
		? `[["${fields.join('", "')}"], …] oder als Text „${fields.join('|')}; …“`
		: `["${fields[0]}", …] oder als Text „${fields[0]}; …“`;

/**
 * Werte für einen Bauplan, je Eigenschaft eine Zeile: Name, erlaubte Werte (Auswahl mit ihrem
 * Etikett), Vorgabe, Bedingung (onlyWith), Beispielhinweis und der erste Satz der Beschreibung.
 * Dazu die Bedienung in einer Zeile. Quelle für `zds component <slug> --props` und MCP detail props.
 * @param {string} slug
 */
export function propsDoc(slug) {
	const { def } = entry(slug);
	const short = (/** @type {unknown} */ v) => {
		const t = String(v ?? '');
		return t.length > 48 ? `${t.slice(0, 45)} …` : t;
	};
	// Auch technische Werte (id, href): Im Playground haben sie keinen Regler, im Bauplan braucht man sie.
	// In Runde 7 änderte ein Agent ein Link-Ziel im HTML, weil die Liste href verschwieg.
	const props = Object.entries(def.props).map(([name, p]) => {
		const condition = conditionText(p, def);
		const values =
			p.type === 'enum'
				? Object.entries(p.options)
						.map(
							([o, opt]) =>
								// Etikett nur, wenn es mehr sagt als der Wert (nicht „H2“ zu h2, „Default“ zu default).
								`${o}${o === p.default ? '*' : ''}${opt.label && opt.label.toLowerCase() !== o.toLowerCase() ? ` (${opt.label})` : ''}`
						)
						.join(' | ')
				: p.type === 'boolean'
					? `true | false (Vorgabe ${p.default})`
					: p.type === 'text' && p.list
						? `Liste ${listShape(p.list)}${p.example ? ' (Beispiel, ersetzen)' : ''}`
						: `Text${p.length ? `, bis ${p.length.max} Zeichen` : ''}${p.default ? `, z. B. „${short(p.default)}“` : ''}${p.example ? ' (Beispiel, ersetzen)' : ''}`;
		const line = `${name}: ${values}${condition ? ` (nur mit ${condition})` : ''} — ${firstSentence(p.description)}`;
		return {
			name,
			type: p.type,
			default: p.default,
			...(p.type === 'enum' ? { values: Object.keys(p.options) } : {}),
			...(p.type === 'text' && p.list ? { list: p.list } : {}),
			...(condition ? { onlyWith: condition } : {}),
			...(p.type === 'text' && p.example ? { example: true } : {}),
			summary: firstSentence(p.description),
			line
		};
	});
	const behavior = behaviorNote(slug);
	// Behälter: erlaubte Kinder je Stelle (slot-rules.js), damit ein Bauplan sie richtig setzt.
	const children = childrenText(slug);
	const text = [
		`${def.slug} — Werte für values (* = Vorgabe):`,
		...props.map((p) => p.line),
		...(children ? [`children (je Stelle erlaubt): ${children}`] : []),
		...(behavior ? [`Bedienung: ${behavior}`] : [])
	].join('\n');
	return { slug: def.slug, behavior, props, ...(children ? { children } : {}), text };
}

export function componentDoc(slug, { detail = DEFAULT_DETAIL } = {}) {
	const e = entry(slug);
	const level = assertDetail(detail);
	const md = componentMarkdown(e, level);
	const behavior = e.def.behavior;
	// brief: Bedienung als eine Zeile unter dem Status, damit vor dem Bauen klar ist, ob ein Knopf
	// etwas tut (Gutachten 30.11.: bookmark, stepper, modal, box sahen nur nach Bedienung aus).
	if (level === 'brief') {
		const note = behaviorNote(slug);
		return note ? md.replace(/^(Status: .*)$/m, (line) => `${line}\n\nBedienung: ${note}`) : md;
	}
	if (!behavior) return md;
	// Bedienung vor der Barrierefreiheit: welche Taste was tut und was die Seite selbst verdrahten muss.
	const source = { paket: 'Paket', 'zeit.de': 'nur zeit.de', beides: 'Paket und zeit.de' };
	const lines = ['## Bedienung', ''];
	if (behavior.entries.length)
		lines.push(
			'Quelle „Paket“: tut das Skript des Pakets (dist/behaviors.js). „nur zeit.de“: fehlt im Paket.',
			'',
			'| Auslöser | Wirkung | Tasten | Quelle |',
			'|---|---|---|---|',
			...behavior.entries.map(
				(b) =>
					`| ${b.trigger} | ${b.effect} | ${(b.keys ?? []).map((k) => (k === ' ' ? 'Leertaste' : k)).join(', ')} | ${source[b.source]} |`
			),
			''
		);
	if (behavior.notHandled?.length)
		lines.push('Nicht abgedeckt:', '', ...behavior.notHandled.map((n) => `- ${n}`), '');
	return md.replace(/^## Barrierefreiheit$/m, () => `${lines.join('\n')}\n## Barrierefreiheit`);
}

/**
 * „Entscheidungen und Verlauf“ einer Komponente: Pflege-Wissen nur für die Website (unter
 * „Stand“). Agenten bekommen es über keine Stufe.
 * @param {string} slug
 */
export function componentHistory(slug) {
	return editorialSections(entry(slug).md)
		.maintenance.map((s) => s.text.replace(/^## .+\n+/, ''))
		.join('\n\n');
}
