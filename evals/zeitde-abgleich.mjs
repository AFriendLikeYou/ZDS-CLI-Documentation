// Maßvergleich gegen gespeicherte zeit.de-Seiten: misst dieselben Rollen (Aufmacher, Standard-Teaser,
// Bereichs-Überschrift, Rangliste) im Original und in einer Vorlage des Pakets und listet Abweichungen.
// Nichts wird von zeit.de abgerufen: CSS kommt aus dem lokalen Material, Skripte werden entfernt,
// jede fremde Adresse ist per Host-Regel gesperrt.
//
//   ZEITDE_MATERIAL=~/Downloads/zeit.de\ material node evals/zeitde-abgleich.mjs [vorlage] [seite.html]
//     [--allow-missing-css]
//
// Vorgabe: Vorlage ressort gegen „Politik - aktuelle Nachrichten und Reportagen | DIE ZEIT.html“.
// Eine unbekannte Vorlage oder Seite bricht mit Fehler ab (früher fiel sie still auf Politik zurück).
// Fehlt ein Stylesheet von zeit.web, das die gespeicherte Seite lädt, bricht das Skript ab und nennt
// Datei und Adresse zum Nachspeichern: Ohne das CSS misst es nur Scheinabweichungen. Mit
// --allow-missing-css misst es trotzdem (Ergebnis nicht belastbar).
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir, homedir } from 'node:os';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as api from '../src/core/api.js';
import { findChrome } from '../src/core/inspect.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MAT = process.env.ZEITDE_MATERIAL ?? join(homedir(), 'Downloads', 'zeit.de material');
// Erstes Argument: Name einer Vorlage oder Pfad einer fertigen Seite (etwa page.html eines Agenten).
const argv = process.argv.slice(2);
const allowMissingCss = argv.includes('--allow-missing-css');
const [templateName = 'ressort', pageArg] = argv.filter((a) => !a.startsWith('--'));
const agentFile = templateName.endsWith('.html') && existsSync(templateName) ? templateName : null;
const WIDTHS = [360, 768, 1000, 1280];
const FONTS = join(ROOT, 'site', 'static', 'fonts');

