// @ts-check
/**
 * A/B-Messung der Ideen aus src/core/experiments.js: dieselben schweren Aufgaben (tasks-ab.json) mit
 * der Basis und mit je einer Idee, jeder Agent nur über den MCP-Server (wie in README.md). Danach
 * Bewertung mit score.js (für alle Varianten mit DENSELBEN Regeln) und ein blinder Paarvergleich der
 * Bilder durch ein zweites Modell. Ergebnis: <out>/ergebnis.md und <out>/ergebnis.json.
 *
 *   node evals/ab.mjs                         Plan zeigen (nichts läuft, nichts kostet)
 *   node evals/ab.mjs --run                   Agenten starten, bewerten, vergleichen
 *   node evals/ab.mjs --score-only <out>      nur bewerten und vergleichen (Läufe liegen schon da)
 *
 * Angaben: --variants base,examples,no-margin,strict-layout  --tasks ab-autorin,…  --runs 2
 *          --model sonnet  --judge haiku  --jobs 4  --out evals/runs/ab-<datum>  --max-turns 60
 *
 * Braucht die claude-CLI (angemeldet) und Chrome. Kosten grob: Läufe × 0,2–0,4 $ (Sonnet), dazu
 * Paarvergleiche × 0,01 $ (Haiku). Die Zahl der Läufe steht im Plan, bevor etwas startet.
 */
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (/** @type {string} */ name, /** @type {string} */ fallback) => {
	const i = args.indexOf(`--${name}`);
	return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};
const TASKS = JSON.parse(readFileSync(join(REPO, 'evals/tasks-ab.json'), 'utf8'));
const variants = opt('variants', 'base,examples,no-margin,strict-layout').split(',');
const taskIds = opt('tasks', TASKS.map((/** @type {any} */ t) => t.id).join(',')).split(',');
const runs = Number(opt('runs', '2'));
const model = opt('model', 'sonnet');
const judge = opt('judge', 'haiku');
const jobs = Number(opt('jobs', '4'));
const maxTurns = opt('max-turns', '60');
const scoreOnly = args.includes('--score-only');
const out = resolve(
	scoreOnly
		? (args[args.indexOf('--score-only') + 1] ?? '')
		: opt(
				'out',
				join(
					REPO,
					'evals/runs',
					`ab-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}`
				)
			)
);
// Bewertet wird immer mit allen Messregeln, damit keine Variante strenger gemessen wird als die andere.
const SCORE_EXP = 'sibling,no-margin,layout2';

/** Auftrag an den Agenten, wie in evals/README.md (Runden vom 27./28.11.). */
const brief = (
	/** @type {string} */ dir,
	/** @type {string} */ prompt
) => `Du bist ein KI-Assistent, der für ZEIT ONLINE eine Seite mit dem ZEIT-Designsystem baut. Dein
einziger Zugang zum Designsystem ist sein MCP-Server über das Skript ./zds-mcp im Arbeitsordner:
  ./zds-mcp init | tools | resources | prompts
  ./zds-mcp call <werkzeug> '<json>'      ./zds-mcp read <uri>      ./zds-mcp prompt <name> '<json>'
Bilder aus Werkzeugen speichert das Skript als PNG und nennt den Pfad; sieh sie mit deinem
Lese-Werkzeug an. Große JSON-Argumente mit node bauen:
./zds-mcp call zds_check "$(node -e 'console.log(JSON.stringify({html:require("fs").readFileSync("page.html","utf8")}))')"
Arbeitsordner: ${dir} — nur dort arbeiten, keine Dateien des Designsystems direkt lesen, kein Netz.

Auftrag: ${prompt}
Halte dich an die Regeln des Designsystems und erfinde nichts. Binde CSS, Skripte und Icons so
ein, wie es das Designsystem vorgibt.

Schreib zum Schluss report.md (Deutsch, knapp): Tabelle Element / Komponente oder „Lücke“ /
Begründung; dann „Geprüft“, „Ungeprüft“, „Lücken“ und die Liste „Benutzt und erfunden“ aus zds_usage.
Höchstens etwa 45 Werkzeugaufrufe.`;

