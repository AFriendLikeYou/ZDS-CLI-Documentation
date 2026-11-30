// @ts-check
/**
 * MCP-Server über stdio (JSON-RPC 2.0, eine Nachricht pro Zeile). Läuft LOKAL
 * gegen die installierte Paketversion: kein Host, kein Login, keine
 * Versionsdrift zwischen Doku und Code. Die Tools sind die API-Funktionen.
 *
 *   claude mcp add zds -- npx zds mcp
 *
 * Zusätzlich über HTTP (startHttp, `zds mcp --http`) für Assistenten ohne Zugriff auf den Rechner.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import { COMMANDS, DEFAULT_DETAIL, DETAILS } from '../cli/commands.js';
import * as api from '../core/api.js';
import { similar } from '../core/errors.js';
import { darkLines, layoutLines } from '../core/inspect.js';
import { TOP_HEIGHT, writeTopImage } from '../core/png-crop.js';
import { leanJson } from './lean.js';
import { PREVIEW_RESOURCE, PREVIEW_TOOLS, fillPlan } from './preview.js';
import { PACKAGE } from '../core/registry.js';

/**
 * @typedef {object} Tool
 * @property {string} name
 * @property {string} description
 * @property {object} inputSchema
 * @property {(args: any) => { text: string, data: Record<string, unknown>, images?: string[], notes?: string[] }} run  images: PNG als base64; notes: Hinweise als eigener Textteil
 * @property {(args: any, signal: AbortSignal) => Promise<ReturnType<Tool['run']>>} [runAsync]  für lange Aufrufe (inspect): nebenher und abbrechbar
 */

