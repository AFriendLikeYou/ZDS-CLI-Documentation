// @ts-check
// Fläche (Brief „ZDS als Grammatik“ 4.9): Ordnerformat, Plan-Pfade, Kommentare an einer Stelle,
// Stapel, bereit und blockiert, Schließen nur durch Menschen, Regler aus dem Vertrag, lokaler Server.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import * as api from '../src/core/api.js';
import { handleCanvas } from '../src/canvas/serve.js';

const fresh = () => join(mkdtempSync(join(tmpdir(), 'zds-canvas-')), 'kontakt');
const done = (/** @type {string} */ dir) =>
	rmSync(join(dir, '..'), { recursive: true, force: true });
const json = (/** @type {string} */ file) => JSON.parse(readFileSync(file, 'utf8'));
const ROW = 'stack > Inhalt[1] > stack';
const MAIL = 'stack > Inhalt[0] > stack > Inhalt[1] > input';
const c = (/** @type {string} */ action, /** @type {any} */ o) =>
	/** @type {any} */ (api.canvas(action, o));

test('Ding als Ordner: fünf Dateien, Plan-Pfade und Rollen im Markup, Modus aus dem Vertrag', () => {
	const dir = fresh();
	try {
		c('open', { dir, title: 'Kontakt', brief: 'Zustände prüfen' });
		const r = c('push', { dir, template: 'contact-form', state: 'error', name: 'Fehler' });
		assert.equal(r.id, '01-fehler');
		assert.equal(r.mode, 'production');
		for (const file of api.FRAME_FILES) assert.ok(existsSync(join(r.dir, file)), file);
		const html = readFileSync(join(r.dir, 'render.html'), 'utf8');
		assert.match(html, new RegExp(`data-zds-path="${ROW.replace(/[[\]]/g, '\\$&')}"`));
		assert.match(html, /data-zds-role="primary-action"/);
		assert.match(html, /data-zds-role="legal"/);
		const meta = json(join(r.dir, 'meta.json'));
		assert.equal(meta.kind, 'frame');
		assert.equal(meta.draft, false);
		// Einzelner Baustein als Element; ohne Vorlage mit Vertrag ist es Exploration.
		const element = c('push', { dir, slug: 'button', values: { label: 'Los' }, name: 'button' });
		assert.equal(json(join(element.dir, 'meta.json')).kind, 'element');
		assert.equal(element.mode, 'exploration');
		assert.throws(
			() => c('push', { dir, slug: 'knopf', name: 'x' }),
			(/** @type {any} */ e) => e.code === 'ERR_UNKNOWN_COMPONENT'
		);
		// Ein Plan, der den Vertrag bricht, wird abgelegt, aber mit Fehlern und nicht als Produktion.
		const plan = JSON.parse(
			JSON.stringify(api.templatePlan('contact-form')).replace(
				'{"slug":"text-button","values":{"label":"Abbrechen"}}',
				'{"slug":"button","values":{"variant":"primary","type":"submit","label":"Auch senden"}}'
			)
		);
		const bad = c('push', {
			dir,
			template: 'contact-form',
			plan,
			name: 'Zwei',
			parent: '01-fehler'
		});
		assert.equal(bad.ok, false);
		assert.equal(bad.mode, 'exploration');
		assert.ok(bad.findings.some((/** @type {any} */ f) => f.rule === 'contract/slot-count'));
		assert.throws(
			() => c('push', { dir, template: 'contact-form', name: 'X', parent: 'gibt-es-nicht' }),
			(/** @type {any} */ e) => e.code === 'ERR_FILE_NOT_FOUND'
		);
	} finally {
		done(dir);
	}
});

