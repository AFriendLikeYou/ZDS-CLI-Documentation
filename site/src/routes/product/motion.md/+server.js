import motion from '@zeitonline/zds/dist/motion.json';

export const prerender = true;

/** Die Seite „Bewegung“ als Markdown: Vorschlag und heutige Werte, wie in `dist/motion.json`. */
export function GET() {
	const { proposal, components, pulledAt } = motion;
	const md = [
		'# Bewegung',
		'',
		`> Vorschlag für Bewegungs-Tokens, noch nicht im Paket @zeitonline/design-system. zeit.de ausgewertet am ${pulledAt}. Alle Werte als Daten: \`dist/motion.json\`.`,
		'',
		'## Dauern',
		'',
		'| Token | Wert | Wofür | Ersetzt |',
		'| --- | --- | --- | --- |',
		...proposal.durations.map(
			(d) =>
				`| \`${d.token}\` | ${d.value} | ${d.use} | ${d.values.map((ms) => `${ms} ms`).join(', ')} |`
		),
		'',
		'## Kurven',
		'',
		'| Token | Wert | Wofür |',
		'| --- | --- | --- |',
		...proposal.easings.map((e) => `| \`${e.token}\` | \`${e.value}\` | ${e.use} |`),
		'',
		'## Komponenten',
		'',
		'| Komponente | Selektor | Dauer | Kurve |',
		'| --- | --- | --- | --- |',
		...components.map(
			(c) =>
				`| ${c.component} | \`${c.selector}\` | ${c.durationToken ?? `${c.duration} ms`} | ${c.easingToken ?? c.easing} |`
		),
		''
	].join('\n');
	return new Response(md, { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
}
