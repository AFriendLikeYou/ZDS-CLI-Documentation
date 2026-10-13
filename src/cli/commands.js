// @ts-check
/**
 * Beschreibung der CLI als Daten. Die CLI liest daraus ihre Hilfe, `zds manifest`
 * gibt sie unverändert aus — Agenten lesen dieselbe Spezifikation, nach der die
 * CLI arbeitet, statt `--help` zu parsen.
 */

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
		choices: ['brief', 'compact', 'full'],
		default: 'full',
		description: 'Umfang der Doku-Ausgabe.'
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
			{ flag: '--state', type: 'string', description: 'Zustand, z. B. disabled oder auf' }
		],
		responseType: 'markup',
		examples: ['zds render button --set variant=primary --set label="Abo abschließen"']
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
		name: 'template',
		summary: 'Seitenbaustein aus mehreren Komponenten ausgeben.',
		args: [{ name: 'name', required: false }],
		options: [{ flag: '--list', type: 'boolean' }],
		responseType: 'template',
		examples: ['zds template --list', 'zds template faq']
	},
	{
		name: 'check',
		summary: 'HTML gegen die ZDS-Regeln prüfen. Exit-Code 1 bei Fehlern.',
		args: [
			{ name: 'files', required: true, variadic: true, description: 'Dateien oder - für stdin' }
		],
		options: [],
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
		examples: ['npm run new -- hinweis-box --name "Hinweis-Box" --category Inhalt']
	},
	{
		name: 'figma',
		summary:
			'Abgleich Figma ↔ Code: Properties, Ausprägungen und Zustände gegen die Momentaufnahme.',
		args: [{ name: 'slug', required: true }],
		options: [],
		responseType: 'figma-report',
		examples: ['zds figma button', 'zds figma button --json']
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
		summary: 'MCP-Server über stdio starten (dieselben Funktionen als Tools).',
		args: [],
		options: [],
		responseType: null,
		examples: ['zds mcp']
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
	ERR_NO_FIGMA: 'Die Komponente hat kein Figma-Gegenstück.',
	ERR_FILE_EXISTS: 'Datei existiert; ohne --force wird nichts überschrieben.',
	ERR_INVALID_SLUG: 'Name nicht erlaubt (Kleinbuchstaben, Ziffern, Bindestriche).',
	ERR_COMPONENT_EXISTS: 'Die Komponente gibt es schon.',
	ERR_NOT_IN_PACKAGE: 'Nur im Repo des Pakets möglich, nicht in einem installierten Paket.'
};