test('Regler aus dem Vertrag: Anzahl je Stelle, auf min und max begrenzt', () => {
	const count = (/** @type {any} */ knobs) => {
		const slugs = api.planPaths(api.templatePlan('contact-form', { knobs }));
		return {
			fields: slugs.filter((p) => /> (input|textarea)$/.test(p)).length,
			consent: slugs.filter((p) => p.endsWith('checkbox')).length,
			secondary: slugs.filter((p) => p.endsWith('text-button')).length
		};
	};
	assert.deepEqual(count({}), { fields: 4, consent: 1, secondary: 1 });
	assert.deepEqual(count({ fields: 2, consent: 0, secondary: 0 }), {
		fields: 2,
		consent: 0,
		secondary: 0
	});
	// Kein Regler kann den Vertrag brechen.
	assert.deepEqual(count({ fields: 99, consent: 7 }), { fields: 6, consent: 1, secondary: 1 });
	const t = /** @type {any} */ (api.template('contact-form'));
	for (const knobs of [{ fields: 2 }, { fields: 6 }, { fields: 3, consent: 0 }])
		assert.deepEqual(
			api.checkContract(t.contract, api.templatePlan('contact-form', { knobs })),
			[]
		);
});

test('Rückkanal: Stelle im Baustein, Stapel, bereit und blockiert, Schließen nur durch Menschen', () => {
	const dir = fresh();
	try {
		c('open', { dir, title: 'Kontakt' });
		c('push', { dir, template: 'contact-form', state: 'error', name: 'Fehler' });
		const note = c('comment', {
			dir,
			id: '01-fehler',
			at: MAIL,
			fx: 0.8,
			fy: 2,
			text: 'Fehlertext kürzen.',
			author: 'Sören'
		});
		assert.equal(note.status, 'open');
		assert.equal(note.fx, 0.8);
		assert.equal(note.fy, 1, 'Stelle bleibt im Baustein');
		assert.equal(note.fingerprint.length, 12);
		assert.deepEqual(note.for, []);
		const rule = c('comment', {
			dir,
			id: '01-fehler',
			at: ROW,
			type: 'regel',
			text: 'Abbrechen immer rechts.',
			author: 'Sören'
		});
		// Der Anker ist ein Plan-Pfad, den es gibt; sonst ein Fehler mit Vorschlägen.
		assert.throws(
			() => c('comment', { dir, id: '01-fehler', at: 'stack > Inhalt[9]', text: 'x' }),
			(/** @type {any} */ e) => e.code === 'ERR_INVALID_VALUE' && e.suggestions.length > 0
		);
		// Ohne @ und ohne Stapel ist nichts zu tun; der Stapel macht daraus Aufträge.
		assert.equal(c('tasks', { dir }).tasks.length, 0);
		const batch = c('batch', { dir, author: 'Sören' });
		assert.equal(batch.id, '001');
		assert.deepEqual(batch.items, [note.id, rule.id]);
		assert.ok(existsSync(join(dir, 'stapel', '001.json')));
		assert.throws(() => c('batch', { dir }), /Stapel wäre leer/);
		const tasks = c('tasks', { dir, for: '@claude' }).tasks;
		assert.equal(tasks.length, 2);
		assert.equal(tasks[0].status, 'queued');
		assert.equal(tasks[0].from, 'Sören');
		assert.equal(c('tasks', { dir, for: 'cursor' }).tasks.length, 0);
		// Was nach dem Stapel kommt, gehört nicht dazu.
		c('comment', { dir, id: '01-fehler', text: 'Noch etwas.' });
		assert.equal(c('tasks', { dir }).tasks.length, 2);

		const claimed = c('claim', { dir, id: note.id, agent: 'claude' });
		assert.match(claimed.next, /push --parent 01-fehler/);
		assert.throws(() => c('claim', { dir, id: note.id, agent: 'cursor' }), /schon in Arbeit/);
		assert.match(c('claim', { dir, id: rule.id, agent: 'claude' }).next, /Regelkandidat/);
		const plan = JSON.parse(
			readFileSync(join(dir, '01-fehler', 'plan.json'), 'utf8').replace(
				'Bitte geben Sie eine vollständige E-Mail-Adresse ein, etwa name@beispiel.de.',
				'Bitte prüfen Sie die E-Mail-Adresse.'
			)
		);
		const next = c('push', {
			dir,
			template: 'contact-form',
			state: 'error',
			plan,
			name: 'Kurz',
			parent: '01-fehler'
		});
		c('ready', { dir, id: note.id, text: 'Fehlertext gekürzt.', frame: next.id, agent: 'claude' });
		c('blocked', { dir, id: rule.id, text: 'Regelkandidat, wartet auf Freigabe.' });
		assert.throws(() => c('ready', { dir, id: note.id }), /braucht einen Text/);
		assert.equal(c('tasks', { dir }).tasks.length, 0);
		const saved = json(join(dir, '01-fehler', 'comments.json'));
		assert.equal(saved[0].status, 'ready');
		assert.equal(saved[0].result, next.id);
		assert.equal(saved[0].replies[0].outcome, 'ready');
		assert.equal(saved[1].status, 'blocked');
		// Der Baustein des ersten Kommentars ist in der Nachfolgerin anders, der der Regel nicht.
		assert.deepEqual(saved[0].changedIn, [next.id]);
		assert.deepEqual(saved[1].changedIn, []);

		// Der Agent schließt nicht (MCP setzt human nie); ein Mensch schon, und er kann wieder öffnen.
		assert.throws(
			() => c('resolve', { dir, id: note.id }),
			(/** @type {any} */ e) => /nur ein Mensch/.test(e.message) && e.suggestions.length === 2
		);
		assert.equal(c('resolve', { dir, id: note.id, human: true }).status, 'done');
		assert.equal(c('resolve', { dir, id: rule.id, human: true, reopen: true }).status, 'open');
		assert.equal(json(join(dir, '01-fehler', 'comments.json'))[1].batch, null);
	} finally {
		done(dir);
	}
});

