<!--
  „Seite kopieren“ im Seitenkopf: ein geteilter Knopf. Links kopiert sofort die ganze Seite als
  Markdown (das wollen Menschen meistens, zum Einfügen in einen Chat), der Pfeil öffnet ein Menü
  mit „Als Markdown ansehen“ und, falls es einen gibt, dem Befehl für KI-Assistenten.
-->
<script>
	import { tick } from 'svelte';

	/** @type {{ md: string, command?: string }} md: Pfad der Markdown-Fassung; command: CLI-Aufruf */
	let { md, command = '' } = $props();

	let open = $state(false);
	/** @type {'' | 'page' | 'command' | 'error'} */
	let done = $state('');
	/** @type {HTMLElement} */
	let root;
	/** @type {HTMLButtonElement} */
	let toggle;
	/** @type {Promise<string> | null} */
	let text = null;
	/** @type {ReturnType<typeof setTimeout>} */
	let timer;

	const file = $derived(md.split('/').at(-1));
	const announce = $derived(
		done === 'page'
			? 'Seite als Markdown kopiert'
			: done === 'command'
				? 'Befehl kopiert'
				: done === 'error'
					? 'Kopieren hat nicht geklappt'
					: ''
	);

	// Das Markdown wird erst beim ersten Bedarf geladen (Zeigen oder Fokus genügt), danach gemerkt.
	const load = () =>
		(text ??= fetch(md).then((r) => {
			if (!r.ok) throw new Error(`${md}: ${r.status}`);
			return r.text();
		}));

	/** @param {'page' | 'command' | 'error'} what */
	function flash(what) {
		done = what;
		clearTimeout(timer);
		timer = setTimeout(() => (done = ''), 1600);
	}

	async function copyPage() {
		try {
			// Safari erlaubt das Schreiben nur im Klick selbst: deshalb der Text als Versprechen im Eintrag.
			if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
				const blob = load().then((t) => new Blob([t], { type: 'text/plain' }));
				await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
			} else {
				await navigator.clipboard.writeText(await load());
			}
			flash('page');
		} catch {
			flash('error');
		}
	}

	async function copyCommand() {
		try {
			await navigator.clipboard.writeText(command);
			flash('command');
		} catch {
			flash('error');
		}
		setTimeout(() => close(true), 700);
	}

	/** @param {boolean} [focusFirst] */
	async function show(focusFirst = false) {
		open = true;
		if (!focusFirst) return;
		await tick();
		root.querySelector('[role="menuitem"]')?.focus();
	}

	/** @param {boolean} [refocus] */
	function close(refocus = false) {
		if (!open) return;
		open = false;
		if (refocus) toggle.focus();
	}

	/** Pfeiltasten, Pos1/Ende, Esc und Tab im geöffneten Menü. @param {KeyboardEvent} e */
	function onMenuKey(e) {
		const items = /** @type {HTMLElement[]} */ ([...root.querySelectorAll('[role="menuitem"]')]);
		const i = items.indexOf(/** @type {HTMLElement} */ (document.activeElement));
		const go = (/** @type {number} */ n) => {
			e.preventDefault();
			items[(n + items.length) % items.length].focus();
		};
		if (e.key === 'ArrowDown') go(i + 1);
		else if (e.key === 'ArrowUp') go(i - 1);
		else if (e.key === 'Home') go(0);
		else if (e.key === 'End') go(items.length - 1);
		else if (e.key === 'Escape') {
			e.preventDefault();
			close(true);
		} else if (e.key === 'Tab') close();
	}

	// Ein Klick außerhalb schließt das Menü.
	$effect(() => {
		if (!open) return;
		const outside = (/** @type {PointerEvent} */ e) => {
			if (!root.contains(/** @type {Node} */ (e.target))) close();
		};
		document.addEventListener('pointerdown', outside);
		return () => document.removeEventListener('pointerdown', outside);
	});
</script>

