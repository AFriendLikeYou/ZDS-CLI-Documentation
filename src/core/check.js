// @ts-check
/**
 * Markup-Check: prüft fremdes HTML gegen die Regeln der Definitionen. Das ist
 * die Prüfung, die Agenten brauchen — nicht noch mehr Information, sondern ein
 * „stimmt das so?“ mit Zeile, Regel und Vorschlag.
 */
import { parse } from 'node-html-parser';
import { similar } from './errors.js';
import { instantiate } from './instantiate.js';
import { checkStyles } from './style-check.js';

/** Regeln, die für alle Komponenten gelten — dieselben Sätze stehen in dist/AGENTS.md. */
export const MARKUP_RULES = [
	{
		id: 'zds/unknown-class',
		level: /** @type {const} */ ('warn'),
		text: 'Klassen mit z- gehören zu einer Komponente im Paket. Eine z-Klasse, die keine Komponente kennt, ist erfunden oder nicht beschrieben: nicht nachbauen, sondern die Lücke nennen.'
	},
	{
		id: 'zds/rebuilt-element',
		level: /** @type {const} */ ('warn'),
		text: 'Ein nacktes <button>, <input type="checkbox"> oder Textfeld baut nach, was das Paket als Komponente hat. Markup aus zds render nehmen; bewusste Ausnahmen mit zds-ignore und Grund.'
	},
	{
		id: 'zds/fake-control',
		level: /** @type {const} */ ('warn'),
		text: 'Bedienelemente nicht aus <div> oder <span> bauen (role="button", onclick) und keine Links ohne Ziel (href="#"): Tastatur und Screenreader gehen sonst leer aus. Für Handlungen <button>, für Wege <a href>.'
	},
	{
		id: 'zds/img-alt',
		level: /** @type {const} */ ('error'),
		text: 'Jedes <img> hat ein alt-Attribut: beschreibend, oder alt="" wenn das Bild nur schmückt.'
	},
	{
		id: 'zds/icon-sprite',
		level: /** @type {const} */ ('warn'),
		text: 'Icons verweisen mit <use href="#svg-…"> auf das Sprite (dist/icons-sprite.svg). Eine ganze Seite muss es einbinden, sonst bleiben die Icons leer.'
	},
	{
		id: 'zds/unclosed',
		level: /** @type {const} */ ('error'),
		text: 'Jedes geöffnete <svg>, <template>, <section>, <div> … wird geschlossen. Ein offenes Element verschluckt alles danach.'
	},
	{
		id: 'zds/icon-button-label',
		level: /** @type {const} */ ('error'),
		text: 'Ein Button oder Text Button nur mit Icon braucht aria-label, das die Aktion nennt.'
	},
	{
		id: 'zds/duplicate-id',
		level: /** @type {const} */ ('error'),
		text: 'Jede id nur einmal im Dokument. Mehrere Komponenten derselben Art brauchen je eine eigene Kennung.'
	},
	{
		id: 'zds/ignore-without-reason',
		level: /** @type {const} */ ('warn'),
		text: 'Eine Ausnahme (zds-ignore <regel> – Grund) gilt nur mit Grund ab zehn Zeichen und nur für Warnungen; Fehler lassen sich nicht abschalten.'
	},
	{
		id: 'style/important',
		level: /** @type {const} */ ('warn'),
		text: 'Kein !important: Es erzwingt einen Stil gegen das System. Für Komponenten eine Variante wählen.'
	}
];

/**
 * @typedef {import('node-html-parser').HTMLElement} El
 * @typedef {object} CheckContext
 * @property {El} root
 * @property {(cls: string) => El[]} byClass
 * @property {(el: El) => number | undefined} line
 * @property {(el: El, test: (node: El) => boolean) => El | null} ancestor  nächster Vorfahre, der den Test erfüllt
 * @property {(el: El) => boolean} inInteractive  steckt in einem Link, Button oder verknüpften Label
 */

/** @param {El} el @param {(node: El) => boolean} test */
function ancestor(el, test) {
	let node = /** @type {any} */ (el.parentNode);
	while (node && node.tagName) {
		if (test(node)) return node;
		node = node.parentNode;
	}
	return null;
}