test('Lage, Verwerfen, Ansicht: nichts davon ändert eine Fassung', () => {
	const dir = fresh();
	try {
		c('open', { dir, title: 'Kontakt' });
		c('push', { dir, template: 'contact-form', name: 'Leer' });
		c('push', { dir, template: 'contact-form', state: 'success', name: 'Gesendet' });
		const before = readFileSync(join(dir, '01-leer', 'meta.json'), 'utf8');
		api.canvasLayout(dir, { '01-leer': { x: 127.6, y: 40 }, 'gibt-es-nicht': { x: 1, y: 1 } });
		assert.deepEqual(json(join(dir, 'canvas.json')).layout, { '01-leer': { x: 128, y: 40 } });
		assert.equal(readFileSync(join(dir, '01-leer', 'meta.json'), 'utf8'), before);
		c('discard', { dir, id: '02-gesendet' });
		assert.equal(c('list', { dir }).frames.length, 1);
		assert.equal(c('list', { dir, all: true }).frames.length, 2);
		assert.ok(existsSync(join(dir, '02-gesendet', 'plan.json')), 'der Ordner bleibt');
		c('discard', { dir, id: '02-gesendet', restore: true });
		assert.equal(c('list', { dir }).frames.length, 2);
		const ctx = c('context', {
			dir,
			url: 'http://127.0.0.1:5345/#frame=01-leer&width=960&overlays=spacing,roles&zoom=0.5'
		});
		assert.equal(ctx.view.frame, '01-leer');
		assert.equal(ctx.view.width, 960);
		assert.throws(
			() => c('tanzen', { dir }),
			(/** @type {any} */ e) =>
				e.code === 'ERR_INVALID_VALUE' &&
				e.suggestions.length === Object.keys(api.CANVAS_ACTIONS).length
		);
	} finally {
		done(dir);
	}
});

