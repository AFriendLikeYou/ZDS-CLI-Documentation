// @ts-nocheck
/**
 * Beispieltexte für Vorschauen (zds_preview mit examples: true): Platzhalter wie „[Titel 2]“ oder
 * „[Anriss]“ bekommen echt wirkende, erfundene Texte, je Titel ein passender Anriss. Nur für Vorschau
 * und Prototyp; was die Person selbst in fill schreibt, geht vor.
 */
const POOL = {
	titel: [
		'Wie viel Wald braucht ein Land?',
		'Die Schule, die keine Noten mehr gibt',
		'Warum wir im Winter schlechter schlafen',
		'Der lange Weg zur Einigung',
		'Was die Wahl in Sachsen verändert',
		'Ein Dorf baut sein eigenes Netz',
		'Die neue Lust am Zugfahren',
		'Wer zahlt für die Pflege?',
		'Das Ende der Bargeldzeit',
		'Zu Besuch bei der letzten Hebamme',
		'Wie KI die Redaktionen verändert',
		'Der Streit um die Rente',
		'Warum Mieten weiter steigen',
		'Die Stille nach dem Sturm',
		'Was Kinder wirklich brauchen',
		'Ein Sommer ohne Regen'
	],
	kicker: [
		'Klimapolitik',
		'Bildung',
		'Wissen',
		'Haushalt',
		'Landtagswahl',
		'Digitalisierung',
		'Mobilität',
		'Pflege',
		'Geld',
		'Gesellschaft',
		'Medien',
		'Rente',
		'Wohnen',
		'Reportage',
		'Familie',
		'Umwelt'
	],
	// Je Titel ein passender Anriss, in derselben Reihenfolge
	anriss: [
		'Deutschland pflanzt so viele Bäume wie lange nicht. Ob das reicht, hängt an einer Frage, die kaum jemand stellt.',
		'Ein Gymnasium in Hamburg verzichtet seit drei Jahren auf Zensuren. Was die Schülerinnen jetzt anders machen.',
		'Licht, Wärme und ein alter Rhythmus: Was die Forschung über die dunkle Jahreszeit weiß.',
		'Drei Nächte, zwei Vertagungen, ein Kompromiss: wie die Koalition doch noch zusammenfand.',
		'Die Ergebnisse zeigen, wie weit die Lager auseinanderliegen und wer jetzt mit wem regieren kann.',
		'Weil kein Anbieter kam, haben die Leute in Hohenwart selbst Glasfaser verlegt. Ein Besuch.',
		'Nachtzüge sind ausgebucht, Pendler steigen um. Was die Bahn daraus macht und was nicht.',
		'Die Kosten steigen schneller als die Löhne. Drei Familien erzählen, wie sie das schaffen.',
		'Immer mehr Läden nehmen nur noch Karte. Wer dabei verliert und warum das keinen kümmert.',
		'In ganz Ostholstein gibt es noch eine freiberufliche Hebamme. Ein Tag mit ihr.',
		'Texte, Bilder, Recherche: Was Maschinen in Redaktionen schon heute übernehmen.',
		'Jung gegen Alt, Arbeit gegen Kapital: Die Debatte um die Rente ist älter, als sie scheint.',
		'Neubau stockt, Zuzug bleibt. Warum die Preise in den Städten nicht sinken werden.',
		'Ein Jahr nach dem Hochwasser: Wie ein Ort im Ahrtal wieder Fuß fasst.',
		'Zeit, Nähe, Grenzen: Was die Forschung über gute Kindheit weiß.',
		'Der Pegel sinkt, die Ernte leidet. Wie Bauern in Brandenburg mit der Dürre umgehen.'
	],
	absatz: [
		'Kurz nach drei Uhr trat die Fraktionsspitze vor die Kameras. Man habe sich geeinigt, hieß es, auf einen Haushalt, der die Schuldenbremse einhält und trotzdem Spielraum lässt.',
		'Im Mittelpunkt stand die Frage, wie viel Geld in die Bahn fließen darf. Die Verkehrspolitiker hatten zwölf Milliarden gefordert, am Ende sind es neun.',
		'Die Opposition reagierte am Morgen mit scharfer Kritik. Der Kompromiss verschiebe die Probleme nur ins nächste Jahr, sagte die Fraktionsvorsitzende.',
		'Für die Kommunen bleibt vieles offen. Die Länder wollen bis Ende der Woche wissen, wie die Mittel für den Nahverkehr verteilt werden.',
		'Der Bundestag soll den Haushalt noch vor Weihnachten beschließen. Ob das gelingt, hängt an den Beratungen im Haushaltsausschuss.'
	],
	zwischen: ['Was jetzt passiert', 'Wer profitiert', 'Was offen bleibt'],
	thema: ['Haushalt', 'Ukraine', 'Klima', 'Bundestag', 'Wirtschaft', 'Bildung'],
	podcast: [
		'ZEIT Verbrechen',
		'Was jetzt?',
		'Alles gesagt?',
		'Das Politikteil',
		'Wissen ist alles'
	],
	folge: [
		'Der Fall, der nie aufgeklärt wurde',
		'Was wir aus dem Jahr gelernt haben',
		'Ein Gespräch über Angst',
		'Die Spur führt nach Hamburg',
		'Wenn das Vertrauen fehlt'
	],
	angebot: ['Digital-Abo', 'Print und Digital', 'Studenten-Abo'],
	angebotText: [
		'Alle Artikel auf zeit.de und in der App, jederzeit kündbar.',
		'Die ZEIT jeden Donnerstag im Briefkasten, dazu alles digital.',
		'Der volle Zugang zum halben Preis, mit Nachweis.'
	]
};
const pick = (list, n) => list[n % list.length];

