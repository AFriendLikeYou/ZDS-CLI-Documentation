import { COMPONENTS, DOCS, manifest, TEMPLATES } from '$lib/server/data.js';

// Für die Karten genügt, was instantiate() und die Badges brauchen.
export const load = () => ({
	components: COMPONENTS.map(
		({ slug, name, category, summary, preview, root, template, props, states }) => ({
			slug,
			name,
			category,
			summary,
			preview,
			root,
			template,
			props,
			states,
			missingStates: Object.values(states).filter((s) => !s.implemented).length
		})
	),
	docs: DOCS.map(({ body, ...meta }) => meta),
	iconCount: manifest.icons.count,
	tokenCount: manifest.tokens.count,
	motionTokens: manifest.motion.proposal.length,
	live: manifest.zeitde ?? null,
	templates: TEMPLATES.map(({ name, title, description, html }) => ({
		name,
		title,
		description,
		html
	}))
});
