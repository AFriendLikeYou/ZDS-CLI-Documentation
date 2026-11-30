<!--
  Bewegung zum Ansehen: Ein Klick lässt je Zeile einen Punkt mit der angegebenen
  Dauer und Kurve über die Bahn laufen — alle gleichzeitig, damit man vergleichen
  kann. Läuft nur auf Knopfdruck; bei reduzierter Bewegung springen die Punkte.
-->
<script>
	/** @type {{ rows: { label: string, meta?: string, duration: number, easing: string }[], label?: string }} */
	let { rows, label = 'Abspielen' } = $props();

	/** @type {HTMLElement[]} */
	const dots = $state([]);
	let reduced = $state(false);

	function play() {
		reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		rows.forEach((row, i) => {
			const dot = dots[i];
			if (!dot?.parentElement) return;
			const distance = dot.parentElement.clientWidth - dot.offsetWidth;
			for (const animation of dot.getAnimations()) animation.cancel();
			const to = { transform: `translateX(${distance}px)` };
			if (reduced) dot.animate([to, to], { duration: 1, fill: 'forwards' });
			else
				dot.animate([{ transform: 'translateX(0)' }, to], {
					duration: row.duration,
					easing: row.easing,
					fill: 'forwards'
				});
		});
	}
</script>

<div class="motion-demo">
	<ul class="motion-demo__rows">
		{#each rows as row, i (row.label)}
			<li class="motion-demo__row">
				<span class="motion-demo__label"
					>{row.label}{#if row.meta}<small>{row.meta}</small>{/if}</span
				>
				<span class="motion-demo__track"
					><span class="motion-demo__dot" bind:this={dots[i]}></span></span
				>
			</li>
		{/each}
	</ul>
	<div class="motion-demo__foot">
		<button type="button" class="action" onclick={play}>{label}</button>
		{#if reduced}<span class="meta"
				>Ihr System reduziert Bewegung, die Punkte springen deshalb direkt ans Ziel.</span
			>{/if}
	</div>
</div>

<style>
	.motion-demo {
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius);
	}
	.motion-demo__rows {
		margin: 0;
		padding: 8px 16px;
		list-style: none;
	}
	.motion-demo__row {
		display: grid;
		grid-template-columns: 180px minmax(0, 1fr);
		gap: 16px;
		align-items: center;
		padding: 8px 0;
	}
	.motion-demo__label {
		display: flex;
		flex-direction: column;
		font-size: var(--site-type-s);
		font-weight: 600;
	}
	.motion-demo__label small {
		font-family: var(--site-mono);
		font-size: var(--site-type-s);
		font-weight: 400;
		color: var(--site-muted);
	}
	.motion-demo__track {
		position: relative;
		height: 16px;
		border-radius: var(--site-radius);
		background: var(--site-surface);
	}
	.motion-demo__dot {
		position: absolute;
		top: 0;
		left: 0;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: var(--site-focus);
	}
	.motion-demo__foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
		padding: 12px 16px;
		border-top: 1px solid var(--site-border);
	}
	.motion-demo__foot .action:active {
		transform: scale(0.96);
	}
	@media (max-width: 800px) {
		.motion-demo__row {
			grid-template-columns: minmax(0, 1fr);
			gap: 8px;
		}
	}
</style>
