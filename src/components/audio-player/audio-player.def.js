// @ts-check
// Ruhezustand nach gespeicherten Seiten von zeit.de (28.11.2026): <audio> und ein Abspielknopf
// (z-audio-button) mit Icon und Dauer. Die Bedienung beim Abspielen baut das Skript; ihr Markup ist
// aus den Klassen des CSS abgeleitet, das Original-Skript lag nicht vor.

/** Play und Pause sind Flächen-Icons, Neustart (reload) ein Linien-Icon und braucht z-icon-stroke. */
const icon = (/** @type {string} */ name, /** @type {string} */ extra = '') =>
	`<svg class="svg-symbol z-icon${name === 'reload' ? ' z-icon-stroke' : ''} z-audio-player__icon z-audio-player__icon--${extra || name}" aria-hidden="true"><use href="#svg-${name}"></use></svg>`;

const TRIGGER = '{trigger}';
const PILL = `\t<button type="button" class="z-audio-player__trigger z-audio-button" aria-label="{label}">${icon('play')}<span class="z-audio-player__duration">{duration}</span></button>\n`;
/** Kompakt (zeit.de am Listen-Teaser): Text Button mit Kopfhörern, die Dauer nur im Namen. */
const COMPACT = `\t<button type="button" class="z-audio-player__trigger z-text-button" aria-label="{label} ({duration})" data-duration="{duration}"><svg class="svg-symbol z-icon z-audio-player__trigger-icon" aria-hidden="true"><use href="#svg-audio"></use></svg></button>\n`;

/** Bedienung beim Abspielen: Knopf (Wiedergabe/Pausieren), Fortschritt, Restzeit, Geschwindigkeit. */
const controls = (/** @type {string} */ buttonLabel, /** @type {string} */ progress) =>
	[
		'\t<div class="z-audio-player__controls">',
		`\t\t<button type="button" class="z-audio-player__button" aria-label="${buttonLabel}">${icon('play')}${icon('pause')}${icon('reload', 'replay')}</button>`,
		`\t\t<div class="z-audio-player__progress" role="slider" tabindex="0" aria-label="Fortschritt" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}" aria-valuetext="${progress === '100' ? '3:12 von 3:12' : '1:07 von 3:12'}"><div class="z-audio-player__progress-bar" style="width: ${progress}%"></div></div>`,
		'\t\t<span class="z-audio-player__timestamp">-3:12</span>',
		'\t\t<button type="button" class="z-audio-player__playbackrate" aria-label="Geschwindigkeit 1×">1×</button>',
		'\t</div>',
		''
	].join('\n');