/** @type {Tool[]} */
export const TOOLS = [
	{
		name: 'zds_list',
		description:
			'Nachschlagen: alle Komponenten mit Status (ready = abgenommen, draft = einsetzbar mit Einschränkung, test = nur Anschauung), Zweck, anderen Namen und Verwechslungsgefahr. Lesen, wenn unklar ist, was es gibt.',
		inputSchema: { type: 'object', properties: {} },
		run: () => {
			const list = api.listComponents().filter((c) => c.status !== 'test');
			return {
				text: list
					.map(
						(c) =>
							`${c.slug} (${c.status}): ${c.summary}${c.aliases.length ? ` Auch: ${c.aliases.join(', ')}.` : ''}`
					)
					.join('\n'),
				data: { components: list }
			};
		}
	},
	{
		name: 'zds_suggest',
		description:
			'Vor dem Bauen je Element aufrufen, das nicht aus zds_build oder der Vorlage kommt. Text: der Zweck, nicht das Aussehen (z. B. "Meldung nach dem Speichern"). Liefert Komponenten und Vorlagen mit Begründung, „Wann nicht“ und Sicherheit. Nur unter diesen Kandidaten wählen; result "keine" heißt: nichts nachbauen, Lücke nennen und fragen.',
		inputSchema: {
			type: 'object',
			properties: { text: { type: 'string' }, limit: { type: 'number' } },
			required: ['text']
		},
		run: ({ text, limit }) => {
			const s = api.suggest(text, { limit });
			return {
				text: [
					`Ergebnis: ${s.result}`,
					...s.candidates.map(
						(c) =>
							`${c.kind} ${c.slug} (${c.status}, Sicherheit ${c.confidence}): ${c.reasons.join(' / ')}${c.cautions.length ? ` | Wann nicht: ${c.cautions.join(' / ')}` : ''}`
					),
					s.next
				].join('\n'),
				data: s
			};
		}
	},
	{
		name: 'zds_tokens',
		description:
			'Vor jedem eigenen CSS: Design-Tokens mit Ebene und Zweck (Text, Fläche, Linie, Fokus, Status, Abstand, Schriftgröße, Zeilenhöhe, Rundung). Ebene "rolle" zuerst; "palette" (Grundfarben) nur, wenn keine Rolle passt. Nie feste Werte. usedIn zeigt, wo das Paket den Token nutzt: denselben Token für denselben Zweck.',
		inputSchema: {
			type: 'object',
			properties: { purpose: { type: 'string' }, query: { type: 'string' } }
		},
		run: ({ purpose, query }) => {
			const list = api.tokens({ purpose, query });
			return {
				text:
					list
						.map(
							(t) =>
								`${t.name} (${t.purpose}, ${t.tier}): ${t.light}${t.dark && t.dark !== t.light ? ` / dunkel ${t.dark}` : ''}${t.use ? `; Zweck: ${t.use}` : ''}; ${t.usedCount ? `genutzt in ${t.usedIn.join('; ')}` : 'im Paket nicht genutzt'}`
						)
						.join('\n') || 'Keine Tokens.',
				data: { tokens: list }
			};
		}
	},
	{
		name: 'zds_search',
		description:
			'Komponenten und Vorlagen nach Stichwort finden, auch über andere Namen („Toast“). Für eine Aufgabe besser zds_suggest mit dem Zweck.',
		inputSchema: {
			type: 'object',
			properties: { query: { type: 'string' }, limit: { type: 'number' } },
			required: ['query']
		},
		run: ({ query, limit }) => {
			const results = api.search(query, { limit });
			return {
				text:
					results.map((r) => `${r.kind} ${r.name}: ${r.summary}`).join('\n') || 'Keine Treffer.',
				data: { results }
			};
		}
	},
	{
		name: 'zds_component',
		description:
			'Vor dem Einsetzen einer Komponente lesen. detail: props (nur die erlaubten Werte für values im Bauplan, sehr kurz), brief (passt sie? Wann verwenden/nicht, Eigenschaften), compact (Vorgabe: dazu Beispiele, Regeln, Barrierefreiheit, Hinweise zum Einbauen), full (dazu Tokens, Anatomie, Herkunft).',
		inputSchema: {
			type: 'object',
			properties: {
				slug: { type: 'string' },
				detail: { type: 'string', enum: ['props', ...DETAILS], default: DEFAULT_DETAIL }
			},
			required: ['slug']
		},
		run: ({ slug, detail = DEFAULT_DETAIL }) => {
			// props ist eine Kurzform der Stufe brief: dieselben Daten, lean.js gibt nur die Werte aus.
			const level = detail === 'props' ? 'brief' : detail;
			return {
				text: api.componentDoc(slug, { detail: level }),
				data: api.component(slug, { detail: level })
			};
		}
	},
	{
		name: 'zds_render',
		description:
			'Einzige Quelle für Markup einer Komponente: fertig und gültig, mit gesetzten Eigenschaften. Behälter (page, section, grid, stack, carousel) mit children gleich füllen, statt Markup von Hand ineinanderzusetzen. Danach nur Texte und Eigenschaften ändern; Vorgabetexte aus dem Hinweis ersetzen.',
		inputSchema: {
			type: 'object',
			properties: {
				slug: { type: 'string', description: 'Komponente, z. B. button' },
				values: {
					type: 'object',
					description:
						'Eigenschaften mit Wert, z. B. {"variant": "primary", "label": "Speichern"}. Namen und erlaubte Werte: zds_component mit detail "props". Entspricht --set in der CLI.'
				},
				state: { type: 'string', description: 'Zustand, z. B. disabled' },
				children: {
					description:
						'Inhalt für Behälter. Liste für die Stelle „Inhalt“, z. B. [{"slug": "teaser", "values": {"layout": "poster"}}, "<p>fertiges Markup</p>"]; Einträge dürfen selbst children tragen. Oder je Stelle eine Liste: {"Kopf": [...], "Inhalt": [...], "Fuß": [...]}.',
					anyOf: [{ type: 'array' }, { type: 'object' }]
				},
				plan: {
					description:
						'Statt slug: ein Bauplan aus zds_template (plan true), auch geändert. Wird in der Reihenfolge gebaut; mit document true als ganze Seite. Auch {"title": "…", "nodes": [...]} (title für <title>).',
					anyOf: [{ type: 'array' }, { type: 'object' }]
				},
				template: {
					type: 'string',
					description: 'Statt plan: Name der Vorlage, dazu fill (wie bei zds_preview)'
				},
				fill: {
					type: 'object',
					description:
						'Mit template oder plan: Platzhalter → Text, eine Liste füllt die Stellen der Reihe nach'
				},
				document: {
					type: 'boolean',
					description:
						'true: als ganze Seite mit <head> (Schriften, Tokens, Stylesheet, Skript) und dem Icon-Sprite, das die Seite braucht. Für slug "page" mit children: So entsteht eine neue Seite aus Teilen, ohne eine Vorlage zu zerschneiden.'
				},
				title: { type: 'string', description: 'Titel der Seite für <title>, nur mit document' },
				file: {
					type: 'string',
					description:
						'Statt das Markup zu schicken: in diese .html-Datei im Projektordner schreiben (für ganze Seiten; Antworten über rund 50.000 Zeichen kommen in manchen Assistenten nicht an).'
				}
			},
			required: []
		},
		run: ({
			slug,
			values = {},
			state,
			children,
			document,
			title,
			plan: given,
			template,
			fill,
			file
		}) => {
			const plan =
				typeof template === 'string' && template
					? fillPlan(api.templatePlan(template), fill)
					: given && fill
						? fillPlan(given, fill)
						: given;
			if (!slug && !plan)
				throw new api.ZdsError(
					'ERR_NO_INPUT',
					'zds_render braucht slug (eine Komponente) oder plan (einen Bauplan aus zds_template mit plan true).'
				);
			const part = plan
				? api.renderPlan(plan)
				: api.render(String(slug), values, { state, children });
			// Runde 21: Drei von fünf Agenten zerschnitten die 60 KB große Vorlage, um Kopf, Fuß und <head>
			// um eigene Teile zu bekommen. Mit document setzt der Server das Dokument selbst zusammen.
			const html =
				document === true
					? api.pageDocument(part, {
							title: title ?? api.planTitle(plan),
							// Liegt die Seite in einem Unterordner, zeigen die Pfade zum Paket von dort aus dorthin.
							base: file ? assetBase(projectFile(file, 'schreiben')) : undefined
						})
					: part;
			const kept = slug && !plan ? api.keptDefaults(String(slug), values) : [];
			const empty = api.slotNames(html);
			const answer = markupAnswer(html, file);
			return {
				text: answer.text,
				// Hinweis getrennt und als HTML-Kommentar: Wer die Antwort komplett einfügt, zeigt ihn nicht an.
				notes: [
					...answer.notes,
					...(kept.length
						? [
								`<!-- zds: Noch Vorgabetext, in values ersetzen, wenn er nicht passt: ${kept.map((k) => `${k.key}="${k.value}"`).join(', ')} -->`
							]
						: []),
					...(empty.length
						? [
								`<!-- zds: Noch leer: ${empty.map((s) => `Stelle „${s}“`).join(', ')}. Mit children füllen, z. B. {"children": [{"slug": "teaser"}]}. -->`
							]
						: [])
				],
				data: { slug, html, keptDefaults: kept }
			};
		}
	},
	{
		name: 'zds_docs',
		description:
			'Nachschlagen: Leitfäden der Redaktion (z. B. Accessibility Basics, Seiten bauen). Ohne slug: Liste.',
		inputSchema: { type: 'object', properties: { slug: { type: 'string' } } },
		run: ({ slug }) => {
			if (!slug) {
				const docs = api.listDocs();
				return {
					text: docs.map((d) => `${d.slug}: ${d.title} — ${d.summary}`).join('\n'),
					data: { docs }
				};
			}
			const d = api.docs(slug);
			return { text: `# ${d.title}\n\n${d.body}`, data: d };
		}
	},
	{
		name: 'zds_icon',
		description:
			'Icons aus @zeitonline/icons: ohne name eine Liste (optional group), mit name das Markup wie auf zeit.de und die SVG-Datei. label macht es bedeutungstragend. Jede ganze Seite braucht sprite: die Namen, die sie nutzt; liefert das Sprite zum Einfügen am Anfang von <body>.',
		inputSchema: {
			type: 'object',
			properties: {
				name: { type: 'string' },
				group: { type: 'string' },
				label: { type: 'string' },
				sprite: {
					type: 'array',
					items: { type: 'string' },
					description: 'z. B. ["bookmark", "comment"]'
				}
			}
		},
		run: ({ name, group, label, sprite }) => {
			if (sprite?.length) {
				const svg = api.iconSprite({ names: sprite });
				return { text: svg, data: { svg } };
			}
			if (!name) {
				const icons = api.listIcons({ group });
				return {
					text: icons.map((i) => `${i.group} ${i.name}: ${i.title}`).join('\n'),
					data: { icons }
				};
			}
			const i = api.icon(name, { group, label });
			return { text: `${i.markup}\n\nSVG-Datei (${i.file}):\n${i.svg}`, data: i };
		}
	},
	{
		name: 'zds_build',
		description:
			'Zuerst aufrufen bei jeder ganzen Seite: ein Startpunkt (Seiten-Vorlage oder Seitenrahmen), Alternativen, das Gerüst (der Vorlage oder ein Vorschlag aus den Teilen; Reihenfolge, Behälter und Varianten übernehmen), Blocks und Komponenten, je Teil das Ergebnis, wo er hingehört, und die Lücken. Den Plan nennen, bevor gebaut wird. Ohne idea: Ablauf und Regeln.',
		inputSchema: {
			type: 'object',
			properties: {
				idea: {
					type: 'string',
					description: 'Was gebaut werden soll, Teile mit Komma oder Zeilen getrennt'
				}
			}
		},
		run: ({ idea }) => {
			const kit = api.build(idea);
			if (kit.type === 'playbook')
				return {
					text: [
						kit.title,
						...kit.steps.map(
							(s, i) => `${i + 1}. ${s.title}: ${s.command}${s.text ? ` (${s.text})` : ''}`
						),
						'Regeln:',
						...kit.rules.map((r) => `- ${r}`)
					].join('\n'),
					data: kit
				};
			// Das Gerüst ersetzt die Listen der Blocks und Komponenten: Wo ein Teil hingehört, steht je Teil.
			const notes = new Map((kit.skeleton?.notes ?? []).map((n) => [n.part, n.note]));
			const known = new Map(kit.gaps.map((g) => [g.part, g.known[0]]));
			return {
				text: [
					`Start (${kit.start.basis}, Passung ${kit.start.fit}): ${kit.start.title}, ${kit.start.name === 'page' ? kit.start.command : `zds_template name="${kit.start.name}"`}`,
					kit.start.reason ?? '',
					...kit.alternatives.map((a) => `oder: ${a.title}, zds_template name="${a.name}"`),
					kit.skeleton
						? `Gerüst (${kit.skeleton.basis === 'template' ? `Vorlage ${kit.skeleton.name}; Reihenfolge und Abstände behalten` : 'Vorschlag aus den Teilen, nach den Seiten-Vorlagen'}):`
						: '',
					...(kit.skeleton?.lines ?? []),
					...kit.parts.map((p) => {
						const result =
							p.result === 'rahmen'
								? 'Seitenrahmen'
								: p.result === 'vorlage'
									? 'steckt schon in der Vorlage'
									: p.result === 'keine'
										? 'Lücke'
										: p.result;
						const note = notes.get(p.part);
						const gap = known.get(p.part);
						return `Teil „${p.part}“: ${result}${p.top ? ` → ${p.top}` : ''}${note && !result.startsWith(note) ? `; ${note}` : ''}${gap ? ` (${gap})` : ''}`;
					}),
					kit.blocks.length || kit.components.length
						? `Nachlesen: ${[...kit.blocks.map((b) => `zds_template name="${b.name}"`), ...(kit.components.length ? [`zds_component detail="brief" für ${kit.components.map((c) => c.slug).join(', ')}`] : [])].join('; ')}`
						: '',
					kit.ideas.length
						? `Vorschläge (stehen auf der Vorlage wie auf zeit.de, nicht verlangt; erst fragen): ${kit.ideas.map((i) => i.slug).join(', ')}`
						: '',
					kit.hint ?? '',
					kit.recipe ? `Rezept „${kit.recipe.title}“:\n${JSON.stringify(kit.recipe, null, 1)}` : '',
					kit.next
				]
					.filter(Boolean)
					.join('\n'),
				data: kit
			};
		}
	},
	{
		name: 'zds_template',
		description:
			'Nach zds_build: Vorlage holen. Seiten (ganzer Startpunkt) und Blocks (Kombination weniger Komponenten, z. B. Newsletter-Anmeldung). Ohne name eine Liste (type page oder block). Aufbau und Abstände übernehmen, nur Inhalte tauschen. Mit document true als ganze Seite mit <head> und Icon-Sprite.',
		inputSchema: {
			type: 'object',
			properties: {
				name: { type: 'string', description: 'z. B. ressort oder newsletter-signup' },
				type: { type: 'string', enum: ['page', 'block'], description: 'nur für die Liste' },
				document: {
					type: 'boolean',
					description:
						'true: ganzes HTML-Dokument mit <head> (Tokens, Stylesheet, Skript) und dem Icon-Sprite der Seite'
				},
				skeleton: {
					type: 'boolean',
					description:
						'true: nur das Gerüst, eine Zeile je Baustein mit seinen Varianten (Stellen Kopf/Inhalt/Fuß, Zähler wie „3 × teaser“), höchstens etwa 35 Zeilen'
				},
				file: {
					type: 'string',
					description:
						'Statt das Markup zu schicken: in diese .html-Datei im Projektordner schreiben (mit document true für eine ganze Seite).'
				},
				plan: {
					type: 'boolean',
					description:
						'true: Bauplan als JSON statt HTML, ein Baum aus Bausteinen mit Werten (rund ein Zehntel der Tokens). Texte und Werte darin ändern, dann mit zds_render bauen: {"plan": [...], "document": true}. Rohes Markup der Vorlage steht als Text im Plan.'
				}
			}
		},
		run: ({ name, type, document, skeleton, plan, file }) => {
			if (name && plan === true) {
				const items = api.templatePlan(name);
				return { text: JSON.stringify(items), data: { name, plan: items } };
			}
			if (!name) {
				const templates = api.listTemplates({ kind: type });
				return {
					text: templates
						.map(
							(t) =>
								`${t.name} (${t.kind === 'page' ? 'Seite' : 'Block'}): ${t.title}. ${t.description}`
						)
						.join('\n'),
					data: { templates }
				};
			}
			const t = api.template(name, { document: document === true, skeleton: skeleton === true });
			const answer =
				skeleton === true
					? { text: (t.skeleton ?? []).join('\n'), notes: [] }
					: markupAnswer(t.document ?? t.html, file);
			return {
				text: answer.text,
				notes: [
					...answer.notes,
					...t.notes.map((n) => `<!-- zds: ${n.replace(/<(\/?)(\w+)[^>]*>/g, '$1$2')} -->`),
					...(t.recipe
						? [
								`Rezept „${t.recipe.title}“ (Stellen in dieser Reihenfolge, never meiden):\n${JSON.stringify(t.recipe, null, 1)}`
							]
						: [])
				],
				data: t
			};
		}
	},
	{
		name: 'zds_guide',
		description:
			'Kern der Anleitung (wie die Resource zds://guide): Einbinden, Ablauf, wichtigste Regeln, Selbstkontrolle, Bericht, Namen aller Bausteine. Einmal am Anfang lesen. detail "full": dazu der Zweck je Baustein; "brief": ohne Verzeichnis.',
		inputSchema: {
			type: 'object',
			properties: {
				detail: {
					type: 'string',
					enum: ['brief', 'full'],
					description:
						'brief: nur Ablauf, Regeln und Befehle, ohne Verzeichnis. full: mit einer Zeile Zweck je Baustein'
				}
			}
		},
		run: ({ detail } = {}) => {
			const run = 'npx --no-install zds';
			const text = `${VIA_MCP}\n\n${detail === 'brief' ? api.guideBrief({ run }) : api.guide({ run, directory: detail === 'full' })}`;
			return { text, data: { length: text.length } };
		}
	},
	{
		name: 'zds_manifest',
		description:
			'Alle Befehle mit Angaben und Beispielen, alle Fehlercodes, die Werkzeuge dieses Servers und welche Befehle es nur in der CLI gibt (weil sie Dateien schreiben oder einen Browser öffnen).',
		inputSchema: { type: 'object', properties: {} },
		run: () => {
			const m = api.manifest();
			const tools = TOOLS.map((t) => t.name);
			const cliOnly = COMMANDS.filter((/** @type {any} */ c) => c.cliOnly).map((c) => c.name);
			return {
				text: [
					`Werkzeuge: ${tools.join(', ')}`,
					`Nur in der CLI: ${cliOnly.join(', ')} (schreiben Dateien, öffnen den Browser oder starten den Server; Anleitung, Kurzverzeichnis und Agenten gibt es hier als zds_guide und Resources).`,
					`Fehlercodes: ${Object.keys(m.errorCodes).join(', ')}`
				].join('\n'),
				data: { ...m, tools, cliOnly }
			};
		}
	},
	{
		name: 'zds_check',
		description:
			'Pflicht vor der Abgabe, nach jedem Bauen: HTML (oder CSS) gegen die ZDS-Regeln prüfen. Befunde mit Zeile, Regel und Vorschlag. Fehler beheben, Warnungen nur mit Grund stehen lassen (zds-ignore <regel> – Grund). type "css" für Stylesheets.',
		inputSchema: {
			type: 'object',
			properties: {
				html: { type: 'string', description: 'Der Inhalt der Datei: HTML oder CSS' },
				file: {
					type: 'string',
					description:
						'Statt html: eine .html-Datei im Projektordner prüfen (etwa aus zds_render mit file).'
				},
				type: {
					type: 'string',
					enum: ['html', 'css'],
					description: 'Dateiart; ohne Angabe geraten (Regeln ohne Tag gelten als CSS)'
				}
			},
			required: []
		},
		run: ({ html: given, type, file }) => {
			const html = file ? readFileSync(projectFile(file, 'lesen'), 'utf8') : given;
			if (html === undefined)
				throw new api.ZdsError('ERR_NO_INPUT', 'zds_check braucht html oder file.');
			const result = api.check(html, { type, file: file ? projectFile(file, 'lesen') : undefined });
			const text = result.findings.length
				? findingLines(result.findings).join('\n')
				: 'Keine Befunde.';
			// Ganze Seiten und größere Stücke: die Liste „benutzt und erfunden“ für den Bericht.
			const list =
				type !== 'css' && /<main|<body|<section/i.test(String(html))
					? `\n\n${api.usage(html).text}\n(Diese Liste unverändert an den Bericht hängen.)`
					: '';
			// Eine ganze Seite ist erst fertig, wenn jemand sie angesehen hat.
			const next = /<html|<body/i.test(String(html))
				? '\n\nNächster Schritt: zds_inspect mit derselben Seite (Ansicht bei 320, 768 und 1280 px) und die Bilder ansehen.'
				: '';
			return { text: text + list + next, data: result };
		}
	},
	{
		name: 'zds_usage',
		description:
			'Was eine Seite benutzt und was sie erfindet, aus dem Code gezählt: Bausteine mit Teilen und Varianten, einfaches HTML ohne Baustein, Entwürfe, eigene Klassen, Lücken. Steht auch unter zds_check; unverändert an den Bericht hängen.',
		inputSchema: {
			type: 'object',
			properties: {
				html: { type: 'string', description: 'Die Seite oder ein Ausschnitt als HTML' },
				file: { type: 'string', description: 'Statt html: eine .html-Datei im Projektordner' }
			},
			required: []
		},
		run: ({ html, file }) => {
			const u = api.usage(
				file ? readFileSync(projectFile(file, 'lesen'), 'utf8') : String(html ?? '')
			);
			return { text: u.text, data: u };
		}
	},
	{
		name: 'zds_inspect',
		description:
			'Pflicht vor der Abgabe, nach zds_check: öffnet die Seite in Chrome bei 320, 768 und 1280 px und bei 1280 px zusätzlich dunkel, meldet seitlichen Überlauf mit Ursache und dunkel kaum lesbaren Text, liefert Bilder. Alle Bilder ansehen, auch das dunkle; was nicht angesehen wurde, ist ungeprüft.',
		inputSchema: {
			type: 'object',
			properties: {
				html: { type: 'string', description: 'Die ganze Seite als HTML' },
				file: {
					type: 'string',
					description:
						'Statt html: eine .html-Datei im Projektordner ansehen (etwa aus zds_render mit file).'
				},
				widths: {
					type: 'array',
					items: { type: 'number' },
					description: 'Breiten in px, Vorgabe [320, 768, 1280]'
				},
				dark: {
					type: 'string',
					enum: ['wide', 'all', 'off'],
					description:
						'Dunkelmodus: wide (Vorgabe) nur die breiteste Ansicht, all jede Breite, off keine'
				},
				images: { type: 'boolean', description: 'Bildschirmfotos mitschicken (Vorgabe true)' }
			},
			required: []
		},
		run: ({ html, file, widths, dark, images = true }) =>
			inspectAnswer(api.inspect(inspectHtml(html, file), { widths, dark }), images),
		// Über stdio und HTTP nebenher und abbrechbar (notifications/cancelled), siehe handleAsync.
		runAsync: async ({ html, file, widths, dark, images = true }, signal) =>
			inspectAnswer(
				await api.inspectAsync(inspectHtml(html, file), { widths, dark, signal }),
				images
			)
	},
	{
		name: 'zds_imagine',
		description:
			'Nur auf Wunsch der Person, nie von selbst: Bauauftrag für einen gekennzeichneten Entwurf, wenn es für ein Element keinen Baustein gibt. Nennt vorhandene Kandidaten (erst die prüfen), Bausteine zum Zusammensetzen, passende Tokens und Regeln. Der Entwurf trägt data-zds-draft="<name>" und class="z-<name>"; zds_check meldet ihn immer.',
		inputSchema: {
			type: 'object',
			properties: { idea: { type: 'string', description: 'was das Element können soll' } },
			required: ['idea']
		},
		run: ({ idea }) => {
			const b = api.imagine(idea);
			if (b.type === 'exists') return { text: b.text, data: b };
			const list = (/** @type {{ name: string, use: string }[]} */ t) =>
				t.map((x) => `${x.name} (${x.use})`).join(', ');
			return {
				text: [
					`Entwurf für: ${b.idea} (nicht im System)`,
					b.existing.length
						? `Erst prüfen, ob eine passt: ${b.existing.map((e) => e.slug).join(', ')}`
						: '',
					...b.knownGaps.map((g) => `Bekannte Lücke: ${g}`),
					...b.compose.map((c) => `Zusammensetzen: ${c.slug} für „${c.forPart}“`),
					`Grundbausteine: ${b.basics}`,
					`Tokens Text: ${list(b.tokens.text)}`,
					`Flächen: ${list(b.tokens.surface)}`,
					`Linien: ${list(b.tokens.border)}`,
					`Abstände: ${b.tokens.space.map((t) => t.name).join(', ')}`,
					`Schrift: ${b.tokens.type.map((t) => t.name).join(', ')}`,
					...b.rules.map((r) => `Regel: ${r}`),
					'Geschmack (so soll es aussehen):',
					...b.taste,
					`Markup: ${b.markup}`,
					b.next
				]
					.filter(Boolean)
					.join('\n'),
				data: b
			};
		}
	},
	{
		name: 'zds_gap',
		description:
			'Nur auf Wunsch der Person: Lücke melden (ein Element ohne Baustein), mit Art, nächsten Kandidaten und einer fertigen Nachricht für den Slack-Kanal #designsystem. Schreibt und sendet nichts: Die Nachricht der Person zeigen und erst nach ihrer Bestätigung mit dem eigenen Slack-Werkzeug senden. summary true zählt die Liste zds-luecken.md im Arbeitsordner.',
		inputSchema: {
			type: 'object',
			properties: {
				element: { type: 'string', description: 'was fehlt, z. B. „Auswahlfeld (Select)“' },
				context: { type: 'string', description: 'wo und wofür' },
				category: {
					type: 'string',
					enum: Object.keys(api.GAP_CATEGORIES),
					description: Object.entries(api.GAP_CATEGORIES)
						.map(([k, v]) => `${k}: ${v}`)
						.join('; ')
				},
				page: { type: 'string', description: 'Seite, auf der die Lücke auffiel' },
				reporter: { type: 'string', enum: ['agent', 'person'] },
				summary: { type: 'boolean', description: 'true: die Lückenliste zählen, häufigste zuerst' }
			}
		},
		run: ({ element, context, category, page, reporter, summary }) => {
			// Nur lesen: Die Liste im Arbeitsordner zählt mit, falls es sie gibt.
			const list =
				!docsOnly && existsSync('zds-luecken.md') ? readFileSync('zds-luecken.md', 'utf8') : '';
			if (summary === true) {
				const counted = api.gapSummary(list);
				return {
					text: JSON.stringify(counted),
					data: { gaps: counted }
				};
			}
			if (!element)
				throw new api.ZdsError('ERR_NO_INPUT', 'zds_gap braucht element oder summary true.');
			const previous =
				api
					.gapSummary(list)
					.find((g) => g.element.toLowerCase() === String(element).trim().toLowerCase())?.count ??
				0;
			const g = api.gapEntry(element, { context, category, page, reporter, previous });
			return {
				text: `${g.markdown}\nNachricht für ${g.channel} (erst nach Bestätigung der Person senden):\n${g.slack}`,
				data: g
			};
		}
	},
	// Vorschau im Chat als MCP App (preview.js): Oberfläche ui://zds/preview.html, Daten als structuredContent
	...PREVIEW_TOOLS
];