test('Seite und lokaler Server: Daten in der Seite, Schreiben nur von der Fläche selbst', () => {
	const dir = fresh();
	try {
		c('open', { dir, title: 'Kontakt <b>' });
		for (const state of ['empty', 'error'])
			c('push', { dir, template: 'contact-form', state, name: state });
		const page = readFileSync(join(dir, 'index.html'), 'utf8');
		assert.doesNotMatch(page, /__CANVAS_DATA__/);
		// Das Markup der Fassungen steckt als Daten in der Seite und kann ihr Skript nicht beenden.
		const data = JSON.parse(/let DATA = (\{.*\});\n/.exec(page)?.[1] ?? '{}');
		assert.equal(data.live, false);
		assert.deepEqual(
			data.frames.map((/** @type {any} */ f) => f.id),
			['01-empty', '02-error']
		);
		assert.deepEqual(data.frames[0].counts, { fields: 4, consent: 1, primary: 1, secondary: 1 });
		assert.deepEqual(
			data.widths.map((/** @type {any} */ w) => w.width),
			[320, 520, 768, 980, 1280]
		);
		assert.equal(data.knobs['contact-form'].slots.length, 3);
		assert.equal(data.siblings[0].current, true);

		const ask = (
			/** @type {string} */ method,
			/** @type {string} */ path,
			/** @type {any} */ body,
			headers = {}
		) => handleCanvas(dir, { method, path, query: new URLSearchParams(), body, headers });
		const own = { 'x-zds-canvas': '1', origin: 'http://127.0.0.1:5345' };
		const live = ask('GET', '/', {});
		assert.equal(live.status, 200);
		assert.match(String(live.body), /"live":true/);
		assert.equal(ask('GET', '/dist/zds.css', {}).status, 200);
		assert.equal(ask('GET', '/dist/..%2f..%2fpackage.json', {}).status, 404);
		// Ohne den eigenen Kopf oder von fremder Herkunft schreibt niemand.
		assert.equal(ask('POST', '/api/comment', { frame: '01-empty', text: 'x' }).status, 403);
		assert.equal(
			ask(
				'POST',
				'/api/comment',
				{ frame: '01-empty', text: 'x' },
				{ ...own, origin: 'https://example.org' }
			).status,
			403
		);
		const made = JSON.parse(
			String(
				ask(
					'POST',
					'/api/comment',
					{ frame: '01-empty', at: ROW, fx: 0.5, fy: 0.5, text: 'Enger', author: 'Sören' },
					own
				).body
			)
		);
		assert.equal(made.result.author, 'Sören');
		assert.equal(
			JSON.parse(String(ask('POST', '/api/batch', {}, own).body)).result.items.length,
			1
		);
		// Auf der Fläche sitzt ein Mensch: Hier darf geschlossen werden.
		assert.equal(
			JSON.parse(String(ask('POST', '/api/resolve', { id: made.result.id }, own).body)).result
				.status,
			'done'
		);
		const shown = JSON.parse(
			String(
				ask('POST', '/api/render', { template: 'contact-form', knobs: { fields: 2 } }, own).body
			)
		);
		assert.equal(shown.result.knobs.fields, 2);
		assert.equal((shown.result.html.match(/z-input__field|z-textarea__field/g) ?? []).length, 2);
		const error = ask('POST', '/api/comment', { frame: 'nix', text: 'x' }, own);
		assert.equal(error.status, 400);
		assert.match(String(error.body), /Keine Fassung/);
	} finally {
		done(dir);
	}
});

