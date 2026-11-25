<script>
	import Blocks from '$lib/Blocks.svelte';
	import UsageTable from '$lib/UsageTable.svelte';
	import PageHead from '$lib/PageHead.svelte';
	import { instantiate } from '@zeitonline/zds/instantiate';
	import { resolve } from '$app/paths';
	import Anatomy from '$lib/Anatomy.svelte';
	import FigmaCompare from '$lib/FigmaCompare.svelte';
	import Playground from '$lib/Playground.svelte';

	let { data } = $props();
	const c = $derived(data.component);
	const states = $derived(Object.values(c.states));
	const implemented = $derived(states.filter((s) => s.implemented));
	// Mit Figma-Momentaufnahme gilt deren berechneter Befund (er enthält die
	// Zustände); ohne sie nur, was im CSS fehlt.
	const issues = $derived(
		c.figma?.diff
			? c.figma.diff.issues.map((/** @type {string} */ text) => {
					const i = text.indexOf(': ');
					return { title: text.slice(0, i), text: text.slice(i + 2) };
				})
			: states
					.filter((s) => !s.implemented)
					.map((s) => ({ title: s.label, text: s.note ?? 'nicht umgesetzt' }))
	);
	// Abgleich mit zeit.de: Das Paket ist die Quelle, zeit.de zeigt nur Abweichungen.
	const live = $derived(c.zeitde);
	const liveDiffs = $derived(
		live
			? [
					...live.onlyLive.map((/** @type {string} */ r) => ({
						rule: r,
						text: 'nur live auf zeit.de'
					})),
					...live.onlyPackage.map((/** @type {string} */ r) => ({ rule: r, text: 'nur im Paket' })),
					...live.changed.map((/** @type {any} */ d) => ({
						rule: d.rule,
						text: `Paket „${d.package}“, live „${d.live}“`
					}))
				]
			: []
	);
	const outside = $derived((live?.elsewhere ?? []).filter((/** @type {any} */ e) => e.fromOutside));
	// Stand der Abgleiche in einem Wort; Kopf, Pflege-Zeile und Abgleich nutzen dieselben Angaben.
	const figmaCount = $derived(c.figma?.diff?.issues.length ?? 0);
	const figmaShort = $derived(
		!c.figma
			? 'kein Gegenstück'
			: !c.figma.diff
				? 'keine Momentaufnahme'
				: figmaCount
					? `${figmaCount} ${figmaCount === 1 ? 'Abweichung' : 'Abweichungen'}`
					: 'deckungsgleich'
	);
	const liveShort = $derived(
		!live
			? 'nicht abgeglichen'
			: liveDiffs.length
				? `${liveDiffs.length} ${liveDiffs.length === 1 ? 'Abweichung' : 'Abweichungen'}`
				: 'identisch'
	);
	const STATUS = { ready: 'Bereit', draft: 'Entwurf', deprecated: 'Veraltet' };
	// Im Seitenkopf: der Stand der Komponente, Abgleiche nur, wenn es einen gibt.
	const headStatus = $derived([
		STATUS[/** @type {keyof typeof STATUS} */ (c.status)] ?? c.status,
		...(c.figma?.diff ? [`Figma: ${figmaShort}`] : []),
		...(live ? [`zeit.de: ${liveShort}`] : []),
		...(!c.figma?.diff && implemented.length < states.length
			? [
					`${states.length - implemented.length} ${states.length - implemented.length === 1 ? 'Zustand fehlt' : 'Zustände fehlen'} im CSS`
				]
			: [])
	]);
	const propEntries = $derived(
		Object.entries(c.props).filter(([, p]) => !(p.type === 'text' && p.internal))
	);
	// Erst die Komponente und wie man sie einsetzt, dann die Pflege-Abschnitte.
	// Nur Abschnitte, die es auf dieser Seite gibt (z. B. nicht jede Komponente hat eine Anatomie).
	// Vier Bänder in fester Reihenfolge: Überblick, Leitlinien, Specs, Stand. Die Sprungliste folgt ihnen.
	// Nur Abschnitte, die es auf dieser Seite gibt (z. B. nicht jede Komponente hat eine Anatomie).
	const toc = $derived(
		[
			['', 'Überblick'],
			['steckbrief', 'Steckbrief'],
			['playground', 'Playground'],
			['varianten', 'Varianten'],
			['', 'Guidelines und Usage'],
			...(data.guidanceToc.length ? data.guidanceToc : [['verwendung', 'Verwendung und FAQ']]),
			['', 'Specs'],
			['anatomie', 'Anatomie'],
			['eigenschaften', 'Eigenschaften'],
			['a11y', 'Barrierefreiheit'],
			['regeln', 'Regeln'],
			['', 'Stand'],
			['verlauf', 'Entscheidungen und Verlauf'],
			['figma', 'Figma ↔ Code'],
			['abgleich', 'Abgleich']
		].filter(
			([id]) =>
				(id !== 'anatomie' || c.anatomy) &&
				(id !== 'varianten' || variants.length) &&
				(id !== 'verlauf' || data.historyHtml) &&
				(id !== 'steckbrief' || data.facts.length)
		)
	);
	const mdHref = $derived(resolve('/components/[slug].md', { slug: c.slug }));
	// Varianten auf einen Blick: die erste Auswahl-Eigenschaft, jede Ausprägung einmal gerendert —
	// dasselbe Markup wie `zds render`.
	const variantAxis = $derived(
		Object.entries(c.props).find(([, p]) => p.type === 'enum' && Object.keys(p.options).length > 1)
	);
	const variants = $derived(
		variantAxis
			? Object.entries(variantAxis[1].options).map(([value, option]) => ({
					label: option.label,
					cls: option.class,
					html: instantiate(c, { [variantAxis[0]]: value })
				}))
			: []
	);

	// Die Pflege-Abschnitte sind zugeklappt. Wer über einen Link dorthin springt, bekommt sie geöffnet.
	/** @param {HTMLDetailsElement} details */
	function openOnJump(details) {
		const sync = () => {
			if (!['#pflege', '#figma', '#abgleich'].includes(location.hash)) return;
			details.open = true;
			document.getElementById(location.hash.slice(1))?.scrollIntoView();
		};
		sync();
		addEventListener('hashchange', sync);
		return () => removeEventListener('hashchange', sync);
	}
