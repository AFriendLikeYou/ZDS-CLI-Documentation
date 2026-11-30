// @ts-check
/**
 * Layout-Rezepte: wiederkehrende Aufgaben (Formular, Liste mit Filter, Übersicht …) mit ihren Stellen,
 * Grenzen und dem Warum. Keine eigene Ebene neben Komponenten und Vorlagen: Jedes Rezept nennt die
 * Vorlagen, für die es gilt, und kommt mit deren Steckbrief zu zds build und zds template. Passt keine
 * Vorlage, wählt build das Rezept über die Schlüsselwörter.
 *
 * Abgeleitet aus den an zeit.de gemessenen Vorlagen und „Seiten bauen“; Muster nach Material
 * (Grundlayouts mit Handy-Verhalten), Polaris (Spalten mit Bedeutung, Zustände) und SmartHR
 * (Muster-Anleitungen für Agenten). Handy je Stelle mit den sechs Wörtern aus „Seiten bauen“:
 * stapeln, wischen, randlos, einklappen, tauschen, verkleinern.
 *
 * Prüfungen: `checks` nennt Regeln aus zds check, die das Rezept tragen. Fehlt eine Regel noch,
 * steht der Satz trotzdem in `slots` oder `never`.
 */

/**
 * @typedef {object} RecipeSlot
 * @property {string} name  Stelle, in der Reihenfolge des Markups (= Handy = Tastatur)
 * @property {string} use  Baustein, Block oder Behälter
 * @property {string} [rule]  wie die Stelle gefüllt wird
 * @property {string} [mobile]  stapeln | wischen | randlos | einklappen | tauschen | verkleinern
 * @property {boolean} [optional]
 */
/**
 * @typedef {object} Recipe
 * @property {string} name
 * @property {string} title
 * @property {'ready' | 'draft'} status  draft: Muster ohne zeit.de-Vorbild oder mit fehlenden Bausteinen, nur nach Rückfrage
 * @property {string} [source]  woher das Muster stammt, wenn nicht aus einer gemessenen Vorlage
 * @property {string[]} templates  Vorlagen, für die das Rezept gilt
 * @property {string[]} keywords  für build, wenn keine Vorlage passt
 * @property {string} when
 * @property {string} [notWhen]
 * @property {RecipeSlot[]} slots
 * @property {Record<string, string>} [states]  leer, Fehler, danach …
 * @property {string[]} [never]
 * @property {string[]} checks
 * @property {string} why
 */