/**
 * Eine Datei im Projekt (Arbeitsordner des Servers): nur .html, nur darin. Große Seiten gehen so nicht
 * durch die Antwort: Claude Code nimmt Werkzeug-Antworten nur bis etwa 50.000 Zeichen an, eine ganze Seite
 * mit Logo im Sprite hat über 54.000 (Plugin-Prüfung 29.11.: Der Agent baute das Logo von Hand nach).
 * @param {unknown} file @param {'lesen' | 'schreiben'} mode
 */
/** Pfad zu dist/ vom Ordner der Seite aus, wenn das Paket im Projektordner installiert ist. @param {string} path */
function assetBase(path) {
	const dist = resolve(process.cwd(), 'node_modules/@zeitonline/zds/dist');
	if (!existsSync(dist)) return undefined;
	return relative(dirname(path), dist).split(sep).join('/') || '.';
}

function projectFile(file, mode) {
	if (docsOnly)
		throw new api.ZdsError(
			'ERR_NO_INPUT',
			'Dateien gibt es auf diesem gemeinsamen Server nicht (nur lesen). Das HTML als Angabe schicken.'
		);
	const name = String(file ?? '');
	const path = resolve(process.cwd(), name);
	const rel = relative(process.cwd(), path);
	if (!/\.html?$/i.test(name) || rel.startsWith('..') || rel === '')
		throw new api.ZdsError(
			'ERR_NO_INPUT',
			`Datei „${name}“: nur .html-Dateien im Projektordner (${process.cwd()}).`
		);
	if (mode === 'lesen' && !existsSync(path))
		throw new api.ZdsError('ERR_FILE_NOT_FOUND', `Datei „${name}“ gibt es nicht.`);
	return path;
}

