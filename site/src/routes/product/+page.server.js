import { instantiate } from '@zeitonline/zds/instantiate';
import { DOCS, LISTED, manifest, missingStates, renderable, TEMPLATES } from '$lib/server/data.js';
import { tiles } from '$lib/server/tiles.js';

// Die Vorschau der Karten entsteht hier auf dem Server; der Browser bekommt nur fertiges HTML.
export const load = () => ({
	tiles: tiles(['bookmark', 'play', 'search', 'share']),
	components: LISTED.map((c) => ({
		slug: c.slug,
		name: c.name,
		summary: c.summary,
		preview: c.preview,
		html: instantiate(renderable(c)),
		missingStates: missingStates(c).length
	})),
	// Accessibility hat einen eigenen Bereich (/accessibility).
	docs: DOCS.filter((d) => d.category !== 'Accessibility').map(({ slug, title }) => ({
		slug,
		title
	})),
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
