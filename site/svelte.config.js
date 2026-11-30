import adapter from '@sveltejs/adapter-static';

/** @type {import('@sveltejs/kit').Config} */
export default {
	kit: {
		adapter: adapter(),
		prerender: {
			handleHttpError: 'warn',
			// Icons verweisen mit <use href="#svg-…"> auf das Sprite, das erst im Browser
			// eingehängt wird — das sind keine kaputten Sprungmarken.
			// Der Sprunglink zeigt wie auf zeit.de auf #main; in seiner Vorschau auf der Komponenten-Seite
			// gibt es kein main. Nur dort ist das kein kaputter Anker.
			handleMissingId: ({ id, path, message }) => {
				if (id.startsWith('svg-')) return;
				// Vorschau des Skip Links (Ziel #main) auf seiner Seite und in der Übersicht der Atome.
				if (id === 'main' && (path.startsWith('/components/skip-link') || path === '/levels/atom'))
					return;
				throw new Error(message);
			}
		}
	}
};