test('Bausteine anordnen: nur Ziele, die Vertrag und Regeln halten', () => {
	const dir = fresh();
	try {
		c('open', { dir, title: 'Kontakt' });
		c('push', { dir, template: 'contact-form', name: 'Leer' });
		const field = 'stack > Inhalt[0] > stack > Inhalt[1] > input';
		const ok = api.canvasMove(dir, '01-leer', field, 0);
		assert.equal(ok.allowed, true);
		assert.ok(
			ok.html.indexOf('E-Mail-Adresse') < ok.html.indexOf('>Name<'),
			'E-Mail steht jetzt zuerst'
		);
		// Die Fassung selbst bleibt, wie sie war: Verschieben ist eine Vorschau.
		assert.equal(
			json(join(dir, '01-leer', 'plan.json'))[1].children.Inhalt[0].children.Inhalt[0].values.label,
			'Name'
		);
		// Auf der Vorschau weiterbauen.
		const again = api.canvasMove(dir, '01-leer', field, 0, ok.plan);
		assert.ok(again.html.indexOf('>Name<') < again.html.indexOf('E-Mail-Adresse'));
		// Häkchen vor die Felder: bricht die Reihenfolge des Vertrags, mit Grund und nächstem Schritt.
		const no = api.canvasMove(
			dir,
			'01-leer',
			'stack > Inhalt[0] > stack > Inhalt[4] > checkbox',
			0
		);
		assert.equal(no.allowed, false);
		assert.match(no.reason, /contract\/order/);
		assert.throws(
			() => api.canvasMove(dir, '01-leer', 'stack', 0),
			(/** @type {any} */ e) => e.code === 'ERR_INVALID_VALUE'
		);
		// Entfernen: ebenfalls nur Vorschau; die Fassung bleibt unverändert.
		const gone = api.canvasRemove(dir, '01-leer', field);
		assert.equal(gone.allowed, true);
		assert.ok(!gone.html.includes('E-Mail-Adresse'), 'Feld ist weg');
		assert.equal(
			json(join(dir, '01-leer', 'plan.json'))[1].children.Inhalt[0].children.Inhalt.length,
			ok.plan[1].children.Inhalt[0].children.Inhalt.length
		);
		assert.throws(
			() => api.canvasRemove(dir, '01-leer', 'stack > Inhalt[0] > stack > Inhalt[99] > input'),
			(/** @type {any} */ e) => e.code === 'ERR_INVALID_VALUE'
		);
	} finally {
		done(dir);
	}
});

