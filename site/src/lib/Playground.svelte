<!--
  Playground — Regler, Bühne, Raster und Code aus EINER Definition.

  Das Markup kommt aus `instantiateState` des Pakets: derselben Funktion, die
  `zds render`, der MCP-Server und die Tests benutzen. Die Vorschau kann deshalb
  nichts zeigen, was die CLI nicht auch ausgibt.

  Regler werden aus den Props abgeleitet (enum → Segmente, boolean → Schalter,
  text → Feld), in der Reihenfolge Variante → Zustand → Inhalt. Erzwungene
  Zustände (Hover, Focus) wirken über .zds-force-*-Klassen aus
  dist/zds-forced-states.css; im Code-Block stehen sie nicht.
-->
<script>
	import Code from './Code.svelte';
	import { instantiateState } from '@zeitonline/zds/instantiate';
	import CopyButton from './CopyButton.svelte';
	import StageFrame from './StageFrame.svelte';

	let { component } = $props();

	// Die Definition wechselt nur mit der Seite, und die Seite baut den
	// Playground dafür per {#key} neu auf. Einmal lesen genügt deshalb.
	// svelte-ignore state_referenced_locally
	const def = component;
	const propEntries = Object.entries(def.props).filter(
		([, p]) => !(p.type === 'text' && p.internal)
	);
	const groups = ['enum', 'boolean', 'text']
		.map((type) => propEntries.filter(([, p]) => p.type === type))
		.filter((g) => g.length);
	const states = Object.entries(def.states).filter(([, s]) => s.implemented);
	const missing = Object.values(def.states).filter((s) => !s.implemented);
	const defaults = Object.fromEntries(Object.entries(def.props).map(([k, p]) => [k, p.default]));
	const axis = Object.entries(def.props).find(([, p]) => p.type === 'enum');
	const fill = def.preview === 'fill';
	// Fest positionierte Komponenten (Notification) brauchen einen Rahmen statt des Fensters —
	// und im Raster eine Zeile je Kombination, weil sie breiter sind als eine Rasterzelle.
	const frame = def.preview === 'frame';

	let values = $state({ ...defaults });
	let stateKey = $state(states[0][0]);
	let view = $state('single');
	let stageTheme = $state('light');
	// 0 = volle Breite der Bühne; sonst ein eigenes Fenster in dieser Breite (StageFrame).
	// Die Stufen liegen unter, zwischen und über den Umbruchpunkten des Pakets (520 und 768 px).
	const WIDTHS = [
		{ value: 0, label: 'Voll' },
		{ value: 360, label: 'Handy' },
		{ value: 768, label: 'Tablet' }
	];
	let stageWidth = $state(0);

	const markup = $derived(instantiateState(def, stateKey, values));
	const code = $derived(markup.replace(/ zds-force-\w+/g, ''));
	const dirty = $derived(
		stateKey !== states[0][0] || Object.keys(defaults).some((k) => values[k] !== defaults[k])
	);

	// Raster: erste Enum-Achse × umgesetzte Zustände, mit den übrigen aktuellen
	// Werten — ein getipptes Label steht also auch im Raster.
	const rows = $derived(
		(axis ? Object.entries(axis[1].options) : [['', { label: def.name }]]).map(
			([value, option]) => ({
				label: option.label,
				cells: states.map(([key]) =>
					instantiateState(def, key, axis ? { ...values, [axis[0]]: value } : values)
				)
			})
		)
	);

	function reset() {
		values = { ...defaults };
		stateKey = states[0][0];
	}
</script>