/** @type {Recipe[]} */
export const RECIPES = [
	{
		name: 'form',
		title: 'Formular',
		status: 'ready',
		templates: ['subscription-order', 'order-form', 'newsletter-form'],
		keywords: [
			'formular',
			'bestellen',
			'anmelden',
			'kontakt',
			'leserbrief',
			'eingabe',
			'absenden',
			'registrieren'
		],
		when: 'Eingaben sammeln und abschicken: Bestellung, Anmeldung, Kontakt, Leserbrief.',
		notWhen:
			'Suchen mit Treffern → Rezept list-with-filter. Schalter, die sofort wirken → Rezept settings.',
		slots: [
			{
				name: 'Einleitung',
				use: 'page-header',
				rule: 'ein Satz, was passiert; höchstens ein notice-box darunter',
				mobile: 'verkleinern'
			},
			{
				name: 'Gruppen',
				use: 'section je Gruppe, darin stack gap=medium',
				rule: 'Felder untereinander in voller Breite, Beschriftung über dem Feld. Alle Felder und die Aktion stehen in einem <form>: im Bauplan als rohe Zeilen "<form action=…>" vor dem ersten und "</form>" nach dem letzten Baustein in children',
				mobile: 'stapeln'
			},
			{
				name: 'Paare',
				use: 'grid columns=halves',
				rule: 'nur zwei Felder, die zusammen eine Angabe bilden (PLZ und Ort, Vor- und Nachname, von und bis)',
				mobile: 'stapeln',
				optional: true
			},
			{
				name: 'Kurze Werte',
				use: 'grid columns=auto-narrow',
				rule: 'Jahr, Menge, Datum',
				optional: true
			},
			{
				name: 'Auswahl',
				use: 'fieldset mit legend, darin radio oder checkbox',
				rule: 'kurze legend, Erklärung in den Hinweis des Felds',
				optional: true
			},
			{
				name: 'Aktion',
				use: 'block action-row',
				rule: 'am Ende des Formulars: genau ein button variant=primary, Abbrechen als text-button',
				mobile: 'stapeln'
			}
		],
		states: {
			fehler:
				'errorText direkt am Feld (input errorText), Pflichtfelder mit required; Absenden-Knopf nie sperren',
			danach: 'Bestätigung als eigener Abschnitt oder toast-message, kein Modal'
		},
		never: [
			'drei oder mehr Freitext-Felder in einer Reihe',
			'eigene Breite für Felder per CSS',
			'Platzhalter als einzige Beschriftung',
			'Aktion über den Feldern'
		],
		checks: [
			'grid/form-fields',
			'button/one-primary',
			'button/action-last',
			'button/submit-disabled',
			'input/label',
			'zds/legend-hint'
		],
		why: 'Einspaltig übersieht man keine Felder und füllt in der richtigen Reihenfolge aus; die Aktion steht dort, wo man fertig ist.'
	},
	{
		name: 'settings',
		title: 'Einstellungen',
		status: 'ready',
		templates: ['account-settings', 'settings-list'],
		keywords: [
			'einstellungen',
			'konto',
			'verwalten',
			'präferenzen',
			'benachrichtigungen',
			'abmelden',
			'profil'
		],
		when: 'Vorhandenes ändern: Konto, Benachrichtigungen, Newsletter verwalten.',
		notWhen: 'Etwas Neues abschicken → Rezept form.',
		slots: [
			{ name: 'Kopf', use: 'page-header', mobile: 'verkleinern' },
			{
				name: 'Hinweis',
				use: 'notice-box in einer section headed=false',
				rule: 'nur ein Hinweis, direkt unter dem Kopf',
				optional: true
			},
			{
				name: 'Schalter',
				use: 'section je Gruppe, darin stack mit toggle',
				rule: 'wirken sofort, kein Speichern-Knopf',
				mobile: 'stapeln'
			},
			{
				name: 'Angaben',
				use: 'section mit input',
				rule: 'Felder mit eigenem Speichern (button primary) am Ende der Section',
				optional: true
			},
			{
				name: 'Gefährliches',
				use: 'block confirm-delete in der letzten section',
				rule: 'Löschen oder Kündigen ganz unten, mit Nachfrage im Modal',
				optional: true
			}
		],
		states: {
			gespeichert: 'toast-message oder Status neben dem Knopf, kein Modal',
			fehler: 'errorText am Feld'
		},
		never: [
			'Speichern-Knopf für Schalter',
			'Löschen oben oder ohne Nachfrage',
			'Reiter statt Abschnitten (gibt es nicht: Lücke)'
		],
		checks: [
			'toggle/label',
			'toggle/no-save',
			'button/one-primary',
			'modal/title',
			'page/one-surface'
		],
		why: 'Was sofort wirkt, braucht keinen Knopf; was sich nicht zurücknehmen lässt, steht zuletzt und fragt nach.'
	},
	{
		name: 'list-with-filter',
		title: 'Liste mit Filter',
		status: 'ready',
		templates: ['search', 'archive', 'empty-state'],
		keywords: ['suche', 'suchen', 'archiv', 'treffer', 'filter', 'ergebnisse', 'durchsuchen'],
		when: 'Viele gleiche Einträge, die man sucht oder eingrenzt: Suche, Archiv, alle Folgen.',
		slots: [
			{
				name: 'Kopf',
				use: 'page-header, darin oder direkt darunter search-form',
				mobile: 'verkleinern'
			},
			{
				name: 'Filter',
				use: 'search-form layout=open; Zeitraum in Jahren mit period=years, eigene Gruppe mit groupLabel und groupItems (z. B. Ressort: Politik; Wirtschaft)',
				rule: 'direkt unter dem Suchfeld, alles in einem search-form; keine Felder von Hand dazwischen',
				mobile: 'stapeln'
			},
			{ name: 'Zahl', use: 'search-counter', rule: 'einmal, über den Treffern' },
			{
				name: 'Treffer',
				use: 'teaser layout=list direkt im Abschnitt',
				rule: 'ohne grid, stack oder Box je Eintrag',
				mobile: 'stapeln'
			},
			{ name: 'Blättern', use: 'pager in einer section headed=false', rule: 'ganz am Ende' }
		],
		states: {
			leer: 'block empty-state an der Stelle der Treffer (zds_template empty-state); search-counter zeigt 0, kein Blättern',
			laden: 'Treffer bleiben stehen, bis die neuen da sind'
		},
		never: [
			'Filterspalte neben den Treffern (grid narrow-wide)',
			'Treffer als Kacheln',
			'Blättern über den Treffern'
		],
		checks: [
			'stack/no-teasers',
			'grid/no-standard-teaser',
			'search-form/legend',
			'search-form/filter-place',
			'search-counter/one-marked',
			'pager/current'
		],
		why: 'Auf dem Handy stünde eine Filterspalte über oder unter den Treffern; also gleich darunter. Gleiche Einträge liest man als Liste schneller als als Raster.'
	},
	{
		name: 'overview',
		title: 'Übersicht mit Aufmacher',
		status: 'ready',
		templates: ['ressort'],
		keywords: [
			'ressort',
			'thema',
			'themenseite',
			'übersicht',
			'startseite',
			'dossier',
			'schwerpunkt'
		],
		when: 'Redaktionelle Auswahl: Ressort, Thema, Schwerpunkt.',
		notWhen:
			'Eine Reihe gleichrangiger Beiträge ohne Bereiche (Serie, Kolumne) → Rezept collection.',
		slots: [
			{
				name: 'Einleitung',
				use: 'page-header titleSize=large mit kicker („Schwerpunkt“, „Thema“) und introText',
				rule: 'nur bei Thema und Schwerpunkt, nicht beim Ressort; mittig, Text höchstens 41.25rem breit, zwei bis vier Zeilen',
				optional: true,
				mobile: 'verkleinern'
			},
			{
				name: 'Aufmacher',
				use: 'section headed=false: teaser layout=wide titleSize=large, dann 2 bis 3 teaser standard',
				rule: 'der erste Teaser der Seite ist der breite; nur auf Startseite und Medien-Übersicht mit lead=true (Bild 62,5 rem), im Ressort ohne (55,75 rem)',
				mobile: 'randlos'
			},
			{
				name: 'Bereiche',
				use: 'block ressort-area je Bereich',
				rule: 'je Bereich 1 breiter und 2 bis 3 Standard-Teaser, 2 bis 3 Themen-Links im Kopf',
				mobile: 'stapeln'
			},
			{
				name: 'Rangliste',
				use: 'block most-read (grid featured, genau 3)',
				optional: true,
				mobile: 'stapeln'
			},
			{
				name: 'Wischen',
				use: 'carousel in section width=bleed, ab 3 Postern, über label benannt',
				optional: true,
				mobile: 'wischen'
			},
			{ name: 'Blättern', use: 'pager', optional: true, rule: 'ganz am Ende' }
		],
		never: [
			'Standard-Teaser in Rasterspalten',
			'mehr als eine Fläche',
			'eigene Kästen um Abschnitte'
		],
		checks: [
			'teaser/wide-placement',
			'grid/no-standard-teaser',
			'grid/columns-fit',
			'page/one-surface',
			'carousel/section-bleed',
			'carousel/label',
			'carousel/min-items'
		],
		why: 'Der breite Teaser setzt den Einstieg; alles danach liest man ruhig untereinander, getrennt durch Linien statt Kästen.'
	},
	{
		name: 'topic-page',
		title: 'Themen- oder Schwerpunktseite',
		status: 'ready',
		source: 'gespeicherte Themenseite und Schwerpunktseite von zeit.de (30.11.2026)',
		templates: ['topic'],
		keywords: ['themenseite', 'schwerpunktseite', 'dossier'],
		when: 'Alles zu einem Thema oder Schwerpunkt: Kernpunkte oben, dann viele Beiträge.',
		notWhen:
			'Ressort mit Bereichen → Rezept overview. Beiträge einer Serie oder Kolumne → Rezept collection.',
		slots: [
			{
				name: 'Kopf',
				use: 'image-header mit kicker (das Thema) und title',
				rule: 'Bild im Kinoformat; die h1 besteht aus Spitzmarke und Titel',
				mobile: 'randlos'
			},
			{
				name: 'Einleitung',
				use: 'section headed=false: wrappable, darin text-block content=list align=left text="" items="…"',
				rule: 'drei bis vier Kernpunkte als Liste, das Wichtigste fett; kein Fließtext. Der Wrappable klappt lange Listen auf rund sechs Zeilen zu („Mehr anzeigen“), kurze stehen ganz da',
				mobile: 'stapeln'
			},
			{
				name: 'Beiträge',
				use: 'section headed=false: teaser standard und teaser layout=wide titleSize=large im Wechsel',
				rule: 'nach je zwei Standard-Teasern ein breiter (Standard, Standard, breit, …), ohne Zwischenüberschriften; kein lead',
				mobile: 'stapeln'
			},
			{ name: 'Blättern', use: 'pager in einer section headed=false', rule: 'nach den Beiträgen' },
			{
				name: 'Ranglisten',
				use: 'ranking-accordion direkt in page (ohne section), je Stelle „Rangliste1“ bis „Rangliste4“ drei teaser layout=ranked rank=1–3, Platz 1 mit image',
				rule: 'nach dem Blättern; vier Abschnitte „Meistgelesen“, „Beliebt bei Abonnenten“, „Meistkommentiert“, „Weitere Themen“, der erste offen, immer nur einer offen',
				optional: true,
				mobile: 'stapeln'
			},
			{
				name: 'Meldungen',
				use: 'news-list direkt in page (ohne section), darin je Meldung ein news-teaser',
				rule: 'Agenturmeldungen zum Thema, nur Spitzmarke, Titel und Zeit; auf zeit.de acht, ab Desktop zwei Spalten',
				optional: true,
				mobile: 'stapeln'
			}
		],
		never: [
			'breiter Teaser mit lead (den gibt es nur auf Startseite und Medien-Übersicht)',
			'Beiträge als Kacheln oder in Rasterspalten',
			'Einleitung als langer Absatz'
		],
		checks: [
			'teaser/lead-once',
			'teaser/wide-placement',
			'grid/no-standard-teaser',
			'pager/current'
		],
		why: 'Die Kernpunkte ordnen das Thema in wenigen Sekunden ein; der breite Teaser alle drei Beiträge gibt der langen Liste einen Takt.'
	},
	{
		name: 'collection',
		title: 'Reihe von Beiträgen',
		status: 'ready',
		source:
			'gespeicherte Serienseite von zeit.de (30.11.2026) und Figma „Center & Topic Pages“, Seiten Serie und Pagination',
		templates: ['series'],
		keywords: ['serie', 'serienseite', 'kolumne', 'alle folgen', 'alle teile'],
		when: 'Gleichrangige Beiträge unter einem Titel: Serie, Kolumne, Schwerpunkt ohne Bereiche.',
		notWhen:
			'Mehrere Bereiche mit eigener Überschrift → Rezept overview. Suchen oder Eingrenzen → Rezept list-with-filter.',
		slots: [
			{
				name: 'Kopf',
				use: 'centerpage-header',
				rule: 'linksbündig: Titel als h1, darunter der Knopf „Serie folgen“; Zeile über dem Titel, Text, Erscheinungsweise und Bild nur, wenn es sie gibt',
				mobile: 'verkleinern'
			},
			{
				name: 'Aufmacher',
				use: 'teaser layout=wide titleSize=large',
				rule: 'höchstens einer, der neueste oder wichtigste Beitrag; ohne ihn beginnt die Liste direkt',
				optional: true,
				mobile: 'randlos'
			},
			{
				name: 'Liste',
				use: 'teaser standard direkt im Abschnitt (section headed=false)',
				rule: 'alle gleich, Bild links und Text rechts, ohne Zwischenüberschriften, neueste zuerst',
				mobile: 'stapeln'
			},
			{
				name: 'Blättern',
				use: 'pager in einer section headed=false',
				rule: 'ganz am Ende, sobald es mehr als eine Seite gibt',
				optional: true
			}
		],
		states: {
			wenig: 'bei ein oder zwei Beiträgen ohne Aufmacher und ohne Blättern',
			beendet: 'eine abgeschlossene Serie bleibt eine Liste; der Hinweis steht in der Einleitung'
		},
		never: [
			'Beiträge als Kacheln oder in Rasterspalten',
			'Zwischenüberschriften in der Liste',
			'zweiter breiter Teaser weiter unten',
			'Blättern über der Liste'
		],
		checks: [
			'teaser/wide-placement',
			'grid/no-standard-teaser',
			'stack/no-teasers',
			'pager/current',
			'centerpage-header/one'
		],
		why: 'Eine Reihe liest man von oben nach unten; gleiche Teaser zeigen, dass kein Beitrag wichtiger ist als der nächste.'
	},
	{
		name: 'author-page',
		title: 'Autorenseite',
		status: 'ready',
		source: 'gespeicherte Autorenseite von zeit.de und author.css (30.11.2026)',
		templates: ['author'],
		keywords: ['autorenseite', 'autorinnenseite', 'autorenprofil', 'autorinnenprofil'],
		when: 'Seite einer Autorin oder eines Autors.',
		slots: [
			{
				name: 'Kopf',
				use: 'author-header direkt im Inhalt, ohne section',
				rule: 'Name als h1 links, Porträt rechts; Funktion, Schwerpunkte, Biografie, Folgen und „Kontakt und Plattformen“ nur, wenn es sie gibt (leere Eigenschaft = Zeile entfällt)',
				mobile: 'verkleinern'
			},
			{
				name: 'Wichtigste',
				use: 'section „Meine wichtigsten Artikel“: teaser standard',
				rule: 'von der Person gewählt, wenige; gibt es keine, entfällt der Bereich',
				optional: true,
				mobile: 'stapeln'
			},
			{
				name: 'Weitere',
				use: 'section „Weitere Artikel“: teaser standard',
				rule: 'neueste zuerst, alle gleich',
				mobile: 'stapeln'
			},
			{
				name: 'Blättern',
				use: 'pager in einer section headed=false',
				optional: true,
				rule: 'ganz am Ende'
			}
		],
		states: {
			'wenig Angaben': 'nur Name und Liste; kein leerer Platz für Bild, Funktion oder Plattformen',
			kontakt: 'das Kontaktformular folgt Rezept form'
		},
		never: [
			'breiter Teaser als Aufmacher',
			'Page Header oder zweite h1 neben dem Autorenkopf',
			'Plattform-Links als Knöpfe'
		],
		checks: ['author-header/one', 'grid/no-standard-teaser', 'pager/current'],
		why: 'Die Person steht im Kopf, ihre Texte darunter; die Überschriften trennen nur, wenn es eine eigene Auswahl gibt.'
	},
	{
		name: 'follow-dashboard',
		title: 'Folgen verwalten',
		status: 'ready',
		source: 'gespeicherte Seite „Folgen verwalten“ von zeit.de und centerpage.css (30.11.2026)',
		templates: ['following'],
		keywords: ['folgen verwalten', 'gefolgte inhalte', 'lieblingsautoren', 'abonnierte inhalte'],
		when: 'Übersicht dessen, dem jemand folgt (Autor:innen, Podcasts, Serien und Kolumnen), und Vorschläge für mehr.',
		slots: [
			{
				name: 'Gefolgt',
				use: 'section je Art („Ihre Lieblingsautoren“, „Ihre Lieblingspodcasts“, „Ihre Lieblingsserien und -kolumnen“), darin teaser layout=cellFollow (Bild, Name, Folgen-Knopf; subject=author rund, podcastSeries mit Radius)',
				rule: 'eine Zeile je Eintrag, Linie dazwischen; die ersten Einträge sichtbar, der Rest hinter einem text-button zum Aufklappen',
				mobile: 'stapeln'
			},
			{
				name: 'Leer',
				use: 'teaser layout=list mit tile: Überschrift, ein Satz, was Folgen bringt',
				rule: 'nur in einer Art, der noch niemand folgt; an derselben Stelle wie die Zeilen',
				optional: true
			},
			{
				name: 'Vorschläge',
				use: 'section je Art („Beliebte Serien und Kolumnen“), Titel verlinkt, darin teaser layout=cellFollow',
				rule: 'vier bis fünf Einträge, danach ein text-button „Mehr …“ zur ganzen Liste',
				mobile: 'stapeln'
			}
		],
		states: {
			leer: 'folgt jemand nichts, steht je Art der Hinweis mit dem Nutzen; die Vorschläge bleiben',
			danach:
				'nach dem Klick wechselt der Knopf auf „Gefolgt“ (aria-pressed), die Zeile bleibt stehen'
		},
		never: [
			'Einträge als Kacheln oder im Karussell',
			'Knopf ohne Namen daneben',
			'Vorschläge über dem Gefolgten'
		],
		checks: ['follow-button/pressed', 'teaser/one-layout', 'grid/no-standard-teaser'],
		why: 'Wer verwaltet, will schnell sehen, wem er folgt, und mit einem Klick ändern; die Liste ist dafür am ruhigsten.'
	},
	{
		name: 'topic-overview',
		title: 'Themenübersicht',
		status: 'draft',
		source: 'Figma „Center & Topic Pages“ (tS9C71WjpwAm92tZulvw2a), Seite Themenübersicht',
		templates: [],
		keywords: ['themenübersicht', 'themenglossar', 'alle themen'],
		when: 'Nur nach Rückfrage (kein Live-Vorbild gespeichert, nur Figma): mehrere aktuelle Themen auf einer Seite, darunter das Verzeichnis aller Themen.',
		slots: [
			{
				name: 'Einleitung',
				use: 'page-header titleSize=large mit kicker „Übersicht“ und introText',
				mobile: 'verkleinern'
			},
			{
				name: 'Themen',
				use: 'section je Thema, Titel verlinkt, 2 bis 3 Themen-Links im Kopf',
				rule: 'je Thema genau 3 teaser standard, danach ein text-button „Mehr zum Thema …“ mittig; Linie zwischen den Themen',
				mobile: 'stapeln'
			},
			{
				name: 'Verzeichnis',
				use: 'section „Themenglossar“: alphabet-pager, darunter grid columns=auto mit Link-Listen',
				rule: 'je Spalte eine fette Überschrift und höchstens 6 Links',
				mobile: 'stapeln'
			}
		],
		never: ['breiter Teaser je Thema', 'mehr als 3 Teaser je Thema', '„Mehr“-Link als Knopf'],
		checks: ['grid/no-standard-teaser', 'grid/columns-fit', 'teaser/wide-placement'],
		why: 'Jedes Thema bekommt gleich viel Platz; wer mehr will, geht auf die Themenseite.'
	},
	{
		name: 'directory',
		title: 'Verzeichnis A bis Z',
		status: 'ready',
		source: 'gespeichertes Autorenverzeichnis von zeit.de und centerpage.css (30.11.2026)',
		templates: ['author-directory'],
		keywords: ['autorenverzeichnis', 'namensverzeichnis', 'a bis z', 'a–z'],
		when: 'Viele Namen nach Anfangsbuchstaben: Autorinnen und Autoren, Themen.',
		slots: [
			{ name: 'Kopf', use: 'page-header', rule: 'nur der Titel', mobile: 'verkleinern' },
			{
				name: 'Register',
				use: 'alphabet-pager direkt unter dem Kopf',
				rule: 'der gewählte Buchstabe über current; alle 26 Buchstaben bleiben sichtbar',
				mobile: 'wischen'
			},
			{
				name: 'Namen',
				use: 'author-list',
				rule: 'je Eintrag der Name als Link, Linie darüber; Funktion und Bild nur, wo es sie gibt',
				mobile: 'stapeln'
			},
			{
				name: 'Blättern',
				use: 'pager in einer section headed=false',
				rule: 'ganz am Ende; zeit.de zeigt 500 Namen je Seite',
				optional: true
			}
		],
		never: [
			'Namen als Kacheln',
			'Platzhalter-Bild für Einträge ohne Bild',
			'Register unter der Liste'
		],
		checks: ['author-list/links', 'pager/current'],
		why: 'Wer einen Namen sucht, springt über den Buchstaben; die Liste bleibt ruhig, weil nur wenige Einträge ein Bild tragen.'
	},
	{
		name: 'media',
		title: 'Medien-Übersicht',
		status: 'ready',
		templates: ['video', 'podcasts'],
		keywords: ['video', 'videos', 'podcast', 'podcasts', 'mediathek', 'audio', 'galerie'],
		when: 'Videos, Podcasts, Bilder: Auswahl zum Ansehen oder Hören.',
		slots: [
			{
				name: 'Aufmacher',
				use: 'teaser layout=wide mit lead direkt in main',
				rule: 'ohne section und ohne Linie',
				mobile: 'randlos'
			},
			{
				name: 'Reihen',
				use: 'carousel in section width=bleed',
				rule: 'ab 3 Einträgen, Poster, über label benannt',
				mobile: 'wischen'
			},
			{ name: 'Weitere', use: 'section mit teaser', optional: true, mobile: 'stapeln' }
		],
		never: [
			'Karussell in einer normalen section',
			'Karussell mit weniger als 3 Einträgen',
			'Autoplay'
		],
		checks: ['carousel/section-bleed', 'carousel/label', 'carousel/min-items', 'teaser/one-audio'],
		why: 'Bilder tragen die Seite; Reihen zum Wischen zeigen viel auf wenig Höhe, ohne dass das Handy eine Spalte voller Kacheln bekommt.'
	},
	{
		name: 'article',
		title: 'Artikel',
		status: 'ready',
		templates: ['article', 'podcast-episode'],
		keywords: ['artikel', 'text', 'beitrag', 'reportage', 'interview', 'folge'],
		when: 'Ein Text oder eine Folge mit Kopf und Lesetext.',
		slots: [
			{ name: 'Kopf', use: 'article-header mit h1', mobile: 'verkleinern' },
			{
				name: 'Text',
				use: 'article, Lesetext in der Textspalte (41,25rem)',
				mobile: 'verkleinern'
			},
			{
				name: 'Elemente im Text',
				use: 'z-article__item --wide, --large oder --rimless',
				rule: 'Bilder und Einbettungen nur in diesen Breiten',
				optional: true,
				mobile: 'randlos'
			},
			{
				name: 'Eingebettet',
				use: 'newsletter-signup oder topicbox',
				rule: 'Linie oben und unten in Textbreite, höchstens eins je Abschnitt',
				optional: true
			},
			{ name: 'Ende', use: 'article-footer, Themen (article-tags)' }
		],
		never: [
			'Lesetext in voller Inhaltsbreite',
			'Kästen im Text (außer notice-box für einen echten Hinweis)',
			'zweite h1'
		],
		checks: ['article-header/h1', 'article/wrapped-text', 'article-image/copyright'],
		why: 'Lesetext braucht eine Zeilenlänge unter rund 75 Zeichen; Einbettungen unterbrechen den Text nur so weit wie nötig.'
	},
	{
		name: 'feedback',
		title: 'Rückmeldung nach einer Aktion',
		status: 'ready',
		templates: ['copy-feedback', 'confirm-delete'],
		keywords: [
			'bestätigung',
			'meldung',
			'rückmeldung',
			'kopiert',
			'gespeichert',
			'löschen',
			'nachfragen'
		],
		when: 'Nach einem Klick zeigen, was passiert ist, oder vorher nachfragen.',
		slots: [
			{
				name: 'Kurz und umkehrbar',
				use: 'toast-message',
				rule: 'ein kurzer Satz, höchstens eine Aktion („Rückgängig“)'
			},
			{ name: 'Fehler im Feld', use: 'input errorText', rule: 'am Feld, nicht als Toast' },
			{
				name: 'Nicht umkehrbar',
				use: 'block confirm-delete (modal)',
				rule: 'Nachfrage mit klarer Folge, Abbrechen und die Aktion beim Namen'
			},
			{
				name: 'Erfolg nach Bestellung oder Anmeldung',
				use: 'eigener Abschnitt oder Seite',
				rule: 'kein Modal'
			}
		],
		never: [
			'Modal für Erfolgsmeldungen',
			'Toast für Fehler, die man beheben muss',
			'„Hinweis:“ oder „Achtung:“ vor dem Satz'
		],
		checks: [
			'toast-message/action-length',
			'toast-message/live-region',
			'modal/title',
			'modal/close-label'
		],
		why: 'Die Rückmeldung steht so nah an der Ursache wie möglich und unterbricht nur, wenn etwas nicht umkehrbar ist.'
	},
	{
		name: 'side-column',
		title: 'Hauptinhalt mit Seitenspalte',
		status: 'draft',
		templates: [],
		keywords: ['seitenspalte', 'sidebar', 'randspalte', 'nebenspalte'],
		when: 'Nur nach Rückfrage: keine zeit.de-Vorlage nutzt eine Seitenspalte. Muster nach Material (Supporting Pane) und Polaris (Details).',
		slots: [
			{ name: 'Spalten', use: 'grid columns=wide-narrow in einer section', mobile: 'stapeln' },
			{ name: 'Hauptspalte', use: 'links: was die Seite ausmacht' },
			{
				name: 'Seitenspalte',
				use: 'rechts: teaser layout=list, Metadaten, Rangliste',
				rule: 'nichts, was man zum Verstehen braucht; steht auf dem Handy darunter'
			}
		],
		never: [
			'Standard-Teaser in der Seitenspalte',
			'Filter in der Seitenspalte (→ list-with-filter)'
		],
		checks: ['grid/no-standard-teaser', 'grid/columns-fit'],
		why: 'Die Hauptspalte trägt die Seite; die Seitenspalte ergänzt und darf auf dem Handy nach unten rutschen.'
	}
];

/** Rezept zu einer Vorlage. @param {string} templateName */
export const recipeForTemplate = (templateName) =>
	RECIPES.find((r) => r.templates.includes(templateName));