test('Regelkandidaten: Themen aus Kommentaren, Schwelle, Entscheidung nur durch Menschen, erzeugte Datei', () => {
	const dir = fresh();
	const other = join(dir, '..', 'newsletter');
	try {
		for (const d of [dir, other]) {
			c('open', { dir: d, title: 'Fläche' });
			c('push', { dir: d, template: 'contact-form', name: 'Leer' });
		}
		const a = c('comment', {
			dir,
			id: '01-leer',
			type: 'regel',
			text: 'Abbrechen immer rechts.',
			author: 'Sören'
		});
		c('label', { dir, id: a.id, theme: 'Abbrechen rechts' });
		let list = c('candidates', { dir }).candidates;
		assert.equal(list[0].theme, 'abbrechen-rechts');
		assert.equal(list[0].state, 'thin');
		// Zweite Stimme auf einer anderen Fläche von einer anderen Person: reif.
		const b = c('comment', {
			dir: other,
			id: '01-leer',
			type: 'regel',
			text: 'Abbrechen rechts [[x]]',
			author: 'Mira'
		});
		c('label', { dir: other, id: b.id, theme: 'abbrechen-rechts' });
		list = c('candidates', { dir }).candidates;
		assert.equal(list[0].state, 'ripe');
		assert.deepEqual(list[0].support, { comments: 2, canvases: 2, people: 2 });
		// Der Agent schlägt den Wortlaut vor, entscheidet aber nicht und veröffentlicht nicht.
		c('propose', {
			dir,
			theme: 'abbrechen-rechts',
			text: 'Die leise Alternative\nsteht [rechts] neben der Hauptaktion.',
			agent: 'claude'
		});
		assert.throws(() => c('accept', { dir, theme: 'abbrechen-rechts' }), /nur ein Mensch/);
		assert.throws(() => c('publish', { dir }), /nur ein Mensch/);
		assert.equal(c('rules', { dir }).rules.length, 0);
		assert.equal(
			c('accept', { dir, theme: 'abbrechen-rechts', human: true, author: 'Sören' }).status,
			'accepted'
		);
		const rules = c('rules', { dir }).rules;
		// Eine Zeile, ohne Zeilenumbruch und ohne Klammern, die Felder öffnen.
		assert.equal(rules[0].text, 'Die leise Alternative steht (rechts) neben der Hauptaktion.');
		const file = c('publish', { dir, human: true }).file;
		const text = readFileSync(file, 'utf8');
		assert.match(text, /Nicht hier ändern/);
		assert.match(
			text,
			/\[source: canvas:abbrechen-rechts; added: \d{4}-\d\d-\d\d; kind: rule; evidence: 2\]/
		);
		assert.doesNotMatch(
			text,
			/Mira|\[\[x\]\]/,
			'Kommentartexte und Namen kommen nicht in die Datei'
		);
		// Neue Gegenstimme nach der Entscheidung: Die Freigabe gilt als überholt.
		const n = c('comment', {
			dir,
			id: '01-leer',
			type: 'regel',
			text: 'Bei uns steht es links.',
			author: 'Jona'
		});
		c('label', { dir, id: n.id, theme: 'abbrechen-rechts', against: true });
		assert.equal(c('candidates', { dir }).candidates[0].stale, true);
		// Ablehnen braucht einen Grund; strittig ist, wo so viele dagegen wie dafür sind.
		const x = c('comment', {
			dir,
			id: '01-leer',
			type: 'regel',
			text: 'Pflichtfelder mit Stern.',
			author: 'Sören'
		});
		c('label', { dir, id: x.id, theme: 'stern' });
		const y = c('comment', {
			dir,
			id: '01-leer',
			type: 'regel',
			text: 'Kein Stern.',
			author: 'Mira'
		});
		c('label', { dir, id: y.id, theme: 'stern', against: true });
		assert.equal(
			c('candidates', { dir }).candidates.find((/** @type {any} */ k) => k.theme === 'stern').state,
			'contested'
		);
		assert.throws(() => c('reject', { dir, theme: 'stern', human: true }), /warum/);
		assert.equal(
			c('reject', { dir, theme: 'stern', human: true, text: 'Steht schon in der Beschriftung.' })
				.status,
			'rejected'
		);
	} finally {
		done(dir);
	}
});

test('Einfügen, Einfüge-Auftrag und Thema je Ding', () => {
	const dir = fresh();
	try {
		c('open', { dir, title: 'Kontakt' });
		c('push', { dir, template: 'contact-form', name: 'Leer' });
		const fields = 'stack > Inhalt[0] > stack';
		const ok = api.canvasInsert(dir, '01-leer', { parent: fields, index: 1, slug: 'notice-box' });
		assert.equal(ok.allowed, true);
		assert.equal(api.planPaths(ok.plan)[3], `${fields} > Inhalt[1] > notice-box`);
		// Eine zweite Hauptaktion in der Knopfreihe bricht Regel und Vertrag: nicht erlaubt, mit Grund.
		const no = api.canvasInsert(dir, '01-leer', {
			parent: 'stack > Inhalt[1] > stack',
			index: 1,
			slug: 'button',
			values: { variant: 'primary' }
		});
		assert.equal(no.allowed, false);
		assert.match(no.reason, /form\/one-primary|contract\/slot-count/);
		assert.equal(
			c('insert', { dir, id: '01-leer', at: fields, to: 0, slug: 'notice-box' }).allowed,
			true
		);
		assert.throws(
			() => api.canvasInsert(dir, '01-leer', { parent: fields, index: 0, slug: 'gibt-es-nicht' }),
			(/** @type {any} */ e) => e.code === 'ERR_UNKNOWN_COMPONENT'
		);
		// „+“ mit einem Wunsch statt eines Bausteins: ein Auftrag, der die Stelle kennt.
		const task = c('comment', {
			dir,
			id: '01-leer',
			at: fields,
			text: 'Hier ein Zeichenzähler @claude',
			insert: { parent: fields, slot: 'Inhalt', index: 4 },
			author: 'Sören'
		});
		assert.deepEqual(task.insert, { parent: fields, slot: 'Inhalt', index: 4 });
		assert.deepEqual(c('tasks', { dir, for: 'claude' }).tasks[0].insert, task.insert);
		assert.match(api.canvasText('tasks', c('tasks', { dir })), /einfügen in/);
		// Hell oder dunkel steht bei der Lage, nie in der Fassung.
		api.canvasLayout(dir, { '01-leer': { x: 0, y: 0, t: 'dark' } });
		assert.equal(json(join(dir, 'canvas.json')).layout['01-leer'].t, 'dark');
		api.canvasLayout(dir, { '01-leer': { x: 0, y: 0, t: 'lila' } });
		assert.equal(json(join(dir, 'canvas.json')).layout['01-leer'].t, undefined);
	} finally {
		done(dir);
	}
});

