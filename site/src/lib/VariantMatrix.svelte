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
	// Fest positionierte Komponenten (Notification) bekommen eine Zeile je Kombination.
	const frame = def.preview === 'frame';
	/** @type {'light' | 'dark'} */
	let stageTheme = $state('light');

	// Zeilen: die erste Auswahl-Eigenschaft (z. B. variant), Spalten: die Zustände. Ohne Auswahl-
	// Eigenschaft stehen die Zustände untereinander.
	const axis = propEntries.find(([, p]) => p.type === 'enum' && Object.keys(p.options).length > 1);
	const stateCols = states.length > 1 ? states : [states[0]];
	const cols = axis
		? stateCols.map(([v, s]) => ({ v, label: states.length > 1 ? s.label : '' }))
		: [{ v: '', label: '' }];
	const rows = (
		axis
			? Object.entries(axis[1].options).map(([v, o]) => ({ v, label: o.label, state: '' }))
			: stateCols.map(([v, s]) => ({ v: '', label: s.label, state: v }))
	).map((r) => ({
		label: r.label,
		cells: cols.map((c) =>
			instantiateState(
				def,
				r.state || c.v || states[0][0],
				axis ? { ...defaults, [axis[0]]: r.v } : defaults
			)
		)
	}));
	const corner = [axis?.[0], axis && states.length > 1 ? 'Zustand' : !axis ? 'Zustand' : '']
		.filter(Boolean)
		.join(' / ');
</script>

<div class="panel variants">
	<div class="panel-head variants__head">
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
	{#if frame}
		<div class="stage zds-stage--{stageTheme} matrix-stage">
			<div class="matrix matrix--rows">
				{#each rows as row, r (r)}
					{#each row.cells as html, i (i)}
						<span class="m-row">{[row.label, cols[i].label].filter(Boolean).join(' / ')}</span>
						<div class="m-cell m-cell--frame">{@html html}</div>
					{/each}
				{/each}
			</div>
		</div>
	{:else}
		<div class="stage zds-stage--{stageTheme} matrix-stage" class:stage--fill={fill}>
			<div
				class="matrix"
				style:grid-template-columns="auto repeat({cols.length}, {fill ? 'minmax(0, 1fr)' : 'auto'})"
			>
				<span class="m-corner">{corner}</span>
				{#each cols as c, i (i)}<span class="m-col">{c.label}</span>{/each}
				{#each rows as row, r (r)}
					<span class="m-row">{row.label}</span>
					{#each row.cells as html, i (i)}<div class="m-cell">{@html html}</div>{/each}
				{/each}
			</div>
		</div>
	{/if}
	{#if missing.length}
		<p class="matrix-missing">
			Nicht im Raster, weil im CSS nicht umgesetzt: {missing.map((s) => s.label).join(', ')}.
		</p>
	{/if}
</div>

<style>
	.variants {
		background: var(--site-bg);
	}
	.variants__head {
		flex-wrap: wrap;
		gap: 8px 24px;
		padding-block: 8px;
	}
	.matrix-stage {
		display: block;
		padding: 28px 20px;
		overflow-x: auto;
	}
	.matrix {
		display: grid;
		align-items: center;
		justify-items: center;
		gap: 18px 20px;
		width: max-content;
		min-width: 100%;
	}
	.m-corner,
	.m-col,
	.m-row {
		font-size: 12px;
		color: var(--z-ds-color-text-55);
	}
	.m-corner,
	.m-row {
		justify-self: start;
	}
	.m-cell {
		display: flex;
		justify-content: center;
		min-width: 0;
	}
	/* Füllende Komponenten (Accordion) bleiben in der Breite der Bühne und brechen um. */
	.stage--fill .matrix {
		width: 100%;
	}
	.stage--fill .m-cell {
		display: block;
		justify-self: stretch;
	}
	/* Beschriftung über der Zelle: Die Meldung bekommt die volle Breite. */
	.matrix--rows {
		grid-template-columns: minmax(0, 1fr);
		row-gap: 6px;
		width: 100%;
	}
	.matrix--rows .m-cell--frame {
		margin-bottom: 14px;
	}
	/* Jede Zelle ist ein eigener kleiner Rahmen (contain: layout fängt position: fixed). */
	.m-cell--frame {
		position: relative;
		justify-self: stretch;
		height: 76px;
		contain: layout;
		overflow: hidden;
	}
	.matrix-missing {
		margin: 0;
		padding: 10px 20px 0;
		font-size: 13px;
		color: var(--site-muted);
	}
	.matrix-missing {
		padding-bottom: 12px;
	}
</style>
