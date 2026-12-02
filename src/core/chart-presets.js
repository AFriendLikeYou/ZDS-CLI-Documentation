// @ts-check
/**
 * Fertige Datengrafiken mit echten Zahlen: chart { preset: 'bundestag-21' } reicht, Claude muss
 * weder suchen noch Daten schreiben. Jede Vorlage nennt Quelle und Stand; neue Zahlen kommen nur
 * mit Quelle dazu. type, title, note und highlight lassen sich beim Aufruf überschreiben.
 */
export const CHART_PRESETS = {
	'bundestag-21': {
		title: 'Sitzverteilung im 21. Bundestag',
		description:
			'Sitze je Fraktion nach der Bundestagswahl 2025, von links nach rechts wie im Plenum',
		type: 'hemicycle',
		unit: 'Sitze',
		majority: 316,
		start: 'links im Plenum',
		end: 'rechts im Plenum',
		source: 'Stand: Ergebnis der Bundestagswahl vom 23. Februar 2025. Quelle: Bundeswahlleiterin.',
		data: [
			{ name: 'Die Linke', value: 64 },
			{ name: 'Grüne', value: 85 },
			{ name: 'SSW', value: 1 },
			{ name: 'SPD', value: 120 },
			{ name: 'CDU/CSU', value: 208 },
			{ name: 'AfD', value: 152 }
		]
	},
	'bundestag-20': {
		title: 'Sitzverteilung im 20. Bundestag',
		description:
			'Sitze je Fraktion nach der Bundestagswahl 2021, von links nach rechts wie im Plenum',
		type: 'hemicycle',
		unit: 'Sitze',
		majority: 369,
		start: 'links im Plenum',
		end: 'rechts im Plenum',
		source: 'Stand: Ergebnis der Bundestagswahl vom 26. September 2021. Quelle: Bundeswahlleiter.',
		data: [
			{ name: 'Die Linke', value: 39 },
			{ name: 'SPD', value: 206 },
			{ name: 'SSW', value: 1 },
			{ name: 'Grüne', value: 118 },
			{ name: 'FDP', value: 92 },
			{ name: 'CDU/CSU', value: 197 },
			{ name: 'AfD', value: 83 }
		]
	}
};

/** Für Beschreibungen und Fehlermeldungen: „bundestag-21 (Sitzverteilung im 21. Bundestag)“. */
export const presetList = () =>
	Object.entries(CHART_PRESETS)
		.map(([k, p]) => `${k} (${p.title})`)
		.join(', ');
