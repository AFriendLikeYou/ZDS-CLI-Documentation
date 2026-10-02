import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

const pkg = fileURLToPath(new URL('..', import.meta.url));

/**
 * Nur im Dev-Modus: Ändert sich etwas im Paket (src/ — z. B. per Sveltia), wird
 * dist/ neu gebaut und die Seite lädt neu. Im echten Betrieb ist das ein
 * Paket-Release; hier soll Ausprobieren ohne Handgriff gehen.
 */
function rebuildPackageOnChange() {
	return {
		name: 'zds-rebuild-package',
		configureServer(server) {
			server.watcher.add([`${pkg}src`, `${pkg}dist/manifest.json`]);
			let timer;
			server.watcher.on('all', (_event, file) => {
				if (file.startsWith(`${pkg}src`)) {
					clearTimeout(timer);
					timer = setTimeout(() => {
						execFile('node', [`${pkg}scripts/build.js`], { cwd: pkg }, (err, stdout, stderr) => {
							if (err) server.config.logger.error(`[zds] Paket-Build fehlgeschlagen:\n${stderr}`);
							else server.config.logger.info(`[zds] ${stdout.trim()}`);
						});
					}, 150);
				}
				if (file === `${pkg}dist/manifest.json`) server.ws.send({ type: 'full-reload' });
			});
		}
	};
}

export default defineConfig({
	plugins: [sveltekit(), rebuildPackageOnChange()],
	// Das Paket liegt eine Ebene höher (file:..) — Vite darf es lesen.
	server: { fs: { allow: ['..'] } }
});