/** HTML für inspect: aus der Datei oder der Angabe. @param {unknown} html @param {unknown} file */
function inspectHtml(html, file) {
	if (file) return readFileSync(projectFile(file, 'lesen'), 'utf8');
	if (html === undefined)
		throw new api.ZdsError('ERR_NO_INPUT', 'zds_inspect braucht html oder file.');
	return String(html);
}

/** Ab dieser Länge passt eine Antwort in manchen Assistenten nicht mehr (Claude Code: rund 50.000). */
const LONG = 40000;

/** Markup schreiben oder zurückgeben; lange Antworten bekommen einen Hinweis auf file. */
function markupAnswer(/** @type {string} */ html, /** @type {unknown} */ file) {
	if (file) {
		const path = projectFile(file, 'schreiben');
		writeFileSync(path, `${html.trimEnd()}\n`);
		return {
			text: `Geschrieben: ${relative(process.cwd(), path)} (${html.length.toLocaleString('de-DE')} Zeichen). Prüfen ohne die Seite zu lesen: zds_check und zds_inspect mit file.`,
			notes: []
		};
	}
	return {
		text: html,
		notes:
			html.length > LONG
				? [
						`<!-- zds: ${html.length.toLocaleString('de-DE')} Zeichen. Manche Assistenten nehmen nur rund 50.000 an; dann mit file: "page.html" rendern lassen und mit zds_check und zds_inspect (file) prüfen. -->`
					]
				: []
	};
}