/** Ein Label ist bedienbar, wenn es ein Feld enthält oder per for darauf zeigt. */
const isBoundLabel = (/** @type {El} */ el) =>
	el.tagName.toLowerCase() === 'label' &&
	(el.hasAttribute('for') || !!el.querySelector('input, select, textarea'));

/** @param {El} el */
function inInteractive(el) {
	return !!ancestor(el, (n) => {
		const t = n.tagName.toLowerCase();
		return (t === 'a' && n.hasAttribute('href')) || t === 'button' || isBoundLabel(n);
	});
}

/** @param {import('./types.js').ComponentDef} def */
export function allowedClasses(def) {
	const set = new Set([def.root, ...(def.extraClasses ?? [])]);
	// Ein Wert kann mehrere Klassen setzen („z-teaser--standard z-teaser--printbox“).
	const add = (cls) => {
		for (const c of String(cls ?? '').split(/\s+/)) if (c) set.add(c);
	};
	for (const p of Object.values(def.props)) {
		if (p.type === 'enum') for (const o of Object.values(p.options)) add(o.class);
		if (p.type === 'boolean') add(p.class);
	}
	for (const s of Object.values(def.states)) add(s.class);
	return set;
}

/**
 * Pflichtteile: Elemente der Komponente (`<wurzel>__teil`), die in jeder Ausprägung im Markup
 * stehen. Errechnet aus den Varianten, nicht eingetragen: Standard, jeder Schalter umgelegt und
 * jede Auswahl einmal gesetzt. Fehlt so ein Teil, sieht die Komponente oft richtig aus, tut aber
 * nicht, was sie soll (ein Aufklapper ohne Inhaltsteil öffnet nichts).
 * @param {import('./types.js').ComponentDef} def
 * @returns {string[]}
 */
export function requiredParts(def) {
	const variants = [{}];
	for (const [key, p] of Object.entries(def.props)) {
		if (p.type === 'boolean') variants.push({ [key]: !p.default });
		if (p.type === 'enum') for (const v of Object.keys(p.options)) variants.push({ [key]: v });
	}
	/** @type {Set<string> | null} */
	let common = null;
	for (const values of variants) {
		const root = parse(instantiate(def, values)).querySelector(`.${def.root}`);
		const found = new Set(
			(root?.querySelectorAll('[class]') ?? [])
				.flatMap((el) => (el.getAttribute('class') ?? '').split(/\s+/))
				.filter((c) => c.startsWith(`${def.root}__`) && !c.includes('--'))
		);
		common = common ? new Set([...common].filter((c) => found.has(c))) : found;
	}
	return [...(common ?? [])].sort();
}

/**
 * Regel „Pflichtteile“ für eine Komponente; leer, wenn sie keine hat. Die Registry hängt sie an
 * die Regeln der Definition, damit Doku, Anleitung und Prüfung sie gleich führen.
 * @param {import('./types.js').ComponentDef} def
 * @returns {import('./types.js').RuleDef[]}
 */
export function partsRule(def) {
	const parts = requiredParts(def);
	if (!parts.length) return [];
	const id = `${def.slug}/missing-part`;
	return [
		{
			id,
			level: 'error',
			text: `Pflichtteile: ${parts.map((p) => `.${p}`).join(', ')}. Fehlt einer, sieht ${def.name} oft richtig aus, funktioniert aber nicht.`,
			check: ({ byClass, line }) =>
				byClass(def.root).flatMap((el) => {
					const missing = parts.filter((p) => !el.querySelector(`.${p}`));
					if (!missing.length) return [];
					// Ein falsch benannter Teil zieht oft mehrere Lücken nach sich: ein Befund mit der Ursache.
					const allowed = allowedClasses(def);
					const misnamed = [
						...new Set(
							el
								.querySelectorAll('[class]')
								.flatMap((n) => (n.getAttribute('class') ?? '').split(/\s+/))
								.filter((c) => c.startsWith(`${def.root}__`) && !allowed.has(c))
						)
					];
					return [
						{
							rule: id,
							level: /** @type {const} */ ('error'),
							line: line(el),
							message: `${def.name} ohne Pflichtteil ${missing.map((p) => `.${p}`).join(', ')}.${misnamed.length ? ` Vermutlich falsch benannt: ${misnamed.map((c) => `.${c}`).join(', ')}.` : ''}`,
							suggestion: `Vollständiges Markup mit zds render ${def.slug} erzeugen und nur Texte und Eigenschaften ändern.`
						}
					];
				})
		}
	];
}