const plan = variants.flatMap((variant) =>
	taskIds.flatMap((task) =>
		Array.from({ length: runs }, (_, i) => ({
			variant,
			task,
			n: i + 1,
			dir: join(out, variant, `${task}-${i + 1}`)
		}))
	)
);

if (!scoreOnly) {
	console.log(
		`A/B-Plan: ${variants.length} Varianten × ${taskIds.length} Aufgaben × ${runs} Läufe = ${plan.length} Agentenläufe (${model}), Ordner ${out}`
	);
	for (const v of variants) console.log(`  ${v.padEnd(14)} ZDS_EXP=${v === 'base' ? '(leer)' : v}`);
	if (!args.includes('--run')) {
		console.log('\nNichts gestartet. Mit --run starten.');
		process.exit(0);
	}
	await runAgents();
}
const scores = scoreAll();
const pairs = judgeAll(scores);
writeReport(scores, pairs);

async function runAgents() {
	const queue = [...plan];
	const one = async (/** @type {(typeof plan)[0]} */ p) => {
		if (existsSync(join(p.dir, 'page.html'))) return;
		mkdirSync(p.dir, { recursive: true });
		const exp = p.variant === 'base' ? '' : p.variant;
		const wrapper = join(p.dir, 'zds-mcp');
		writeFileSync(
			wrapper,
			`#!/bin/sh\nZDS_EXP="${exp}" exec node "${join(REPO, 'evals/mcp-client.js')}" "$@"\n`
		);
		chmodSync(wrapper, 0o755);
		const task = TASKS.find((/** @type {any} */ t) => t.id === p.task);
		const started = Date.now();
		await new Promise((done) => {
			const child = spawn(
				'claude',
				[
					'-p',
					brief(p.dir, task.prompt),
					'--model',
					model,
					'--output-format',
					'json',
					'--max-turns',
					maxTurns,
					'--allowedTools',
					'Bash(./zds-mcp:*)',
					'Bash(node:*)',
					'Read',
					'Write',
					'Edit'
				],
				{ cwd: p.dir, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ZDS_EXP: exp } }
			);
			let stdout = '';
			child.stdout.on('data', (d) => (stdout += d));
			child.on('close', () => {
				writeFileSync(join(p.dir, 'agent.json'), stdout);
				done(null);
			});
		});
		console.log(
			`fertig ${p.variant}/${p.task}-${p.n} nach ${Math.round((Date.now() - started) / 1000)} s`
		);
	};
	await Promise.all(
		Array.from({ length: jobs }, async () => {
			for (let p = queue.shift(); p; p = queue.shift()) await one(p);
		})
	);
}

/** score.js je Variante, immer mit denselben Messregeln. */
function scoreAll() {
	/** @type {Record<string, any[]>} */
	const byVariant = {};
	for (const v of variants) {
		const dir = join(out, v);
		if (!existsSync(dir)) continue;
		const r = spawnSync(process.execPath, [join(REPO, 'evals/score.js'), dir, '--json'], {
			encoding: 'utf8',
			env: { ...process.env, ZDS_EXP: SCORE_EXP },
			maxBuffer: 50 * 1024 * 1024
		});
		/** @type {any[]} */
		let rows = [];
		try {
			rows = JSON.parse(r.stdout);
		} catch {
			console.error(`score.js für ${v} lieferte kein JSON: ${r.stderr.slice(0, 300)}`);
		}
		for (const row of rows) {
			const meta = readAgent(join(dir, row.run));
			row.cost = meta.cost;
			row.turns = meta.turns;
			row.layoutWarnings = row.layout.length;
		}
		byVariant[v] = rows;
	}
	return byVariant;
}

/** Kosten und Züge aus der JSON-Ausgabe der claude-CLI. @param {string} dir */
function readAgent(dir) {
	try {
		const j = JSON.parse(readFileSync(join(dir, 'agent.json'), 'utf8'));
		return { cost: j.total_cost_usd ?? null, turns: j.num_turns ?? null };
	} catch {
		return { cost: null, turns: null };
	}
}

/**
 * Blinder Paarvergleich: je Aufgabe und Lauf das Bild der Basis gegen das der Idee (1280 px), in
 * zufälliger Reihenfolge, ohne Namen. Das Modell sieht nur die zwei Bilder.
 * @param {Record<string, any[]>} scores
 */
