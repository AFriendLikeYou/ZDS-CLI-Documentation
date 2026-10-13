import adapter from '@sveltejs/adapter-static';

/** @type {import('@sveltejs/kit').Config} */
export default {
	kit: {
		adapter: adapter(),
		prerender: {
			handleHttpError: 'warn',
			// Icons verweisen mit <use href="#svg-…"> auf das Sprite, das erst im Browser
			// eingehängt wird — das sind keine kaputten Sprungmarken.
			handleMissingId: ({ id, message }) => {
				if (!id.startsWith('svg-')) throw new Error(message);
			}
		}
	}
};
