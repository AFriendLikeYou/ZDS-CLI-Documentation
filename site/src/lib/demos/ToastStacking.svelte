<!--
  Vorführung zum Stapeln der Toast Message, mit dem echten Markup und CSS des Pakets.
  Regeln aus der Figma-Doku: höchstens drei gleichzeitig, der neueste oben; kommt ein vierter,
  verschwindet der älteste, der ohnehin von selbst verschwände. Stehende Hinweise, Fehler und der
  Toast mit dem Fokus bleiben. Zeiger oder Fokus im Stapel halten alle Timer an.
-->
<script>
	/** @type {{ items: { label: string, html: string, lasting: boolean }[] }} */
	let { items } = $props();
	const MAX = 3;
	const DURATION = 6000;
	let nextId = 0;
	/** @type {{ id: number, label: string, html: string, lasting: boolean, left: number, leaving: boolean }[]} */
	let stack = $state([]);
	let paused = $state(false);
	let log = $state('Noch nichts ausgelöst.');
	/** @type {HTMLElement | undefined} */
	let stageEl = $state();
	let last = 0;

	/** @param {number} id @param {string} why */
	function dismiss(id, why) {
		const t = stack.find((x) => x.id === id);
		if (!t || t.leaving) return;
		t.leaving = true;
		log = `„${t.label}“ ${why}.`;
		setTimeout(() => (stack = stack.filter((x) => x.id !== id)), 180);
	}

	/** @param {(typeof items)[number]} item */
	function add(item) {
		const live = stack.filter((t) => !t.leaving);
		if (live.length >= MAX) {
			const focused = stageEl?.querySelector(':focus')?.closest('[data-id]');
			const victim = [...live]
				.reverse()
				.find((t) => !t.lasting && String(t.id) !== focused?.getAttribute('data-id'));
			if (!victim) {
				log = 'Kein Platz: Stehende Hinweise und Fehler werden nicht verdrängt.';
				return;
			}
			dismiss(victim.id, 'weicht, weil ein vierter Toast kommt');
		}
		stack = [{ id: nextId++, ...item, left: DURATION, leaving: false }, ...stack];
	}

	// Ein Takt für alle Timer; steht still, solange Zeiger oder Fokus im Stapel sind.
	$effect(() => {
		let frame = requestAnimationFrame(function tick(now) {
			const step = last ? now - last : 0;
			last = now;
			if (!paused)
				for (const t of stack)
					if (!t.lasting && !t.leaving && (t.left -= step) <= 0)
						dismiss(t.id, 'ist nach 6 Sekunden von selbst verschwunden');
			frame = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(frame);
	});

	/** @param {MouseEvent} e */
	function onclick(e) {
		const target = /** @type {HTMLElement} */ (e.target);
		const id = Number(target.closest('[data-id]')?.getAttribute('data-id'));
		if (target.closest('.z-notification__close-btn')) dismiss(id, 'wurde geschlossen');
	}
</script>

<div class="demo">
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div
		class="demo__stage demo__stage--stack"
		bind:this={stageEl}
		{onclick}
		onpointerenter={() => (paused = true)}
		onpointerleave={() => (paused = false)}
		onfocusin={() => (paused = true)}
		onfocusout={() => (paused = false)}
	>
		{#each stack as t (t.id)}
			<div
				class="demo__toast"
				class:is-leaving={t.leaving}
				class:is-paused={paused}
				data-id={t.id}
				style:--z-notification-duration="{DURATION}ms"
			>
				{@html t.html}
			</div>
		{:else}
			<p class="demo__empty">Löse unten einen Toast aus.</p>
		{/each}
	</div>
	<div class="demo__bar">
		<span class="demo__label">Auslösen</span>
		{#each items as item (item.label)}
			<button type="button" onclick={() => add(item)}>{item.label}</button>
		{/each}
		<button
			type="button"
			class="demo__quiet"
			onclick={() => {
				stack = [];
				log = 'Stapel geleert.';
			}}>Leeren</button
		>
	</div>
	<p class="demo__log" role="status">
		{log}{paused && stack.length ? ' Timer angehalten.' : ''}
	</p>
</div>
