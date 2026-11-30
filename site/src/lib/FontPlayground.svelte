<!--
  Schrift-Playground für den Brandhub (Baustein {{schrift:playground}}).
  Zeigt die Hausschriften mit eigenem Text, in Token-Größen oder frei, als
  Einzelzeile oder Wasserfall — und gibt das passende CSS zum Kopieren aus.
-->
<script>
	import Code from './Code.svelte';
	import CopyButton from './CopyButton.svelte';

	const FONTS = [
		{
			key: 'gothic',
			label: 'Tablet Gothic',
			family: 'TabletGothic',
			weight: 400,
			css: "'TabletGothic', sans-serif"
		},
		{
			key: 'gothic-bold',
			label: 'Tablet Gothic Bold',
			family: 'TabletGothic',
			weight: 700,
			css: "'TabletGothic', sans-serif"
		},
		{
			key: 'tiemann',
			label: 'Zeit Tiemann Schmal',
			family: 'ZeitTiemannSchmal',
			weight: 400,
			css: "'ZeitTiemannSchmal', serif"
		}
	];
	/** Token-Größen in px (aus @zeitonline/design-system, 1rem = 16px). */
	const TOKEN_SIZES = [14, 16, 20, 24, 32, 42, 54];
	const SAMPLES = [
		{ label: 'Überschrift', text: 'Was die Welt jetzt wissen muss' },
		{
			label: 'Fließtext',
			text: 'Die Recherche dauerte acht Monate. Am Ende standen drei Gespräche, zwei Reisen und eine Frage, die bis heute niemand beantworten will.'
		},
		{ label: 'Ziffern', text: '0123456789 · 12,50 € · 3:1 · 2026' },
		{ label: 'Sonderzeichen', text: 'ÄÖÜ äöü ß · „Zitat“ – ‚innen‘ … & @' }
	];

	let fontKey = $state('tiemann');
	let size = $state(42);
	let lineHeight = $state(1.2);
	let tracking = $state(0);
	let text = $state(SAMPLES[0].text);
	let waterfall = $state(false);
	let dark = $state(false);

	const font = $derived(FONTS.find((f) => f.key === fontKey) ?? FONTS[0]);
	const tokenName = $derived(TOKEN_SIZES.includes(size) ? `--z-ds-fontsize-${size}` : null);
	const style = $derived(
		`font-family: ${font.css}; font-weight: ${font.weight}; line-height: ${lineHeight}; letter-spacing: ${tracking}em;`
	);
	const css = $derived(
		[
			`font-family: ${font.css};`,
			`font-weight: ${font.weight};`,
			`font-size: ${tokenName ? `var(${tokenName})` : `${size / 16}rem`}; /* ${size} px */`,
			`line-height: ${lineHeight};`,
			...(tracking ? [`letter-spacing: ${tracking}em;`] : [])
		].join('\n')
	);
</script>

