// @ts-check
/**
 * Beschreibung der CLI als Daten. Die CLI liest daraus ihre Hilfe, `zds manifest`
 * gibt sie unverändert aus — Agenten lesen dieselbe Spezifikation, nach der die
 * CLI arbeitet, statt `--help` zu parsen.
 */

/**
 * Detailstufen der Komponenten-Doku, je eine Frage: brief „Passt sie, was lässt sich
 * einstellen?“, compact „Wie baue ich sie richtig ein?“, full „Wie ist sie gebaut, woher kommt
 * sie?“. compact ist überall die Vorgabe: CLI, MCP, Markdown-Dateien und Website.
 */
export const DETAILS = /** @type {const} */ (['brief', 'compact', 'full']);
export const DEFAULT_DETAIL = 'compact';

export const GLOBAL_OPTIONS = [
	{
		flag: '--json',
		type: 'boolean',
		default: false,
		description: 'Ausgabe als { type, data } bzw. { error, code, suggestions }.'
	},
	{
		flag: '--detail',
		type: 'string',
		choices: [...DETAILS],
		default: DEFAULT_DETAIL,
		description:
			'Umfang der Komponenten-Doku: brief (passt sie?), compact (richtig einbauen), full (dazu Tokens, Anatomie, Herkunft).'
	},
	{
		flag: '--help',
		type: 'boolean',
		default: false,
		description: 'Hilfe zum Befehl: Zweck, Schalter, Beispiele (auch -h).'
	}
];

/** Teile, die init einrichtet und doctor prüft (für --skip). */
export const SETUP_PARTS = ['index', 'skill', 'hook', 'agents', 'mcp'];

/**
 * Je Befehl gelten nur seine eigenen Schalter und die globalen; die CLI prüft das gegen diese Liste.
 * `choices` nennt erlaubte Werte (bei `list: true` je Eintrag einer Komma-Liste), auch für Angaben
 * ohne Schalter (`action`).
 */
