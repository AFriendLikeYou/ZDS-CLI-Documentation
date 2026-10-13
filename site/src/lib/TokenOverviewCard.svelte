<!--
  Karte „Tokens“ für die Design-System-Startseite. Die Bühne zeigt echte Tokens
  (helle Bühne wie die übrigen Karten): einige Farben und eine Schriftprobe.
-->
<script>
	/** @type {{ href: string, count: number }} */
	let { href, count } = $props();
	const sample = ['text-100', 'accent-100', 'focus-100', 'background-warning', 'border-100'];
</script>

<article class="card">
	<div class="card__stage stage zds-stage--light token-card__stage" inert aria-hidden="true">
		<span class="token-card__type">Aa</span>
		{#each sample as name (name)}<span
				class="token-card__chip"
				style:background="var(--z-ds-color-{name})"
			></span>{/each}
	</div>
	<div class="card__body">
		<a class="card__title" {href}>Tokens</a>
		<p class="card__summary">
			Alle {count} Werte für Farben, Schrift, Abstände und Formen, hell und dunkel.
		</p>
	</div>
</article>

<style>
	.token-card__stage {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12px;
	}
	.token-card__type {
		margin-right: 8px;
		font-size: var(--z-ds-fontsize-36);
		line-height: var(--z-ds-lineheight-10);
		color: var(--z-ds-color-text-100);
	}
	.token-card__chip {
		width: 28px;
		height: 28px;
		border-radius: 50%;
		box-shadow: inset 0 0 0 1px var(--z-ds-color-border-70);
	}
</style>
