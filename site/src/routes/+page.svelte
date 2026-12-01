<script>
	import CopyButton from '$lib/CopyButton.svelte';
	import HomeProposal from '$lib/HomeProposal.svelte';

	let { data } = $props();
</script>

<svelte:head><title>ZEIT Design / Marke, Design-System und Barrierefreiheit</title></svelte:head>

<main class="site-main site-main--wide home" id="inhalt">
	<header class="home-hero">
		<span class="badge home-hero__badge">Proof of Concept / Vorschlag</span>
		<h1 class="home-hero__title">Marke, Design-System und Barrierefreiheit der ZEIT</h1>
		<p class="home-hero__lead">
			Marke im Brandhub, Tokens und Komponenten im Design-System, Leitfäden zur Barrierefreiheit.
			Per Skill auch für deinen KI-Assistenten.
		</p>
		<CopyButton text={data.prompt} label="" class="home-hero__action"
			>Skill für den Assistenten kopieren</CopyButton
		>
		<p class="home-hero__note">
			Füge ihn in Claude Code ein. Der Skill richtet sich selbst ein; danach kennt der Assistent das
			Design-System und die Leitfäden zur Barrierefreiheit. Der Brandhub folgt.
		</p>
		<details class="home-hero__prompt">
			<summary>Skill ansehen</summary>
			<pre>{data.prompt}</pre>
		</details>
	</header>

	<!-- Was die Seite ist, als ein Bild: drei Bereiche bilden eine Quelle (das Paket), genutzt von Menschen,
	     KI-Assistenten und – als möglicher Idealzustand – von den Produkten selbst. -->
	<div class="home-flow">
		<div class="home-flow__column">
			<a class="home-flow__item" href="/brand"
				><span class="home-flow__mark">Aa</span><span class="home-flow__name"
					>Brandhub<small>{data.counts.brand} Seiten</small></span
				></a
			>
			<a class="home-flow__item" href="/product"
				><span class="home-flow__mark" aria-hidden="true"
					><svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"
						><rect x="3" y="3" width="14" height="6" rx="1.5" /><rect
							x="3"
							y="11"
							width="6"
							height="6"
							rx="1.5"
						/><rect x="11" y="11" width="6" height="6" rx="1.5" /></svg
					></span
				><span class="home-flow__name"
					>Design-System<small>{data.counts.components} Komponenten</small></span
				></a
			>
			<a class="home-flow__item" href="/accessibility"
				><span class="home-flow__mark" aria-hidden="true"
					><svg
						width="20"
						height="20"
						viewBox="0 0 20 20"
						fill="none"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-dasharray="2.5 2"
						><rect x="2.75" y="2.75" width="14.5" height="14.5" rx="3" /></svg
					></span
				><span class="home-flow__name"
					>Accessibility<small>{data.counts.a11y} Leitfäden</small></span
				></a
			>
		</div>
		<span class="home-flow__arrow" aria-hidden="true"></span>
		<div class="home-flow__core">
			<strong>Eine Quelle</strong>
			<span
				>Das Paket <code>@zeitonline/zds</code>: Bausteine, Vorlagen, Regeln und Leitfäden der ZEIT</span
			>
		</div>
		<span class="home-flow__arrow" aria-hidden="true"></span>
		<div class="home-flow__column">
			<span class="home-flow__item home-flow__item--out"
				><strong>Diese Website</strong>nachschlagen</span
			>
			<span class="home-flow__item home-flow__item--out"
				><strong>Dein KI-Assistent</strong>fragen, bauen, prüfen über CLI und MCP</span
			>
			<span class="home-flow__item home-flow__item--out home-flow__item--ideal"
				><span class="home-flow__tag">Möglicher Idealzustand</span><strong
					>zeit.de und Produkte</strong
				>liefern aus dem Paket aus</span
			>
		</div>
	</div>

	<HomeProposal version={data.version} />
</main>

