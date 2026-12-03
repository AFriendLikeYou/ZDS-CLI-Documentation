// @ts-check
/**
 * Knappe JSON-Antworten für den Vergleich Markdown gegen JSON (29.11.2026). Je Werkzeug nur die
 * Felder, mit denen ein Agent weiterarbeitet: Namen, erlaubte Werte, Regeln, Befunde. Wie Astryx
 * (eine Antwort als JSON, unverändert), aber ohne Doppel und ohne Felder für die Doku-Website
 * (Herkunft, Figma, Anatomie). Markup, Leitfäden und Anleitung bleiben roher Text: null heißt „wie
 * bisher“.
 *
 * Seit 29.11. die Vorgabe (server.js, toolReply); ZDS_MCP_FORMAT=markdown schickt nur den Text, =full alles.
 */

import * as api from '../core/api.js';

/** Ein Abschnitt der Redaktion („Wann verwenden“) als Text, oder weglassen. */
const section = (/** @type {any} */ data, /** @type {string} */ title) =>
	(data.guidance ?? []).find((/** @type {any} */ g) => g.title === title)?.text;

/** Eigenschaften: Typ, Vorgabe, erlaubte Werte, kurze Beschreibung. Auch technische (id, href): Im Bauplan braucht man sie. */
function props(/** @type {Record<string, any>} */ all = {}) {
	return Object.fromEntries(
		Object.entries(all).map(([name, p]) => [
			name,
			{
				type: p.type,
				default: p.default,
				...(p.options ? { values: Object.keys(p.options) } : {}),
				...(p.onlyWith ? { onlyWith: p.onlyWith } : {}),
				text: p.description
			}
		])
	);
}

