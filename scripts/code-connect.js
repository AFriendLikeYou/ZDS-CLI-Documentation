// @ts-check
/**
 * Code Connect für die Figma-Testdatei: aus code-connect/targets.json (welcher
 * Figma-Knoten, welche Eigenschaften) und den Definitionen entstehen die
 * Code-Connect-Templates (CLI v2) unter code-connect/generated/.
 *
 *   npm run figma:connect:check   erzeugen + Probelauf gegen Figma (veröffentlicht nichts)
 *   npm run figma:connect         erzeugen + veröffentlichen (Label „CLI-Version“)
 *
 * Braucht FIGMA_ACCESS_TOKEN (Scopes: File content lesen, Code Connect schreiben).
 * Die Verbindung zur echten Bibliothek (dist/figma/, aus def.figma) bleibt davon unberührt.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codeConnectFile } from '../src/core/code-connect.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'code-connect');
const OUT = join(DIR, 'generated');
const targets = JSON.parse(readFileSync(join(DIR, 'targets.json'), 'utf8'));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const [slug, t] of Object.entries(targets.components)) {
	const def = (await import(`../src/components/${slug}/${slug}.def.js`)).default;
	const url = `${targets.file}?node-id=${t.node.replace(':', '-')}`;
	const text = codeConnectFile(
		def,
		{ ...t, url },
		{
			slug,
			name: def.name,
			source: `http://localhost:5310/components/${slug}`,
			origin: `src/components/${slug}/${slug}.def.js + code-connect/targets.json`
		}
	);
	writeFileSync(join(OUT, `${slug}.figma.js`), text);
	console.log(`✓ ${slug} → ${url}`);
}
