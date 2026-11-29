#!/usr/bin/env node
// @ts-check
/**
 * zds — die CLI des ZEIT-Designsystems. Dünne Hülle um src/core/api.js:
 * Argumente lesen, API aufrufen, als Text oder JSON-Umschlag ausgeben.
 */
import { execFileSync, spawn } from 'node:child_process';
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	statSync,
	writeFileSync
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import * as api from '../core/api.js';
import { FONTS_DIR, houseFontFaces } from '../core/fonts.js';
import { layoutLines } from '../core/inspect.js';
import { COMPONENTS_DIR } from '../core/registry.js';
import { parseItemSpec, previewPage, SNAPSHOT_SCRIPT } from '../core/preview.js';
import { COMMANDS, DEFAULT_DETAIL, DETAILS } from './commands.js';

const { values: opts, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		json: { type: 'boolean', default: false },
		detail: { type: 'string', default: DEFAULT_DETAIL },
		limit: { type: 'string' },
		set: { type: 'string', multiple: true },
		and: { type: 'string', multiple: true },
		html: { type: 'string' },
		theme: { type: 'string' },
		out: { type: 'string' },
		'no-open': { type: 'boolean', default: false },
		'no-shot': { type: 'boolean', default: false },
		state: { type: 'string' },
		list: { type: 'boolean', default: false },
		dir: { type: 'string', default: 'zds' },
		force: { type: 'boolean', default: false },
		group: { type: 'string' },
		label: { type: 'string' },
		name: { type: 'string' },
		category: { type: 'string' },
		svg: { type: 'boolean', default: false },
		to: { type: 'string' },
		http: { type: 'boolean', default: false },
		hook: { type: 'boolean', default: false },
		port: { type: 'string' },
		host: { type: 'string' },
		purpose: { type: 'string' },
		context: { type: 'string' },
		widths: { type: 'string' },
		sprite: { type: 'string' },
		type: { type: 'string' },
		document: { type: 'boolean', default: false },
		skeleton: { type: 'boolean', default: false },
		inner: { type: 'string' },
		slot: { type: 'string' },
		help: { type: 'boolean', short: 'h', default: false }
	}
});

const [command, ...args] = positionals;

/** @param {string} type @param {unknown} data @param {string} text */
function out(type, data, text) {
	process.stdout.write(opts.json ? `${JSON.stringify({ type, data }, null, 2)}\n` : `${text}\n`);
}

/** @param {unknown} err */
function fail(err) {
	const e = err instanceof api.ZdsError ? err : new api.ZdsError('ERR_INTERNAL', String(err));
	if (opts.json)
		process.stdout.write(
			`${JSON.stringify({ error: e.message, code: e.code, suggestions: e.suggestions }, null, 2)}\n`
		);
	else {
		process.stderr.write(`${e.code}: ${e.message}\n`);
		for (const s of e.suggestions) process.stderr.write(`  Meinten Sie: ${s.name}?\n`);
	}
	process.exit(1);
}

function help() {
	const width = Math.max(...COMMANDS.map((c) => c.name.length));
	return [
		'zds — ZEIT-Designsystem',
		'',
		...COMMANDS.map((c) => `  ${c.name.padEnd(width)}  ${c.summary}`),
		'',
		`Global: --json (Umschlag { type, data }), --detail ${DETAILS.join('|')} (Vorgabe ${DEFAULT_DETAIL})`,
		'Maschinenlesbar: zds manifest --json'
	].join('\n');
}

/** @param {string[]} pairs */
function parseSet(pairs) {
	/** @type {Record<string, string|boolean>} */
	const values = {};
	for (const pair of pairs) {
		const i = pair.indexOf('=');
		if (i < 1) throw new api.ZdsError('ERR_NO_INPUT', `--set erwartet key=value, bekam „${pair}“.`);
		const raw = pair.slice(i + 1);
		values[pair.slice(0, i)] = raw === 'true' ? true : raw === 'false' ? false : raw;
	}
	return values;
}

/**
 * So ruft ein Assistent diese CLI auf: im Projekt, das das Paket nutzt, über npx; im Repo des
 * Pakets selbst (noch nicht veröffentlicht) über den Pfad dieser Datei.
 */
function cliCall() {
	const self = fileURLToPath(import.meta.url);
	return self.includes(`${sep}node_modules${sep}`) ? 'npx --no-install zds' : `node ${self}`;
}

/**
 * Dateien zum Prüfen: eine Datei direkt, ein Ordner mit allem, was check lesen kann.
 * @param {string} path
 * @returns {string[]}
 */
