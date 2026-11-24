<script>
	import { resolve } from '$app/paths';
	import Anatomy from '$lib/Anatomy.svelte';
	import CopyButton from '$lib/CopyButton.svelte';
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
	const figmaStatus = $derived(
		!c.figma
			? 'kein Gegenstück'
			: !c.figma.diff
				? 'verknüpft, keine Momentaufnahme'
				: `${c.figma.diff.issues.length ? `${c.figma.diff.issues.length} Abweichungen` : 'deckungsgleich'} · Stand ${c.figma.snapshot.fetchedAt}`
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
	const liveStatus = $derived(
		!live
			? 'noch nicht abgeglichen'
			: `${liveDiffs.length ? `${liveDiffs.length} Abweichungen` : 'live identisch'} · Stand ${live.pulledAt}`
	);
	const outside = $derived((live?.elsewhere ?? []).filter((/** @type {any} */ e) => e.fromOutside));
	// Kurzer Stand für den Seitenkopf; die Einzelheiten stehen unten im Abgleich.
	const STATUS = { ready: 'Bereit', draft: 'Entwurf', deprecated: 'Veraltet' };
	const statusItems = $derived([
		{
			label: STATUS[/** @type {keyof typeof STATUS} */ (c.status)] ?? c.status,
			tone: c.status === 'ready' ? 'ok' : 'warn'
		},
		{
			label: `Figma: ${!c.figma ? 'kein Gegenstück' : !c.figma.diff ? 'keine Momentaufnahme' : c.figma.diff.issues.length ? `${c.figma.diff.issues.length} Abweichungen` : 'deckungsgleich'}`,
			tone: !c.figma?.diff ? 'neutral' : c.figma.diff.issues.length ? 'warn' : 'ok'
		},
		{
			label: `zeit.de: ${!live ? 'nicht abgeglichen' : liveDiffs.length ? `${liveDiffs.length} Abweichungen` : 'identisch'}`,
			tone: !live ? 'neutral' : liveDiffs.length ? 'warn' : 'ok'
		},
		...(!c.figma?.diff && implemented.length < states.length
			? [{ label: `${states.length - implemented.length} Zustände fehlen im CSS`, tone: 'warn' }]
			: [])
	]);
	const propEntries = $derived(
		Object.entries(c.props).filter(([, p]) => !(p.type === 'text' && p.internal))
	);
	// Erst die Komponente und wie man sie einsetzt, dann die Pflege-Abschnitte.
	// Nur Abschnitte, die es auf dieser Seite gibt (z. B. nicht jede Komponente hat eine Anatomie).
	const toc = $derived(
		[
			['playground', 'Playground'],
			['anatomie', 'Anatomie'],
			['verwendung', 'Verwendung & FAQ'],
			['eigenschaften', 'Eigenschaften'],
			['a11y', 'Barrierefreiheit'],
			['regeln', 'Regeln'],
			['figma', 'Figma ↔ Code'],
			['abgleich', 'Abgleich']
		].filter(([id]) => id !== 'anatomie' || c.anatomy)
	);
	const mdHref = $derived(resolve('/components/[slug].md', { slug: c.slug }));
</script>

<svelte:head>
	<title>{c.name} · ZDS CLI-Version</title>
	<link rel="alternate" type="text/markdown" href={mdHref} />
</svelte:head>

<main class="site-main" id="inhalt">
	<div class="crumb"><a href={resolve('/')}>Komponenten</a> / {c.category}</div>
	<h1>{c.name}</h1>
	<p class="lead">{c.summary}</p>
	<ul class="status-line" aria-label="Stand">
		{#each statusItems as item (item.label)}
			<li>
				<span class="status-dot status-dot--{item.tone}" aria-hidden="true"></span>{item.label}
			</li>
		{/each}
		<li><a href="#abgleich">Details zum Abgleich</a></li>
	</ul>
	<div class="actions">
		{#if c.figma}<a class="action" href={c.figma.url}
				>In Figma öffnen <span aria-hidden="true">↗</span></a
			>{/if}
		<a class="action" href={mdHref}>Als Markdown</a>
		<CopyButton text="npx zds add {c.slug}" class="action action--mono"
			>npx zds add {c.slug}</CopyButton
		>
	</div>

	<section class="section" id="playground" aria-labelledby="h-pg">
		<h2 id="h-pg">Playground</h2>
		{#key c.slug}<Playground component={c} />{/key}
	</section>

	{#if c.anatomy}
		<section class="section" id="anatomie" aria-labelledby="h-anatomie">
			<h2 id="h-anatomie">Anatomie</h2>
			<p>Bauteile am echten Rendering vermessen; die Deklarationen stammen aus dem Pattern-CSS.</p>
			{#key c.slug}<Anatomy component={c} />{/key}
		</section>
	{/if}

	<section class="section prose" id="verwendung" aria-label="Verwendung und häufige Fragen">
		<!-- Redaktion aus <slug>.md; mdToHtml maskiert den Text selbst. -->
		{@html data.guidanceHtml}
	</section>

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
						{c.files.css.split('/').pop()}{c.files.js ? ` + ${c.files.js.split('/').pop()}` : ''} · v{data.version}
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
					<dd>{figmaStatus}</dd>
				</div>
				<div>
					<dt>zeit.de</dt>
					<dd>
						{liveStatus}{#if live?.stale}<br /><span class="meta"
								>Abgleich veraltet: <code>npm run zeitde:pull</code></span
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
</main>

<aside class="site-rail" aria-label="Auf dieser Seite">
	<div>
		<div>
			<p class="rail-title">Auf dieser Seite</p>
			<nav class="toc">
				{#each toc as [id, label] (id)}<a href="#{id}">{label}</a>{/each}
			</nav>
		</div>
		<div class="agent-box">
			<p class="rail-title">Für Agenten</p>
			<p>Dieselben Daten, versionsgenau:</p>
			<code>npx zds component {c.slug}</code>
			<code>zds_component {'{'} slug: "{c.slug}" {'}'}</code>
			<a href={mdHref}>{c.slug}.md</a>
		</div>
	</div>
</aside>
