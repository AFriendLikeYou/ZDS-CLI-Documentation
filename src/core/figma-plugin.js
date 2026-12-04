// @ts-check
/**
 * Figma-Plugin „ZDS-Fläche einsetzen“: baut einen Figma-Aufbau (figmaSpec) in der offenen Datei, ohne
 * MCP und ohne Agent. Auf der Fläche „Für Figma kopieren“, im Plugin einfügen, „Bauen“. Der Bau-Code ist
 * derselbe wie für die Figma-Brücke (buildInFigma); scripts/build.js schreibt die Dateien nach
 * dist/figma-plugin/, von dort importiert man das Plugin in Figma (Plugins → Development → Import
 * plugin from manifest).
 */
import { buildInFigma } from './figma-build.js';

/** @param {string} version */
export function figmaPluginFiles(version) {
	const manifest = {
		name: 'ZDS-Fläche einsetzen',
		id: 'zds-flaeche-einsetzen',
		api: '1.0.0',
		main: 'code.js',
		ui: 'ui.html',
		editorType: ['figma'],
		documentAccess: 'dynamic-page',
		// Das Plugin braucht kein Netz: Der Aufbau kommt aus der Zwischenablage.
		networkAccess: { allowedDomains: ['none'] }
	};
	const code = `// ZDS ${version}: generiert aus src/core/figma-build.js, nicht von Hand ändern.
const buildInFigma = ${buildInFigma.toString()};
figma.showUI(__html__, { width: 380, height: 340, themeColors: true });
figma.ui.onmessage = async (msg) => {
	if (msg.type !== 'build') return;
	let spec;
	try {
		spec = JSON.parse(msg.text);
		if (!spec || !spec.root || !spec.library) throw new Error('Kein Aufbau der ZDS-Fläche.');
	} catch (e) {
		return figma.ui.postMessage({ type: 'error', text: 'Das ist kein Aufbau von der Fläche. Auf der Fläche „Für Figma kopieren“ wählen und hier einfügen.' });
	}
	figma.ui.postMessage({ type: 'busy' });
	try {
		const r = await buildInFigma(spec);
		figma.ui.postMessage({ type: 'done', result: r });
		figma.notify('Fassung eingesetzt: ' + spec.root.name);
	} catch (e) {
		figma.ui.postMessage({ type: 'error', text: String(e && e.message || e) });
	}
};
`;
	const ui = `<!doctype html>
<meta charset="utf-8" />
<style>
	body { margin: 0; padding: 14px; font: 12px/1.5 Inter, system-ui, sans-serif; color: var(--figma-color-text); background: var(--figma-color-bg); display: grid; gap: 10px; }
	textarea { box-sizing: border-box; width: 100%; height: 170px; padding: 8px; border: 1px solid var(--figma-color-border); border-radius: 6px; background: var(--figma-color-bg-secondary); color: inherit; font: 11px/1.4 ui-monospace, Menlo, monospace; resize: none; }
	button { justify-self: start; padding: 7px 14px; border: 0; border-radius: 6px; background: var(--figma-color-bg-brand); color: var(--figma-color-text-onbrand); font: inherit; font-weight: 600; cursor: pointer; }
	button:disabled { opacity: 0.5; cursor: default; }
	p { margin: 0; color: var(--figma-color-text-secondary); }
	#out:empty { display: none; }
	#out.bad { color: var(--figma-color-text-danger); }
</style>
<p>Auf der ZDS-Fläche bei einer Fassung „Für Figma kopieren“ wählen und hier einfügen. Gebaut wird auf der aktuellen Seite, neben dem, was schon da ist.</p>
<textarea id="text" aria-label="Aufbau von der Fläche" placeholder="Hier einfügen (Cmd + V)"></textarea>
<button id="go" type="button">Bauen</button>
<p id="out" role="status"></p>
<script>
	const text = document.getElementById('text');
	const go = document.getElementById('go');
	const out = document.getElementById('out');
	go.onclick = () => parent.postMessage({ pluginMessage: { type: 'build', text: text.value } }, '*');
	onmessage = (e) => {
		const m = e.data.pluginMessage;
		if (!m) return;
		out.className = m.type === 'error' ? 'bad' : '';
		go.disabled = m.type === 'busy';
		if (m.type === 'busy') out.textContent = 'Baue … Beim ersten Mal holt Figma die Library-Variablen, das kann dauern.';
		if (m.type === 'error') out.textContent = m.text;
		if (m.type === 'done')
			out.textContent = 'Fertig.' + (m.result.missing.length ? ' Nicht in der Library, als Platzhalter: ' + m.result.missing.join(', ') + '.' : '') + (m.result.warnings.length ? ' ' + m.result.warnings.join(' ') : '');
	};
</script>
`;
	return {
		'manifest.json': `${JSON.stringify(manifest, null, '\t')}\n`,
		'code.js': code,
		'ui.html': ui
	};
}
