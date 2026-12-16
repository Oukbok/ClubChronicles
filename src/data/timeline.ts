// =============================================================================
// Club Chronicles — Epochen-/Timeline-System (Regel- & Feature-Chronik)
// =============================================================================
// Zentrale, LEICHT ERWEITERBARE Datenstruktur aller historischen Meilensteine
// von 1975 bis in die 2030er. Jeder Eintrag wird ausgelöst, sobald die zugehörige
// Saison im Spiel beginnt: dann erscheint eine Meilenstein-Nachricht in der Inbox
// UND – falls hinterlegt – wird ein Spiel-Effekt angewendet (z. B. Umstellung auf
// die 3-Punkte-Regel, Freischalten eines Wettbewerbs/Features).
//
// ERWEITERN: einfach einen weiteren Eintrag ins TIMELINE-Array aufnehmen. Spätere
// Blöcke (Bauten, Personal, Ligareformen) hängen ihre Meilensteine hier an und
// setzen bei Bedarf `effect.unlock` (Feature-Flag) oder eigene Effekt-Felder.
// =============================================================================

import { PointSystem } from '../types';
import { COUNTRY_BY_CC } from './world/countries';

/** Kategorie eines Meilensteins (steuert Icon & Farbe in der Chronik). */
export type TimelineType =
  | 'rule'        // Spielregel / Wettbewerbsregel
  | 'competition' // neuer Wettbewerb
  | 'law'         // Rechtsprechung / Reglement (Bosman, FFP)
  | 'tech'        // Technik (Torlinie, VAR)
  | 'finance'     // Wirtschaft / Währung
  | 'reform';     // Struktur-/Ligareform (für spätere Blöcke)

/** Ein Spiel-Effekt, der beim Auslösen eines Meilensteins angewendet wird. */
export interface TimelineEffect {
  /** Setzt das aktive Punktesystem (z. B. Umstellung 2 → 3 Punkte 1995/96). */
  pointSystem?: PointSystem;
  /** Schaltet ein benanntes Feature frei (Flag in game.unlockedFeatures). */
  unlock?: string;
  /** Hebt die Grund-Auslastung aller Stadien einmalig an (z. B. Heim-WM). */
  attendanceBoost?: number;
  /** Regeländerung mit Wirkung in Spiel und Lizenz (gilt ab dieser Saison, bis ein späterer Eintrag den Wert ändert). */
  rules?: RuleChange;
}

/**
 * Regeländerungen, die das Spiel ab der Saison des Meilensteins wirklich verändern
 * (`ruleChangesAt`). Werte späterer Einträge ersetzen frühere. Die Match-Engine liest
 * sie in `eraRules` (engine/match/era.ts), die Lizenz in `checkLicense` (engine/clubEconomy.ts).
 */
export interface RuleChange {
  /** Erlaubte Auswechslungen je Spiel. */
  maxSubs?: number;
  /** Anteil der Gelben Karten, die als Zeitstrafe gelten (10 Minuten draußen), 0–1. */
  sinBin?: number;
  /** Zusätzliche Nachspielzeit in Minuten je Spiel (verteilt auf beide Halbzeiten). */
  stoppageExtra?: number;
  /** Zusätzlicher Wechsel bei Kopfverletzung (zählt nicht zum Kontingent). */
  concussionSub?: boolean;
  /** Faktor auf die Torgefahr (1 = unverändert). */
  goalFactor?: number;
  /** Höchste Kaderkostenquote (Gehälter ÷ Umsatz), z. B. 0.7 = 70 %; 0 = keine. */
  wageCap?: number;
  /** Für wen die Quote gilt: Vereine im Europapokal oder alle Vereine der Liga. */
  wageCapScope?: 'europe' | 'all';
}

/** Ein historischer Meilenstein der Fußball-Chronik. */
export interface TimelineEvent {
  /** Eindeutige, stabile ID (für Persistenz „bereits ausgelöst"). */
  id: string;
  /** Saison, zu deren Beginn der Meilenstein wirksam wird (z. B. "1995/96"). */
  season: string;
  /** Anzeigejahr (für Sortierung/Chronik-Beschriftung). */
  year: number;
  type: TimelineType;
  /** Kurztitel des Meilensteins. */
  title: string;
  /** Ausführliche Beschreibung (Chronik + Nachrichtentext). */
  description: string;
  /** Optionaler Spiel-Effekt. */
  effect?: TimelineEffect;
  /** Fiktive Zukunft (ab 2027/28) statt echter Geschichte. Fällt weg, wenn beim Spielstart „Zukünftige Regeländerungen“ aus ist. */
  fictional?: boolean;
  /** Nur in diesen Heimatländern (Länderkürzel, z. B. ["ger"]); leer = überall. Nationale Ereignisse statt Sonderwege. */
  countries?: string[];
}

/** Deutsche Labels je Meilenstein-Typ. */
export const TIMELINE_TYPE_META: Record<TimelineType, { label: string; color: string }> = {
  rule:        { label: 'Spielregel', color: 'var(--accent)' },
  competition: { label: 'Wettbewerb', color: 'var(--yellow)' },
  law:         { label: 'Reglement', color: 'var(--orange)' },
  tech:        { label: 'Technik', color: 'var(--green)' },
  finance:     { label: 'Wirtschaft', color: 'var(--yellow)' },
  reform:      { label: 'Reform', color: 'var(--accent)' },
};

/**
 * Die zentrale Chronik. Nach Saison aufsteigend gepflegt.
 * `season` = Auslöse-Saison; kalenderjahr-basierte Ereignisse (Bosman Dez. 1995,
 * FFP 2010) werden der Saison zugeordnet, in der sie erstmals spürbar sind.
 */