// Rollen: je Rolle der Selektor im Original und im Paket. Gemessen wird das erste Vorkommen.
// Übersichtsseiten (ressort u. a.) und Artikel haben je eigene Rollen.
const OVERVIEW_ROLES = {
	lead: { label: 'Aufmacher', zeit: '.zon-teaser--wide', zds: '.z-teaser--wide' },
	// Ohne Teaser, die redaktionell auf dem Handy ohne Bild stehen (--hidden-mobile).
	standard: {
		label: 'Standard-Teaser',
		zeit: '.zon-teaser--standard:not(:has(.zon-teaser__media--hidden-mobile))',
		zds: '.z-teaser--standard'
	},
	heading: {
		label: 'Bereichs-Überschrift',
		zeit: '.headed-meta:not(.headed-meta--dossier) .headed-meta__headline',
		zds: '.z-section__link .z-section__title, .z-section__title'
	},
	rankingHeading: { label: 'Ranglisten-Überschrift', zeit: '.kpi-area__title', zds: '#most-read' },
	ranked: { label: 'Rangliste', zeit: '.zon-teaser--kpi-accordion', zds: '.z-teaser--ranked' }
};
const ARTICLE_ROLES = {
	paragraph: { label: 'Absatz', zeit: '.article-page > .paragraph', zds: '.z-article__body > p' },
	subheading: {
		label: 'Zwischenüberschrift',
		zeit: '.article-page > .article__subheading',
		zds: '.z-article__body > h2'
	},
	date: { label: 'Datum', zeit: '.article-header .metadata', zds: '.z-article-header__metadata' },
	actions: {
		label: 'Aktionen',
		zeit: '.article-header .article-actions',
		zds: '.z-article-header__actions'
	},
	byline: {
		label: 'Autorzeile',
		zeit: '.article-header .byline',
		zds: '.z-article-header__byline'
	},
	summary: {
		label: 'Einleitung',
		zeit: '.article-header .summary',
		zds: '.z-article .z-article-header__summary'
	},
	title: { label: 'Titel', zeit: '.article-heading__title', zds: '.z-article-header__title' },
	topicbox: { label: 'Mehr zum Thema', zeit: '.topicbox', zds: '.z-topicbox' }
};
const NEWSLETTER_ROLES = {
	imageHeader: {
		label: 'Bildkopf-Titel',
		zeit: '.header-image__title',
		zds: '.z-image-header__title'
	},
	textBlock: { label: 'Textblock', zeit: '.markup', zds: '.z-text-block' },
	newsletter: {
		label: 'Newsletter-Eintrag',
		zeit: '.newsletter-signup--centerpage',
		zds: '.z-newsletter-signup'
	}
};
const HEADLINES_ROLES = {
	pageHeading: { label: 'Seitentitel', zeit: '.news-header-title', zds: '.z-page-header__title' },
	switcher: { label: 'Umschalter', zeit: '.buttongroup', zds: '.z-button-group' },
	news: { label: 'Meldung', zeit: '.zon-teaser--news', zds: '.z-teaser--news' }
};
const VIDEO_ROLES = {
	lead: { label: 'Aufmacher', zeit: '.zon-teaser--wide', zds: '.z-teaser--wide' },
	heading: {
		label: 'Bereichs-Überschrift',
		zeit: '.cp-area--headed-carousel .headed-meta__headline',
		zds: '.z-section--bleed .z-section__title'
	},
	carousel: {
		label: 'Karussell',
		zeit: '.zon-carousel__scroll-container',
		zds: '.z-carousel__scroll-container'
	},
	poster: {
		label: 'Poster-Folie',
		zeit: '.zon-carousel__slide',
		zds: '.z-carousel__scroll-container > *'
	}
};
const SERIES_ROLES = {
	podcastTitle: {
		label: 'Podcast-Titel',
		zeit: '.podcastheader__heading',
		zds: '.z-podcast-header__heading, .z-podcast-header h2'
	},
	episode: { label: 'Episode', zeit: '.zon-teaser--list-audio', zds: '.z-teaser--list' },
	host: { label: 'Moderation', zeit: '.zon-teaser--is-author', zds: '.z-teaser--is-author' },
	metadata: { label: 'Informationen', zeit: '.podcastmetadata', zds: '.z-podcast-metadata' }
};
const PODCASTS_ROLES = {
	pageTitle: { label: 'Seitentitel', zeit: '.header-image__title', zds: '.z-image-header__title' },
	lead: {
		label: 'Aufmacher',
		zeit: '.zon-teaser--poster.zon-teaser--is-lead',
		zds: '.z-teaser--poster.z-teaser--is-lead'
	},
	tiny: {
		label: 'Kleines Poster',
		zeit: '.zon-teaser--poster-tiny',
		zds: '.z-teaser--poster-tiny'
	},
	series: {
		label: 'Serien-Kachel',
		zeit: '.zon-teaser--is-podcast-series',
		zds: '.z-teaser--is-podcast-series'
	}
};
const EPISODE_ROLES = {
	player: { label: 'Player', zeit: '.podcast-player', zds: '.z-podcast-player' },
	playerTitle: {
		label: 'Player-Titel',
		zeit: '.podcast-player__title',
		zds: '.z-podcast-player__title'
	},
	paragraph: { label: 'Absatz', zeit: '.article-page > .paragraph', zds: '.z-article__body > p' },
	gallery: { label: 'Galerie', zeit: 'zon-carousel[variant=gallery]', zds: '.z-carousel--gallery' },
	bodyImage: {
		label: 'Bild im Text',
		zeit: '.article__media.article__item',
		zds: '.z-article__body > .z-article-image'
	},
	galleryImage: {
		label: 'Galerie-Bild',
		zeit: 'zon-carousel .gallery__media',
		zds: '.z-carousel .z-gallery-image'
	}
	// Kein Zähler: Die Steuerung der Galerie erzeugt zeit.de per Skript, die gespeicherte Seite hat sie nicht.
};
const ARCHIVE_ROLES = {
	title: { label: 'Seitentitel', zeit: '.centerpage-header__title', zds: '.z-page-header__title' },
	// Die Hülle .date-picker hat auf zeit.de keine Breite; gemessen wird der Knopf.
	datePicker: {
		label: 'Jahresauswahl',
		zeit: '.date-picker__selector',
		zds: '.z-date-picker__selector'
	},
	volume: { label: 'Ausgabe', zeit: '.teaser-volume-overview', zds: '.z-volume-overview__teaser' },
	volumeMedia: {
		label: 'Ausgabe-Bild',
		zeit: '.teaser-volume-overview__media',
		zds: '.z-volume-overview__media'
	},
	pager: { label: 'Seitenzahlen', zeit: '.area-pagination', zds: '.z-pager' }
};

// Je Seitenart: Vorlage, gespeicherte zeit.de-Seite und Rollen. Die erste Zeile gilt als Vorgabe.
const SEARCH_ROLES = {
	// Ohne Suchformular: Es ist bewusst aus Input, Button, Radio und Checkbox zusammengesetzt und sieht
	// anders aus als das ältere Formular von zeit.de (siehe search-form.md, Entscheidung 28.11.).
	counter: { label: 'Trefferzahl', zeit: '.search-counter__hits', zds: '.z-search-counter__hits' },
	hit: { label: 'Treffer', zeit: '.zon-teaser--list', zds: '.z-teaser--list' },
	pager: { label: 'Seitenzahlen', zeit: '.pager', zds: '.z-pager' }
};