/** @type {Record<string, (data: any, args: any) => unknown>} */
const LEAN = {
	// Slug → Zweck, Status nur, wenn nicht ready. Mit Feldnamen und anderen Namen je Eintrag war die
	// Liste größer als in Markdown (30.11.: 22,8 gegen 18,0 KB); andere Namen findet zds_search.
	zds_list: (d) =>
		Object.fromEntries(
			d.components.map((/** @type {any} */ c) => [
				c.slug,
				c.status === 'ready' ? c.summary : `${c.status}: ${c.summary}`
			])
		),
	zds_suggest: (d) => ({
		result: d.result,
		candidates: d.candidates.map((/** @type {any} */ c) => ({
			kind: c.kind,
			slug: c.slug,
			status: c.status,
			confidence: c.confidence,
			why: c.reasons,
			...(c.cautions?.length ? { whenNot: c.cautions } : {}),
			...(c.figma ? { figma: c.figma } : {})
		})),
		...(d.appearance ? { appearance: d.appearance } : {}),
		next: d.next
	}),
	// Mit contract kommt der Vertrag als Markdown (null: der Text gilt), sonst die knappe Liste
	zds_tokens: (d) =>
		!d.tokens
			? null
			: d.tokens.map((/** @type {any} */ t) => ({
					name: t.name,
					purpose: t.purpose,
					tier: t.tier,
					light: t.light,
					...(t.dark && t.dark !== t.light ? { dark: t.dark } : {}),
					...(t.use ? { use: t.use } : {}),
					...(t.usedIn?.length ? { usedIn: t.usedIn.slice(0, 2) } : {})
				})),
	zds_search: (d) =>
		d.results.map((/** @type {any} */ r) => ({
			kind: r.kind,
			name: r.name,
			summary: r.summary,
			...(r.figma ? { figma: r.figma } : {})
		})),
	zds_component: (d, args) => {
		const detail = args?.detail ?? 'compact';
		// props: nur die erlaubten Werte für values im Bauplan, je Eigenschaft eine kurze Angabe (* = Vorgabe).
		// Dieselben Zeilen wie zds component --props (api.propsDoc): Werte, Bedingung, erster Satz.
		if (detail === 'props') {
			const doc = api.propsDoc(d.slug);
			return {
				slug: d.slug,
				values: Object.fromEntries(doc.props.map((p) => [p.name, p.line.slice(p.name.length + 2)])),
				...(doc.children ? { children: doc.children } : {}),
				...(doc.behavior ? { behavior: doc.behavior } : {})
			};
		}
		return {
			slug: d.slug,
			status: d.status,
			...(d.replacedBy ? { replacedBy: d.replacedBy } : {}),
			...(d.proposal ? { proposal: d.proposal } : {}),
			summary: d.summary,
			props: props(d.props),
			// Behälter: erlaubte Kinder je Stelle, dieselbe Regel, die zds_preview am Bauplan prüft.
			...(api.childrenText(d.slug) ? { children: api.childrenText(d.slug) } : {}),
			...(d.behaviorNote ? { behaviorNote: d.behaviorNote } : {}),
			use: section(d, 'Wann verwenden'),
			whenNot: section(d, 'Wann nicht'),
			...(detail === 'brief'
				? {}
				: {
						rules: (d.rules ?? []).map((/** @type {any} */ r) => ({
							id: r.id,
							level: r.level,
							text: r.text,
							checkedBy: r.checkedBy
						})),
						// Regeln über den Baustein hinaus: mit Grund und nächstem Schritt.
						...(d.composition?.length
							? {
									composition: d.composition.map((/** @type {any} */ r) => ({
										id: r.id,
										level: r.severity,
										rule: r.rule,
										text: r.text,
										why: r.why,
										fix: r.fix
									}))
								}
							: {}),
						a11y: (d.a11y ?? []).map((/** @type {any} */ a) => `${a.topic}: ${a.text}`),
						examples: (d.examples ?? []).map((/** @type {any} */ e) => ({
							title: e.title,
							values: e.values
						})),
						states: Object.keys(d.states ?? {}),
						// Bedienung: compact je Eintrag eine Zeile „Auslöser → Wirkung“, full die ganzen Einträge.
						...(d.behavior
							? {
									behavior:
										detail === 'full'
											? d.behavior
											: {
													entries: d.behavior.entries.map(
														(/** @type {any} */ b) =>
															`${b.source === 'zeit.de' ? '(nur zeit.de) ' : ''}${b.trigger} → ${b.effect}`
													),
													...(d.behavior.notHandled?.length
														? { notHandled: d.behavior.notHandled }
														: {})
												}
								}
							: {})
					})
		};
	},
	zds_build: (d) =>
		// Mit plan true ist die Antwort der Bauplan selbst, kein Bausatz.
		d.nodes
			? d
			: d.type === 'playbook'
				? null
				: {
						start: {
							name: d.start.name,
							title: d.start.title,
							fit: d.start.fit,
							command: d.start.command
						},
						alternatives: d.alternatives.map((/** @type {any} */ a) => a.name),
						// Woher das Gerüst kommt: aus der Vorlage (Reihenfolge und Abstände behalten) oder als Vorschlag.
						...(d.skeleton
							? {
									skeletonFrom:
										d.skeleton.basis === 'template'
											? `Vorlage ${d.skeleton.name}; Reihenfolge und Abstände behalten`
											: 'Vorschlag aus den Teilen, nach den Seiten-Vorlagen'
								}
							: {}),
						skeleton: d.skeleton?.lines ?? [],
						parts: d.parts.map((/** @type {any} */ p) => ({
							part: p.part,
							result: p.result,
							...(p.top ? { use: p.top } : {})
						})),
						gaps: d.gaps.map((/** @type {any} */ g) => g.part),
						read: [
							...d.blocks.map((/** @type {any} */ b) => `zds_template ${b.name}`),
							...d.components.map((/** @type {any} */ c) => `zds_component ${c.slug}`)
						],
						...(d.hint ? { hint: d.hint } : {}),
						ideas: d.ideas.map((/** @type {any} */ i) => i.slug),
						// Layout-Rezept: Stellen, Grenzen und Warum für die Aufgabe (src/templates/recipes.js)
						...(d.recipe ? { recipe: d.recipe } : {}),
						next: d.next
					},
	zds_template: (d, args) =>
		args?.name
			? null
			: d.templates.map((/** @type {any} */ t) => ({ name: t.name, kind: t.kind, title: t.title })),
	zds_icon: (d, args) =>
		args?.sprite?.length
			? null
			: d.icons
				? d.icons.map((/** @type {any} */ i) => `${i.group}/${i.name}`)
				: { name: d.name, markup: d.markup },
	zds_check: (d, args) => {
		/** @type {Map<string, any>} */
		const byRule = new Map();
		for (const f of d.findings) {
			const g = byRule.get(f.rule) ?? {
				rule: f.rule,
				level: f.level,
				lines: [],
				message: f.message,
				fix: f.suggestion
			};
			g.lines.push(f.line ?? null);
			byRule.set(f.rule, g);
		}
		const html = String(args?.html ?? '');
		const page = args?.type !== 'css' && /<main|<body|<section/i.test(html);
		return {
			findings: [...byRule.values()].sort(
				(a, b) => Number(a.level !== 'error') - Number(b.level !== 'error')
			),
			// Wie im Text: die Liste für den Bericht und bei ganzen Seiten der nächste Schritt.
			...(page
				? {
						usage: LEAN.zds_usage(api.usage(html)),
						usageNote: 'Unverändert an den Bericht hängen.'
					}
				: {}),
			...(/<html|<body/i.test(html)
				? { next: 'zds_inspect mit derselben Seite (320, 768 und 1280 px), die Bilder ansehen.' }
				: {})
		};
	},
	zds_usage: (d) => ({
		components: d.components.map((/** @type {any} */ c) => ({
			slug: c.slug,
			places: c.count,
			...(c.total && c.total > c.count ? { entries: c.total } : {}),
			...(c.variants.length ? { variants: c.variants } : {})
		})),
		blocks: d.blocks,
		plainHtml: d.plain.map((/** @type {any} */ p) => `${p.tag} ×${p.count}`),
		drafts: d.drafts.map((/** @type {any} */ x) => x.name),
		ownClasses: d.ownClasses,
		gaps: d.gaps
	}),
	zds_inspect: (d) => ({
		ok: d.ok,
		views: d.views.map((/** @type {any} */ v) => ({
			width: v.width,
			// Nicht gemessen (Chrome lief nicht): ausdrücklich sagen, sonst liest es sich wie „passt“.
			...(v.measured === false
				? {
						measured: false,
						hint: 'Chrome hat nichts geliefert; als root ZDS_CHROME_FLAGS=--no-sandbox. Ungeprüft melden.'
					}
				: { overflow: v.overflow }),
			...(v.overflow ? { pageWidth: v.pageWidth } : {})
		})),
		findings: d.findings.map((/** @type {any} */ f) => ({
			rule: f.rule,
			message: f.message,
			fix: f.suggestion
		})),
		// Dunkelmodus: Bild und Kontrast; skipped zählt, was nicht sicher messbar war.
		...(d.dark?.length
			? {
					dark: d.dark.map((/** @type {any} */ v) => ({
						width: v.width,
						image: v.png?.replace(/^.*[\\/]/, '') ?? null,
						...(v.measured
							? {
									checked: v.checked,
									contrast: v.contrast.map((/** @type {any} */ f) => ({
										rule: f.rule,
										message: f.message,
										fix: f.suggestion
									})),
									skipped: v.skipped
								}
							: { measured: false, hint: 'Chrome hat nicht dunkel gerendert. Ungeprüft melden.' })
					})),
					next: 'Alle Bilder ansehen, auch das dunkle.'
				}
			: {})
	}),
	zds_imagine: (d) =>
		d.type === 'exists'
			? null
			: {
					idea: d.idea,
					...(d.chart ? { chart: d.chart } : {}),
					checkFirst: d.existing.map((/** @type {any} */ e) => e.slug),
					compose: d.compose.map((/** @type {any} */ c) => ({ slug: c.slug, for: c.forPart })),
					tokens: Object.fromEntries(
						Object.entries(d.tokens).map(([k, list]) => [
							k,
							/** @type {any[]} */ (list).map((t) => t.name)
						])
					),
					rules: d.rules,
					taste: d.taste,
					markup: d.markup,
					next: d.next
				},
	// Mit grammar true ist die Antwort schon die Grammatik selbst (version, roles, spacing, rules …).
	zds_manifest: (d) =>
		d.roles && d.rules
			? d
			: {
					tools: d.tools,
					cliOnly: d.cliOnly,
					errorCodes: Object.keys(d.errorCodes ?? {}),
					grammar: {
						version: d.grammar?.version,
						rules: (d.grammar?.rules ?? []).map((/** @type {any} */ r) => r.id),
						contracts: (d.grammar?.contracts ?? []).map((/** @type {any} */ c) => c.template),
						more: 'zds_manifest mit grammar true'
					}
				}
};

/**
 * Knappe JSON-Antwort eines Werkzeugs, oder null, wenn das Werkzeug Text bleibt (Markup, Leitfäden,
 * Anleitung, Lückeneintrag).
 * @param {string} tool @param {any} data @param {any} [args]
 * @returns {string | null}
 */
export function leanJson(tool, data, args) {
	const shape = LEAN[tool];
	if (!shape) return null;
	const out = shape(data, args);
	return out === null ? null : JSON.stringify(out);
}