/**
 * @param {string} html
 * @param {import('./types.js').ComponentDef[]} defs
 * @param {{ name: string, light: string }[]} [tokens]  mit Tokens wird auch das eigene CSS geprüft
 * @returns {{ ok: boolean, findings: import('./types.js').Finding[] }}
 */
export function checkMarkup(html, defs, tokens = []) {
	const root = parse(html, { comment: false });
	const lineStarts = [0];
	for (let i = 0; i < html.length; i++) if (html[i] === '\n') lineStarts.push(i + 1);
	/** @param {El} el */
	const line = (el) => {
		const offset = el.range?.[0];
		if (offset === undefined) return undefined;
		let lo = 0;
		let hi = lineStarts.length - 1;
		while (lo < hi) {
			const mid = (lo + hi + 1) >> 1;
			if (lineStarts[mid] <= offset) lo = mid;
			else hi = mid - 1;
		}
		return lo + 1;
	};
	/** @param {string} cls */
	const byClass = (cls) =>
		root
			.querySelectorAll('[class]')
			.filter((el) => (el.getAttribute('class') ?? '').split(/\s+/).includes(cls));
	const ctx = { root, byClass, line, ancestor, inInteractive };

	/** @type {import('./types.js').Finding[]} */
	const findings = [];
	for (const def of defs) {
		const allowed = allowedClasses(def);
		for (const el of root.querySelectorAll('[class]'))
			for (const cls of (el.getAttribute('class') ?? '').split(/\s+/))
				if (
					(cls.startsWith(`${def.root}--`) || cls.startsWith(`${def.root}__`)) &&
					!allowed.has(cls)
				) {
					const [hint] = similar(cls, [...allowed]);
					findings.push({
						rule: `${def.slug}/unknown-class`,
						level: 'error',
						line: line(el),
						message: `Unbekannte Klasse .${cls} — gehört nicht zu ${def.name}.`,
						suggestion: hint ? `Gemeint: .${hint.name}?` : `Erlaubt: ${[...allowed].join(', ')}`
					});
				}
		for (const rule of def.rules) if (rule.check) findings.push(...rule.check(ctx));
	}

	const known = new Set(defs.flatMap((d) => [...allowedClasses(d)]));
	const roots = defs.map((d) => d.root);
	const allKnown = [...known];
	for (const el of root.querySelectorAll('[class]'))
		for (const cls of (el.getAttribute('class') ?? '').split(/\s+/))
			if (
				cls.startsWith('z-') &&
				!known.has(cls) &&
				// Elemente und Modifier bekannter Komponenten meldet schon unknown-class der Komponente.
				!roots.some((r) => cls.startsWith(`${r}--`) || cls.startsWith(`${r}__`))
			) {
				const [hint] = similar(cls, allKnown);
				findings.push({
					rule: 'zds/unknown-class',
					level: 'warn',
					line: line(el),
					message: `.${cls} gehört zu keiner Komponente im Paket.`,
					suggestion: hint
						? `Gemeint: .${hint.name}? Sonst mit zds search nach einer passenden Komponente suchen oder die Lücke nennen.`
						: 'Mit zds search nach einer passenden Komponente suchen; gibt es keine, die Lücke nennen statt nachzubauen.'
				});
			}

	findings.push(...rebuiltElements(root, line, defs));
	findings.push(...fakeControls(root, line));
	findings.push(...imagesAndIcons(root, line));
	findings.push(...unclosed(html));
	findings.push(...iconOnlyButtons(root, line, defs));
	findings.push(...importantRules(root, line));
	findings.push(...duplicateIds(root, line));
	findings.push(...checkStyles(root, line, tokens, known));
	findings.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
	return applyIgnores(html, findings);
}

