<!--
  Startseite: der Gedanke hinter der CLI-Version, als Vorschlag gekennzeichnet.
  Für die ganze Runde lesbar; die offenen Fragen am Ende richten sich vor allem an die Entwicklung.
-->
<script>
	/** @type {{ version: string }} version: Fassung des Pakets aus dem Manifest. */
	let { version } = $props();

	const IDEAS = [
		{
			title: 'Eine Quelle, viele Ausgaben',
			text: 'Jede Komponente ist einmal beschrieben: Varianten, Zustände, Markup, Regeln. Daraus entstehen diese Website, fertiges Markup, der Abgleich mit Figma und die Prüfregeln. Nichts wird doppelt gepflegt.',
			code: 'src/components/button/button.def.js'
		},
		{
			title: 'Die Doku liefert aus',
			text: 'Die Website ist nicht nur Nachschlagewerk. Dasselbe Paket, aus dem sie entsteht, installieren Projekte: Tokens, CSS und Komponenten kommen von hier, in genau der Fassung, die hier beschrieben ist.',
			code: 'npm install @zeitonline/zds'
		},
		{
			title: 'Ein Skill für jeden Assistenten',
			text: 'Das System lässt sich in KI-Assistenten einbinden: als Skill in Claude Code oder Codex, als MCP-Server für Cursor oder Langdock, als Textdatei für alle anderen. Ein kopierter Auftrag reicht, kein eigenes Wissen nötig. Assistenten können die Bausteine durchsuchen und Fragen dazu beantworten.',
			code: 'npx zds skill install'
		},
		{
			title: 'Markdown als Sprache für Regeln',
			text: 'Leitfäden, Regeln sowie Do und Don’t stehen als Markdown direkt neben dem Code. Menschen lesen sie in der Dokumentation, Agenten lesen dieselbe Datei. Anders als PDFs oder Figma-Seiten ist sie eindeutig, durchsuchbar und wird mit jeder Fassung mitgeliefert.',
			code: 'src/docs/a11y-konsistenz.md'
		}
	];

	/** Schritte des Harness; `code` ist ein Befehl, `text` eine Beschreibung. */
	const LOOP = [
		{ step: 'Nachschlagen', code: 'npx zds component button' },
		{ step: 'Bauen', code: 'npx zds render button --set variant=primary' },
		{ step: 'Prüfen', code: 'npx zds check seite.html' },
		{ step: 'Bewerten', text: 'Kontroll-Agent prüft das fertige Design gegen Vorlage und Figma' },
		{ step: 'Korrigieren', text: 'Meldung mit Zeile, Regel und Vorschlag' }
	];

	/**
	 * Architektur in fünf Spalten: wer schreibt, wo es liegt, was daraus gebaut wird, auf welchem
	 * Weg es ankommt, wer es nutzt. `planned` zeichnet Kasten oder Pfeil gestrichelt.
	 * @type {{ label: string, center?: boolean, nodes: { id: string, name: string, text: string, planned?: boolean, source?: boolean }[] }[]}
	 */
	const COLUMNS = [
		{
			label: 'Pflege',
			nodes: [
				{
					id: 'team',
					name: 'Design, Entwicklung, Produkt',
					text: 'Komponenten, Regeln, Leitfäden'
				},
				{ id: 'figma', name: 'Figma-Library', text: 'Entwürfe, der Vorschlag' }
			]
		},
		{
			label: 'Quelle',
			center: true,
			nodes: [{ id: 'repo', name: 'Git-Repo', text: 'die eine Wahrheit', source: true }]
		},
		{
			label: 'Paket',
			center: true,
			nodes: [{ id: 'paket', name: '@zeitonline/zds', text: 'eine Fassung für alle' }]
		},
		{
			label: 'Nutzung',
			nodes: [
				{ id: 'website', name: 'Doku-Website', text: 'Menschen schlagen nach' },
				{ id: 'ki', name: 'KI-Assistenten', text: 'bauen und prüfen mit Skill und MCP' },
				{ id: 'zeitde', name: 'zeit.de', text: 'bezieht Komponenten (später)', planned: true }
			]
		}
	];
	/** Wer wen beliefert: [von, nach, geplant?, beidseitig?] */
	const LINKS = /** @type {[string, string, boolean?, boolean?][]} */ ([
		['team', 'repo'],
		['figma', 'repo', false, true],
		['repo', 'paket'],
		['paket', 'website'],
		['paket', 'ki'],
		['paket', 'zeitde', true]
	]);

	/** @type {{ d: string, planned?: boolean, both?: boolean }[]} */
	let paths = $state([]);

	/**
	 * Pfeile von Kasten zu Kasten, gemessen an den echten Positionen. Stehen zwei Kästen
	 * übereinander (Figma und Repo), läuft der Pfeil senkrecht. Mehrere Pfeile an einem Kasten
	 * fächern leicht auf, damit sie sich nicht überdecken.
	 * @param {HTMLElement} el
	 */
	function connectors(el) {
		const draw = () => {
			const base = el.getBoundingClientRect();
			// Jeden Kasten einmal messen, nicht je Pfeil neu
			const rects = new Map(
				[...el.querySelectorAll('[data-node]')].map((n) => [
					/** @type {HTMLElement} */ (n).dataset.node,
					n.getBoundingClientRect()
				])
			);
			/** @param {string} id */
			const rect = (id) => rects.get(id);
			/** @param {string} id @param {0 | 1} side */
			const ends = (id, side) =>
				LINKS.filter((l) => l[side] === id && rect(l[0])?.left !== rect(l[1])?.left);
			paths = LINKS.flatMap((link) => {
				const [from, to, planned, both] = link;
				const a = rect(from);
				const b = rect(to);
				if (!a || !b || !a.width) return [];
				if (Math.abs(a.left - b.left) < 2) {
					// gleiche Spalte: senkrecht von unten nach oben
					const x = a.left + a.width / 2 - base.left;
					return [{ d: `M${x} ${a.bottom - base.top + 2}V${b.top - base.top - 2}`, planned, both }];
				}
				const outs = ends(from, 0);
				const ins = ends(to, 1);
				const off = (/** @type {any[]} */ list) =>
					list.length > 2 ? 0 : (list.indexOf(link) - (list.length - 1) / 2) * 10;
				const x1 = a.right - base.left;
				const y1 = a.top + a.height / 2 - base.top + off(outs);
				const x2 = b.left - base.left - 2;
				const y2 = b.top + b.height / 2 - base.top + off(ins);
				const dx = (x2 - x1) / 2;
				return [
					{ d: `M${x1} ${y1} C${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}`, planned, both }
				];
			});
		};
		const observer = new ResizeObserver(draw);
		observer.observe(el);
		return () => observer.disconnect();
	}

	const ADVANTAGES = [
		[
			'Langfristig gültig',
			'Die Beschreibung wird mit dem Code gepflegt und mit jeder Fassung des Pakets ausgeliefert.'
		],
		[
			'Für KI-Assistenten lesbar',
			'Assistenten finden Bausteine und Regeln, beantworten Fragen dazu und bauen daraus korrekt. Das gilt für Claude Code und Codex und, sobald angebunden, auch für Langdock.'
		],
		[
			'Für Menschen verständlich',
			'Jedes Element ist so beschrieben, dass Design und Entwicklung es gleich verstehen.'
		],
		['Abweichungen sichtbar', 'Abweichungen zu Figma und zu zeit.de werden automatisch angezeigt.'],
		['Pflegbar', 'Texte lassen sich im Browser pflegen, Regeln liegen als Markdown im Code.']
	];

	const STEPS = [
		[
			'Erst',
			'Reine Dokumentation der Komponenten, Wissensquelle und Design-Harness für Agenten, ohne Auslieferung an zeit.de.'
		],
		[
			'Später',
			'Das Paket liefert auch Code an die Devs aus und wird von zeit.de und Projekten installiert.'
		]
	];

	const QUESTIONS = [
		'Was braucht Schritt 1 mindestens, damit Menschen und Assistenten damit arbeiten können?',
		'Welche Form soll das Paket für Schritt 2 haben, etwa npm-Paket, Web Components oder anderes?',
		'Wie werden Versionen gepflegt, auch solange noch nicht ausgeliefert wird?'
	];