/**
 * Antwort von zds_inspect aus dem Ergebnis von inspect oder inspectAsync.
 * @param {ReturnType<typeof api.inspect>} r @param {boolean} images
 */
function inspectAnswer(r, images) {
	// Lange Seiten: zuerst das obere Stück je Ansicht, lesbar auch verkleinert; dann das ganze Bild.
	const tops = r.views.map((v) =>
		writeTopImage(v.png, { read: (f) => readFileSync(f), write: writeFileSync })
	);
	const darkTops = r.dark.map((v) =>
		writeTopImage(v.png, { read: (f) => readFileSync(f), write: writeFileSync })
	);
	const shots = [
		...r.views.flatMap((v, i) => [tops[i], v.png]),
		...r.dark.flatMap((v, i) => [darkTops[i], v.png])
	].filter(Boolean);
	return {
		text: [
			...r.views.flatMap((v, i) => [
				v.measured === false
					? `${v.width} px: nicht gemessen, Chrome hat nichts geliefert (als root ZDS_CHROME_FLAGS=--no-sandbox setzen oder ohne root starten). Ungeprüft melden.`
					: `${v.width} px: ${v.overflow ? `läuft über (${v.pageWidth} px)` : 'passt'}${tops[i] ? ` (Bilder: oben ${TOP_HEIGHT} px, dann ganz)` : ''}`,
				...layoutLines(v)
			]),
			...r.dark.flatMap((v, i) => [
				v.measured
					? `${v.width} px dunkel${darkTops[i] ? ` (Bilder: oben ${TOP_HEIGHT} px, dann ganz)` : ''}`
					: `${v.width} px dunkel: nicht gemessen, Chrome hat nicht dunkel gerendert. Ungeprüft melden.`,
				...(v.measured ? darkLines(v) : [])
			]),
			...r.findings.map((f) => `${f.message} → ${f.suggestion}`),
			r.houseFonts ? '' : 'Hausschriften nicht geladen: Die Bilder zeigen Systemschrift.',
			r.dark.length
				? 'Bilder ansehen, auch das dunkle: Reihenfolge, Hauptaktion, nichts abgeschnitten, dunkel alles lesbar?'
				: 'Bilder ansehen: Reihenfolge, Hauptaktion, nichts abgeschnitten?'
		]
			.filter(Boolean)
			.join('\n'),
		data: { ok: r.ok, findings: r.findings, views: r.views, dark: r.dark },
		images: images
			? shots.map((f) => readFileSync(/** @type {string} */ (f)).toString('base64'))
			: []
	};
}

/**
 * Befunde als Zeilen. Eine Regel, die mehr als dreimal anschlägt, steht einmal mit allen Zeilen:
 * In Runde 21 gingen zehn echte Fehler zwischen 90 Platzhalter-Warnungen fast unter. Fehler stehen
 * vor Warnungen; die Daten (structuredContent) behalten jeden Befund einzeln.
 * @param {{ line?: number, level: string, rule: string, message: string, suggestion?: string }[]} findings
 */
export function findingLines(findings) {
	/** @type {Map<string, typeof findings>} */
	const byRule = new Map();
	for (const f of findings) byRule.set(f.rule, [...(byRule.get(f.rule) ?? []), f]);
	const rank = (/** @type {string} */ level) => (level === 'error' ? 0 : 1);
	return [...byRule.values()]
		.sort((a, b) => rank(a[0].level) - rank(b[0].level))
		.flatMap((group) => {
			const tail = (/** @type {(typeof findings)[0]} */ f) =>
				f.suggestion ? ` → ${f.suggestion}` : '';
			if (group.length <= 3)
				return group.map(
					(f) => `Zeile ${f.line ?? '?'} ${f.level} ${f.rule}: ${f.message}${tail(f)}`
				);
			const f = group[0];
			const lines = group.map((g) => g.line ?? '?');
			const shown = lines.length > 12 ? `${lines.slice(0, 12).join(', ')} …` : lines.join(', ');
			return [`${group.length} × ${f.level} ${f.rule} (Zeilen ${shown}): ${f.message}${tail(f)}`];
		});
}

/**
 * Die Agenten-Aufträge nennen CLI-Befehle. Über MCP heißen sie wie die Werkzeuge; diese Zeile
 * steht vor jedem Auftrag, der über den Server kommt.
 */