<div class="page-actions" bind:this={root}>
	<div class="page-actions__split">
		<button
			type="button"
			class="page-actions__button"
			class:page-actions__button--done={done === 'page'}
			onclick={copyPage}
			onpointerenter={load}
			onfocus={load}
		>
			<span class="page-actions__icon" aria-hidden="true">
				<svg class="page-actions__idle" viewBox="0 0 16 16"
					><rect x="5.5" y="5.5" width="8" height="8" rx="2" /><path
						d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5"
					/></svg
				>
				<svg class="page-actions__check" viewBox="0 0 16 16"><path d="m3.5 8.5 3 3 6-7" /></svg>
			</span>
			<span class="page-actions__label">
				<span class="page-actions__idle">Seite kopieren</span>
				<span class="page-actions__check" aria-hidden="true"
					>{done === 'error' ? 'Nicht kopiert' : 'Kopiert'}</span
				>
			</span>
		</button>
		<button
			type="button"
			class="page-actions__button page-actions__button--more"
			aria-haspopup="menu"
			aria-expanded={open}
			aria-label="Weitere Möglichkeiten"
			bind:this={toggle}
			onclick={(e) => (open ? close() : show(e.detail === 0))}
			onkeydown={(e) => {
				if (e.key === 'ArrowDown') {
					e.preventDefault();
					show(true);
				}
			}}
		>
			<svg class="page-actions__chevron" viewBox="0 0 16 16" aria-hidden="true"
				><path d="m4.5 6.5 3.5 3.5 3.5-3.5" /></svg
			>
		</button>
	</div>

	<div
		class="page-actions__menu"
		class:page-actions__menu--open={open}
		role="menu"
		aria-label="Seite"
		tabindex="-1"
		onkeydown={onMenuKey}
	>
		<a
			class="page-actions__item"
			role="menuitem"
			href={md}
			target="_blank"
			rel="noopener"
			tabindex={open ? 0 : -1}
			onclick={() => close()}
		>
			<svg viewBox="0 0 16 16" aria-hidden="true"
				><path
					d="M9 2.5H5A1.5 1.5 0 0 0 3.5 4v8A1.5 1.5 0 0 0 5 13.5h6a1.5 1.5 0 0 0 1.5-1.5V6z"
				/><path d="M9 2.5V6h3.5M6 9h4M6 11h2.5" /></svg
			>
			<span class="page-actions__text">
				<span class="page-actions__title">Als Markdown ansehen</span>
				<span class="page-actions__desc">{file} als reiner Text</span>
			</span>
			<svg class="page-actions__out" viewBox="0 0 16 16" aria-hidden="true"
				><path d="M6 3.5h6.5V10M12.5 3.5l-9 9" /></svg
			>
		</a>
		{#if command}
			<p class="page-actions__group" role="presentation">Für KI-Assistenten</p>
			<button
				type="button"
				class="page-actions__item"
				class:page-actions__item--done={done === 'command'}
				role="menuitem"
				tabindex={open ? 0 : -1}
				onclick={copyCommand}
			>
				<span class="page-actions__icon" aria-hidden="true">
					<svg class="page-actions__idle" viewBox="0 0 16 16"
						><rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2.25" /><path
							d="m4.75 6.5 2 1.75-2 1.75M8.5 10.25h2.75"
						/></svg
					>
					<svg class="page-actions__check" viewBox="0 0 16 16"><path d="m3.5 8.5 3 3 6-7" /></svg>
				</span>
				<span class="page-actions__text">
					<span class="page-actions__title page-actions__label">
						<span class="page-actions__idle">Befehl kopieren</span>
						<span class="page-actions__check" aria-hidden="true">Kopiert</span>
					</span>
					<code class="page-actions__desc">{command}</code>
				</span>
			</button>
		{/if}
	</div>
	<span class="sr-only" role="status">{announce}</span>
</div>

<style>
	.page-actions {
		position: relative;
		flex: none;
	}
	.page-actions__split {
		display: inline-flex;
		height: 32px;
		border: 1px solid var(--site-border);
		border-radius: var(--site-radius-inner);
		background: var(--site-bg);
	}
	.page-actions__button {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 30px;
		padding: 0 12px 0 12px;
		border: 0;
		/* innen = außen minus Rahmen */
		border-radius: calc(var(--site-radius-inner) - 1px);
		background: transparent;
		color: var(--site-text);
		font: inherit;
		font-size: var(--site-type-m);
		line-height: 1;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color 150ms var(--site-ease),
			scale 150ms ease-out;
	}
	.page-actions__button--more {
		width: 34px;
		padding: 0 4px 0 0;
		justify-content: center;
	}
	/* Feine Trennlinie zwischen den beiden Hälften, nicht über die volle Höhe */
	.page-actions__button--more::before {
		content: '';
		position: absolute;
		left: 0;
		top: 8px;
		bottom: 8px;
		width: 1px;
		background: var(--site-border);
	}
	.page-actions__button[aria-expanded='true'] {
		background: var(--site-surface);
	}
	svg {
		width: 16px;
		height: 16px;
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.page-actions__chevron {
		width: 14px;
		height: 14px;
		color: var(--site-muted);
		transition: rotate 200ms var(--site-ease);
	}
	[aria-expanded='true'] .page-actions__chevron {
		rotate: 180deg;
	}

	/* Kopieren → Haken: beide Fassungen liegen übereinander und blenden weich über. */
	.page-actions__icon,
	.page-actions__label {
		display: inline-grid;
		justify-items: start;
	}
	.page-actions__icon > *,
	.page-actions__label > * {
		grid-area: 1 / 1;
		transition:
			opacity 300ms var(--site-ease),
			scale 300ms var(--site-ease),
			filter 300ms var(--site-ease);
	}
	.page-actions__icon .page-actions__check {
		color: var(--site-ok);
	}
	.page-actions__check {
		opacity: 0;
	}
	.page-actions__icon .page-actions__check {
		scale: 0.25;
		filter: blur(4px);
	}
	:is(.page-actions__button--done, .page-actions__item--done) .page-actions__idle {
		opacity: 0;
	}
	:is(.page-actions__button--done, .page-actions__item--done)
		.page-actions__icon
		.page-actions__idle {
		scale: 0.25;
		filter: blur(4px);
	}
	:is(.page-actions__button--done, .page-actions__item--done) .page-actions__check {
		opacity: 1;
		scale: 1;
		filter: blur(0);
	}

	/* Menü: eine schwebende Karte, ein weicher Schatten, kein Rahmen */
	.page-actions__menu {
		position: absolute;
		top: calc(100% + 8px);
		right: 0;
		z-index: 30;
		width: 344px;
		max-width: calc(100vw - 32px);
		padding: 8px;
		border-radius: var(--site-radius-large);
		background: var(--site-popover);
		box-shadow: var(--site-pop);
		opacity: 0;
		scale: 0.97;
		translate: 0 -4px;
		transform-origin: top right;
		visibility: hidden;
		transition:
			opacity 120ms ease-out,
			scale 120ms ease-out,
			translate 120ms ease-out,
			visibility 0s linear 120ms;
	}
	.page-actions__menu--open {
		opacity: 1;
		scale: 1;
		translate: 0 0;
		visibility: visible;
		transition:
			opacity 160ms var(--site-ease),
			scale 160ms var(--site-ease),
			translate 160ms var(--site-ease),
			visibility 0s;
	}
	.page-actions__item {
		display: grid;
		grid-template-columns: 16px 1fr auto;
		align-items: start;
		column-gap: 12px;
		width: 100%;
		padding: 8px 8px;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: var(--site-text);
		font: inherit;
		text-align: left;
		text-decoration: none;
		cursor: pointer;
		transition: background-color 120ms var(--site-ease);
	}
	.page-actions__item:focus-visible {
		outline: none;
		background: var(--site-popover-hover);
	}
	.page-actions__item > svg,
	.page-actions__item > .page-actions__icon {
		margin-top: 4px;
		color: var(--site-muted);
	}
	.page-actions__text {
		display: grid;
		gap: 4px;
		min-width: 0;
	}
	.page-actions__title {
		font-size: var(--site-type-m);
		line-height: 1.3;
	}
	.page-actions__desc {
		font-size: var(--site-type-s);
		line-height: 1.35;
		color: var(--site-muted);
	}
	code.page-actions__desc {
		font-family: var(--site-mono);
		font-size: var(--site-type-s);
		overflow-wrap: anywhere;
	}
	.page-actions__out {
		width: 12px;
		height: 12px;
		margin-top: 4px;
		color: var(--site-muted);
	}
	.page-actions__group {
		margin: 0;
		padding: 8px 8px 4px;
		font-size: var(--site-type-s);
		color: var(--site-muted);
	}

	@media (hover: hover) {
		.page-actions__button:hover {
			background: var(--site-surface);
		}
		.page-actions__item:hover {
			background: var(--site-popover-hover);
		}
	}
	.page-actions__button:active {
		scale: 0.96;
	}
	/* Auf dem Handy steht der Knopf links unter den Angaben, das Menü öffnet nach rechts. */
	@media (max-width: 640px) {
		.page-actions__menu {
			right: auto;
			left: 0;
			transform-origin: top left;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.page-actions__menu,
		.page-actions__menu--open {
			scale: 1;
			translate: 0 0;
		}
		.page-actions__icon > * {
			scale: 1 !important;
			filter: none !important;
		}
		.page-actions__button:active {
			scale: 1;
		}
		.page-actions__chevron {
			transition: none;
		}
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