/**
 * Zu jedem Platzhalter im Bauplan ein Beispieltext.
 * @param {any[]} plan
 * @returns {Record<string, string>}
 */
export function exampleFill(plan) {
	const all = JSON.stringify(plan).match(/\[[^\]"]+\]/g) ?? [];
	const found = [...new Set(all)];
	const count = {};
	const next = (k) => (count[k] = (count[k] ?? -1) + 1);
	const fill = {};
	for (const ph of found) {
		const t = ph.toLowerCase();
		// Steht derselbe Platzhalter mehrmals da, bekommt jede Stelle einen eigenen Text (fill nimmt Listen der Reihe nach)
		const times = all.filter((x) => x === ph).length;
		const one = () =>
			/absatz/.test(t)
				? pick(POOL.absatz, next('absatz'))
				: /zwischenüberschrift/.test(t)
					? pick(POOL.zwischen, next('zwischen'))
					: /folge/.test(t) && /titel/.test(t)
						? pick(POOL.folge, next('folge'))
						: /titel|aufmacher|platz|headline/.test(t)
							? pick(POOL.titel, next('titel'))
							: /kicker|spitzmarke|ressort/.test(t)
								? pick(POOL.kicker, next('kicker'))
								: /text zum|abonnement/.test(t)
									? pick(POOL.angebotText, next('at'))
									: /anriss|einleitung|satz|antwort|zusammenfassung|^\[text/.test(t)
										? pick(POOL.anriss, count.titel ?? 0)
										: /bildunterschrift/.test(t)
											? 'Aufforstung bei Eberswalde im Oktober'
											: /bildbeschreibung/.test(t)
												? 'Junge Bäume auf einer Lichtung'
												: /fotograf/.test(t)
													? 'Mira Lenz'
													: /podcast/.test(t)
														? pick(POOL.podcast, next('podcast'))
														: /thema|themenfeld|reihe/.test(t)
															? pick(POOL.thema, next('thema'))
															: /angebot/.test(t)
																? pick(POOL.angebot, next('angebot'))
																: /autor|name/.test(t)
																	? 'Anna Berger'
																	: /dauer/.test(t)
																		? '45 Min.'
																		: /anzahl/.test(t)
																			? String(12 + next('anzahl') * 7)
																			: /liveblog/.test(t)
																				? 'Live: Haushalt'
																				: /datum/.test(t)
																					? '2. Dezember 2026'
																					: /heft|ausgabe/.test(t)
																						? 'Nr. 50 / 2026'
																						: /frage/.test(t)
																							? 'Kann ich das Abo jederzeit kündigen?'
																							: /rhythmus/.test(t)
																								? 'jeden Donnerstag'
																								: /suchbegriff/.test(t)
																									? 'Haushalt'
																									: /empfehlung|mehr beiträge/.test(t)
																										? 'Mehr aus der Redaktion'
																										: ph.slice(1, -1).replace(/:.*$/, '');
		fill[ph] = times > 1 ? Array.from({ length: times }, one) : one();
	}
	return fill;
}
