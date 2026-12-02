<script>
	import { scrollSpy } from '$lib/scroll-spy.js';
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
	// Regler zum Feinjustieren (DialKit): mit ?dials einschalten, mit ?dials=0 aus. Merkt sich die Wahl.
	let dials = $state(false);
	$effect(() => {
		const q = new URLSearchParams(location.search).get('dials');
		if (q !== null) localStorage.setItem('zds-dials', q === '0' ? '0' : '1');
		dials = localStorage.getItem('zds-dials') === '1';
	});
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
	// Vier feste Reiter wie in der abgestimmten Schablone. Jeder Reiter hat seine eigene Sprungliste;
	// Abschnitte ohne Inhalt entfallen.
	const TABS = /** @type {const} */ ([
		['anwendung', 'Anwendung'],
		['umsetzung', 'Umsetzung'],
		['accessibility', 'Accessibility'],
		['code', 'Code']
	]);
	/** @type {'anwendung' | 'umsetzung' | 'accessibility' | 'code'} */
	let tab = $state('anwendung');
	/** @type {'web' | 'app'} */
	let platform = $state('web');
	// Der Schalter erscheint nur, wenn der Steckbrief die Apps nennt.
	const hasApp = $derived(
		data.facts.some((/** @type {any} */ f) => f.key === 'Plattformen' && /App/.test(f.html))
	);
	/** Titel auf der Seite, wo er vom Namen in der Datei abweicht. @type {Record<string, string>} */
	const TITLES = { Wording: 'Inhalte befüllen' };
	// Kapitel aus „## Verhalten“, die zur Barrierefreiheit gehören.
	const A11Y_TITLES = ['Ansage', 'Fokus und Tastatur', 'Dauer und Einstellung'];
	const USE = ['Verwenden', 'Wann verwenden', 'Wann nicht', 'Abgrenzung', 'Varianten', 'Wording'];
	const CODE = ['Noch nicht umgesetzt', 'Im Code einbinden', 'Häufige Fragen'];
	/** @typedef {{ id: string, title: string, source: string, blocks: any[] }} Chapter */
	const chapters = $derived(/** @type {Chapter[]} */ (data.chapters));
	const useChapters = $derived(chapters.filter((ch) => USE.includes(ch.source)));
	const behavior = $derived(chapters.filter((ch) => ch.source === 'Verhalten'));
	const anatomyChapter = $derived(behavior.find((ch) => ch.title === 'Anatomie'));
	const buildChapters = $derived(
		behavior.filter((ch) => ch.title !== 'Anatomie' && !A11Y_TITLES.includes(ch.title))
	);
	// Kriterien: Vorgabe und Stand getrennt. In der Redaktion steht beides in einem Text, die
	// Abweichung (aus Figma) und der Stand im Code sind mit „Abweichung:“ und „Code heute:“ markiert.
	const a11yGoal = $derived(c.a11y.find((/** @type {any} */ a) => a.topic === 'Ziel'));
	const a11yRows = $derived(
		c.a11y
			.filter((/** @type {any} */ a) => a.topic !== 'Ziel')
			.map((/** @type {any} */ a) => {
				const [rule, ...rest] = String(a.text).split(/\s*(Abweichung(?: App)?|Code heute):\s*/);
				/** @type {{ label: string, text: string }[]} */
				const notes = [];
				for (let i = 0; i < rest.length; i += 2) notes.push({ label: rest[i], text: rest[i + 1] });
				return { topic: a.topic, rule, notes };
			})
	);
	const a11ySplit = $derived(a11yRows.some((/** @type {any} */ r) => r.notes.length));
	const a11yChapters = $derived(behavior.filter((ch) => A11Y_TITLES.includes(ch.title)));
	const codeChapters = $derived(
		chapters.filter((ch) => CODE.includes(ch.source) || ![...USE, 'Verhalten'].includes(ch.source))
	);
	const web = $derived(platform === 'web');
	/** @type {Record<string, [string, string][]>} */
	const tocs = $derived({
		anwendung: [
			...(data.facts.length ? [['steckbrief', 'Steckbrief']] : []),
			...useChapters.map((ch) => [ch.id, TITLES[ch.title] ?? ch.title]),
			...(data.related.length ? [['verwandt', 'Verwandte Komponenten']] : [])
		],
		umsetzung: [
			...(c.anatomy || anatomyChapter ? [['anatomie', 'Anatomie']] : []),
			...(web && data.layoutDemo ? [['aufbau', 'Aufbau']] : []),
			...(web && hasVariants ? [['varianten', 'Varianten und Zustände']] : []),
			...buildChapters.map((ch) => [ch.id, ch.title])
		],
		accessibility: [['a11y', 'Kriterien'], ...a11yChapters.map((ch) => [ch.id, ch.title])],
		code: [
			...(web
				? [
						['einbinden', 'Einbinden'],
						['eigenschaften', 'Eigenschaften'],
						...(c.tokens?.length ? [['tokens', 'Tokens']] : []),
						['regeln', 'Regeln']
					]
				: []),
			...codeChapters.map((ch) => [ch.id, ch.title]),
			...(data.historyHtml ? [['verlauf', 'Entscheidungen und Verlauf']] : []),
			...(web ? [['pflege', 'Abgleich mit Figma und zeit.de']] : [])
		]
	});
	const toc = $derived(/** @type {[string, string][]} */ (tocs[tab]));

	/** @param {typeof tab} id */
	function selectTab(id) {
		tab = id;
		history.replaceState(history.state, '', `#${id}`);
		// Haftet die Leiste schon oben, beginnt der neue Reiter direkt darunter.
		requestAnimationFrame(() => {
			const pane = document.getElementById(id);
			if (pane && pane.getBoundingClientRect().top < 120) pane.scrollIntoView();
		});
	}
	/** @param {KeyboardEvent} e */
	function tabKeys(e) {
		const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
		if (!step) return;
		const i = TABS.findIndex(([id]) => id === tab);
		const next = TABS[(i + step + TABS.length) % TABS.length][0];
		selectTab(next);
		document.getElementById(`tab-${next}`)?.focus();
	}
	// Jede Kapitelüberschrift bekommt einen Anker zum Kopieren der Adresse (erscheint bei Zeiger oder Fokus).
	/** @param {HTMLElement} main */
	function headingAnchors(main) {
		for (const section of main.querySelectorAll('.doc-pane .section[id]')) {
			const h = section.querySelector(':scope > h2');
			if (!h || h.querySelector('.heading-anchor')) continue;
			const a = document.createElement('a');
			a.className = 'heading-anchor';
			a.href = `#${section.id}`;
			a.setAttribute('aria-label', `Link zu „${h.textContent?.trim()}“`);
			a.textContent = '#';
			h.append(a);
		}
	}
	// Ein Link auf einen Abschnitt (#regeln, #g-wording) öffnet den Reiter, in dem er steht.
	function tabsFromHash() {
		const sync = () => {
			const id = decodeURIComponent(location.hash.slice(1));
			const target = id ? document.getElementById(id) : null;
			const pane = /** @type {HTMLElement | null} */ (target?.closest('[data-pane]'));
			if (!pane || !target) return;
			tab = /** @type {typeof tab} */ (pane.dataset.pane);
			if (target !== pane) requestAnimationFrame(() => target.scrollIntoView());
		};
		sync();
		addEventListener('hashchange', sync);
		return () => removeEventListener('hashchange', sync);
	}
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