export const COMMANDS = [
	{
		name: 'list',
		mcp: 'zds_list',
		summary: 'Alle Komponenten auflisten.',
		args: [],
		options: [],
		responseType: 'component-list',
		examples: ['zds list --json']
	},
	{
		name: 'search',
		mcp: 'zds_search',
		summary: 'Komponenten und Templates nach Stichwort durchsuchen, nach Relevanz sortiert.',
		args: [{ name: 'query', required: true }],
		options: [{ flag: '--limit', type: 'number', default: 10 }],
		responseType: 'search-results',
		examples: ['zds search aufklapper', 'zds search primary --json']
	},
	{
		name: 'suggest',
		mcp: 'zds_suggest',
		summary:
			'Vorauswahl für ein beschriebenes Element: passende Komponenten und Vorlagen aus dem Katalog, mit Begründung und Sicherheit. Grundlage des Vorschlags-Agenten.',
		args: [
			{
				name: 'text',
				required: true,
				description: 'Zweck des Elements, z. B. "Meldung nach dem Speichern"'
			}
		],
		options: [{ flag: '--limit', type: 'number', default: 3 }],
		responseType: 'suggestion',
		examples: [
			'zds suggest "Meldung nach dem Speichern"',
			'zds suggest "Fragen und Antworten aufklappen" --json'
		]
	},
	{
		name: 'inspect',
		mcp: 'zds_inspect',
		mcpHint: 'Bilder kommen mit',
		summary:
			'Seite ansehen: öffnet eine HTML-Datei in Chrome bei 320, 768 und 1280 px und die breiteste zusätzlich im Dunkelmodus, meldet seitlichen Überlauf mit den Elementen, die ihn verursachen, dunkel kaum lesbaren Text (Kontrast unter 3:1) und schreibt Bildschirmfotos. Ergänzt check um das, was nur im Browser sichtbar ist.',
		args: [{ name: 'file', required: true, description: 'HTML-Datei der Seite' }],
		options: [
			{
				flag: '--widths',
				type: 'string',
				default: '320,768,1280',
				description: 'Breiten in px, mit Komma'
			},
			{
				flag: '--dark',
				type: 'string',
				default: 'wide',
				choices: ['wide', 'all', 'off'],
				description:
					'Dunkelmodus (prefers-color-scheme: dark): wide nur die breiteste Ansicht, all jede Breite, off keine. Bild ansicht-<breite>-dunkel.png, dazu Kontrast von Text gegen seine Fläche'
			},
			{
				flag: '--out',
				type: 'string',
				description: 'Ordner für die Bilder; Vorgabe .zds/inspect/<datei>/ neben der Seite'
			}
		],
		responseType: 'inspect-result',
		examples: [
			'zds inspect seite.html',
			'zds inspect seite.html --dark all',
			'zds inspect seite.html --widths 375,1280 --json'
		]
	},
	{
		name: 'tokens',
		mcp: 'zds_tokens',
		summary:
			'Design-Tokens mit Ebene (rolle oder palette) und Zweck (Text, Fläche, Linie, Abstand …), hell und dunkel. Rollen zuerst nehmen.',
		args: [{ name: 'query', required: false }],
		options: [
			{ flag: '--purpose', type: 'string', description: 'nur ein Zweck, z. B. Text' },
			{
				flag: '--contract',
				type: 'boolean',
				description: 'Theme-Vertrag: was ein Entwurf nutzen darf, wofür, Stufen und Lücken'
			}
		],
		responseType: 'tokens',
		// Weitere Antworttypen desselben Befehls (je nach Schalter); der Test cli-contract hält die Liste vollständig.
		responseTypes: ['theme-contract'],
		examples: [
			'zds tokens',
			'zds tokens --purpose Abstand',
			'zds tokens --contract',
			'zds tokens text --json'
		]
	},
	{
		name: 'component',
		mcp: 'zds_component',
		mcpHint: 'detail "brief" statt --detail brief',
		summary: 'Doku einer Komponente: Einbinden, Eigenschaften, Beispiele, Regeln, Zustände, A11y.',
		args: [{ name: 'slug', required: true }],
		options: [
			{
				flag: '--props',
				type: 'boolean',
				description:
					'Nur die Eigenschaften mit erlaubten Werten, je eine Zeile: für values im Bauplan. Mehrere Slugs möglich'
			},
			{
				flag: '--behavior',
				type: 'boolean',
				description:
					'Nur die Bedienung: was Klick und Tasten bewirken, was nur zeit.de kann, was fehlt. Mehrere Slugs möglich'
			}
		],
		responseType: 'component',
		// Weitere Antworttypen desselben Befehls (je nach Schalter); der Test cli-contract hält die Liste vollständig.
		responseTypes: ['component-props', 'component-behavior'],
		examples: [
			'zds component button',
			'zds component accordion --detail brief --json',
			'zds component accordion carousel --behavior'
		]
	},
	{
		name: 'render',
		mcp: 'zds_render',
		mcpHint: 'Eigenschaften in values statt --set; children statt --inner; plan statt --from-plan',
		summary: 'Fertiges Markup mit gesetzten Eigenschaften (und optional einem Zustand).',
		args: [{ name: 'slug', required: true }],
		options: [
			{
				flag: '--set',
				type: 'string',
				repeatable: true,
				description: 'key=value, mehrfach möglich'
			},
			{ flag: '--state', type: 'string', description: 'Zustand, z. B. disabled oder open' },
			{
				flag: '--inner',
				type: 'string',
				description:
					'Inhalt für einen Behälter (page, section, grid, stack, carousel): Datei mit Markup, oder - für stdin'
			},
			{
				flag: '--slot',
				type: 'string',
				description: 'Stelle für --inner, Vorgabe Inhalt (page hat dazu Kopf und Fuß)'
			},
			{
				flag: '--document',
				type: 'boolean',
				description:
					'Als ganze Seite mit <head> und Icon-Sprite ausgeben (Seitentitel mit --title), z. B. für page mit --inner'
			},
			{
				flag: '--title',
				type: 'string',
				description: 'Mit --document: Text für <title>, sonst bleibt der Platzhalter [Seitentitel]'
			},
			{
				flag: '--into',
				type: 'string',
				description:
					'Bestehende Seite ändern: den Baustein in diese HTML-Datei setzen, an der Stelle aus --after, --before oder --replace. Der Rest der Datei bleibt unverändert.'
			},
			{
				flag: '--after',
				type: 'string',
				description: 'Nur mit --into: nach dem ersten Element, das dieser CSS-Selektor trifft'
			},
			{
				flag: '--before',
				type: 'string',
				description: 'Nur mit --into: vor dem ersten Element, das dieser CSS-Selektor trifft'
			},
			{
				flag: '--replace',
				type: 'string',
				description: 'Nur mit --into: an Stelle des ersten Elements, das dieser CSS-Selektor trifft'
			},
			{
				flag: '--no-wrap',
				type: 'boolean',
				description: 'Nur mit --into: direkt in <main> keinen Abschnitt um den Baustein legen'
			},
			{
				flag: '--from-plan',
				type: 'string',
				description:
					'Statt einer Komponente einen Bauplan bauen (Datei aus zds template --plan, oder - für stdin)'
			},
			{
				flag: '--out',
				type: 'string',
				description:
					'In diese Datei schreiben statt auf stdout (meldet „Geschrieben: …“ auf stderr)'
			}
		],
		responseType: 'markup',
		// Weitere Antworttypen desselben Befehls (je nach Schalter); der Test cli-contract hält die Liste vollständig.
		responseTypes: ['inserted'],
		examples: [
			'zds render button --set variant=primary --set label="Abo abschließen"',
			'zds render teaser --set layout=poster | zds render carousel --set label="Neue Videos" --inner -',
			'zds render --from-plan plan.json --document --title Politik --out seite.html'
		]
	},
	{
		name: 'preview',
		// Im Terminal öffnet sich der Browser, im Chat zeigt zds_preview die App (MCP Apps)
		mcp: 'zds_preview',
		summary:
			'Vorschau im Browser: eine oder mehrere Komponenten auf einer Bühne zeigen, hell und dunkel, voll und in Handybreite.',
		args: [{ name: 'slug', required: false }],
		options: [
			{
				flag: '--set',
				type: 'string',
				repeatable: true,
				description: 'key=value, mehrfach möglich'
			},
			{ flag: '--state', type: 'string', description: 'Zustand, z. B. disabled oder open' },
			{
				flag: '--and',
				type: 'string',
				repeatable: true,
				description: 'weitere Komponente daneben, z. B. --and "button label=Abbrechen"'
			},
			{
				flag: '--html',
				type: 'string',
				description: 'Datei mit eigenem Markup aus ZDS-Bausteinen statt einer einzelnen Komponente'
			},
			{
				flag: '--theme',
				type: 'string',
				choices: ['light', 'dark'],
				description: 'light (Standard) oder dark'
			},
			{ flag: '--out', type: 'string', description: 'Zieldatei; ohne Angabe im Temp-Ordner' },
			{ flag: '--no-open', type: 'boolean', description: 'Datei nur schreiben, nicht öffnen' },
			{
				flag: '--no-shot',
				type: 'boolean',
				description: 'kein Bild und keine Vektorgrafik daneben schreiben (spart den Browserlauf)'
			}
		],
		responseType: 'preview',
		examples: [
			'zds preview button --set variant=primary --set label=Speichern --and "button label=Abbrechen"',
			'zds preview accordion --state open --theme dark',
			'zds preview --html entwurf.html'
		]
	},
	{
		name: 'docs',
		mcp: 'zds_docs',
		summary: 'Leitfäden der Redaktion lesen (z. B. Accessibility Basics). Ohne Thema: Liste.',
		args: [{ name: 'slug', required: false }],
		options: [
			{
				flag: '--list',
				type: 'boolean',
				description: 'Alle Leitfäden mit Titel statt eines einzelnen'
			}
		],
		responseType: 'doc',
		// Weitere Antworttypen desselben Befehls (je nach Schalter); der Test cli-contract hält die Liste vollständig.
		responseTypes: ['doc-list'],
		examples: ['zds docs --list', 'zds docs a11y-basics']
	},
	{
		name: 'icon',
		mcp: 'zds_icon',
		summary: 'Icon-Markup wie auf zeit.de (Sprite) oder die SVG-Datei. Ohne Namen: Liste.',
		args: [{ name: 'name', required: false }],
		options: [
			{ flag: '--group', type: 'string', description: 'z. B. core/24 oder games/120' },
			{
				flag: '--label',
				type: 'string',
				description: 'Bedeutungstragend: role="img" mit aria-label'
			},
			{ flag: '--svg', type: 'boolean', description: 'Die SVG-Datei statt des Sprite-Markups' },
			{
				flag: '--sprite',
				type: 'string',
				description: 'Sprite nur mit diesen Icons, z. B. bookmark,comment'
			},
			{
				flag: '--list',
				type: 'boolean',
				description: 'Alle Icons mit Namen und Gruppe statt eines einzelnen'
			}
		],
		responseType: 'icon',
		// Weitere Antworttypen desselben Befehls (je nach Schalter); der Test cli-contract hält die Liste vollständig.
		responseTypes: ['icon-list', 'icon-sprite'],
		examples: [
			'zds icon --list --group core/18',
			'zds icon bookmark',
			'zds icon close --label Schließen',
			'zds icon sudoku --group games/120 --svg'
		]
	},
	{
		name: 'build',
		mcp: 'zds_build',
		summary:
			'Bausatz für eine Seite: ein Startpunkt (Seiten-Vorlage oder Seitenrahmen), bis zu zwei Alternativen, das Gerüst (der Vorlage oder, ohne passende Vorlage, ein Vorschlag aus den Teilen), passende Blocks und Komponenten, je Teil der Idee das Ergebnis, wo er hingehört, und die Lücken. Ohne Idee: Ablauf und Regeln.',
		args: [
			{
				name: 'idea',
				required: false,
				description: 'Was gebaut werden soll; Teile mit Komma oder Zeilen'
			}
		],
		options: [
			{
				flag: '--plan',
				type: 'boolean',
				description:
					'Bauplan zum Bausatz als JSON: der Plan der Vorlage oder, ohne passende Vorlage, das Gerüst als Plan. Füllen und mit zds render --from-plan bauen.'
			},
			{
				flag: '--bare',
				type: 'boolean',
				description:
					'Nur mit --plan: ohne die erlaubten Werte je Baustein (allowed), nur die Liste der Bausteine'
			},
			{ flag: '--out', type: 'string', description: 'Nur mit --plan: Datei für den Bauplan' }
		],
		responseType: 'build',
		// Weitere Antworttypen desselben Befehls (je nach Schalter); der Test cli-contract hält die Liste vollständig.
		responseTypes: ['build-plan'],
		examples: [
			'zds build',
			'zds build "Abo kündigen: Grund auswählen, Anmerkung, Knopf Absenden" --plan --out plan.json',
			'zds build "Abo bestellen: Anzahl, E-Mail, AGB, Bestellen-Knopf, häufige Fragen"'
		]
	},
	{
		name: 'template',
		mcp: 'zds_template',
		summary:
			'Vorlage ausgeben: Seiten (ganzer Startpunkt) und Blocks (Kombination weniger Komponenten, z. B. Newsletter-Anmeldung). Aufbau und Abstände übernehmen, Inhalte tauschen.',
		args: [{ name: 'name', required: false }],
		options: [
			{
				flag: '--list',
				type: 'boolean',
				description:
					'Alle Vorlagen mit Art, Titel und Beschreibung (mit --type nur Seiten oder Blocks)'
			},
			{
				flag: '--type',
				type: 'string',
				choices: ['page', 'block'],
				description: 'Mit --list: nur Seiten (page) oder nur Blocks (block)'
			},
			{
				flag: '--document',
				type: 'boolean',
				description: 'als ganzes HTML-Dokument mit <head>, Skript und Icon-Sprite'
			},
			{
				flag: '--title',
				type: 'string',
				description: 'Mit --document: Text für <title>, sonst der Titel der Vorlage'
			},
			{
				flag: '--skeleton',
				type: 'boolean',
				description:
					'nur das Gerüst: je Baustein eine Zeile mit Varianten, Stellen und Zählern (höchstens etwa 35 Zeilen)'
			},
			{
				flag: '--state',
				type: 'string',
				description:
					'Zustand einer Vorlage mit Vertrag, etwa contact-form --state error (empty, error, sending, success); ohne Angabe der erste'
			},
			{
				flag: '--plan',
				type: 'boolean',
				description:
					'Bauplan als JSON statt HTML: Bausteine mit Werten, rund ein Zehntel so lang. Ändern und mit zds render --from-plan bauen.'
			},
			{
				flag: '--bare',
				type: 'boolean',
				description:
					'Nur mit --plan: ohne die erlaubten Werte je Baustein (allowed), nur die Liste der Bausteine'
			},
			{
				flag: '--repeat',
				type: 'string',
				repeatable: true,
				description:
					'Nur mit --plan: Anzahl gleicher Bausteine ändern, etwa --repeat teaser=6 (mehrfach erlaubt); teaser@2=6 meint die zweite Liste, teaser@all=6 alle'
			},
			{
				flag: '--only',
				type: 'string',
				repeatable: true,
				description:
					'Nur mit --plan: nur diese Abschnitte des Inhalts behalten, mit Komma getrennt: Nummer, Slug oder Titel (für eine kleine Seite aus einer großen Vorlage)'
			},
			{
				flag: '--into',
				type: 'string',
				description:
					'Nur mit --plan: den Block in diesen Seiten-Plan (JSON-Datei) setzen, ans Ende des Inhalts oder mit --after/--before an eine Stelle'
			},
			{
				flag: '--after',
				type: 'string',
				description:
					'Mit --into: hinter diesen Baustein im Inhalt (Slug, Titel eines Abschnitts oder Nummer)'
			},
			{
				flag: '--before',
				type: 'string',
				description: 'Mit --into: vor diesen Baustein im Inhalt (Slug, Titel oder Nummer)'
			},
			{
				flag: '--out',
				type: 'string',
				description: 'In diese Datei schreiben statt auf stdout (Plan, HTML oder Dokument)'
			}
		],
		responseType: 'template',
		// Weitere Antworttypen desselben Befehls (je nach Schalter); der Test cli-contract hält die Liste vollständig.
		responseTypes: ['template-list', 'template-plan'],
		examples: [
			'zds template --list',
			'zds template --list --type block',
			'zds template ressort --skeleton',
			'zds template ressort --plan --out plan.json',
			'zds template faq --plan --into plan.json --before pager',
			'zds template homepage --plan --only 1,ranking-accordion,Schlagzeilen',
			'zds template newsletter-form'
		]
	},
	{
		name: 'check',
		mcp: 'zds_check',
		mcpHint: 'type "css" für Stylesheets',
		summary: 'HTML gegen die ZDS-Regeln prüfen. Exit-Code 1 bei Fehlern.',
		args: [
			{ name: 'files', required: true, variadic: true, description: 'Dateien oder - für stdin' }
		],
		options: [
			{
				flag: '--hook',
				type: 'boolean',
				description:
					'Für den Hook von Claude Code: liest dessen Meldung von stdin, prüft die bearbeitete Datei, bei Befund Exit-Code 2.'
			}
		],
		responseType: 'check-result',
		examples: ['zds check src/page.html', 'cat teaser.html | zds check -']
	},
	{
		name: 'text',
		cliOnly: 'ändert eine Datei im Projekt',
		summary:
			'Bestehende Seite ändern: den Text eines Elements ersetzen (Titel, Überschrift, Beschriftung), ohne den Baustein neu zu bauen. Der Rest der Datei bleibt unverändert; der <title> zieht bei der Seitenüberschrift mit.',
		args: [{ name: 'file', required: true, description: 'HTML-Datei' }],
		options: [
			{
				flag: '--at',
				type: 'string',
				description: 'CSS-Selektor des Elements, das den Text trägt'
			},
			{ flag: '--to', type: 'string', description: 'Der neue Text' }
		],
		responseType: 'text-changed',
		examples: []
	},
	{
		name: 'usage',
		mcp: 'zds_usage',
		summary:
			'Was eine Seite benutzt und was sie erfindet, aus dem Code gezählt: Bausteine mit Teilen, einfaches HTML, Entwürfe, eigene Klassen, Lücken. Für den Bericht.',
		args: [{ name: 'file', required: true, description: 'HTML-Datei oder - für stdin' }],
		options: [],
		responseType: 'usage',
		examples: ['zds usage seite.html']
	},
	{
		name: 'add',
		cliOnly: 'schreibt Dateien ins Projekt',
		summary: 'CSS (und Verhalten) einer Komponente ins eigene Projekt kopieren.',
		args: [{ name: 'slug', required: true }],
		options: [
			{ flag: '--dir', type: 'string', default: 'zds' },
			{ flag: '--force', type: 'boolean', description: 'Vorhandene Dateien überschreiben' }
		],
		responseType: 'add-result',
		examples: ['zds add accordion --dir src/zds']
	},
	{
		name: 'new',
		cliOnly: 'legt Dateien im Paket an',
		summary:
			'Neue Komponente mit Vorlage anlegen: Definition, CSS und Redaktion (nur im Paket-Repo).',
		args: [{ name: 'slug', required: true }],
		options: [
			{ flag: '--name', type: 'string', description: 'Anzeigename, sonst aus dem Slug' },
			{ flag: '--category', type: 'string', default: 'Inhalt' }
		],
		responseType: 'new-result',
		examples: ['npm run new -- fact-box --name "Fact Box" --category Inhalt']
	},
	{
		name: 'figma',
		cliOnly: 'liest Figma über die eigene Anmeldung',
		summary:
			'Abgleich Figma ↔ Code: Properties, Ausprägungen und Zustände gegen die Momentaufnahme. Ohne Slug: Übersicht aller Komponenten.',
		args: [{ name: 'slug', required: false }],
		options: [],
		responseType: 'figma-report',
		// Weitere Antworttypen desselben Befehls (je nach Schalter); der Test cli-contract hält die Liste vollständig.
		responseTypes: ['figma-overview'],
		examples: ['zds figma', 'zds figma button', 'zds figma --json']
	},
	{
		name: 'guide',
		mcp: 'zds_guide',
		summary:
			'Anleitung für KI-Assistenten: Fragen beantworten, bauen, prüfen, berichten. Die Namen der Bausteine stehen im Kurzverzeichnis (zds index). --detail full: dazu das Verzeichnis mit Zweck je Baustein. --detail brief: kürzer, ohne Nachschlagen.',
		args: [],
		options: [],
		responseType: 'guide',
		examples: ['zds guide', 'zds guide --detail full', 'zds guide --detail brief']
	},
	{
		name: 'init',
		cliOnly: 'richtet das Projekt ein (Dateien im Projekt und im Home-Ordner)',
		summary:
			'Projekt für KI-Assistenten einrichten, in einem Schritt: Kurzverzeichnis in AGENTS.md, Skill, Hook, Agenten und MCP-Konfigurationen für Claude Code (.mcp.json), Cursor (.cursor/mcp.json) und VS Code (.vscode/mcp.json). Ergänzt vorhandene Dateien, überschreibt nichts anderes.',
		args: [],
		options: [
			{ flag: '--dry-run', type: 'boolean', description: 'nur zeigen, was geschrieben würde' },
			{
				flag: '--skip',
				type: 'string',
				choices: SETUP_PARTS,
				list: true,
				description: 'Teile weglassen, mit Komma: index, skill, hook, agents, mcp'
			},
			{
				flag: '--force',
				type: 'boolean',
				description:
					'andere Fassung des Skills und eigenen zds-Eintrag in MCP-Konfigurationen ersetzen'
			}
		],
		responseType: 'init',
		examples: ['zds init', 'zds init --dry-run', 'zds init --skip skill,hook']
	},
	{
		name: 'doctor',
		cliOnly: 'prüft Dateien im Projekt und im Home-Ordner',
		summary:
			'Zeigt für jede Stelle, die init einrichtet, ob sie aktuell ist, veraltet oder fehlt. Exit-Code 1, wenn etwas fehlt oder veraltet ist.',
		args: [],
		options: [
			{
				flag: '--skip',
				type: 'string',
				choices: SETUP_PARTS,
				list: true,
				description: 'Teile weglassen, wie bei init'
			}
		],
		responseType: 'doctor',
		examples: ['zds doctor', 'zds doctor --json']
	},
	{
		name: 'info',
		cliOnly: 'liest Dateien im Projekt und im Home-Ordner',
		summary:
			'Lage auf einen Blick für Assistenten: Fassung des Pakets, ob und wie es im Projekt eingebunden ist, wo Stylesheet, Tokens und Sprite liegen, was das Paket enthält und was eingerichtet ist. Als erster Aufruf gedacht, damit niemand raten muss.',
		args: [],
		options: [],
		responseType: 'info',
		examples: ['zds info', 'zds info --json']
	},
	{
		name: 'skill',
		cliOnly: 'schreibt eine Skill-Datei; die Anleitung gibt es als zds_guide',
		summary:
			'Skill-Datei für KI-Assistenten ausgeben; mit „install“ nach ~/.claude/skills/zds schreiben, zusammen mit guide.md (die Anleitung zum Nachlesen, falls kein Terminal da ist).',
		args: [
			{
				name: 'action',
				required: false,
				choices: ['install'],
				description: 'install: Datei schreiben statt ausgeben'
			}
		],
		options: [
			{
				flag: '--to',
				type: 'string',
				description: 'Zielordner für install (Standard: ~/.claude/skills)'
			},
			{ flag: '--force', type: 'boolean', description: 'andere Fassung überschreiben' }
		],
		responseType: 'skill',
		examples: ['zds skill', 'zds skill install', 'zds skill install --to .claude/skills']
	},
	{
		name: 'index',
		cliOnly: 'schreibt in die AGENTS.md; hier als Resource zds://index',
		summary:
			'Kurzverzeichnis für die AGENTS.md eines Projekts: alle Bausteine in je einer Zeile und die wichtigsten Regeln; mit „install“ in die Datei schreiben.',
		args: [
			{
				name: 'action',
				required: false,
				choices: ['install'],
				description: 'install: in AGENTS.md einsetzen statt ausgeben'
			}
		],
		options: [{ flag: '--to', type: 'string', description: 'Zieldatei (Standard: ./AGENTS.md)' }],
		responseType: 'index',
		examples: ['zds index', 'zds index install', 'zds index install --to docs/AGENTS.md']
	},
	{
		name: 'hook',
		cliOnly: 'richtet Claude Code ein',
		summary:
			'Prüfung nach jedem Bearbeiten für Claude Code: zeigt den Hook; mit „install“ in .claude/settings.json eintragen.',
		args: [
			{
				name: 'action',
				required: false,
				choices: ['install'],
				description: 'install: in die Einstellungen schreiben statt ausgeben'
			}
		],
		options: [
			{
				flag: '--to',
				type: 'string',
				description: 'Einstellungsdatei (Standard: ./.claude/settings.json)'
			}
		],
		responseType: 'hook',
		examples: ['zds hook', 'zds hook install']
	},
	{
		name: 'agents',
		cliOnly: 'hier als Prompts zds-vorschlagen und zds-pruefen',
		summary:
			'Mitgelieferte Agenten zeigen: Kontroll-Agent (zds-pruefer) und Vorschlags-Agent (zds-co-designer); mit „install“ nach .claude/agents/ schreiben.',
		args: [
			{
				name: 'action',
				required: false,
				choices: ['install'],
				description: 'install: Dateien schreiben statt ausgeben'
			}
		],
		options: [{ flag: '--to', type: 'string', default: '.claude/agents' }],
		responseType: 'agents',
		examples: ['zds agents', 'zds agents install']
	},
	{
		name: 'imagine',
		mcp: 'zds_imagine',
		summary:
			'Bauauftrag für ein Element, das es nicht gibt: vorhandene Kandidaten, Bausteine zum Zusammensetzen, passende Tokens und Regeln. Der Assistent baut daraus einen gekennzeichneten Entwurf (data-zds-draft), den check immer meldet. Nur auf Wunsch der Person.',
		args: [{ name: 'idee', required: true }],
		options: [],
		responseType: 'draft-brief',
		examples: ['zds imagine "Börsenticker: Kurse mit Veränderung, laufendes Band"']
	},
	{
		name: 'gap',
		mcp: 'zds_gap',
		summary:
			'Lücke festhalten: ein Element ohne passenden Baustein, mit Art, nächsten Kandidaten und einer Nachricht für #designsystem. Hängt an zds-luecken.md an (nur auf Wunsch der Person). --summary zählt die Liste.',
		args: [{ name: 'element', required: false }],
		options: [
			{ flag: '--context', type: 'string', description: 'wo und wofür' },
			{
				flag: '--category',
				type: 'string',
				description:
					'Art: component, variant, layout, tokens, accessibility oder documentation (ohne Angabe geschätzt)'
			},
			{ flag: '--page', type: 'string', description: 'Seite, auf der die Lücke auffiel' },
			{
				flag: '--reporter',
				type: 'string',
				choices: ['agent', 'person'],
				description: 'agent (Vorgabe) oder person'
			},
			{
				flag: '--summary',
				type: 'boolean',
				description: 'die Liste zählen: häufigste Lücken zuerst'
			},
			{ flag: '--to', type: 'string', default: 'zds-luecken.md' }
		],
		responseType: 'gap',
		// Weitere Antworttypen desselben Befehls (je nach Schalter); der Test cli-contract hält die Liste vollständig.
		responseTypes: ['gap-summary'],
		examples: [
			'zds gap "Karussell mit Bildern" --context "Startseite, Bildstrecke"',
			'zds gap "Auswahlfeld" --category component --page "Leserbrief"',
			'zds gap --summary'
		]
	},
	{
		name: 'canvas',
		mcp: 'zds_canvas',
		summary:
			'Fläche für Fassungen: ein Ordner, jedes Ding darin ein Unterordner mit plan.json, render.html, check.json, meta.json und comments.json. serve öffnet die Fläche im Browser (nur auf diesem Rechner): Prototypen und Elemente liegen bedienbar darauf, Kommentare heften an einer Stelle im Layout, dazu Ebenen (Raster, Abstände, Typo, Rollen), Maße und Regler aus dem Vertrag der Vorlage. Aktionen: open, serve, watch (wartet, bis ein Auftrag da ist), push, list, comment, batch, tasks, claim, ready, blocked, reply, resolve, discard, context, label, candidates, propose, accept, reject, publish, rules. Offene Kommentare gehen mit batch als fester Stapel an den Agenten; der meldet ready oder blocked, schließen (resolve) kann nur ein Mensch.',
		args: [
			{ name: 'action', required: true },
			{ name: 'id', required: false }
		],
		options: [
			{ flag: '--folder', type: 'string', default: 'zds-canvas', description: 'Ordner der Fläche' },
			{ flag: '--title', type: 'string', description: 'open: Titel der Fläche' },
			{ flag: '--goal', type: 'string', description: 'open: Auftrag der Fläche in einem Satz' },
			{ flag: '--name', type: 'string', description: 'push: Name der Fassung' },
			{ flag: '--note', type: 'string', description: 'push: ein Satz, was sie anders macht' },
			{ flag: '--template', type: 'string', description: 'push: Vorlage als Bauplan' },
			{ flag: '--state', type: 'string', description: 'push: Zustand der Vorlage' },
			{ flag: '--plan-file', type: 'string', description: 'push: Datei mit dem Bauplan (JSON)' },
			{ flag: '--parent', type: 'string', description: 'push: Vorgängerin (Stammbaum)' },
			{ flag: '--request', type: 'string', description: 'push: der Auftrag, aus dem sie entstand' },
			{ flag: '--agent', type: 'string', description: 'push, claim: wer baut' },
			{
				flag: '--at',
				type: 'string',
				description: 'comment: Plan-Pfad des Bausteins, etwa "stack > Inhalt[1] > stack"'
			},
			{
				flag: '--type',
				type: 'string',
				choices: ['regel', 'fassung', 'frage'],
				description: 'comment: regel (fürs System), fassung (Vorgabe) oder frage'
			},
			{ flag: '--text', type: 'string', description: 'comment, ready, blocked, reply: der Text' },
			{ flag: '--author', type: 'string', description: 'comment, reply: wer schreibt' },
			{ flag: '--for', type: 'string', description: 'tasks, batch: Name oder Rolle, etwa claude' },
			{ flag: '--all', type: 'boolean', description: 'tasks: auch erledigte' },
			{ flag: '--frame', type: 'string', description: 'ready, reply: die Ergebnis-Fassung' },
			{ flag: '--url', type: 'string', description: 'context: Link der Ansicht von der Fläche' },
			{ flag: '--slug', type: 'string', description: 'push: einzelner Baustein als Element' },
			{
				flag: '--set',
				type: 'string',
				repeatable: true,
				description: 'push mit --slug: Eigenschaft des Bausteins, key=value'
			},
			{ flag: '--reopen', type: 'boolean', description: 'resolve: wieder öffnen' },
			{
				flag: '--width',
				type: 'string',
				description: 'push: eigene Breite auf der Fläche, etwa 1280 für eine ganze Seite'
			},
			{
				flag: '--theme',
				type: 'string',
				description: 'label, propose, accept, reject: Thema eines Regelkandidaten'
			},
			{ flag: '--against', type: 'boolean', description: 'label: der Kommentar spricht dagegen' },
			{ flag: '--restore', type: 'boolean', description: 'discard: zurückholen' },
			{ flag: '--port', type: 'number', default: 5345, description: 'serve: Port' },
			{ flag: '--no-open', type: 'boolean', description: 'serve: Browser nicht öffnen' },
			{
				flag: '--share',
				type: 'boolean',
				description: 'serve: im lokalen Netz teilen, Link mit Schlüssel'
			},
			{
				flag: '--minutes',
				type: 'string',
				description: 'watch: wie lange höchstens warten, Vorgabe 30'
			}
		],
		responseType: 'canvas',
		examples: [
			'zds canvas open --title "Kontaktformular" --goal "Vier Zustände prüfen"',
			'zds canvas push --template contact-form --state error --name "Fehler"',
			'zds canvas comment 01-fehler --at "stack > Inhalt[1] > stack" --text "Abstand zu groß @claude"',
			'zds canvas batch',
			'zds canvas tasks --for claude'
		]
	},
	{
		name: 'board',
		mcp: 'zds_canvas_show',
		summary:
			'Fläche zeigen: im Terminal dasselbe wie zds canvas serve (öffnet sie im Browser, nur auf diesem Rechner); als MCP-Werkzeug erscheint sie direkt im Chat.',
		args: [],
		options: [
			{ flag: '--folder', type: 'string', default: 'zds-canvas', description: 'Ordner der Fläche' },
			{ flag: '--port', type: 'number', default: 5345, description: 'Port' },
			{ flag: '--no-open', type: 'boolean', description: 'Browser nicht öffnen' },
			{
				flag: '--share',
				type: 'boolean',
				description: 'im lokalen Netz teilen, Link mit Schlüssel'
			}
		],
		responseType: 'canvas',
		examples: []
	},
	{
		name: 'manifest',
		mcp: 'zds_manifest',
		summary: 'Diese Beschreibung der CLI als JSON.',
		args: [],
		options: [],
		responseType: 'manifest',
		examples: ['zds manifest --json']
	},
	{
		name: 'mcp',
		cliOnly: 'startet diesen Server',
		summary:
			'MCP-Server starten (dieselben Funktionen als Tools): über stdio, mit --http über das Netz.',
		args: [],
		options: [
			{
				flag: '--http',
				type: 'boolean',
				default: false,
				description: 'Über HTTP statt stdio (POST /mcp).'
			},
			{ flag: '--port', type: 'number', default: 5340, description: 'Port für --http.' },
			{
				flag: '--host',
				type: 'string',
				default: '127.0.0.1',
				description: 'Adresse für --http; Standard nur der eigene Rechner.'
			},
			{
				flag: '--docs-only',
				type: 'boolean',
				default: false,
				description:
					'Nur lesen, für einen gemeinsamen Server: ohne zds_inspect (startet Chrome) und ohne Lesen der Lückenliste im Arbeitsordner.'
			}
		],
		responseType: null,
		examples: ['zds mcp', 'zds mcp --http --port 5340', 'zds mcp --http --docs-only']
	}
];