/** @type {import('../../core/types.js').ComponentDef} */
export default {
	slug: 'audio-player',
	name: 'Audio Player',
	category: 'Medien',
	level: 'molecule',
	root: 'z-audio-player',
	extraClasses: [
		'z-audio-player--condensed',
		'z-audio-player--large',
		'z-audio-player__audio',
		'z-audio-player__trigger',
		'z-audio-button',
		'z-audio-player__trigger-icon',
		'z-text-button',
		'z-audio-player__icon',
		'z-audio-player__icon--play',
		'z-audio-player__icon--pause',
		'z-audio-player__icon--replay',
		'z-audio-player__duration',
		'z-audio-player__controls',
		'z-audio-player__button',
		'z-audio-player__progress',
		'z-audio-player__progress-bar',
		'z-audio-player__timestamp',
		'z-audio-player__playbackrate'
	],
	files: { css: 'audio-player.css', js: 'audio-player.js' },
	template: [
		'<div class="z-audio-player{classes}" data-audio-type="{type}"{stateAttr}>',
		'\t<audio class="z-audio-player__audio" data-src="{src}" controls preload="none">Ihr Browser kann diese Audiodatei nicht abspielen.</audio>',
		'{body}</div>'
	].join('\n'),
	props: {
		size: {
			type: 'enum',
			default: 'default',
			description:
				'Normal (default): Knopf mit Icon und Dauer, auf Teasern und im Artikelkopf. Kompakt (condensed): Text Button mit Kopfhörern, die Dauer steckt nur im Namen (Vorlesen am Listen-Teaser, wie in der Suche auf zeit.de). Groß (large): dunkler Knopf im Podcast-Player.',
			options: {
				default: { label: 'Normal', vars: { trigger: PILL } },
				condensed: {
					label: 'Kompakt',
					class: 'z-audio-player--condensed',
					vars: { trigger: COMPACT }
				},
				large: { label: 'Groß', class: 'z-audio-player--large', vars: { trigger: PILL } }
			}
		},
		state: {
			type: 'enum',
			default: 'idle',
			description:
				'Zustand: Ruhe (idle, nur der Knopf), Spielt (playing), Pause (paused), Ende (ended, Neustart-Icon). Im Produkt setzt ihn das Skript; gerendert nur für Vorschau und Doku.',
			options: {
				idle: { label: 'Ruhe', vars: { stateAttr: '', body: TRIGGER } },
				playing: {
					label: 'Spielt',
					vars: { stateAttr: ' data-state="playing"', body: controls('Pausieren', '35') }
				},
				paused: {
					label: 'Pause',
					vars: { stateAttr: ' data-state="paused"', body: controls('Wiedergabe', '35') }
				},
				ended: {
					label: 'Ende',
					vars: { stateAttr: ' data-state="ended"', body: controls('Wiedergabe', '100') }
				}
			}
		},
		type: {
			type: 'enum',
			default: 'tts',
			description:
				'Art des Audios: vorgelesener Artikel (tts), Podcast-Folge (podcast) oder Hörfassung für Abonnenten (premium). Steht als data-audio-type am Player.',
			options: {
				tts: { label: 'Vorlesen', vars: { type: 'tts' } },
				podcast: { label: 'Podcast', vars: { type: 'podcast' } },
				premium: { label: 'Premium', vars: { type: 'premium' } }
			}
		},
		duration: {
			type: 'text',
			example: true,
			default: '5 Min.',
			description: 'Dauer auf dem Knopf, gerundet wie auf zeit.de („5 Min.“).'
		},
		label: {
			type: 'text',
			default: 'Wiedergabe',
			description:
				'Name des Knopfs für Screenreader; die Dauer steht sichtbar daneben. Besser mit Inhalt: „Artikel vorlesen“, „Folge abspielen“.'
		},
		src: {
			type: 'text',
			default: 'https://media-delivery.zeit.de/beispiel.mp3',
			description: 'Adresse der MP3-Datei; das Skript lädt sie erst beim ersten Abspielen.'
		}
	},
	states: {
		default: { label: 'Ruhe', implemented: true },
		playing: { label: 'Spielt', implemented: true, values: { state: 'playing' } },
		paused: { label: 'Pause', implemented: true, values: { state: 'paused' } },
		hover: {
			label: 'Hover',
			implemented: true,
			force: [':hover'],
			target: 'z-audio-button'
		}
	},
	rules: [
		{
			id: 'audio-player/name',
			fix: 'aria-label am Knopf setzen, etwa „Artikel vorlesen“ oder „Folge abspielen“.',
			level: 'error',
			text: 'Der Abspielknopf hat einen Namen (aria-label); Icon und Dauer allein sagen nicht, was abgespielt wird.',
			check: ({ byClass, line }) =>
				byClass('z-audio-button')
					.filter((el) => !el.getAttribute('aria-label'))
					.map((el) => ({
						rule: 'audio-player/name',
						level: /** @type {const} */ ('error'),
						line: line(el),
						message: 'Abspielknopf ohne aria-label.',
						suggestion:
							'aria-label am Knopf setzen, etwa „Artikel vorlesen“ oder „Folge abspielen“.'
					}))
		}
	],
	behavior: {
		entries: [
			{
				trigger: 'Klick auf den Abspielknopf .z-audio-player__trigger',
				effect:
					'Quelle aus data-src, der Knopf wird durch die Bedienung .z-audio-player__controls ersetzt, data-state="loading", Wiedergabe startet',
				source: 'beides'
			},
			{
				trigger: 'Klick auf den Abspielknopf',
				effect: 'Fokus auf .z-audio-player__button (zeit.de nur, wenn der Abspielknopf ihn hatte)',
				source: 'beides'
			},
			{
				trigger: 'Klick auf .z-audio-player__button',
				effect: 'Wiedergabe oder Pause',
				source: 'beides'
			},
			{
				trigger: 'Audio spielt, pausiert oder endet',
				effect:
					'data-state="playing", "paused" oder "ended" an der Wurzel; aria-label des Knopfs "Pausieren" bzw. "Wiedergabe"',
				source: 'beides'
			},
			{
				trigger: 'Zeit läuft (timeupdate)',
				effect:
					'Breite von .z-audio-player__progress-bar und Restzeit „-m:ss“ in .z-audio-player__timestamp',
				source: 'beides'
			},
			{
				trigger: 'Zeit läuft (timeupdate)',
				effect:
					'Fortschritt (role="slider") bekommt aria-valuenow in Prozent und aria-valuetext „1:23 von 4:05“',
				source: 'paket'
			},
			{
				trigger: 'Klick auf den Fortschritt',
				effect: 'springt an diese Stelle',
				source: 'beides'
			},
			{
				trigger: 'Pfeiltasten auf dem Fortschritt',
				effect: '10 Sekunden zurück (links, runter) oder vor (rechts, hoch)',
				source: 'paket',
				keys: ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp']
			},
			{
				trigger: 'Bild auf, Bild ab auf dem Fortschritt',
				effect: '60 Sekunden vor bzw. zurück',
				source: 'paket',
				keys: ['PageUp', 'PageDown']
			},
			{
				trigger: 'Pos1, Ende auf dem Fortschritt',
				effect: 'an den Anfang bzw. ans Ende',
				source: 'paket',
				keys: ['Home', 'End']
			},
			{
				trigger: 'Klick auf .z-audio-player__playbackrate',
				effect:
					'Tempo 1× → 1,25× → 1,5× → 2× → 0,75×, Text und aria-label „Geschwindigkeit …“ folgen',
				source: 'paket'
			},
			{
				trigger: 'Tempo im Auswahlmenü geändert',
				effect: 'gilt für alle Player und wird in localStorage (audioPlaybackRate) gespeichert',
				source: 'zeit.de'
			},
			{
				trigger: 'Fortschritt mit dem Zeiger ziehen',
				effect: 'pausiert beim Drücken, springt beim Loslassen und spielt weiter',
				source: 'zeit.de'
			},
			{
				trigger: 'Ein zweiter Player startet',
				effect: 'der erste pausiert, es spielt immer nur einer',
				source: 'beides'
			}
		],
		notHandled: [
			'keine Ansage von Zeit oder Zustand über aria-live',
			'keine Media Session (Steuerung über Sperrbildschirm)'
		]
	},
	related: ['teaser', 'article-header', 'text-button'],
	anatomy: {
		parts: [
			{
				selector: '.z-audio-button',
				label: 'Abspielknopf',
				text: 'Pille in background-10 mit Play-Icon und Dauer; im Podcast-Player dunkel (Groß).',
				properties: ['background-color', 'border-radius', 'padding', 'gap']
			}
		]
	},
	provenance: {
		source:
			'zeit.de-Stylesheets (audioplayer.css, base.css .z-audio-button) und gespeicherte Seiten, alles vom 2026-11-28; Bedienung beim Abspielen aus dem CSS abgeleitet'
	}
};
