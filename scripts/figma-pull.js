// @ts-check
/**
 * Figma-Momentaufnahme einer Komponente erneuern: REST-Abruf des Component-Sets
 * aus `figma.url` der Definition → `src/components/<slug>/<slug>.figma.json`.
 *
 *   FIGMA_TOKEN=… npm run figma:pull -- button
 *
 * Das Token kommt aus der Umgebung oder der .env im Projekt-Root (gitignored);
 * es wird nie ausgegeben. Danach zeigt `npx zds figma <slug>` den Abgleich.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { entry } from '../src/core/api.js';
import {
	fetchResolvedDocument,
	fetchVariableNames,
	mapDocumentToRaw,
	parseTarget,
	readFigmaToken
} from './figma/fetch.mjs';

const slug = process.argv[2];
if (!slug) {
	console.error('Nutzung: npm run figma:pull -- <slug>');
	process.exit(1);
}
const e = entry(slug);
if (!e.def.figma) {
	console.error(`${e.def.name} hat keine figma.url in der Definition.`);
	process.exit(1);
}
const token = readFigmaToken();
if (!token) {
	console.error(
		'Kein FIGMA_TOKEN (Umgebung oder .env). figma.com → Settings → Security → Personal access tokens, Scope „File content: read“.'
	);
	process.exit(1);
}
const { fileKey, nodeId } = parseTarget(e.def.figma.url);
const { names } = await fetchVariableNames(fileKey, token);
const { doc, note } = await fetchResolvedDocument(fileKey, nodeId, token);
const { raw } = mapDocumentToRaw(doc, names);
const snapshot = {
	meta: {
		fetchedAt: new Date().toISOString().slice(0, 10),
		fileKey,
		source: 'Figma REST /v1/files/:key/nodes'
	},
	...raw
};
const file = join(e.dir, `${slug}.figma.json`);
writeFileSync(file, `${JSON.stringify(snapshot, null, '\t')}\n`);
console.log(
	`✓ ${file} (${raw.variantCount} Varianten · ${note})${names ? '' : '\n⚠ Variablen-Namen nicht abrufbar (meist Nicht-Enterprise) — Token-Namen fehlen.'}`
);