export const ERROR_CODES = {
	ERR_UNKNOWN_COMMAND: 'Unbekanntes Kommando.',
	ERR_UNKNOWN_COMPONENT: 'Keine Komponente mit diesem Namen.',
	ERR_UNKNOWN_DOC: 'Kein Leitfaden mit diesem Namen.',
	ERR_UNKNOWN_ICON: 'Kein Icon mit diesem Namen.',
	ERR_UNKNOWN_TEMPLATE: 'Kein Template mit diesem Namen.',
	ERR_UNKNOWN_RECIPE: 'Kein Rezept mit diesem Namen.',
	ERR_UNKNOWN_PROP: 'Die Komponente hat diese Eigenschaft nicht.',
	ERR_INVALID_VALUE: 'Wert für eine Eigenschaft nicht erlaubt.',
	ERR_UNKNOWN_STATE: 'Die Komponente hat diesen Zustand nicht.',
	ERR_INVALID_DETAIL: 'Unbekannte Detailstufe.',
	ERR_NO_INPUT: 'Pflichtangabe fehlt.',
	ERR_UNKNOWN_ARGUMENT: 'Das MCP-Werkzeug kennt diese Angabe nicht.',
	ERR_FILE_NOT_FOUND: 'Datei oder Ordner nicht gefunden.',
	ERR_NO_SLOT: 'Das Markup hat keine Stelle für Inhalt.',
	ERR_NO_BROWSER: 'Zum Ansehen fehlt Chrome oder Chromium (Pfad über CHROME setzen).',
	ERR_NO_FIGMA: 'Die Komponente hat kein Figma-Gegenstück.',
	ERR_FILE_EXISTS: 'Datei existiert; ohne --force wird nichts überschrieben.',
	ERR_INVALID_SLUG: 'Name nicht erlaubt (Kleinbuchstaben, Ziffern, Bindestriche).',
	ERR_COMPONENT_EXISTS: 'Die Komponente gibt es schon.',
	ERR_NOT_BUILT: 'Das Paket ist noch nicht gebaut (dist/ fehlt).',
	ERR_NOT_IN_PACKAGE: 'Nur im Repo des Pakets möglich, nicht in einem installierten Paket.',
	ERR_INVALID_SETTINGS: 'Die Einstellungsdatei ist kein gültiges JSON.',
	ERR_INTERNAL: 'Unerwarteter Fehler im Paket; bitte mit dem Aufruf melden.'
};
