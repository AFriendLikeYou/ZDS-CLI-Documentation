<!--
  Karte „Icon-Übersicht“ für die Design-System-Startseite — in beiden Versionen
  gleich. Zeigt ein paar Icons als Dateien (helle Fläche wie die Übersicht).
-->
<script>
	/** @type {{ href: string, count: number, sample?: string[] }} */
	let {
		href,
		count,
		sample = [
			'core/18/bookmark.svg',
			'core/18/comment.svg',
			'core/18/share.svg',
			'core/18/search.svg',
			'core/18/podcast-subscribe.svg',
			'core/18/mail.svg'
		]
	} = $props();
</script>

<article class="card">
	<div class="card__stage stage icon-card__stage" inert aria-hidden="true">
		{#each sample as file (file)}<img src="/icons/{file}" alt="" width="24" height="24" />{/each}
	</div>
	<div class="card__body">
		<a class="card__title" {href}>Icon-Übersicht</a>
		<p class="card__summary">
			Alle {count} Icons aus @zeitonline/icons — suchen, ansehen, Markup kopieren.
		</p>
	</div>
</article>

<style>
	.icon-card__stage {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 16px;
	}
	/* Die Dateien sind schwarz gezeichnet; im dunklen Modus werden sie umgekehrt, statt auf einer grellen weißen Fläche zu stehen. */
	@media (prefers-color-scheme: dark) {
		:global(html:not(.color-scheme-light)) .icon-card__stage img {
			filter: invert(1);
		}
	}
	:global(html.color-scheme-dark) .icon-card__stage img {
		filter: invert(1);
	}
</style>