</script>

<section class="proposal" aria-labelledby="proposal-title">
	<header class="proposal__head">
		<h2 id="proposal-title" class="proposal__title">
			Die Doku als Ort, der das Design-System ausliefert
		</h2>
		<p class="proposal__lead">
			Ein Vorschlag für eine gemeinsame Quelle für Code, Dokumentation und Figma, die Menschen und
			KI-Assistenten gleichermaßen nutzen.
		</p>
	</header>

	<div class="proposal__part">
		<h3 class="proposal__heading">Ausgangslage</h3>
		<div class="proposal__text">
			<p>
				Aktuell haben wir eine Figma-Library, aber keine gemeinsame Doku für den Code. Verbindlich
				ist der Code, Figma zeigt die Layouts.
			</p>
			<p>
				Die Idee für die Zukunft ist, dass Code, Dokumentation und Auslieferung aus einer
				gemeinsamen Quelle entstehen und die Parität mit Figma gewahrt bleibt. Die
				Dokumentations-Website ist dabei zugleich das Paket, aus dem zeit.de und KI-Assistenten
				dieselben Bausteine und Regeln beziehen.
			</p>
		</div>
	</div>

	<div class="proposal__part">
		<h3 class="proposal__heading">Die Idee</h3>
		<div class="proposal__ideas">
			{#each IDEAS as idea (idea.title)}
				<article class="proposal__idea">
					<h4>{idea.title}</h4>
					<p>{idea.text}</p>
					<code>{idea.code}</code>
				</article>
			{/each}
		</div>

		<div class="proposal__harness">
			<div class="proposal__harness-text">
				<h4>Ein Design-Harness für Agenten</h4>
				<p>
					KI-Assistenten arbeiten nach festen Regeln, nicht frei. Das Harness hat dafür mehrere
					Ebenen: Der Assistent schaut nach, wie ein Element aufgebaut ist, und baut es aus der
					Definition. Das System prüft das Ergebnis automatisch und meldet Abweichungen mit Zeile,
					Regel und Vorschlag. Danach bewertet ein Kontroll-Agent das fertige Design, etwa ob
					Layout, Zustände und Texte zur Vorlage und zur Figma-Library passen.
				</p>
			</div>
			<ol class="proposal__loop">
				{#each LOOP as item (item.step)}
					<li>
						<strong>{item.step}</strong>
						{#if item.code}<code>{item.code}</code>{:else}<span>{item.text}</span>{/if}
					</li>
				{/each}
			</ol>
		</div>
	</div>

	<div class="proposal__part">
		<h3 class="proposal__heading">Architektur</h3>
		<p class="proposal__text">
			Design, Entwicklung und Produkt pflegen alles an einem Ort. Daraus entsteht ein Paket in genau
			einer Fassung, aus dem Website, KI-Assistenten und später zeit.de ihre Bausteine holen.
		</p>
		<figure class="architecture">
			<div class="architecture__columns" {@attach connectors}>
				<!-- Pfeile von Kasten zu Kasten; auf schmalen Bildschirmen stehen die Spalten untereinander. -->
				<svg class="architecture__links" aria-hidden="true">
					<defs>
						<marker
							id="architecture-head"
							viewBox="0 0 10 10"
							refX="8"
							refY="5"
							markerWidth="7"
							markerHeight="7"
							orient="auto-start-reverse"
						>
							<path d="M1 1 8 5 1 9" fill="none" stroke="currentColor" stroke-width="1.5" />
						</marker>
					</defs>
					{#each paths as path (path.d)}
						<path
							d={path.d}
							class="architecture__link"
							class:architecture__link--planned={path.planned}
							marker-end="url(#architecture-head)"
							marker-start={path.both ? 'url(#architecture-head)' : undefined}
						/>
					{/each}
				</svg>
				{#each COLUMNS as column, i (column.label)}
					{#if i}<span class="architecture__arrow" aria-hidden="true"></span>{/if}
					<div class="architecture__column" class:architecture__column--center={column.center}>
						<span class="architecture__label">{column.label}</span>
						<ul class="architecture__list">
							{#each column.nodes as node (node.id)}
								<li
									class="architecture__box"
									class:architecture__box--planned={node.planned}
									class:architecture__box--source={node.source}
									class:architecture__box--package={node.id === 'paket'}
									data-node={node.id}
								>
									<strong>{node.name}</strong>
									<span>{node.text}</span>
									{#if node.id === 'paket'}<em>Fassung {version}</em>{/if}
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</div>
			<figcaption class="meta">
				Durchgezogen: vorhanden. Gestrichelt: später. Figma und Repo gleichen sich in beide
				Richtungen ab.
			</figcaption>
		</figure>
	</div>

	<div class="proposal__part">
		<h3 class="proposal__heading">Vorteile</h3>
		<ul class="proposal__advantages">
			{#each ADVANTAGES as [title, text] (title)}
				<li><strong>{title}:</strong> {text}</li>
			{/each}
		</ul>
	</div>

	<div class="proposal__questions">
		<h3 class="proposal__heading">Offene Fragen</h3>
		<p>Ein möglicher Weg in zwei Schritten:</p>
		<ol class="proposal__steps">
			{#each STEPS as [when, text] (when)}
				<li><strong>{when}</strong><span>{text}</span></li>
			{/each}
		</ol>
		<h4>Offen</h4>
		<ol>
			{#each QUESTIONS as q (q)}
				<li>{q}</li>
			{/each}
		</ol>
		<p class="meta">
			Wie es heute funktioniert: <a href="/docs/loslegen">Loslegen</a> /
			<a href="/docs/neue-komponente">Neue Komponente</a>
		</p>
	</div>
</section>

<style>
	.proposal {
		display: flex;
		flex-direction: column;
		gap: 56px;
		padding-top: 56px;
		border-top: 1px solid var(--site-border);
	}
	.proposal__head {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
		max-width: 760px;
	}
	.proposal__title {
		margin: 0;
		font-size: var(--site-type-xl);
		line-height: 1.15;
		letter-spacing: var(--site-tracking-xl);
		text-wrap: balance;
	}
	.proposal__lead {
		margin: 0;
		font-size: var(--site-type-l);
		line-height: 1.55;
		color: var(--site-soft);
	}
	.proposal__part {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.proposal__heading {
		margin: 0;
		font-size: var(--site-type-l);
		letter-spacing: var(--site-tracking-l);
	}
	.proposal h4 {
		margin: 0;
		font-size: var(--site-type-m);
	}
	.proposal p,
	.proposal li {
		color: var(--site-soft);
	}
	.proposal strong {
		color: var(--site-text);
	}
	.proposal__text {
		display: flex;
		flex-direction: column;
		gap: 12px;
		max-width: 760px;
		margin: 0;
		font-size: var(--site-type-m);
		line-height: 1.6;
	}
	.proposal__text p {
		margin: 0;
	}
	.proposal__ideas {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 40px;
	}
	/* Liste mit Haarlinien statt vier Kästen */
	.proposal__idea {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 16px 0 24px;
		border-top: 1px solid var(--site-border);
	}
	.proposal__idea p {
		flex: 1;
		margin: 0;
		font-size: var(--site-type-m);
		line-height: 1.55;
	}
	.proposal code {
		align-self: flex-start;
		padding: 4px 8px;
		border-radius: var(--site-radius-small);
		background: var(--site-code);
		font-size: var(--site-type-s);
		color: var(--site-text);
		overflow-wrap: anywhere;
	}
	/* Harness: Text links, die Schritte rechts nummeriert (echte Reihenfolge) */
	.proposal__harness {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		gap: 32px;
		align-items: center;
		padding: 24px;
		border-radius: var(--site-radius-large);
		background: var(--site-surface);
	}
	.proposal__harness-text {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.proposal__harness-text p {
		margin: 0;
		line-height: 1.6;
	}
	.proposal__loop {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
		counter-reset: step;
	}
	.proposal__loop li {
		display: grid;
		grid-template-columns: 28px minmax(0, 1fr);
		grid-template-rows: auto auto;
		column-gap: 12px;
		padding: 8px 12px;
		border-radius: var(--site-radius);
		background: var(--site-bg);
		box-shadow: var(--site-ring);
		counter-increment: step;
	}
	.proposal__loop li::before {
		content: counter(step);
		grid-row: span 2;
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border: 1px solid var(--site-border);
		border-radius: 50%;
		background: var(--site-bg);
		color: var(--site-text);
		font-size: var(--site-type-s);
		font-weight: 600;
	}
	.proposal__loop code {
		padding: 0;
		background: none;
		color: var(--site-muted);
	}
	.proposal__loop span {
		font-size: var(--site-type-m);
		color: var(--site-muted);
	}
	/* Architektur: drei Spalten Quelle → Ausgaben → Nutzung, auf dem Handy untereinander */
	.architecture {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 8px 0 0;
		padding: 24px;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius-large);
	}
	.architecture__columns {
		position: relative;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		align-items: start;
		gap: 32px;
	}
	.architecture__links {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
		color: var(--site-muted);
	}
	.architecture__link {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.25;
	}
	.architecture__link--planned {
		stroke-dasharray: 5 4;
	}
	.architecture__column {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	/* Das Paket steht mittig in seiner Spalte: alle Pfeile laufen durch diesen einen Kasten. */
	.architecture__column--center {
		align-self: stretch;
	}
	.architecture__column--center .architecture__list {
		flex: 1;
		justify-content: center;
	}
	.architecture__label {
		font-size: var(--site-type-s);
		color: var(--site-muted);
	}
	.architecture__list {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.architecture__box {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 8px 12px;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius);
		background: var(--site-surface);
		font-size: var(--site-type-s);
		line-height: 1.4;
		color: var(--site-muted);
	}
	.architecture__box strong {
		font-size: var(--site-type-m);
	}
	.architecture__box--planned {
		border-style: dashed;
		background: none;
	}
	.architecture__box--source {
		padding-block: 20px;
		border-color: var(--site-focus);
		background: color-mix(in srgb, var(--site-focus) 6%, var(--site-surface));
	}
	.architecture__box--package {
		padding-block: 24px;
		border-color: var(--site-text);
		background: var(--site-bg);
	}
	.architecture__box em {
		font-size: var(--site-type-s);
		font-style: normal;
		color: var(--site-focus);
	}
	/* Pfeile zwischen den Spalten nur auf schmalen Bildschirmen (dort stehen die Spalten untereinander) */
	.architecture__arrow {
		display: none;
		position: relative;
		height: 1px;
		background: var(--site-border);
	}
	.architecture__arrow::after {
		content: '';
		position: absolute;
		top: -4px;
		right: 0;
		width: 8px;
		height: 8px;
		border-top: 1px solid var(--site-muted);
		border-right: 1px solid var(--site-muted);
		transform: rotate(45deg);
	}
	.architecture figcaption {
		margin: 0;
	}
	.proposal__advantages {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding: 24px 24px 24px 40px;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius-large);
		background: var(--site-surface);
		line-height: 1.55;
	}
	.proposal__questions {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 24px;
		border: 1px solid color-mix(in srgb, var(--site-focus) 22%, var(--site-border));
		border-radius: var(--site-radius-large);
		background: color-mix(in srgb, var(--site-focus) 5%, var(--site-bg));
	}
	.proposal__questions > p {
		margin: 0;
	}
	.proposal__questions h4 {
		margin-top: 8px;
	}
	.proposal__questions ol {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding-left: 20px;
	}
	/* Zwei Schritte nebeneinander, als Karten statt nummerierter Liste */
	.proposal__questions .proposal__steps {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		padding: 0;
		list-style: none;
	}
	.proposal__steps li {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 16px 16px;
		border-radius: var(--site-radius);
		background: var(--site-bg);
		line-height: 1.55;
	}
	.proposal__questions .meta {
		margin: 8px 0 0;
	}
	@media (max-width: 800px) {
		.proposal__ideas,
		.proposal__harness,
		.proposal__questions .proposal__steps {
			grid-template-columns: minmax(0, 1fr);
		}
		.proposal__harness,
		.proposal__questions,
		.architecture {
			padding: 20px;
		}
		.proposal__advantages {
			padding: 20px 20px 20px 32px;
		}
		.architecture__columns {
			grid-template-columns: minmax(0, 1fr);
			gap: 12px;
		}
		.architecture__links {
			display: none;
		}
		.architecture__arrow {
			display: block;
			justify-self: center;
			width: 1px;
			height: 24px;
		}
		.architecture__arrow::after {
			top: auto;
			right: auto;
			bottom: 0;
			left: 50%;
			transform: translateX(-50%) rotate(135deg);
		}
	}
</style>