function filesIn(path) {
	if (!existsSync(path)) throw new api.ZdsError('ERR_FILE_NOT_FOUND', `Nicht gefunden: ${path}`);
	if (!statSync(path).isDirectory()) return [path];
	return readdirSync(path, { withFileTypes: true }).flatMap((d) =>
		d.name.startsWith('.') || d.name === 'node_modules'
			? []
			: d.isDirectory()
				? filesIn(join(path, d.name))
				: api.HOOK_FILES.test(d.name)
					? [join(path, d.name)]
					: []
	);
}

/** @param {{ file: string, findings: import('../core/types.js').Finding[] }[]} files */
function findingsText(files) {
	return files
		.flatMap((f) =>
			f.findings.length
				? f.findings.map(
						(x) =>
							`${f.file}:${x.line ?? '?'}  ${x.level === 'error' ? 'Fehler ' : 'Warnung'}  ${x.rule}  ${x.message}${x.suggestion ? `\n    → ${x.suggestion}` : ''}`
					)
				: [`${f.file}: ok`]
		)
		.join('\n');
}

/**
 * `zds check --hook`: von Claude Code nach jedem Bearbeiten aufgerufen. Ohne Befund still;
 * mit Befund Exit-Code 2, damit Claude Code die Meldungen an den Assistenten zurückgibt.
 */
function hookCheck() {
	const result = api.hookCheck(readFileSync(0, 'utf8'), (f) => readFileSync(f, 'utf8'));
	if (!result?.findings.length) return;
	// Kurzer Pfad: Die Meldung landet bei jedem Bearbeiten im Gespräch des Assistenten.
	const file = relative(process.cwd(), result.file) || result.file;
	process.stderr.write(
		`zds check hat in ${file} etwas gefunden. Fehler beheben, Warnungen nur mit Begründung stehen lassen:\n${findingsText([{ ...result, file }])}\n`
	);
	process.exit(2);
}