export const TIMELINE: TimelineEvent[] = [
  {
    id: 'start-1975',
    season: '1975/76', year: 1975, type: 'rule',
    title: '2-Punkte-Regel, zwei Wechsel & Trikotwerbung',
    description:
      'Zum Start 1975/76 gilt fast überall die klassische 2-Punkte-Regel (Sieg 2, Remis 1). '
      + 'Erlaubt sind zwei Auswechslungen, die Bank ist klein. Die Trikotwerbung setzt sich '
      + 'in den großen Ligen Europas durch und wird zur festen Einnahmequelle – der Beginn '
      + 'der Kommerzialisierung des Profifußballs.',
    effect: { unlock: 'shirt_sponsorship' },
  },
  {
    id: 'staff-pro-1983',
    season: '1983/84', year: 1983, type: 'reform',
    title: 'Professionalisierung der Vereinsstäbe',
    description:
      'Anfang der 1980er professionalisieren sich die Vereine der 1. Liga abseits des '
      + 'Rasens: Co-Trainer, Physiotherapeuten und erste hauptamtliche Geschäftsstellen '
      + 'werden zum Standard. Im Bereich „Mitarbeiter" lassen sich nun neue '
      + 'Fachkräfte verpflichten, und die Werbeflächen im Stadion werden systematisch '
      + 'vermarktet.',
    effect: { unlock: 'staff_wave_1983' },
  },
  {
    id: 'reha-1990',
    season: '1990/91', year: 1990, type: 'reform',
    title: 'Moderne Reha- & Sportmedizin',
    description:
      'Zu Beginn der 1990er hält die moderne Sportmedizin Einzug: eigene Reha-Zentren '
      + 'verkürzen Ausfallzeiten und beschleunigen die Regeneration. Unter '
      + '„Vereinsgelände" lässt sich nun ein Reha-Zentrum errichten.',
    effect: { unlock: 'building_reha_1990' },
  },
  {
    id: 'backpass-1992',
    season: '1992/93', year: 1992, type: 'rule',
    title: 'Rückpassregel eingeführt',
    description:
      'Ab 1992/93 darf der Torwart einen absichtlichen Rückpass mit dem Fuß nicht '
      + 'mehr in die Hand nehmen. Die Regel beschleunigt das Spiel deutlich und '
      + 'zwingt Torhüter zu besserem Fußballspiel.',
    effect: { unlock: 'backpass_rule' },
  },
  {
    id: 'ucl-1992',
    season: '1992/93', year: 1992, type: 'competition',
    title: 'Meisterliga',
    description:
      'Der Pokal der Landesmeister wird 1992/93 zur Meisterliga mit '
      + 'Gruppenphase umgebaut – der prestigeträchtigste und lukrativste Vereins-'
      + 'wettbewerb Europas entsteht.',
    effect: { unlock: 'champions_league' },
  },
  {
    id: 'threepoints-1995',
    season: '1995/96', year: 1995, type: 'rule',
    title: '3-Punkte-Regel',
    description:
      'Nach der WM 1994 empfiehlt der Weltverband drei Punkte für einen Sieg; zur Saison '
      + '1995/96 stellen die meisten Ligen um (Remis weiterhin 1). Die Regel belohnt '
      + 'Offensivfußball und verändert die Tabellenrechnung spürbar. Ab sofort werden Siege '
      + 'in dieser Liga mit 3 Punkten gewertet.',
    effect: { pointSystem: '3-point', unlock: 'three_point_rule' },
  },
  {
    id: 'bosman-1995',
    season: '1995/96', year: 1995, type: 'law',
    title: 'Bosman-Urteil',
    description:
      'Im Dezember 1995 kippt der Europäische Gerichtshof mit dem Bosman-Urteil die '
      + 'Ablösesummen für Spieler nach Vertragsende und die Ausländerbeschränkung für '
      + 'EU-Bürger. Ablösefreie Wechsel und ein europäischer Transfermarkt entstehen.',
    effect: { unlock: 'bosman' },
  },
  {
    id: 'nlz-1998',
    season: '1998/99', year: 1998, type: 'reform',
    title: 'Nachwuchsleistungszentren',
    description:
      'Ende der 1990er rückt die systematische Talentförderung in den Fokus. Vereine bauen '
      + 'Nachwuchsleistungszentren (NLZ) auf – unter „Vereinsgelände" nun errichtbar – '
      + 'und steigern damit das Wachstum ihrer Jugendspieler.',
    effect: { unlock: 'building_nlz_1998' },
  },
  {
    id: 'staff-media-2003',
    season: '2003/04', year: 2003, type: 'reform',
    title: 'Sportwissenschaft & Medienabteilungen',
    description:
      'Athletiktrainer, Sportwissenschaftler und professionelle Medien- und '
      + 'Marketingabteilungen werden zum Wettbewerbsfaktor. Neue Mitarbeiterrollen und '
      + 'ein Leistungszentrum („Vereinsgelände") stehen zur Verfügung; das Marketing '
      + 'gewinnt an Bedeutung.',
    effect: { unlock: 'staff_wave_2003' },
  },
  {
    id: 'ffp-2010',
    season: '2010/11', year: 2010, type: 'law',
    title: 'Finanzielles Fairplay',
    description:
      'Der europäische Verband beschließt 2010 das Finanzielle Fairplay (wirksam ab 2011/12): Vereine dürfen langfristig '
      + 'nicht mehr ausgeben als sie einnehmen. Solide Vereinsfinanzen werden zur '
      + 'Voraussetzung für die europäischen Wettbewerbe.',
    effect: { unlock: 'ffp' },
  },
  {
    id: 'data-2013',
    season: '2013/14', year: 2013, type: 'reform',
    title: 'Datenanalyse & Videoscouting',
    description:
      'Datenanalyse, Tracking und Videoscouting revolutionieren die Kaderplanung. '
      + 'Ein Datenanalyse-Zentrum („Vereinsgelände") erhöht die Scouting-Genauigkeit, '
      + 'und neue Analyse-Fachkräfte verstärken den Mitarbeiterstab.',
    effect: { unlock: 'building_data_2013' },
  },
  {
    id: 'goalline-2015',
    season: '2015/16', year: 2015, type: 'tech',
    title: 'Torlinientechnik',
    description:
      'Nach der WM 2014 halten Kameras an der Torlinie Einzug in die großen Ligen. Ab 2015/16 entscheidet in der 1. Liga die Torlinientechnik zweifelsfrei, '
      + 'ob der Ball die Linie vollständig überschritten hat – das Ende der '
      + '„Phantomtore".',
    effect: { unlock: 'goalline_tech' },
  },
  {
    id: 'var-l1-2017',
    season: '2017/18', year: 2017, type: 'tech',
    title: 'Video-Assistent (1. Liga)',
    description:
      'Nach Testläufen der Regelhüter hält der Video-Assistent 2017/18 in der 1. Liga Einzug und '
      + 'überprüft Tore, Elfmeter, Rote Karten und Spielerverwechslungen. Bei der WM 2018 ist er '
      + 'erstmals bei einem großen Turnier dabei. Die Nachspielzeit wird dadurch länger.',
    effect: { unlock: 'var_league1' },
  },
  {
    id: 'var-l2-2019',
    season: '2019/20', year: 2019, type: 'tech',
    title: 'Video-Assistent (2. Liga)',
    description:
      'Ab 2019/20 kommt der Video-Assistent auch in der 2. Liga zum Einsatz.',
    effect: { unlock: 'var_league2' },
  },
  {
    id: 'staff-digital-2021',
    season: '2021/22', year: 2021, type: 'reform',
    title: 'Digitalisierung & Social Media',
    description:
      'Social-Media-Redaktionen, Datenwissenschaftler und internationale Vermarktung '
      + 'prägen den modernen Profifußball. Der Mitarbeiterstab lässt sich mit '
      + 'spezialisierten Fachkräften erweitern, und das Marketing reicht bis in soziale '
      + 'Netzwerke und internationale Märkte.',
    effect: { unlock: 'staff_wave_2021' },
  },
  {
    id: 'privatetv-1988',
    season: '1988/89', year: 1988, type: 'finance',
    title: 'Privatfernsehen kauft die Liga', countries: ['ger'],
    description:
      'Ein privater Fernsehsender sichert sich die Übertragungsrechte der 1. Liga. Die '
      + 'TV-Gelder vervielfachen sich in wenigen Jahren – der Beginn des Fernsehzeitalters '
      + 'im Fußball. Fernsehgeld wird zur zweiten Säule neben den Zuschauereinnahmen.',
  },
  {
    id: 'heysel-1985',
    season: '1985/86', year: 1985, type: 'competition',
    title: 'Englische Vereine gesperrt',
    description:
      'Nach der Katastrophe beim Pokal-der-Landesmeister-Finale 1985 werden englische Vereine '
      + 'für fünf Jahre von den europäischen Wettbewerben ausgeschlossen. Stadionsicherheit wird '
      + 'überall zum Thema.',
  },
  {
    id: 'subs3-1995',
    season: '1995/96', year: 1995, type: 'rule',
    title: 'Drei Auswechslungen',
    description: 'Ab 1995/96 dürfen pro Spiel drei statt zwei Spieler eingewechselt werden, die Bank wächst auf sieben Plätze.',
  },
  {
    id: 'cwc-end-1999',
    season: '1999/00', year: 1999, type: 'competition',
    title: 'Ende des Pokals der Pokalsieger',
    description:
      'Der Pokal der Pokalsieger wird nach 1998/99 eingestellt. Die nationalen Pokalsieger '
      + 'spielen fortan im Europa-Pokal, der dadurch größer und wichtiger wird.',
  },
  {
    id: 'tvcrisis-2002',
    season: '2002/03', year: 2002, type: 'finance',
    title: 'Krise des TV-Marktes', countries: ['ger'],
    description:
      'Die Insolvenz eines großen Rechtehändlers erschüttert die Liga: Die TV-Gelder sinken '
      + 'für zwei Spielzeiten spürbar, mehrere Vereine geraten in finanzielle Schwierigkeiten. '
      + 'Gleichzeitig zahlt man ab 2002 in Euro.',
  },
  {
    id: 'homeworldcup-2006',
    season: '2006/07', year: 2006, type: 'competition',
    title: 'Fußballsommer: Weltmeisterschaft im eigenen Land', countries: ['ger'],
    description:
      'Die Heim-WM 2006 löst eine Fußballbegeisterung aus, wie es sie lange nicht gab. Neue und '
      + 'modernisierte Stadien, volle Ränge, mehr Familien im Publikum – die Zuschauerzahlen '
      + 'steigen in der ganzen Liga.',
    effect: { attendanceBoost: 0.06 },
  },
  {
    id: 'europa-group-2009',
    season: '2009/10', year: 2009, type: 'competition',
    title: 'Europa-Pokal wird reformiert',
    description:
      'Der Europa-Pokal erhält ein neues Format mit Gruppenphase und mehr Spielen. Die Prämien '
      + 'steigen, bleiben aber weit hinter der Meisterliga zurück.',
  },
  {
    id: 'ghostgames-2020',
    season: '2019/20', year: 2020, type: 'law',
    title: 'Geisterspiele',
    description:
      'Im März 2020 wird der Spielbetrieb wegen einer Pandemie unterbrochen und später ohne '
      + 'Zuschauer fortgesetzt. Bis ins Frühjahr 2022 bleiben die Stadien leer oder nur halb '
      + 'gefüllt – Spieltagseinnahmen brechen weg.',
  },
  {
    id: 'subs5-2020',
    season: '2020/21', year: 2020, type: 'rule',
    title: 'Fünf Auswechslungen',
    description: 'Wegen der dichten Terminpläne sind ab 2020/21 fünf Wechsel (in drei Unterbrechungen) erlaubt – die Regel bleibt dauerhaft.',
  },
  {
    id: 'swissmodel-2024',
    season: '2024/25', year: 2024, type: 'competition',
    title: 'Meisterliga mit Ligaphase',
    description:
      'Die Meisterliga spielt ab 2024/25 mit einer großen Ligaphase statt Gruppen. Mehr Spiele, '
      + 'mehr Geld – und eine noch größere Kluft zwischen Europas Spitze und dem Rest.',
  },
  // --- Regeln, Reglement und Technik (12/2026 ergänzt; Wirkung meist schon über die Epochen-Regeln
  //     der Engine `engine/match/era.ts`, Meldung `data/registrationRules.ts`, Leihen `data/loanRules.ts`) ---
  {
    id: 'yellowban-1979',
    season: '1979/80', year: 1979, type: 'rule',
    title: 'Sperre nach Gelben Karten',
    description:
      'Wer in der Liga zu oft verwarnt wird, muss pausieren: Nach jeder fünften Gelben Karte '
      + 'folgt ein Spiel Sperre. Hitzköpfe und Abräumer im defensiven Mittelfeld fehlen nun '
      + 'regelmäßig – ein breiterer Kader zahlt sich aus.',
  },
  {
    id: 'notbremse-1990',
    season: '1990/91', year: 1990, type: 'rule',
    title: 'Notbremse heißt Rot – Abseits auf gleicher Höhe',
    description:
      'Nach der WM 1990 verschärfen die Regelhüter die Strafen: Wer eine klare Torchance durch '
      + 'ein Foul oder absichtliches Handspiel verhindert, sieht Rot. Zugleich steht ein '
      + 'Angreifer auf gleicher Höhe mit dem vorletzten Verteidiger nicht mehr im Abseits.',
  },
  {
    id: 'yellowred-1991',
    season: '1991/92', year: 1991, type: 'rule',
    title: 'Gelb-Rote Karte',
    description:
      'Die zweite Verwarnung in einem Spiel bedeutet ab 1991/92 einen Platzverweis mit der '
      + 'Gelb-Roten Karte und ein Spiel Sperre. Bisher blieb es bei der zweiten Gelben ohne Folgen. '
      + 'Verwarnte Spieler gehen vorsichtiger in Zweikämpfe – oder werden früher ausgewechselt.',
  },
  {
    id: 'threeplustwo-1991',
    season: '1991/92', year: 1991, type: 'law',
    title: '3+2-Regel im Europapokal',
    description:
      'Der Europaverband begrenzt die Ausländer in seinen Wettbewerben: Auf dem Spielberichtsbogen '
      + 'stehen höchstens drei Ausländer plus zwei „assimilierte“ Spieler, die seit fünf Jahren im '
      + 'Land spielen, drei davon in der Jugend. Die Regel fällt mit dem Bosman-Urteil.',
  },
  {
    id: 'goldengoal-1993',
    season: '1993/94', year: 1993, type: 'rule',
    title: 'Golden Goal in der Verlängerung',
    description:
      'Der Weltverband erlaubt das „Golden Goal“: Das erste Tor in der Verlängerung beendet das '
      + 'Spiel sofort. Bei der EM 1996 fällt das erste große Endspiel auf diese Weise, bei EM und WM '
      + 'entscheidet es bis 2002 über K.-o.-Spiele der Nationalmannschaften.',
  },
  {
    id: 'backpass-throwin-1997',
    season: '1997/98', year: 1997, type: 'rule',
    title: 'Rückpassregel auch beim Einwurf',
    description:
      'Die Rückpassregel gilt nun auch für Einwürfe: Der Torwart darf einen eingeworfenen Ball '
      + 'des Mitspielers nicht mehr in die Hand nehmen. Außerdem zählt ein Tor direkt vom Anstoß.',
  },
  {
    id: 'tackle-1998',
    season: '1998/99', year: 1998, type: 'rule',
    title: 'Grätsche von hinten wird bestraft',
    description:
      'Zur WM 1998 weisen die Regelhüter die Schiedsrichter an, das Hineingrätschen von hinten, '
      + 'das die Gesundheit des Gegners gefährdet, mit Rot zu bestrafen. Harte Verteidiger müssen '
      + 'umlernen, Stürmer werden besser geschützt.',
  },
  {
    id: 'fiftyplusone-1998',
    season: '1998/99', year: 1998, type: 'law', countries: ['ger'],
    title: '50+1: Profiabteilungen als Kapitalgesellschaft',
    description:
      'Der Fußballbund erlaubt es den Vereinen, ihre Profiabteilung als Kapitalgesellschaft '
      + 'auszugliedern und Anteile zu verkaufen – die Stimmenmehrheit muss aber beim Verein bleiben '
      + '(50+1). Investoren dürfen höchstens 49 % der Stimmen halten, ein Börsengang ist möglich.',
  },
  {
    id: 'sixseconds-2000',
    season: '2000/01', year: 2000, type: 'rule',
    title: 'Sechs-Sekunden-Regel für Torhüter',
    description:
      'Statt der bisherigen Vier-Schritte-Regel darf der Torwart den Ball höchstens sechs '
      + 'Sekunden in den Händen halten. Zeitspiel über den Torwart wird mit einem indirekten '
      + 'Freistoß bestraft – selten gepfiffen, aber das Spiel wird schneller.',
  },
  {
    id: 'transferwindow-2002',
    season: '2002/03', year: 2002, type: 'law',
    title: 'Einheitliche Wechselfenster',
    description:
      'Nach einer Einigung mit der Europäischen Kommission ordnet der Weltverband den '
      + 'Transfermarkt neu: zwei feste Wechselfenster im Sommer und im Winter, Ausbildungsentschädigung '
      + 'für die Jugendvereine und ein Solidaritätsbeitrag von 5 % jeder Ablöse für die Ausbildungsvereine.',
  },
  {
    id: 'goldengoal-end-2004',
    season: '2004/05', year: 2004, type: 'rule',
    title: 'Golden und Silver Goal abgeschafft',
    description:
      'Nach zwei Jahren „Silver Goal“ (das Führungstor zur Halbzeit der Verlängerung entscheidet) '
      + 'kehren die Regelhüter zur vollen Verlängerung über zweimal 15 Minuten zurück. Steht es '
      + 'danach unentschieden, folgt das Elfmeterschießen.',
  },
  {
    id: 'homegrown-2006',
    season: '2006/07', year: 2006, type: 'law',
    title: 'Lokal ausgebildete Spieler',
    description:
      'Der Europaverband begrenzt die Kaderliste für seine Wettbewerbe auf 25 Spieler, davon '
      + 'mindestens vier lokal ausgebildet (bis 2008/09 acht, die Hälfte im eigenen Verein). Viele '
      + 'Ligen übernehmen die Regel. Eigene Talente werden wertvoller, reine Söldnertruppen haben es schwer.',
  },
  {
    id: 'spray-2014',
    season: '2014/15', year: 2014, type: 'tech',
    title: 'Freistoßspray',
    description:
      'Nach der WM 2014 markieren die Schiedsrichter auch in den großen Ligen Ballposition und '
      + 'Mauerabstand mit verschwindendem Schaum. Die Mauer steht wirklich 9,15 Meter entfernt – '
      + 'gut für die Freistoßspezialisten.',
  },
  {
    id: 'lawreform-2016',
    season: '2016/17', year: 2016, type: 'rule',
    title: 'Regelreform: keine Dreifachbestrafung mehr',
    description:
      'Die größte Überarbeitung der Spielregeln seit Jahrzehnten: Wer im Strafraum beim Versuch, '
      + 'den Ball zu spielen, eine klare Torchance verhindert, sieht nur noch Gelb (Elfmeter bleibt). '
      + 'Der Anstoß darf nun auch nach hinten gespielt werden.',
  },
  {
    id: 'lawreform-2019',
    season: '2019/20', year: 2019, type: 'rule',
    title: 'Handspiel neu, Karten für Trainer',
    description:
      'Ein Tor nach Handspiel zählt nie, egal ob absichtlich. Beim Abstoß darf der Ball schon im '
      + 'Strafraum gespielt werden, beim Elfmeter muss der Torwart mit einem Fuß auf der Linie '
      + 'stehen, und auch Trainer sehen nun Gelb und Rot.',
  },
  {
    id: 'concussion-trial-2021',
    season: '2020/21', year: 2021, type: 'rule',
    title: 'Test: Zusatzwechsel bei Kopfverletzung',
    description:
      'Die Regelhüter erlauben einen Test: Bei Verdacht auf eine Gehirnerschütterung darf ein Spieler '
      + 'dauerhaft ersetzt werden, ohne dass der Wechsel zählt. Einige Ligen und Turniere nehmen teil, '
      + 'eine feste Regel wird daraus vorerst nicht.',
  },
  {
    id: 'loans-2022',
    season: '2022/23', year: 2022, type: 'law',
    title: 'Neue Leihregeln des Weltverbands',
    description:
      'Leihen brauchen nun einen schriftlichen Vertrag und dauern höchstens ein Jahr; Weiterverleihen '
      + 'ist verboten. Je Verein sind höchstens acht Profis ver- oder ausgeliehen (2023/24 sieben, '
      + 'ab 2024/25 sechs), zwischen zwei Vereinen höchstens drei. Spieler bis 21 und Eigengewächse '
      + 'zählen nicht mit.',
  },
  {
    id: 'semiauto-2022',
    season: '2022/23', year: 2022, type: 'tech',
    title: 'Halbautomatisches Abseits',
    description:
      'Bei der WM 2022 und ab 2022/23 in der Meisterliga entscheiden Kameras und ein Sensor im Ball '
      + 'Abseitsstellungen in Sekunden. Die Ligen folgen nach und nach. Die Diskussionen verlagern '
      + 'sich vom Abseits zu Handspielen.',
  },
  {
    id: 'agents-2023',
    season: '2022/23', year: 2023, type: 'law',
    title: 'Lizenzpflicht für Spielerberater',
    description:
      'Der Weltverband führt wieder eine Prüfung für Spielerberater ein und will die Provisionen '
      + 'deckeln (höchstens 10 % der Ablöse beim abgebenden Verein). Der Deckel wird vor Gerichten '
      + 'angefochten und in mehreren Ländern ausgesetzt; die Lizenzpflicht bleibt.',
  },
  {
    id: 'addedtime-2023',
    season: '2023/24', year: 2023, type: 'rule',
    title: 'Nachspielzeit wird genau erfasst',
    description:
      'Nach der WM 2022 rechnen die Schiedsrichter Tore, Wechsel, Verletzungen und Videobeweise '
      + 'auf die Sekunde nach. Die Nachspielzeit wird deutlich länger, späte Tore häufiger.',
    effect: { rules: { stoppageExtra: 2 } },
  },
  {
    id: 'scr-2023',
    season: '2023/24', year: 2023, type: 'law',
    title: 'Kaderkostenquote im Europapokal',
    description:
      'Der Europaverband ergänzt das Finanzielle Fairplay: Wer im Europapokal spielt, darf höchstens '
      + '90 % seines Umsatzes für den Kader ausgeben. Die Grenze sinkt 2024/25 auf 80 % und ab '
      + '2025/26 auf 70 %. Wer darüber liegt, wird verwarnt und im Wiederholungsfall gesperrt.',
    effect: { rules: { wageCap: 0.9, wageCapScope: 'europe' } },
  },
  {
    id: 'scr-2024',
    season: '2024/25', year: 2024, type: 'law',
    title: 'Kaderkostenquote: 80 %',
    description: 'Die Kaderkostenquote für Europapokal-Teilnehmer sinkt auf 80 % des Umsatzes.',
    effect: { rules: { wageCap: 0.8, wageCapScope: 'europe' } },
  },
  {
    id: 'clubwc-2025',
    season: '2024/25', year: 2025, type: 'competition',
    title: 'Klub-Weltturnier mit 32 Mannschaften',
    description:
      'Im Sommer 2025 spielt das Klub-Weltturnier erstmals mit 32 Vereinen aus allen '
      + 'Kontinenten – ein Turnier wie eine WM, mit hohen Prämien und noch weniger Sommerpause.',
  },
  {
    id: 'scr-2025',
    season: '2025/26', year: 2025, type: 'law',
    title: 'Kaderkostenquote: 70 %',
    description: 'Die Kaderkostenquote erreicht ihr Ziel: Europapokal-Teilnehmer dürfen höchstens 70 % ihres Umsatzes für den Kader ausgeben.',
    effect: { rules: { wageCap: 0.7, wageCapScope: 'europe' } },
  },
  {
    id: 'lawreform-2025',
    season: '2025/26', year: 2025, type: 'rule',
    title: 'Acht-Sekunden-Regel und Kapitänsregel',
    description:
      'Hält der Torwart den Ball länger als acht Sekunden, gibt es Ecke für den Gegner. Bei '
      + 'strittigen Entscheidungen darf nur noch der Kapitän zum Schiedsrichter – Rudelbildung wird '
      + 'mit Gelb bestraft.',
  },
  {
    id: 'worldcup48-2026',
    season: '2025/26', year: 2026, type: 'competition',
    title: 'WM mit 48 Mannschaften',
    description:
      'Die Weltmeisterschaft 2026 in Nordamerika spielt erstmals mit 48 Nationalmannschaften in zwölf '
      + 'Gruppen. Mehr Länder fahren zum Turnier, die Saison der Nationalspieler wird noch länger.',
  },
  {
    id: 'lawreform-2026',
    season: '2026/27', year: 2026, type: 'rule',
    title: 'Countdown gegen Zeitspiel',
    description:
      'Wird ein Einwurf oder Abstoß verzögert, zählt der Schiedsrichter sichtbar fünf Sekunden '
      + 'herunter – danach bekommt der Gegner den Ball. Ausgewechselte Spieler müssen den Platz in '
      + 'zehn Sekunden verlassen, behandelte Spieler bleiben eine Minute draußen.',
  },
  // --- Fiktive Zukunft (nur mit der Option „Zukünftige Regeländerungen“ beim Spielstart) ---
  {
    id: 'challenge-2027',
    season: '2027/28', year: 2027, type: 'tech', fictional: true,
    title: 'Trainer-Challenge',
    description:
      'Jeder Trainer darf zweimal im Spiel den Videobeweis verlangen. Liegt er richtig, behält er '
      + 'die Challenge. Die Spiele werden länger, Trainer an der Seitenlinie taktieren mit ihren Einsprüchen.',
    effect: { rules: { stoppageExtra: 2.6 } },
  },
  {
    id: 'concussion-2028',
    season: '2028/29', year: 2028, type: 'rule', fictional: true,
    title: 'Kopfverletzungs-Wechsel wird Pflicht',
    description:
      'Aus dem Test wird eine feste Regel: Bei Verdacht auf eine Gehirnerschütterung muss der Spieler '
      + 'vom Platz und darf ersetzt werden, ohne dass es als Wechsel zählt.',
    effect: { rules: { concussionSub: true } },
  },
  {
    id: 'sinbin-2029',
    season: '2029/30', year: 2029, type: 'rule', fictional: true,
    title: 'Blaue Karte: Zeitstrafe',
    description:
      'Nach Tests im Amateurfußball führen die Regelhüter die Zeitstrafe ein: Für Meckern, '
      + 'Zeitspiel und taktische Fouls zeigt der Schiedsrichter die Blaue Karte – zehn Minuten '
      + 'draußen, die Mannschaft spielt so lange in Unterzahl. Sie zählt wie eine Verwarnung.',
    effect: { rules: { sinBin: 0.2 } },
  },
  {
    id: 'kickin-2033',
    season: '2033/34', year: 2033, type: 'rule', fictional: true,
    title: 'Einkick statt Einwurf',
    description:
      'Nach Tests in Jugendligen darf der Ball an der Seitenlinie auch mit dem Fuß ins Spiel '
      + 'gebracht werden. Flanken aus dem Halbfeld werden zur neuen Standardsituation, es fallen '
      + 'etwas mehr Tore.',
    effect: { rules: { goalFactor: 1.03 } },
  },
  // --- Winter: Hallenfußball (data/indoorHistory.ts) und Trainingslager (data/campDestinations.ts) ---
  {
    id: 'indoor-masters-1987',
    season: '1987/88', year: 1987, type: 'competition',
    title: 'Hallenpokal: Hallentour und Hallenfinale', countries: ['ger'],
    description:
      'Die Lizenzvereine beschließen mit 32:2 Stimmen eine offizielle Hallenrunde, um die seit 1986/87 '
      + 'elf Wochen lange Winterpause zu überbrücken. Über 18 Qualifikationsturniere (Wertung nach '
      + 'Durchschnittspunkten) geht es zur Endrunde im Januar 1988 in der Frankfurter Festhalle. '
      + 'Hallenturniere mit Vereinen der 1. Liga gab es schon seit den 70ern – nun mit Hallenfinale. '
      + 'Einladungen und Ergebnisse unter „Wettbewerbe › Halle“.',
  },
  {
    id: 'indoor-shrink-1997',
    season: '1997/98', year: 1997, type: 'reform',
    title: 'Winterpause verkürzt – Hallentour schrumpft', countries: ['ger'],
    description:
      'Die Winterpause wird auf sechs Wochen verkürzt, die Hallentour von 16 auf vier Turniere '
      + 'reduziert. Spitzenvereine schicken immer öfter die zweite oder dritte Garnitur.',
  },
  {
    id: 'indoor-end-2001',
    season: '2001/02', year: 2001, type: 'competition',
    title: 'Hallenfinale abgeschafft', countries: ['ger'],
    description:
      'Nach der Endrunde im Januar 2001 in Dortmund (Sieger: Unterhaching) stellt der Fußballbund den '
      + 'Hallenpokal ein: kürzere Winterpause, Verletzungsangst, Absagen der Topklubs und sinkendes '
      + 'TV-Interesse. Regionale Hallenturniere laufen noch wenige Jahre aus, danach ist der '
      + '„Budenzauber“ mit Profis Geschichte.',
  },
  {
    id: 'camp-turkey-1992',
    season: '1991/92', year: 1992, type: 'reform',
    title: 'Winterlager in der Ferne: Türkei und Florida', countries: ['ger'],
    description:
      'Im Januar 1992 fährt Gelsenkirchen als erster Verein der 1. Liga an die türkische Riviera, Leverkusen '
      + 'fliegt nach Orlando. Bis dahin ging es im Winter auf die Kanaren oder nach Spanien – oder '
      + 'auf gefrorene Plätze in der Heimat. Neue Ziele unter „Training › Trainingslager“.',
  },
  {
    id: 'camp-qatar-2010',
    season: '2010/11', year: 2011, type: 'reform',
    title: 'Trainingslager am Golf: Katar', countries: ['ger'],
    description:
      'München Rot bezieht im Januar 2011 sein Winterquartier in Doha (Katar) – perfekte Plätze, '
      + 'Sponsorenkontakte, aber zunehmend Kritik von Fans und Menschenrechtsorganisationen.',
  },
  {
    id: 'camp-asia-2015',
    season: '2015/16', year: 2015, type: 'reform',
    title: 'Sommerreisen nach Asien und in die USA',
    description:
      'Spitzenvereine verlegen Teile der Vorbereitung auf Marketingreisen nach China, Japan und in die '
      + 'USA. Millionen-Erlöse und neue Fans – aber Jetlag, wenig Training und Kritik an „grenzwertigen“ Reiseplänen.',
  },
  {
    id: 'superleague-debate-2030',
    season: '2030/31', year: 2030, type: 'competition', fictional: true,
    title: 'Streit um eine geschlossene Europaliga',
    description:
      'Mehrere europäische Großvereine drohen mit einer eigenen, geschlossenen Liga. Am Ende '
      + 'einigt man sich auf eine erweiterte Meisterliga mit festen Startplätzen für die besten '
      + 'Nationen – die Kluft zu kleineren Ligen wächst weiter.',
  },
  {
    id: 'wagecap-2034',
    season: '2034/35', year: 2034, type: 'law', fictional: true,
    title: 'Kaderkostenquote für alle Profivereine',
    description:
      'Was seit 2023 nur für die Europapokal-Teilnehmer gilt, wird Lizenzauflage für jeden '
      + 'Profiverein: Gehälter dürfen höchstens 70 % des Umsatzes betragen. Das Finanzielle '
      + 'Fairplay mit seiner Verlustgrenze entfällt dafür. Wer darüber liegt, wird verwarnt und '
      + 'im Wiederholungsfall mit einer Transfersperre belegt.',
    effect: { rules: { wageCap: 0.7, wageCapScope: 'all' } },
  },
  {
    id: 'climate-2038',
    season: '2038/39', year: 2038, type: 'reform', fictional: true,
    title: 'Klimaauflagen für Stadien',
    description:
      'Neue Auflagen verlangen klimaneutrale Stadien. Die Betriebskosten steigen, Vereine mit '
      + 'modernen Anlagen sind im Vorteil.',
  },
  {
    id: 'globalbroadcast-2042',
    season: '2042/43', year: 2042, type: 'finance', fictional: true,
    title: 'Weltweite Streaming-Rechte',
    description:
      'Die Liga vermarktet ihre Rechte weltweit direkt über eigene Streamingdienste. Die TV-Gelder '
      + 'steigen erneut, internationale Bekanntheit wird noch wertvoller.',
  },
];
// Chronologisch sortiert halten (echte Geschichte und fiktive Zukunft gemischt gepflegt).
TIMELINE.sort((a, b) => seasonStartYear(a.season) - seasonStartYear(b.season) || a.year - b.year);