const VOLUME_ROLES = {
	title: {
		label: 'Titel der Ausgabe',
		zeit: '.volume-hero__title',
		zds: '.z-volume-header__title'
	},
	hero: { label: 'Kopf der Ausgabe', zeit: '.volume-hero', zds: '.z-volume-header__hero' },
	heading: { label: 'Ressort-Überschrift', zeit: '.cp-area__headline', zds: '.z-section__title' },
	standard: { label: 'Standard-Teaser', zeit: '.zon-teaser--standard', zds: '.z-teaser--standard' },
	lead: { label: 'Aufmacher', zeit: '.zon-teaser--wide', zds: '.z-teaser--wide' }
};

// Autorenseite: Der erste Standard-Teaser („Meine wichtigsten Artikel“) hat live oft kein Bild, deshalb
// zählt der erste mit Bild. Die Bereichstitel sind live h4.author__subheadline, im Paket der Titel der Section.
const AUTHOR_ROLES = {
	nameHeading: { label: 'Name (h1)', zeit: '.author-header__name', zds: '.z-author-header__name' },
	header: { label: 'Autorenkopf', zeit: '.author-header', zds: '.z-author-header' },
	questionHeading: {
		label: 'Fragebogen-Frage',
		zeit: '.author-questions__title',
		zds: '.z-author-questions__title'
	},
	subheading: {
		label: 'Bereichs-Überschrift',
		zeit: '.author__subheadline',
		zds: '.z-section__title'
	},
	standard: {
		label: 'Standard-Teaser',
		zeit: '.zon-teaser--standard:has(.zon-teaser__media)',
		zds: '.z-teaser--standard:has(.z-teaser__media)'
	},
	pager: { label: 'Seitenzahlen', zeit: '.pager', zds: '.z-pager' }
};
// Serienseite: Kopf aus centerpage-header-rebrush.css (im Paket: centerpage-header).
const SERIES_PAGE_ROLES = {
	titleHeading: {
		label: 'Titel der Serie',
		zeit: '.centerpage-header-rebrush__title',
		zds: '.z-centerpage-header__title'
	},
	standard: { label: 'Standard-Teaser', zeit: '.zon-teaser--standard', zds: '.z-teaser--standard' }
};
const TOPIC_ROLES = {
	titleHeading: {
		label: 'Bildkopf-Titel',
		zeit: '.header-image__title',
		zds: '.z-image-header__title'
	},
	// Live umschließt .markup die aufklappbare Einleitung, im Paket steckt der Text Block in der Wrappable:
	// verglichen wird die Textspalte, nicht die Hülle.
	intro: {
		label: 'Einleitung',
		zeit: '.wrappable .markup__text',
		zds: '.z-wrappable .z-text-block__text'
	},
	introText: {
		label: 'Kernpunkt der Einleitung',
		zeit: '.wrappable li',
		zds: '.z-wrappable li'
	},
	standard: { label: 'Standard-Teaser', zeit: '.zon-teaser--standard', zds: '.z-teaser--standard' },
	lead: { label: 'Breiter Teaser', zeit: '.zon-teaser--wide', zds: '.z-teaser--wide' },
	pager: { label: 'Seitenzahlen', zeit: '.pager', zds: '.z-pager' },
	rankingHeading: {
		label: 'Ranglisten-Überschrift',
		zeit: '.kpi-area__title',
		zds: '.z-ranking-accordion__title'
	},
	ranked: { label: 'Rangliste', zeit: '.zon-teaser--kpi-accordion', zds: '.z-teaser--ranked' },
	news: { label: 'Meldung', zeit: '.zon-newsteaser', zds: '.z-news-teaser' }
};
// Autorenverzeichnis: Der Kopf ist live .centerpage-header. Im Paket heißt genau dieser Kopf page-header
// (page-header.css stammt aus .centerpage-header); centerpage-header des Pakets ist der Rebrush-Kopf der Serie.
const DIRECTORY_ROLES = {
	titleHeading: {
		label: 'Seitentitel',
		zeit: '.centerpage-header__title',
		zds: '.z-page-header__title'
	},
	alphabet: { label: 'Leiste A bis Z', zeit: '.alphabetpager', zds: '.z-alphabet-pager' },
	entry: { label: 'Eintrag', zeit: '.author-list__item', zds: '.z-author-list__item' },
	pager: { label: 'Seitenzahlen', zeit: '.pager', zds: '.z-pager' }
};
const FOLLOWING_ROLES = {
	heading: {
		label: 'Bereichs-Überschrift',
		zeit: '.headed-meta__headline',
		zds: '.z-section__title'
	},
	row: { label: 'Folgen-Zeile', zeit: '.zon-teaser--cell-follow', zds: '.z-teaser--cell-follow' },
	more: {
		label: 'Link zur ganzen Liste',
		zeit: '.headed-readmore a',
		zds: '.z-section .z-text-button'
	}
};
// Merkliste: Live ist der Titel eine h3 der Merklisten-Anwendung, im Paket der Titel im Page Header.
// Als Überschrift (Schlüssel auf -eading) zählt die Breite nicht: Die h3 ist live so breit wie die
// Fläche, der Page Header so breit wie die Inhaltsbreite; der Text steht in beiden mittig.
const BOOKMARKS_ROLES = {
	titleHeading: { label: 'Titel', zeit: '.cp-area > h3', zds: '.z-page-header__title' },
	chips: { label: 'Filterpillen', zeit: '.merkl-categories', zds: '.z-filter-chips' },
	standard: {
		label: 'Gemerkter Beitrag',
		zeit: '.zon-teaser--merkl.zon-teaser--standard:has(.zon-teaser__media)',
		zds: '.z-teaser--standard:has(.z-teaser__media)'
	},
	pager: { label: 'Seitenzahlen', zeit: '.pager', zds: '.z-pager' }
};
const FEED_ROLES = {
	heading: {
		label: 'Bereichs-Überschrift',
		zeit: '.headed-meta__headline',
		zds: '.z-section__title'
	},
	carousel: {
		label: 'Karussell',
		zeit: '.zon-carousel__scroll-container',
		zds: '.z-carousel__scroll-container'
	},
	poster: { label: 'Poster', zeit: '.zon-teaser--poster', zds: '.z-teaser--poster' },
	author: {
		label: 'Autor (Cell)',
		zeit: '.zon-teaser--cell.zon-teaser--is-author',
		zds: '.z-teaser--cell.z-teaser--is-author'
	},
	podcast: {
		label: 'Podcast-Kachel',
		zeit: '.zon-teaser--tile:not(.merkl-teaser--tile)',
		zds: '.z-teaser--tile.z-teaser--is-podcast-series'
	},
	series: {
		label: 'Serie (Cell)',
		zeit: '.zon-teaser--cell:not(.zon-teaser--is-author)',
		zds: '.z-teaser--cell:not(.z-teaser--is-author)'
	},
	more: {
		label: 'Inhalte verwalten',
		zeit: '.headed-readmore a',
		zds: '.z-section .z-text-button--large'
	}
};
// Startseite: je Bereichsart das erste Vorkommen. Werbung steht live zwischen den Bereichen, deshalb
// misst der Abstand nur, wo direkt ein Teaser folgt.
const HOMEPAGE_ROLES = {
	lead: { label: 'Aufmacher', zeit: '.zon-teaser--is-lead', zds: '.z-teaser--is-lead' },
	wide: {
		label: 'Breiter Teaser',
		zeit: '.cp-area--standard > .zon-teaser--wide',
		zds: '.z-teaser--wide:not(.z-teaser--is-lead)'
	},
	standard: {
		label: 'Standard-Teaser',
		zeit: '.cp-area--standard > .zon-teaser--standard:not(:has(.zon-teaser__media--hidden-mobile))',
		zds: '.z-section > .z-section__body > .z-teaser--wide + .z-teaser--standard'
	},
	heading: {
		label: 'Bereichs-Überschrift',
		zeit: '.cp-area--headed .headed-meta__headline',
		zds: '.z-section__link .z-section__title, .z-section__title'
	},
	rankingHeading: {
		label: 'Ranglisten-Überschrift',
		zeit: '.kpi-area__title',
		zds: '.z-ranking-accordion__title'
	},
	ranked: { label: 'Rangliste', zeit: '.zon-teaser--kpi-accordion', zds: '.z-teaser--ranked' },
	printbox: { label: 'Printbox', zeit: '.zon-teaser--printbox', zds: '.z-teaser--printbox' },
	poster: {
		label: 'Podcast-Poster',
		zeit: '.zon-teaser--poster-pictorial',
		zds: '.z-teaser--poster'
	},
	shop: { label: 'Shop-Teaser', zeit: '.teaser-shop', zds: '.z-shop-teaser' },
	news: { label: 'Meldung', zeit: '.zon-newsteaser', zds: '.z-news-teaser' },
	kiosk: { label: 'Kiosk-Heft', zeit: '.zon-printkiosk', zds: '.z-kiosk-item' }
};

