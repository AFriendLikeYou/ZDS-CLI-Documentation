<script>
	import Clamp from '$lib/Clamp.svelte';
	import Blocks from '$lib/Blocks.svelte';
	import PageBar from '$lib/PageBar.svelte';
	import Code from '$lib/Code.svelte';
	import TokenName from '$lib/TokenName.svelte';
	import PageHead from '$lib/PageHead.svelte';
	import { resolve } from '$app/paths';
	import Anatomy from '$lib/Anatomy.svelte';
	import FigmaCompare from '$lib/FigmaCompare.svelte';
	import Playground from '$lib/Playground.svelte';
	import VariantMatrix from '$lib/VariantMatrix.svelte';
	import LayoutDemo from '$lib/LayoutDemo.svelte';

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
	const STATUS = {
		ready: { label: 'Bereit', tone: 'badge--ok' },
		draft: { label: 'Entwurf', tone: 'badge--info' },
		proposal: { label: 'Entwurf ohne Figma-Vorlage', tone: 'badge--warn' },
		deprecated: { label: 'Veraltet', tone: 'badge--warn' },
		test: { label: 'Test, nicht verwenden', tone: 'badge--warn' }
	};
	const status = $derived(
		STATUS[/** @type {keyof typeof STATUS} */ (c.proposal ? 'proposal' : c.status)] ?? {
			label: c.status,
			tone: ''
		}
	);
	const missing = $derived(states.length - implemented.length);
	/** Art der Vorschau je Token-Name. @param {string} name */
	const tokenKind = (name) =>
		/-color-/.test(name)
			? 'color'
			: /-space-/.test(name)
				? 'space'
				: /-radius-/.test(name)
					? 'radius'
					: /-(fontsize|lineheight)-/.test(name)
						? 'type'
						: 'none';
	/** „1rem“ → „16 px“, Farben und anderes bleiben. @param {string | undefined} v */
	const tokenValue = (v) =>
		!v ? '' : /^[\d.]+rem$/.test(v) ? `${Math.round(parseFloat(v) * 16 * 100) / 100} px` : v;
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
			['aufbau', 'Aufbau'],
			['playground', 'Playground'],
			['varianten', 'Varianten'],
			['', 'Guidelines und Usage'],
			...(data.guidanceToc.length ? data.guidanceToc : [['verwendung', 'Verwendung und FAQ']]),
			['', 'Specs'],
			['einbinden', 'Einbinden'],
			['anatomie', 'Anatomie'],
			['eigenschaften', 'Eigenschaften'],
			['tokens', 'Tokens'],
			['a11y', 'Barrierefreiheit'],
			['regeln', 'Regeln'],
			['', 'Stand'],
			['verlauf', 'Entscheidungen und Verlauf'],
			['figma', 'Figma ↔ Code'],
			['abgleich', 'Abgleich']
		].filter(
			([id]) =>
				(id !== 'anatomie' || c.anatomy) &&
				(id !== 'aufbau' || data.layoutDemo) &&
				(id !== 'varianten' || hasVariants) &&
				(id !== 'verlauf' || data.historyHtml) &&
				(id !== 'tokens' || c.tokens?.length) &&
				(id !== 'steckbrief' || data.facts.length)
		)
	);
	const mdHref = $derived(resolve('/components/[slug].md', { slug: c.slug }));
	// Varianten-Raster nur, wenn es etwas zu vergleichen gibt: eine Auswahl-Eigenschaft oder Zustände.
	const hasVariants = $derived(
		Object.values(c.props).some((p) => p.type === 'enum' && Object.keys(p.options).length > 1) ||
			Object.values(c.states).filter((s) => s.implemented).length > 1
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
	<title>{c.name} / ZEIT Design</title>
	<link rel="alternate" type="text/markdown" href={mdHref} />
</svelte:head>

<main class="site-main site-main--component" id="inhalt">
	<PageHead
		crumbs={data.level
			? [
					{ label: 'Komponenten', href: '/product' },
					{ label: data.level.name, href: `/levels/${data.level.level}` }
				]
			: [{ label: 'Komponenten', href: '/product' }]}
		title={c.name}
		summary={c.summary}
	/>
	<PageBar md={mdHref} command="npx --no-install zds component {c.slug}">
		<!-- Nur was etwas aussagt: „kein Gegenstück“ und „nicht abgeglichen“ stehen unten unter „Stand“. -->
		<span class="badge {status.tone}">{status.label}</span>
		<span>Fassung <b>{data.version}</b></span>
		{#if c.figma}
			<span>Figma <a href={c.figma.url}>{c.figma.diff ? figmaShort : 'öffnen'} ↗</a></span>
		{/if}
		{#if live}<span>zeit.de <a href="#abgleich">{liveShort}</a></span>{/if}
		{#if !c.figma?.diff && missing}
			<span>{missing} {missing === 1 ? 'Zustand fehlt' : 'Zustände fehlen'} im CSS</span>
		{/if}
	</PageBar>

	{#if c.proposal}
		<div class="proposal-note" role="note">
			<strong>Entwurf ohne Figma-Vorlage</strong>
			<p>Vor dem Livegang in Figma bauen: {c.proposal.figma}.</p>
			<p>Warum es ihn gibt: {c.proposal.reason}</p>
		</div>
	{/if}

	<p class="page-band">Überblick</p>
	{#if data.facts.length}
		<section class="section" id="steckbrief" aria-labelledby="h-steckbrief">
			<h2 id="h-steckbrief">Steckbrief</h2>
			<!-- Einträge aus <slug>.md (Abschnitt „Steckbrief“), der Rest aus den Daten des Pakets. -->
			<dl class="facts">
				{#each data.facts as f (f.key)}
					<dt>{f.key}</dt>
					<dd><Clamp lines={2} block>{@html f.html}</Clamp></dd>
				{/each}
			</dl>
		</section>
	{/if}

	{#if data.layoutDemo}
		<section class="section" id="aufbau" aria-labelledby="h-aufbau">
			<h2 id="h-aufbau">Aufbau</h2>
			<p>
				{data.layoutDemo.kind === 'measures'
					? 'Maßstäblich: wie viel vom Bildschirm Seitenrahmen, Inhalt und Seitenrand einnehmen.'
					: 'Mit nummerierten Platzhaltern statt Inhalt, damit Spalten und Abstände sichtbar werden.'}
			</p>
			{#key c.slug}<LayoutDemo demo={data.layoutDemo} name={c.name} />{/key}
		</section>
	{/if}

	<section class="section" id="playground" aria-labelledby="h-pg">
		<h2 id="h-pg">Playground</h2>
		{#key c.slug}<Playground component={c} />{/key}
	</section>

	{#if hasVariants}
		<section class="section" id="varianten" aria-labelledby="h-varianten">
			<h2 id="h-varianten">Varianten</h2>
			<p>
				Alle Varianten in allen Zuständen auf einen Blick, alles andere steht auf dem Standardwert.
			</p>
			{#key c.slug}<VariantMatrix component={c} />{/key}
		</section>
	{/if}

	<p class="page-band">Guidelines und Usage<span>von Design und Redaktion geschrieben</span></p>
	<section class="section prose" id="verwendung" aria-label="Verwendung und häufige Fragen">
		<!-- Redaktion aus <slug>.md; mdToHtml maskiert den Text selbst. -->
		<Blocks blocks={data.guidance} />
	</section>

	<p class="page-band">Specs<span>aus der Definition im Paket erzeugt</span></p>
	<section class="section" id="einbinden" aria-labelledby="h-einbinden">
		<h2 id="h-einbinden">Einbinden</h2>
		<p>
			Kopiert CSS und Verhalten der Komponente in den Ordner <code>zds/</code> deines Projekts, dazu
			ein Beispiel-Markup. Die Tokens kommen aus <code>@zeitonline/design-system</code>.
		</p>
		<Code lang="sh" code="npx --no-install zds add {c.slug}" />
	</section>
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

	{#if c.tokens?.length}
		<section class="section" id="tokens" aria-labelledby="h-tokens">
			<h2 id="h-tokens">Tokens</h2>
			<p>
				Aus dem CSS der Komponente gelesen: Diese Rollen nutzt sie, und nur diese gehören in
				Anpassungen.
			</p>
			<div class="token-use">
				{#each c.tokens as group (group.group)}
					<h3 class="token-use__group">{group.group}</h3>
					<ul class="token-use__list">
						{#each group.tokens as t (t.name)}
							{@const v = data.tokenValues[t.name]}
							{@const kind = tokenKind(t.name)}
							<li class="token-use__row">
								<!-- Vorschau aus dem echten Wert: Farbe hell/dunkel, Abstand als Balken, Radius als Ecke -->
								<span
									class="token-use__preview token-use__preview--{kind}"
									style:--light={v?.light}
									style:--dark={v?.dark ?? v?.light}
									aria-hidden="true">{kind === 'type' ? 'Aa' : ''}</span
								>
								<span class="token-use__name"><TokenName name={t.name} /></span>
								<span class="token-use__props">{t.properties.join(', ')}</span>
								<span class="token-use__value"
									>{tokenValue(v?.light)}{#if v && v.dark !== v.light}&nbsp;/ {tokenValue(
											v.dark
										)}{/if}</span
								>
							</li>
						{/each}
					</ul>
				{/each}
			</div>
		</section>
	{/if}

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
				{#each toc as [id, label] (`${id}|${label}`)}
					{#if id}<a href="#{id}">{label}</a>{:else}<span class="toc__group">{label}</span>{/if}
				{/each}
			</nav>
		</div>
	</div>
</aside>