<div class="panel playground">
	<div class="panel-head">
		<span class="seg" role="group" aria-label="Ansicht">
			<button type="button" aria-pressed={view === 'single'} onclick={() => (view = 'single')}
				>Einzeln</button
			>
			<button type="button" aria-pressed={view === 'all'} onclick={() => (view = 'all')}
				>Alle Varianten</button
			>
		</span>
		<span class="panel-head__end">
			{#if view === 'single'}
				<span class="seg" role="group" aria-label="Breite">
					{#each WIDTHS as w (w.value)}
						<button
							type="button"
							title={w.value ? `${w.value} px breit` : 'So breit wie die Bühne'}
							aria-pressed={stageWidth === w.value}
							onclick={() => (stageWidth = w.value)}>{w.label}</button
						>
					{/each}
				</span>
			{/if}
			<span class="seg" role="group" aria-label="Bühne">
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
		</span>
	</div>

	<div class="playground__body">
		<div class="playground__stage">
			{#if view === 'single' && stageWidth}
				<StageFrame
					{markup}
					width={stageWidth}
					theme={stageTheme}
					{fill}
					{frame}
					title="Vorschau {def.name}, {stageWidth} px breit"
				/>
			{:else if view === 'single'}
				<div
					class="stage zds-stage--{stageTheme}"
					class:stage--fill={fill}
					class:stage--frame={frame}
				>
					<!-- Markup aus der Paket-Definition (vertrauenswürdig); Texteingaben maskiert instantiate selbst. -->
					{@html markup}
				</div>
			{:else if frame}
				<div class="stage zds-stage--{stageTheme} matrix-stage">
					<div class="matrix matrix--rows">
						{#each rows as row (row.label)}
							{#each row.cells as cell, i (i)}
								<span class="m-row">{row.label} / {states[i][1].label}</span>
								<div class="m-cell m-cell--frame">{@html cell}</div>
							{/each}
						{/each}
					</div>
				</div>
			{:else}
				<div class="stage zds-stage--{stageTheme} matrix-stage" class:stage--fill={fill}>
					<div
						class="matrix"
						style:grid-template-columns="88px repeat({states.length}, minmax(0, 1fr))"
					>
						<span></span>
						{#each states as [key, s] (key)}<span class="m-col">{s.label}</span>{/each}
						{#each rows as row (row.label)}
							<span class="m-row">{row.label}</span>
							{#each row.cells as cell, i (i)}<div class="m-cell">{@html cell}</div>{/each}
						{/each}
					</div>
				</div>
				{#if missing.length}
					<p class="matrix-missing">
						Nicht im Raster, weil im CSS nicht umgesetzt: {missing.map((s) => s.label).join(', ')}.
					</p>
				{/if}
			{/if}
		</div>
		<div class="controls" role="group" aria-label="Eigenschaften der Komponente">
			{#each groups as group, g (g)}
				{#if g > 0}<span class="rule" aria-hidden="true"></span>{/if}
				{#each group as [key, p] (key)}
					{#if p.type === 'enum'}
						<span class="label" id="l-{key}">{key}</span>
						<span class="control">
							<span class="seg" role="group" aria-labelledby="l-{key}">
								{#each Object.entries(p.options) as [value, option] (value)}
									<button
										type="button"
										aria-pressed={values[key] === value}
										onclick={() => (values[key] = value)}
									>
										{option.label}
									</button>
								{/each}
							</span>
						</span>
					{:else if p.type === 'boolean'}
						<span class="label" id="l-{key}">{key}</span>
						<span class="control">
							<button
								type="button"
								class="switch"
								role="switch"
								aria-checked={values[key] === true}
								aria-labelledby="l-{key}"
								onclick={() => (values[key] = !values[key])}
							></button>
						</span>
					{:else}
						<label class="label" for="f-{key}">{key}</label>
						<span class="control">
							<input
								id="f-{key}"
								class="field"
								type="text"
								maxlength="80"
								bind:value={values[key]}
							/>
						</span>
					{/if}
				{/each}
			{/each}
			<span class="rule" aria-hidden="true"></span>
			<span class="label" id="l-zustand">Zustand</span>
			<span class="control">
				<span class="seg" role="group" aria-labelledby="l-zustand">
					{#each states as [key, s] (key)}
						<button type="button" aria-pressed={stateKey === key} onclick={() => (stateKey = key)}
							>{s.label}</button
						>
					{/each}
				</span>
			</span>
			<!-- Immer gerendert, nur unsichtbar: Sein Erscheinen soll keine Spalte aufreißen. -->
			<button
				type="button"
				class="reset"
				class:is-hidden={!dirty}
				inert={!dirty}
				aria-label="Zurücksetzen"
				title="Zurücksetzen"
				onclick={reset}
			>
				<svg
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg
				>
			</button>
		</div>
	</div>

	<div class="codeblock">
		<div class="panel-head">
			<span class="code-title">HTML</span>
			<span class="panel-head__end"><CopyButton text={code} class="link-button" /></span>
		</div>
		<Code {code} lang="html" />
	</div>
</div>

<style>
	/* Die Bühne ist das weiße Blatt über die volle Breite, kein Rahmen im Rahmen.
	   Die Eigenschaften stehen als Zeilen darunter. */
	.playground__stage {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 12px;
		min-width: 0;
		background: var(--site-bg);
	}
	.playground__stage .stage {
		min-height: 320px;
	}
	.playground__stage :global(.stage-frame) {
		padding: 0;
		border: 0;
		background: transparent;
	}

	.matrix-stage {
		padding: 28px 20px;
	}
	.matrix {
		display: grid;
		align-items: center;
		justify-items: center;
		gap: 18px 16px;
		width: 100%;
	}
	.m-col {
		font-size: 13px;
		font-weight: 600;
		color: var(--z-ds-color-text-55);
	}
	.m-row {
		justify-self: start;
		font-size: 13px;
		font-weight: 600;
		color: var(--z-ds-color-text-55);
	}
	.m-cell {
		justify-self: stretch;
		display: flex;
		justify-content: center;
		min-width: 0;
	}
	.stage--fill .m-cell {
		display: block;
	}
	/* Beschriftung über der Zelle: Die Meldung bekommt die volle Breite. */
	.matrix--rows {
		grid-template-columns: minmax(0, 1fr);
		row-gap: 6px;
	}
	.matrix--rows .m-cell--frame {
		margin-bottom: 14px;
	}
	/* Jede Zelle ist ein eigener kleiner Rahmen (contain: layout fängt position: fixed). */
	.m-cell--frame {
		position: relative;
		height: 76px;
		contain: layout;
		overflow: hidden;
	}
	.matrix-missing {
		margin: 0;
		font-size: 13px;
		color: var(--site-muted);
	}
	/* Je Eigenschaft eine Zeile: Name links, Bedienelement rechts, feine Linie dazwischen. */
	.controls {
		position: relative;
		display: grid;
		grid-template-columns: 160px minmax(0, 1fr);
		padding: 0 20px;
		border-top: 1px solid var(--site-border);
	}
	.label,
	.control {
		display: flex;
		align-items: center;
		min-height: 56px;
		padding: 10px 0;
		border-top: 1px solid var(--site-border);
	}
	.label:first-child,
	.label:first-child + .control {
		border-top: 0;
	}
	.label {
		font-family: var(--site-mono);
		font-size: 14px;
		color: var(--site-text);
	}
	.control {
		min-width: 0;
		padding-right: 36px;
	}
	.rule {
		display: none;
	}
	.reset {
		position: absolute;
		top: 14px;
		right: 14px;
		width: 28px;
		height: 28px;
		border: 0;
		border-radius: var(--site-radius-field);
		background: transparent;
		color: var(--site-muted);
	}
	@media (max-width: 600px) {
		.controls {
			grid-template-columns: minmax(0, 1fr);
		}
		.label {
			min-height: 0;
			padding-bottom: 0;
		}
		.control {
			border-top: 0;
		}
	}
	.reset.is-hidden {
		visibility: hidden;
	}
	.codeblock {
		border-top: 1px solid var(--site-border);
	}
	.code-title {
		font-size: 13px;
		font-weight: 600;
		color: var(--site-muted);
		font-family: var(--site-mono);
	}
	.codeblock :global(.link-button) {
		height: 28px;
		padding: 0 8px;
		border: 0;
		border-radius: 6px;
		background: transparent;
		color: var(--site-text);
		font-size: 13px;
		font-weight: 600;
	}
	.codeblock :global(.link-button small) {
		font-size: inherit;
	}
</style>
