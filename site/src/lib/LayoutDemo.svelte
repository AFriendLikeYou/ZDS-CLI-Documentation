<!--
  Darstellung eines Layout-Bausteins mit nummerierten Platzhaltern: je Aufteilung (Grid) oder
  Abstand (Stack) ein Bild, bei Page und Section ein Maßschema. Breit in der Bühne, dazu dasselbe
  in Handybreite, weil sich die Anordnung bei 48em ändert.
-->
<script>
	import StageFrame from './StageFrame.svelte';

	/** @type {{ demo: NonNullable<ReturnType<typeof import('./server/layout-demo.js').layoutDemo>>, name: string }} */
	let { demo, name } = $props();
</script>

{#if demo.kind === 'variants'}
	<div class="layout-demo">
		{#each demo.items as item (item.value)}
			<figure class="layout-demo__item">
				<figcaption><b>{item.label}</b> <code>{item.value}</code></figcaption>
				<div class="stage stage--fill layout-demo__stage">{@html item.html}</div>
			</figure>
		{/each}
	</div>
	<p class="meta">
		Breit wie auf dem Desktop. Auf dem Handy (unter 48em) liegen alle Bereiche untereinander, in der
		Reihenfolge des Markups:
	</p>
	<StageFrame
		markup={demo.items[0].html}
		width={360}
		theme="light"
		fill
		title="{name}, 360 px breit"
	/>
{:else}
	<div class="layout-demo__screens">
		{#each demo.screens as s (s.width)}
			<figure class="layout-demo__screen" style:--screen="{(s.width / 1280) * 100}%">
				<figcaption><b>Bildschirm {s.width} px</b></figcaption>
				<div class="layout-demo__viewport">
					<div class="layout-demo__page" style:width="{(s.page / s.width) * 100}%">
						<div class="layout-demo__content" style:width="{(s.content / s.page) * 100}%">
							Inhalt {s.content} px
						</div>
					</div>
				</div>
				<p class="meta">
					Seitenrahmen {s.page} px, Inhalt {s.content} px, Seitenrand je mindestens {s.gap} px
				</p>
			</figure>
		{/each}
	</div>
	<p class="meta">Und so mit zwei echten Abschnitten (Section) im Seitenrahmen:</p>
	<div class="stage stage--fill layout-demo__stage layout-demo__stage--page">{@html demo.html}</div>
	<dl class="layout-demo__values">
		{#each demo.values as v (v.name)}
			<div>
				<dt><code>{v.name}</code> <span>{v.value}</span></dt>
				<dd>{v.text}</dd>
			</div>
		{/each}
	</dl>
	<StageFrame markup={demo.html} width={360} theme="light" fill title="{name}, 360 px breit" />
{/if}

<style>
	.layout-demo {
		display: grid;
		gap: 20px;
		margin-bottom: 12px;
	}
	.layout-demo__item {
		margin: 0;
	}
	.layout-demo__item figcaption {
		margin-bottom: 8px;
		font-size: var(--site-type-m);
	}
	.layout-demo__item code {
		color: var(--site-muted);
	}
	.layout-demo__stage {
		padding: 16px;
		border-radius: var(--site-radius);
	}
	.layout-demo__stage--page {
		padding: 0;
		overflow-x: auto;
	}
	.layout-demo__screens {
		display: grid;
		gap: 20px;
		margin-bottom: 16px;
	}
	.layout-demo__screen {
		margin: 0;
		width: var(--screen);
		min-width: 220px;
	}
	.layout-demo__screen figcaption {
		margin-bottom: 8px;
		font-size: var(--site-type-m);
	}
	/* Bildschirm grau, Seitenrahmen hell, Inhalt getönt: drei Flächen statt Linien. */
	.layout-demo__viewport {
		display: flex;
		justify-content: center;
		padding-block: 8px;
		border-radius: var(--site-radius);
		background: color-mix(in srgb, var(--site-text) 8%, transparent);
	}
	.layout-demo__page {
		display: flex;
		justify-content: center;
		padding-block: 8px;
		border-radius: 6px;
		background: var(--site-bg);
	}
	.layout-demo__content {
		padding: 12px 8px;
		border-radius: 4px;
		background: color-mix(in srgb, var(--z-ds-color-accent-100) 14%, transparent);
		font-size: var(--site-type-s);
		font-weight: 600;
		text-align: center;
	}
	.layout-demo__values {
		display: grid;
		gap: 12px;
		margin: 16px 0;
	}
	.layout-demo__values dt span {
		color: var(--site-muted);
	}
	.layout-demo__values dd {
		margin: 4px 0 0;
		color: var(--site-muted);
	}
	/* Platzhalter: getönte Fläche statt Rahmen, damit Abstände als Lücken sichtbar werden. */
	:global(.layout-demo__box) {
		display: grid;
		place-items: center;
		min-height: 56px;
		padding: 8px;
		border-radius: 6px;
		background: color-mix(in srgb, var(--z-ds-color-accent-100) 14%, transparent);
		color: var(--z-ds-color-text-100);
		font:
			600 14px/1.2 TabletGothic,
			system-ui,
			sans-serif;
	}
</style>