const commands = {
	list() {
		const list = api.listComponents();
		out(
			'component-list',
			list,
			list
				.map((c) => `${c.slug.padEnd(12)} ${c.name} (${c.category}, ${c.status}) — ${c.summary}`)
				.join('\n')
		);
	},
	search() {
		const results = api.search(args.join(' '), { limit: opts.limit ? Number(opts.limit) : 10 });
		out(
			'search-results',
			results,
			results.length
				? results.map((r) => `${r.kind.padEnd(9)} ${r.name.padEnd(12)} ${r.summary}`).join('\n')
				: 'Keine Treffer.'
		);
	},
	inspect() {
		if (!args[0])
			throw new api.ZdsError('ERR_NO_INPUT', 'HTML-Datei angeben: zds inspect seite.html');
		filesIn(args[0]);
		const widths = (opts.widths ?? '320,1280')
			.split(',')
			.map(Number)
			.filter((n) => n > 0);
		const r = api.inspect(readFileSync(args[0], 'utf8'), {
			baseDir: dirname(resolve(args[0])),
			widths
		});
		out(
			'inspect-result',
			r,
			[
				...r.views.flatMap((v) => [
					`${v.width} px: ${v.overflow ? `läuft über (${v.pageWidth} px)` : 'passt'}${v.png ? `  Bild: ${v.png}` : ''}`,
					...layoutLines(v)
				]),
				...r.findings.map((f) => `Fehler  ${f.rule}  ${f.message}\n    → ${f.suggestion}`),
				r.houseFonts
					? ''
					: 'Hinweis: Hausschriften nicht geladen, die Bilder zeigen Systemschrift.',
				'Die Bilder ansehen: Passt die Reihenfolge, ist die Hauptaktion sofort erkennbar, ist nichts abgeschnitten?'
			]
				.filter(Boolean)
				.join('\n')
		);
		if (!r.ok) process.exitCode = 1;
	},
	suggest() {
		const s = api.suggest(args.join(' '), { limit: opts.limit ? Number(opts.limit) : 3 });
		const lines = s.candidates.map((c) =>
			[
				`${c.kind === 'template' ? 'Vorlage' : 'Komponente'} ${c.slug} (${c.name}, ${c.status}) — Sicherheit ${c.confidence}`,
				...c.reasons.map((r) => `  + ${r}`),
				...c.cautions.map((r) => `  ! Wann nicht: ${r}`)
			].join('\n')
		);
		out('suggestion', s, [`Ergebnis: ${s.result}`, ...lines, '', s.next].join('\n'));
	},
	tokens() {
		const list = api.tokens({ purpose: opts.purpose, query: args[0] });
		out(
			'tokens',
			list,
			list
				.map(
					(t) =>
						`${t.name.padEnd(36)} ${t.purpose.padEnd(13)} ${t.tier.padEnd(8)} ${t.light}${t.dark && t.dark !== t.light ? ` / ${t.dark}` : ''}\n${t.use ? `${''.padEnd(37)}Zweck: ${t.use}\n` : ''}${''.padEnd(37)}${t.usedCount ? `genutzt in ${t.usedIn.join('; ')}${t.usedCount > t.usedIn.length ? ` und ${t.usedCount - t.usedIn.length} weiteren` : ''}` : 'im Paket nicht genutzt'}`
				)
				.join('\n') || 'Keine Tokens.'
		);
	},
	agents() {
		const list = api.agents({ run: cliCall() });
		if (args[0] !== 'install')
			return out(
				'agents',
				list.map(({ name, title, description, tools }) => ({ name, title, description, tools })),
				list.map((a) => `${a.name}  ${a.title}\n  ${a.description}`).join('\n\n') +
					'\n\nMit „zds agents install“ nach .claude/agents/ schreiben (Claude Code). Andere Assistenten: als MCP-Prompts im Server.'
			);
		const dir = resolve(opts.to ?? join('.claude', 'agents'));
		mkdirSync(dir, { recursive: true });
		const written = list.map((a) => {
			const file = join(dir, a.file);
			const before = existsSync(file) ? readFileSync(file, 'utf8') : null;
			if (before !== a.content) writeFileSync(file, a.content);
			return { file, changed: before !== a.content };
		});
		out(
			'agents',
			written,
			written.map((w) => `${w.changed ? '+' : '='} ${w.file}`).join('\n') +
				'\n\nBeide Agenten lesen und prüfen nur, sie schreiben keine Dateien. Wirkt ab der nächsten Sitzung von Claude Code.'
		);
	},
	imagine() {
		const b = api.imagine(args.join(' '));
		if (b.type === 'exists') return out('draft-brief', b, b.text);
		const list = (/** @type {{ name: string, use: string }[]} */ t) =>
			t.map((x) => `  ${x.name}  ${x.use}`);
		out(
			'draft-brief',
			b,
			[
				`Entwurf für: ${b.idea} (nicht im System)`,
				b.existing.length
					? `\nErst prüfen, ob eine passt: ${b.existing.map((e) => `${e.slug} (${e.confidence})`).join(', ')}`
					: '',
				...b.knownGaps.map((g) => `Bekannte Lücke: ${g}`),
				b.compose.length ? '\nZusammensetzen aus:' : '',
				...b.compose.map((c) => `- ${c.slug} für „${c.forPart}“`),
				`Grundbausteine: ${b.basics}`,
				'\nTokens Text:',
				...list(b.tokens.text),
				'Flächen:',
				...list(b.tokens.surface),
				'Linien:',
				...list(b.tokens.border),
				'Abstände:',
				...list(b.tokens.space),
				'Schrift:',
				...list(b.tokens.type),
				'\nRegeln:',
				...b.rules.map((r) => `- ${r}`),
				'\nGeschmack (so soll es aussehen):',
				...b.taste.map((r) => `- ${r}`),
				`\nMarkup: ${b.markup}`,
				`\n${b.next}`
			]
				.filter((l) => l !== '')
				.join('\n')
		);
	},
	gap() {
		const entry = api.gapEntry(args.join(' '), { context: opts.context ?? '' });
		const file = resolve(opts.to ?? 'zds-luecken.md');
		const before = existsSync(file)
			? readFileSync(file, 'utf8')
			: '# Lücken im Designsystem\n\nElemente ohne passenden Baustein. Gesammelt mit zds gap, entschieden von Menschen.\n';
		writeFileSync(file, `${before.trimEnd()}\n\n${entry.markdown}`);
		out('gap', { file, ...entry }, `+ ${file}\n\n${entry.markdown}`);
	},
	component() {
		out(
			'component',
			api.component(args[0], { detail: opts.detail }),
			api.componentDoc(args[0], { detail: opts.detail })
		);
	},
	render() {
		const values = parseSet(opts.set ?? []);
		// --inner: Markup aus einer Datei oder von stdin (-) in die Stelle des Behälters setzen.
		const inner = opts.inner
			? readFileSync(opts.inner === '-' ? 0 : resolve(opts.inner), 'utf8').trimEnd()
			: '';
		const html = api.render(args[0], values, {
			state: opts.state,
			children: inner ? { [opts.slot ?? 'Inhalt']: [inner] } : undefined
		});
		const kept = api.keptDefaults(args[0], values);
		out('markup', { slug: args[0], html, keptDefaults: kept }, html);
		// Hinweis auf stderr: Das Markup auf stdout bleibt sauber zum Weiterleiten.
		if (kept.length && !opts.json)
			process.stderr.write(
				`Noch Vorgabetext (mit --set ersetzen, wenn er nicht passt): ${kept.map((k) => `${k.key}="${k.value}"`).join(', ')}\n`
			);
	},
	preview() {
		const dist = fileURLToPath(new URL('../../dist/', import.meta.url));
		const read = (/** @type {string} */ file) => {
			if (!existsSync(join(dist, file)))
				throw new api.ZdsError(
					'ERR_NOT_BUILT',
					`${file} fehlt in dist/. Einmal „npm run build“ ausführen, dann geht die Vorschau.`
				);
			return readFileSync(join(dist, file), 'utf8');
		};
		const theme = opts.theme === 'dark' ? 'dark' : 'light';
		/** @type {{ html: string, caption?: string }[]} */
		const items = [];
		let title = 'Entwurf';
		if (opts.html) {
			if (!existsSync(opts.html))
				throw new api.ZdsError('ERR_NO_INPUT', `Die Datei „${opts.html}“ gibt es nicht.`);
			const html = readFileSync(opts.html, 'utf8');
			// Nur der Inhalt zählt: Ein mitgeliefertes Seitengerüst würde eigenes CSS einschleppen.
			items.push({ html: (/<body[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1] ?? html).trim() });
		} else {
			if (!args[0])
				throw new api.ZdsError(
					'ERR_NO_INPUT',
					'zds preview braucht eine Komponente (zds preview button) oder --html <datei>.'
				);
			const specs = [
				{ slug: args[0], pairs: opts.set ?? [], state: opts.state },
				...(opts.and ?? []).map((spec) => ({ ...parseItemSpec(spec), state: undefined }))
			];
			for (const spec of specs) {
				const caption = ['zds render', spec.slug, ...spec.pairs.map((pair) => `--set ${pair}`)];
				if (spec.state) caption.push(`--state ${spec.state}`);
				items.push({
					html: api.render(spec.slug, parseSet(spec.pairs), { state: spec.state }),
					caption: caption.join(' ')
				});
			}
			title = [...new Set(specs.map((spec) => api.entry(spec.slug).def.name))].join(' + ');
		}
		const markup = items.map((item) => item.html).join('\n');
		const fontFaces = houseFontFaces((file) => `file://${join(FONTS_DIR, file)}`);
		const pageInput = {
			title,
			items,
			theme,
			tokensCss: read('tokens.css'),
			componentsCss: read('zds.css'),
			stageThemesCss: read('stage-themes.css'),
			// Volles Sprite; Partnerlogos (svg-logo-…) stehen dort nicht und kommen gezielt dazu.
			sprite: /<use\b/.test(markup)
				? read('icons-sprite.svg') +
					((m) => (m.length ? api.iconSprite({ names: [...new Set(m)] }) : ''))(
						[...markup.matchAll(/#(svg-logo-[\w-]+)/g)]
							.map((x) => x[1])
							.filter((id) => id !== 'svg-logo-zeit')
					)
				: '',
			behaviors: existsSync(join(dist, 'behaviors.js')) ? read('behaviors.js') : '',
			fontFaces,
			packageLabel: `Version ${api.manifest().version}`
		};
		const page = previewPage(pageInput);
		const name = (opts.html ? 'entwurf' : [args[0], ...(opts.set ?? [])].join('-'))
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '')
			.slice(0, 60);
		const file = resolve(opts.out ?? join(tmpdir(), 'zds-preview', `${name}.html`));
		mkdirSync(resolve(file, '..'), { recursive: true });
		writeFileSync(file, page);
		// Bild und Vektorgrafik für Oberflächen, die die Vorschau direkt beim Chat zeigen. Braucht Chrome; ohne geht es ohne.
		/** @type {{ svg?: string, png?: string, width?: number, height?: number }} */
		const shot = {};
		const chrome = [
			process.env.CHROME,
			'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
			'/usr/bin/google-chrome',
			'/usr/bin/chromium-browser',
			'/usr/bin/chromium'
		].find((path) => path && existsSync(path));
		if (chrome && !opts['no-shot']) {
			const bare = { ...pageInput, bare: true };
			const bareFile = file.replace(/\.html$/, '.buehne.html');
			const run = (/** @type {string[]} */ flags) =>
				execFileSync(
					chrome,
					[
						'--headless=new',
						'--disable-gpu',
						'--hide-scrollbars',
						'--allow-file-access-from-files',
						...flags
					],
					{ encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 30000 }
				);
			try {
				writeFileSync(bareFile, previewPage({ ...bare, script: SNAPSHOT_SCRIPT }));
				const dom = run(['--virtual-time-budget=3000', '--dump-dom', `file://${bareFile}`]);
				const raw = /data-shot="([^"]*)"/.exec(dom)?.[1];
				if (raw) {
					const data = JSON.parse(
						raw
							.replace(/&quot;/g, '"')
							.replace(/&lt;/g, '<')
							.replace(/&gt;/g, '>')
							.replace(/&amp;/g, '&')
					);
					shot.svg = file.replace(/\.html$/, '.svg');
					shot.width = data.width;
					shot.height = data.height;
					writeFileSync(shot.svg, data.svg);
					writeFileSync(bareFile, previewPage(bare));
					shot.png = file.replace(/\.html$/, '.png');
					run([
						`--window-size=${data.width},${data.height}`,
						'--default-background-color=00000000',
						`--screenshot=${shot.png}`,
						`file://${bareFile}`
					]);
				}
			} catch {
				// Die Vorschau im Browser reicht; Bild und Vektorgrafik sind eine Zugabe.
			}
		}
		const opened = !opts['no-open'];
		if (opened) {
			const [cmd, cmdArgs] =
				process.platform === 'darwin'
					? ['open', [file]]
					: process.platform === 'win32'
						? ['cmd', ['/c', 'start', '', file]]
						: ['xdg-open', [file]];
			spawn(String(cmd), /** @type {string[]} */ (cmdArgs), {
				detached: true,
				stdio: 'ignore'
			}).unref();
		}
		out(
			'preview',
			{
				file,
				opened,
				theme,
				title,
				...shot,
				items: items.map((item) => item.caption ?? 'eigenes Markup')
			},
			`${opened ? 'Vorschau im Browser geöffnet' : 'Vorschau geschrieben'}: ${file}${shot.svg ? `\nVektorgrafik: ${shot.svg}\nBild: ${shot.png}` : ''}`
		);
	},
	docs() {
		if (opts.list || !args[0]) {
			const list = api.listDocs();
			return out(
				'doc-list',
				list,
				list.map((d) => `${d.slug.padEnd(16)} ${d.title} — ${d.summary}`).join('\n')
			);
		}
		const d = api.docs(args[0]);
		out('doc', d, `# ${d.title}\n\n> ${d.summary}\n\n${d.body}`);
	},
	icon() {
		if (opts.sprite) {
			const svg = api.iconSprite({
				names: opts.sprite
					.split(',')
					.map((n) => n.trim())
					.filter(Boolean)
			});
			return out('icon-sprite', { svg }, svg);
		}
		if (opts.list || !args[0]) {
			const list = api.listIcons({ group: opts.group });
			return out(
				'icon-list',
				list,
				list.map((i) => `${i.group.padEnd(13)} ${i.name.padEnd(24)} ${i.title}`).join('\n')
			);
		}
		const i = api.icon(args[0], { group: opts.group, label: opts.label });
		const note = i.alternatives.length
			? `\n(auch in: ${i.alternatives.join(', ')} — mit --group wählen)`
			: '';
		out('icon', i, (opts.svg || !i.spriteId ? i.svg : i.markup) + note);
	},
	build() {
		const kit = api.build(args.join(' '));
		if (kit.type === 'playbook')
			return out(
				'build',
				kit,
				[
					kit.title,
					'',
					...kit.steps.map(
						(s, i) => `${i + 1}. ${s.title}: ${s.command}${s.text ? `\n   ${s.text}` : ''}`
					),
					'',
					'Regeln:',
					...kit.rules.map((r) => `- ${r}`)
				].join('\n')
			);
		// Das Gerüst ersetzt die Listen der Blocks und Komponenten: Wo ein Teil hingehört, steht je Teil.
		const notes = new Map((kit.skeleton?.notes ?? []).map((n) => [n.part, n.note]));
		const known = new Map(kit.gaps.map((g) => [g.part, g.known[0]]));
		const read = [
			...kit.blocks.map((b) => b.name).map((n) => `zds template ${n}`),
			kit.components.length
				? `zds component <slug> --detail brief für ${kit.components.map((c) => c.slug).join(', ')}`
				: ''
		].filter(Boolean);
		out(
			'build',
			kit,
			[
				`Start (${kit.start.basis}${kit.start.fit != null ? `, Passung ${kit.start.fit}` : ''}): ${kit.start.title} — ${kit.start.command}`,
				kit.start.reason ? `  ${kit.start.reason}` : '',
				...kit.alternatives.map((a) => `  oder: ${a.title} — ${a.command}`),
				kit.skeleton
					? `\nGerüst (${kit.skeleton.basis === 'template' ? `Vorlage ${kit.skeleton.name}; Reihenfolge und Abstände behalten` : 'Vorschlag aus den Teilen, nach den Seiten-Vorlagen'}):`
					: '',
				...(kit.skeleton?.lines ?? []),
				'\nJe Teil:',
				...kit.parts.map((p) => {
					const result =
						p.result === 'vorlage'
							? 'steckt schon in der Vorlage'
							: p.result === 'keine'
								? 'Lücke'
								: p.result;
					const note = notes.get(p.part);
					const gap = known.get(p.part);
					return `- ${p.part}: ${result}${p.top ? ` → ${p.top}` : ''}${note && !result.startsWith(note) ? `; ${note}` : ''}${gap ? ` (${gap})` : ''}`;
				}),
				read.length ? `Nachlesen: ${read.join('; ')}` : '',
				kit.ideas.length
					? `\nVorschläge (stehen auf der Vorlage wie auf zeit.de, nicht verlangt; erst fragen): ${kit.ideas.map((i) => i.slug).join(', ')}`
					: '',
				kit.hint ? `\nHinweis: ${kit.hint}` : '',
				`\n${kit.next}`
			]
				.filter((l) => l !== '')
				.join('\n')
		);
	},
	template() {
		if (opts.list || !args[0]) {
			const kind = opts.type === 'page' || opts.type === 'block' ? opts.type : undefined;
			const list = api.listTemplates({ kind });
			return out(
				'template-list',
				list,
				list
					.map(
						(t) =>
							`${t.name.padEnd(20)} ${t.kind === 'page' ? 'Seite' : 'Block'}  ${t.title} — ${t.description}`
					)
					.join('\n')
			);
		}
		const t = api.template(args[0], {
			document: Boolean(opts.document),
			skeleton: Boolean(opts.skeleton)
		});
		out('template', t, opts.skeleton ? (t.skeleton ?? []).join('\n') : (t.document ?? t.html));
		if (t.notes.length && !opts.json) process.stderr.write(`${t.notes.join('\n')}\n`);
	},
	check() {
		if (opts.hook) return hookCheck();
		if (!args.length) throw new api.ZdsError('ERR_NO_INPUT', 'Datei angeben (oder - für stdin).');
		// Ordner werden durchsucht (ohne node_modules und versteckte Ordner).
		const files = args
			.flatMap((arg) => (arg === '-' ? ['-'] : filesIn(arg)))
			.map((file) => {
				const html = file === '-' ? readFileSync(0, 'utf8') : readFileSync(file, 'utf8');
				return { file, ...api.check(html, { type: file === '-' ? undefined : api.typeOf(file) }) };
			});
		const ok = files.every((f) => f.ok);
		out('check-result', { ok, files }, findingsText(files));
		if (!ok) process.exitCode = 1;
	},
	index() {
		const target = resolve(opts.to ?? 'AGENTS.md');
		if (args[0] !== 'install') {
			const text = api.index({ run: cliCall() });
			return out('index', { markdown: text }, text);
		}
		const before = existsSync(target) ? readFileSync(target, 'utf8') : '';
		const after = api.index({ run: cliCall(), existing: before });
		writeFileSync(target, after);
		// Claude Code liest CLAUDE.md, nicht AGENTS.md: Fehlt der Verweis, sagen, was zu tun ist.
		const claude = join(dirname(target), 'CLAUDE.md');
		const hint =
			existsSync(claude) && !readFileSync(claude, 'utf8').includes('AGENTS.md')
				? [
						'',
						`Claude Code liest CLAUDE.md. Dort die Zeile @AGENTS.md ergänzen, damit es das Verzeichnis kennt.`
					]
				: [];
		out(
			'index',
			{ file: target, changed: before !== after },
			[
				before === after ? `= ${target} (unverändert)` : `${before ? '~' : '+'} ${target}`,
				'',
				'Das Kurzverzeichnis steht zwischen den zds-Marken. Nach einem Update des Pakets diesen Befehl wieder ausführen.',
				...hint
			].join('\n')
		);
	},
	hook() {
		const file = resolve(opts.to ?? join('.claude', 'settings.json'));
		const before = existsSync(file) ? readFileSync(file, 'utf8') : '';
		/** @type {Record<string, any>} */
		let settings = {};
		try {
			settings = before.trim() ? JSON.parse(before) : {};
		} catch {
			throw new api.ZdsError(
				'ERR_INVALID_SETTINGS',
				`${file} ist kein gültiges JSON. Erst reparieren, dann noch einmal.`
			);
		}
		const result = api.hook({ run: cliCall(), settings });
		if (args[0] !== 'install')
			return out(
				'hook',
				result,
				JSON.stringify(
					{
						hooks: {
							PostToolUse: [
								{
									matcher: 'Edit|MultiEdit|Write',
									hooks: [{ type: 'command', command: result.command }]
								}
							]
						}
					},
					null,
					2
				)
			);
		if (result.changed) {
			mkdirSync(dirname(file), { recursive: true });
			writeFileSync(file, `${JSON.stringify(result.settings, null, 2)}\n`);
		}
		out(
			'hook',
			{ file, command: result.command, changed: result.changed },
			[
				result.changed ? `~ ${file}` : `= ${file} (Hook war schon eingetragen)`,
				'',
				`Nach jedem Bearbeiten einer HTML- oder Vorlagendatei läuft jetzt: ${result.command}`,
				'Meldungen gehen direkt an den Assistenten. Wirkt ab der nächsten Sitzung von Claude Code.'
			].join('\n')
		);
	},
	add() {
		const e = api.entry(args[0]);
		const target = join(opts.dir, e.def.slug);
		// Mit den Komponenten, deren Klassen im Markup stecken: Ohne ihr CSS stünde es halb ungestylt da.
		const required = api.requiredComponents(e.def).map((d) => api.entry(d.slug));
		const files = [e, ...required].flatMap((x) =>
			[x.def.files.css, x.def.files.js]
				.filter((f) => typeof f === 'string')
				.map((f) => ({ from: join(x.dir, f), to: join(opts.dir, x.def.slug, f), own: x === e }))
		);
		const written = [];
		// Nur die eigenen Dateien schützen; mitkopierte Bausteine, die schon da sind, bleiben stehen.
		for (const f of files)
			if (f.own && existsSync(f.to) && !opts.force)
				throw new api.ZdsError('ERR_FILE_EXISTS', `${f.to} existiert. Mit --force überschreiben.`);
		for (const f of files) {
			if (!f.own && existsSync(f.to) && !opts.force) continue;
			mkdirSync(dirname(f.to), { recursive: true });
			copyFileSync(f.from, f.to);
			written.push(f.to);
		}
		const example = join(target, `${e.def.slug}.example.html`);
		writeFileSync(example, `${api.render(e.def.slug)}\n`);
		written.push(example);
		out(
			'add-result',
			{ slug: e.def.slug, files: written },
			[
				...written.map((f) => `+ ${relative(process.cwd(), f) || f}`),
				'',
				required.length
					? `Mitkopiert, weil im Markup enthalten: ${required.map((x) => x.def.slug).join(', ')}.`
					: '',
				'Davor einbinden: dist/tokens.css (Tokens) und dist/layout.css (Seitenrand, Inhaltsbreite) aus @zeitonline/zds.'
			].join('\n')
		);
	},
	new() {
		// Schreibt ins Paket selbst — in einem installierten Paket (node_modules) wäre das sinnlos.
		if (COMPONENTS_DIR.includes(`${sep}node_modules${sep}`))
			throw new api.ZdsError(
				'ERR_NOT_IN_PACKAGE',
				'zds new legt Komponenten im Repo von @zeitonline/zds an, nicht in einem Projekt, das es nutzt.'
			);
		const result = api.newComponent(args[0], { name: opts.name, category: opts.category });
		const dir = join(COMPONENTS_DIR, result.slug);
		mkdirSync(dir, { recursive: true });
		const written = Object.entries(result.files).map(([file, content]) => {
			writeFileSync(join(dir, file), content);
			return join(result.dir, file);
		});
		out(
			'new-result',
			{ slug: result.slug, files: written },
			[
				...written.map((f) => `+ ${f}`),
				'',
				'Fertig. Ab jetzt automatisch dabei: Doku-Seite, Navigation, Markup (npm run zds -- render), Prüfung, MCP, Manifest.',
				'Als Nächstes: CSS gestalten, Text in der .md schreiben, dann npm run build und npm test.'
			].join('\n')
		);
	},
	figma() {
		if (!args[0]) {
			const rows = api.figmaOverview();
			const label = {
				'nicht-in-figma': 'nicht in Figma',
				'keine-momentaufnahme': 'verknüpft, keine Momentaufnahme',
				deckungsgleich: 'deckungsgleich',
				abweichend: 'abweichend'
			};
			const text = [
				'Figma-Abgleich aller Komponenten',
				'',
				...rows.map(
					(r) =>
						`  ${r.status === 'deckungsgleich' ? '✓' : r.status === 'abweichend' ? '!' : '·'} ${r.name.padEnd(18)} ${label[r.status]}${r.issues.length ? ` (${r.issues.length})` : ''}${r.fetchedAt ? `  · Stand ${r.fetchedAt}` : ''}`
				),
				'',
				`${rows.filter((r) => r.url).length} von ${rows.length} mit Figma verknüpft, ${rows.filter((r) => r.status === 'abweichend').length} mit Abweichungen. Einzeln: zds figma <slug>`
			];
			return out('figma-overview', { components: rows }, text.join('\n'));
		}
		const info = api.figma(args[0]);
		const mark = (/** @type {string} */ s) => ({ ok: '✓', info: '·', 'nur-code': '·' })[s] ?? '!';
		const lines = [
			`Figma: ${info.snapshot?.set?.name ?? '?'} (${info.snapshot?.set?.id ?? '?'}) · Momentaufnahme vom ${info.snapshot?.fetchedAt ?? '—'}`,
			info.url,
			''
		];
		if (!info.diff) lines.push('Keine Momentaufnahme. npm run figma:pull -- ' + args[0]);
		else {
			lines.push('Properties');
			for (const p of info.diff.props)
				lines.push(
					`  ${mark(p.status)} ${p.code ?? '—'} ↔ ${p.figma ?? '—'}${p.options?.length ? `  [${p.options.map((/** @type {any} */ o) => `${o.code ?? '—'}=${o.figma}${o.status === 'ok' ? '' : ` (${o.status})`}`).join(', ')}]` : ''}${p.note ? `  — ${p.note}` : ''}`
				);
			lines.push('', 'Zustände');
			for (const s of info.diff.states)
				lines.push(
					`  ${mark(s.status)} ${s.label}${s.figma ? ` ↔ ${s.figma}` : ''}  — ${{ ok: 'Figma und CSS', 'nur-code': 'nur im Code', 'nur-figma': 'nur in Figma', weder: 'weder Figma noch CSS' }[s.status]}`
				);
			lines.push(
				'',
				info.diff.issues.length
					? `${info.diff.issues.length} ${info.diff.issues.length === 1 ? 'Abweichung' : 'Abweichungen'}.`
					: 'Deckungsgleich.',
				'Sichtvergleich (Farben, Maße): auf der Doku-Seite, gemessen am gerenderten Element.'
			);
		}
		out('figma-report', info, lines.join('\n'));
	},
	guide() {
		const text = api.guide({ run: cliCall() });
		out('guide', { markdown: text }, text);
	},
	skill() {
		const text = api.skill({ run: cliCall() });
		if (args[0] !== 'install') return out('skill', { markdown: text }, text);
		const dir = join(resolve(opts.to ?? join(homedir(), '.claude', 'skills')), 'zds');
		const file = join(dir, 'SKILL.md');
		if (existsSync(file) && !opts.force && readFileSync(file, 'utf8') !== text)
			throw new api.ZdsError(
				'ERR_FILE_EXISTS',
				`${file} gibt es schon mit anderem Inhalt. Mit --force überschreiben.`
			);
		mkdirSync(dir, { recursive: true });
		writeFileSync(file, text);
		out(
			'skill',
			{ file, markdown: text },
			[
				`+ ${file}`,
				'',
				'Fertig. Der Assistent kennt das Designsystem ab der nächsten Sitzung.',
				'Zum Ausprobieren fragen: „Welche Button-Variante nehme ich für die Hauptaktion?“'
			].join('\n')
		);
	},
	manifest() {
		const m = api.manifest();
		out('manifest', m, JSON.stringify(m, null, 2));
	},
	async mcp() {
		const { start, startHttp } = await import('../mcp/server.js');
		if (!opts.http) return start();
		const port = Number(opts.port ?? 5340);
		const host = opts.host ?? '127.0.0.1';
		startHttp({ port, host });
		// Auf stderr: stdout bleibt frei für Werkzeuge, die die Ausgabe weiterverarbeiten.
		process.stderr.write(`ZDS-MCP über HTTP: http://${host}:${port}/mcp (Strg+C beendet)\n`);
	}
};

try {
	if (!command || opts.help) {
		if (opts.json) out('manifest', api.manifest(), '');
		else process.stdout.write(`${help()}\n`);
	} else if (command in commands) {
		await commands[/** @type {keyof typeof commands} */ (command)]();
	} else {
		throw new api.ZdsError(
			'ERR_UNKNOWN_COMMAND',
			`Unbekanntes Kommando „${command}“.`,
			COMMANDS.filter((c) => c.name.startsWith(command[0])).map((c) => ({
				name: c.name,
				reason: 'Kommando'
			}))
		);
	}
} catch (err) {
	fail(err);
}
