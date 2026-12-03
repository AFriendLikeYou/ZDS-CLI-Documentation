import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { knownRules, RETIRED_RULES } from '../src/core/check.js';
import { COMPONENTS } from '../src/core/registry.js';
import { CONTRACT_RULES } from '../src/core/theme-contract.js';

// Drift-Prüfung nach BELLAs agents-md-check (github.com/emcdanie/bella): Was Agenten lesen,
// muss zum Paket passen. Eine Anleitung, die eine Regel nennt, die es nicht (mehr) gibt, oder
// einen Baustein als Lücke führt, den es längst gibt, lehrt Agenten Falsches.

const defs = [...COMPONENTS.values()].map((e) => e.def);
const known = knownRules(defs);
const prefixes = new Set(['zds', 'style', 'page', 'form', ...COMPONENTS.keys()]);

/** Regel-Kürzel in Backticks oder als nackte Angabe wie in CONTRACT_RULES. @param {string} text */
const codesIn = (text, bare = false) =>
	[
		...text.matchAll(
			bare
				? /(?<![\w./-])(<slug>|[a-z][a-z0-9-]*)\/([a-z][a-z0-9-]*)(?![\w./-])/g
				: /`(<slug>|[a-z][a-z0-9-]*)\/([a-z][a-z0-9-]*)`/g
		)
	]
		.filter(([, p]) => prefixes.has(p) || p === '<slug>')
		.map(([, p, r]) => `${p}/${r}`);

const sources = {
	'zds guide': api.guide({}),
	'zds guide --detail full': api.guide({ detail: 'full' }),
	'AGENTS.md': readFileSync(new URL('../AGENTS.md', import.meta.url), 'utf8'),
	'Theme-Vertrag': CONTRACT_RULES.map((r) => r.check ?? '').join(', ')
};

test('Drift: jede in Anleitung und Vertrag genannte Prüfregel gibt es', () => {
	const dead = [];
	assert.ok(
		codesIn(String(sources['zds guide'])).length >= 15,
		'Kürzel in der Anleitung nicht gefunden'
	);
	for (const [where, text] of Object.entries(sources))
		for (const code of new Set(codesIn(String(text), where === 'Theme-Vertrag'))) {
			if (code.startsWith('<slug>/')) continue;
			if (RETIRED_RULES.includes(code)) dead.push(`${where}: ${code} ist ausgemustert`);
			else if (!known.has(code)) dead.push(`${where}: ${code} gibt es nicht`);
		}
	assert.deepEqual(dead, []);
});

test('Drift: jede Kernregel der Anleitung nennt ihre Prüfung (checkedBy)', () => {
	// Wie checkedBy in BELLAs DSDS-Datei: sichtbar, was check hart prüft und was nur Bitte ist.
	// Regeln ohne Kürzel stehen hier mit dem Werkzeug, das sie prüft, oder als „manuell“.
	const WITHOUT_CODE = {
		9: 'manuell (Bericht); gap-marker wird von zds usage gezählt',
		10: 'zds inspect (Überlauf bei 320 px); Primary je Abschnitt: manuell'
	};
	const rules = [...String(sources['zds guide']).matchAll(/^(\d+)\. (.+)$/gm)].filter(([, , t]) =>
		/^(Nichts|Platzieren|Werte|Seitenrahmen|Layout nur|Markup|Barrierefrei|Keine|Fehlt|Bei 320)/.test(
			t
		)
	);
	assert.ok(rules.length >= 10, `Kernregeln nicht gefunden (${rules.length})`);
	const missing = rules
		.filter(([, n, t]) => codesIn(t).length === 0 && !WITHOUT_CODE[Number(n)])
		.map(([, n]) => `Regel ${n}`);
	assert.deepEqual(missing, []);
	for (const n of Object.keys(WITHOUT_CODE))
		assert.ok(
			rules.some(([, m, t]) => m === n && codesIn(t).length === 0),
			`Regel ${n} hat jetzt ein Kürzel: aus WITHOUT_CODE nehmen`
		);
});

test('Drift: eine Lücke mit Ersatzentwurf ist noch keine Figma-Komponente', () => {
	// BELLA: „Not in BELLA yet“-Einträge, die es inzwischen gibt, lassen den Check fallen.
	const stale = defs
		.filter((d) => d.proposal && (d.status === 'ready' || d.figma?.node))
		.map((d) => `${d.slug}: proposal entfernen, die Komponente ist in Figma`);
	assert.deepEqual(stale, []);
});

test('Drift: Lücken im Manifest sind genau die Entwürfe ohne Figma', () => {
	const fromGrammar = api
		.grammar()
		.gaps.map((g) => g.slug)
		.sort();
	const fromDefs = defs
		.filter((d) => d.proposal)
		.map((d) => d.slug)
		.sort();
	assert.deepEqual(fromGrammar, fromDefs);
});

test('Lücken: nach Meldungen sortiert, jede mit Zahl', () => {
	const gaps = api.grammar().gaps;
	for (const g of gaps) assert.equal(typeof g.reported, 'number', g.slug);
	for (let i = 1; i < gaps.length; i++) assert.ok(gaps[i - 1].reported >= gaps[i].reported);
});