<main
	class="site-main site-main--component"
	id="inhalt"
	data-platform={platform}
	{@attach tabsFromHash}
	{@attach headingAnchors}
>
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

	{#if platform === 'app'}
		<aside class="callout doc-app-note">
			<p class="callout__title">Apps</p>
			<p>
				Das Paket liefert nur Web. Für die Apps gelten Anwendung, Umsetzung und Accessibility als
				Guideline; gebaut wird in den nativen Libraries.
			</p>
		</aside>
	{:else}
		<div class="doc-stage" id="playground">
			{#key c.slug}<Playground component={c} compact presets={data.presets} />{/key}
		</div>
	{/if}

	<div class="doc-bar">
		<div class="doc-tabs" role="tablist" aria-label="Bereiche der Seite">
			{#each TABS as [id, label] (id)}
				<button
					type="button"
					role="tab"
					id="tab-{id}"
					aria-selected={tab === id}
					aria-controls={id}
					tabindex={tab === id ? 0 : -1}
					onclick={() => selectTab(id)}
					onkeydown={tabKeys}>{label}</button
				>
			{/each}
		</div>
		{#if hasApp}
			<span class="doc-platform">
				<span id="platform-label">Plattform</span>
				<span class="seg" role="group" aria-labelledby="platform-label">
					<button type="button" aria-pressed={platform === 'web'} onclick={() => (platform = 'web')}
						>Web</button
					>
					<button type="button" aria-pressed={platform === 'app'} onclick={() => (platform = 'app')}
						>App</button
					>
				</span>
			</span>
		{/if}
	</div>

	<!-- Anwendung: für Gestaltung und Redaktion -->
	<div
		class="doc-pane"
		id="anwendung"
		data-pane="anwendung"
		role="tabpanel"
		aria-labelledby="tab-anwendung"
		hidden={tab !== 'anwendung'}
	>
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
		{#each useChapters as ch (ch.id)}
			<section class="section prose" id={ch.id} aria-labelledby="h-{ch.id}">
				<h2 id="h-{ch.id}">{TITLES[ch.title] ?? ch.title}</h2>
				<Blocks blocks={ch.blocks} />
			</section>
		{/each}
		{#if data.related.length}
			<section class="section" id="verwandt" aria-labelledby="h-verwandt">
				<h2 id="h-verwandt">Verwandte Komponenten</h2>
				<ul class="related-list">
					{#each data.related as r (r.slug)}
						<li>
							<a href={resolve('/components/[slug]', { slug: r.slug })}>
								<strong>{r.name}</strong>
								<span>{r.note}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>

	<!-- Umsetzung: für Design und Entwicklung -->
	<div
		class="doc-pane"
		id="umsetzung"
		data-pane="umsetzung"
		role="tabpanel"
		aria-labelledby="tab-umsetzung"
		hidden={tab !== 'umsetzung'}
	>
		{#if c.anatomy || anatomyChapter}
			<section class="section prose" id="anatomie" aria-labelledby="h-anatomie">
				<h2 id="h-anatomie">Anatomie</h2>
				{#if c.anatomy}
					<div data-only="web">
						{#key c.slug}<Anatomy component={c} />{/key}
					</div>
				{/if}
				{#if anatomyChapter}
					<!-- Unter dem Werkzeug braucht der redaktionelle Teil eine eigene Zwischenüberschrift. -->
					{#if c.anatomy}<h3>Regeln zum Aufbau</h3>{/if}
					<Blocks blocks={anatomyChapter.blocks} />
				{/if}
			</section>
		{/if}
		{#if data.layoutDemo}
			<section class="section" data-only="web" id="aufbau" aria-labelledby="h-aufbau">
				<h2 id="h-aufbau">Aufbau</h2>
				<p>
					{data.layoutDemo.kind === 'measures'
						? 'Maßstäblich: wie viel vom Bildschirm Seitenrahmen, Inhalt und Seitenrand einnehmen.'
						: 'Mit nummerierten Platzhaltern statt Inhalt, damit Spalten und Abstände sichtbar werden.'}
				</p>
				{#key c.slug}<LayoutDemo demo={data.layoutDemo} name={c.name} />{/key}
			</section>
		{/if}
		{#if hasVariants}
			<section class="section" data-only="web" id="varianten" aria-labelledby="h-varianten">
				<h2 id="h-varianten">Varianten und Zustände</h2>
				<p>
					Alle Varianten in allen Zuständen auf einen Blick, alles andere steht auf dem
					Standardwert.
				</p>
				{#key c.slug}<VariantMatrix component={c} />{/key}
			</section>
		{/if}
		{#each buildChapters as ch (ch.id)}
			<section class="section prose" id={ch.id} aria-labelledby="h-{ch.id}">
				<h2 id="h-{ch.id}">{ch.title}</h2>
				<Blocks blocks={ch.blocks} />
			</section>
		{/each}
	</div>

	<!-- Accessibility -->
	<div
		class="doc-pane"
		id="accessibility"
		data-pane="accessibility"
		role="tabpanel"
		aria-labelledby="tab-accessibility"
		hidden={tab !== 'accessibility'}
	>
		<section class="section" id="a11y" aria-labelledby="h-a11y">
			<h2 id="h-a11y">Kriterien</h2>
			{#if a11ySplit}
				<!-- Wie in Figma: Kriterium, Vorgabe, Abweichung; dazu der Stand im Code. -->
				{#if a11yGoal}<div class="prose"><p>Ziel ist {a11yGoal.text}</p></div>{/if}
				<figure class="table-card criteria">
					<div class="table-card__scroll">
						<table>
							<thead>
								<tr><th>Kriterium</th><th>Vorgabe</th><th>Abweichung und Stand</th></tr>
							</thead>
							<tbody>
								{#each a11yRows as r (r.topic)}
									<tr>
										<th scope="row">{r.topic}</th>
										<td>{r.rule}</td>
										<td>
											{#each r.notes as n (n.label)}
												<p class="criteria__note">
													<span class="criteria__label">{n.label}</span>
													{n.text}
												</p>
											{/each}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</figure>
			{:else}
				<div class="panel">
					<ul class="checklist">
						{#each c.a11y as a (a.topic)}<li>
								<strong>{a.topic}</strong><span>{a.text}</span>
							</li>{/each}
					</ul>
				</div>
			{/if}
		</section>
		{#each a11yChapters as ch (ch.id)}
			<section class="section prose" id={ch.id} aria-labelledby="h-{ch.id}">
				<h2 id="h-{ch.id}">{ch.title}</h2>
				<Blocks blocks={ch.blocks} />
			</section>
		{/each}
	</div>

	<!-- Code -->
	<div
		class="doc-pane"
		id="code"
		data-pane="code"
		role="tabpanel"
		aria-labelledby="tab-code"
		hidden={tab !== 'code'}
	>
		<section class="section" data-only="web" id="einbinden" aria-labelledby="h-einbinden">
			<h2 id="h-einbinden">Einbinden</h2>
			<p>Das Paket selbst richtest du einmal ein, siehe <a href="/docs/loslegen">Loslegen</a>.</p>
			<ol class="steps">
				<li>
					<h3>Komponente ins Projekt kopieren</h3>
					<p>
						Kopiert CSS und Verhalten der Komponente in den Ordner <code>zds/</code> deines
						Projekts, dazu ein Beispiel-Markup. Die Tokens kommen aus
						<code>@zeitonline/design-system</code>.
					</p>
					<Code title="Terminal" lang="sh" code="npx --no-install zds add {c.slug}" />
				</li>
				<li>
					<h3>Markup erzeugen</h3>
					<p>Eigenschaften setzt du mit <code>--set name=wert</code>, siehe Tabelle unten.</p>
					<Code title="Terminal" lang="sh" code="npx --no-install zds render {c.slug}" />
				</li>
				<li>
					<h3>Seite prüfen</h3>
					<p>
						Prüft das HTML gegen die Regeln des Designsystems, auch gegen die dieser Komponente.
					</p>
					<Code title="Terminal" lang="sh" code="npx --no-install zds check seite.html" />
				</li>
			</ol>
		</section>
		<section class="section" data-only="web" id="eigenschaften" aria-labelledby="h-props">
			<h2 id="h-props">Eigenschaften</h2>
			<figure class="table-card">
				<figcaption>Aus der Definition <code>{c.slug}.def.js</code></figcaption>
				<div class="table-card__scroll">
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
											{#each Object.values(p.options) as o, i (i)}{#if o.class}<code
														>.{o.class}</code
													>{' '}{:else}—{' '}{/if}{/each}
										{:else if p.type === 'boolean'}
											{#if p.class}<code>.{p.class}</code>{' '}{/if}{#if p.attr}<code
													>[{p.attr}]</code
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
			</figure>
		</section>
		{#if c.tokens?.length}
			<section class="section" data-only="web" id="tokens" aria-labelledby="h-tokens">
				<h2 id="h-tokens">Tokens</h2>
				{#if c.figmaTokens}
					<!-- Zielbild aus Figma zuerst; was das Paket heute nutzt, steht aufklappbar darunter. -->
					<p>An diesen Variablen hängt die Komponente in Figma.</p>
					<aside class="callout">
						<p class="callout__title">Zielbild aus Figma</p>
						<p>
							Abgelesen am {c.figmaTokens.read.split('-').reverse().join('.')}. Das CSS des Pakets
							nutzt noch die Namen von zeit.de (siehe „Im Paket heute“ unten und „Noch nicht
							umgesetzt“). {c.figmaTokens.note}
						</p>
					</aside>
					<div class="token-use">
						{#each c.figmaTokens.groups as group (group.group)}
							<h3 class="token-use__group">{group.group}</h3>
							<ul class="token-use__list">
								{#each group.tokens as t (t.name)}
									{@const kind = /^(color|Color)/.test(t.name)
										? 'color'
										: /^(dimension|space)/.test(t.name)
											? 'space'
											: /^radius/.test(t.name)
												? 'radius'
												: 'type'}
									<li class="token-use__row">
										<span
											class="token-use__preview token-use__preview--{kind}"
											style:--light={t.light}
											style:--dark={t.dark ?? t.light}
											aria-hidden="true">{kind === 'type' ? 'Aa' : ''}</span
										>
										<span class="token-use__name"><code>{t.name}</code></span>
										<span class="token-use__props">{t.use}</span>
										<span class="token-use__value"
											>{t.light ?? ''}{#if t.dark && t.dark !== t.light}&nbsp;/ {t.dark}{/if}</span
										>
									</li>
								{/each}
							</ul>
						{/each}
					</div>
				{/if}
				{#snippet packageTokens()}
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
				{/snippet}
				{#if c.figmaTokens}
					<details class="token-use__package">
						<summary>Im Paket heute</summary>
						{@render packageTokens()}
					</details>
				{:else}
					{@render packageTokens()}
				{/if}
			</section>
		{/if}
		<section class="section" data-only="web" id="regeln" aria-labelledby="h-regeln">
			<h2 id="h-regeln">Regeln</h2>
			<p>
				Jede Regel ist prüfbar: <code>npx zds check datei.html</code> meldet Zeile, Regel und Vorschlag.
			</p>
			<div class="panel">
				<ul class="checklist">
					{#each c.rules as r (r.id)}
						<li>
							<span
								class="badge"
								class:badge--warn={r.level === 'error'}
								style:justify-self="start"
							>
								{r.level === 'error' ? 'Fehler' : 'Warnung'}
							</span>
							<span>{r.text}<br /><span class="rule-id">{r.id}</span></span>
						</li>
					{/each}
				</ul>
			</div>
		</section>
		{#each codeChapters as ch (ch.id)}
			<section class="section prose" id={ch.id} aria-labelledby="h-{ch.id}">
				<h2 id="h-{ch.id}">{ch.title}</h2>
				<Blocks blocks={ch.blocks} />
			</section>
		{/each}
		{#if data.historyHtml}
			<section class="section prose" id="verlauf" aria-labelledby="h-verlauf">
				<h2 id="h-verlauf">Entscheidungen und Verlauf</h2>
				<!-- Redaktion aus <slug>.md, Abschnitt „Entscheidungen und Verlauf“. -->
				{@html data.historyHtml}
			</section>
		{/if}
		<details class="maintenance" id="pflege" data-only="web" {@attach openOnJump}>
			<summary>
				Für die Pflege: Abgleich mit Figma und zeit.de
				<span>Figma: {figmaShort} / zeit.de: {liveShort}</span>
			</summary>
			<div class="maintenance__body">
				<section class="section" id="figma" aria-labelledby="h-figma">
					<h2 id="h-figma">Figma ↔ Code</h2>
					<p>
						Struktur aus der Definition gegen die Figma-Momentaufnahme; Farben und Maße am
						gerenderten Element gemessen.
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
									{liveShort}{#if live}&nbsp;/ Stand {live.pulledAt}{/if}{#if live?.stale}<br
										/><span class="meta">Abgleich veraltet: <code>npm run zeitde:pull</code></span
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
												>{e.examples.find(
													(/** @type {string} */ x) => !x.startsWith('.' + c.root)
												) ?? e.examples[0]}</code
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
	</div>
</main>

{#if dials}
	{#await import('$lib/DocDials.svelte') then m}<m.default />{/await}
{/if}

<aside class="site-rail" aria-label="Auf dieser Seite">
	<div>
		<div>
			<p class="rail-title">Auf dieser Seite</p>
			<nav class="toc" {@attach scrollSpy}>
				{#each toc as [id, label] (id)}<a href="#{id}">{label}</a>{/each}
			</nav>
		</div>
	</div>
</aside>