/**
 * Begründete Ausnahmen: nur in Kommentaren, nur für Warnungen, nur mit Grund (ab 10 Zeichen):
 * <!-- zds-ignore regel – Grund --> bzw. in CSS /* zds-ignore regel – Grund *\/. Sie gelten für
 * die ganze Datei und stehen im Ergebnis (ignored), damit Prüfer sie sehen. Fehler lassen sich
 * nicht abschalten: Die Meldung bleibt, dazu ein Hinweis.
 * @param {string} html
 * @param {import('./types.js').Finding[]} findings
 */
function applyIgnores(html, findings) {
	const lineOf = (/** @type {number} */ offset) => html.slice(0, offset).split('\n').length;
	/** @type {{ rule: string, reason: string, line: number }[]} */
	const ignored = [];
	/** @type {import('./types.js').Finding[]} */
	const notes = [];
	for (const m of html.matchAll(/<!--([\s\S]*?)-->|\/\*([\s\S]*?)\*\//g)) {
		const body = m[1] ?? m[2] ?? '';
		for (const x of body.matchAll(/zds-ignore\s+([\w/-]+)(?:\s*[–—:-]\s*(.*))?/g)) {
			const rule = x[1];
			const reason = (x[2] ?? '').replace(/\s*-*$/, '').trim();
			const at = lineOf(m.index ?? 0);
			if (reason.length < 10)
				notes.push({
					rule: 'zds/ignore-without-reason',
					level: 'warn',
					line: at,
					message: `Ausnahme für ${rule} ohne ausreichenden Grund, sie gilt nicht.`,
					suggestion: `Grund nennen: <!-- zds-ignore ${rule} – warum es hier richtig ist -->`
				});
			else ignored.push({ rule, reason, line: at });
		}
	}
	const rules = new Set(ignored.map((i) => i.rule));
	for (const rule of rules)
		if (findings.some((f) => f.rule === rule && f.level === 'error'))
			notes.push({
				rule: 'zds/ignore-not-allowed',
				level: 'warn',
				line: ignored.find((i) => i.rule === rule)?.line,
				message: `${rule} ist ein Fehler und lässt sich nicht abschalten.`,
				suggestion: 'Den Fehler beheben; bei einer echten Lücke im Designsystem die Lücke nennen.'
			});
	const kept = [
		...findings.filter((f) => !(rules.has(f.rule) && f.level === 'warn')),
		...notes
	].sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
	return { ok: !kept.some((f) => f.level === 'error'), findings: kept, ignored };
}

/**
 * Doppelte ids: Zwei Accordions aus zds render tragen sonst dieselbe id, aria-controls zeigt dann
 * auf das falsche Element.
 * @param {any} root @param {(el: any) => number | undefined} line
 */
function duplicateIds(root, line) {
	/** @type {Map<string, any[]>} */
	const seen = new Map();
	for (const el of root.querySelectorAll('[id]')) {
		const id = el.getAttribute('id');
		if (id) seen.set(id, [...(seen.get(id) ?? []), el]);
	}
	return [...seen]
		.filter(([, els]) => els.length > 1)
		.map(([id, els]) => ({
			rule: 'zds/duplicate-id',
			level: /** @type {const} */ ('error'),
			line: line(els[1]),
			message: `Die id „${id}“ steht ${els.length}-mal im Dokument.`,
			suggestion:
				'Jede id nur einmal; bei mehreren Komponenten derselben Art eine eigene Kennung setzen (Eigenschaft der Komponente oder id und aria-controls von Hand anpassen).'
		}));
}

/**
 * Nachgebaute Elemente: ein nacktes <button>, <input type="checkbox"> oder Textfeld, wo das Paket
 * eine Komponente hat. Warnung, weil manche Projekte bewusst eigene Elemente haben; die
 * Begründung gehört dann als zds-ignore in die Datei.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @param {import('./types.js').ComponentDef[]} defs
 */
function rebuiltElements(root, line, defs) {
	const has = new Set(defs.filter((d) => d.status !== 'test').map((d) => d.slug));
	const zClass = (/** @type {any} */ el) =>
		(el.getAttribute('class') ?? '').split(/\s+/).some((c) => c.startsWith('z-'));
	// Teil einer Komponente: steckt in einem z-Element oder gehört zu einem z-Label (Text Button als
	// Schalter mit verstecktem Feld).
	const partOfComponent = (/** @type {any} */ el) => {
		if (ancestor(el, (/** @type {any} */ a) => a.tagName === 'LABEL' && zClass(a))) return true;
		const id = el.getAttribute('id');
		return Boolean(
			id && root.querySelectorAll('label').some((l) => l.getAttribute('for') === id && zClass(l))
		);
	};
	/** @type {[string, (el: any) => boolean, string, string][]} */
	const map = [
		['button', () => true, 'button', 'Button (oder Text Button für leise Aktionen)'],
		[
			'input',
			(el) => (el.getAttribute('type') ?? '').toLowerCase() === 'checkbox',
			'checkbox',
			'Checkbox'
		],
		[
			'input',
			(el) =>
				['', 'text', 'email', 'search', 'tel', 'url', 'password', 'number'].includes(
					(el.getAttribute('type') ?? '').toLowerCase()
				),
			'input',
			'Input'
		]
	];
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const [tag, test, slug, name] of map) {
		if (!has.has(slug)) continue;
		for (const el of root.querySelectorAll(tag))
			if (test(el) && !zClass(el) && !partOfComponent(el))
				out.push({
					rule: 'zds/rebuilt-element',
					level: 'warn',
					line: line(el),
					message: `<${tag}> ohne ZDS-Klasse baut nach, was das Paket als ${name} hat.`,
					suggestion: `Markup aus zds render ${slug} nehmen. Ist es Absicht, mit <!-- zds-ignore zds/rebuilt-element – Grund --> begründen.`
				});
	}
	return out;
}

