<!--
  Varianten — alle Kombinationen auf einen Blick, getrennt vom Playground.

  Zeilen und Spalten wählt man aus den Achsen der Komponente: jede Auswahl-Eigenschaft, der
  Zustand und die Textlänge. Alles andere steht auf dem Standardwert. Das Markup kommt wie im
  Playground aus `instantiateState` des Pakets.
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

	// Testtexte für Textfelder: zeigen, was ein langes Label mit der Komponente macht.
	const LONG = [
		'Jetzt kostenlos registrieren',
		'Jetzt kostenlos registrieren und sofort weiterlesen'
	];
	const textProp = propEntries.find(([, p]) => p.type === 'text');

	/** @type {{ key: string, label: string, values: { v: string, label: string }[] }[]} */
	const AXES = [
		...propEntries
			.filter(([, p]) => p.type === 'enum' && Object.keys(p.options).length > 1)
			.map(([key, p]) => ({
				key,
				label: key,
				values: Object.entries(p.options).map(([v, o]) => ({ v, label: o.label }))
			})),
		...(states.length > 1
			? [
					{
						key: '@zustand',
						label: 'Zustand',
						values: states.map(([v, s]) => ({ v, label: s.label }))
					}
				]
			: []),
		...(textProp
			? [
					{
						key: '@text',
						label: 'Textlänge',
						values: [
							{ v: '', label: 'Kurz' },
							{ v: LONG[0], label: 'Lang' },
							{ v: LONG[1], label: 'Sehr lang' }
						]
					}
				]
			: [])
	];
	let rowAxis = $state(AXES[0]?.key ?? '');
	// Spalten nur, wenn die Zeilen eine Auswahl-Eigenschaft sind (z. B. variant × Zustand); sonst
	// eine Spalte, damit breite Komponenten nicht aus dem Bild laufen.
	let colAxis = $state(
		AXES[0] && !AXES[0].key.startsWith('@')
			? (AXES.find((a) => a.key === '@zustand')?.key ?? AXES[1]?.key ?? '')
			: ''
	);
	const NONE = { key: '', label: 'Keine', values: [] };
	const axisOf = (/** @type {string} */ key) => AXES.find((a) => a.key === key);
	/** Zeile oder Spalte wählen; dieselbe Achse auf beiden Seiten tauscht die beiden. */
	function pick(/** @type {'row' | 'col'} */ side, /** @type {string} */ key) {
		if (side === 'row') {
			if (key === colAxis) colAxis = rowAxis;
			rowAxis = key;
		} else {
			if (key === rowAxis) rowAxis = colAxis;
			colAxis = key;
		}
	}
	/** Markup einer Zelle: Standardwerte, darüber die Werte der beiden Achsen. */
	function cell(/** @type {[string, string][]} */ picks) {
		const v = { ...defaults };
		let st = states[0][0];
		for (const [key, val] of picks) {
			if (key === '@zustand') st = val;
			else if (key === '@text' && textProp) v[textProp[0]] = val || defaults[textProp[0]];
			else if (key) v[key] = val;
		}
		return instantiateState(def, st, v);
	}
	const cols = $derived(axisOf(colAxis)?.values ?? [{ v: '', label: '' }]);
	const rows = $derived(
		(axisOf(rowAxis)?.values ?? [{ v: '', label: def.name }]).map((r) => ({
			label: r.label,
			cells: cols.map((c) =>
				cell([
					[rowAxis, r.v],
					[colAxis, c.v]
				])
			)
		}))
	);
</script>

<div class="panel variants">
	<div class="panel-head variants__head">
		{#if AXES.length}
			{#each ['row', 'col'] as side (side)}
				<span class="variants__axis">
					<span class="variants__axis-label" id="v-{side}"
						>{side === 'row' ? 'Zeilen' : 'Spalten'}</span
					>
					<span class="seg" role="group" aria-labelledby="v-{side}">
						{#each side === 'col' ? [NONE, ...AXES] : AXES as a (a.key)}
							<button
								type="button"
								aria-pressed={(side === 'row' ? rowAxis : colAxis) === a.key}
								onclick={() => pick(side === 'row' ? 'row' : 'col', a.key)}>{a.label}</button
							>
						{/each}
					</span>
				</span>
			{/each}
		{/if}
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
				<span class="m-corner"
					>{[axisOf(rowAxis)?.label, axisOf(colAxis)?.label].filter(Boolean).join(' / ')}</span
				>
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
	.variants__axis {
		display: inline-flex;
		align-items: center;
		gap: 10px;
	}
	.variants__axis-label {
		font-size: 13px;
		color: var(--site-muted);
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