function judgeAll(scores) {
	const base = scores.base ?? [];
	/** @type {any[]} */
	const pairs = [];
	for (const v of variants.filter((x) => x !== 'base'))
		for (const row of scores[v] ?? []) {
			const other = base.find((b) => b.run === row.run);
			const shotA = other?.shots?.find((/** @type {string} */ s) => s.includes('1280'));
			const shotB = row.shots?.find((/** @type {string} */ s) => s.includes('1280'));
			if (!shotA || !shotB) continue;
			const flip = Math.random() < 0.5;
			const [first, second] = flip ? [shotB, shotA] : [shotA, shotB];
			// Feste Dimensionen 0–4 statt nur „welches ist besser“ (Microsoft Mini-Foundry: drei bis fünf
			// stabile Dimensionen; eine Gesamtzahl verdeckt, wo es hakt).
			const prompt = `Zwei Entwürfe derselben Seite für ZEIT ONLINE, als Bilder: Bild 1 ${first} und Bild 2 ${second}. Sieh dir beide mit dem Lese-Werkzeug an und bewerte jedes Bild in vier Dimensionen von 0 (schlecht) bis 4 (sehr gut):
- gruppierung: Zusammengehöriges steht nah beieinander, Gruppen sind klar getrennt
- rhythmus: Abstände wirken ruhig und folgen einem Muster
- gleichfoermigkeit: gleiche Elemente in einer Reihe sind gleich gebaut und gleich hoch
- lesbarkeit: nichts abgeschnitten oder überlappend, Text gut lesbar, klare Hierarchie
Antworte NUR mit JSON: {"bild1": {"gruppierung": 0-4, "rhythmus": 0-4, "gleichfoermigkeit": 0-4, "lesbarkeit": 0-4}, "bild2": {…}, "besser": 1 oder 2 oder 0 für gleich gut, "grund": "ein Satz"}`;
			const r = spawnSync(
				'claude',
				[
					'-p',
					prompt,
					'--model',
					judge,
					'--allowedTools',
					'Read',
					'--add-dir',
					dirname(first),
					'--add-dir',
					dirname(second),
					'--output-format',
					'json'
				],
				{
					encoding: 'utf8',
					maxBuffer: 10 * 1024 * 1024
				}
			);
			/** @type {any} */
			let verdict = { besser: null, grund: 'keine Antwort' };
			try {
				const text = JSON.parse(r.stdout).result ?? '';
				verdict = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
			} catch {}
			// Bild 1 ist die Basis, außer bei flip.
			const [dimsBase, dimsVariant] = flip
				? [verdict.bild2, verdict.bild1]
				: [verdict.bild1, verdict.bild2];
			const winner =
				verdict.besser === 0
					? 'gleich'
					: verdict.besser !== 1 && verdict.besser !== 2
						? null
						: (verdict.besser === 1) !== flip
							? 'base'
							: v;
			pairs.push({
				variant: v,
				run: row.run,
				winner,
				reason: verdict.grund,
				dimsBase,
				dimsVariant,
				shots: { base: shotA, variant: shotB }
			});
		}
	return pairs;
}