/** Vergleicht zwei Saison-Labels ("1995/96") anhand des Startjahres. */
export function seasonStartYear(season: string): number {
  return parseInt(season.slice(0, 4), 10) || 0;
}

// -----------------------------------------------------------------------------
// Geltungsbereich: Heimatland (nationale Ereignisse) und Schalter „Zukünftige
// Regeländerungen“ (fiktive Einträge). Modul-Zustand, gesetzt von
// game/timelineScope.ts beim Spielstart und Laden, zurückgesetzt in resetModuleState.
// -----------------------------------------------------------------------------
let scopeHome = 'ger';
let scopeFuture = true;

/** Heimatland und Zukunftsregeln des laufenden Spiels setzen. */
export function setTimelineScope(home: string | undefined, future: boolean): void {
  scopeHome = home === 'gdr' || !home ? 'ger' : home; // DDR-Spielstände laufen ab 1991 in der gesamtdeutschen Liga
  scopeFuture = future;
}
export function resetTimelineScope(): void { scopeHome = 'ger'; scopeFuture = true; }
/** Sind fiktive Zukunftsregeln im laufenden Spiel an? */
export function futureRulesOn(): boolean { return scopeFuture; }

/** 3-Punkte-Regel: Umstellungsjahr des Heimatlandes (2100 = nie). */
function points3Year(cc: string): number { return COUNTRY_BY_CC[cc]?.points3From ?? 1995; }