test('Varianten an einer Stelle: durchklicken, nur ein Mensch nimmt eine, Auftrag wird erledigt', () => {
	const dir = fresh();
	try {
		c('open', { dir });
		c('push', { dir, template: 'contact-form', state: 'success', name: 'Gesendet' });
		const id = c('list', { dir }).frames[0].id;
		const task = c('comment', {
			dir,
			id,
			text: 'Hier fehlt ein Weg weiter @claude',
			insert: { parent: 'stack', slot: 'Inhalt', index: 1 },
			author: 'Sören'
		});
		// Übernehmen nennt die Stelle, damit der Agent dort baut und keine Vorschau zeigt.
		assert.deepEqual(c('claim', { dir, id: task.id, agent: 'claude' }).place, task.insert);
		assert.throws(
			() => api.canvasVariants(dir, id, { parent: 'stack', index: 1, options: [{ name: 'A' }] }),
			(/** @type {any} */ e) => e.code === 'ERR_INVALID_VALUE'
		);
		api.canvasVariants(dir, id, {
			parent: 'stack',
			index: 1,
			task: task.id,
			agent: 'claude',
			options: [
				{
					name: 'Hinweis',
					nodes: [{ slug: 'notice-box', values: { text: 'Mehr im Hilfebereich.' } }]
				},
				{
					name: 'Knopf',
					note: 'direkt',
					nodes: [{ slug: 'button', values: { label: 'Zur Startseite' } }]
				},
				{ name: 'Entwurf', html: '<p data-zds-draft="next-steps">Drei nächste Schritte</p>' }
			]
		});
		const shown = api.canvasState(dir).frames[0];
		assert.deepEqual(
			shown.variants.options.map((/** @type {any} */ o) => o.name),
			['Hinweis', 'Knopf', 'Entwurf']
		);
		for (const o of shown.variants.options) assert.match(o.html, /data-zds-variant/);
		assert.match(shown.variants.options[2].html, /Drei nächste Schritte/);
		// Die Fassung selbst bleibt, wie sie war, bis jemand wählt.
		assert.doesNotMatch(shown.html, /data-zds-variant/);
		assert.equal(shown.comments[0].status, 'ready');
		// Agenten wählen nicht: weder über den Kern ohne „human“ noch über das Werkzeug.
		assert.throws(() => api.canvasChoose(dir, id, 1));
		assert.throws(
			() => c('choose', { dir, id, index: 1 }),
			(/** @type {any} */ e) => e.code === 'ERR_INVALID_VALUE'
		);
		const res = handleCanvas(dir, {
			method: 'POST',
			path: '/api/choose',
			query: new URLSearchParams(),
			body: { frame: id, index: 1, author: 'Sören' },
			headers: { 'x-zds-canvas': '1' }
		});
		const picked = JSON.parse(String(res.body)).result;
		assert.equal(picked.chosen, 'Knopf');
		const after = api.canvasState(dir).frames;
		const next = after.find((/** @type {any} */ f) => f.id === picked.result);
		assert.match(next.html, /Zur Startseite/);
		assert.doesNotMatch(next.html, /data-zds-variant/);
		assert.equal(next.parent, id);
		assert.equal(after[0].variants, null);
		assert.equal(after[0].comments[0].status, 'done');
	} finally {
		done(dir);
	}
});

