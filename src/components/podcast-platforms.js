// @ts-check
// Plattform-Links eines Podcasts, geteilt von podcast-metadata, popover (menu=podcastFeed) und
// podcast-player. zeit.de zeigt auf allen gespeicherten Podcast-Seiten dieselben vier: Spotify, Apple
// Podcasts, Deezer und den RSS-Feed. Die Vorgabe sind die Adressen von „Alles gesagt?“ (Podcast-Artikel
// und Übersichtsseite, 28.11.2026); sie sind Beispiele (exampleTexts), check meldet sie auf fertigen Seiten.
import { listEntries } from '../core/instantiate.js';

/** Name und Adresse je Plattform, wie auf zeit.de. */
export const PLATFORM_SAMPLE = [
	['Spotify', 'https://open.spotify.com/show/6YMJMAh8zJcCwHwe5kSmjT'],
	['Apple Podcasts', 'https://podcasts.apple.com/podcast/id1374777021'],
	['Deezer', 'https://www.deezer.com/us/show/56975'],
	['RSS-Feed', 'https://www.zeit.de/podcasts/alles-gesagt/rss-podcatcher']
];

/** Die Beispieladressen, für exampleTexts. */
export const PLATFORM_EXAMPLE_HREFS = PLATFORM_SAMPLE.map(([, href]) => href);

/** Icons der Plattformen im Sprite; eine andere Plattform bekommt das Link-Icon. */
const ICONS = [
	[/spotify/i, 'podcast-spotify'],
	[/apple|itunes/i, 'podcast-itunes'],
	[/deezer/i, 'podcast-deezer']
];

/** Zeichen für HTML kodieren und Klammern schützen, damit instantiate darin nichts mehr füllt. */
const text = (/** @type {string} */ s) =>
	s
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('"', '&quot;')
		.replaceAll('{', '&#123;')
		.replaceAll('}', '&#125;');

/**
 * Einträge aus der Liste: Name, Adresse, Icon (oder null: keine bekannte Plattform), RSS ja/nein.
 * Nur echte Ziele (http(s), Pfade); andere Einträge fallen weg.
 * @param {unknown} list
 */
export function platformEntries(list) {
	return listEntries(list ?? '')
		.filter(([name, href]) => name && /^(https?:\/\/|\/)/.test(href ?? ''))
		.map(([name, href]) => ({
			name: text(name),
			href: text(href ?? ''),
			icon: ICONS.find(([re]) => /** @type {RegExp} */ (re).test(name))?.[1] ?? null,
			rss: /rss|feed/i.test(name)
		}));
}

/** Beschreibung der Eigenschaft platformLinks, gleich in allen drei Bausteinen. */
export const PLATFORM_LINKS_DESCRIPTION =
	'Plattformen des Podcasts als Liste aus Name und Adresse ([["Spotify", "https://…"], …] oder „Spotify|https://…; RSS-Feed|https://…“), zeit.de zeigt Spotify, Apple Podcasts, Deezer und RSS-Feed. Die ersten drei bekommen ihr Logo, „RSS“ im Namen wird „Podcast als RSS-Feed“, andere Namen ein Link-Icon. Vorgabe: die Adressen von „Alles gesagt?“, ersetzen.';

/** Eigenschaft platformLinks. @returns {import('../core/types.js').TextProp} */
export const platformLinksProp = () => ({
	type: 'text',
	list: ['Name', 'Adresse'],
	default: PLATFORM_SAMPLE.map(([name, href]) => `${name}|${href}`).join('; '),
	description: PLATFORM_LINKS_DESCRIPTION
});