/** Gilt der Meilenstein im laufenden Spiel (Heimatland, Zukunftsregeln)? */
export function timelineApplies(e: TimelineEvent, home = scopeHome, future = scopeFuture): boolean {
  if (e.fictional && !future) return false;
  if (e.countries?.length && !e.countries.includes(home)) return false;
  // Die Umstellung auf drei Punkte zeigt jedes Land in seinem eigenen Jahr (synthetischer Eintrag unten).
  // Ein Datensatz, der den Meilenstein verlegt (Editor › Chronik), gilt so, wie er dort steht.
  if (e.effect?.pointSystem === '3-point' && seasonStartYear(e.season) === 1995 && points3Year(home) !== 1995) return false;
  return true;
}

/** Synthetischer Eintrag „3-Punkte-Regel“ für Länder, die nicht 1995/96 umstellen (England 1981, …). */
function points3Event(home: string): TimelineEvent | null {
  const y = points3Year(home);
  if (y >= 2100 || TIMELINE.some((e) => e.effect?.pointSystem === '3-point' && seasonStartYear(e.season) === y)) return null;
  const name = COUNTRY_BY_CC[home]?.name ?? home;
  return {
    id: `threepoints-${home}-${y}`, season: `${y}/${String((y + 1) % 100).padStart(2, '0')}`, year: y, type: 'rule',
    title: '3-Punkte-Regel',
    description: `${name} stellt ${y < 1994 ? 'früher als die meisten Länder ' : ''}zur Saison ${y}/${String((y + 1) % 100).padStart(2, '0')} `
      + 'auf drei Punkte für einen Sieg um (Remis weiterhin 1). Die Regel belohnt Offensivfußball und verändert '
      + 'die Tabellenrechnung spürbar.',
  };
}

