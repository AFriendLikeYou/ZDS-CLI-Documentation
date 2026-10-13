<!--
  Karte „Bewegung“ für die Design-System-Startseite: die Standard-Kurve als Zeichnung.
-->
<script>
	import EasingCurve from '$lib/EasingCurve.svelte';

	/** @type {{ href: string, tokens: number }} */
	let { href, tokens } = $props();
</script>

<article class="card">
	<div class="card__stage stage zds-stage--light motion-card__stage" inert aria-hidden="true">
		<span class="motion-card__curve"
			><EasingCurve bezier={[0.22, 1, 0.36, 1]} label="ease-out" /></span
		>
		<span class="motion-card__value">200 ms<br />ease-out</span>
	</div>
	<div class="card__body">
		<a class="card__title" {href}>Bewegung</a>
		<p class="card__summary">
			Dauern und Kurven: was zeit.de heute nutzt und ein Vorschlag für {tokens} einheitliche Tokens.
		</p>
	</div>
</article>

<style>
	.motion-card__stage {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 20px;
	}
	.motion-card__curve {
		width: 96px;
	}
	.motion-card__value {
		font-size: var(--z-ds-fontsize-14);
		font-weight: 700;
		line-height: var(--z-ds-lineheight-12);
		color: var(--z-ds-color-text-100);
	}
</style>
