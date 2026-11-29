import { error } from '@sveltejs/kit';
import { COMPONENTS, TEMPLATES } from '$lib/server/data.js';

export const prerender = true;
export const entries = () => TEMPLATES.map((t) => ({ name: t.name }));

/** Jede Vorlage auch als Markdown: Zweck, Bausteine und das Markup, das `zds template` ausgibt. */
export function GET({ params }) {
	const t = TEMPLATES.find((x) => x.name === params.name);
	if (!t) error(404, `Keine Vorlage „${params.name}“.`);
	const name = (/** @type {string} */ slug) => COMPONENTS.find((c) => c.slug === slug)?.name ?? slug;
	const md = [
		`# ${t.title}`,
		'',
		`${t.kind === 'page' ? 'Seite' : 'Block'} / ${t.category} / ${t.status}`,
		'',
		t.description,
		'',
		`Besteht aus: ${t.uses.map((s) => `${name(s)} (\`${s}\`)`).join(', ')}`,
		'',
		`Suchbegriffe: ${t.keywords.join(', ')}`,
		'',
		`Abrufen: \`npx zds template ${t.name}\`. Aufbau und Abstände übernehmen, nur Inhalte tauschen; Platzhalter in eckigen Klammern ersetzen.`,
		'',
		'```html',
		t.html,
		'```',
		''
	].join('\n');
	return new Response(md, { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
}
