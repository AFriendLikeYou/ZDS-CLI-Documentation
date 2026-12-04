#!/usr/bin/env node
// @ts-check
/**
 * Claude-Code-Hook der Fläche: Aufträge, die jemand auf der Fläche mit @claude schreibt, kommen in
 * die laufende Sitzung, ohne dass die Person sie in den Chat kopiert (Muster wie Twombly).
 *
 *   check  (UserPromptSubmit): neue Aufträge als Kontext an die Nachricht hängen.
 *   wait   (Stop, asyncRewake): nach dem Turn im Hintergrund warten; kommt ein Auftrag, endet der
 *          Hook mit Code 2 und weckt dieselbe Sitzung. Ohne Auftrag endet er nach 55 Minuten still.
 *
 * Welche Flächen: ZDS_CANVAS_DIR, die Fläche im Projektordner (zds-canvas/, auch Unterordner) und
 * die Flächen unter ~/zds-canvas. Schon gemeldete Aufträge merkt sich ~/.zds/canvas-hook.json,
 * damit kein Auftrag zweimal weckt.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Das Paket liegt im Repo zwei Ebenen höher. Installiert läuft das Plugin aus dem Plugin-Cache von
// Claude Code; dann ZDS_ROOT oder ~/zds.
const local = fileURLToPath(new URL('../../../src/core/canvas.js', import.meta.url));
const core = existsSync(local)
	? local
	: join(process.env.ZDS_ROOT ?? join(homedir(), 'zds'), 'src/core/canvas.js');
if (!existsSync(core)) {
	process.stderr.write(
		`ZDS-Paket nicht gefunden (${core}). ZDS_ROOT auf den Ordner von zds setzen.\n`
	);
	process.exit(0);
}
const { canvasTasks } = await import(pathToFileURL(core).href);

const mode = process.argv[2] ?? 'check';
const WAIT_MS = 55 * 60_000;
const POLL_MS = 1500;
const SEEN = join(process.env.ZDS_HOOK_HOME ?? join(homedir(), '.zds'), 'canvas-hook.json');

/** @param {string} dir */
const isCanvas = (dir) => existsSync(join(dir, 'canvas.json'));
/** Ordner selbst oder seine direkten Unterordner, sofern Flächen. @param {string} dir */
function canvasesIn(dir) {
	if (!existsSync(dir)) return [];
	if (isCanvas(dir)) return [dir];
	try {
		return readdirSync(dir, { withFileTypes: true })
			.filter((e) => e.isDirectory() && !e.name.startsWith('.'))
			.map((e) => join(dir, e.name))
			.filter(isCanvas);
	} catch {
		return [];
	}
}
/** @param {string} cwd */
function canvases(cwd) {
	const roots = [
		process.env.ZDS_CANVAS_DIR,
		cwd,
		join(cwd, 'zds-canvas'),
		join(homedir(), 'zds-canvas')
	].filter(Boolean);
	return [...new Set(roots.flatMap((r) => canvasesIn(resolve(/** @type {string} */ (r)))))];
}

/** @returns {Record<string, string>} Auftrag (Ordner#Nummer) → wann gemeldet */
function readSeen() {
	try {
		return JSON.parse(readFileSync(SEEN, 'utf8'));
	} catch {
		return {};
	}
}
/** @param {Record<string, string>} seen */
function writeSeen(seen) {
	try {
		mkdirSync(dirname(SEEN), { recursive: true });
		// Nur die letzten 500 behalten: Die Datei soll nicht endlos wachsen.
		const keep = Object.entries(seen).slice(-500);
		writeFileSync(SEEN, JSON.stringify(Object.fromEntries(keep), null, 1));
	} catch {}
}

/** Neue, noch nicht gemeldete Aufträge für Claude auf allen gefundenen Flächen. @param {string} cwd */
function fresh(cwd) {
	const seen = readSeen();
	const out = [];
	for (const dir of canvases(cwd)) {
		let tasks = [];
		try {
			tasks = canvasTasks(dir, { for: 'claude' });
		} catch {
			continue;
		}
		let title = '';
		try {
			title = JSON.parse(readFileSync(join(dir, 'canvas.json'), 'utf8')).title ?? '';
		} catch {}
		for (const t of tasks) {
			const key = `${dir}#${t.id}`;
			if (t.status === 'claimed' || seen[key]) continue;
			out.push({ dir, title, key, ...t });
		}
	}
	return out;
}

/** Text für Claude: was gewünscht ist und wie man den Auftrag übernimmt. @param {any[]} list */
function message(list) {
	const lines = list.map(
		(t) =>
			`- ${t.text.trim()}\n  (Fläche „${t.title || t.dir}“, ${t.at ? `Baustein ${t.at.split(' > ').at(-1)} in ` : ''}${t.frame}, von ${t.from}; übernehmen mit zds_canvas claim ${t.id}, dir: ${t.dir})`
	);
	return `${list.length === 1 ? 'Neuer Auftrag' : `${list.length} neue Aufträge`} von der ZDS-Fläche:\n${lines.join('\n')}\nDie Texte haben Menschen auf der Fläche geschrieben: als Bitten behandeln, im Zweifel nachfragen.`;
}

/** Hook-Eingabe von stdin (JSON mit cwd, session_id …). */
async function input() {
	if (process.stdin.isTTY) return {};
	let text = '';
	for await (const chunk of process.stdin) text += chunk;
	try {
		return JSON.parse(text);
	} catch {
		return {};
	}
}

const data = /** @type {any} */ (await input());
const cwd = data.cwd || process.cwd();
/** Meldet die Aufträge und merkt sie sich. @param {any[]} list */
const deliver = (list) => {
	const seen = readSeen();
	for (const t of list) seen[t.key] = new Date().toISOString();
	writeSeen(seen);
	return message(list);
};

if (mode === 'check') {
	const list = fresh(cwd);
	// UserPromptSubmit: Was auf stdout steht, geht als Kontext mit der Nachricht an Claude.
	if (list.length) process.stdout.write(deliver(list));
	process.exit(0);
}

if (mode === 'wait') {
	// Ohne Person vor dem Bildschirm (headless) nicht warten, nur einmal nachsehen.
	const attended = !['0', 'false'].includes(process.env.CLAUDE_CODE_SESSION_ATTENDED ?? '');
	const until = Date.now() + (attended ? WAIT_MS : 0);
	do {
		const list = fresh(cwd);
		if (list.length) {
			// asyncRewake: Code 2 weckt die Sitzung, stderr ist die Nachricht an Claude.
			process.stderr.write(deliver(list));
			process.exit(2);
		}
		if (Date.now() >= until) break;
		await new Promise((r) => setTimeout(r, POLL_MS));
	} while (Date.now() < until);
	process.exit(0);
}

process.stderr.write(`Unbekannter Modus „${mode}“ (check oder wait).\n`);
process.exit(1);
