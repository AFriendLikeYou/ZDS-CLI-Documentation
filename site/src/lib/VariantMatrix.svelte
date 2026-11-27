<!--
  Varianten — alle Kombinationen auf einen Blick, getrennt vom Playground.

  Zeilen sind die Varianten, Spalten die Zustände; alles andere steht auf dem Standardwert. Das
  Markup kommt wie im Playground aus `instantiateState` des Pakets.
-->
<script>
	import { instantiateState } from '@zeitonline/zds/instantiate';

	let { component } = $props();
	// svelte-ignore state_referenced_locally
	const def = component;
	const propEntries = Object.entries(def.props).filter(
		([, p]) => !(p.type === 'text' && p.internal)
	);
	const states = Object.entries(def.states).filter(([, s]) => s.implemented);
	const missing = Object.values(def.states).filter((s) => !s.implemented);
	const defaults = Object.fromEntries(Object.entries(def.props).map(([k, p]) => [k, p.default]));
	const fill = def.preview === 'fill';
	// Fest positionierte Komponenten (Toast Message) bekommen eine Zeile je Kombination.
	const frame = def.preview === 'frame';
	/** @type {'light' | 'dark'} */
	let stageTheme = $state('light');

	// Je Ausprägung der ersten Auswahl-Eigenschaft (z. B. variant) eine Gruppe, darin jeder Zustand
	// als eigene Kachel. Ohne Auswahl-Eigenschaft gibt es eine Gruppe mit allen Zuständen.
	const axis = propEntries.find(([, p]) => p.type === 'enum' && Object.keys(p.options).length > 1);
	const groups = (
		axis
			? Object.entries(axis[1].options).map(([v, o]) => ({ v, label: o.label, cls: o.class ?? '' }))
			: [{ v: '', label: '', cls: '' }]
	).map((g) => ({
		...g,
		tiles: states.map(([key, st]) => ({
			label: st.label,
			html: instantiateState(def, key, axis ? { ...defaults, [axis[0]]: g.v } : defaults)
		}))
	}));
	const summary = [
		axis && `${groups.length} Varianten`,
		states.length > 1 && `${states.length} Zustände`
	]
		.filter(Boolean)
		.join(' / ');
</script>

<div class="panel variants">
	<div class="panel-head">
		<span class="variants__summary">{summary}</span>
		<span class="panel-head__end seg" role="group" aria-label="Bühne">
			<button
				type="button"
				aria-pressed={stageTheme === 'light'}
				onclick={() => (stageTheme = 'light')}>Hell</button
			>
			<button
				type="button"
				aria-pressed={stageTheme === 'dark'}
				onclick={() => (stageTheme = 'dark')}>Dunkel</button
			>
		</span>
	</div>
	<div class="variants__body">
		{#each groups as g (g.v)}
			<section class="variants__group">
				{#if g.label}
					<h3 class="variants__title">
						{g.label}{#if g.cls}<code>.{g.cls}</code>{/if}
					</h3>
				{/if}
				<div
					class="variants__grid"
					class:variants__grid--wide={fill || frame}
					style:--count={g.tiles.length}
				>
					{#each g.tiles as t (t.label)}
						<figure class="variants__tile">
							<!-- Markup aus der Paket-Definition (vertrauenswürdig); inert: hier wird nur gezeigt. -->
							<div
								class="stage zds-stage--{stageTheme} variants__stage"
								class:stage--fill={fill}
								class:variants__stage--frame={frame}
								inert
							>
								{@html t.html}
							</div>
							{#if states.length > 1}<figcaption>{t.label}</figcaption>{/if}
						</figure>
					{/each}
				</div>
			</section>
		{/each}
		{#if missing.length}
			<p class="variants__missing">
				Nicht gezeigt, weil im CSS nicht umgesetzt: {missing.map((s) => s.label).join(', ')}.
			</p>
		{/if}
	</div>
</div>

<style>
	.variants {
		background: var(--site-bg);
	}
	.variants__summary {
		font-size: 13px;
		color: var(--site-muted);
	}
	.variants__body {
		display: grid;
		gap: 28px;
		padding: 20px;
	}
	.variants__title {
		display: flex;
		align-items: baseline;
		gap: 10px;
		margin: 0 0 10px;
		font-size: 15px;
	}
	.variants__title code {
		font-size: 12px;
		font-weight: normal;
		color: var(--site-muted);
	}
	/* Kacheln umbrechen statt seitlich auszulaufen; breite Komponenten bekommen breitere Kacheln. */
	/* Alle Zustände einer Variante in einer Zeile, solange sie passen; schmal brechen sie um. */
	.variants__grid {
		display: grid;
		grid-template-columns: repeat(var(--count), minmax(0, 1fr));
		gap: 10px;
	}
	@media (max-width: 900px) {
		.variants__grid {
			grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		}
	}
	.variants__grid--wide {
		grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
	}
	.variants__tile {
		display: grid;
		gap: 8px;
		margin: 0;
		min-width: 0;
	}
	.variants__stage {
		min-height: 104px;
		padding: 20px 8px;
		border-radius: var(--site-radius);
		box-shadow: inset 0 0 0 1px var(--site-border);
		overflow: hidden;
	}
	/* Fest oder absolut platzierte Komponenten (Modal, Toast Message) stehen in der Kachel im Fluss. */
	.variants__stage--frame > :global(*) {
		position: relative;
		inset: auto;
		margin: 0 auto;
		translate: none;
		transform: none;
	}
	.variants__tile figcaption {
		font-size: 13px;
		color: var(--site-muted);
	}
	.variants__missing {
		margin: 0;
		font-size: 13px;
		color: var(--site-muted);
	}
</style>
