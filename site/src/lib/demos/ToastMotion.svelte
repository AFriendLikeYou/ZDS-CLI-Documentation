<!--
  Bewegung der Toast Message zum Abspielen: Erscheinen und Timer laufen mit den Keyframes des
  Pakets (z-notification-enter, z-notification-countdown); das Ausblenden kehrt die Werte um.
  Bei „Bewegung reduzieren“ bleibt nur das Ein- und Ausblenden.
-->
<script>
	/** @type {{ enter: string, timer: string }} */
	let { enter, timer } = $props();
	let runs = $state({ enter: 0, leave: 0, timer: 0 });
	/** @type {HTMLElement | undefined} */
	let leaveEl = $state();

	function playLeave() {
		runs.leave++;
		const el = /** @type {HTMLElement | null | undefined} */ (leaveEl?.firstElementChild);
		if (!el) return;
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		el.animate(
			[
				{ opacity: 1, transform: 'translateY(0)' },
				{ opacity: 0, transform: reduce ? 'translateY(0)' : 'translateY(-16px)' },
				{ opacity: 0, transform: reduce ? 'translateY(0)' : 'translateY(-16px)', offset: 0.9 },
				{ opacity: 1, transform: 'translateY(0)' }
			],
			{ duration: 1400, easing: 'ease-in-out' }
		);
	}
</script>

<div class="motion">
	<figure class="motion__card">
		<div class="demo__stage">
			{#key runs.enter}<div class="demo__toast demo__toast--enter">{@html enter}</div>{/key}
		</div>
		<figcaption>
			<span><b>Erscheinen</b> Von oben über 16 px, dabei eingeblendet.</span>
			<button type="button" onclick={() => runs.enter++}>Abspielen</button>
		</figcaption>
	</figure>
	<figure class="motion__card">
		<div class="demo__stage">
			<div class="demo__toast" bind:this={leaveEl}>{@html enter}</div>
		</div>
		<figcaption>
			<span><b>Ausblenden</b> Nach oben über 16 px, dabei ausgeblendet.</span>
			<button type="button" onclick={playLeave}>Abspielen</button>
		</figcaption>
	</figure>
	<figure class="motion__card">
		<div class="demo__stage">
			{#key runs.timer}<div class="demo__toast">{@html timer}</div>{/key}
		</div>
		<figcaption>
			<span><b>Timer</b> Der Ring läuft einmal um; im Paket 4 Sekunden, in Figma 6.</span>
			<button type="button" onclick={() => runs.timer++}>Abspielen</button>
		</figcaption>
	</figure>
</div>
