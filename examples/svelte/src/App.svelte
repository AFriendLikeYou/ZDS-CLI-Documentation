<!--
  Das ZDS-Paket in einer Svelte-App. Das Markup stammt aus `npx zds render`.
  Svelte bindet Werte und Ereignisse direkt an Klassen, Attribute und das eigene Tag.
-->
<script>
	let primary = $state(false);
	let kopiert = $state(0);
	const url = 'https://www.zeit.de/';
</script>

<main class="example">
	<p class="example__badge">Svelte {'·'} @zeitonline/zds</p>
	<h1>Was heute wichtig ist</h1>

	<section>
		<h2>Button</h2>
		<button
			type="button"
			class="z-button"
			class:z-button--primary={primary}
			onclick={() => (primary = !primary)}
		>
			{primary ? 'Primary' : 'Standard'} — klicken zum Umschalten
		</button>
	</section>

	<section>
		<h2>Card</h2>
		<article class="z-card">
			<h3 class="z-card__title"><a class="z-card__link" href="#card">Was heute wichtig ist</a></h3>
			<p class="z-card__text">Ein kurzer Anriss in höchstens zwei Zeilen.</p>
		</article>
	</section>

	<section>
		<h2>Link kopieren (Web Component)</h2>
		<zon-copy-link class="z-copy-link" {url} onzon-copy={() => kopiert++}>
			<button type="button" class="z-button">Link kopieren</button>
			<span class="z-notification-inline z-copy-link__hint" role="status">Link kopiert</span>
		</zon-copy-link>
		<p class="example__note">Das Ereignis <code>zon-copy</code> kam {kopiert}-mal in Svelte an.</p>
	</section>

	<section>
		<h2>Accordion</h2>
		<section class="z-accordion">
			<h2 class="z-accordion__title">
				<button
					class="z-accordion__button"
					type="button"
					aria-expanded="false"
					aria-controls="faq-1"
				>
					Wie kündige ich mein Abo?<svg
						class="z-accordion__arrow"
						width="14"
						height="14"
						viewBox="0 0 14 14"
						fill="none"
						stroke="currentColor"
						stroke-width="1.5"
						aria-hidden="true"><path d="m13 4-6 6-6-6"></path></svg
					>
				</button>
			</h2>
			<div class="z-accordion__content" id="faq-1">
				<p>
					Schreiben Sie an abo@zeit.de oder nutzen Sie das Kündigungsformular in Ihrem Kundenkonto.
				</p>
			</div>
		</section>
	</section>
</main>
