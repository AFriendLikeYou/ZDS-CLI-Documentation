<script>
	import { resolve } from '$app/paths';

	let { data } = $props();
	const d = $derived(data.doc);
	const mdHref = $derived(resolve('/docs/[slug].md', { slug: d.slug }));
	const hasCover = $derived(Boolean(d.mark));

	// Checklisten: Der Stand bleibt nur in diesem Browser (kein Konto, kein Server).
	let total = $state(0);
	let done = $state(0);
	/** @type {HTMLInputElement[]} */
	let boxes = [];
	const storageKey = $derived(`zds-checkliste:${d.slug}`);

	function save() {
		done = boxes.filter((b) => b.checked).length;
		try {
			localStorage.setItem(storageKey, JSON.stringify(boxes.map((b) => b.checked)));
		} catch {
			// Ohne Speicher gilt der Stand nur bis zum Neuladen.
		}
	}

	function reset() {
		for (const b of boxes) b.checked = false;
		save();
	}

	/** @param {HTMLElement} article */
	function checklist(article) {
		// Der Inhalt wechselt mit der Seite: erst lesen, dann die Kästchen suchen.
		void data.html;
		const key = storageKey;
		boxes = [...article.querySelectorAll('.check-item input')];
		total = boxes.length;
		let saved = [];
		try {
			saved = JSON.parse(localStorage.getItem(key) ?? '[]');
		} catch {
			saved = [];
		}
		boxes.forEach((b, i) => (b.checked = saved[i] === true));
		done = boxes.filter((b) => b.checked).length;
		article.addEventListener('change', save);
		return () => article.removeEventListener('change', save);
	}
</script>

<svelte:head>
	<title>{d.title} · ZDS CLI-Version</title>
	<link rel="alternate" type="text/markdown" href={mdHref} />
</svelte:head>

<main class="site-main" id="inhalt">
	{#if hasCover}
		<header class="guide-cover">
			<div class="guide-cover__text">
				<div class="crumb">Leitfäden / {d.category}</div>
				<h1>{d.title}</h1>
				{#if d.summary}<p class="guide-cover__lead">{d.summary}</p>{/if}
				<p class="guide-cover__meta">
					{#if d.updated}<span>Stand {d.updated}</span>{/if}
					{#if d.source}<span
							>Quelle: {#if d.figma}<a href={d.figma}>Figma</a>{:else}{d.source}{/if}</span
						>{/if}
					{#if data.checklist}<a href={resolve('/docs/[slug]', { slug: data.checklist.slug })}
							>Zur Checkliste</a
						>{/if}
				</p>
			</div>
			<div class="guide-cover__visual" aria-hidden="true">
				<span class="guide-cover__tile">
					<span class="guide-cover__mark">{d.mark}</span>
				</span>
			</div>
		</header>
	{:else}
		<div class="crumb">Leitfäden / {d.category}</div>
		<h1>{d.title}</h1>
		{#if d.summary}<p class="lead">{d.summary}</p>{/if}
		<div class="badges">
			{#if d.updated}<span class="badge">Stand {d.updated}</span>{/if}
			{#if d.source}<span class="meta"
					>Quelle: {#if d.figma}<a href={d.figma}>{d.source}</a>{:else}{d.source}{/if}</span
				>{/if}
		</div>
	{/if}
	{#if total}
		<p class="check-progress">
			<span role="status">{done} von {total} erledigt</span>
			<button type="button" class="check-progress__reset" onclick={reset} disabled={!done}
				>Zurücksetzen</button
			>
			<span class="check-progress__hint">Der Stand bleibt nur in diesem Browser.</span>
		</p>
	{/if}
	<!-- Redaktion aus src/docs/<slug>.md im Paket — dieselbe Fassung, die `zds docs` ausgibt. -->
	<article class="prose-long guide" {@attach checklist}>{@html data.html}</article>
</main>

<aside class="site-rail" aria-label="Für Agenten">
	<div>
		<div class="agent-box">
			<p class="rail-title">Für Agenten</p>
			<p>Derselbe Text aus dem Paket:</p>
			<code>npx zds docs {d.slug}</code>
			<code>zds_docs {'{'} slug: "{d.slug}" {'}'}</code>
			<a href={mdHref}>{d.slug}.md</a>
		</div>
	</div>
</aside>
