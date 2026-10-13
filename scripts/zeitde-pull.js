// @ts-check
/**
 * Abgleich mit zeit.de: Momentaufnahme des Live-CSS jeder Komponente holen. Das Paket
 * bleibt die Quelle — das Skript ändert kein Paket-CSS, es legt nur den Live-Stand daneben.
 * Den Vergleich berechnet src/core/api.js (zeitdeInfo), wie beim Figma-Abgleich.
 *
 *   npm run zeitde:pull
 *
 * Quelle ist die öffentliche Liste der aktuellen Stylesheets
 * (static.zeit.de/p/zeit.web/css/manifest.json). So findet das Skript nach jedem
 * zeit.de-Release die neue Datei, ohne dass jemand einen Dateinamen pflegt.
 *
 * Schreibt (Maschine — nie von Hand bearbeiten):
 *   src/components/<slug>/<slug>.zeitde.css   Live-Auszug: die Regeln der Komponente aus base.css
 *   src/components/<slug>/<slug>.zeitde.json  Stand, Quelle, Fundstellen in anderen Stylesheets
 *   src/zeitde.json                           Bestand: alle z-*-Bausteine im Live-CSS
 *                                             und die Dauern und Kurven aller Bewegungen
 *
 * Seiten von www.zeit.de liest das Skript bewusst NICHT: zeit.de untersagt
 * automatisierte Abrufe ohne Zustimmung des Hauses.
 *
 * Vorerst nur von Hand starten; ein nächtlicher Lauf ist erst nach Absprache mit zeit.de
 * vorgesehen.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { COMPONENTS, ROOT } from '../src/core/registry.js';
import { motionStats } from '../src/core/motion.js';
import { elsewhere, extractBlocks, inventory } from '../src/core/zeitde.js';

const CSS_BASE = 'https://static.zeit.de/p/zeit.web/css/';
/** Hier definiert zeit.de seine Bausteine; alle anderen Dateien passen sie nur an. */
const HOME = 'web.core/base/base.css';
const HEADERS = { 'user-agent': 'zds-cli-version (ZEIT ONLINE Designsystem-Dokumentation)' };
const today = new Date().toISOString().slice(0, 10);

/** @param {string} url */
async function get(url) {
	const res = await fetch(url, { headers: HEADERS });
	if (!res.ok) throw new Error(`${res.status} ${url}`);
	return res;
}

/** @type {Record<string, string>} */
const manifest = await (await get(`${CSS_BASE}manifest.json`)).json();

// Alle Stylesheets — für den Bestand und die Anpassungen von außen. Höflich: vier gleichzeitig.
/** @type {Record<string, string>} */
const files = {};
const names = Object.keys(manifest);
for (let i = 0; i < names.length; i += 4)
	await Promise.all(
		names.slice(i, i + 4).map(async (name) => {
			files[name] = await (await get(`${CSS_BASE}${manifest[name]}`)).text();
		})
	);
if (!files[HOME]) throw new Error(`${HOME} fehlt im Manifest — hat zeit.de die Struktur geändert?`);
const source = {
	manifest: `${CSS_BASE}manifest.json`,
	file: HOME,
	url: `${CSS_BASE}${manifest[HOME]}`
};

/**
 * Datei nur schreiben, wenn sich der Inhalt geändert hat; das Datum ebenso nur
 * dann fortschreiben — sonst erzeugte jeder nächtliche Lauf einen PR.
 * @param {string} file @param {Record<string, any>} data
 */
function writeJson(file, data) {
	const before = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
	const { meta: _ignored, ...beforeData } = before ?? {};
	const changed = JSON.stringify(beforeData) !== JSON.stringify(data);
	const meta = {
		pulledAt: changed || !before ? today : before.meta?.pulledAt,
		...source,
		...(changed ? {} : { url: before.meta?.url ?? source.url })
	};
	writeFileSync(file, `${JSON.stringify({ meta, ...data }, null, '\t')}\n`);
	return changed;
}

for (const { def, dir } of COMPONENTS.values()) {
	// Eigene Blöcke: die Wurzel und Zusatzklassen, die eigene Blöcke sind (z. B. z-icon-stroke).
	const blocks = [
		def.root,
		...(def.extraClasses ?? []).filter(
			(c) => /^z-/.test(c) && !c.startsWith(`${def.root}--`) && !c.includes('__')
		)
	];
	const { css, rules } = extractBlocks(files[HOME], blocks);
	if (!rules) {
		console.log(`⚠ ${def.slug}: nicht im Live-CSS (${blocks.join(', ')})`);
		continue;
	}
	const header = `/*\n * Live-Auszug von zeit.de (${HOME}) zum Abgleich — nicht die Quelle, nicht von Hand bearbeiten.\n * Erneuern: npm run zeitde:pull · Stand: ${def.slug}.zeitde.json · Quelle ist ${def.files.css}\n */\n`;
	const cssFile = join(dir, `${def.slug}.zeitde.css`);
	const cssChanged = !existsSync(cssFile) || readFileSync(cssFile, 'utf8') !== `${header}${css}\n`;
	if (cssChanged) writeFileSync(cssFile, `${header}${css}\n`);
	const jsonChanged = writeJson(join(dir, `${def.slug}.zeitde.json`), {
		blocks,
		rules,
		elsewhere: elsewhere(files, blocks, HOME)
	});
	console.log(`${cssChanged || jsonChanged ? '✎' : '='} ${def.slug}: ${rules} Regeln live`);
}

const blocks = inventory(files);
// Dazu, welche Dauern und Kurven zeit.de nutzt — Grundlage für die Bewegungs-Tokens.
writeJson(join(ROOT, 'src', 'zeitde.json'), { blocks, motion: motionStats(files) });
console.log(`Bestand: ${blocks.length} z-*-Bausteine in ${Object.keys(files).length} Stylesheets`);
