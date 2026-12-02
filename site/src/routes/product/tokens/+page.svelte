<script>
	import { scrollSpy } from '$lib/scroll-spy.js';
	import PageBar from '$lib/PageBar.svelte';
	import Code from '$lib/Code.svelte';
	import PageHead from '$lib/PageHead.svelte';
	import TokenName from '$lib/TokenName.svelte';

	let { data } = $props();
	const toc = [
		['farben', 'Farben'],
		['typografie', 'Typografie'],
		['abstaende', 'Abstände'],
		['radien', 'Eckenradien'],
		['schatten', 'Schatten'],
		['einbinden', 'Einbinden']
	];
	const sample = 'Was heute wichtig ist';
	// Benannte Stufen mit demselben Wert — für Design wichtig zu wissen.
	const sameValue = $derived(
		Object.values(
			Object.groupBy(data.spaceNamed, (/** @type {{ light: string }} */ t) => t.light)
		).filter((list) => (list?.length ?? 0) > 1)
	);
</script>

<svelte:head><title>Tokens / ZEIT Design</title></svelte:head>

<main class="site-main site-main--component" id="inhalt">
	<PageHead
		crumbs={[{ label: 'Design-System', href: '/product' }, { label: 'Grundlagen' }]}
		title="Tokens"
		summary="Die kleinsten Bausteine des Designsystems: {data.tokens
			.count} feste Werte für Farben, Schrift, Abstände und Formen. Jede Komponente baut darauf auf. Ändert sich ein Token, ändern sich alle Komponenten mit."
	/>

	<PageBar md="/product/tokens.md">
		<span>Aus <code>{data.tokens.source}</code> <b>{data.tokens.version}</b></span>
		<span>im CSS als <code>var(--z-ds-…)</code></span>
	</PageBar>

	<section class="section" id="farben" aria-labelledby="h-farben">
		<h2 id="h-farben">Farben</h2>
		<p>
			Jedes Feld zeigt links den Wert im hellen, rechts im dunklen Modus. Im Code steht immer
			derselbe Token; der Modus wechselt von selbst. Ein Klick auf einen Namen kopiert ihn.
		</p>
		{#each data.colorGroups as group (group.key)}
			<h3 class="token-group__title">{group.title}</h3>
			<p class="token-group__text">{group.text}</p>
			<div class="swatches">
				{#each group.tokens as t (t.name)}
					<figure class="swatch-card">
						<div class="swatch-card__chips" aria-hidden="true">
							<span
								style:background="linear-gradient({t.light}, {t.light}), {data.pageBackground
									.light}"
							></span>
							<span
								style:background="linear-gradient({t.dark}, {t.dark}), {data.pageBackground.dark}"
							></span>
						</div>
						<figcaption>
							<TokenName name={t.name} label={t.short.replace(/^color-/, '')} />
							<span>{t.light}{t.dark !== t.light ? ` / ${t.dark}` : ''}</span>
						</figcaption>
					</figure>
				{/each}
			</div>
		{/each}
		{#if data.rgbHelpers}
			<p class="meta">
				Dazu {data.rgbHelpers} Hilfswerte mit der Endung <code>--rgb</code> für eigene
				Transparenzen, etwa <code>rgba(var(--z-ds-color-text-100--rgb), 0.5)</code>.
			</p>
		{/if}
	</section>

	<section class="section" id="typografie" aria-labelledby="h-typografie">
		<h2 id="h-typografie">Typografie</h2>
		<p>Schriftgrößen in rem; 1 rem entspricht 16 px. Die Beispiele zeigen die Hausschrift.</p>
		<h3 class="token-group__title">Schriftgrößen</h3>
		<ul class="token-list">
			{#each data.fontSizes as t (t.name)}
				<li class="token-row">
					<div class="token-row__meta">
						<TokenName name={t.name} />
						<span>{t.light} / {t.px}</span>
					</div>
					<div class="type-sample" style:font-size={t.light}>{sample}</div>
				</li>
			{/each}
		</ul>
		<h3 class="token-group__title">Zeilenhöhen</h3>
		<ul class="token-list">
			{#each data.lineHeights as t (t.name)}
				<li class="token-row">
					<div class="token-row__meta">
						<TokenName name={t.name} />
						<span>{t.light}-fache Schriftgröße</span>
					</div>
					<p class="leading-sample" style:line-height={t.light}>
						Die Zeilenhöhe bestimmt den Abstand zwischen den Zeilen. Kurze Überschriften vertragen
						wenig, lange Texte brauchen mehr Luft.
					</p>
				</li>
			{/each}
		</ul>
		{#if data.letterSpacings.length}
			<h3 class="token-group__title">Laufweite</h3>
			<ul class="token-list">
				{#each data.letterSpacings as t (t.name)}
					<li class="token-row">
						<div class="token-row__meta">
							<TokenName name={t.name} />
							<span>{t.light}</span>
						</div>
						<div class="type-sample type-sample--caps" style:letter-spacing={t.light}>
							Zeit Online
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section class="section" id="abstaende" aria-labelledby="h-abstaende">
		<h2 id="h-abstaende">Abstände</h2>
		<p>
			Abstände zwischen und in Elementen. Die Skala in Pixeln ist die Grundlage, die benannten
			Stufen sind Kurzformen dafür.
		</p>
		<h3 class="token-group__title">Skala</h3>
		<ul class="token-list">
			{#each data.spaceScale as t (t.name)}
				<li class="token-row">
					<div class="token-row__meta">
						<TokenName name={t.name} />
						<span>{t.light} / {t.px}</span>
					</div>
					<div class="space-bar" style:width={t.light}></div>
				</li>
			{/each}
		</ul>
		<h3 class="token-group__title">Benannte Stufen</h3>
		{#if sameValue.length}
			<p class="token-group__text">
				Gleich groß:
				{#each sameValue as list, i (i)}{i ? '; ' : ''}{(list ?? [])
						.map((/** @type {{ short: string }} */ t) => t.short.replace(/^space-/, ''))
						.join(' und ')}{/each}.
			</p>
		{/if}
		<ul class="token-list">
			{#each data.spaceNamed as t (t.name)}
				<li class="token-row">
					<div class="token-row__meta">
						<TokenName name={t.name} />
						<span>{t.light} / {t.px}{t.same ? ` / wie ${t.same}` : ''}</span>
					</div>
					<div class="space-bar" style:width={t.light}></div>
				</li>
			{/each}
		</ul>
	</section>

	<section class="section" id="radien" aria-labelledby="h-radien">
		<h2 id="h-radien">Eckenradien</h2>
		<p>Wie rund die Ecken von Knöpfen, Karten und Feldern sind.</p>
		<div class="shape-grid">
			{#each data.radii as t (t.name)}
				<figure class="shape-tile">
					<div class="shape-tile__stage stage zds-stage--light">
						<div class="shape-tile__box" style:border-radius={t.light}></div>
					</div>
					<figcaption><TokenName name={t.name} /><span>{t.light} / {t.px}</span></figcaption>
				</figure>
			{/each}
		</div>
	</section>

	<section class="section" id="schatten" aria-labelledby="h-schatten">
		<h2 id="h-schatten">Schatten</h2>
		<p>
			Schatten heben Flächen wie Karten und Tooltips vom Hintergrund ab. Der Filter-Schatten folgt
			der Kontur einer Form, etwa der Spitze eines Tooltips; der Box-Schatten nur dem Rechteck.
		</p>
		<div class="shape-grid">
			{#each data.shadows as t (t.name)}
				<figure class="shape-tile">
					<div class="shape-tile__stage stage zds-stage--light">
						<div class="shape-tile__box shape-tile__box--raised" style:box-shadow={t.light}></div>
					</div>
					<figcaption><TokenName name={t.name} /><span>box-shadow</span></figcaption>
				</figure>
			{/each}
			{#each data.filters as t (t.name)}
				<figure class="shape-tile">
					<div class="shape-tile__stage stage zds-stage--light">
						<div class="shape-tile__box shape-tile__box--raised" style:filter={t.light}></div>
					</div>
					<figcaption><TokenName name={t.name} /><span>filter: drop-shadow</span></figcaption>
				</figure>
			{/each}
		</div>
	</section>

	{#if data.rest.length}
		<section class="section" id="weitere" aria-labelledby="h-weitere">
			<h2 id="h-weitere">Weitere Tokens</h2>
			<p>Neu im Paket und noch keiner Gruppe zugeordnet.</p>
			<ul class="token-list">
				{#each data.rest as t (t.name)}
					<li class="token-row">
						<div class="token-row__meta"><TokenName name={t.name} /></div>
						<code>{t.light}{t.dark !== t.light ? ` / ${t.dark}` : ''}</code>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<section class="section" id="einbinden" aria-labelledby="h-einbinden">
		<h2 id="h-einbinden">Einbinden</h2>
		<p>
			Alle Tokens als CSS-Variablen, hell und dunkel. Dieselben Werte als Daten stehen in
			<code>dist/{data.tokens.data}</code>.
		</p>
		<Code
			lang="html"
			code={`<link rel="stylesheet" href="node_modules/@zeitonline/zds/dist/${data.tokens.css}">`}
		/>
	</section>
</main>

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

<style>
	.token-group__title {
		margin: 32px 0 4px;
		font-size: var(--site-type-m);
	}
	.token-group__text {
		margin: 0;
		font-size: var(--site-type-m);
		color: var(--site-muted);
	}
	.token-list {
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--site-border);
	}
	.token-row {
		display: grid;
		grid-template-columns: 200px minmax(0, 1fr);
		gap: 24px;
		align-items: center;
		padding: 12px 0;
		border-bottom: 1px solid var(--site-border);
	}
	.token-row__meta,
	.shape-tile figcaption {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.token-row__meta span,
	.shape-tile figcaption span {
		font-family: var(--site-mono);
		font-size: var(--site-type-s);
		color: var(--site-muted);
	}
	.type-sample {
		overflow: hidden;
		line-height: 1.2;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.type-sample--caps {
		font-size: var(--site-type-m);
		text-transform: uppercase;
	}
	.leading-sample {
		max-width: 44ch;
		margin: 0;
		font-size: var(--site-type-m);
	}
	.space-bar {
		height: 12px;
		border-radius: 2px;
		background: color-mix(in srgb, var(--site-focus) 55%, transparent);
	}
	.shape-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
		gap: 16px;
		margin-top: 16px;
	}
	.shape-tile {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
	}
	/* Helle Bühne mit RAW-Tokens: Schatten-Tokens sind für helle Flächen gemacht. */
	.shape-tile__stage {
		min-height: 120px;
		padding: 20px;
		border-radius: 8px;
		background-color: var(--z-ds-color-background-10);
		background-image: none;
	}
	.shape-tile__box {
		width: 96px;
		height: 64px;
		border: 1px solid var(--z-ds-color-border-100);
		background: var(--z-ds-color-background-0);
	}
	.shape-tile__box--raised {
		border-color: transparent;
		border-radius: var(--z-ds-border-radius-4);
	}
	@media (max-width: 800px) {
		.token-row {
			grid-template-columns: minmax(0, 1fr);
			gap: 8px;
		}
	}
</style>
