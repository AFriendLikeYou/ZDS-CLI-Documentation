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
	<div class="card__stage stage zds-stage--light icon-card__stage" inert aria-hidden="true">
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
		gap: 18px;
	}
</style>
