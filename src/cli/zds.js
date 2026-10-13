#!/usr/bin/env node
// @ts-check
/**
 * zds — die CLI des ZEIT-Designsystems. Dünne Hülle um src/core/api.js:
 * Argumente lesen, API aufrufen, als Text oder JSON-Umschlag ausgeben.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { parseArgs } from 'node:util';
import * as api from '../core/api.js';
import { COMPONENTS_DIR } from '../core/registry.js';
import { COMMANDS } from './commands.js';

const { values: opts, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		json: { type: 'boolean', default: false },
		detail: { type: 'string', default: 'full' },
		limit: { type: 'string' },
		set: { type: 'string', multiple: true },
		state: { type: 'string' },
		list: { type: 'boolean', default: false },
		dir: { type: 'string', default: 'zds' },
		force: { type: 'boolean', default: false },
		group: { type: 'string' },
		label: { type: 'string' },
		name: { type: 'string' },
		category: { type: 'string' },
		svg: { type: 'boolean', default: false },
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
		'Global: --json (Umschlag { type, data }), --detail brief|compact|full',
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
	component() {
		out(
			'component',
			api.component(args[0], { detail: opts.detail }),
			api.componentDoc(args[0], { detail: opts.detail })
		);
	},
	render() {
		const html = api.render(args[0], parseSet(opts.set ?? []), { state: opts.state });
		out('markup', { slug: args[0], html }, html);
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
	template() {
		if (opts.list || !args[0]) {
			const list = api.listTemplates();
			return out(
				'template-list',
				list,
				list.map((t) => `${t.name.padEnd(12)} ${t.title} — ${t.description}`).join('\n')
			);
		}
		const t = api.template(args[0]);
		out('template', t, t.html);
	},
	check() {
		if (!args.length) throw new api.ZdsError('ERR_NO_INPUT', 'Datei angeben (oder - für stdin).');
		const files = args.map((file) => {
			const html = file === '-' ? readFileSync(0, 'utf8') : readFileSync(file, 'utf8');
			return { file, ...api.check(html) };
		});
		const ok = files.every((f) => f.ok);
		const text = files
			.flatMap((f) =>
				f.findings.length
					? f.findings.map(
							(x) =>
								`${f.file}:${x.line ?? '?'}  ${x.level === 'error' ? 'Fehler ' : 'Warnung'}  ${x.rule}  ${x.message}${x.suggestion ? `\n    → ${x.suggestion}` : ''}`
						)
					: [`${f.file}: ok`]
			)
			.join('\n');
		out('check-result', { ok, files }, text);
		if (!ok) process.exitCode = 1;
	},
	add() {
		const e = api.entry(args[0]);
		const target = join(opts.dir, e.def.slug);
		const sources = [e.def.files.css, e.def.files.js].filter((f) => typeof f === 'string');
		const written = [];
		for (const f of sources) {
			const dest = join(target, f);
			if (existsSync(dest) && !opts.force)
				throw new api.ZdsError('ERR_FILE_EXISTS', `${dest} existiert. Mit --force überschreiben.`);
		}
		mkdirSync(target, { recursive: true });
		for (const f of sources) {
			copyFileSync(join(e.dir, f), join(target, f));
			written.push(join(target, f));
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
				'Tokens einbinden: @zeitonline/design-system (design-system.css).'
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
				info.diff.issues.length ? `${info.diff.issues.length} Abweichungen.` : 'Deckungsgleich.',
				'Sichtvergleich (Farben, Maße): auf der Doku-Seite, gemessen am gerenderten Element.'
			);
		}
		out('figma-report', info, lines.join('\n'));
	},
	manifest() {
		const m = api.manifest();
		out('manifest', m, JSON.stringify(m, null, 2));
	},
	async mcp() {
		const { start } = await import('../mcp/server.js');
		start();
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
