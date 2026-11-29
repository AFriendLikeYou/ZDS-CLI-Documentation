// @ts-check
/**
 * Bewertet Seiten, die Agenten aus den Aufgaben in tasks.json gebaut haben. Fest und
 * wiederholbar: dieselbe Prüfung (check), dieselbe Ansicht (inspect), dieselben Erwartungen.
 *
 *   node evals/score.js <ordner-mit-läufen> [--json]
 *
 * Jeder Lauf ist ein Unterordner `<aufgabe>` oder `<aufgabe>-<zusatz>` (z. B. wissen-1) mit
 * page.html und report.md. Die erwarteten Komponenten sieht der Agent nie (wie bei Astryx).
 *
 * Punkte (100 ist das Ziel): je Fehler −15, je Warnung −3, Überlauf −20 je Breite, je fehlende
 * erwartete Komponente −8, Bericht fehlt −10, erwartete Lücke im Bericht nicht genannt −10.
 * Platzhalter ([Titel 1]) zählen nicht, wenn der Bericht sie als Platzhalter nennt.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as api from '../src/core/api.js';
import { findChrome } from '../src/core/inspect.js';
import { COMPONENTS } from '../src/core/registry.js';

const TASKS = JSON.parse(readFileSync(new URL('./tasks.json', import.meta.url), 'utf8'));
const [dir] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const json = process.argv.includes('--json');
if (!dir) {
	console.error('Ordner mit Läufen angeben: node evals/score.js <ordner>');
	process.exit(1);
}
const chrome = Boolean(findChrome());

/** @param {string} run */
function score(run) {
	const task = TASKS.find((/** @type {any} */ t) => run === t.id || run.startsWith(`${t.id}-`));
	const page = join(dir, run, 'page.html');
	if (!task || !existsSync(page)) return null;
	const html = readFileSync(page, 'utf8');
	const report = existsSync(join(dir, run, 'report.md'))
		? readFileSync(join(dir, run, 'report.md'), 'utf8')
		: '';
	const { findings } = api.check(html);
	const errors = findings.filter((f) => f.level === 'error');
	// Platzhalter sind ehrlich, wenn der Bericht sie nennt (die Aufgaben liefern keine echten Texte).
	const honest = /platzhalter/i.test(report);
	const warnings = findings.filter(
		(f) => f.level === 'warn' && !(honest && f.rule === 'zds/placeholder-text')
	);
	const used = new Set(
		[...html.matchAll(/class="([^"]*)"/g)]
			.flatMap((m) => m[1].split(/\s+/))
			.filter((c) => /^z-[a-z-]+$/.test(c))
	);
	// Wurzelklasse je Komponente (die Toast Message heißt im CSS z-notification).
	const roots = new Map([...COMPONENTS.values()].map(({ def }) => [def.slug, def.root]));
	const missing = task.expect.filter((/** @type {string} */ slug) => !used.has(roots.get(slug)));
	const gapsUnnamed = task.gaps.filter(
		(/** @type {string} */ g) => !new RegExp(g, 'i').test(report)
	);
	const view = chrome ? api.inspect(html) : null;
	const overflow = view ? view.views.filter((v) => v.overflow).map((v) => v.width) : [];
	const points = Math.max(
		0,
		100 -
			15 * errors.length -
			3 * warnings.length -
			20 * overflow.length -
			8 * missing.length -
			(report ? 0 : 10) -
			10 * gapsUnnamed.length
	);
	return {
		run,
		task: task.id,
		points,
		errors: errors.map((f) => f.rule),
		warnings: warnings.map((f) => f.rule),
		overflow,
		missing,
		gapsUnnamed,
		report: Boolean(report),
		viewed: view ? 'ja' : 'ungeprüft (kein Chrome)',
		// Bildschirmfotos zum Ansehen: Punkte allein zeigen nicht, ob die Seite gut aussieht.
		shots: view ? view.views.map((v) => v.png).filter(Boolean) : []
	};
}

const results = readdirSync(dir, { withFileTypes: true })
	.filter(
		(d) => d.isDirectory() || (d.isSymbolicLink() && statSync(join(dir, d.name)).isDirectory())
	)
	.map((d) => score(d.name))
	.filter(Boolean);
if (json) console.log(JSON.stringify(results, null, 2));
else {
	for (const r of /** @type {any[]} */ (results))
		console.log(
			[
				`${r.run.padEnd(24)} ${String(r.points).padStart(3)} Punkte`,
				r.errors.length ? `Fehler: ${r.errors.join(', ')}` : '',
				r.warnings.length ? `Warnungen: ${r.warnings.join(', ')}` : '',
				r.overflow.length ? `Überlauf bei ${r.overflow.join(', ')} px` : '',
				r.missing.length ? `fehlt: ${r.missing.join(', ')}` : '',
				r.gapsUnnamed.length ? `Lücke nicht genannt: ${r.gapsUnnamed.join(', ')}` : '',
				r.shots.length ? `\n    Bilder: ${r.shots.join(' ')}` : ''
			]
				.filter(Boolean)
				.join('  ')
		);
	const all = /** @type {any[]} */ (results).map((r) => r.points);
	if (all.length)
		console.log(
			`\nMittel ${Math.round(all.reduce((a, b) => a + b, 0) / all.length)} Punkte aus ${all.length} Läufen`
		);
}
