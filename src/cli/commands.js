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
	}
];

export const COMMANDS = [
	{
		name: 'list',
		summary: 'Alle Komponenten auflisten.',
		args: [],
		options: [],
		responseType: 'component-list',
		examples: ['zds list --json']
	},
	{
		name: 'search',
		summary: 'Komponenten und Templates nach Stichwort durchsuchen, nach Relevanz sortiert.',
		args: [{ name: 'query', required: true }],
		options: [{ flag: '--limit', type: 'number', default: 10 }],
		responseType: 'search-results',
		examples: ['zds search aufklapper', 'zds search primary --json']
	},
	{
		name: 'suggest',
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
		summary:
			'Seite ansehen: öffnet eine HTML-Datei in Chrome bei 320 und 1280 px, meldet seitlichen Überlauf mit den Elementen, die ihn verursachen, und schreibt Bildschirmfotos. Ergänzt check um das, was nur im Browser sichtbar ist.',
		args: [{ name: 'file', required: true, description: 'HTML-Datei der Seite' }],
		options: [
			{
				flag: '--widths',
				type: 'string',
				default: '320,1280',
				description: 'Breiten in px, mit Komma'
			}
		],
		responseType: 'inspect-result',
		examples: ['zds inspect seite.html', 'zds inspect seite.html --widths 320,768,1280 --json']
	},
	{
		name: 'tokens',
		summary:
			'Design-Tokens mit Ebene (rolle oder palette) und Zweck (Text, Fläche, Linie, Abstand …), hell und dunkel. Rollen zuerst nehmen.',
		args: [{ name: 'query', required: false }],
		options: [{ flag: '--purpose', type: 'string', description: 'nur ein Zweck, z. B. Text' }],
		responseType: 'tokens',
		examples: ['zds tokens', 'zds tokens --purpose Abstand', 'zds tokens text --json']
	},
	{
		name: 'component',
		summary: 'Doku einer Komponente: Einbinden, Eigenschaften, Beispiele, Regeln, Zustände, A11y.',
		args: [{ name: 'slug', required: true }],
		options: [],
		responseType: 'component',
		examples: ['zds component button', 'zds component accordion --detail brief --json']
	},
	{
		name: 'render',
		summary: 'Fertiges Markup mit gesetzten Eigenschaften (und optional einem Zustand).',
		args: [{ name: 'slug', required: true }],
		options: [
			{
				flag: '--set',
				type: 'string',
				repeatable: true,
				description: 'key=value, mehrfach möglich'
			},
			{ flag: '--state', type: 'string', description: 'Zustand, z. B. disabled oder auf' },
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
			}
		],
		responseType: 'markup',
		examples: [
			'zds render button --set variant=primary --set label="Abo abschließen"',
			'zds render teaser --set layout=poster | zds render carousel --set label="Neue Videos" --inner -'
		]
	},
	{
		name: 'preview',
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
			{ flag: '--state', type: 'string', description: 'Zustand, z. B. disabled oder auf' },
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
			{ flag: '--theme', type: 'string', description: 'light (Standard) oder dark' },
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
			'zds preview accordion --state auf --theme dark',
			'zds preview --html entwurf.html'
		]
	},
	{
		name: 'docs',
		summary: 'Leitfäden der Redaktion lesen (z. B. Accessibility Basics). Ohne Thema: Liste.',
		args: [{ name: 'slug', required: false }],
		options: [{ flag: '--list', type: 'boolean' }],
		responseType: 'doc',
		examples: ['zds docs --list', 'zds docs a11y-basics']
	},
	{
		name: 'icon',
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
			{ flag: '--list', type: 'boolean' }
		],
		responseType: 'icon',
		examples: [
			'zds icon --list --group core/18',
			'zds icon bookmark',
			'zds icon close --label Schließen',
			'zds icon sudoku --group games/120 --svg'
		]
	},
	{
		name: 'build',
		summary:
			'Bausatz für eine Seite: ein Startpunkt (Seiten-Vorlage oder Seitenrahmen), bis zu zwei Alternativen, das Gerüst (der Vorlage oder, ohne passende Vorlage, ein Vorschlag aus den Teilen), passende Blocks und Komponenten, je Teil der Idee das Ergebnis, wo er hingehört, und die Lücken. Ohne Idee: Ablauf und Regeln.',
		args: [
			{
				name: 'idea',
				required: false,
				description: 'Was gebaut werden soll; Teile mit Komma oder Zeilen'
			}
		],
		options: [],
		responseType: 'build',
		examples: [
			'zds build',
			'zds build "Abo bestellen: Anzahl, E-Mail, AGB, Bestellen-Knopf, häufige Fragen"'
		]
	},
	{
		name: 'template',
		summary:
			'Vorlage ausgeben: Seiten (ganzer Startpunkt) und Blocks (Kombination weniger Komponenten, z. B. Newsletter-Anmeldung). Aufbau und Abstände übernehmen, Inhalte tauschen.',
		args: [{ name: 'name', required: false }],
		options: [
			{ flag: '--list', type: 'boolean' },
			{ flag: '--type', type: 'string', description: 'page oder block' },
			{
				flag: '--document',
				type: 'boolean',
				description: 'als ganzes HTML-Dokument mit <head>, Skript und Icon-Sprite'
			},
			{
				flag: '--skeleton',
				type: 'boolean',
				description:
					'nur das Gerüst: je Baustein eine Zeile mit Varianten, Stellen und Zählern (höchstens etwa 35 Zeilen)'
			}
		],
		responseType: 'template',
		examples: [
			'zds template --list',
			'zds template --list --type block',
			'zds template ressort --skeleton',
			'zds template newsletter-signup'
		]
	},
	{
		name: 'check',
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
		name: 'add',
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
		summary:
			'Abgleich Figma ↔ Code: Properties, Ausprägungen und Zustände gegen die Momentaufnahme. Ohne Slug: Übersicht aller Komponenten.',
		args: [{ name: 'slug', required: false }],
		options: [],
		responseType: 'figma-report',
		examples: ['zds figma', 'zds figma button', 'zds figma --json']
	},
	{
		name: 'guide',
		summary:
			'Anleitung für KI-Assistenten: Fragen beantworten, bauen, prüfen — mit allen Komponenten und Leitfäden.',
		args: [],
		options: [],
		responseType: 'guide',
		examples: ['zds guide']
	},
	{
		name: 'skill',
		summary:
			'Skill-Datei für KI-Assistenten ausgeben; mit „install“ nach ~/.claude/skills/zds schreiben.',
		args: [
			{ name: 'action', required: false, description: 'install: Datei schreiben statt ausgeben' }
		],
		options: [
			{
				flag: '--to',
				type: 'string',
				description: 'Zielordner für install (Standard: ~/.claude/skills)'
			}
		],
		responseType: 'skill',
		examples: ['zds skill', 'zds skill install', 'zds skill install --to .claude/skills']
	},
	{
		name: 'index',
		summary:
			'Kurzverzeichnis für die AGENTS.md eines Projekts: alle Bausteine in je einer Zeile und die wichtigsten Regeln; mit „install“ in die Datei schreiben.',
		args: [
			{
				name: 'action',
				required: false,
				description: 'install: in AGENTS.md einsetzen statt ausgeben'
			}
		],
		options: [{ flag: '--to', type: 'string', description: 'Zieldatei (Standard: ./AGENTS.md)' }],
		responseType: 'index',
		examples: ['zds index', 'zds index install', 'zds index install --to docs/AGENTS.md']
	},
	{
		name: 'hook',
		summary:
			'Prüfung nach jedem Bearbeiten für Claude Code: zeigt den Hook; mit „install“ in .claude/settings.json eintragen.',
		args: [
			{
				name: 'action',
				required: false,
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
		summary:
			'Mitgelieferte Agenten zeigen: Kontroll-Agent (zds-pruefer) und Vorschlags-Agent (zds-co-designer); mit „install“ nach .claude/agents/ schreiben.',
		args: [
			{ name: 'action', required: false, description: 'install: Dateien schreiben statt ausgeben' }
		],
		options: [{ flag: '--to', type: 'string', default: '.claude/agents' }],
		responseType: 'agents',
		examples: ['zds agents', 'zds agents install']
	},
	{
		name: 'imagine',
		summary:
			'Bauauftrag für ein Element, das es nicht gibt: vorhandene Kandidaten, Bausteine zum Zusammensetzen, passende Tokens und Regeln. Der Assistent baut daraus einen gekennzeichneten Entwurf (data-zds-draft), den check immer meldet. Nur auf Wunsch der Person.',
		args: [{ name: 'idee', required: true }],
		options: [],
		responseType: 'draft-brief',
		examples: ['zds imagine "Börsenticker: Kurse mit Veränderung, laufendes Band"']
	},
	{
		name: 'gap',
		summary:
			'Lücke festhalten: ein Element ohne passenden Baustein, mit den nächsten Kandidaten. Hängt an zds-luecken.md an (nur auf Wunsch der Person).',
		args: [{ name: 'element', required: true }],
		options: [
			{ flag: '--context', type: 'string', description: 'wo und wofür' },
			{ flag: '--to', type: 'string', default: 'zds-luecken.md' }
		],
		responseType: 'gap',
		examples: ['zds gap "Karussell mit Bildern" --context "Startseite, Bildstrecke"']
	},
	{
		name: 'manifest',
		summary: 'Diese Beschreibung der CLI als JSON.',
		args: [],
		options: [],
		responseType: 'manifest',
		examples: ['zds manifest --json']
	},
	{
		name: 'mcp',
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
			}
		],
		responseType: null,
		examples: ['zds mcp', 'zds mcp --http --port 5340']
	}
];

export const ERROR_CODES = {
	ERR_UNKNOWN_COMMAND: 'Unbekanntes Kommando.',
	ERR_UNKNOWN_COMPONENT: 'Keine Komponente mit diesem Namen.',
	ERR_UNKNOWN_DOC: 'Kein Leitfaden mit diesem Namen.',
	ERR_UNKNOWN_ICON: 'Kein Icon mit diesem Namen.',
	ERR_UNKNOWN_TEMPLATE: 'Kein Template mit diesem Namen.',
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
	ERR_INVALID_SETTINGS: 'Die Einstellungsdatei ist kein gültiges JSON.'
};
