// @ts-check
// Das Taste-Profil bleibt prüfbar: Nach jaytel/taste (prompts.ts) sind leere Geschmackswörter keine Regel.
// „Schön“ oder „hochwertig“ lässt einem Modell die Wahl; jede Regel nennt sichtbare Entscheidungen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TASTE } from '../src/core/taste.js';

const EMPTY =
	/\b(schön|elegant|modern|hochwertig|edel|premium|stimmig|ansprechend|stilvoll|ästhetisch)\w*/i;

test('Taste-Profil: keine leeren Geschmackswörter in Regeln, Verboten und Liste', () => {
	const texts = [
		...TASTE.groups.flatMap((g) => g.rules.map((r) => r.text)),
		...TASTE.forbidden,
		...TASTE.checklist,
		...TASTE.models
	];
	for (const t of texts) assert.doesNotMatch(t, EMPTY, t);
});

test('Taste-Profil: Prüfverweise zeigen auf bekannte Regeln', async () => {
	const ids = TASTE.groups.flatMap((g) => g.rules.map((r) => r.check)).filter(Boolean);
	for (const id of ids) assert.match(String(id), /^(style|zds|layout|page)\/[a-z-]+$/);
});