<section class="font-playground" aria-label="Schrift-Playground">
	<div class="font-playground__toolbar">
		<span class="seg" role="group" aria-label="Schrift">
			{#each FONTS as f (f.key)}
				<button type="button" aria-pressed={fontKey === f.key} onclick={() => (fontKey = f.key)}
					>{f.label}</button
				>
			{/each}
		</span>
		<span class="font-playground__toggles">
			<label><input type="checkbox" bind:checked={waterfall} /> Wasserfall</label>
			<label><input type="checkbox" bind:checked={dark} /> Dunkel</label>
		</span>
	</div>

	<div class="font-playground__stage" class:font-playground__stage--dark={dark}>
		{#if waterfall}
			{#each [...TOKEN_SIZES].reverse() as px (px)}
				<p class="font-playground__waterfall-line" style="{style} font-size: {px}px">
					<span class="font-playground__waterfall-size">{px}</span>{text}
				</p>
			{/each}
		{:else}
			<p class="font-playground__sample" style="{style} font-size: {size}px">{text}</p>
		{/if}
	</div>

	<div class="font-playground__controls">
		<label class="font-playground__field font-playground__field--wide">
			<span>Text</span>
			<textarea rows="2" bind:value={text}></textarea>
		</label>
		<div class="font-playground__presets" role="group" aria-label="Textvorlagen">
			{#each SAMPLES as sample (sample.label)}
				<button type="button" class="font-playground__chip" onclick={() => (text = sample.text)}
					>{sample.label}</button
				>
			{/each}
		</div>
		<label class="font-playground__field">
			<span
				>Größe <output>{size} px{tokenName ? ` · ${tokenName.replace('--z-ds-', '')}` : ''}</output
				></span
			>
			<input type="range" min="12" max="72" step="1" bind:value={size} disabled={waterfall} />
		</label>
		<label class="font-playground__field">
			<span>Zeilenhöhe <output>{lineHeight.toFixed(2)}</output></span>
			<input type="range" min="1" max="1.8" step="0.05" bind:value={lineHeight} />
		</label>
		<label class="font-playground__field">
			<span>Laufweite <output>{tracking.toFixed(2)} em</output></span>
			<input type="range" min="-0.03" max="0.1" step="0.01" bind:value={tracking} />
		</label>
		<div class="font-playground__presets" role="group" aria-label="Größen aus den Tokens">
			{#each TOKEN_SIZES as px (px)}
				<button
					type="button"
					class="font-playground__chip"
					aria-pressed={size === px}
					onclick={() => (size = px)}
					disabled={waterfall}>{px}</button
				>
			{/each}
		</div>
	</div>

	<div class="codeblock font-playground__code">
		<div class="font-playground__code-head">
			<span class="rail-title">CSS</span>
			<CopyButton text={css} class="action" />
		</div>
		<Code code={css} lang="css" />
	</div>
</section>

<style>
	.font-playground {
		margin: 24px 0 32px;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius);
		overflow: hidden;
	}
	.font-playground__toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 8px 12px;
		border-bottom: 1px solid var(--site-border);
	}
	.font-playground__toggles {
		display: inline-flex;
		gap: 16px;
		font-size: var(--site-type-m);
	}
	.font-playground__toggles label {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		cursor: pointer;
	}
	.font-playground__stage {
		min-height: 220px;
		padding: 32px 24px;
		background: var(--site-stage-light);
		color: var(--site-stage-light-text);
		overflow-wrap: anywhere;
		transition:
			background-color 200ms var(--site-ease),
			color 200ms var(--site-ease);
	}
	.font-playground__stage--dark {
		background: var(--site-stage-dark);
		color: var(--site-stage-dark-text);
	}
	.font-playground__sample {
		margin: 0;
	}
	.font-playground__waterfall-line {
		display: flex;
		align-items: baseline;
		gap: 12px;
		margin: 0 0 8px;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.font-playground__waterfall-size {
		flex-shrink: 0;
		width: 24px;
		font-family: var(--site-mono);
		font-size: var(--site-type-s);
		letter-spacing: 0;
		opacity: 0.55;
	}
	.font-playground__controls {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px 24px;
		padding: 16px;
		border-top: 1px solid var(--site-border);
	}
	.font-playground__field {
		display: flex;
		flex-direction: column;
		gap: 8px;
		font-size: var(--site-type-s);
	}
	.font-playground__field > span {
		display: flex;
		justify-content: space-between;
		color: var(--site-muted);
	}
	.font-playground__field output {
		color: var(--site-text);
		font-variant-numeric: tabular-nums;
	}
	.font-playground__field--wide {
		grid-column: 1 / -1;
	}
	.font-playground__field textarea {
		padding: 8px 8px;
		border: 1px solid var(--site-border);
		border-radius: 6px;
		background: transparent;
		color: var(--site-text);
		font: inherit;
		resize: vertical;
	}
	.font-playground__presets {
		grid-column: 1 / -1;
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.font-playground__chip {
		height: 28px;
		padding: 0 8px;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius);
		background: transparent;
		color: var(--site-text);
		font-size: var(--site-type-s);
		transition:
			background-color 160ms var(--site-ease),
			transform 160ms var(--site-ease);
	}
	.font-playground__chip:active {
		transform: scale(0.96);
	}
	.font-playground__chip[aria-pressed='true'] {
		background: var(--site-surface);
		font-weight: 600;
	}
	.font-playground__chip:disabled {
		opacity: 0.4;
	}
	.font-playground__code {
		border-top: 1px solid var(--site-border);
	}
	.font-playground__code-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 8px 8px 8px 16px;
	}
	.font-playground__code-head .rail-title {
		margin: 0;
	}
	.font-playground__code :global(pre) {
		border-radius: 0;
	}
	@media (max-width: 700px) {
		.font-playground__controls {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
