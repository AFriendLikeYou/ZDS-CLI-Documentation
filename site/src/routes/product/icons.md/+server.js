import iconData from '@zeitonline/zds/dist/icons.json';

export const prerender = true;

/** Die Icon-Seite als Markdown: alle Namen je Gruppe, wie in `dist/icons.json`. */
export function GET() {
	const { version, groups, icons } = iconData;
	const sections = groups.map((/** @type {{ key: string, label: string, note?: string }} */ g) => {
		const list = icons.filter((i) => i.group === g.key);
		if (!list.length) return '';
		return [
			`## ${g.label}`,
			'',
			...(g.note ? [g.note, ''] : []),
			...list.map((i) => `- \`${i.name}\`: ${i.title}`),
			''
		].join('\n');
	});
	const md = [
		'# Icons',
		'',
		`> Alle ${icons.length} Icons aus @zeitonline/icons ${version}. Im Code ist das die Icon-Komponente (\`.z-icon\`).`,
		'',
		'## Einbinden',
		'',
		'- `npm install @zeitonline/icons`: SVG-Dateien unter `@zeitonline/icons/svg/`',
		'- `npx --no-install zds icon <name>`: Markup und Hinweise zu einem Icon',
		'- Alle Icons als Daten: `dist/icons.json`',
		'',
		...sections.filter(Boolean)
	].join('\n');
	return new Response(md, { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
}