const PAGES = [
	{
		template: 'ressort',
		page: 'Politik - aktuelle Nachrichten und Reportagen | DIE ZEIT.html',
		roles: OVERVIEW_ROLES
	},
	{ template: 'article', page: 'artikel.html', roles: ARTICLE_ROLES },
	{ template: 'newsletter', page: 'newsletter-seite.html', roles: NEWSLETTER_ROLES },
	{ template: 'headlines', page: 'schlagzeilen.html', roles: HEADLINES_ROLES },
	{ template: 'video', page: 'video-seite.html', roles: VIDEO_ROLES },
	{ template: 'podcast-series', page: 'podcast-übersichtsseite.html', roles: SERIES_ROLES },
	{ template: 'podcasts', page: 'podcasts.html', roles: PODCASTS_ROLES },
	{ template: 'podcast-episode', page: 'podcast-artikel.html', roles: EPISODE_ROLES },
	{
		template: 'volume',
		page: 'Ausgabe 51 : 2026 | Archiv | DIE ZEIT | DIE ZEIT.html',
		roles: VOLUME_ROLES
	},
	{ template: 'search', page: 'Suche | DIE ZEIT.html', roles: SEARCH_ROLES },
	{ template: 'archive', page: 'DIE ZEIT: Jahrgang 2026 | DIE ZEIT.html', roles: ARCHIVE_ROLES },
	{ template: 'author', page: 'autorenseite.html', roles: AUTHOR_ROLES },
	{ template: 'series', page: 'serienseite.html', roles: SERIES_PAGE_ROLES },
	// Themen- und Schwerpunktseite zeigen dieselbe Seite. Zu themenseite.html fehlten bis 30.11. base.css
	// und centerpage.css in der dort geladenen Fassung; schwerpunktseite.html lädt die vorhandenen.
	{ template: 'topic', page: 'schwerpunktseite.html', roles: TOPIC_ROLES },
	{ template: 'topic', page: 'themenseite.html', roles: TOPIC_ROLES },
	{ template: 'author-directory', page: 'autorein-übersichtsseite.html', roles: DIRECTORY_ROLES },
	{ template: 'following', page: 'verwalten-seite.html', roles: FOLLOWING_ROLES },
	{ template: 'bookmarks', page: 'Ihre Merkliste | DIE ZEIT.html', roles: BOOKMARKS_ROLES },
	{ template: 'feed', page: 'gefolgteinhalte-seite.html', roles: FEED_ROLES },
	{
		template: 'homepage',
		page: 'DIE ZEIT | Nachrichten, News, Hintergründe und Debatten.html',
		roles: HOMEPAGE_ROLES
	}
];
// Gilt für alle Seitenarten: Brotkrumen im Seitenfuß.
for (const { roles } of PAGES)
	roles.breadcrumbs = { label: 'Brotkrumen', zeit: '.breadcrumbs', zds: '.z-breadcrumbs' };
