<script>
	import Blocks from '$lib/Blocks.svelte';
	import UsageTable from '$lib/UsageTable.svelte';
	import PageHead from '$lib/PageHead.svelte';
	import { resolve } from '$app/paths';

	let { data } = $props();
	const d = $derived(data.doc);
	const mdHref = $derived(resolve('/docs/[slug].md', { slug: d.slug }));

	// Checklisten: Der Stand bleibt nur in diesem Browser (kein Konto, kein Server).
	let total = $state(0);
	let done = $state(0);
	/** @type {HTMLInputElement[]} */
	let boxes = [];
	const storageKey = $derived(`zds-checkliste:${d.slug}`);

	/** Fortschritt je Liste anzeigen; eine gerade fertig gewordene Liste bestätigt sich kurz. */
	function meters(/** @type {boolean} */ celebrate = false) {
		for (const list of document.querySelectorAll('.guide .check-list')) {
			const items = [...list.querySelectorAll('input')];
			const n = items.filter((b) => b.checked).length;
			let meter = list.previousElementSibling;
			if (!meter?.classList.contains('check-meter')) {
				meter = document.createElement('div');
				meter.className = 'check-meter';
				meter.innerHTML =
					'<span class="check-meter__bar" aria-hidden="true"><i></i></span><span class="check-meter__count"></span>';
				list.before(meter);
			}
			const complete = n === items.length;
			const was = meter.classList.contains('is-complete');
			meter.classList.toggle('is-complete', complete);
			/** @type {HTMLElement} */ (meter).style.setProperty(
				'--done',
				`${(n / items.length) * 100}%`
			);
			const count = meter.querySelector('.check-meter__count');
			if (count)
				count.textContent = complete ? `Alle ${items.length} erledigt` : `${n} von ${items.length}`;
			if (celebrate && complete && !was) {
				meter.classList.remove('just-completed');
				void (/** @type {HTMLElement} */ (meter).offsetWidth);
				meter.classList.add('just-completed');
			}
		}
	}

	function save() {
		done = boxes.filter((b) => b.checked).length;
		meters(true);
		try {
			localStorage.setItem(storageKey, JSON.stringify(boxes.map((b) => b.checked)));
		} catch {
			// Ohne Speicher gilt der Stand nur bis zum Neuladen.
		}
	}

	function reset() {
		for (const b of boxes) b.checked = false;
		save();
		meters();
	}

	/** @param {HTMLElement} article */
	function checklist(article) {
		// Der Inhalt wechselt mit der Seite: erst lesen, dann die Kästchen suchen.
		void data.blocks;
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
		meters();
		article.addEventListener('change', save);
		return () => article.removeEventListener('change', save);
	}
</script>

<svelte:head>
	<title>{d.title} · ZDS</title>
	<link rel="alternate" type="text/markdown" href={mdHref} />
</svelte:head>

<main class="site-main site-main--text" id="inhalt">
	<PageHead
		crumbs={d.category === 'Accessibility'
			? [{ label: 'Accessibility', href: '/accessibility' }]
			: [{ label: 'Design-System', href: '/product' }, { label: d.category }]}
		title={d.title}
		summary={d.summary}
	/>
	<div class="badges">
		{#if d.updated}<span class="badge">Stand {d.updated}</span>{/if}
		{#if d.source}<span class="meta"
				>Quelle: {#if d.figma}<a href={d.figma}>Figma</a>{:else}{d.source}{/if}</span
			>{/if}
		{#each data.checklists as c (c.hash)}
			<a class="meta" href="{resolve('/docs/[slug]', { slug: c.slug })}#{c.hash}">{c.title}</a>
		{/each}
	</div>
	<UsageTable
		rows={[
			{
				label: 'KI-Assistent',
				command: `npx zds docs ${d.slug}`,
				text: `npx zds docs ${d.slug}`,
				note: 'derselbe Text aus dem Paket'
			},
			{
				label: 'Markdown',
				href: mdHref,
				text: `${d.slug}.md`,
				note: 'diese Seite als Text, zum Einfügen in Prompts'
			}
		]}
	/>
	{#if total}
		<p class="check-progress">
			<span class="check-meter__bar" aria-hidden="true"
				><i style:--done="{(done / total) * 100}%"></i></span
			>
			<span role="status"
				>{done === total ? `Alle ${total} erledigt` : `${done} von ${total} erledigt`}</span
			>
			<button type="button" class="check-progress__reset" onclick={reset} disabled={!done}
				>Zurücksetzen</button
			>
			<span class="check-progress__hint">Der Stand bleibt nur in diesem Browser.</span>
		</p>
	{/if}
	<!-- Redaktion aus src/docs/<slug>.md im Paket — dieselbe Fassung, die `zds docs` ausgibt. -->
	<article class="prose-long guide" {@attach checklist}><Blocks blocks={data.blocks} /></article>
</main>