const VIA_MCP = [
	// Aus der Befehlsliste (commands.js: mcp, mcpHint, cliOnly), nach Astryx: eine Stelle, keine Abweichung.
	`Über diesen MCP-Server heißen die CLI-Befehle in diesen Texten so: ${COMMANDS.filter(
		(/** @type {any} */ c) => c.mcp
	)
		.map(
			(/** @type {any} */ c) => `\`zds ${c.name}\` → ${c.mcp}${c.mcpHint ? ` (${c.mcpHint})` : ''}`
		)
		.join(', ')}.`,
	`Nur in der CLI: ${COMMANDS.filter((/** @type {any} */ c) => c.cliOnly)
		.map((/** @type {any} */ c) => `zds ${c.name} (${c.cliOnly})`)
		.join(', ')}.`
].join(' ');

/**
 * Angaben gegen das Schema prüfen: Unbekannte Namen (etwa `set` statt `values`) und fehlende
 * Pflichtangaben sind ein Fehler. Sonst baut ein Agent still mit den Vorgaben weiter.
 * @param {Tool} tool @param {Record<string, unknown>} args
 */
function checkArguments(tool, args) {
	const schema = /** @type {{ properties?: Record<string, unknown>, required?: string[] }} */ (
		tool.inputSchema
	);
	const known = Object.keys(schema.properties ?? {});
	// Hat ein Werkzeug genau eine Text-Angabe (idea, query, element …), gilt ein anderes übliches Wort dafür
	// als dieselbe Angabe: Agenten schicken oft text statt idea, und der Umweg über die Fehlermeldung kostet
	// jedes Mal einen Aufruf.
	const strings = known.filter(
		(k) => /** @type {{ type?: string }} */ (schema.properties?.[k]).type === 'string'
	);
	if (strings.length === 1 && args[strings[0]] === undefined)
		for (const alias of ['text', 'idea', 'query', 'q', 'description', 'prompt'])
			if (!known.includes(alias) && typeof args[alias] === 'string') {
				args[strings[0]] = args[alias];
				delete args[alias];
				break;
			}
	for (const key of Object.keys(args))
		if (!known.includes(key))
			throw new api.ZdsError(
				'ERR_UNKNOWN_ARGUMENT',
				`${tool.name} kennt die Angabe "${key}" nicht (bekannt: ${known.join(', ') || 'keine'}).`,
				similar(key, known).length
					? similar(key, known)
					: known.map((name) => ({ name, reason: 'bekannte Angabe' }))
			);
	for (const key of schema.required ?? [])
		if (args[key] === undefined || args[key] === '')
			throw new api.ZdsError('ERR_NO_INPUT', `${tool.name} braucht die Angabe "${key}".`);
	// Listen als Text („search, bookmark“) annehmen: Agenten schicken sie oft so, und sonst bricht das
	// Werkzeug mit einem internen Fehler ab statt zu antworten.
	for (const [key, prop] of Object.entries(schema.properties ?? {}))
		if (/** @type {{ type?: string }} */ (prop).type === 'array' && typeof args[key] === 'string')
			args[key] = args[key].split(/[\s,]+/).filter(Boolean);
}

/**
 * Anzeigenamen (MCP title, nach Astryx): Clients zeigen sie bei Erlaubnis-Abfragen und im Verlauf statt
 * des technischen Namens.
 */
export const TITLES = /** @type {Record<string, string>} */ ({
	zds_list: 'ZDS: Alle Bausteine auflisten',
	zds_suggest: 'ZDS: Passenden Baustein vorschlagen',
	zds_tokens: 'ZDS: Design-Tokens nachschlagen',
	zds_search: 'ZDS: Bausteine suchen',
	zds_component: 'ZDS: Komponente nachschlagen',
	zds_render: 'ZDS: Markup erzeugen',
	zds_docs: 'ZDS: Leitfaden lesen',
	zds_icon: 'ZDS: Icon nachschlagen',
	zds_build: 'ZDS: Seite planen',
	zds_template: 'ZDS: Vorlage holen',
	zds_guide: 'ZDS: Anleitung lesen',
	zds_manifest: 'ZDS: Befehle und Fehlercodes',
	zds_check: 'ZDS: Seite prüfen',
	zds_usage: 'ZDS: Benutzt und erfunden zählen',
	zds_inspect: 'ZDS: Seite im Browser ansehen',
	zds_imagine: 'ZDS: Entwurf für ein fehlendes Element',
	zds_gap: 'ZDS: Lücke melden',
	zds_preview: 'ZDS: Vorschau im Chat'
});

/** Fast alle Werkzeuge lesen nur. render und template schreiben mit file eine .html-Datei im Projekt. */
const ANNOTATIONS = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
const WRITES = new Set(['zds_render', 'zds_template']);
const WRITE_ANNOTATIONS = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };

/**
 * Anleitung, die jeder Assistent beim Verbinden bekommt (Stufe 1): Ablauf in Werkzeugnamen, die
 * Regeln, die nie fehlen dürfen, und das Kurzverzeichnis (immer im Blick, wie Vercels Messung
 * empfiehlt). Der Kern der Anleitung steht in zds_guide und zds://guide, Einzelheiten in
 * zds_component, zds_tokens, zds_template und zds_docs.
 */
function instructions() {
	return [
		`ZEIT-Designsystem (${PACKAGE.name} ${PACKAGE.version}). Nichts erfinden: nur Komponenten, Eigenschaften, Werte und Tokens aus diesem Server.`,
		'Nur zeigen (Vorschau, Entwurf, Fassungen): zds_template mit plan true lesen, dann zds_preview mit template und fill (nur Texte, den Plan nicht abschreiben). Ohne zds_build, zds_render, zds_check, zds_inspect, außer für eine Datei oder wenn keine Vorlage passt.',
		'Ablauf für eine Datei: 1. Ganze Seite: zuerst zds_build, Plan in wenigen Zeilen nennen, bei Lücken fragen (sonst selbst entscheiden, mit Alternativen im Bericht). 2. Vorlage am günstigsten als Bauplan: zds_template mit plan true, darin Texte und Werte ändern, dann zds_render mit plan, document true, title und file "page.html" (schreibt die Seite, statt sie zu schicken); nur Inhalte tauschen. 3. Weitere Elemente: zds_suggest (Zweck beschreiben), dann zds_component (detail "brief"). 4. Markup nur aus zds_render. 5. Pflicht vor der Abgabe: zds_check (Fehler beheben), dann zds_inspect (320, 768 und 1280 px, beide Bilder ansehen); bei Dateien beide mit file. 6. Selbstkontrolle, dann Bericht.',
		'Bestehende Seite ändern: Aufbau und Komponenten behalten, nur das Verlangte ändern. Passt nichts: nicht nachbauen, Lücke nennen und fragen; zds_gap und zds_imagine nur auf Wunsch der Person. Komponenten nie per eigenem CSS umgestalten; eigenes CSS nur zum Platzieren und nur mit Tokens (zds_tokens).',
		'Selbstkontrolle: die Datei noch einmal ganz lesen; style-Attribute, feste Werte, eigene Layout-Hüllen, nachgebaute Elemente und erfundene z-Klassen durch Komponenten und Tokens ersetzen; dann zds_check und zds_inspect noch einmal.',
		'Bericht: geprüft, ungeprüft, Lücken, Entwürfe. Was nicht ausgeführt oder angesehen wurde, heißt „ungeprüft“. Ganze Anleitung: zds_guide (Resource zds://guide). Arbeitsaufträge: Prompts zds-bauen, zds-vorschlagen, zds-pruefen.',
		VIA_MCP,
		...(docsOnly
			? [
					'Dieser Server ist gemeinsam und nur zum Lesen: zds_inspect fehlt. Die Seite selbst im Browser bei 320, 768 und 1280 px ansehen oder lokal mit npx zds mcp prüfen.'
				]
			: []),
		'',
		// Nur die Namen (Entscheidung 30.11.2026: Verzeichnis ausgelagert). Den Zweck je Baustein liefern
		// zds_search, zds_suggest und zds_guide mit detail "full".
		`Komponenten: ${api
			.listComponents()
			.filter((c) => c.status !== 'test')
			.map((c) => c.slug)
			.join(', ')}`,
		`Seiten-Vorlagen: ${api
			.listTemplates({ kind: 'page' })
			.map((t) => t.name)
			.join(', ')}`,
		`Blocks: ${api
			.listTemplates({ kind: 'block' })
			.map((t) => t.name)
			.join(', ')}`
	].join('\n');
}

/** Resources: lange Texte, die ein Assistent bei Bedarf liest. */
function resources() {
	return [
		{
			uri: 'zds://guide',
			name: 'Anleitung für Assistenten',
			mimeType: 'text/markdown',
			text: () => `${VIA_MCP}\n\n${api.guide({ run: 'npx --no-install zds' })}`
		},
		{
			uri: 'zds://reference',
			name: 'Nachschlagen: alle Regeln mit Ausnahmen, Verwechslungen, Verzeichnisse',
			mimeType: 'text/markdown',
			text: () => readFileSync(new URL('../../dist/reference.md', import.meta.url), 'utf8')
		},
		{
			uri: 'zds://icons-sprite',
			name: 'Icon-Sprite (einmal an den Anfang von <body>)',
			mimeType: 'image/svg+xml',
			text: () => api.iconSprite()
		},
		{
			uri: 'zds://index',
			name: 'Kurzverzeichnis aller Bausteine',
			mimeType: 'text/markdown',
			text: () => api.index({ run: 'npx --no-install zds' })
		},
		PREVIEW_RESOURCE,
		...api.agents({ run: 'zds' }).map((a) => ({
			uri: `zds://agents/${a.name}`,
			name: a.title,
			mimeType: 'text/markdown',
			text: () => `${VIA_MCP}\n\n${a.body}`
		}))
	];
}