/** Abbruch mit Meldung auf stderr; Code 2 = falscher Aufruf, 3 = Material fehlt. */
const fail = (/** @type {string} */ message, code = 2) => {
	console.error(message);
	process.exit(code);
};
const knownPages = [...new Set(PAGES.map((p) => p.page))];
if (!agentFile && templateName.endsWith('.html')) fail(`Datei „${templateName}“ gibt es nicht.`);
if (!agentFile && !PAGES.some((p) => p.template === templateName))
	fail(
		`Vorlage „${templateName}“ hat keinen Abgleich. Gemessen werden: ${[...new Set(PAGES.map((p) => p.template))].join(', ')}.\n` +
			'Neue Vorlage: Eintrag in PAGES mit gespeicherter Seite und Rollen ergänzen.'
	);
if (pageArg && !existsSync(join(MAT, 'html', pageArg)))
	fail(
		`Seite „${pageArg}“ liegt nicht in ${join(MAT, 'html')}. Bekannt: ${knownPages.join(', ')}.`
	);
if (agentFile && !pageArg)
	console.error(
		`Hinweis: keine Seite angegeben, ${agentFile} wird gegen „${PAGES[0].page}“ gemessen.`
	);
const match = agentFile
	? (PAGES.find((p) => p.page === pageArg) ?? PAGES[0])
	: /** @type {(typeof PAGES)[number]} */ (PAGES.find((p) => p.template === templateName));
const page = pageArg ?? match.page;
const ROLES = (PAGES.find((p) => p.page === page && p.template === match.template) ?? match).roles;
if (pageArg && !PAGES.some((p) => p.page === pageArg))
	console.error(
		`Hinweis: Zu „${pageArg}“ gibt es keine eigenen Rollen, gemessen wird mit denen von ${match.template}.`
	);

// Stylesheets, die die gespeicherte Seite lädt und die im Material fehlen. Pflicht sind die von zeit.web
// (Grundlage, Übersichten, Teaser). Fehlende Stylesheets eingebetteter Grafiken (interactive.zeit.de,
// kickerticker) betreffen die gemessenen Rollen nicht und werden nur genannt; print.css zählt nicht.
const missingCss = (() => {
	const have = new Set(readdirSync(MAT).filter((f) => f.endsWith('.css')));
	const html = readFileSync(join(MAT, 'html', page), 'utf8');
	const missing = new Map();
	for (const tag of html.match(/<link\b[^>]*rel="stylesheet"[^>]*>/g) ?? []) {
		if (/media="print"/.test(tag)) continue;
		const href = /href="([^"]+)"/.exec(tag)?.[1] ?? '';
		const file = basename(href.split('?')[0]);
		if (file && !have.has(file)) missing.set(file, href);
	}
	return [...missing].map(([file, href]) => ({
		file,
		href,
		required: /\/zeit\.web\/css\//.test(href)
	}));
})();
if (missingCss.length) {
	const list = missingCss
		.map((m) => `  ${m.file}${m.required ? '' : ' (nur Einbettung)'}\n    ${m.href}`)
		.join('\n');
	const text = `Im Material fehlen Stylesheets, die „${page}“ lädt. Im Browser speichern und unter diesem Dateinamen nach ${MAT} legen:\n${list}`;
	const others = PAGES.filter((p) => p.template === match.template && p.page !== page);
	if (missingCss.some((m) => m.required) && !allowMissingCss)
		fail(
			`${text}\nOhne sie misst der Abgleich Scheinabweichungen. Trotzdem messen: --allow-missing-css.` +
				(others.length ? `\nIm Material messbar: ${others.map((p) => p.page).join(', ')}.` : ''),
			3
		);
	console.error(`Hinweis: ${text}`);
}

