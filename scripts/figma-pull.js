// @ts-check
/**
 * Figma-Momentaufnahmen erneuern: REST-Abruf des Component-Sets aus `figma.url` der
 * Definition → `src/components/<slug>/<slug>.figma.json`.
 *
 *   FIGMA_TOKEN=… npm run figma:pull -- button     eine Komponente
 *   FIGMA_TOKEN=… npm run figma:pull -- --all      alle mit Figma verknüpften
 *
 * Das Token kommt aus der Umgebung oder der .env im Projekt-Root (gitignored);
 * es wird nie ausgegeben. Danach zeigt `npx zds figma` den Abgleich. Figma wird nur gelesen.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { entry, listComponents } from '../src/core/api.js';
import {
	fetchResolvedDocument,
	fetchVariableNames,
	fetchVariantImages,
	mapDocumentToRaw,
	parseTarget,
	readFigmaToken
} from './figma/fetch.mjs';

const arg = process.argv[2];
if (!arg) {
	console.error('Nutzung: npm run figma:pull -- <slug>   oder   npm run figma:pull -- --all');
	process.exit(1);
}
const token = readFigmaToken();
if (!token) {
	console.error(
		'Kein FIGMA_TOKEN (Umgebung oder .env). figma.com → Settings → Security → Personal access tokens, Scope „File content: read“.'
	);
	process.exit(1);
}

const slugs =
	arg === '--all'
		? listComponents()
				.map((c) => c.slug)
				.filter((slug) => entry(slug).def.figma)
		: [arg];

/** Variablen-Namen je Datei nur einmal holen. @type {Map<string, any>} */
const namesByFile = new Map();
let failed = 0;

for (const slug of slugs) {
	const e = entry(slug);
	if (!e.def.figma) {
		console.error(`${e.def.name} hat keine figma.url in der Definition.`);
		failed++;
		continue;
	}
	try {
		const { fileKey, nodeId } = parseTarget(e.def.figma.url);
		if (!namesByFile.has(fileKey))
			namesByFile.set(fileKey, (await fetchVariableNames(fileKey, token)).names);
		const names = namesByFile.get(fileKey);
		const { doc, note } = await fetchResolvedDocument(fileKey, nodeId, token);
		const { raw } = mapDocumentToRaw(doc, names);
		// Bilder der Varianten für den Vorher-nachher-Vergleich: figma/<id>.png neben der Momentaufnahme
		const ids = raw.variants.map((/** @type {any} */ v) => v.id).filter(Boolean);
		const pngs = await fetchVariantImages(fileKey, ids, token);
		if (pngs.size) mkdirSync(join(e.dir, 'figma'), { recursive: true });
		for (const v of raw.variants) {
			const png = pngs.get(v.id);
			if (!png) continue;
			const name = `figma/${String(v.id).replace(/[^\w-]/g, '-')}.png`;
			writeFileSync(join(e.dir, name), png);
			v.image = name;
		}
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
			`✓ ${slug} (${raw.variantCount} Varianten, ${pngs.size} Bilder · ${note})${names ? '' : '\n⚠ Variablen-Namen nicht abrufbar (meist Nicht-Enterprise) — Token-Namen fehlen.'}`
		);
	} catch (err) {
		// Eine Komponente ohne Varianten-Set (z. B. Modal) bricht den Lauf für die anderen nicht ab.
		console.error(`✗ ${slug}: ${err instanceof Error ? err.message : err}`);
		failed++;
	}
}
if (failed) process.exitCode = 1;
