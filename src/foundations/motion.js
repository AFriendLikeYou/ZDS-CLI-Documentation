// @ts-check
/**
 * Bewegung: Kurven (Easings), Dauern und der VORSCHLAG für Bewegungs-Tokens.
 * @zeitonline/design-system hat bisher keine Tokens dafür; zeit.de nutzt 19 Dauern
 * und 5 Kurven. Ziel ist ein kleiner, einheitlicher Satz. Bis zur Entscheidung sind
 * das Vorschläge — die Werte stehen in keinem Stylesheet des Pakets.
 */

/**
 * Bekannte Kurven mit ihren Bézier-Punkten (für die Zeichnung) und ihrer Rolle.
 * @type {{ value: string, label: string, bezier: [number, number, number, number], use: string, verdict: 'standard'|'gezielt'|'vermeiden' }[]}
 */
export const EASINGS = [
	{
		value: 'ease-out',
		label: 'ease-out',
		bezier: [0, 0, 0.58, 1],
		use: 'Etwas erscheint oder reagiert: schnell los, sanft am Ziel. Wirkt direkt.',
		verdict: 'standard'
	},
	{
		value: 'cubic-bezier(0.22,1,0.36,1)',
		label: 'ease-out, kräftig',
		bezier: [0.22, 1, 0.36, 1],
		use: 'Dieselbe Rolle, deutlich schneller am Anfang. Fühlt sich flinker an.',
		verdict: 'standard'
	},
	{
		value: 'ease-in-out',
		label: 'ease-in-out',
		bezier: [0.42, 0, 0.58, 1],
		use: 'Etwas wandert auf dem Bildschirm von A nach B, etwa ein Schieber.',
		verdict: 'gezielt'
	},
	{
		value: 'linear',
		label: 'linear',
		bezier: [0, 0, 1, 1],
		use: 'Nur für gleichmäßige Abläufe: Fortschritt, Countdown, Drehung.',
		verdict: 'gezielt'
	},
	{
		value: 'ease',
		label: 'ease',
		bezier: [0.25, 0.1, 0.25, 1],
		use: 'Browser-Standard, wenn nichts angegeben ist. Besser bewusst ease-out wählen.',
		verdict: 'vermeiden'
	},
	{
		value: 'ease-in',
		label: 'ease-in',
		bezier: [0.42, 0, 1, 1],
		use: 'Fängt langsam an und wirkt dadurch träge. Für Oberflächen nicht verwenden.',
		verdict: 'vermeiden'
	}
];

/**
 * Vorgeschlagene Tokens. `covers` sagt, welche heutigen Werte im Token aufgehen.
 * Dauern ab 1 s sind Zeitgeber und Schleifen (Countdown, Laden, Karussell), keine Übergänge — kein Token.
 */
export const PROPOSAL = {
	durations: [
		{
			token: '--z-ds-duration-200',
			value: '200ms',
			ms: 200,
			use: 'Standard: Hover, Farbwechsel, Auf- und Zuklappen, kleine Elemente.',
			covers: { from: 1, to: 250 }
		},
		{
			token: '--z-ds-duration-300',
			value: '300ms',
			ms: 300,
			use: 'Größere Flächen: Ein- und Ausblenden, Verschieben.',
			covers: { from: 251, to: 400 }
		},
		{
			token: '--z-ds-duration-500',
			value: '500ms',
			ms: 500,
			use: 'Selten: Übergänge über den ganzen Bildschirm.',
			covers: { from: 401, to: 999 }
		}
	],
	easings: [
		{
			token: '--z-ds-ease-out',
			value: 'cubic-bezier(0.22, 1, 0.36, 1)',
			use: 'Standard für alles, was erscheint oder reagiert.',
			covers: ['ease-out', 'ease', 'ease-in', 'cubic-bezier(0.22,1,0.36,1)']
		},
		{
			token: '--z-ds-ease-in-out',
			value: 'ease-in-out',
			use: 'Für Bewegung von A nach B auf dem Bildschirm.',
			covers: ['ease-in-out']
		},
		{
			token: '--z-ds-ease-linear',
			value: 'linear',
			use: 'Nur für Fortschritt, Countdown und Schleifen.',
			covers: ['linear']
		}
	],
	timerFrom: 1000,
	open: [
		'Kräftige Kurve für ease-out (Vorschlag) oder die heutige, sanftere ease-out von zeit.de?',
		'Gehören die Tokens ins Paket @zeitonline/design-system, damit zeit.de sie direkt nutzt?'
	]
};

/**
 * Welcher vorgeschlagene Token eine heutige Dauer ersetzt.
 * @param {number} ms
 * @returns {string|null}  Token-Name; 'aus' für 0 ms; null für Zeitgeber
 */
export function durationToken(ms) {
	if (ms === 0) return 'aus';
	return PROPOSAL.durations.find((d) => ms >= d.covers.from && ms <= d.covers.to)?.token ?? null;
}

/**
 * Welcher vorgeschlagene Token eine heutige Kurve ersetzt (steps() → linear).
 * @param {string} easing  normalisiert, ohne Leerzeichen
 */
export function easingToken(easing) {
	if (/^step/.test(easing)) return '--z-ds-ease-linear';
	return PROPOSAL.easings.find((e) => e.covers.includes(easing))?.token ?? null;
}