// Läuft im Browser: misst je Rolle Box, Bild, Kicker, Titel und den Abstand zum nächsten Teaser.
const probe = (
	side
) => `<script>(()=>{const run=()=>{const host=window.parent!==window?window.parent.document.body:document.body;try{
const roles=${JSON.stringify(Object.fromEntries(Object.entries(ROLES).map(([k, r]) => [k, r[side]])))};
const px=v=>Math.round(parseFloat(v)*10)/10, R=e=>e.getBoundingClientRect();
const pre=${JSON.stringify(side === 'zeit' ? 'zon-teaser' : 'z-teaser')};
const out={};
for(const [k,sel] of Object.entries(roles)){
 const el=document.querySelector(sel); if(!el){out[k]=null;continue}
 const b=R(el), m=el.querySelector('.'+pre+'__media'), kick=el.querySelector('.'+pre+'__kicker'), t=el.querySelector('.'+pre+'__title')||el;
 const cs=getComputedStyle(t);
 const isTeaser=n=>n&&n.matches('[class*="'+pre+'--"]');
 // Abstand an einem Vorkommen messen, auf das direkt ein Teaser folgt: Dazwischen kann auf zeit.de Werbung stehen.
 const gapEl=[...document.querySelectorAll(sel)].find(e=>isTeaser(e.nextElementSibling))||el; const next=isTeaser(gapEl.nextElementSibling)?gapEl.nextElementSibling:null;
 // Nicht dargestellt (display:none in einem Vorfahren, etwa ein Karussell, das erst sein Skript zeigt).
 if(!el.getClientRects().length){out[k]={hidden:true};continue}
 out[k]={x:Math.round(b.left),w:Math.round(b.width),
  mediaX:m?Math.round(R(m).left):null, mediaW:m?Math.round(R(m).width):null, mediaRatio:m&&R(m).height?Math.round(R(m).width/R(m).height*100)/100:null,
  kickerX:kick?Math.round(R(kick).left):null, titleX:Math.round(R(t).left), titleSize:px(cs.fontSize), titleLine:px(cs.lineHeight)||cs.lineHeight, align:cs.textAlign==='start'?'left':cs.textAlign,
  gapNext:next?Math.round(R(next).top-R(gapEl).bottom):null};
}
host.setAttribute('data-probe',JSON.stringify(out));
}catch(e){host.setAttribute('data-probe',JSON.stringify({error:String(e)}))}};
const go=()=>setTimeout(run,300);document.readyState==='complete'?go():addEventListener('load',go);})()</script>`;

function original() {
	const css = new Set(readdirSync(MAT).filter((f) => f.endsWith('.css')));
	let html = readFileSync(join(MAT, 'html', page), 'utf8');
	html = html.replace(/<link\b[^>]*rel="stylesheet"[^>]*>/g, (tag) => {
		const f = basename((/href="([^"]+)"/.exec(tag)?.[1] ?? '').split('?')[0]);
		return css.has(f) ? `<link rel="stylesheet" href="/mat/${f}">` : '';
	});
	// Skripte nur außerhalb von <style> entfernen: Die Startseite hat in einem CSS-Kommentar wörtlich
	// „<script“, ein schlichtes Ersetzen würde dort das schließende </style> mitnehmen.
	html = html
		.split(/(<style\b[\s\S]*?<\/style>)/i)
		.map((part) =>
			/^<style/i.test(part) ? part : part.replace(/<script\b[\s\S]*?<\/script>/g, '')
		)
		.join('');
	// Bilder lädt der Abgleich nicht (imagesEnabled=false). Ohne Bild nimmt Chrome das Format aus width und
	// height, zeigt aber statt dessen den Alt-Text, wenn es einen gibt: Dessen Kasten hat ein anderes Format
	// (Podcast-Cover 110 × 110 maß 147 × 88). Wie im Paket (Platzhalter mit alt="") ohne Alt-Text messen.
	html = html.replace(/<img\b[^>]*>/g, (tag) =>
		/\swidth="\d+"/.test(tag) && /\sheight="\d+"/.test(tag)
			? tag.replace(/\salt="[^"]*"/, ' alt=""')
			: tag
	);
	// Wie bei echten Besuchern mit JavaScript: zeit.de blendet ohne Skript manches aus (.no-js .date-picker).
	html = html.replace(/(<html\b[^>]*class="[^"]*)\bno-js\b/i, '$1js');
	// Vor dem letzten </body>: frühere Vorkommen können in Vorlagen oder iframe-Inhalten stehen.
	const end = html.toLowerCase().lastIndexOf('</body>');
	return `${html.slice(0, end)}${probe('zeit')}${html.slice(end)}`;
}