</script>

<svelte:head>
	<title>{c.name} · ZDS</title>
	<link rel="alternate" type="text/markdown" href={mdHref} />
</svelte:head>

<main class="site-main site-main--component" id="inhalt">
	<PageHead
		crumbs={[{ label: 'Komponenten', href: '/product' }]}
		title={c.name}
		summary={c.summary}
	/>
	<ul class="status-line" aria-label="Stand">
		<!-- Nur was etwas aussagt: „kein Gegenstück“ und „nicht abgeglichen“ stehen unten unter „Stand“. -->
		{#each headStatus as item (item)}
			<li>{item}</li>
		{/each}
		{#if headStatus.length > 1}<li><a href="#abgleich">Details zum Abgleich</a></li>{/if}
	</ul>
	<UsageTable
		rows={[
			{
				label: 'Im Projekt',
				command: `npx zds add ${c.slug}`,
				text: `npx zds add ${c.slug}`,
				note: 'kopiert Markup und CSS der Komponente in dein Projekt'
			},
			{
				label: 'KI-Assistent',
				command: `npx zds component ${c.slug}`,
				text: `npx zds component ${c.slug}`,
				note: 'liefert alle Angaben dieser Seite als Daten'
			},
			{
				label: 'Markdown',
				href: mdHref,
				text: `${c.slug}.md`,
				note: 'diese Seite als Text, zum Einfügen in Prompts'
			},
			c.figma
				? {
						label: 'Figma',
						href: c.figma.url,
						text: 'In Figma öffnen',
						note: 'die Komponente in der Bibliothek'
					}
				: {
						label: 'Figma',
						text: 'Nicht in Figma',
						note: 'Im ZDS-Figma gibt es dazu keine eigene Komponente.',
						missing: true
					}
		]}
	/>

	<p class="page-band">Überblick</p>
	{#if data.facts.length}
		<section class="section" id="steckbrief" aria-labelledby="h-steckbrief">
			<h2 id="h-steckbrief">Steckbrief</h2>
			<!-- Einträge aus <slug>.md (Abschnitt „Steckbrief“), der Rest aus den Daten des Pakets. -->
			<dl class="facts">
				{#each data.facts as f (f.key)}
					<dt>{f.key}</dt>
					<dd>{@html f.html}</dd>
				{/each}
			</dl>
		</section>
	{/if}

	<section class="section" id="playground" aria-labelledby="h-pg">
		<h2 id="h-pg">Playground</h2>
		{#key c.slug}<Playground component={c} />{/key}
	</section>

	{#if variants.length}
		<section class="section" id="varianten" aria-labelledby="h-varianten">
			<h2 id="h-varianten">Varianten</h2>
			<div
				class="variant-gallery"
				class:variant-gallery--wide={c.preview === 'fill' || c.preview === 'frame'}
			>
				{#each variants as v (v.label)}
					<figure class="variant-card" class:variant-card--frame={c.preview === 'frame'}>
						<!-- Markup aus der Paket-Definition (vertrauenswürdig). inert: Die Karte zeigt die
						     Variante, bedient wird im Playground. -->
						<div class="stage zds-stage--light" class:stage--fill={c.preview === 'fill'} inert>
							{@html v.html}
						</div>
						<figcaption>
							{v.label}{#if v.cls}<code>.{v.cls}</code>{/if}
						</figcaption>
					</figure>
				{/each}
			</div>
		</section>
	{/if}

	<p class="page-band">Guidelines und Usage<span>von Design und Redaktion geschrieben</span></p>
	<section class="section prose" id="verwendung" aria-label="Verwendung und häufige Fragen">
		<!-- Redaktion aus <slug>.md; mdToHtml maskiert den Text selbst. -->
		<Blocks blocks={data.guidance} />
	</section>

	<p class="page-band">Specs<span>aus der Definition im Paket erzeugt</span></p>
	{#if c.anatomy}
		<section class="section" id="anatomie" aria-labelledby="h-anatomie">
			<h2 id="h-anatomie">Anatomie</h2>
			<p>
				Die Website findet und vermisst die Bauteile selbst. Namen und der eine Satz dazu stehen in
				der Datei der Komponente; Größen und CSS zeigt die Ansicht „Maße“.
			</p>
			{#key c.slug}<Anatomy component={c} />{/key}
		</section>
	{/if}

	<section class="section" id="eigenschaften" aria-labelledby="h-props">
		<h2 id="h-props">Eigenschaften</h2>
		<div class="panel panel--scroll">
			<table class="table">
				<thead><tr><th>Name</th><th>Werte</th><th>Wirkung</th><th>Beschreibung</th></tr></thead>
				<tbody>
					{#each propEntries as [key, p] (key)}
						<tr>
							<td><code>{key}</code></td>
							<td
								>{p.type === 'enum'
									? Object.keys(p.options).join(' · ')
									: p.type === 'boolean'
										? 'true · false'
										: 'Text'}</td
							>
							<td>
								{#if p.type === 'enum'}
									{#each Object.values(p.options) as o, i (i)}{#if o.class}<code>.{o.class}</code
											>{' '}{:else}—{' '}{/if}{/each}
								{:else if p.type === 'boolean'}
									{#if p.class}<code>.{p.class}</code>{' '}{/if}{#if p.attr}<code>[{p.attr}]</code
										>{/if}{#if p.vars}{#each Object.keys(p.vars) as v (v)}{' '}<code>{v}</code
											>{/each}{/if}
								{:else}
									maskiert eingesetzt
								{/if}
							</td>
							<td>{p.description}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section class="section" id="a11y" aria-labelledby="h-a11y">
		<h2 id="h-a11y">Barrierefreiheit</h2>
		<div class="panel">
			<ul class="checklist">
				{#each c.a11y as a (a.topic)}<li><strong>{a.topic}</strong><span>{a.text}</span></li>{/each}
			</ul>
		</div>
	</section>

	<section class="section" id="regeln" aria-labelledby="h-regeln">
		<h2 id="h-regeln">Regeln</h2>
		<p>
			Jede Regel ist prüfbar: <code>npx zds check datei.html</code> meldet Zeile, Regel und Vorschlag.
		</p>
		<div class="panel">
			<ul class="checklist">
				{#each c.rules as r (r.id)}
					<li>
						<span class="badge" class:badge--warn={r.level === 'error'} style:justify-self="start">
							{r.level === 'error' ? 'Fehler' : 'Warnung'}
						</span>
						<span>{r.text}<br /><span class="rule-id">{r.id}</span></span>
					</li>
				{/each}
			</ul>
		</div>
	</section>

	<p class="page-band">Stand</p>
	{#if data.historyHtml}
		<section class="section prose" id="verlauf" aria-labelledby="h-verlauf">
			<h2 id="h-verlauf">Entscheidungen und Verlauf</h2>
			<!-- Redaktion aus <slug>.md, Abschnitt „Entscheidungen und Verlauf“. -->
			{@html data.historyHtml}
		</section>
	{/if}
	<details class="maintenance" id="pflege" {@attach openOnJump}>
		<summary>
			Für die Pflege: Abgleich mit Figma und zeit.de
			<span>Figma: {figmaShort} / zeit.de: {liveShort}</span>
		</summary>
		<div class="maintenance__body">
			<section class="section" id="figma" aria-labelledby="h-figma">
				<h2 id="h-figma">Figma ↔ Code</h2>
				<p>
					Struktur aus der Definition gegen die Figma-Momentaufnahme; Farben und Maße am gerenderten
					Element gemessen.
				</p>
				{#key c.slug}<FigmaCompare component={c} />{/key}
			</section>

			<section class="section" id="abgleich" aria-labelledby="h-abgleich">
				<h2 id="h-abgleich">Abgleich</h2>
				<p>
					Für die Pflege: Der Code im Paket ist die Quelle. Hier steht, wo Figma und zeit.de davon
					abweichen.
				</p>
				<div class="panel">
					<dl class="sources">
						<div>
							<dt>Code</dt>
							<dd>
								{c.files.css.split('/').pop()}{c.files.js
									? ` + ${c.files.js.split('/').pop()}`
									: ''} · v{data.version}
								{#if c.provenance}<br /><span class="meta"
										>{c.provenance.source}{c.provenance.measured
											? ` · gemessen ${c.provenance.measured}`
											: ''}</span
									>{/if}
							</dd>
						</div>
						<div>
							<dt>Zustände</dt>
							<dd>{implemented.length} von {states.length} im CSS umgesetzt</dd>
						</div>
						<div>
							<dt>Figma</dt>
							<dd>
								{figmaShort}{#if c.figma?.diff}&nbsp;/ Stand {c.figma.snapshot.fetchedAt}{/if}
							</dd>
						</div>
						<div>
							<dt>zeit.de</dt>
							<dd>
								{liveShort}{#if live}&nbsp;/ Stand {live.pulledAt}{/if}{#if live?.stale}<br /><span
										class="meta">Abgleich veraltet: <code>npm run zeitde:pull</code></span
									>{/if}
							</dd>
						</div>
					</dl>
					{#if liveDiffs.length}
						<ul class="issues">
							{#each liveDiffs as d (d.rule)}<li>
									<span><strong><code>{d.rule}</code></strong>: {d.text}</span>
								</li>{/each}
						</ul>
					{/if}
					{#if live?.undocumented.length}
						<p class="outside">
							Auf zeit.de vorhanden, hier noch nicht beschrieben:
							{#each live.undocumented as cls, i (cls)}{i ? ', ' : ''}<code>.{cls}</code>{/each}
						</p>
					{/if}
					{#if outside.length}
						<details class="outside">
							<summary
								>Auf zeit.de an {live.adjustedFromOutside} Stellen von außen angepasst, in {outside.length}
								Stylesheets</summary
							>
							<ul>
								{#each outside as e (e.file)}
									<li>
										<code>{e.file}</code> · {e.fromOutside}×, etwa
										<code
											>{e.examples.find((/** @type {string} */ x) => !x.startsWith('.' + c.root)) ??
												e.examples[0]}</code
										>
									</li>
								{/each}
							</ul>
						</details>
					{/if}
					{#if issues.length}
						<ul class="issues">
							{#each issues as issue (issue.title)}<li>
									<span><strong>{issue.title}</strong>: {issue.text}</span>
								</li>{/each}
						</ul>
					{/if}
				</div>
			</section>
		</div>
	</details>
</main>

<aside class="site-rail" aria-label="Auf dieser Seite">
	<div>
		<div>
			<p class="rail-title">Auf dieser Seite</p>
			<nav class="toc">
				{#each toc as [id, label] (label)}
					{#if id}<a href="#{id}">{label}</a>{:else}<span class="toc__group">{label}</span>{/if}
				{/each}
			</nav>
		</div>
	</div>
</aside>