/**
 * Nicht geschlossene Behälter: Ein offenes <svg> oder <template> verschluckt alles danach (etwa
 * ein beim Kopieren abgeschnittenes Sprite). Gezählt wird im Quelltext, ohne Kommentare.
 * @param {string} html
 */
function unclosed(html) {
	const text = html
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const tag of [
		'svg',
		'template',
		'main',
		'section',
		'article',
		'form',
		'ul',
		'ol',
		'nav',
		'div'
	]) {
		const open = (text.match(new RegExp(`<${tag}\\b[^>]*[^/]>|<${tag}>`, 'gi')) ?? []).length;
		const close = (text.match(new RegExp(`</${tag}\\s*>`, 'gi')) ?? []).length;
		if (open > close)
			out.push({
				rule: 'zds/unclosed',
				level: 'error',
				line: undefined,
				message: `<${tag}> ${open}-mal geöffnet, aber nur ${close}-mal geschlossen. Alles danach landet darin.`,
				suggestion:
					tag === 'svg'
						? 'Oft ein abgeschnittenes Icon-Sprite: nur die gebrauchten Icons einfügen (zds icon --sprite name1,name2).'
						: `Das fehlende </${tag}> ergänzen.`
			});
	}
	return out;
}

/**
 * Bilder ohne alt; Icons, deren Sprite auf einer ganzen Seite fehlt (in Ausschnitten kann es
 * woanders eingebunden sein, dort wird nicht gewarnt).
 * @param {any} root @param {(el: any) => number | undefined} line
 */
function imagesAndIcons(root, line) {
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const el of root.querySelectorAll('img'))
		if (!el.hasAttribute('alt'))
			out.push({
				rule: 'zds/img-alt',
				level: 'error',
				line: line(el),
				message: 'Bild ohne alt-Attribut: Screenreader lesen sonst den Dateinamen vor.',
				suggestion: 'alt="was zu sehen ist" setzen, oder alt="" wenn das Bild nur schmückt.'
			});
	const wholePage = Boolean(root.querySelector('html, body'));
	const uses = root
		.querySelectorAll('use')
		.filter((u) => /^#svg-/.test(u.getAttribute('href') ?? u.getAttribute('xlink:href') ?? ''));
	if (wholePage && uses.length) {
		const ids = new Set(root.querySelectorAll('[id]').map((n) => n.getAttribute('id')));
		const missing = uses.filter(
			(u) => !ids.has((u.getAttribute('href') ?? u.getAttribute('xlink:href') ?? '').slice(1))
		);
		const names = [
			...new Set(
				missing.map((u) => (u.getAttribute('href') ?? u.getAttribute('xlink:href') ?? '').slice(5))
			)
		];
		if (missing.length)
			out.push({
				rule: 'zds/icon-sprite',
				level: 'warn',
				line: line(missing[0]),
				message: `${missing.length} Icon(s) verweisen auf ein Sprite, das auf der Seite fehlt; sie bleiben leer.`,
				suggestion: `Sprite nur mit diesen Icons am Anfang von <body> einfügen: zds icon --sprite ${names.join(',')} (MCP: zds_icon mit sprite).`
			});
	}
	return out;
}