function ours() {
	const fonts = readFileSync(join(ROOT, 'site', 'src', 'app.css'), 'utf8')
		.match(/@font-face\s*\{[^}]*\}/g)
		.join('\n');
	if (agentFile) {
		// Stylesheets des Pakets auf dieses dist/ umbiegen, egal wie der Agent sie eingebunden hat.
		const raw = readFileSync(agentFile, 'utf8');
		// Eine Seite mit zeit.de-Klassen (etwa aus der Vergleichsgruppe ohne Paket) wird mit den
		// zeit.de-Namen gemessen; ihre Stylesheets kommen aus dem Material.
		const side =
			/class="[^"]*\bzon-teaser\b/.test(raw) && !/class="[^"]*\bz-teaser\b/.test(raw)
				? 'zeit'
				: 'zds';
		const html = raw
			.replace(/href="[^"]*?(tokens|zds|layout)\.css"/g, (_, name) => `href="/dist/${name}.css"`)
			.replace(
				/href="(?!\/dist\/|https?:)[^"]*?([\w.-]+\.css)"/g,
				(_, file) => `href="/mat/${file}"`
			);
		const end = html.toLowerCase().lastIndexOf('</body>');
		return end < 0 ? html + probe(side) : html.slice(0, end) + probe(side) + html.slice(end);
	}
	const body = api.template(templateName).html;
	return `<!doctype html><html lang="de"><head><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/dist/tokens.css"><link rel="stylesheet" href="/dist/zds.css"><style>${fonts}body{font-family:TabletGothic,system-ui,sans-serif}</style></head><body>${body}${probe('zds')}</body></html>`;
}

const fontFace = `<style>@font-face{font-family:TabletGothic;src:url(/fonts/TabletGothic-Regular.woff2) format('woff2')}@font-face{font-family:TabletGothic;src:url(/fonts/TabletGothic-Bold.woff2) format('woff2');font-weight:bold}</style>`;
const docs = { zeit: original().replace(/<head([^>]*)>/i, (m) => m + fontFace), zds: ours() };

const server = createServer((req, res) => {
	const p = decodeURIComponent((req.url ?? '/').split('?')[0]);
	const [, side, rest = ''] = /^\/(zeit|zds)(\/.*)?$/.exec(p) ?? [];
	if (side && (rest === '' || rest === '/'))
		return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(docs[side]);
	const frame = /^\/frame\/(zeit|zds)\/(\d+)$/.exec(p);
	if (frame)
		return res
			.writeHead(200, { 'content-type': 'text/html' })
			.end(
				`<body style="margin:0"><iframe src="/${frame[1]}/" style="width:${frame[2]}px;height:3000px;border:0"></iframe>`
			);
	const file = p.startsWith('/mat/')
		? join(MAT, basename(p)) // auch Weiterverweise per @import (etwa assets/Element-….css)
		: p.startsWith('/dist/')
			? join(ROOT, p)
			: p.startsWith('/fonts/')
				? // Schriften nach Dateiname: zeit.de-CSS verweist auf fonts/franziska/…, die Website auf /fonts/….
					join(FONTS, basename(p))
				: null;
	if (!file || !existsSync(file)) return res.writeHead(404).end();
	const type =
		{ '.css': 'text/css', '.woff2': 'font/woff2' }[extname(file)] ?? 'application/octet-stream';
	res.writeHead(200, { 'content-type': type }).end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', () => r(null)));
// @ts-ignore
const base = `http://127.0.0.1:${server.address().port}`;
const chrome = findChrome();

/** @param {string[]} args */
const dump = (args) =>
	new Promise((resolve) => {
		let out = '';
		// Eigenes Profil je Aufruf (zwei Läufe stören sich sonst), danach wieder löschen: Ohne das
		// sammelten sich tausende Profile im Temp-Ordner und füllten die Platte.
		const profile = mkdtempSync(join(tmpdir(), 'zds-abgleich-'));
		const c = spawn(chrome, [
			'--headless=new',
			'--hide-scrollbars',
			`--user-data-dir=${profile}`,
			'--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1',
			'--blink-settings=imagesEnabled=false',
			'--virtual-time-budget=4000',
			'--dump-dom',
			...args
		]);
		c.stdout.on('data', (d) => (out += d));
		c.on('exit', () => {
			rmSync(profile, { recursive: true, force: true });
			resolve(out);
		});
	});

/** @param {'zeit'|'zds'} side @param {number} width */
async function measure(side, width) {
	const narrow = width < 500;
	const dom = /** @type {string} */ (
		await dump([
			`--window-size=${narrow ? 500 : width},3000`,
			narrow ? `${base}/frame/${side}/${width}` : `${base}/${side}/`
		])
	);
	const raw = /data-probe="([^"]*)"/.exec(dom)?.[1];
	const result = raw ? JSON.parse(raw.replace(/&quot;/g, '"').replace(/&amp;/g, '&')) : null;
	if (!result || result.error)
		console.error(`${side} ${width} px: ${result?.error ?? 'keine Messung'}`);
	return result;
}