/** Die Chronik des laufenden Spiels: gefiltert nach Heimatland/Zukunftsregeln, chronologisch. */
export function activeTimeline(home = scopeHome, future = scopeFuture): TimelineEvent[] {
  const out = TIMELINE.filter((e) => timelineApplies(e, home, future));
  const p3 = points3Event(home);
  if (p3) out.push(p3);
  return out.sort((a, b) => seasonStartYear(a.season) - seasonStartYear(b.season) || a.year - b.year);
}

/**
 * Regeländerungen mit Wirkung, die in der Saison mit Startjahr `year` gelten
 * (alle aktiven Meilensteine bis dahin, spätere überschreiben frühere).
 * Nationale Einträge zählen nur im Heimatland; fiktive nur mit Zukunftsregeln.
 */
export function ruleChangesAt(year: number): RuleChange {
  const out: RuleChange = {};
  for (const e of TIMELINE) {
    if (!e.effect?.rules || seasonStartYear(e.season) > year || !timelineApplies(e)) continue;
    Object.assign(out, e.effect.rules);
  }
  return out;
}

/**
 * Liefert alle Meilensteine, die beim Wechsel in `newSeason` fällig werden,
 * d. h. deren Auslöse-Saison genau `newSeason` ist und die noch nicht in
 * `alreadyFired` stehen.
 */
export function dueTimelineEvents(newSeason: string, alreadyFired: string[]): TimelineEvent[] {
  const fired = new Set(alreadyFired);
  return activeTimeline().filter((e) => e.season === newSeason && !fired.has(e.id));
}

/**
 * Liefert ALLE Meilensteine bis einschließlich `season` (für Retrofit/Erststart:
 * sofort anwenden, ohne Nachricht). Nützlich, wenn ein Spielstand mitten in der
 * Zeitleiste beginnt oder geladen wird.
 */
export function timelineEventsUpTo(season: string): TimelineEvent[] {
  const y = seasonStartYear(season);
  return activeTimeline().filter((e) => seasonStartYear(e.season) <= y);
}
