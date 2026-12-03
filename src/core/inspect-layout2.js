// @ts-check
/**
 * Zusätzliche Layout-Messungen für zds inspect, hinter dem Schalter ZDS_EXP=layout2 (experiments.js),
 * bis die Messung auf allen Vorlagen und Blocks null falsche Befunde zeigt (test/inspect-layout2.test.js).
 * Herkunft: BELLA (Nähe nach Bedeutung, gleich hohe Karten, kein abgeschnittener Text), impeccable
 * (Reihenfolge im Code = Reihenfolge im Bild), AIM/Aalto (Zahl der Fluchtlinien als Maß für Unruhe).
 *
 * layoutProbe2 läuft IN DER SEITE (als Quelltext eingesetzt): Sie darf nichts von außen benutzen.
 * Ein Fehler darin trifft nur diese Messungen (eigenes try im Runner), nicht die übrigen.
 */
export function layoutProbe2() {
	const main = document.querySelector('main');
	/** @type {any[]} */
	const out = [];
	if (!main) return out;
	const R = (/** @type {Element} */ e) => e.getBoundingClientRect();
	const st = (/** @type {Element} */ e) => getComputedStyle(e);
	const round = (/** @type {number} */ n) => Math.round(n);
	const text = (/** @type {Element} */ e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim();
	const visible = (/** @type {Element} */ e) => {
		const r = R(e);
		if (r.width <= 1 || r.height <= 1) return false;
		const s = st(e);
		if (
			s.visibility === 'hidden' ||
			s.opacity === '0' ||
			s.position === 'absolute' ||
			s.position === 'fixed'
		)
			return false;
		return !e.closest('.visually-hidden, [hidden], dialog:not([open]), template, svg');
	};
	const kids = (/** @type {Element} */ e) =>
		[...e.children].filter(
			(c) => !c.matches('script, style, template, dialog, link') && visible(c)
		);
	const name = (/** @type {Element} */ e) => {
		const z = [...e.classList].find((c) => c.startsWith('z-'));
		return e.tagName.toLowerCase() + (z ? `.${z}` : e.classList[0] ? `.${e.classList[0]}` : '');
	};
	const path = (/** @type {Element} */ e) => {
		const parts = [];
		for (
			let n = /** @type {Element | null} */ (e);
			n && n !== main && parts.length < 3;
			n = n.parentElement
		)
			parts.unshift(name(n));
		return `main … ${parts.join(' > ')}`;
	};
	/** Fläche oder Rahmen rundum: Dann gruppiert der Kasten, nicht der Abstand. */
	const boxed = (/** @type {Element} */ e) => {
		const s = st(e);
		const bg = s.backgroundColor;
		const hasBg = bg && bg !== 'transparent' && !/rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)/.test(bg);
		const sides = ['Top', 'Right', 'Bottom', 'Left'].filter(
			(k) =>
				parseFloat(s.getPropertyValue(`border-${k.toLowerCase()}-width`)) > 0 &&
				s.getPropertyValue(`border-${k.toLowerCase()}-style`) !== 'none'
		).length;
		return Boolean(hasBg) || sides === 4 || s.boxShadow !== 'none';
	};
	/** Untereinander gestapelt: jedes Kind beginnt unter dem vorigen. */
	const stacked = (/** @type {Element[]} */ list) =>
		list.length >= 2 && list.every((k, i) => !i || R(k).top >= R(list[i - 1]).bottom - 1);
	const report = (
		/** @type {string} */ rule,
		/** @type {string} */ message,
		/** @type {string} */ suggestion,
		/** @type {Element} */ e,
		/** @type {Record<string, any>} */ measured,
		level = 'warn'
	) => out.push({ rule: `layout/${rule}`, level, message, suggestion, element: path(e), measured });
	const all = [...main.querySelectorAll('*')].filter(
		(e) => !e.closest('.z-carousel, [data-zds-draft]')
	);

	// 1. Nähe: Innerhalb einer Gruppe steht nichts weiter auseinander als die Gruppe von ihren Nachbarn.
	// Sonst gehören die Teile fürs Auge zum Nachbarn (BELLA Guideline 10, impeccable „Grouping“).
	let proximity = 0;
	for (const parent of all) {
		if (proximity >= 3) break;
		const list = kids(parent);
		if (list.length < 2 || !stacked(list)) continue;
		list.forEach((c, i) => {
			if (proximity >= 3 || c.matches('.z-section') || boxed(c)) return;
			const inner = kids(c);
			if (!stacked(inner)) return;
			const innerMax = Math.max(...inner.slice(1).map((k, j) => R(k).top - R(inner[j]).bottom));
			// Eine Überschrift direkt davor gehört zur Gruppe (Titel steht nah am Inhalt): nicht als Nachbar zählen.
			const heading = (/** @type {Element | undefined} */ e) =>
				!!e &&
				(e.matches('h1, h2, h3, h4, h5, h6, header, legend, label') ||
					[...e.classList].some((k) => /__(head|title|header)$/.test(k)));
			const before = i && !heading(list[i - 1]) ? R(c).top - R(list[i - 1]).bottom : Infinity;
			const after = i < list.length - 1 ? R(list[i + 1]).top - R(c).bottom : Infinity;
			const outer = Math.min(before, after);
			if (!Number.isFinite(outer) || innerMax <= outer + 4) return;
			proximity++;
			report(
				'proximity',
				`${name(c)} ist innen lockerer als außen: ${round(innerMax)} px zwischen den eigenen Teilen, nur ${round(outer)} px zum Nachbarn. Fürs Auge gehören die Teile so zum Nachbarn.`,
				'Abstand innerhalb einer Gruppe kleiner als zwischen Gruppen: zusammengehörende Teile in einen stack mit kleinem gap, Gruppen in einen stack mit größerem gap oder in eigene Sections setzen. Keine eigenen margins.',
				c,
				{ inner: round(innerMax), outer: round(outer) }
			);
		});
	}

	// 2. Reihenfolge: Was im Code später kommt, steht in derselben Spalte nicht darüber (order,
	// column-reverse, absolute Lage). Tastatur und Screenreader folgen dem Code.
	const readable = [
		...main.querySelectorAll('h1, h2, h3, h4, a[href], button, input, select, textarea, p')
	].filter((e) => visible(e) && !e.closest('.z-carousel, [data-zds-draft], [aria-hidden="true"]'));
	for (let i = 1; i < readable.length; i++) {
		const [a, b] = [R(readable[i - 1]), R(readable[i])];
		const sameColumn = Math.min(a.right, b.right) - Math.max(a.left, b.left) > 8;
		if (sameColumn && b.bottom <= a.top - 8) {
			report(
				'order',
				`Reihenfolge im Code und im Bild weichen ab: „${text(readable[i]).slice(0, 30)}“ steht im Code nach „${text(readable[i - 1]).slice(0, 30)}“, im Bild aber darüber.`,
				'Reihenfolge im Markup ändern, nicht per CSS (order, flex-direction: column-reverse, position). Wer mit Tastatur oder Screenreader liest, folgt dem Code.',
				readable[i],
				{ above: round(a.top - b.bottom) }
			);
			break;
		}
	}

	// 3. Karten in einer Rasterzeile gleich hoch: nur Einträge mit Fläche oder Rahmen, wo man die
	// Höhe sieht (BELLA „Sibling cards share one height“).
	for (const grid of main.querySelectorAll('.z-grid')) {
		const cells = kids(grid);
		/** @type {Element[][]} */
		const rows = [];
		for (const c of cells) {
			const row = rows.find((r) => Math.abs(R(r[0]).top - R(c).top) <= 2);
			if (row) row.push(c);
			else rows.push([c]);
		}
		const row = rows.find((r) => {
			const boxes = r.map((c) => (boxed(c) ? c : kids(c).find(boxed))).filter(Boolean);
			if (boxes.length < 2 || boxes.length !== r.length) return false;
			const h = boxes.map((b) => R(/** @type {Element} */ (b)).height);
			return Math.max(...h) - Math.min(...h) > 4;
		});
		if (row) {
			const h = row.map(
				(c) => R(boxed(c) ? c : /** @type {Element} */ (kids(c).find(boxed))).height
			);
			report(
				'uneven-cards',
				`Karten in einer Rasterzeile ungleich hoch: ${h.map(round).join(' / ')} px.`,
				'Einträge gleich bauen (gleiche Teile, ähnlich lange Texte) oder einen Baustein nehmen, der die Höhe angleicht; keine festen Höhen im eigenen CSS.',
				grid,
				{ heights: h.map(round).join('/') }
			);
		}
	}

	// 4. Abgeschnittener Text nach unten: overflow hidden oder line-clamp in eigenem CSS. Kürzen gehört
	// in den Text (BELLA „Card copy never truncates“); Bausteine, die selbst kürzen, sind ausgenommen.
	let cut = 0;
	for (const e of all) {
		if (cut >= 3 || !visible(e) || !text(e)) continue;
		const s = st(e);
		const clamp = s.getPropertyValue('-webkit-line-clamp');
		const clips = /^(hidden|clip)$/.test(s.overflowY) || (clamp && clamp !== 'none');
		if (!clips || e.scrollHeight <= e.clientHeight + 2) continue;
		if ([...e.classList].some((c) => c.startsWith('z-'))) continue;
		cut++;
		report(
			'cut-text',
			`${name(e)} schneidet Text unten ab: ${round(e.scrollHeight - e.clientHeight)} px Text sind nicht zu sehen („${text(e).slice(0, 30)}“).`,
			'Feste Höhe, overflow: hidden oder line-clamp im eigenen CSS entfernen und den Text kürzen; Bausteine regeln das selbst.',
			e,
			{ hidden: round(e.scrollHeight - e.clientHeight) }
		);
	}

	// 5. Fluchtlinien je Abschnitt (AIM, „grid quality“): viele verschiedene linke Kanten machen
	// unruhig. Nur als Hinweis (info), weil die Schwelle noch nicht gemessen ist.
	if (document.documentElement.clientWidth >= 768)
		for (const body of main.querySelectorAll('.z-section__body')) {
			const edges = new Set();
			for (const e of body.querySelectorAll('h2, h3, p, img, a, button, figure'))
				if (visible(e)) edges.add(Math.round(R(e).left / 4) * 4);
			if (edges.size > 8)
				report(
					'edges',
					`${edges.size} verschiedene linke Kanten in einem Abschnitt; ruhige Abschnitte haben wenige Fluchtlinien.`,
					'Inhalte an den Spalten von grid und section ausrichten; keine eigenen Einzüge (padding-left, margin-left).',
					body,
					{ edges: edges.size },
					'info'
				);
		}
	return out;
}