// Werte, die gleich sein sollen. Lage wird relativ zur Bildkante verglichen, damit ein anderer
// Seitenkopf oder eine fehlende Navigation nicht als Abweichung zählt.
const FIELDS = [
	// Lage links nur im Artikel: Dort stehen Text und Seite gleich mittig; auf Übersichtsseiten
	// verschiebt ein anderer Seitenkopf nichts seitlich, die Lage zur Bildkante genügt.
	...(ROLES === ARTICLE_ROLES ? [['x', 'Lage links']] : []),
	['w', 'Breite'],
	['mediaW', 'Bildbreite'],
	['mediaRatio', 'Bildformat'],
	['kickerOffset', 'Kicker zur Bildkante'],
	['titleOffset', 'Titel zur Bildkante'],
	['titleSize', 'Titel px'],
	['titleLine', 'Zeilenhöhe'],
	['align', 'Ausrichtung'],
	['gapNext', 'Abstand zum nächsten']
];
/** @param {any} m */
const derive = (m) =>
	m && {
		...m,
		kickerOffset: m.kickerX != null && m.mediaX != null ? m.kickerX - m.mediaX : null,
		titleOffset: m.mediaX != null ? m.titleX - m.mediaX : m.titleX - m.x
	};

let diffs = 0;
const rows = [];
/** Rollen, die live nicht dargestellt sind, mit den Breiten: nicht vergleichbar, nur Hinweis. */
const hiddenLive = new Map();
for (const width of WIDTHS) {
	const [z, d] = await Promise.all([measure('zeit', width), measure('zds', width)]);
	for (const [key, role] of Object.entries(ROLES)) {
		const a = derive(z?.[key]);
		const b = derive(d?.[key]);
		if (!a && !b) continue; // fehlt auf beiden Seiten: kein Unterschied
		// Live im Markup, aber nicht dargestellt (die Seite wird ohne Skripte gemessen, manches zeigt
		// zeit.de erst per Skript): Es gibt nichts zu vergleichen, die Rolle wird nur genannt.
		if (a?.hidden) {
			hiddenLive.set(role.label, [...(hiddenLive.get(role.label) ?? []), width]);
			continue;
		}
		if (b?.hidden) {
			diffs++;
			rows.push([width, role.label, 'Vorkommen', 'da', 'nicht dargestellt']);
			continue;
		}
		if (!a || !b) {
			// Ein Teil, das nur auf einer Seite vorkommt, ist eine Abweichung (etwa vergessene Brotkrumen).
			diffs++;
			rows.push([width, role.label, 'Vorkommen', a ? 'da' : 'fehlt', b ? 'da' : 'fehlt']);
			continue;
		}
		for (const [f, label] of FIELDS) {
			if (a[f] == null || b[f] == null) continue; // nur Werte vergleichen, die beide Seiten haben
			// Mittiger Text: Die Lage von Kicker und Titel hängt von der Textlänge ab, nicht vom Layout.
			if (/Offset$/.test(f) && a.align === 'center' && b.align === 'center') continue;
			// Überschriften sind so breit wie ihr Text; bei Teasern mit Bild zählt die Bildbreite, nicht der Rahmen.
			if (f === 'w' && (key.endsWith('eading') || (a.mediaW != null && b.mediaW != null))) continue;
			if (f === 'gapNext' && (a[f] < 0 || b[f] < 0)) continue; // Nachbar daneben, nicht darunter
			const tolerance = f === 'mediaRatio' ? 0.02 : 1;
			const same =
				typeof a[f] === 'number' && typeof b[f] === 'number'
					? Math.abs(a[f] - b[f]) <= tolerance
					: a[f] === b[f];
			if (!same) {
				diffs++;
				rows.push([width, role.label, label, a[f], b[f]]);
			}
		}
	}
}
server.close();

console.log(
	`Abgleich: ${agentFile ? `Datei ${agentFile}` : `Vorlage ${templateName}`} gegen „${page}“ bei ${WIDTHS.join(', ')} px\n`
);
if (!rows.length) console.log('Keine Abweichung.');
else {
	console.log(['Breite', 'Rolle', 'Wert', 'zeit.de', 'Paket'].join('\t'));
	for (const r of rows) console.log(r.join('\t'));
}
for (const [label, widths] of hiddenLive)
	console.log(
		`\nHinweis: ${label} ist auf zeit.de ohne Skript nicht dargestellt (bei ${widths.join(', ')} px), nicht verglichen.`
	);
console.log(`\n${diffs} Abweichungen.`);