/**
 * Nachgebaute Bedienelemente: <div>/<span> mit role="button" oder onclick, Links ohne Ziel.
 * @param {any} root @param {(el: any) => number | undefined} line
 */
function fakeControls(root, line) {
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	const push = (
		/** @type {any} */ el,
		/** @type {string} */ message,
		/** @type {string} */ suggestion
	) => out.push({ rule: 'zds/fake-control', level: 'warn', line: line(el), message, suggestion });
	for (const el of root.querySelectorAll('div, span, li, p, img, td'))
		if (el.getAttribute('role') === 'button' || el.hasAttribute('onclick'))
			push(
				el,
				`<${el.tagName.toLowerCase()}> als Knopf: Ohne Weiteres nicht mit der Tastatur erreichbar und für Screenreader kein Knopf.`,
				'Ein <button> nehmen, am besten aus zds render button oder zds render text-button.'
			);
	for (const el of root.querySelectorAll('a')) {
		const href = (el.getAttribute('href') ?? '').trim();
		// Ein <a> ohne href ist ein Anker oder Platzhalter, kein Link.
		if (el.hasAttribute('href') && (href === '#' || href === '' || /^javascript:/i.test(href)))
			push(
				el,
				'Link ohne Ziel: Er führt nirgendwohin, löst aber eine Handlung aus.',
				'Für eine Handlung <button> nehmen; ein Link braucht ein echtes Ziel in href.'
			);
	}
	return out;
}

/**
 * Knöpfe nur mit Icon brauchen einen Namen, sonst sagt der Screenreader nichts an.
 * @param {any} root @param {(el: any) => number | undefined} line
 * @param {import('./types.js').ComponentDef[]} defs
 */
function iconOnlyButtons(root, line, defs) {
	// Text Button hat dafür eine eigene Regel (text-button/icon-label); keine doppelte Meldung.
	const roots = new Set(['z-button'].filter((r) => defs.some((d) => d.root === r)));
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const el of root.querySelectorAll('button, a')) {
		const classes = (el.getAttribute('class') ?? '').split(/\s+/);
		if (!classes.some((c) => roots.has(c))) continue;
		const text = el.textContent.replace(/\s+/g, '');
		const named =
			el.getAttribute('aria-label') ||
			el.getAttribute('aria-labelledby') ||
			el.getAttribute('title');
		if (!text && el.querySelector('svg, img') && !named)
			out.push({
				rule: 'zds/icon-button-label',
				level: 'error',
				line: line(el),
				message: 'Der Knopf zeigt nur ein Icon, ein Screenreader hat nichts anzusagen.',
				suggestion: 'aria-label ergänzen, das die Aktion nennt, z. B. aria-label="Teilen".'
			});
	}
	return out;
}

/**
 * !important erzwingt einen Stil gegen das System.
 * @param {any} root @param {(el: any) => number | undefined} line
 */
function importantRules(root, line) {
	/** @type {import('./types.js').Finding[]} */
	const out = [];
	for (const el of [...root.querySelectorAll('[style]'), ...root.querySelectorAll('style')]) {
		const css = el.tagName === 'STYLE' ? el.textContent : (el.getAttribute('style') ?? '');
		if (/!\s*important/i.test(css))
			out.push({
				rule: 'style/important',
				level: 'warn',
				line: line(el),
				message: '!important erzwingt einen Stil gegen das Designsystem.',
				suggestion:
					'Die Regel finden, gegen die es kämpft, und dort ansetzen; für Komponenten eine Variante wählen statt sie zu überstimmen.'
			});
	}
	return out;
}