/** Prompts: fertige Arbeitsaufträge. Die Agenten-Aufträge sind dieselben wie in `zds agents`. */
function prompts() {
	const agents = api.agents({ run: 'zds' });
	const pick = (/** @type {string} */ name) =>
		`${VIA_MCP}\n\n${agents.find((a) => a.name === name)?.body ?? ''}`;
	return [
		{
			name: 'zds-bauen',
			description: 'Layout oder Seite nach den Regeln des Designsystems bauen, nichts erfinden.',
			arguments: [{ name: 'auftrag', description: 'Was gebaut werden soll', required: true }],
			text: (/** @type {Record<string, string>} */ a) =>
				`Auftrag: ${a.auftrag}\n\nBau nur mit Bausteinen aus diesem Server. Ablauf: bei einer ganzen Seite zuerst zds_build und zds_template, je Element zds_suggest, dann zds_component (detail "brief"), Markup nur aus zds_render, eigenes CSS nur zum Platzieren und nur mit Tokens aus zds_tokens. Passt nichts, nenn die Lücke (zds_gap) und frag nach, statt nachzubauen. Am Ende zds_check und zds_inspect (Bilder ansehen), dann ein ehrlicher Bericht: geprüft / ungeprüft. Grenze: höchstens drei Runden Prüfen und Nachbessern; bleiben die Befunde gleich, aufhören und berichten, statt weiter zu raten. Vor der Abgabe die Datei noch einmal ganz lesen und nachbessern. Der Kern der Anleitung steht in der Resource zds://guide, alle Regeln in zds://reference.`
		},
		{
			name: 'zds-vorschlagen',
			description:
				'Entwurf, Wireframe oder Aufgabe in Vorschläge aus dem Designsystem übersetzen. Schlägt nur vor und fragt.',
			arguments: [
				{
					name: 'entwurf',
					description: 'Beschreibung, Link oder Elemente des Entwurfs',
					required: true
				}
			],
			text: (/** @type {Record<string, string>} */ a) =>
				`${pick('zds-co-designer')}\n\n---\n\nEntwurf: ${a.entwurf ?? ''}`
		},
		{
			name: 'zds-pruefen',
			description:
				'Gebautes gegen das Designsystem prüfen (Kontroll-Agent). Ändert nichts, berichtet.',
			arguments: [
				{ name: 'dateien', description: 'Welche Dateien oder welches Markup', required: true }
			],
			text: (/** @type {Record<string, string>} */ a) =>
				`${pick('zds-pruefer')}\n\n---\n\nZu prüfen: ${a.dateien ?? ''}`
		}
	];
}

/** Protokollversionen, die dieser Server spricht; die neueste ist die Vorgabe. */
const PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

/**
 * Eine JSON-RPC-Nachricht beantworten. Pur und ohne I/O, damit testbar.
 * @param {any} msg
 * @returns {object | null} Antwort, oder null bei Notifications
 */
export function handle(msg) {
	const reply = (/** @type {object} */ result) => ({ jsonrpc: '2.0', id: msg.id, result });
	const error = (/** @type {number} */ code, /** @type {string} */ message) => ({
		jsonrpc: '2.0',
		id: msg.id ?? null,
		error: { code, message }
	});
	if (msg?.jsonrpc !== '2.0' || typeof msg.method !== 'string')
		return error(-32600, 'Invalid Request');
	if (msg.id === undefined) return null;
	switch (msg.method) {
		case 'initialize':
			return reply({
				protocolVersion: PROTOCOLS.includes(msg.params?.protocolVersion)
					? msg.params.protocolVersion
					: PROTOCOLS[0],
				// io.modelcontextprotocol/ui: zds_preview bringt eine Oberfläche mit (MCP Apps)
				capabilities: {
					tools: {},
					resources: {},
					prompts: {},
					extensions: { 'io.modelcontextprotocol/ui': {} }
				},
				serverInfo: { name: 'zds', version: PACKAGE.version },
				instructions: instructions()
			});
		case 'ping':
			return reply({});
		case 'tools/list':
			return reply({
				tools: offered().map(({ name, description, inputSchema, _meta }) => ({
					name,
					title: TITLES[name] ?? name,
					description,
					inputSchema: { ...inputSchema, additionalProperties: false },
					annotations: WRITES.has(name) ? WRITE_ANNOTATIONS : ANNOTATIONS,
					// Oberfläche: neuer Schlüssel ui.resourceUri und der ältere flache ui/resourceUri (wie das ext-apps-SDK)
					...(_meta?.ui?.resourceUri
						? { _meta: { ..._meta, 'ui/resourceUri': _meta.ui.resourceUri } }
						: {})
				}))
			});
		case 'resources/list':
			return reply({
				resources: resources().map(({ uri, name, mimeType }) => ({ uri, name, mimeType }))
			});
		case 'resources/templates/list':
			return reply({ resourceTemplates: [] });
		case 'resources/read': {
			const res = resources().find((x) => x.uri === msg.params?.uri);
			if (!res) return error(-32602, `Unbekannte Resource: ${msg.params?.uri}`);
			return reply({
				contents: [
					{
						uri: res.uri,
						mimeType: res.mimeType,
						text: res.text(),
						...(res._meta ? { _meta: res._meta } : {})
					}
				]
			});
		}
		case 'prompts/list':
			return reply({
				prompts: prompts().map(({ name, description, arguments: args }) => ({
					name,
					description,
					arguments: args
				}))
			});
		case 'prompts/get': {
			const p = prompts().find((x) => x.name === msg.params?.name);
			if (!p) return error(-32602, `Unbekannter Prompt: ${msg.params?.name}`);
			const given = msg.params?.arguments ?? {};
			const missing = p.arguments.filter((a) => a.required && !String(given[a.name] ?? '').trim());
			if (missing.length)
				return error(-32602, `Angabe fehlt: ${missing.map((a) => a.name).join(', ')}`);
			return reply({
				description: p.description,
				messages: [
					{ role: 'user', content: { type: 'text', text: p.text(msg.params?.arguments ?? {}) } }
				]
			});
		}
		case 'tools/call': {
			const tool = offered().find((t) => t.name === msg.params?.name);
			if (!tool)
				return error(
					-32602,
					docsOnly && LOCAL_ONLY.has(msg.params?.name)
						? `${msg.params?.name} gibt es auf diesem gemeinsamen Server nicht (nur lesen). Lokal: npx zds mcp.`
						: `Unbekanntes Tool: ${msg.params?.name}`
				);
			try {
				const args = msg.params?.arguments ?? {};
				checkArguments(tool, args);
				return toolReply(reply, tool, args, tool.run(args));
			} catch (err) {
				return toolError(reply, err);
			}
		}
		default:
			return error(-32601, `Method not found: ${msg.method}`);
	}
}

/**
 * Ergebnis eines Werkzeugs als MCP-Antwort.
 * @param {(result: object) => object} reply @param {Tool} tool @param {any} args
 * @param {ReturnType<Tool['run']>} result
 */