/** @param {Record<string, any[]>} scores @param {any[]} pairs */
function writeReport(scores, pairs) {
	const mean = (/** @type {number[]} */ xs) =>
		xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN;
	const fmt = (/** @type {number} */ n, d = 1) => (Number.isFinite(n) ? n.toFixed(d) : '–');
	const passed = (/** @type {any} */ r) => !r.errors.length && !r.overflow.length;
	const DIMS = ['gruppierung', 'rhythmus', 'gleichfoermigkeit', 'lesbarkeit'];
	const lines = [
		`# A/B-Messung ${new Date().toISOString().slice(0, 10)}`,
		'',
		`Aufgaben: ${taskIds.join(', ')} · ${runs} ${runs === 1 ? 'Lauf' : 'Läufe'} je Aufgabe · Agent ${model} · Vergleich ${judge}. Bewertet mit ZDS_EXP=${SCORE_EXP}.`,
		'',
		'Bestanden heißt: kein Fehler aus check und kein Überlauf. Das ist eine Sperre, die keine andere Zahl ausgleicht (wie Mini-Foundry).',
		'',
		'| Variante | bestanden | Punkte | Befunde check | Layout-Befunde | erfundene Klassen | Züge | Kosten $ | Paarvergleich gegen Basis |',
		'|---|---|---|---|---|---|---|---|---|'
	];
	for (const v of variants) {
		const rows = scores[v] ?? [];
		const p = pairs.filter((x) => x.variant === v);
		const wins = p.filter((x) => x.winner === v).length;
		const losses = p.filter((x) => x.winner === 'base').length;
		lines.push(
			`| ${v} | ${rows.filter(passed).length}/${rows.length} | ${fmt(mean(rows.map((r) => r.points)))} | ${fmt(mean(rows.map((r) => r.errors.length + r.warnings.length)))} | ${fmt(mean(rows.map((r) => r.layoutWarnings)))} | ${fmt(mean(rows.map((r) => r.invented.ownClasses.length)))} | ${fmt(mean(rows.map((r) => r.turns).filter((x) => x != null)), 0)} | ${fmt(mean(rows.map((r) => r.cost).filter((x) => x != null)), 2)} | ${v === 'base' ? '–' : `${wins} besser · ${losses} schlechter · ${p.length - wins - losses} gleich/offen`} |`
		);
	}
	lines.push(
		'',
		'Entscheidungsregel: Eine Idee bleibt, wenn sie im Mittel besser ist und bei keiner Aufgabe deutlich schlechter. Knappe Fälle mit einem dritten Lauf nachmessen (--runs 3, schon vorhandene Läufe werden übersprungen).',
		'',
		'## Je Aufgabe',
		''
	);
	for (const t of taskIds) {
		lines.push(
			`- **${t}**: ${variants.map((v) => `${v} ${fmt(mean((scores[v] ?? []).filter((r) => r.task === t).map((r) => r.points)), 0)}`).join(' · ')}`
		);
	}
	lines.push(
		'',
		'## Dimensionen (0–4, Mittel aus dem Paarvergleich: Idee / Basis derselben Läufe)',
		'',
		`| Variante | ${DIMS.join(' | ')} |`,
		`|---|${DIMS.map(() => '---').join('|')}|`,
		...variants
			.filter((v) => v !== 'base')
			.map((v) => {
				const p = pairs.filter((x) => x.variant === v && x.dimsBase && x.dimsVariant);
				return `| ${v} | ${DIMS.map((d) => `${fmt(mean(p.map((x) => Number(x.dimsVariant[d]))))} / ${fmt(mean(p.map((x) => Number(x.dimsBase[d]))))}`).join(' | ')} |`;
			}),
		'',
		'## Schwächste Läufe zum Ansehen',
		'',
		...variants.flatMap((v) =>
			[...(scores[v] ?? [])]
				.sort((a, b) => Number(passed(a)) - Number(passed(b)) || a.points - b.points)
				.slice(0, 2)
				.map(
					(r) =>
						`- ${v} ${r.run}: ${passed(r) ? 'bestanden' : 'nicht bestanden'}, ${r.points} Punkte${r.errors.length ? `, Fehler ${r.errors.join(', ')}` : ''}${r.overflow.length ? `, Überlauf ${r.overflow.join('/')} px` : ''}${r.layout.length ? `, Layout ${r.layout.slice(0, 4).join(', ')}` : ''}${r.shots?.length ? `\n  Bilder: ${r.shots.join(' ')}` : ''}`
				)
		),
		'',
		'## Gründe aus dem Paarvergleich',
		'',
		...pairs.map((p) => `- ${p.variant} ${p.run}: ${p.winner ?? 'offen'} – ${p.reason}`)
	);
	mkdirSync(out, { recursive: true });
	writeFileSync(join(out, 'ergebnis.md'), `${lines.join('\n')}\n`);
	writeFileSync(
		join(out, 'ergebnis.json'),
		JSON.stringify({ variants, taskIds, runs, scores, pairs }, null, 2)
	);
	console.log(lines.join('\n'));
}
