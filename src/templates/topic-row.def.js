// @ts-check
/** @type {import('../core/types.js').TemplateDef} */
export default {
	name: 'topic-row',
	title: 'Themenreihe',
	kind: 'block',
	category: 'Navigation',
	status: 'draft',
	keywords: ['themen', 'schlagwörter', 'tags', 'stichwörter', 'themenseiten', 'links'],
	description:
		'Schlagwort-Links auf Themenseiten in einer Reihe nebeneinander, eng gesetzt; bricht um, wenn der Platz fehlt.',
	uses: ['stack', 'topic'],
	build: ({ render, nest }) =>
		nest(render('stack', { direction: 'horizontal', gap: 'small' }), [
			render('topic', { label: 'Klima', href: 'https://www.zeit.de/thema/klima' }),
			render('topic', { label: 'Gesundheit', href: 'https://www.zeit.de/thema/gesundheit' }),
			render('topic', { label: 'Weltraum', href: 'https://www.zeit.de/thema/weltraum' })
		])
};
