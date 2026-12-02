<!--
  Playground — Bühne, Eigenschaften und Code aus EINER Definition.

  Das Markup kommt aus `instantiateState` des Pakets: derselben Funktion, die
  `zds render`, der MCP-Server und die Tests benutzen. Die Vorschau kann deshalb
  nichts zeigen, was die CLI nicht auch ausgibt.

  Aufbau wie im abgestimmten Entwurf: oben die Bühne mit Punkteraster und einer schwebenden
  Werkzeugleiste (Hell / Dunkel / Beide, Breite, Zoom, Umrisse), darunter die Eigenschaften als
  Tabelle (Name / Typ und Erklärung / Regler), abgesetzt der Zustand, der nur die Vorschau ändert.
  Erzwungene Zustände (Hover, Focus) wirken über .zds-force-*-Klassen aus
  dist/zds-forced-states.css; im Code stehen sie nicht.
-->
<script>
	import Clamp from '$lib/Clamp.svelte';
	import { conditionText, instantiateState, onlyWithMet } from '@zeitonline/zds/instantiate';
	import { highlight } from './highlight.js';
	import CopyButton from './CopyButton.svelte';
	import StageFrame from './StageFrame.svelte';

	/** compact: nur die Bühne; Eigenschaften und Code klappen über zwei Knöpfe darunter auf. */
	/**
	 * presets: Voreinstellungen der Bühne (etwa die Inhaltstypen der Toast Message) als Auswahl.
	 * @type {{ component: any, compact?: boolean, presets?: { label: string, values: Record<string, any>, action: string }[] }}
	 */
	let { component, compact = false, presets = [] } = $props();
	let showProps = $state(false);
	let showCode = $state(false);

	// Die Definition wechselt nur mit der Seite, und die Seite baut den
	// Playground dafür per {#key} neu auf. Einmal lesen genügt deshalb.
	// svelte-ignore state_referenced_locally
	const def = component;
	const propEntries = Object.entries(def.props).filter(
		([, p]) => !(p.type === 'text' && p.internal)
	);
	// Reihenfolge der Tabelle: erst, was die Form bestimmt (Auswahl), dann der Inhalt, dann die Schalter,
	// jeder gefolgt von dem, was nur mit ihm gilt (Vorlesen → Dauer). Was an einer Auswahl hängt, steht am
	// Ende und erscheint erst, wenn seine Bedingung zutrifft: Der Teaser hat 34 Eigenschaften, je Layout
	// gelten rund 20.
	const free = (/** @type {any} */ p) => !p.onlyWith;
	const needs = (/** @type {any} */ p, /** @type {string} */ key) =>
		[p.onlyWith ?? []]
			.flat()
			.some((c) => (typeof c === 'string' ? c === key : c && typeof c === 'object' && key in c));
	const switches = propEntries.filter(([, p]) => p.type === 'boolean' && free(p));
	const first = [
		...propEntries.filter(([, p]) => p.type === 'enum' && free(p)),
		...propEntries.filter(([, p]) => p.type === 'text' && free(p)),
		...switches.flatMap((entry) => [
			entry,
			...propEntries.filter(([, p]) => !free(p) && needs(p, entry[0]))
		])
	];
	const ordered = [...first, ...propEntries.filter((entry) => !first.includes(entry))].filter(
		(entry, i, all) => all.indexOf(entry) === i
	);
	const states = Object.entries(def.states).filter(([, s]) => s.implemented);
	const defaults = Object.fromEntries(Object.entries(def.props).map(([k, p]) => [k, p.default]));
	const fill = def.preview === 'fill';
	// Fest positionierte Komponenten (Toast Message) brauchen einen Rahmen statt des Fensters —
	// und im Raster eine Zeile je Kombination, weil sie breiter sind als eine Rasterzelle.
	const frame = def.preview === 'frame';

	// svelte-ignore state_referenced_locally
	const startPreset = presets[0];
	let presetIndex = $state(startPreset ? 0 : -1);
	let values = $state({ ...defaults, ...(startPreset?.values ?? {}) });
	/** @param {number} i */
	function applyPreset(i) {
		presetIndex = i;
		values = { ...defaults, ...presets[i].values };
	}
	// Mittig, solange die Position auf ihrem Standard steht; wer sie ändert, sieht sie am Rand.
	const centered = $derived(
		compact && frame && 'position' in def.props && values.position === defaults.position
	);
	// Sichtbar ist, was bei den gewählten Werten gilt; der Rest steht eingeklappt mit seiner Bedingung.
	const shown = $derived(ordered.filter(([key]) => onlyWithMet(def, key, values)));
	const waiting = $derived(ordered.filter(([key]) => !onlyWithMet(def, key, values)));
	let stateKey = $state(states[0][0]);
	/** @type {'light' | 'dark'} */
	let stageTheme = $state('light');
	let zoom = $state(1);
	let outline = $state(false);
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
	const stageMarkup = $derived(markup);
	const dirty = $derived(
		stateKey !== states[0][0] || Object.keys(defaults).some((k) => values[k] !== defaults[k])
	);

	// Testtexte für Textfelder: zeigen, was ein langes Label mit der Komponente macht.
	const LONG = [
		'Jetzt kostenlos registrieren',
		'Jetzt kostenlos registrieren und sofort weiterlesen'
	];
	// Testtexte am sichtbaren Text, nicht an Kennungen (modal-titel): das erste Feld mit Leerzeichen.
	const textProp =
		propEntries.find(([, p]) => p.type === 'text' && /\s/.test(String(p.default ?? ''))) ??
		propEntries.find(([, p]) => p.type === 'text');

	/** Typzeile der Tabelle: Art, Standardwert und was im Code dazukommt. */
	/**
	 * Kurze Typzeile, nur wo sie etwas sagt: was ein Schalter im Code setzt (Klasse oder Attribut)
	 * und ob er von Haus aus an ist. Text und Auswahl erklären sich über ihr Feld selbst.
	 */
	function typeLine(/** @type {any} */ p) {
		if (p.type !== 'boolean') return '';
		return [p.class ? `.${p.class}` : p.attr ? p.attr : '', p.default ? 'Standard: an' : '']
			.filter(Boolean)
			.join(' / ');
	}

	function reset() {
		values = { ...defaults };
		stateKey = states[0][0];
	}

	// Messwerte über der Bühne: Kontrast von Schrift zu Fläche und Höhe der Komponente.
	/** @type {HTMLElement | undefined} */
	let stageEl = $state();
	let facts = $state(/** @type {{ contrast: number | null, height: number } | null} */ (null));
	/** @param {string} rgb */
	function luminance(rgb) {
		const [r, g, b] = (rgb.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map((x) => {
			const v = Number(x) / 255;
			return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
		});
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	}
	const transparent = (/** @type {string} */ c) => /rgba\(.*,\s*0\)|transparent/.test(c);
	$effect(() => {
		void markup;
		void zoom;
		const root = /** @type {HTMLElement | null} */ (stageEl?.querySelector(`.${def.root}`));
		if (!root || !stageEl) {
			facts = null;
			return;
		}
		const cs = getComputedStyle(root);
		const bg = transparent(cs.backgroundColor)
			? getComputedStyle(/** @type {HTMLElement} */ (root.closest('.stage'))).backgroundColor
			: cs.backgroundColor;
		const [a, b] = [luminance(cs.color), luminance(bg)].sort((x, y) => y - x);
		const hasText = !!root.textContent?.trim();
		facts = {
			contrast: hasText && !values.disabled ? (a + 0.05) / (b + 0.05) : null,
			height: Math.round(root.getBoundingClientRect().height / zoom)
		};
	});

	// Was sich im Code gerade geändert hat, leuchtet kurz auf (das erste neue Wort).
	let previous = '';
	const codeHtml = $derived.by(() => {
		const html = highlight(code, 'html');
		const words = (/** @type {string} */ s) => s.split(/[\s"<>=]+/).filter(Boolean);
		const old = new Set(words(previous));
		const changed = previous ? words(code).find((w) => !old.has(w)) : undefined;
		if (!changed) return html;
		const needle = changed.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
		let done = false;
		return html
			.split(/(<[^>]+>)/)
			.map((part) => {
				if (done || part.startsWith('<')) return part;
				const i = part.indexOf(needle);
				if (i < 0) return part;
				done = true;
				return `${part.slice(0, i)}<mark class="playground__changed">${needle}</mark>${part.slice(i + needle.length)}`;
			})
			.join('');
	});
	$effect(() => {
		previous = code;
	});
</script>

{#snippet tools()}
	<div class="playground__tools" role="toolbar" aria-label="Bühne">
		<span class="seg seg--small" role="group" aria-label="Hintergrund">
			{#each [['light', 'Hell'], ['dark', 'Dunkel']] as [v, label] (v)}
				<button type="button" aria-pressed={stageTheme === v} onclick={() => (stageTheme = v)}
					>{label}</button
				>
			{/each}
		</span>
		<span class="playground__sep" aria-hidden="true"></span>
		<span class="seg seg--small" role="group" aria-label="Breite">
			{#each WIDTHS as w (w.value)}
				<button
					type="button"
					title={w.value ? `${w.value} px breit` : 'So breit wie die Bühne'}
					aria-pressed={stageWidth === w.value}
					onclick={() => (stageWidth = w.value)}>{w.label}</button
				>
			{/each}
		</span>
		{#if !stageWidth}
			<span class="playground__sep" aria-hidden="true"></span>
			<span class="seg seg--small" role="group" aria-label="Zoom">
				{#each [1, 2] as z (z)}
					<button type="button" aria-pressed={zoom === z} onclick={() => (zoom = z)}>{z}×</button>
				{/each}
			</span>
			<button
				type="button"
				class="playground__icon"
				aria-pressed={outline}
				aria-label="Umrisse zeigen"
				title="Umrisse zeigen"
				onclick={() => (outline = !outline)}
			>
				<svg viewBox="0 0 16 16" aria-hidden="true"
					><rect x="2.5" y="2.5" width="11" height="11" rx="2" stroke-dasharray="2 2" /></svg
				>
			</button>
		{/if}
	</div>
{/snippet}

<div class="panel playground" class:playground--outline={outline}>
	<div class="playground__stage" bind:this={stageEl}>
		{#if facts}
			<p class="playground__facts" aria-live="polite">
				{#if facts.contrast !== null}<span
						>Kontrast <b class:is-pass={facts.contrast >= 4.5}
							>{facts.contrast.toFixed(1).replace('.', ',')} : 1</b
						></span
					>{/if}
				<span>Höhe <b>{facts.height} px</b></span>
			</p>
		{/if}
		{#if stageWidth}
			<StageFrame
				markup={stageMarkup}
				width={stageWidth}
				theme={stageTheme}
				{fill}
				{frame}
				title="Vorschau {def.name}, {stageWidth} px breit"
			/>
		{:else}
			<div
				class="stage zds-stage--{stageTheme} playground__canvas"
				class:stage--fill={fill}
				class:stage--frame={frame}
			>
				<div class="playground__render" class:playground__render--centered={centered} style:zoom>
					<!-- Markup aus der Paket-Definition (vertrauenswürdig); Texteingaben maskiert instantiate selbst. -->
					{@html stageMarkup}
				</div>
			</div>
		{/if}
		{#if !compact}{@render tools()}{/if}
	</div>
	{#if compact}
		<div class="playground__more">
			{#if presets.length}
				<label class="playground__preset">
					<span>Variante</span>
					<select value={presetIndex} onchange={(e) => applyPreset(Number(e.currentTarget.value))}>
						{#each presets as p, i (p.label)}<option value={i}>{p.label}</option>{/each}
					</select>
				</label>
			{/if}
			{@render tools()}
			<span class="playground__spacer"></span>
			<button type="button" aria-expanded={showProps} onclick={() => (showProps = !showProps)}
				>Alle Eigenschaften</button
			>
			<button type="button" aria-expanded={showCode} onclick={() => (showCode = !showCode)}
				>Code</button
			>
		</div>
	{/if}
	<div
		class="props"
		role="group"
		aria-label="Eigenschaften der Komponente"
		hidden={compact && !showProps}
	>
		<div class="props__head">
			<h3>Eigenschaften</h3>
			<button
				type="button"
				class="props__reset"
				class:is-hidden={!dirty}
				inert={!dirty}
				onclick={reset}>Zurücksetzen</button
			>
		</div>
		{#each shown as [key, p] (key)}
			{@const t = typeLine(p)}
			<div class="prop">
				<span class="prop__name" id="l-{key}">{key}</span>
				<div class="prop__info">
					{#if t}<code class="prop__type">{t}</code>{/if}
					<p><Clamp lines={3}>{p.description}</Clamp></p>
				</div>
				<div class="prop__control">
					{#if p.type === 'enum'}
						<span class="select">
							<select aria-labelledby="l-{key}" bind:value={values[key]}>
								{#each Object.entries(p.options) as [value, option] (value)}
									<option {value}>{option.label}</option>
								{/each}
							</select>
						</span>
					{:else if p.type === 'boolean'}
						<button
							type="button"
							class="switch"
							role="switch"
							aria-checked={values[key] === true}
							aria-labelledby="l-{key}"
							onclick={() => (values[key] = !values[key])}
						></button>
					{:else}
						<input
							class="prop__field"
							type="text"
							maxlength="80"
							aria-labelledby="l-{key}"
							bind:value={values[key]}
						/>
						{#if key === textProp?.[0]}
							<span class="prop__stress" role="group" aria-label="Testtext">
								<span>Testtext</span>
								{#each [[p.default, 'Kurz'], [LONG[0], 'Lang'], [LONG[1], 'Sehr lang']] as [text, label], i (label)}
									{#if i}<i aria-hidden="true">/</i>{/if}
									<button
										type="button"
										aria-pressed={values[key] === text}
										onclick={() => (values[key] = text)}>{label}</button
									>
								{/each}
							</span>
						{/if}
					{/if}
				</div>
			</div>
		{/each}
		{#if waiting.length}
			<details class="props__waiting">
				<summary
					>{waiting.length}
					{waiting.length === 1 ? 'weitere Eigenschaft gilt' : 'weitere Eigenschaften gelten'} nur mit
					bestimmten Werten</summary
				>
				<ul>
					{#each waiting as [key, p] (key)}
						<li><code>{key}</code> nur mit {conditionText(p, def)}</li>
					{/each}
				</ul>
			</details>
		{/if}
		{#if states.length > 1}
			<p class="props__group">Nur in der Vorschau</p>
			<div class="prop">
				<span class="prop__name" id="l-zustand">Zustand</span>
				<div class="prop__info">
					<p>Zeigt den Zustand, ohne dass man ihn auslösen muss. Landet nicht im Code.</p>
				</div>
				<div class="prop__control">
					<span class="select">
						<select aria-labelledby="l-zustand" bind:value={stateKey}>
							{#each states as [key, s] (key)}<option value={key}>{s.label}</option>{/each}
						</select>
					</span>
				</div>
			</div>
		{/if}
	</div>

	<div class="codeblock" hidden={compact && !showCode}>
		<div class="codeblock__head">
			<span class="code-title">HTML</span>
			<CopyButton text={code} class="codeblock__copy"
				><svg viewBox="0 0 16 16" aria-hidden="true"
					><rect x="5.5" y="5.5" width="8" height="8" rx="2" /><path
						d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"
					/></svg
				></CopyButton
			>
		</div>
		<!-- highlight() maskiert den Code selbst; dazu kommt nur unsere eigene Markierung. -->
		<pre class="code"><code>{@html codeHtml}</code></pre>
	</div>
</div>

<style>
	.playground {
		background: var(--site-bg);
	}
	/* Bühne: das Blatt mit Punkteraster; Werkzeuge und Messwerte schweben darüber. */
	.playground__stage {
		position: relative;
		min-width: 0;
	}
	.playground__canvas {
		position: relative;
		min-height: 360px;
		padding: 72px 24px 56px;
	}
	.playground__stage :global(.stage-frame) {
		padding: 72px 16px 40px;
		border: 0;
		background: transparent;
	}
	.playground__render {
		max-width: 100%;
	}
	/* Fest oder absolut platzierte Komponenten (Modal, Toast Message) beziehen sich auf diesen Rahmen:
	   Er füllt die Bühne unterhalb der Werkzeugleiste, damit nichts herausragt. */
	.playground__canvas.stage--frame .playground__render {
		position: absolute;
		inset: 64px 0 16px;
	}
	.playground__canvas.stage--frame .playground__render--centered {
		display: grid;
		place-items: center;
	}
	.playground__render--centered > :global(*) {
		position: relative;
		inset: auto;
		margin: 0;
	}
	.playground__canvas.stage--fill .playground__render {
		flex: 1;
		min-width: 0;
	}
	.playground--outline .playground__render :global(*) {
		outline: 1px dashed color-mix(in srgb, var(--site-annotation) 70%, transparent);
	}
	.playground__tools {
		position: absolute;
		top: 12px;
		right: 12px;
		z-index: 2;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 4px;
		max-width: calc(100% - 24px);
		padding: 4px;
		border-radius: var(--site-radius);
		background: var(--site-bg);
		box-shadow: var(--site-pop);
	}
	.playground__tools .seg {
		padding: 0;
		background: transparent;
	}
	.playground__tools .seg button {
		height: 26px;
		padding: 0 8px;
		font-size: var(--site-type-s);
	}
	.playground__sep {
		width: 1px;
		height: 14px;
		margin: 0 4px;
		background: var(--site-border);
	}
	.playground__icon {
		display: grid;
		place-items: center;
		width: 28px;
		height: 26px;
		border: 0;
		border-radius: var(--site-radius-inner);
		background: transparent;
		color: var(--site-muted);
	}
	.playground__icon[aria-pressed='true'] {
		background: var(--site-surface);
		color: var(--site-text);
	}
	.playground__icon svg {
		width: 15px;
		height: 15px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}
	.playground__facts {
		position: absolute;
		top: 14px;
		left: 14px;
		z-index: 2;
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 0;
		max-width: calc(100% - 360px);
	}
	.playground__facts span {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		height: 24px;
		padding: 0 8px;
		border-radius: var(--site-radius-field);
		background: var(--site-bg);
		box-shadow: 0 0 0 1px var(--site-border);
		font-size: var(--site-type-s);
		color: var(--site-muted);
		white-space: nowrap;
	}
	.playground__facts b {
		font-weight: 400;
		color: var(--site-text);
	}
	.playground__facts b.is-pass {
		color: var(--site-ok);
	}
	@media (max-width: 640px) {
		.playground__facts {
			display: none;
		}
	}

	.props__waiting {
		padding: 12px 0;
		border-top: 1px solid var(--site-border);
		font-size: var(--site-type-m);
		color: var(--site-soft);
	}
	.props__waiting summary {
		cursor: pointer;
	}
	.props__waiting ul {
		margin: 8px 0 0;
		padding: 0;
		list-style: none;
		line-height: 1.7;
	}
	.props__waiting code {
		font-family: var(--site-mono);
		color: var(--site-text);
	}
	/* Eigenschaften wie bei Astryx: Name / Typ und Erklärung / Regler */
	.props {
		padding: 4px 20px 8px;
		border-top: 1px solid var(--site-border);
	}
	.props__head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		padding: 12px 0 8px;
	}
	.props__head h3 {
		margin: 0;
		font-size: var(--site-type-m);
	}
	.props__reset {
		padding: 0;
		border: 0;
		background: none;
		color: var(--site-muted);
		font: inherit;
		font-size: var(--site-type-s);
		text-decoration: underline;
		text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
		text-underline-offset: 3px;
	}
	.props__reset.is-hidden {
		visibility: hidden;
	}
	.prop {
		display: grid;
		grid-template-columns: 150px minmax(0, 1fr) 240px;
		gap: 8px 24px;
		padding: 12px 0;
		border-top: 1px solid var(--site-border);
	}
	.prop__name {
		font-family: var(--site-mono);
		font-size: var(--site-type-m);
		font-weight: 600;
		line-height: 1.6;
	}
	.prop__info p {
		margin: 0;
		font-size: var(--site-type-m);
		line-height: 1.5;
		color: var(--site-muted);
	}
	.prop__type {
		display: block;
		margin-bottom: 4px;
		color: var(--site-muted);
		font-family: var(--site-mono);
		font-size: var(--site-type-s);
	}
	.prop__control {
		display: grid;
		gap: 8px;
		align-content: start;
	}
	.prop__control .switch {
		margin-top: 4px;
	}
	.select {
		position: relative;
		display: block;
	}
	.select select {
		appearance: none;
		width: 100%;
		height: 36px;
		padding: 0 32px 0 12px;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius-inner);
		background: var(--site-bg);
		color: var(--site-text);
		font: inherit;
		font-size: var(--site-type-m);
	}
	.select::after {
		content: '';
		position: absolute;
		right: 14px;
		top: 50%;
		width: 7px;
		height: 7px;
		border-right: 1.5px solid var(--site-muted);
		border-bottom: 1.5px solid var(--site-muted);
		translate: 0 -70%;
		rotate: 45deg;
		pointer-events: none;
	}
	.prop__field {
		width: 100%;
		height: 36px;
		padding: 0 12px;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius-inner);
		background: var(--site-bg);
		color: var(--site-text);
		font: inherit;
		font-size: var(--site-type-m);
	}
	.prop__stress {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px;
		font-size: var(--site-type-s);
		color: var(--site-muted);
	}
	.prop__stress span {
		margin-right: 4px;
	}
	.prop__stress i {
		font-style: normal;
		opacity: 0.5;
	}
	.prop__stress button {
		padding: 0 4px;
		border: 0;
		background: none;
		color: var(--site-muted);
		font: inherit;
	}
	.prop__stress button[aria-pressed='true'] {
		color: var(--site-text);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.props__group {
		margin: 0;
		padding: 24px 0 8px;
		border-top: 1px solid var(--site-border);
		font-size: var(--site-type-m);
		color: var(--site-muted);
	}
	.props__group + .prop {
		border-top: 0;
	}
	@media (max-width: 720px) {
		.prop {
			grid-template-columns: minmax(0, 1fr);
		}
		.prop__control {
			max-width: 320px;
		}
	}

	.codeblock {
		border-top: 1px solid var(--site-border);
		background: var(--site-code);
	}
	/* Code: eine durchgehende Fläche, Kopf und Code mit derselben linken Kante */
	.codeblock__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 12px 12px 0 20px;
	}
	.code-title {
		font-size: var(--site-type-s);
		color: var(--site-muted);
	}
	.codeblock :global(.codeblock__copy) {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 28px;
		padding: 0 8px;
		border: 0;
		border-radius: var(--site-radius-inner);
		background: transparent;
		color: var(--site-muted);
		font-size: var(--site-type-s);
		transition:
			background-color 150ms var(--site-ease),
			color 150ms var(--site-ease);
	}
	@media (hover: hover) {
		.codeblock :global(.codeblock__copy:hover) {
			background: color-mix(in srgb, var(--site-text) 7%, transparent);
			color: var(--site-text);
		}
	}
	.codeblock :global(.codeblock__copy svg) {
		width: 14px;
		height: 14px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.codeblock :global(.codeblock__copy small) {
		font-size: inherit;
	}
	.codeblock pre.code {
		margin: 0;
		padding: 8px 20px 20px;
		border: 0;
		border-radius: 0;
		background: transparent;
		font-size: var(--site-type-s);
		line-height: 1.75;
	}
	.codeblock :global(.playground__changed) {
		border-radius: 3px;
		background: transparent;
		color: inherit;
		animation: playground-changed 1200ms var(--site-ease);
	}
	@keyframes playground-changed {
		0%,
		40% {
			background: color-mix(in srgb, var(--site-warn) 30%, transparent);
		}
		100% {
			background: transparent;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.codeblock :global(.playground__changed) {
			animation: none;
		}
	}
</style>
