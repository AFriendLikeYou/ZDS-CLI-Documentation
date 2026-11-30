// @ts-check
/**
 * Verhalten des Audio Players: Beim ersten Klick auf den Abspielknopf lädt das Skript die Datei
 * (data-src), ersetzt den Knopf durch die Bedienung und spielt ab. Danach: Pause und Wiedergabe,
 * Fortschritt (Klick; Pfeiltasten 10 s, Bild auf/ab 60 s, Pos1/Ende an Anfang und Schluss; die
 * Position wird als „1:23 von 4:05“ vorgelesen), Restzeit, Geschwindigkeit (1× → 1,25× → 1,5× →
 * 2× → 0,75×). Startet ein Player, pausieren alle anderen. Den Zustand trägt data-state (loading, playing, paused, ended), das CSS zeigt danach
 * die passenden Teile. Das Skript von zeit.de lag nicht vor.
 * SSR-sicher: Der Modulkörper fasst document nicht an.
 */

const RATES = [1, 1.25, 1.5, 2, 0.75];

const time = (/** @type {number} */ s) => {
	const t = Math.max(0, Math.round(s));
	return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

const svg = (/** @type {string} */ name, /** @type {string} */ mod) =>
	`<svg class="svg-symbol z-icon${name === 'reload' ? ' z-icon-stroke' : ''} z-audio-player__icon z-audio-player__icon--${mod}" aria-hidden="true"><use href="#svg-${name}"></use></svg>`;

/** Bedienung aufbauen, wenn sie noch fehlt (im Ruhezustand steht nur der Knopf im Markup). */
function ensureControls(/** @type {HTMLElement} */ player) {
	let controls = player.querySelector('.z-audio-player__controls');
	if (controls) return controls;
	controls = document.createElement('div');
	controls.className = 'z-audio-player__controls';
	controls.innerHTML = `<button type="button" class="z-audio-player__button" aria-label="Pausieren">${svg('play', 'play')}${svg('pause', 'pause')}${svg('reload', 'replay')}</button><div class="z-audio-player__progress" role="slider" tabindex="0" aria-label="Fortschritt" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="z-audio-player__progress-bar"></div></div><span class="z-audio-player__timestamp"></span><button type="button" class="z-audio-player__playbackrate" aria-label="Geschwindigkeit 1×">1×</button>`;
	player.querySelector('.z-audio-player__trigger')?.remove();
	player.append(controls);
	return controls;
}

function update(/** @type {HTMLElement} */ player, /** @type {HTMLAudioElement} */ audio) {
	const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
	const bar = /** @type {HTMLElement | null} */ (
		player.querySelector('.z-audio-player__progress-bar')
	);
	if (bar) bar.style.width = `${pct}%`;
	player
		.querySelector('.z-audio-player__progress')
		?.setAttribute('aria-valuenow', String(Math.round(pct)));
	if (audio.duration)
		player
			.querySelector('.z-audio-player__progress')
			?.setAttribute('aria-valuetext', `${time(audio.currentTime)} von ${time(audio.duration)}`);
	const stamp = player.querySelector('.z-audio-player__timestamp');
	if (stamp && audio.duration) stamp.textContent = `-${time(audio.duration - audio.currentTime)}`;
}

function wire(/** @type {HTMLElement} */ player) {
	const audio = /** @type {HTMLAudioElement | null} */ (player.querySelector('audio'));
	if (!audio || audio.dataset.wired) return audio;
	audio.dataset.wired = 'true';
	const label = (/** @type {string} */ l) =>
		player.querySelector('.z-audio-player__button')?.setAttribute('aria-label', l);
	audio.addEventListener('playing', () => {
		player.dataset.state = 'playing';
		label('Pausieren');
	});
	audio.addEventListener('pause', () => {
		if (!audio.ended) player.dataset.state = 'paused';
		label('Wiedergabe');
	});
	audio.addEventListener('ended', () => {
		player.dataset.state = 'ended';
		label('Wiedergabe');
	});
	audio.addEventListener('timeupdate', () => update(player, audio));
	return audio;
}

function start(/** @type {HTMLElement} */ player) {
	const audio = wire(player);
	if (!audio) return;
	if (!audio.src && audio.dataset.src) audio.src = audio.dataset.src;
	ensureControls(player);
	player.dataset.state = 'loading';
	audio.play().catch(() => (player.dataset.state = 'paused'));
	/** @type {HTMLElement | null} */ (player.querySelector('.z-audio-player__button'))?.focus();
}

function seek(/** @type {HTMLElement} */ player, /** @type {number} */ fraction) {
	const audio = wire(player);
	if (!audio?.duration) return;
	audio.currentTime = Math.min(Math.max(fraction, 0), 1) * audio.duration;
	update(player, audio);
}

let wired = false;

export function initAudioPlayer() {
	if (wired || typeof document === 'undefined') return;
	wired = true;
	document.addEventListener('click', (event) => {
		const target = event.target;
		if (!(target instanceof Element)) return;
		const player = /** @type {HTMLElement | null} */ (target.closest('.z-audio-player'));
		if (!player) return;
		const audio = player.querySelector('audio');
		if (target.closest('.z-audio-player__trigger')) return start(player);
		if (target.closest('.z-audio-player__button') && audio) {
			if (!audio.src && audio.dataset.src) return start(player);
			if (audio.paused) {
				wire(player);
				audio.play();
			} else audio.pause();
			return;
		}
		const rate = target.closest('.z-audio-player__playbackrate');
		if (rate && audio) {
			const next = RATES[(RATES.indexOf(audio.playbackRate) + 1) % RATES.length];
			audio.playbackRate = next;
			const text = `${String(next).replace('.', ',')}×`;
			rate.textContent = text;
			rate.setAttribute('aria-label', `Geschwindigkeit ${text}`);
			return;
		}
		const progress = target.closest('.z-audio-player__progress');
		if (progress && event instanceof MouseEvent) {
			const box = progress.getBoundingClientRect();
			seek(player, (event.clientX - box.left) / box.width);
		}
	});
	// Es spielt immer nur ein Player (wie zeit.de): Startet einer, pausieren die anderen. play
	// steigt nicht auf; in der Einfangphase hört das Dokument es trotzdem.
	document.addEventListener(
		'play',
		(event) => {
			const audio = event.target;
			if (!(audio instanceof HTMLMediaElement) || !audio.closest('.z-audio-player')) return;
			for (const other of document.querySelectorAll('.z-audio-player audio'))
				if (other !== audio && !(/** @type {HTMLMediaElement} */ (other).paused))
					/** @type {HTMLMediaElement} */ (other).pause();
		},
		true
	);
	document.addEventListener('keydown', (event) => {
		const target = event.target;
		if (!(target instanceof Element) || !target.matches('.z-audio-player__progress')) return;
		const player = /** @type {HTMLElement | null} */ (target.closest('.z-audio-player'));
		const audio = player?.querySelector('audio');
		if (!player || !audio?.duration) return;
		const step = /** @type {Record<string, number>} */ ({
			ArrowLeft: -10,
			ArrowDown: -10,
			ArrowRight: 10,
			ArrowUp: 10,
			PageDown: -60,
			PageUp: 60
		})[event.key];
		if (event.key === 'Home' || event.key === 'End') {
			event.preventDefault();
			return seek(player, event.key === 'Home' ? 0 : 1);
		}
		if (!step) return;
		event.preventDefault();
		seek(player, (audio.currentTime + step) / audio.duration);
	});
}

initAudioPlayer();