test('Im Chat zeigen: legt in einem Schritt ab und öffnet die Fläche, ohne Vorschau', async () => {
	const { CANVAS_APP_TOOLS } = await import('../src/mcp/canvas-app.js');
	const show = /** @type {any} */ (CANVAS_APP_TOOLS.find((t) => t.name === 'zds_canvas_show'));
	const dir = fresh();
	try {
		const first = show.run({ dir, title: 'Podcast', name: 'Übersicht', template: 'contact-form' });
		assert.equal(first.data.state.canvas.title, 'Podcast');
		assert.equal(first.data.focus, first.data.state.frames[0].id);
		assert.match(first.text, /Keine Vorschau zusätzlich/);
		const draft = show.run({
			dir,
			name: 'Hörverlauf',
			html: '<p data-zds-draft="listen">Entwurf</p>'
		});
		assert.equal(draft.data.state.frames.length, 2);
		assert.equal(show.run({ dir }).data.focus, null);
	} finally {
		done(dir);
	}
});

test('Teilen: ohne Schlüssel nichts, mit Schlüssel Seite und Cookie, Schreiben nur von derselben Adresse', () => {
	const dir = fresh();
	try {
		c('open', { dir });
		const share = { token: 'abc123', urls: ['http://192.0.2.5:5345/?t=abc123'] };
		const get = (
			/** @type {string} */ path,
			/** @type {Record<string, string>} */ q = {},
			headers = {}
		) =>
			handleCanvas(dir, { method: 'GET', path, query: new URLSearchParams(q), headers }, { share });
		assert.equal(get('/').status, 403);
		assert.equal(get('/', { t: 'falsch' }).status, 403);
		assert.equal(get('/api/state').status, 403);
		const page = get('/', { t: 'abc123' });
		assert.equal(page.status, 200);
		assert.match(String(page.cookie), /^zds_t=abc123; HttpOnly; SameSite=Strict/);
		// Die Seite kennt die Adressen zum Teilen, den Schlüssel nur als Teil davon.
		const state = JSON.parse(String(get('/api/state', {}, { cookie: 'zds_t=abc123' }).body));
		assert.deepEqual(state.share.urls, share.urls);
		const post = (/** @type {Record<string, string>} */ headers) =>
			handleCanvas(
				dir,
				{
					method: 'POST',
					path: '/api/view',
					query: new URLSearchParams(),
					body: { view: { zoom: 1 } },
					headers: {
						cookie: 'zds_t=abc123',
						'x-zds-canvas': '1',
						host: '192.0.2.5:5345',
						...headers
					}
				},
				{ share }
			).status;
		assert.equal(post({ origin: 'http://192.0.2.5:5345' }), 200);
		assert.equal(post({ origin: 'http://evil.example' }), 403);
		// Ohne Teilen bleibt es bei 127.0.0.1: Eine fremde Adresse, die auf den Rechner zeigt, darf nicht schreiben.
		const local = handleCanvas(dir, {
			method: 'POST',
			path: '/api/view',
			query: new URLSearchParams(),
			body: { view: {} },
			headers: {
				'x-zds-canvas': '1',
				host: 'evil.example:5345',
				origin: 'http://evil.example:5345'
			}
		});
		assert.equal(local.status, 403);
	} finally {
		done(dir);
	}
});