function toolReply(reply, tool, args, { text, data, images = [], notes = [] }) {
	const media = [
		...images.map((png) => ({ type: 'image', data: png, mimeType: 'image/png' })),
		...notes.map((note) => ({ type: 'text', text: note }))
	];
	// Antwortform (Runde 22, Entscheidung Sören 29.11.): Vorgabe json, Datenwerkzeuge antworten mit
	// knappem JSON (lean.js), Markup und Leitfäden als Text. Gleiche Qualität, je Aufruf rund ein Drittel
	// kleiner. ZDS_MCP_FORMAT=markdown schickt nur den Text, =full wie bis 29.11. Text und alle Daten.
	const format = process.env.ZDS_MCP_FORMAT ?? 'json';
	// Werkzeuge mit Oberfläche (zds_preview): Die App liest structuredContent, das Modell den Text.
	if (/** @type {any} */ (tool)._meta?.ui)
		return reply({
			content: [{ type: 'text', text }, ...media],
			structuredContent: { ...data, zdsVersion: PACKAGE.version }
		});
	if (format !== 'full')
		return reply({
			content: [
				{ type: 'text', text: (format !== 'markdown' && leanJson(tool.name, data, args)) || text },
				...media
			]
		});
	// Version in jedem Ergebnis: Agenten sehen, gegen welchen Stand sie gearbeitet haben.
	return reply({
		content: [{ type: 'text', text }, ...media],
		structuredContent: { ...data, zdsVersion: PACKAGE.version }
	});
}

/** Fehler eines Werkzeugs als MCP-Antwort. @param {(result: object) => object} reply @param {unknown} err */
function toolError(reply, err) {
	const e = err instanceof api.ZdsError ? err : new api.ZdsError('ERR_INTERNAL', String(err));
	return reply({
		isError: true,
		content: [
			{
				type: 'text',
				text: `${e.code}: ${e.message}${e.suggestions.length ? ` Meinten Sie: ${e.suggestions.map((s) => s.name).join(', ')}?` : ''}`
			}
		],
		structuredContent: { error: e.message, code: e.code, suggestions: e.suggestions }
	});
}

/**
 * Nur-Lesen-Modus für einen gemeinsamen Server (nach Astryx --docs-only): ohne Werkzeuge, die auf dem
 * Rechner etwas starten oder Dateien lesen. Heute ist das zds_inspect (startet Chrome); zds_gap zählt
 * dann keine Liste im Arbeitsordner.
 */
const LOCAL_ONLY = new Set(['zds_inspect']);
let docsOnly = false;
/** @param {boolean} on */
export function setDocsOnly(on) {
	docsOnly = Boolean(on);
}
/** Werkzeuge, die dieser Server gerade anbietet. */
const offered = () => TOOLS.filter((t) => !docsOnly || !LOCAL_ONLY.has(t.name));

/** Laufende lange Aufrufe je Anfrage-id, damit notifications/cancelled sie abbrechen kann. */
const running = new Map();

/**
 * Wie handle, aber lange Werkzeuge (runAsync, heute zds_inspect) laufen nebenher und lassen sich mit
 * notifications/cancelled abbrechen (nach Astryx). Alle anderen Nachrichten beantwortet handle sofort.
 * @param {any} msg
 * @returns {Promise<object | null>}
 */
export async function handleAsync(msg) {
	if (msg?.method === 'notifications/cancelled') {
		running.get(msg.params?.requestId)?.abort();
		return null;
	}
	const tool =
		msg?.method === 'tools/call' && msg.id !== undefined
			? offered().find((t) => t.name === msg.params?.name)
			: undefined;
	if (!tool?.runAsync) return handle(msg);
	const reply = (/** @type {object} */ result) => ({ jsonrpc: '2.0', id: msg.id, result });
	const controller = new AbortController();
	running.set(msg.id, controller);
	try {
		const args = msg.params?.arguments ?? {};
		checkArguments(tool, args);
		const result = await tool.runAsync(args, controller.signal);
		return toolReply(reply, tool, args, result);
	} catch (err) {
		// Abgebrochen: Nach MCP bekommt eine abgebrochene Anfrage keine Antwort.
		if (controller.signal.aborted) return null;
		return toolError(reply, err);
	} finally {
		running.delete(msg.id);
	}
}

export function start() {
	const rl = createInterface({ input: process.stdin });
	rl.on('line', (line) => {
		if (!line.trim()) return;
		let msg;
		try {
			msg = JSON.parse(line);
		} catch {
			process.stdout.write(
				`${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })}\n`
			);
			return;
		}
		// Nebenher: Eine lange Ansicht (zds_inspect) hält andere Antworten nicht auf.
		handleAsync(msg).then((res) => {
			if (res) process.stdout.write(`${JSON.stringify(res)}\n`);
		});
	});
}

/**
 * Derselbe Server über HTTP („Streamable HTTP“, ohne Sitzungen): eine JSON-RPC-Nachricht je
 * POST auf /mcp, die Antwort als JSON. Damit können sich Assistenten verbinden, die keine
 * Befehle auf dem Rechner ausführen (Langdock, Claude im Chat) — sobald der Dienst irgendwo
 * erreichbar läuft.
 *
 * Prototyp: Er lauscht nur auf dem eigenen Rechner und hat keine Anmeldung. Vor einem Betrieb
 * im Netz braucht er Zugangsschutz (Anmeldung oder Schlüssel) — siehe ÜBERGABE.md.
 *
 * @param {{ port?: number, host?: string, allowedOrigins?: string[] }} [opts]
 *   allowedOrigins: Herkünfte, die aus einem Browser heraus zugreifen dürfen. Anfragen ohne
 *   Origin (Server zu Server, curl) sind immer erlaubt.
 */
export function startHttp({
	port = 5340,
	host = '127.0.0.1',
	allowedOrigins = [],
	docsOnly: readOnly = false
} = {}) {
	setDocsOnly(readOnly);
	const MAX_BODY = 1_000_000;
	/** @param {import('node:http').ServerResponse} res @param {number} status @param {unknown} [body] @param {Record<string, string>} [headers] */
	const send = (res, status, body, headers = {}) => {
		const text = body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body);
		res.writeHead(status, {
			'content-type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json',
			...headers
		});
		res.end(text);
	};
	const rpcError = (/** @type {number} */ code, /** @type {string} */ message) => ({
		jsonrpc: '2.0',
		id: null,
		error: { code, message }
	});

	const server = createServer((req, res) => {
		const path = (req.url ?? '/').split('?')[0];
		if (path === '/' && req.method === 'GET')
			return send(res, 200, `ZDS ${PACKAGE.version} — MCP über HTTP: POST /mcp\n`);
		if (path !== '/mcp')
			return send(res, 404, 'Nicht gefunden. Der MCP-Zugang liegt unter /mcp.\n');

		// Schutz vor fremden Webseiten, die den lokalen Dienst aus dem Browser ansprechen wollen.
		const origin = req.headers.origin;
		if (
			origin &&
			!/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin) &&
			!allowedOrigins.includes(origin)
		)
			return send(res, 403, rpcError(-32000, 'Herkunft nicht erlaubt.'));
		// Es gibt keinen Ereignis-Strom vom Server: nur POST.
		if (req.method !== 'POST')
			return send(res, 405, rpcError(-32000, 'Nur POST.'), { allow: 'POST' });

		let size = 0;
		/** @type {Buffer[]} */
		const chunks = [];
		req.on('data', (chunk) => {
			size += chunk.length;
			if (size > MAX_BODY) {
				send(res, 413, rpcError(-32000, 'Nachricht zu groß.'));
				req.destroy();
				return;
			}
			chunks.push(chunk);
		});
		req.on('end', async () => {
			if (res.writableEnded) return;
			let msg;
			try {
				msg = JSON.parse(Buffer.concat(chunks).toString('utf8'));
			} catch {
				return send(res, 400, rpcError(-32700, 'Parse error'));
			}
			const replies = (
				await Promise.all((Array.isArray(msg) ? msg : [msg]).map(handleAsync))
			).filter(Boolean);
			// Nur Benachrichtigungen: angenommen, nichts zu antworten.
			if (!replies.length) return send(res, 202);
			send(res, 200, Array.isArray(msg) ? replies : replies[0]);
		});
	});
	server.listen(port, host);
	return server;
}