<style>
	/* Nur für die Startseite: Einstieg, Grafik und die drei Bereiche */

	:global(.home-hero__action:active) {
		transform: scale(0.96);
	}
	@media (hover: hover) {
		a.home-flow__item:hover {
			text-decoration: none;
		}
	}
	@media (max-width: 800px) {
		.home-flow {
			grid-template-columns: minmax(0, 1fr);
			padding: 20px;
		}
		.home-flow__arrow {
			justify-self: center;
			width: 1px;
			height: 28px;
		}
		.home-flow__arrow::after {
			top: auto;
			right: auto;
			bottom: 0;
			left: 50%;
			transform: translateX(-50%) rotate(135deg);
		}
		.home-flow__core {
			min-height: 104px;
		}
	}

	.home-hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 16px;
		padding: clamp(56px, 10vh, 96px) 0 56px;
		text-align: center;
	}
	/* Neutral statt blau: Blau bleibt dem Fokus vorbehalten. */
	.home-hero__badge {
		color: var(--site-soft);
		font-weight: 400;
	}
	.home-hero__title {
		/* Breit genug für zwei Zeilen auf dem Desktop; schmal bricht der Titel von selbst öfter um. */
		max-width: 22ch;
		margin: 0;
		font-size: var(--site-type-display);
		font-weight: 600;
		line-height: 1.06;
		/* Nicht enger: Bei −0.035em berührten sich Buchstabenpaare wie „rr“ und „fr“. */
		letter-spacing: var(--site-tracking-xl);
		text-wrap: balance;
	}
	.home-hero__lead {
		max-width: 52ch;
		margin: 0;
		font-size: var(--site-type-l);
		line-height: 1.45;
		color: var(--site-soft);
		text-wrap: balance;
	}
	:global(.home-hero__action) {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 46px;
		margin-top: 8px;
		padding: 0 24px;
		border: 0;
		border-radius: 999px;
		background: var(--site-text);
		color: var(--site-bg);
		font-size: var(--site-type-m);
		font-weight: 600;
		transition: transform 150ms ease-out;
	}
	:global(.home-hero__action small) {
		font-size: var(--site-type-m);
		font-weight: 400;
		opacity: 0.75;
	}
	:global(.home-hero__action small:empty) {
		display: none;
	}
	.home-hero__note {
		max-width: 62ch;
		margin: 0;
		font-size: var(--site-type-m);
		line-height: 1.5;
		color: var(--site-muted);
		text-wrap: balance;
	}
	@media (prefers-reduced-motion: reduce) {
		:global(.home-hero__action) {
			transition: none;
		}
	}
	.home-hero__prompt {
		width: min(100%, 760px);
		font-size: var(--site-type-m);
	}
	.home-hero__prompt summary {
		display: inline-block;
		padding: 8px 12px;
		border-radius: 999px;
		box-shadow: inset 0 0 0 1px var(--site-border);
		cursor: pointer;
		color: var(--site-soft);
		list-style: none;
	}
	.home-hero__prompt summary::-webkit-details-marker {
		display: none;
	}
	.home-hero__prompt pre {
		max-height: 360px;
		margin: 16px 0 0;
		padding: 16px 16px;
		overflow: auto;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius);
		background: var(--site-bg);
		font-family: var(--site-mono);
		font-size: var(--site-type-s);
		line-height: 1.55;
		text-align: left;
		white-space: pre-wrap;
	}
	.home-flow {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 48px minmax(0, 1fr) 48px minmax(0, 1fr);
		align-items: center;
		gap: 8px;
		margin: 0 0 72px;
		padding: 24px;
		border-radius: var(--site-radius-large);
		background: var(--site-surface);
	}
	.home-flow__column {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.home-flow__item {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 56px;
		padding: 8px 12px;
		border-radius: var(--site-radius);
		background: var(--site-bg);
		box-shadow: var(--site-ring);
		color: var(--site-text);
		font-weight: 600;
	}
	.home-flow__item--out {
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		gap: 0;
		min-height: 72px;
		font-size: var(--site-type-m);
		font-weight: 400;
		color: var(--site-muted);
	}
	/* Noch nicht Wirklichkeit: gestrichelt statt gefüllt, mit einer Marke. */
	.home-flow__item--ideal {
		background: transparent;
		box-shadow: none;
		outline: 1px dashed var(--site-border-strong, var(--site-muted));
		outline-offset: -1px;
	}
	.home-flow__tag {
		margin-bottom: 4px;
		font-size: var(--site-type-s);
		color: var(--site-soft);
	}
	.home-flow__core code {
		font-family: var(--site-mono);
		font-size: 0.92em;
	}
	.home-flow__item--out strong {
		font-size: var(--site-type-m);
		color: var(--site-text);
	}
	.home-flow__mark {
		display: grid;
		flex: none;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: var(--site-radius-inner);
		background: var(--site-surface);
	}
	.home-flow__core {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4px;
		min-height: 152px;
		padding: 20px;
		border-radius: var(--site-radius);
		background: var(--site-bg);
		box-shadow: var(--site-ring);
		text-align: center;
		font-size: var(--site-type-m);
		color: var(--site-muted);
	}
	.home-flow__core strong {
		font-size: var(--site-type-l);
		color: var(--site-text);
	}
	.home-flow__arrow {
		position: relative;
		height: 1px;
		background: var(--z-ds-color-border-100);
	}
	.home-flow__arrow::after {
		content: '';
		position: absolute;
		top: 50%;
		right: 0;
		width: 7px;
		height: 7px;
		border-top: 1px solid var(--site-muted);
		border-right: 1px solid var(--site-muted);
		transform: translateY(-50%) rotate(45deg);
	}
	@media (prefers-reduced-motion: no-preference) {
		.home-hero > :global(*) {
			animation: home-enter 300ms ease-out both;
		}
		.home-hero > :global(:nth-child(2)) {
			animation-delay: 100ms;
		}
		.home-hero > :global(:nth-child(3)) {
			animation-delay: 200ms;
		}
		.home-hero > :global(:nth-child(n + 4)) {
			animation-delay: 300ms;
		}
		@keyframes home-enter {
			from {
				opacity: 0;
				filter: blur(4px);
				translate: 0 12px;
			}
		}
	}
	.home-flow__name {
		display: flex;
		flex-direction: column;
	}
	.home-flow__name small {
		font-size: var(--site-type-s);
		font-weight: 400;
		color: var(--site-muted);
	}
</style>
