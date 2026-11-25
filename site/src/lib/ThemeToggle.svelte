<!-- Hell/Dunkel umschalten; die Wahl bleibt gespeichert (app.html liest sie vor dem ersten Bild). -->
<script>
	function toggle() {
		const root = document.documentElement;
		const isDark =
			root.classList.contains('color-scheme-dark') ||
			(!root.classList.contains('color-scheme-light') &&
				matchMedia('(prefers-color-scheme: dark)').matches);
		// Übergänge ruhen für den Wechsel, sonst laufen alle Farben gleichzeitig nach.
		root.classList.add('no-transitions');
		root.classList.toggle('color-scheme-dark', !isDark);
		root.classList.toggle('color-scheme-light', isDark);
		void root.offsetHeight;
		requestAnimationFrame(() => root.classList.remove('no-transitions'));
		try {
			localStorage.setItem('zds-theme', isDark ? 'light' : 'dark');
		} catch {
			// Ohne Speicher gilt die Wahl nur bis zum Neuladen.
		}
	}
</script>

<button
	type="button"
	class="theme-toggle"
	aria-label="Hell oder Dunkel umschalten"
	onclick={toggle}
>
	<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"
		><circle cx="12" cy="12" r="8.25" fill="none" stroke="currentColor" stroke-width="1.75" /><path
			d="M12 3.75a8.25 8.25 0 0 1 0 16.5z"
			fill="currentColor"
		/></svg
	>
</button>
