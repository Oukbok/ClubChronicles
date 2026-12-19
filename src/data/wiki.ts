// =============================================================================
// Club Chronicles — Entwickler-Wiki (Single Source of Truth im Code)
// =============================================================================
// Dokumentiert ALLE Spielmechaniken. Wird 1:1 im In-App-Wiki (durchsuchbar,
// nach Kategorien) angezeigt. Eine menschenlesbare Master-Kopie liegt in
// /home/ubuntu/football-manager-1980/DEV_WIKI.md und MUSS synchron gehalten
// werden (bei Änderungen hier immer auch DEV_WIKI.md aktualisieren).
//
// Struktur bewusst erweiterbar: spätere Blöcke (Training, Entwicklung,
// Auf-/Abwertung, Aufstellung/Taktik, Positions-Gewichtungen, Match-Engine,
// Finanzen) ergänzen einfach weitere Kategorien/Artikel in den Arrays unten.
// =============================================================================

/** Kategorie eines Wiki-Artikels. */
import { YOUTH_RECRUIT_EVENTS } from './youthRecruitEvents';
import { CALENDAR_ERAS } from './matchCalendarRules';
import { LEAGUE_TIMES } from './matchTimes/leagues';
import { EURO_TIMES } from './matchTimes/competitions';
import { DAY_SHORT_DE, type Kickoff } from './matchTimes/types';

const slotsDe = (l: Kickoff[] | undefined): string => (l ?? []).map((k) => `${DAY_SHORT_DE[k.day]} ${k.time}${k.weight && k.weight !== 1 ? ` ×${k.weight}` : ''}`).join(', ') || '–';
import { LOAN_SOURCES } from './loanRules';
import { SIDELINE_WIKI } from './wikiSideline';
import { ACHIEVEMENTS_WIKI } from './wikiAchievements';
import { PRESSCONF_WIKI } from './wikiPressConf';
import { FAMILIES_WIKI, GENERATIONS_WIKI, MUSEUM_WIKI } from './wikiLegacy';
import { RELEGATION_WIKI } from './wikiRelegation';
import { CLUB_NAMES_WIKI } from './wikiClubNames';
import { OPP_FOCUS_WIKI, PLAYER_INSTR_WIKI } from './wikiTacticInstr';
import { formationTableMd } from './formationAdvice';
import { HARMONY_WIKI } from './wikiHarmony';
import { DELEGATION_WIKI } from './wikiDelegation';
import { MANAGER_SKILLS_WIKI } from './wikiManagerSkills';
import { ROLES_WIKI } from './wikiRoles';
import { AI_JUDGEMENT_WIKI, INVESTORS_WIKI } from './wikiInvestors';

export interface WikiCategory {
  id: string;
  title: string;
}

/** Ein einzelner Wiki-Artikel (Body im leichten Markdown/Text-Format). */
export interface WikiArticle {
  id: string;
  category: string; // WikiCategory.id
  title: string;
  /** Freitext (Markdown-artig: ## Überschrift, - Liste, **fett**). */
  body: string;
  /** Suchschlagworte für den Freitext-Filter. */
  keywords?: string[];
}

export const WIKI_CATEGORIES: WikiCategory[] = [
  { id: 'core', title: 'Grundlagen' },
  { id: 'leagues', title: 'Ligastruktur & Auf-/Abstieg' },
  { id: 'squad', title: 'Kader & Spieler' },
  { id: 'condition', title: 'Form & Fitness' },
  { id: 'messages', title: 'Nachrichten' },
  { id: 'save', title: 'Speichern & Laden' },
  // --- Platzhalter-Kategorien für spätere Blöcke ---
  { id: 'training', title: 'Training' },
  { id: 'development', title: 'Entwicklung & Potenzial' },
  { id: 'tactics', title: 'Aufstellung & Taktik' },
  { id: 'match', title: 'Match-Engine' },
  { id: 'ai', title: 'KI-Vereine & Trainer' },
  { id: 'finance', title: 'Finanzen' },
  { id: 'youth', title: 'Jugendsystem' },
  { id: 'facilities', title: 'Vereinsgelände' },
  { id: 'staff', title: 'Mitarbeiter' },
  { id: 'marketing', title: 'Marketing' },
  { id: 'environment', title: 'Vereinsumfeld' },
  { id: 'calendar', title: 'Kalender & Aktivitäten' },
  { id: 'cup', title: 'Landespokal' },
  { id: 'euro', title: 'Europapokal' },
  { id: 'chronicle', title: 'Chronik & Epochen' },
];

export const WIKI_ARTICLES: WikiArticle[] = [
  // ---------------------------------------------------------------------------
  // GRUNDLAGEN
  // ---------------------------------------------------------------------------
  {
    id: 'core-search',
    category: 'core',
    title: 'Suche',
    keywords: ['suchen', 'suchfeld', 'lupe', 'strg k', 'finden', 'spieler finden', 'verein finden', 'zuletzt gesucht'],
    body: `## Alles finden
Das Feld **Suchen** im dunkelblauen Bereichskopf unter dem Vereinswappen (oder **/** von überall) öffnet die Suche. Es steht auf jeder Seite an derselben Stelle. Schon beim Tippen erscheint eine Vorschau, geordnet nach Gruppen:
- **Spieler** – dein Kader, deine Jugend, alle Spieler anderer Vereine im In- und Ausland,
- **Vereine** aller Länder, **Trainer & Mitarbeiter** (dein Stab, Arbeitsmarkt, Cheftrainer),
- **Ligen & Wettbewerbe** (alle Ligen und Pokale jedes Landes, Europapokale),
- **Länder & Nationalteams**, **Seiten** des Menüs (z. B. „Kartenverkauf“) und **Wiki**-Artikel.

## Tippen wie man denkt
- Groß/klein, Akzente und Umlaute sind egal: „gaucho“ findet „Gaúcho“, „mueller“ und „muller“ finden „Müller“.
- Teilwörter und Nachnamen genügen („kay“ findet „Harvey Kaynesford“), mehrere Wörter dürfen in beliebiger Reihenfolge stehen.
- Reihenfolge: Name beginnt mit der Eingabe › ein Wort beginnt damit › enthält sie. Bei Gleichstand zuerst Eigenes und Bekanntes (dein Verein, deine Liga, Beobachtungslisten).

## Bedienung
- **↑/↓** wählen, **Enter** öffnet (Spieler-, Vereins- oder Länderprofil, Seite, Liga, Wiki-Artikel), **Esc** schließt.
- Bei leerem Feld stehen die zuletzt geöffneten Treffer da (je Spielstand gemerkt).
- **Alle Ergebnisse zeigen** öffnet ein Fenster mit allen Treffern und einem Reiter je Gruppe. Jede Spielerzeile (Vorschau und Fenster) zeigt vor der Position das **Potenzial** (Sterne) und die **Stärke**: bei eigenen Spielern genau, bei fremden als Spanne bzw. weiße Sterne – so genau, wie dein Stab sie kennt (siehe „Spielerpool“).`,
  },
  {
    id: 'core-guide',
    category: 'core',
    title: 'Begleitete erste Saison',
    keywords: ['co-trainer', 'hinweise', 'tipps', 'einstieg', 'anfänger', 'neuling', 'hilfe', 'erste saison'],
    body: `## Der Co-Trainer hilft beim Einstieg
In der ersten Saison meldet sich dein **Co-Trainer** mit kurzen Hinweisen unten rechts: was gerade ansteht und wo du es findest. Die Karte blockiert nichts und erscheint nur, solange die Zeit steht.
- **Beim ersten Besuch einer Seite** (z. B. Aufstellung, Taktik, Transfermarkt, Konto) ein Satz, worauf es dort ankommt.
- **Zur Lage im Spiel** höchstens ein Hinweis je Tag: vor dem ersten Pflichtspiel, nach dem ersten Ergebnis, kurz vor dem Ende des Transferfensters, bei Verletzungen, drei Niederlagen in Folge, Minus auf dem Konto, Winterpause, auslaufenden Verträgen und nach zehn Spieltagen mit dem Blick auf das Saisonziel.
- **Hinführen** springt zur passenden Seite, **Verstanden** schließt den Hinweis. Jeder Hinweis kommt nur einmal.

## Abschalten
- Im Spielstart unter **Letzte Einstellungen › Einstieg** („Begleitete erste Saison“, Standard an).
- Im Spiel über **Hinweise aus** auf der Karte oder unter **Einstellungen › Fenster & Shows › Co-Trainer-Hinweise**. Dort lässt es sich auch wieder einschalten; dann läuft es bis zum Ende der laufenden Saison weiter.
- Zum Saisonende verabschiedet sich der Co-Trainer und die Hinweise gehen von selbst aus.`,
  },
  {
    id: 'core-overview',
    category: 'core',
    title: 'Spielüberblick',
    keywords: ['1975', 'startjahr', 'saison', 'punkte', 'weiter', 'epoche', 'chronik', 'menü', 'reiter', 'drittes menü'],
    body: `## Club Chronicles
Ein Fußballmanager über Jahrzehnte: Du bist Trainer und Sportlicher Leiter in einer Person und führst deinen Verein Saison für Saison durch eine Welt, deren Regeln sich mit der Zeit ändern. Du beginnst in einem Startjahr zwischen **1975** und **2027**, immer am **1. Juli** (UTC), in einem Land deiner Wahl – 1975 etwa im Libero-Zeitalter mit 18 Vereinen und 34 Spieltagen in der 1. Liga, 2025 mit den echten Kadern der Gegenwart. Alle Länder und alle Vereine der Welt spielen mit.

## Zeitfortschritt
- Der Kalender läuft tageweise. Mit dem **Weiter**-Button oben rechts (oder der **Leertaste**) startest/stoppst du den Auto-Advance.
- Am **Spieltag** führt die Leertaste zum Spiel: Hast du die Vorschau „Nächstes Spiel“ mit **Esc** geschlossen, öffnet die Leertaste sie wieder; in der Vorschau pfeift die Leertaste in der hervorgehobenen Spielart an (zuletzt gewählt: Simulieren oder Textmodus). Ist die Vorschau abgeschaltet, startet die Leertaste das Spiel gleich in der zuletzt gewählten Art.
- Solange die Zeit läuft, erscheint in der Bildschirmmitte der **Kalenderstreifen** (siehe Artikel „Kalender & planbare Aktivitäten“); der Rest des Bildschirms ist dann unscharf und abgedunkelt, nur der **Pause**-Knopf bleibt bedienbar.
- Der Button hat eine **feste Größe** und wechselt je nach Kontext die Beschriftung (Weiter / Pause / Simulieren / ▶ Neue Saison), ohne zu springen.
- An wichtigen Ereignissen (**dein Spiel** – hier hält der Vorlauf unmittelbar vor dem Anpfiff an und öffnet das Match-Fenster im Vor-Anpfiff-Zustand –, Saisonende) hält das Spiel automatisch an. Die Pause landet dabei **genau auf dem betreffenden Tag** (also z.B. **am Spieltag selbst**, nicht am Folgetag): Das angezeigte Datum in der Zentrale bleibt auf diesem Tag stehen, der Tageswechsel wird erst nachgeholt, sobald du den Vorlauf fortsetzt. Auch die Auf- und Abwertungsrunden (2. Januar, nach allen Vereinsspielen, für WM-Teilnehmer nach der WM) halten an und zeigen ihr Fenster. Am Saisonende wird der **Weiter**-Button zu **„▶ Neue Saison"** und startet die Folgesaison samt fälliger Chronik-Meilensteine.

## Menüs: Kategorie › Unterpunkt › Reiter
- Oben wählst du die **Kategorie** (Zentrale, Aufstellung, Kader …). Direkt darunter liegt der dunkelblaue **Bereichskopf**: links groß der Name des Bereichs, daneben seine **Unterseiten** als Reiter (die offene Seite ist hell hinterlegt), rechts – wo es sich lohnt – ein bis zwei **Kennzahlen des Bereichs** (Transfermarkt: Transferbudget und Gehaltsspielraum, Kader: Zahl der Spieler, Wettbewerbe: dein Tabellenplatz) und das Datum. Auf kleinen Bildschirmen entfallen bei Platzmangel zuerst die Kennzahlen. Ein Klick auf die Kategorie öffnet ihren ersten Unterpunkt: Kader › Kader, Jugend › Jugend, Transfermarkt › Transfermarkt, Wettbewerbe › Liga, Privat › Karriere; Training, Finanzen und Verein beginnen mit einer Übersicht aus sechs Boxen. Hat eine Seite mehrere gleichrangige Ansichten, steht direkt darunter eine **Reiterleiste** (das „dritte Menü“), z. B. Training › Trainingsplan (Mannschaftstraining, Individuelle Spieler, Trainingsgruppen, Langfristig), Jugend › Jugend (A- bis G-Jugend und Alle), Kader › Kader und Transfermarkt › Transfermarkt (Mannschaftsteile), Transfermarkt › Beobachtung, Finanzen › Sponsoring und Fanartikel, Verein › Erfolge sowie Jugend › Jugendwettbewerbe (Altersklassen).
- Die kleine Zahl im Reiter zählt, was dahinter steckt (Spieler, Angebote). Der zuletzt gewählte Reiter bleibt beim Seitenwechsel erhalten.
- Umschalter, die nur den Inhalt **einer Box** ändern (z. B. Kabine › Maßnahmen/Vorfälle, Budget › Aufteilung/Vorjahre), bleiben im Kopf dieser Box.

## Punktesystem
- Das Punktesystem ist **historisch automatisch** und **nicht mehr manuell wählbar**: **2 Punkte pro Sieg bis Saison 1994/95**, **ab Saison 1995/96 automatisch 3 Punkte pro Sieg** (Remis stets 1 Punkt).
- Die Umstellung erfolgt ausschließlich über den Chronik-Meilenstein „3-Punkte-Regel" beim Erreichen der Saison **1995/96** — das wirkt **real auf die Tabellenberechnung**.

## Chronik & Epochen
- Historische Meilensteine (Rückpassregel, Meisterliga, Bosman, FFP, Torlinientechnik, VAR …) werden zur jeweiligen Saison ausgelöst — siehe **Fußball-Chronik** (im Menü Wettbewerbe; öffnet ein großes Fenster mit Suche, Sprung zur aktuellen Saison und Jahrzehnten).`,
  },
  {
    id: 'core-datetime',
    category: 'core',
    title: 'Datum & Zeitzonen (UTC-Regel)',
    keywords: ['utc', 'datum', 'zeitzone', 'kalender', 'bug'],
    body: `## Datumslogik immer in UTC
Alle Datumsberechnungen nutzen **UTC** (\`'T00:00:00Z'\`, \`setUTCDate\`, \`getUTCDate\`).

**Warum:** Mit lokaler Datumsmathematik (z.B. Europe/Berlin, CEST) konnte der Tageswechsel bei der Sommerzeit-Umstellung "hängen bleiben". Durch konsequentes UTC ist der Fortschritt in jeder Zeitzone stabil.

Betroffen: \`engine/calendar.ts\`, \`engine/league.ts\` und jede neue datumsbezogene Logik.`,
  },
  {
    id: 'core-datasets',
    category: 'core',
    title: 'Datensätze & Datensatz-Editor (Modding)',
    keywords: ['datensatz', 'editor', 'modding', 'wettbewerbe', 'perioden', 'trophäe', 'startplätze', 'mod', 'wappen', 'trikot', 'vereine', 'import', 'export', 'json', 'grafikpaket', 'logo', 'zip', 'vereins-id', 'amateur-pool', 'csv', 'rückgängig', 'suche', 'änderungen', 'spielerfotos', 'foto', 'pose', 'spielerbild', 'porträt', 'bibliothek', 'fm1975', 'aktiv', 'speichern'],
    body: `## Was ist ein Datensatz?
Ein Datensatz ist eine einzelne Datei (\`<id>.chronicle\`, JSON mit allen hochgeladenen Bildern), die festlegt, womit ein **neues Spiel** startet: Vereine aller Ligen, Wappen und Trikots, Europa (Länder, Starter der ersten Saison), Chronik-Ereignisse, Ligareformen, Einrichtungen, Mitarbeiter-Rollen, Marketing-Kanäle, Namen und Herkünfte, Wirtschaftskurven und besondere Zeitabschnitte. Der eingebaute Datensatz **Standard (1975)** entspricht den Werten im Code.

## Der Editor
Den Datensatz-Editor öffnest du im Hauptmenü mit **Datensatz-Editor**: Er erscheint direkt im Spiel, **Zurück zum Spiel** oben links führt wieder ins Hauptmenü (deine Arbeitskopie bleibt gesichert). Im Browser ist er auch als eigene Seite unter **/editor/** erreichbar.
- Die Startseite **Datensätze** ist die Verwaltung: oben die **geöffnete Arbeitskopie** (Speichern, Speichern unter …, Exportieren, Im Spiel verwenden) und welcher Datensatz **im Spiel aktiv** ist, darunter die **Bibliothek** aller gespeicherten Datensätze mit Stand (Datum und Uhrzeit), Größe, Zahl der Änderungen gegenüber dem Standard und Zahl der Bilder. Je Datensatz: **Laden**, **Im Spiel verwenden**, **Umbenennen** (die ID bleibt, Spielstände finden ihn weiter), **Duplizieren**, **Exportieren**, **Löschen**. **Neu (vom Standard)** legt eine Kopie des Standards an und speichert sie gleich.
- **Mit KI erstellen:** Unter **Datensätze** stehen Anleitungen (englisch) für KI-Agenten zum Herunterladen: Regeln, alle Felder mit Beispielen, alle erlaubten Codes und fertige Aufträge. Gib sie dem Agenten zusammen mit einer exportierten Datei; das Ergebnis importierst du und prüfst es mit **Prüfen**.
- **Importieren:** Datei wählen oder auf die Seite ziehen (\`.chronicle\` oder \`.json\`, auch gzip-gepackt). Der Editor prüft die Datei und sagt verständlich, was nicht stimmt (leer, kein Datensatz, Spielstand, Grafikpaket, Pflichtteile fehlen). Gibt es die ID schon, wählst du **Ersetzen** oder **Als Kopie importieren**.
- **Bereiche importieren und kombinieren:** **Bereiche importieren …** holt aus einer Datei nur die angekreuzten Bereiche (zum Beispiel Starspieler, Wappen und Trikots oder Chronik) in den geöffneten Datensatz; alles andere bleibt, wie es ist. Dasselbe geht mit **Bereiche übernehmen …** bei jedem Datensatz der Bibliothek, beim Standard setzt es Bereiche zurück. Vorausgewählt sind die Bereiche, die sich unterscheiden. Mehrere Importe nacheinander kombinieren so Bereiche aus verschiedenen Datensätzen. Beim Spielstart stellt **Kombinieren …** im Schritt Land dasselbe ohne Editor zusammen: Grundlage wählen, weitere Datensätze hinzufügen und je Datensatz die Bereiche ankreuzen, die überschreiben sollen. Das Ergebnis liegt als eigener Datensatz in der Bibliothek.
- **Sprache der Inhalte:** In der Seitenleiste wählst du, in welcher Sprache die Texte des Datensatzes (Chronik, Ligen, Einrichtungen, Pressefragen und mehr) gezeigt und bearbeitet werden. Neben den Sprachen des Spiels geht jedes Sprachkürzel, etwa fr oder ja. Der Datensatz trägt die Fassungen selbst mit; im Spiel gewinnen sie gegen die eingebaute Übersetzung, ein leeres Feld zeigt den Text des Spiels.
- Die **Arbeitskopie** sichert sich automatisch im Browser – auch nach dem Schließen geht nichts verloren. Weicht sie vom gespeicherten Stand ab, steht in der Seitenleiste **Ungespeicherte Änderungen**; **Speichern** (Strg+S) legt sie in die Bibliothek. Lädst du mit ungespeicherten Änderungen einen anderen Datensatz, fragt der Editor nach (erst speichern oder verwerfen).
- Jeder Bereich hat einen kurzen Erklärtext. Jahre steuern, **wann** etwas kommt oder verschwindet (z. B. „Ab Jahr“/„Bis Jahr“ bei Einrichtungen, Mitarbeitern und Marketing, Saison bei Chronik und Reformen).
- Links steht die **Seitenleiste** im Look des Spiels: oben der geöffnete Datensatz (Klick = Datensätze), darunter sieben Menüs (Übersicht, Vereine, Spieler, Länder & Ligen, Wettbewerbe, Regeln & Welt, Bilder) – das Menü des gewählten Bereichs ist aufgeklappt –, unten **Speichern**, **Prüfen** und **Exportieren**. Jede Tabelle sortierst du per Klick auf den Spaltenkopf auf- und absteigend (dritter Klick: gespeicherte Reihenfolge).
- **Vereine**: links die Liste aller Vereine eines Landes (oder aller Länder) mit Wappen, Kürzel, Stadt, Liga und Tabellenplatz der gewählten **Saison** und Farben, gefiltert nach Name, Land, Saison und Liga; rechts die **Karteikarte** mit den Reitern **Verein** (Name, Kürzel, Stadt, Farben, Gründung, Stadion und Plätze, Namen im Lauf der Zeit, bei Deutschland/DDR die Startaufstellung 1975/76 mit Ansehen bzw. Stärke), **Ligen** (Verlauf über alle Saisons, je Saison die Liga zum Umstellen, Titel und Europapokal) und **Wappen & Trikots**. Jedes Land ist gleich bearbeitbar; die Namen erscheinen wie im Spiel in der Landessprache, ein eigener Name ersetzt sie. IDs eingebauter Vereine bleiben fest, eigene Vereine bekommen eine änderbare ID.
- **Übersicht › Start** (öffnet sich zuerst): der geöffnete Datensatz mit ID, Name, Autor und Beschreibung sowie den Knöpfen **Speichern**, **Exportieren** und **Datensätze verwalten**; daneben die **Prüfung** mit Zahl der Fehler und Hinweise – ein Klick auf einen Eintrag springt hin. Unten der **Inhalt** je Hauptmenü (Vereine, Spieler, Länder & Ligen, Wettbewerbe, Regeln & Welt, Bilder) mit der Zahl der Änderungen gegenüber dem Standard, ein Klick öffnet das Menü; rechts die **Änderungen** je Bereich, ein Klick zeigt sie gefiltert.
- **Immer aktuelle Spieldaten:** Ein Datensatz enthält deine Änderungen auf Grundlage der Spieldaten. Bekommt das Spiel neue Inhalte (z. B. weitere Starspieler, Vereine oder Saisons), ergänzt der Editor beim Öffnen und das Spiel beim Start ältere Datensätze automatisch – deine Änderungen bleiben, und was du gelöscht hast, bleibt gelöscht.
- **Massenänderung** (Vereine, Starspieler): Kästchen vor jeder Zeile markieren – Umschalt+Klick markiert einen Bereich, das Kästchen im Kopf alle im Filter. Unten erscheint eine Leiste: **Feld** wählen (Starspieler: Sterne, Größe, Erscheinungsjahr, Land, Position, Fuß; Vereine: Liga der gewählten Saison, Plätze im Stadion, Gegründet), bei Zahlen **setzen auf / erhöhen um / senken um**, Wert wählen und **Auf N anwenden**. Die Leiste zeigt vorher, wie viele Einträge sich ändern. **Löschen** (zweiter Klick bestätigt) entfernt alle markierten. Alles lässt sich mit Strg+Z in einem Schritt zurücknehmen.
- **Länder & Ligen › Ligen je Saison**: links alle Länder (Deutschland ist eines davon) mit Zeitraum, Zahl der Vereine und Saisons; rechts die **Karteikarte** des Landes. Reiter **Saison**: mit den Pfeilen die Saison wählen, die 1. und 2. Liga (auf Wunsch in zwei Staffeln) stehen als Listen mit Wappen in der Reihenfolge der Abschlusstabelle – Vereine nach oben/unten schieben, entfernen oder über die **Vereinsauswahl** hinzufügen; dazu Pokalsieger, Finalist und die Europapokal-Teilnehmer der Saison. Eine fehlende Saison legst du mit einem Klick aus der Vorsaison an. Reiter **Land**: Eckdaten und alle Saisons mit Daten im Überblick.
- **Starspieler** (Spieler): links die Liste mit Gesicht, Position, Land, Jahrgang, Sternen und dem Verein zum gewählten **Spielstart**, gefiltert nach Name, Land, Position, Jahrgang und Sternen; rechts die **Karteikarte** des gewählten Spielers mit den Reitern **Person** (Name, Geburt, Land, Position, Sterne, Spielertyp, fester Startverein, Erscheinen), **Werte & Charakter**, **Laufbahn** und **Bilder** (Spielerbild und Fotos). Vereine wählst du überall aus einer Liste mit Wappen und Suche statt Vereins-IDs zu tippen. Die **Laufbahn** ist eine Zeitleiste: jede Station eine Karte (Verein, Datum, Vertrag bis, Ablöse, Wechsel/Leihe/Rückkehr, Jugend), Leihen eingerückt, der rote Punkt markiert die Station beim Spielstart – dort steht er im Kader. Hinweise wie Lücken ohne Verein stehen direkt an der Station. **Regeln & Datei** zeigt die Erklärung, Export/Import der Starspieler-Liste und die Vorgeschichte der übrigen Spieler.
- **Vereine:** erst **Land**, dann **Liga** (Startligen 1975/76 bzw. 1./2. Liga einer Saison der Weltdaten, Vereine ohne Liga, alle Vereine) – so ist jeder Verein der Welt erreichbar. Je Verein eigenes Wappen (PNG/JPG/SVG, auf 256 px verkleinert) und Heim-/Auswärtstrikot (Farben + Muster). Mit **Weiteres Wappen hinzufügen** legst du spätere Wappen an: Jedes ersetzt das vorige ab Saisonbeginn (1. Juli) des eingetragenen Jahres.
- **Grafikpakete:** Bilder nach dem Vereinsnamen benennen, wie er im Spiel steht (\`eng/liverpool-albion.png\`, Landesordner grenzt das Land ein; spätere Wappen \`eng/liverpool-albion@1999.png\`), oder nach der **Vereins-ID** aus der CSV (\`eng-liverpool-rot.png\`, IDs bleiben deutsch), und das Paket als ZIP, Ordner oder einzelne Bilder importieren. Eine \`zuordnung.csv\` (\`datei;id\`) im Paket hat Vorrang; die \`vereine.csv\` der KI-Wappen gilt ebenso als Zuordnung. Vor dem Übernehmen zeigt eine Tabelle jede Datei mit Vorschau, Ziel und Status (neu/ersetzt). **Vorlage-Paket** liefert Anleitung und Liste, **Wappen dieses Datensatzes als Grafikpaket** exportiert alle Wappen zum Weitergeben.
- **Länder & Ligen › Europa & Europapokal**: links alle 40 europäischen Länder (Deutschland ist eines davon) mit Niveau, letzter Entwicklung und Zahl der Europapokal-Sperren, rechts die Karteikarte. Je Land: **Niveau 1975** (Grundstärke der Vereine), **Herkunft der Spielernamen**, **Entwicklung** (Änderung gegenüber 1975 ab einem Jahr, mit Vorschau je Jahrzehnt), **Europapokal-Starter** (Deutschland: feste Teilnehmer der ersten Saison bei Start 1975; sonst die Teilnehmer je Saison unter Ligen je Saison), **Sperren** (Jahre ohne Europapokal) und bei zerfallenen Staaten die **Staatenteilung**.
- **Regeln & Welt**: **Chronik & Regeln**, **Einrichtungen**, **Mitarbeiter** und **Marketing** zeigen links die Liste (Suche, **Neu**, CSV-Export/-Import), rechts die Karteikarte des gewählten Eintrags mit Feldern in Abschnitten (z. B. Ereignis, Wirkung im Spiel, Kennung) und den Knöpfen **Duplizieren** und **Löschen**. **Wirtschaft** und **Zeitabschnitte** zeigen ihre Zeitreihen (Umsatz eines Klubs der 1. Liga, Erlös-Mix, Rekordablösen, Zuschauer-Beschränkungen, TV-Markt) als Kästen mit kurzer Erklärung, **Eintrag** und CSV.
- **Länder & Ligen › Ligasystem & Reformen**: links alle Länder (die 40 Länder der Weltdaten, dann die Länder mit nur 1. Liga), rechts die Karteikarte. Bei Ländern mit Weltdaten zeigt sie die Zeiträume der 1. und 2. Ebene (geändert über Ligen je Saison) und die **Ebene 3 und 4** je Zeitraum mit Staffeln und Mannschaften; diese Ebenen spielen im Hintergrund mit, wenn das Land in der Länderwertung unter den ersten sieben ist. Bei Deutschland stehen zusätzlich die **Startstruktur 1975/76** und die **Ligareformen** mit ihrer Struktur. Länder mit nur 1. Liga haben die **Größe der 1. Liga** je Zeitraum. Jede Änderung lässt sich auf die eingebaute Struktur zurücksetzen.
- **Wettbewerbe**: jeder Wettbewerb – Europapokale, Landespokal, Gipfelpokale je Land, Europäischer Gipfelpokal, Transatlantik-Pokal/Klub-Weltturnier/Kontinentalsieger-Pokal, 1./2. Ebene jeder Liga, Hallenfinale, Jugendwettbewerbe, WM/EM – läuft in **Perioden**, in denen das Reglement gleich bleibt. Links wählst du den Wettbewerb, rechts schaltest du mit Pfeilen, Auswahl oder Zeitleiste durch die Perioden, **teilst** sie, **legst sie zusammen** oder verschiebst ihre Grenzen. Je Periode: Name, Kurzname (Kalender), Trophäe (gezeichnete Form oder eigenes Bild, verkleinert auf 560 px), Startplätze je Rang der Fünfjahreswertung, Pokalsieger-Platz, Wiederholungsspiele im Landespokal, Auswärtstorregel, Punkte je Sieg, Hin-/Rückspiel und Name jeder K.-o.-Runde, beim Gipfelpokal Modus/Heimrecht/Monat/Remis-Regel oder ob er überhaupt stattfindet. Leere Felder = Standard; **wirksam** markiert, was das Spiel wirklich liest, **nur Anzeige** (Teilnehmerzahl, Gruppen, Termine) steht fest.
- **Amateur-Pool je Land:** Orte, aus denen erfundene Amateurvereine entstehen – in Deutschland als Nachrücker, wenn der Pool unter der untersten Liga zu klein wird, in allen Ländern für die tieferen Ligen und den Nachschub, wenn Ligen wachsen. Jedes Land hat eine eigene Liste mit landestypischen Orten, so groß wie sein Ligasystem es braucht; im Editor zeigt jedes Land, ob die Orte reichen.
- **Spielerbild (Porträt)** (Spieler › Spielerbilder & Fotos, und in der Karteikarte jedes Starspielers unter Bilder): ein eigenes Bild je Spieler bzw. Legende, das im Spiel **überall das Gesicht ersetzt** – im Spielerprofil, in allen Listen und Tabellen und im Newscenter. Bild wählen oder in das Feld ziehen; die Vorschau zeigt den Ausschnitt im Kopf-Format der Gesichter (512 × 600), automatisch zentriert – Ziehen verschiebt, Mausrad oder Regler zoomt, **Übernehmen** speichert verkleinert als WebP (sonst JPEG). Zuordnung wie bei den Fotos (Name bzw. Legenden-ID). Im selben Eintrag wählst du auf Wunsch die **Ethnie** des Spielers (Mitteleuropa, Westafrika …) – sie bestimmt, welche Gesichtsbilder er im Spiel bekommt; leer = automatisch.
- **Spielerfotos** (Spieler): eigene Fotos zu Spielern und Starspielern, die das **Newscenter** zeigt, wenn der Spieler erwähnt wird. Beliebig viele Fotos je Spieler (verkleinert auf 720 px, als WebP/JPEG im Datensatz). Je Foto wählst du die **Art**: **Allgemein** passt immer, eine **Pose** (Torjubel, Torschuss, Kopfball, Zweikampf, Torwart-Parade, Abpfiff, Verletzung, Vertrag, Training) nur zum passenden Anlass – z. B. Torjubel nach einem Sieg, Verletzung bei einer Verletzungsmeldung, Vertrag bei Transfer und Verlängerung. Gibt es keine passende Pose, nimmt das Spiel ein allgemeines Foto, sonst das übliche Pressefoto. Spieler entstehen erst im Spiel – deshalb trägst du den **vollen Namen** ein, wie er im Spiel steht (bei Gleichnamigen mit Geburtsjahr oder aktuellem Verein). Starspieler ordnest du über ihre **Legenden-ID** zu oder lädst die Fotos direkt in der Karteikarte des Starspielers (Reiter **Bilder**) hoch – das hält auch, wenn das Talent erst Jahre später erscheint. Bitte nur eigene oder rechtefreie Bilder verwenden.
- **Prüfen** führt in drei Schritten zum fertigen Datensatz: prüfen, Fehler beheben, speichern. Darunter stehen die Fehler (z. B. doppelte IDs, unbekannte Vereine, fehlende Starter) und Hinweise je Eintrag – meldet die Prüfung denselben Verein mehrfach, steht er nur einmal da. Ein Klick springt in den Bereich und hebt die betroffene Zeile hervor. Fehler verhindern das Speichern, Hinweise nicht.
- **Rückgängig / Wiederholen** (Strg+Z, Strg+Umschalt+Z oder Strg+Y) über die letzten 40 Schritte; schnelles Tippen zählt als ein Schritt.
- **Suche** im Kopf (Strg+K oder Strg+F) durchsucht alle Namen, IDs und Texte des Datensatzes; Enter oder Klick springt zum Eintrag – auch zu Vereinen im Ausland (Land und Liga werden passend gewählt).
- **Änderungen** zeigt links den Baum **Wo wurde geändert?** (Bereich › Land › Liga › Verein › Eintrag, je mit der Zahl geänderter Felder, größte Gruppen zuerst; Kaderspieler stehen unter Land › Liga › Verein, Starspieler unter ihrem Land) – so bleiben auch Zehntausende Änderungen ganzer Ligen übersichtlich. Rechts stehen zum gewählten Knoten die Zahl der Felder, **Im Editor öffnen**, **Eintrag zurücksetzen** und **Ganze Gruppe zurücksetzen**, darunter der **Vergleich** Feld / Original / Dein Datensatz mit Zurücksetzen je Feld. Gespiegelte Startvereine (Vereine und Weltdaten) zählen nur einmal.
- **Tabellen:** Häkchen markieren Zeilen (Umschalt-Klick = Bereich, Häkchen im Kopf = alle sichtbaren). Für markierte Zeilen setzt du eine Spalte auf einen Wert (Zahlen auch relativ: \`+5\`, \`-3\`, \`*1,1\`), duplizierst oder löschst sie. **Kopie** dupliziert eine Zeile mit freier ID (\`…-2\`). **CSV-Export/-Import** je Tabelle (Semikolon, Kopfzeile = Feldnamen): Zeilen mit bekannter ID werden geändert, neue angehängt, ungültige Werte gemeldet.
- **Vereins-IDs** in den Ligalisten je Saison lassen sich per Vorschlagsliste anhängen; unbekannte IDs sind rot markiert.
- **Exportieren** lädt die Datei herunter (zum Sichern oder Teilen – alle Daten und Bilder in einer Datei), **Speichern** legt den Datensatz in die Bibliothek, die auch das Spiel benutzt.

## Im Spiel
Gespeicherte oder importierte Datensätze erscheinen im Editor unter **Übersicht › Datensätze** und bei **Neues Spiel**. Der mit **Im Spiel verwenden** markierte Datensatz ist bei **Neues Spiel** vorausgewählt und als aktiv gekennzeichnet; du kannst dort trotzdem einen anderen wählen. Speichert der Editor in einem anderen Fenster, sieht das Spiel die neue Fassung sofort. Ein Spielstand merkt sich die ID seines Datensatzes und wendet ihn beim Laden erneut an. Vereine und Kader stecken im Spielstand selbst; Tabellen wie Chronik, Mitarbeiter oder Marketing kommen aber aus dem Datensatz – überschreibst du einen Datensatz mit gleicher ID, gelten solche Änderungen auch für dessen Spielstände. Für Experimente lieber eine neue ID wählen. Fehlende Felder fallen auf den Standard zurück.

## Grenzen
Wirkungen von Einrichtungen sowie die Übergangsregeln der vier eingebauten Ligareformen bleiben im Spiel fest (verknüpft über Schlüssel bzw. Reform-ID). Reformen mit eigener ID bauen die Ligapyramide noch nicht um. Bitte nur erfundene Namen für Vereine, Spieler und Stadien verwenden. Das genaue Format steht in \`docs/specs/DATASET_SPEC.md\`.`,
  },

  // ---------------------------------------------------------------------------
  // LIGASTRUKTUR & AUF-/ABSTIEG
  // ---------------------------------------------------------------------------
  {
    id: 'leagues-structure',
    category: 'leagues',
    title: 'Ligastruktur & Ebenen',
    keywords: ['liga', 'ebene', 'tier', '2. liga', 'nord', 'süd', 'staffel', 'ligasystem', 'struktur'],
    body: `## Mehrstufiges Ligasystem
Das Spiel bildet ab 1975/76 mehrere **Ebenen** (Tiers) ab. Die Datenstruktur ist bewusst erweiterbar, damit spätere Reformen (eingleisige 2. Liga, 3. Ebene, DDR-Ligen) ohne Bruch andocken können.

- **Ebene 1 — 1. Liga:** 18 Vereine, 34 Spieltage. Reale Teilnehmer der Saison 1975/76, rechtssicher als Städtenamen.
- **Ebene 2 — 2. Liga (1975/76 zweigleisig):** **Staffel Nord** (20 Vereine) + **Staffel Süd** (20 Vereine), je 38 Spieltage.

## Vereine der 2. Liga
Die 2.-Liga-Vereine sind reine **Städtenamen** (rechtssicher, keine geschützten Vereinsnamen/Logos):
- **Belegte reale Standorte 1975/76** — Nord u. a. Berlin, Dortmund, Münster, Wuppertal; Süd u. a. Saarbrücken, Nürnberg, Mainz, Schweinfurt, Reutlingen, Völklingen, Bad Kreuznach.
- **Klar fiktive Platzhalter** aus kleineren realen Städten ohne bekannten Profiverein — z. B. Lüdenscheid, Goslar, Detmold, Buxtehude (Nord); Kempten, Rosenheim, Landshut, Passau (Süd).

Jeder 2.-Liga-Verein hat nur eine aggregierte **Stärke** + **Farben** + generisches Wappen — **keinen vollen Kader**. Erst beim Aufstieg in die Spielerliga wird ein vollständiger Kader generiert.

## Tabellen-Ansicht
Im Bereich **Tabelle** schaltest du oben zwischen **1. Liga**, **2. Liga Nord** und **2. Liga Süd** um. Deine aktuelle Liga ist mit **** markiert und vorausgewählt.

## Single Source of Truth
Ligadaten leben in \`src/data/generate.ts\` (Seeds: \`CLUB_SEEDS\`, \`SECOND_LIGA_NORD_SEEDS\`, \`SECOND_LIGA_SUED_SEEDS\`) und im Ligamodul \`src/engine/leagues.ts\` (Typen \`SimClub\`, \`LeagueDivision\`, \`LeagueSystem\`).`,
  },
  {
    id: 'leagues-simulation',
    category: 'leagues',
    title: 'Vereinfachte Simulation der Nicht-Spieler-Ligen',
    keywords: ['simulation', 'stärke', 'performant', 'sim', 'nicht-spieler', 'ki', 'spieltag', 'engine'],
    body: `## Zwei Simulationsstufen
- **Deine Liga (volle Match-Engine):** Nur die Liga/Staffel, in der dein Verein aktuell spielt, wird mit der vollständigen Match-Engine (Minutenevents, Fitness, Finanzen …) berechnet.
- **Alle anderen Ligen/Staffeln (Stärke-Simulation):** Werden **performant** pro Spieltag rein aus den aggregierten Stärken plus Zufall berechnet (schnelle Torermittlung, Heimvorteil). Kein Tick-Lag, keine Kaderpflege.

## Ablauf
- Jede Sim-Staffel spielt nach ihrem **eigenen Spielplan**: Sobald der Termin eines Spieltags erreicht ist, wird er berechnet (\`advanceDivisionsTo\` → \`advanceDivision\`) und die Tabelle aktualisiert. So hat die 2. Liga ihre eigenen englischen Wochen und die DDR-Oberliga ihre lange Winterpause bis Ende Februar (Artikel „Winterpause“).
- Am Saisonende werden restliche Sim-Spieltage automatisch fertig simuliert (\`flushDivision\`), bevor Auf-/Abstieg berechnet wird.
- Die Ergebnisse sind **deterministisch** (seed-basierter RNG pro Staffel & Spieltag).

## Umbau bei Auf-/Abstieg
Es gilt strikt: **Nur die Spielerliga hat volle Kader.** Bei jedem Saisonwechsel wird abgeglichen:
- Verein steigt **in** die Spielerliga auf → voller Kader wird generiert (\`buildProClub\`; ab der 3. Ebene eine Stufe schwächer, mit kleinerem Stadion und weniger Geld).
- Verein verlässt die Spielerliga → wird auf einen aggregierten \`SimClub\` reduziert (Stärke = Ø-Overall des bisherigen Kaders), Kader wird freigegeben.`,
  },
  {
    id: 'leagues-promotion',
    category: 'leagues',
    title: 'Auf- und Abstiegsregeln',
    keywords: ['aufstieg', 'abstieg', 'playoff', 'relegation', 'meister', 'saisonwechsel', 'wiederaufstieg'],
    body: `## Regelwerk (ab 1975/76)
Am Saisonende (Übergang zur Folgesaison) gilt:

- **Absteiger 1. Liga:** die **letzten 3** der Abschlusstabelle steigen in die 2. Liga ab.
- **Aufsteiger 2. Liga:**
  - Der **Meister der Staffel Nord** steigt direkt auf.
  - Der **Meister der Staffel Süd** steigt direkt auf.
  - Zusätzlich spielen die beiden **Staffel-Zweiten** ein **Aufstiegs-Playoff** (Hin-/Rückspiel, deterministisch simuliert) um den **dritten** Aufstiegsplatz.
- Ergebnis: **3 rauf / 3 runter**, die 1. Liga bleibt konstant bei **18** Vereinen.

## Staffeln bleiben bei 20
Die 3 Absteiger füllen die 2. Liga wieder auf: Sie werden so verteilt, dass **jede Staffel wieder 20 Vereine** hat (die Staffel, die zwei Aufsteiger abgegeben hat, erhält zwei Absteiger; die andere einen).

## Dein Verein steigt mit
- Steigt dein Verein auf oder ab, **folgt die volle Match-Engine deinem Verein** in die neue Liga/Staffel. Spielplan, Tabelle und Landespokal-Feld passen sich automatisch an (18 → 34 Spieltage bzw. 20 → 38 Spieltage).
- Du erhältst eine Vorstands-Nachricht zum Auf- bzw. Abstieg; eine Sportredaktions-Meldung fasst alle Auf-/Absteiger zusammen.

## Dritte Ebene 1975–1994: Amateurligen und Oberligen
Unter der 2. Liga spielen von Anfang an **acht regionale Staffeln** – bis 1977/78 als **Amateurliga**, ab 1978/79 als **Oberliga**: Nord, Berlin, Westfalen, Nordrhein, Südwest, Hessen, Baden-Württemberg und Bayern (je 18 Vereine, Berlin 16). Du kannst dort auch starten (Neues Spiel › Verein).
- **1975–1981:** Jeder Staffelmeister steigt in die 2. Liga seiner Region auf (Nord: Nord, Berlin, Westfalen, Nordrhein; Süd: Südwest, Hessen, Baden-Württemberg, Bayern). Die 2. Liga Nord bzw. Süd gibt dafür ebenso viele Letzte ab.
- **1981–1991:** Die acht Meister spielen in einer **Aufstiegsrunde** (geloste Duelle, Stärke + Glück) um **vier** Plätze, aus der 2. Liga steigen vier ab.
- **1991–1994:** Die Berliner gehen in der **Oberliga Nordost** auf (mit den DDR-Vereinen); drei Meister steigen über die Aufstiegsrunde auf.
- **Zweite Mannschaften** der Profivereine dürfen in den Oberligen spielen und Meister werden, steigen aber nie in die 2. Liga auf – dann rückt der Nächste nach.
- Vereinfacht: 1975–78 gab es eigentlich 15 Amateurligen; im Spiel sind es schon dieselben acht Gruppen wie danach. Den Nordosten 1991–94 spielt eine Staffel statt drei.

## Amateurligen: Tausch mit dem Vereins-Pool
Unterhalb der untersten simulierten Liga liegen die **Amateurligen** als Vereins-Pool (vor 1994 die Verbandsligen unter den Oberligen): ehemalige Oberhaus-Klubs, Absteiger und Amateurvereine der Region. Jede Saison tauschen die Schlechtesten der untersten Liga mit den stärksten Pool-Vereinen ihrer Region – bei zwei Staffeln **je 4**, eingleisig **3**, ab drei Staffeln **je 2**. Wer in den Pool fällt, kann später zurückkehren; steigt ein Pool-Verein bis in deine Liga auf, bekommt er wie jeder Aufsteiger einen vollen Kader. Ligareformen besetzen neue Plätze zuerst aus dem Pool, erst danach mit fiktiven Platzhaltern.

## Ausblick
Die historischen Ligareformen (Amateur-Oberligen **1978/79**, eingleisige 2. Liga **1981/82**, Regionalliga **1994/95**, zweigleisige Regionalliga **2000/01**, 3. Liga **2008/09**, fünf Regionalliga-Staffeln **2012/13**) sind als datengetriebenes **Reformsystem** umgesetzt und greifen automatisch beim jeweiligen Saisonwechsel — Details siehe Artikel „Ligareformen (historischer Umbau)“. Die DDR-Integration 1991/92 dockt als weiterer Reform-Datensatz an.`,
  },

  {
    id: 'leagues-reforms',
    category: 'leagues',
    title: 'Ligareformen (historischer Umbau)',
    keywords: ['reform', 'reformen', 'umbau', 'struktur', '1981', '1994', '2008', '2012', 'eingleisig', 'staffel', 'südwest', 'bayern', 'nordost', 'relegation', 'aufstiegsrunde', 'regionalliga', '3. liga', 'platzhalter', 'migration', 'saisonwechsel'],
    body: `## Was ist das Reformsystem?
Die deutsche Ligastruktur hat sich über die Jahrzehnte mehrfach umgebaut. Diese historischen Umbauten sind im Spiel als **atomare Reform-Datensätze** hinterlegt. Jeder Datensatz beschreibt:

- **Wirksame Saison** – ab wann der Umbau greift (z. B. 1981/82).
- **Titel & Beschreibung** – was sich ändert.
- **Betroffene Ebenen** – welche Ligastufen berührt werden.
- **Qualifikationsregel** – nach welcher sportlichen Regel die bestehenden Vereine der neuen Struktur zugeordnet werden.
- **Ziel-Struktur** – die vollständige Soll-Pyramide (Ligen, Staffeln, Sollgrößen) ab dieser Saison.

## Ablauf beim Saisonwechsel
Steht zur neuen Saison eine noch nicht angewandte Reform an, führt die Engine – **integriert in den normalen Auf-/Abstieg** – diese Schritte aus:

1. Alte Saison abschließen (alle Endtabellen stehen fest).
2. Sportliche Qualifikanten nach der Reformregel bestimmen.
3. Aufstiegs-/Playoff-Runden (vereinfacht) auflösen.
4. Lizenzprüfung (vereinfacht: **sportlich qualifiziert = lizenziert**).
5. Reformbedingte Zusatz-Qualifikation.
6. Vereine nach ihrer **Region** den Staffeln zuweisen: Jede Stadt gehört zu einem Landesverband; fehlt eine Staffel ihrer Region, nimmt die nächstliegende sie auf (z. B. 2008–2012 Nordost → Nord, Rheinland-Pfalz/Saarland → West; ab 2012 Hessen/Baden-Württemberg → Südwest).
7. Sollgrößen prüfen: fehlende Plätze mit **klar fiktiven Platzhaltervereinen** auffüllen (erkennbar erfundene Städtenamen wie „FC Musterstadt“, „SV Beispielheim“) **oder** überzählige Vereine dokumentiert entfernen.
8. Neue Spielpläne der neuen Struktur erzeugen.
9. Alte Tabellen ersetzen und eine **Chronik-Meldung** zur Reform auslösen.

**Dein Verein ist geschützt:** Auch bei einer Reform, die Vereine aus der Simulation entfernt, fällt dein eigener Verein nie heraus – er wird notfalls in die unterste Ebene übernommen.

## Reform 1981/82 – Eingleisige 2. Liga
Die beiden Staffeln **Nord und Süd** der 2. Liga werden zu **einer eingleisigen 2. Liga mit 20 Vereinen** (38 Spieltage) zusammengeführt.
- **Qualifikation:** die **besten 10** jeder Staffel (Nord + Süd) der Saison 1980/81, abzüglich der Aufsteiger in die 1. Liga, ergänzt um die 3 Erstliga-Absteiger.
- Alle übrigen 2.-Liga-Vereine steigen in die **Oberliga ihrer Region** ab; in diesem Jahr steigt aus den Oberligen niemand auf. Zu volle Oberligen geben ihre Letzten an die Amateurligen ab.
- Ab 1982 spielen die acht Oberliga-Meister eine **Aufstiegsrunde** um vier Plätze.

## Reform 1978/79 – Amateur-Oberligen
Aus den acht Amateurligen werden die **Amateur-Oberligen** (Nord, Berlin, Westfalen, Nordrhein, Südwest, Hessen, Baden-Württemberg, Bayern). Die Vereine bleiben in ihrer Staffel, nur der Name ändert sich.

## Reform 1991/92 – Oberliga Nordost
Mit der Wiedervereinigung kommt der Nordosten dazu: Die DDR-Vereine ohne Platz in der 1./2. Liga bilden mit den **vier besten Berlinern** die **Oberliga Nordost**; die Oberliga Berlin endet, ihre übrigen Vereine gehen in die Amateurligen. Die sieben West-Oberligen spielen weiter.

## Reform 1994/95 – Regionalliga als 3. Ebene
Unterhalb der 2. Liga entsteht eine neue **dritte Ebene: die Regionalliga mit vier Staffeln** (Nord, Nordost, West, Süd) zu je 18 Vereinen.
- **Besetzung:** Die Vereine der Oberligen qualifizieren sich über ihren Tabellenplatz 1993/94 (Meister zuerst) für die Regionalliga ihrer Region (Nord, Nordost, West mit Südwest, Süd mit Hessen/Baden-Württemberg/Bayern); wer keinen Platz bekommt, bleibt in den Amateurligen. Fehlende Plätze füllen Pool-Vereine, notfalls Platzhalter.
- **2. Liga mit 18 Vereinen:** Zugleich schrumpft die 2. Liga von 20 auf **18 Vereine (34 Spieltage)**. In der Umbau-Saison steigen deshalb **fünf** Zweitligisten in die Regionalliga ab, drei Oberliga-Meister steigen über die Aufstiegsrunde auf.
- Ab jetzt ist Auf-/Abstieg zwischen 2. Liga und Regionalliga möglich: bis 1999/2000 steigen die vier Staffelmeister auf und vier Zweitligisten ab.
- **Ältere Spielstände** mit 20 Zweitligisten nach 1994 verkleinern die 2. Liga beim nächsten Saisonwechsel: Es steigen entsprechend mehr ab.

## Reform 2000/01 – Regionalliga nur noch zweigleisig
Die Regionalliga schrumpft von vier auf **zwei Staffeln zu je 18**: **Nord** (Norden, Nordosten, Nordrhein-Westfalen) und **Süd** (Bayern, Baden-Württemberg, Hessen, Rheinland-Pfalz, Saarland).
- Die Saison 1999/2000 zählt als Qualifikation: Nach Auf- und Abstieg werden alle Vereine der dritten Ebene nach Region verteilt; hat eine Region mehr Vereine als Plätze, steigen die Schwächsten in die Amateurligen ab.
- Ab jetzt steigen **je Staffel zwei** in die 2. Liga auf, aus der 2. Liga steigen vier ab.

## Reform 2008/09 – Einführung der 3. Liga
Zwischen 2. Liga und Regionalliga wird eine neue, **eingleisige 3. Liga mit 20 Vereinen** eingezogen; die Regionalliga rückt auf **Ebene 4** – mit nur noch **drei Staffeln zu je 18**: **Nord** (Norden und Nordosten), **West** (Nordrhein-Westfalen, Rheinland-Pfalz, Saarland) und **Süd** (Bayern, Hessen, Baden-Württemberg).
- **Qualifikation:** die **besten zehn** beider bisherigen Regionalliga-Staffeln (2007/08) bilden die 20 Startplätze der 3. Liga (vereinfachte Lizenzprüfung).
- Die übrigen Vereine bilden nach Region die neue viertklassige Regionalliga. Hat eine Region mehr Vereine als Plätze (z. B. der Nordosten), steigen die Schwächsten in die Amateurligen ab; fehlende Plätze kommen aus den Amateurligen der Region, notfalls fiktive Platzhalter.
- **Auf-/Abstieg:** die drei Meister steigen in die 3. Liga auf, drei steigen ab. Zwischen 2. und 3. Liga steigen zwei direkt auf und ab, der Drittletzte der 2. Liga spielt die Relegation gegen den Dritten der 3. Liga (Artikel „Relegation & Play-offs“).

## Reform 2012/13 – Regionalliga mit fünf Staffeln
Die Regionalverbände übernehmen die vierte Ebene: **Nord** (Niedersachsen, Bremen, Hamburg, Schleswig-Holstein, 18 Vereine), **Nordost** (Berlin und die neuen Länder, 16), **West** (Nordrhein-Westfalen, 20), **Südwest** (Rheinland-Pfalz, Saarland, Hessen, Baden-Württemberg, 18) und **Bayern** (20).
- Die bisherigen Regionalligisten werden nach Region verteilt, die zusätzlichen Plätze gehen an die stärksten Amateurvereine der Region.
- **Aufstieg:** nur noch **drei Plätze** für fünf Staffeln. Die fünf Meister und der **Vizemeister Südwest** spielen in drei gelosten Duellen um den Aufstieg; aus der 3. Liga steigen drei ab.
- **Vereinfachungen:** Südwest hat 18 statt historisch 19 Vereine (der Spielplan braucht gerade Zahlen). Die Aufstiegsrunde wird nicht als eigene Spiele ausgetragen, sondern nach Stärke mit etwas Glück entschieden. Die späteren Sonderregeln (ab 2018/19 Südwest-Meister direkt, wechselnde Direktaufsteiger ab 2020) sind nicht abgebildet.
- **Absteiger nach Region:** Wer aus der 3. Liga absteigt, kommt in die Staffel seiner Region. Bekommt eine Staffel dadurch mehr Vereine, steigen dort entsprechend mehr in die Amateurligen ab; fehlt einer, rückt ein Amateurverein der Region nach.

## Ältere Spielstände
Spielstände aus früheren Versionen mit der Regionalliga **Nord/Nordost/Süd** ab 2008 spielen ihre laufende Saison unverändert zu Ende. Beim nächsten Saisonwechsel werden die Staffeln nach Region auf die gültige Struktur (bis 2011/12 Nord/West/Süd, danach die fünf Staffeln) umverteilt. Ist eine Staffel überfüllt, steigen ihre Schwächsten in die Amateurligen ab, fehlende Plätze rücken aus den Amateurligen der Region nach; dein eigener Verein wird immer eingeteilt.

Spielstände vor 1994 ohne die Amateurligen/Oberligen bekommen sie beim nächsten Saisonwechsel: Die Letzten der 2. Liga steigen in die neuen Staffeln ab (so viele wie sonst in den Unterbau), die übrigen Plätze besetzen Vereine aus den Amateurligen der Region.

## Nur die Spielerliga spielt „echt“
Wie im übrigen Spiel gilt: **nur deine eigene Liga** nutzt die volle Match-Engine. Alle zusätzlichen und neuen Ebenen werden **performant per Stärke simuliert**.

## Erweiterbar
Das System ist bewusst datengetrieben: weitere Reformen (z. B. die **DDR-Integration 1991/92**) lassen sich als zusätzlicher Reform-Datensatz ergänzen, ohne die Kernlogik zu ändern. Staffeln werden über ihre Kennung (Nord, Nordost, West, Südwest, Süd, Bayern) gefunden, nicht über feste Namen.`,
  },

  {
    id: 'leagues-reforms-abroad',
    category: 'leagues',
    title: 'Ligareformen im Ausland',
    keywords: ['reform', 'ausland', 'ligagröße', 'aufsteiger', 'absteiger', 'england', 'italien', 'spanien', 'frankreich', 'portugal', 'niederlande', 'ligennamen', 'landessprache', '1. league', '1. ligue', '1. lega', '1. división', 'staffel', 'struktur', 'heimatland', 'amateure', 'amateur-pool', 'los', 'geschlossen', 'zone', 'nord', 'süd', 'mitte', 'mehrgleisig', 'zweigleisig', '3. liga', '4. liga', 'dritte liga', 'vierte liga', 'ebene', 'tiefe', 'länderwertung', 'namen'],
    body: `## Ligen wachsen und schrumpfen – auch im Ausland
Auch außerhalb Deutschlands haben sich die Ligen über die Jahrzehnte verändert. Das Spiel liest die **Größe jeder Liga und die Zahl der Auf- und Absteiger je Saison** aus den Weltdaten ab und stellt beim Saisonwechsel genau diese Struktur her – für alle Länder im Hintergrund und für dein Heimatland, wenn du außerhalb Deutschlands spielst.

Einige Beispiele:
- **England:** 1. Liga 22 Vereine, 1987/88 kurz 21 (im Spiel 20), ab 1991/92 wieder 22, ab 1995/96 **20** – 1994/95 steigen deshalb vier ab und nur zwei auf. Die 2. Liga wächst 1988/89 auf 24.
- **Italien:** 16 Vereine bis 1987/88, dann **18**, ab 2004/05 **20**.
- **Spanien:** 18, ab 1987/88 **20**, 1995/96 und 1996/97 **22**, danach wieder 20.
- **Frankreich:** 2. Liga bis 1992/93 in zwei Staffeln, ab 1993/94 eine Liga mit 22; 1. Liga 1997–2002 und ab 2023/24 mit 18.
- **Portugal:** 16, 1987/88 kurz 20, Anfang der 90er zwischen 18 und 20.

## So funktioniert es
- **Wächst eine Liga**, steigen mehr auf als ab; **schrumpft sie**, steigen mehr ab. Gleiches gilt zwischen 2. Liga und Unterbau (Amateurvereine des Landes).
- **Wann nichts in den Daten steht** (nach 2025, Länder ohne 2. Liga in den Daten), bleibt die zuletzt bekannte Größe; auf- und absteigen dann so viele wie in einem normalen Jahr.
- **Ungerade Ligagrößen** (19, 21 …) rundet das Spiel auf die nächste gerade Zahl ab, weil der Spielplan eine gerade Zahl braucht.
- **Mehrere Staffeln der 2. Liga:** Jede Staffel ist eine eigene Liga und wird Spieltag für Spieltag gespielt – mit Tabelle, Begegnungen und Torschützen, im Hintergrund wie in deinem Heimatland. Zwei Staffeln heißen Nord und Süd, drei Nord, Mitte und Süd. In den Weltdaten sind das Frankreich bis 1992/93 (2 × 18), Portugal bis 1989/90 (drei Zonen mit 16, ab 1988/89 mit 18 Vereinen) und Deutschland im Hintergrund 1975/76–1980/81 sowie 1991/92.
- **Aufstieg aus mehreren Staffeln:** Zuerst steigen die Staffelsieger auf, dann – wenn es historisch mehr Aufsteiger gab – die Zweiten (der stärkste zuerst). Absteiger aus der 1. Liga kommen in die Staffel ihrer Region, in den Unterbau steigen die Letzten jeder Staffel ab.
- **Staffel eines Vereins:** Er bleibt in seiner Staffel. Neue Vereine (Absteiger, Aufsteiger aus dem Unterbau) kommen in die Staffel, in der sie laut den Weltdaten zuletzt spielten bzw. in der die Vereine ihrer Stadt spielen; ist sie voll, in die Staffel mit den meisten freien Plätzen.
- **Zusammenlegen und Aufteilen:** Wird aus mehreren Staffeln eine Liga (Frankreich 1993/94, Portugal 1990/91), spielen ab dann alle in einer Liga; die Überzähligen steigen in den Unterbau ab. Wird eine Liga aufgeteilt, verteilt das Spiel alle Zweitligisten nach Region auf die Staffeln.
- **Zweite Mannschaften** folgen weiter den Regeln ihres Landes (nie über der ersten Mannschaft).

## 3. und 4. Liga in den stärksten Ländern
Wie tief ein Land simuliert wird, hängt von seinem **Rang in der Länderwertung** (Ligaruf) ab – Deutschland zählt mit:
- **Rang 1–8:** Ligen bis zur **4. Ebene**, z. B. England mit 3. und 4. League, Spanien mit 3. und 4. División (bis zu vier Staffeln), Italien mit 3. und 4. Lega, dazu je nach Epoche Jugoslawien, die Sowjetunion, Schottland, die Türkei, Russland oder die Ukraine.
- **Rang 9–14:** bis zur **3. Ebene**, z. B. Österreich, die Schweiz, Griechenland, Polen, Rumänien, Tschechien, Schweden, Norwegen und Dänemark. **Übrige Länder:** 1. und 2. Liga wie bisher.
- Die Tiefe steht beim Spielstart fest (so, wie sie ein 1975 begonnenes Spiel bis dahin hätte) und wird **alle fünf Jahre** neu geprüft. Eine Ebene kommt dazu, sobald der Rang reicht, und bleibt danach für immer bestehen – auch wenn das Land in der Wertung zurückfällt. Eine Liga verschwindet also nie mitten im Spiel.
- **Staffeln und Größen** folgen der Geschichte des Landes, die Namen dem Schema unten. Vereinfachung: höchstens **vier Staffeln** je Ebene (Spanien hatte zeitweise 18 Tercera-Staffeln), regional verschiedene Staffelgrößen gelten als 16.
- **Vereine:** Echte Daten gibt es nur für die 1. und 2. Liga. Darunter spielen zuerst die übrigen Vereine des Landes aus den Weltdaten (die irgendwann einmal oben waren), danach Vereine aus Städten des Landes – benannt nach der Stadt, bei einem zweiten Verein mit Farbe.
- **Auf- und Abstieg** zwischen allen Ebenen: Die Staffelsieger steigen zuerst auf, dann die Zweiten (der stärkste zuerst); aus jeder Staffel steigen die Letzten ab, die unterste Ebene tauscht mit dem Unterbau. Ändert sich die Struktur, steigen entsprechend mehr oder weniger auf und ab.
- **Amateure unter den Ligen:** Unter der untersten angezeigten Liga stehen die Amateurvereine des Landes im **Amateur-Pool**. Sie spielen eine gedachte Saison ohne Spielplan; wer aufsteigt, entscheidet am Ende das **Los – gewichtet nach der Stärke der 1. Mannschaft**. Favoriten kommen meist hoch, aber nicht immer (4 Punkte mehr Stärke ≈ knapp dreifache Chance).
- **Wie viele aufsteigen dürfen**, folgt der Geschichte des Landes – je Staffel, z. B. Spanien 4 in jede Tercera-Staffel, Italien 2–4, Frankreich 2–3. **Geschlossene Ligen** nehmen keine Amateure auf: Schottlands Profiligen bis 2014 (danach ein Aufsteiger), Englands 4. Liga bis 1986 (Wiederwahl). Neue Vereine kommen dort nur, wenn eine Liga aufgestockt wird. Das Ligensystem zeigt am Amateur-Pool, ob ein Aufstieg möglich ist.
- Die tieferen Ligen spielen **Spieltag für Spieltag** mit Tabelle und Begegnungen (Wettbewerbe › Liga, Gruppen „3. Ebene“/„4. Ebene“), stehen in der Ligapyramide und in den Platzierungen der Vereinsprofile. Ihre Vereine haben im Spiel **keine Kader** – deshalb gibt es dort keine Torschützen und Karten, und die Ergebnisse bleiben nur für die letzten drei Saisons gespeichert.

Ältere Spielstände laufen weiter; die neue Struktur – auch die Aufteilung der 2. Liga in Staffeln und die tieferen Ligen – gilt ab dem nächsten Saisonwechsel.

## Ligennamen in der Landessprache
Jede Liga im Ausland heißt nach ihrer **Ebene und dem Wort der Landessprache** – ohne geschützte Markennamen der echten Ligen, aber sofort erkennbar:

| Land | Ligen |
|---|---|
| England, Schottland, Wales, Nordirland, Irland | 1. League, 2. League, 3. League … |
| Frankreich, Luxemburg | 1. Ligue, 2. Ligue … |
| Belgien, Malta | 1. Division … |
| Italien | 1. Lega, 2. Lega … |
| Spanien | 1. División … · Portugal: 1. Divisão … |
| Niederlande | 1. Divisie … |
| Schweden · Norwegen · Dänemark · Finnland · Island | 1. Divisionen · 1. Divisjon · 1. Division · 1. Divisioona · 1. Deild |
| Sowjetunion, Russland · Ukraine | 1. Divizion · 1. Liha |
| Jugoslawien · Serbien, Kroatien, Tschechien, Slowakei, Polen, Österreich, Schweiz, Israel | 1. Savezna Liga · 1. Liga |
| Ungarn · Rumänien · Bulgarien · Albanien | 1. Osztály · 1. Divizia · 1. Grupa · 1. Kategoria |
| Griechenland · Zypern · Türkei | 1. Ethniki · 1. Katigoria · 1. Lig |

- **Staffeln** tragen den Zusatz in der Landessprache: zwei Staffeln Nord/Süd (North/South, Nord/Sud, Norte/Sur …), drei Nord/Mitte/Süd, ab vier „Group 1“, „Groupe 2“, „Grupo 3“ ….
- **Deutschland** behält 1. Liga, 2. Liga, 3. Liga und Regionalliga, die **DDR** DDR-Oberliga und DDR-Liga.
- Nicht simulierte, regional zersplitterte Amateurebenen behalten in der Ligapyramide ihren beschreibenden Namen (z. B. „Regional Preferente“, „Distritais“).
- Spielst du **außerhalb Deutschlands**, heißen auch deine eigenen Ligen so (z. B. 1. League in England). Ältere Spielstände bekommen die Namen beim Laden; Vereine, Tabellen und Ergebnisse bleiben unverändert.`,
  },

  {
    id: 'leagues-ddr',
    category: 'leagues',
    title: 'DDR-Ligen & Wiedervereinigung 1991/92',
    keywords: ['ddr', 'oberliga', 'ddr-liga', 'ost', 'osten', 'wiedervereinigung', 'wende', 'nofv', '1991', 'karl-marx-stadt', 'chemnitz', 'dresden', 'rostock', 'ostberlin', 'mauerfall', 'fdgb-pokal', 'mark der ddr', 'heimatland ddr'],
    body: `## Parallele DDR-Ligapyramide (bis 1991/92)
Von Saisonstart 1975/76 an läuft **parallel** zum bundesdeutschen Ligasystem eine eigene DDR-Ligapyramide:

- **DDR-Oberliga** – oberste DDR-Ebene, **14 Vereine**.
- **DDR-Liga** – vereinfachter Unterbau, eine Staffel (**16 Vereine** aus den Weltdaten, ohne Daten 12).

Jede Saison steigen die **zwei Letzten der Oberliga** ab und die **zwei Besten der DDR-Liga** auf; die zwei Letzten der DDR-Liga tauschen mit dem DDR-Pool (u. a. Stralsund, Stendal, Steinach, Neubrandenburg, Gera, Eisenhüttenstadt).

Beide werden – wie alle Nicht-Spielerligen – **performant per Stärke simuliert** und haben ihre **eigenen Tabellen**. Im Bereich **Tabelle** lassen sie sich über den Liga-Umschalter auswählen (klar beschriftet als „DDR-Oberliga“ / „DDR-Liga“).

## Rechtssichere Städtenamen
Alle Vereine tragen reine **Städtenamen** (keine geschützten realen Vereinsnamen/Logos). Die Oberliga entspricht dem echten Teilnehmerfeld **1975/76**: **Dresden, Berlin (Ost), Magdeburg, Jena, Leipzig, Frankfurt (Oder), Erfurt, Halle, Karl-Marx-Stadt, Zwickau, Aue, Riesa, Leipzig Grün, Cottbus**. „**Berlin (Ost)**“ ist klar von West-Berlin unterschieden. In der DDR-Liga spielen u. a. Rostock, Brandenburg und Berlin Köpenick; die restlichen Plätze füllen **klar fiktive Platzhalterstädte**.

## Zeit-korrekte Umbenennung (Chemnitz ↔ Karl-Marx-Stadt)
Historische Umbenennungen werden über eine **kanonische Identität** (\`canonicalId\`) plus **historischen Namen** (\`historicalName\`) und **Umbenennungsjahr** (\`renamedYear\`) modelliert. Beispiel **Chemnitz**: bis 1989 wird der Verein als **„Karl-Marx-Stadt“** angezeigt, ab 1990 als **„Chemnitz“** – die Tabelle zeigt stets den zum Spieljahr passenden Namen.

## Reform 1991/92 – Deutsche Wiedervereinigung im Fußball
Zur Saison **1991/92** wird das DDR-System in die gesamtdeutsche Pyramide integriert (Chronik-Meldung **„Deutsche Wiedervereinigung im Fußball“**). Nach dem DDR-Oberliga-Endstand der Vorsaison:

- **Platz 1–2 → 1. Liga** (historisch Rostock + Dresden). Die 1. Liga wird dafür **einmalig auf 20 Vereine** (38 Spieltage) vergrößert.
- **Platz 3–6 → 2. Liga** (direkt: Erfurt, Halle, Chemnitz, Jena).
- **Platz 7–8 → 2. Liga** über eine Aufstiegsrunde (z. B. Leipzig, Brandenburg).
- **Restliche DDR-Oberliga + komplette DDR-Liga → Oberliga Nordost** als **dritte Ebene** (Staffel Nordost). 1991/92 gibt es noch **keine** Regionalliga – diese kommt erst mit der Reform **1994/95**, in die die Oberliga Nordost dann übergeht.

Die separat geführte DDR-Struktur wird damit **aufgelöst**; die Ost-Vereine sind ab sofort Teil des gesamtdeutschen Auf-/Abstiegs.

## Normalisierung 20 → 18
Die einmalig vergrößerte 1. Liga (und die vergrößerte 2. Liga) werden **ab der Folgesaison 1992/93** durch den regulären Auf-/Abstieg wieder auf ihre **Sollgrößen** (18 bzw. 20) zurückgeführt: In jener Saison steigen entsprechend **mehr Vereine ab** als sonst (übergroße Ebenen geben ihre schwächsten Vereine an die nächsttiefere Ebene ab, auf der untersten Ebene fallen Überzählige aus der Simulation).

## Start in der DDR
Bei einem Startjahr von 1975 bis 1990 kannst du im Assistenten unter **Verein** auch die **DDR** als Land wählen – und dort einen Verein der **DDR-Oberliga** oder der **DDR-Liga**.

- **Deine Liga** bekommt volle Kader, die andere DDR-Liga und die **1. Liga mit ihrem Unterbau laufen simuliert** im Hintergrund mit (zu sehen unter Wettbewerbe › Liga, die Pyramide im Länderprofil der DDR).
- **DDR-Liga:** Historisch spielte sie in mehreren Staffeln; das Spiel führt **eine Staffel mit den 16 stärksten Vereinen** der Vorsaison. Die zwei Besten steigen auf, die zwei Letzten der Oberliga ab, die Letzten der DDR-Liga tauschen mit den Bezirksligen – dein Verein steigt nie in die Bezirksliga ab.
- **Regeln:** 2 Punkte je Sieg, Geld in **Mark der DDR** (ab der Währungsunion am 1. Juli 1990 D-Mark), im Kader nur Spieler aus der DDR. Vor dem **Mauerfall (9. November 1989)** kannst du keine Spieler aus dem Westen oder dem Ausland verpflichten, Auslandsvereine bieten nicht für deine Spieler, und es gibt keine Hallenturniere im Westen. Danach ist der Markt offen.
- **Pokal:** Du spielst den **FDGB-Pokal** mit den Vereinen deiner Liga und Amateurmannschaften aus der DDR.
- **Europapokal:** In der ersten Saison die echten DDR-Starter, danach Meister (Landesmeister), Pokalsieger (Pokalsieger-Wettbewerb) und die nächsten zwei der Oberliga (Europa-Pokal) – zusätzlich zu den Startern aus der 1. Liga.
- **Wiedervereinigung:** Zur Saison 1991/92 verteilt das Spiel die Vereine wie oben beschrieben nach dem Endstand der Oberliga 1990/91. Dein Verein spielt danach im gesamtdeutschen System weiter (1. Liga, 2. Liga oder Oberliga Nordost), dein Heimatland ist ab dann Deutschland – mit D-Mark, Landespokal und allen weiteren Ligareformen.

Vereinfachungen: Sponsoren, Trainingslager und Jugendwettbewerbe laufen wie im Westen; die Chronik und das Saison-Briefing erzählen den deutschen Fußball insgesamt. Triffst du im Europapokal oder im Gipfelpokal auf einen Verein der **1. Liga**, ist das ein ganz normales eigenes Spiel mit Vorschau, Simulieren und Textmodus: Der Gegner tritt mit genau den Spielern an, die du im Spielerpool unter seinem Namen findest (gleiche Namen, Jahrgänge, Stärken, Gesichter und Rückennummern). Für alles andere läuft die 1. Liga weiter simuliert mit.

## Kontinuität der Kader
Die 1. Liga und ihr Unterbau laufen mit **Weltspielern** (siehe „Spielerpool“). Zur **Wiedervereinigung 1991/92** kommen die Vereine aus dem Westen mit diesen Spielern in deine neue Liga – es wird nichts neu erfunden. Umgekehrt laufen DDR-Vereine, die nach der Verteilung in einer anderen Liga spielen, mit ihrem bisherigen Kader als Weltspieler weiter. Nicht übernommen werden die Einzelwerte und die Karrierestatistik: Weltspieler haben nur eine Gesamtstärke, die genauen Attribute entstehen beim Wechsel in einen vollen Kader. Die jeweils andere DDR-Liga (bei Start in der Oberliga die DDR-Liga) läuft bis 1991 nur als Vereinsstärke ohne Spielerkader; ihre Aufsteiger bekommen einen neu erzeugten Kader.

## Reihenfolge der Reformen
Die 1981er-Reform (eingleisige 2. Liga) liegt vor der Wiedervereinigung, die Regionalliga-Reform (1994/95) danach. Alle Reformen greifen sauber ineinander, und dein eigener Verein bleibt jederzeit geschützt (fällt nie aus der Simulation).`,
  },

  {
    id: 'season-awards',
    category: 'leagues',
    title: 'Auszeichnungen: Die Besten der Saison, Kristallstern, Torjägerstern, Trainer & Elf der Saison',
    keywords: ['kristallstern', 'goldener stern', 'goldener schuh', 'torjäger', 'trainer des jahres', 'elf der saison', 'fußballer des jahres', 'weltfußballer', 'gala', 'auszeichnung', 'ehrung', 'spieler der saison', 'newcomer', 'torwart', 'abwehr', 'mittelfeld', 'sturm', 'beste', 'elf', 'notenschnitt', 'zu null'],
    body: `## Worum geht es?
Am Tag nach dem letzten Ligaspieltag ehrt die Sportredaktion die **besten Spieler auf ihren Positionen** – in vier Kategorien: **Torwart, Abwehr, Mittelfeld und Sturm**, jeweils mit Platz 1 bis 3. Dazu kommen der **Spieler der Saison** und der **Newcomer der Saison** (höchstens 21 Jahre). Ein festliches Fenster zeigt die Geehrten; alle Jahrgänge findest du unter **Wettbewerbe › Auszeichnungen**.

## Welche Liga?
Das Fenster zeigt die Liga deines Vereins. Zum Saisonende werden außerdem die **1. Ligen im Ausland** gewertet – nach denselben Regeln. Dort kennt das Spiel Tore, Vorlagen und Spiele zu null je Spieler, aber keine Noten: Die Note wird nach dem Maßstab deiner Liga aus Stärke, Tabellenplatz und Torbeteiligung geschätzt (mit der üblichen Formschwankung). Die Kategorie richtet sich nach der Stammposition des Spielers.

Unter **Wettbewerbe › Auszeichnungen** wählst du oben, was du sehen willst: standardmäßig den **Kristallstern** der Saison, sonst die Besten einer Liga (deine Liga oder ein Land). Die Pfeile neben der Saison blättern schnell durch die Jahre. Die Auslandsligen bleiben für die letzten fünf Saisons gespeichert.

## So wird gewertet
Es zählen nur **Ligaspiele**. Wertbar ist, wer mindestens **die Hälfte der Spieltage** gespielt hat (Newcomer: 40 %). Jeder bekommt Wertungspunkte:
- **Leistung:** 1,9 × (Notenschnitt − 4,2) – der wichtigste Baustein (Note 0–10).
- **Einsätze:** Anteil der Spieltage, bis 1 Punkt.
- **Mannschaftserfolg:** Meister 1 Punkt, Tabellenletzter 0 – nur leicht gewichtet.
- **Torwart:** Spiele zu null (× 3 je Spiel) und wenige Gegentore der Mannschaft.
- **Abwehr:** Spiele zu null (× 2), wenige Gegentore, dazu Tore und Vorlagen.
- **Mittelfeld:** Tore (× 0,7) und Vorlagen je Spiel × 4.
- **Sturm:** Tore (und 0,4 × Vorlagen) je Spiel × 5 – Torjäger landen meist vorn.

## Die Enthüllung
Das Fenster „Die Besten der Saison“ deckt **Kategorie für Kategorie** auf (Torwart, Abwehr, Mittelfeld, Sturm, Spieler der Saison, Newcomer). Je Kategorie drehen sich drei Karten: erst Platz 3, dann Platz 2, dann der Sieger in der Mitte. **Alles aufdecken** springt gleich zur Übersicht.

Den **Spieler der Saison** bestimmt der Abstand zur eigenen Konkurrenz: Wer sich in seinem Mannschaftsteil am deutlichsten von den anderen abhebt, gewinnt – so stehen Torhüter und Stürmer fair gegeneinander.

## Folgen
Geehrte Spieler aus deinem Kader freuen sich: kleiner Moral-Schub (Sieger mehr als Platz 2 und 3, Spieler der Saison zusätzlich). Die Ehrungen bleiben im Archiv – auch wenn der Spieler später wechselt oder seine Karriere beendet.

## Kristallstern – Fußballer des Jahres
Die Trophäe ist ein **Kristallstern auf schwarzem Sockel** – du siehst sie bei der Gala, oben auf der Seite Auszeichnungen und im Spielerprofil (Historie › Auszeichnungen) jedes Preisträgers. In älteren Spielständen trug der Preis noch einen früheren Namen; gespeicherte Nachrichten werden beim Laden umbenannt.
Am **20. Dezember** hält der Zeitlauf an: Bei einer **Gala** (bis 2009 und ab 2016 in Paris, 2010–2015 in Zürich) wird der beste Spieler des **Kalenderjahres** geehrt. Die Gala öffnet als Fenster und läuft in **acht Akten** ab: Vorhang auf, die zehn Nominierten, die Plätze 10 bis 4 mit den Punkten der Jury, drei Finalisten als Umrisse, Platz 3, das Finale zu zweit, der Umschlag und zuletzt der Sieger mit dem Kristallstern; das Endbild zeigt das Treppchen und die ganze Rangliste. Klick, Leertaste oder Enter gehen einen Schritt weiter, **Überspringen** zeigt sofort das Ergebnis.
- **Je Epoche anders:** 1975–1989 als **Sonderheft** einer Fußballzeitschrift auf dem Schreibtisch (Rangliste wird von unten aufgedeckt, dann die Titelseite), 1990–2006 als **Fernseh-Gala** mit Vorhang, ab 2007 als **Show** mit Nebel und Scheinwerfern.
- **Wer ist wählbar?** Bis **1994** nur Spieler mit europäischer Staatsangehörigkeit bei europäischen Vereinen („Europas Fußballer des Jahres“), ab **1995** alle Spieler europäischer Vereine, ab **2007** Spieler aller Ligen weltweit („Weltfußballer des Jahres“) – im Spiel sind die europäischen Ligen simuliert.
- **Kalenderjahr:** Rückrunde der abgelaufenen Saison (halb gewichtet) plus Hinrunde der laufenden Saison, alle Wettbewerbe. Mindestens 10 Spiele.
- **Wertung:** 1,9 × (Notenschnitt − 4,2), Klasse (Stärke über 70), Tore und Vorlagen je Spiel (Sturm am stärksten gewichtet), Spiele zu null für Torwart und Abwehr, dazu **Titel**: Landesmeister-Cup 2 Punkte, Pokalsieger-Cup 1, Europa-Pokal 0,8, Meisterschaft 1, Pokal 0,5. Unter 20 Spielen gibt es anteilig weniger.
- **Auslandsstars:** Alle Spieler der 1. Ligen im Ausland sind dabei. Tore, Vorlagen und Spiele zu null stammen aus ihrer Liga (bisherige Spiele, aufs Kalenderjahr hochgerechnet), die Note wird nach dem Maßstab der voll simulierten Spieler geschätzt (mit Formschwankung). Wer in einer schwächeren Liga spielt, wird abgewertet – Tore gegen schwache Abwehrreihen zählen weniger. Europapokal-Tore kommen dazu.
- **Folgen:** Preisträger aus deinem Kader bekommen einen Moral-Schub (Sieger am meisten), ein Sieger hebt zudem das Ansehen deines Vereins leicht.
- **Bühne:** Meisterschaft und Pokal zählen nach der Stärke der Liga – ein Titel in einer der stärksten Ligen bringt die vollen Punkte, in einer schwachen Liga deutlich weniger. Die Stärke eines Auslandsspielers wird dabei am Schnitt deiner Liga gemessen, nicht an seiner eigenen Liga: Wer in einer schwachen Liga herausragt, ist deshalb noch kein Weltstar.
- Die Zeremonie lässt sich in den Einstellungen (Reiter „Fenster & Shows“ › Ehrungen) abschalten; alle Sieger stehen unter **Wettbewerbe › Auszeichnungen** – ein Klick auf ein Jahr zeigt die Gala erneut.

## Torjägerstern – bester Torjäger Europas
Am Saisonende (wenn alle 1. Ligen fertig sind) bekommt der beste Torjäger aller 1. Ligen den **Torjägerstern**. Gezählt werden nur **Ligatore**.
- **Bis 1995/96** zählt die reine Torzahl.
- **Ab 1996/97** werden die Tore nach der Stärke der Liga gewichtet – wie beim historischen Vorbild: Länder auf Rang 1–5 der Fünfjahreswertung **Faktor 2**, Rang 6–21 **Faktor 1,5**, alle übrigen **Faktor 1**. 30 Tore in einer Spitzenliga (60 Punkte) schlagen also 38 Tore in einer kleinen Liga.
- Bei Punktgleichheit gewinnt, wer weniger Spiele brauchte. Die Top 10 mit Toren, Faktor und Punkten stehen unter **Wettbewerbe › Auszeichnungen** (Wahl oben: „Torjägerstern“).

## Trainer des Jahres
Ebenfalls am Saisonende wählt die Sportredaktion den **Trainer des Jahres** deiner Liga – Kandidaten sind die Cheftrainer aller Vereine, bei deinem Verein dein Cheftrainer aus dem Trainerteam (ohne Cheftrainer du selbst). Gewertet wird:
- **Ergebnis gegen Erwartung:** Endplatz gegen den erwarteten Platz (Mittel aus dem Stärke-Rang des Kaders und dem Saisonziel) – der wichtigste Baustein.
- **Titel:** Meisterschaft (mehr, wenn sie nicht erwartet war – der klare Favorit gewinnt nicht automatisch jedes Jahr), Pokalsieg, Europapokal (Sieg oder weit gekommen).
- **Abstieg** kostet Punkte; wer erst während der Saison übernommen hat, zählt anteilig.
Die besten drei stehen mit Begründung auf der Seite, dazu kommt eine Nachricht der Sportredaktion.

## Elf der Saison
Zum Saisonende stellt die Redaktion für deine Liga und jede 1. Liga im Ausland die **beste Elf** auf – in der typischen Formation der Zeit: bis 1984 Libero 1-4-3-2, bis 1995 Libero 1-3-4-2, bis 2007 4-4-2, danach 4-2-3-1. Es zählen dieselben Punkte wie bei den Besten der Saison (Note, Einsätze, Torbeteiligung bzw. Spiele zu null); jeder Platz geht zuerst an einen Spieler genau dieser Position, erst dann an verwandte Positionen. In den Auslandsligen sind die Noten geschätzt; sie bleiben für die letzten fünf Saisons gespeichert. Auf der Seite siehst du die Elf auf einem kleinen Spielfeld mit Note.`,
  },

  {
    id: 'leagues-history',
    category: 'leagues',
    title: 'Ligen, Pokale, Historie & Bestenlisten',
    keywords: ['tabelle', 'historie', 'archiv', 'saison', 'torschützen', 'vorlagen', 'scorer', 'gelb', 'rot', 'weiße weste', 'zu null', 'turnierbaum', 'runden', 'bundesliga', '1963', 'pool', 'amateur'],
    body: `## Eine Seite für jeden Wettbewerb
Unter **Wettbewerbe › Liga, Pokal und International** siehst du jeden Wettbewerb im gleichen Aufbau: links groß die **Tabelle** (umschaltbar Gesamt / Heim / Auswärts / Form) bzw. beim Pokal der **Turnierbaum** oder die **Rundenliste** mit Rundenwahl, rechts die **Statistik** und darunter die Saisonbilanz. **Pokale** sind anders aufgebaut: links oben die **Trophäe** mit Sieger bzw. „Noch … im Rennen“, Finaltermin und Vorjahressieger, darunter die Bestenlisten, rechts groß der Turnierbaum. Wer eine Runde übersteht, ist im Baum dezent dunkelblau hinterlegt, deine eigenen Spiele kräftig. Genauso sehen **WM, EM, Kontinental- und weitere Turniere** aus: links das Foto mit Sieger, Terminen und Modus, darunter Torjäger, Siegerliste und Titel je Land, rechts oben die Gruppen, darunter die K.-o.-Runde als Turnierbaum (das Spiel um Platz 3 klein unter dem Finale); wer aus der Gruppe weiterkommt, ist dunkelblau hinterlegt. Oben wählst du **Land**, **Saison** und **Wettbewerb**: alle Ligen aller Ebenen, Landespokal und Europapokale; DDR und Auslandsligen über die Länderwahl.

Rechts oben stehen bei Ligen die **Reliefkarte des Landes** und die Box **Titelträger**: amtierender Meister und Pokalsieger (aus der Vorsaison), der Sieger des Gipfelpokals der Saison sowie Rekordmeister und Rekordpokalsieger bis zur Vorsaison. Darunter beginnen **Begegnungen** und **Bestenlisten** auf Höhe von Tabellenplatz 7; ihre Zeilen haben dieselbe Höhe wie die Tabellenzeilen und liegen mit ihnen auf einer Linie. Die **Bestenlisten** stehen in einer Box mit Reitern. Bei Pokalen ist der Turnierbaum breiter; in einer **Ligaphase oder Gruppenphase** siehst du links die Tabellen und rechts die Begegnungen des gewählten Spieltags.

**Saisonstart:** Solange die laufende Saison noch keine Einträge hat, zeigt die Statistik rechts die **Vorsaison** desselben Wettbewerbs (im Kopf als „Vorsaison“ markiert). Ab dem ersten Spiel mit Toren oder Karten erscheint die laufende Saison.

## Länder wählen
Ganz links im Kopf wählst du das **Land** (Auswahl merkt sich bis zum Neuladen); Saison-Pfeile und Wettbewerbe richten sich danach. Oben steht dein Heimatland, darunter alle anderen Länder alphabetisch – auch die DDR. Ligen, die es nicht mehr gibt (DDR nach 1991, Sowjetunion, Jugoslawien, Tschechoslowakei nach den Teilungen), tragen den Zusatz **(Archiv)**:
- **Heimatland:** wie oben – laufende Saison, Archiv, Historie; bei späterem Startjahr zusätzlich die Saisons davor aus den Weltdaten (nur Reihenfolge der Abschlusstabelle).
- **Alle Ligen nach Ebene:** Die Wettbewerbswahl führt jede Liga, die das Spiel in der Saison simuliert, gruppiert nach **Ebene** – je nach Epoche 1. Liga, 2. Liga (Nord/Süd bzw. eingleisig), Oberliga Nordost, Regionalligen, 3. Liga. Jede hat Tabelle, Stand nach jedem Spieltag und alle Begegnungen, frühere Saisons aus dem Archiv. In der laufenden Saison zeigen auch die vereinsweise simulierten Ligen **Einzelwertungen**: Tore, Vorlagen und Karten werden wie bei den Auslandsligen auf die Kader aus dem Spielerpool verteilt. Ganz unten steht der **Unterbau** (Amateurligen, DDR: Bezirksligen, Ausland: Unterbau): Vereine ohne Spielbetrieb, nach Stärke – die Stärksten tauschen am Saisonende mit den Letzten der untersten Liga.
- **DDR** (bis 1990/91): volle Tabelle Spieltag für Spieltag mit Begegnungen, frühere Saisons aus dem Archiv.
- **Alle anderen Länder:** 1. und 2. Liga laufen **Spieltag für Spieltag** mit. Du siehst die laufende **Tabelle** mit Punkten, Toren und Form, umschaltbar auf Heim / Auswärts / Form, den **Stand nach jedem Spieltag** und rechts die **Begegnungen** (gespielte mit Ergebnis, kommende mit Termin). Die Farbkante am Platz zeigt Meister, Europapokal-Plätze (nach der Fünfjahreswertung des Landes) und Abstieg bzw. in der 2. Liga den Aufstieg. Für die **letzten zehn Saisons** sind Tabellen und alle Begegnungen gespeichert, davor Meister und Pokalsieger. In den stärksten Ländern gibt es auch die **3. und 4. Ebene** mit Tabelle und Begegnungen (letzte drei Saisons; ohne Einzelwertungen, ihre Vereine haben keine Kader). Rechts stehen dieselben Wertungen wie bei deiner Liga: **Torschützen, Vorlagen, Scorer, Gelbe und Rote Karten, Weiße Weste**. Tore, Vorlagen und Karten jedes Vereins werden auf seinen Kader aus dem Spielerpool verteilt – Stürmer, starke Spieler und Stammkräfte treffen öfter, Spielmacher und Außen legen auf, Abräumer und Verteidiger sehen häufiger Gelb; Zu-null-Spiele gehen an den Stammtorwart. Die Listen wachsen mit jedem Spieltag weiter; am Saisonende bleiben die besten zehn je Wertung gespeichert.
- **Pokale anderer Länder** laufen **Runde für Runde** mit: alle Erst- und Zweitligisten des Landes, jede Runde neu gelost, ein Spiel, bei Gleichstand Verlängerung und Elfmeterschießen. Die erste Runde bringt das Feld auf 32, 16 oder 8 Vereine – wer nicht gezogen wird, hat ein Freilos. Gespielt wird mittwochs zwischen Ende September und Mai, das Endspiel an einem Samstag Ende Mai. Wettbewerbe › Pokal zeigt **Turnierbaum und Rundenliste**, die **Torschützen** des Pokals, Vereinswerte (meiste Tore, wenigste Gegentore, meiste Siege), die Rangliste der **Pokalsiege** und die **Pokalsieger** der letzten Jahre. Der Sieger des Endspiels vertritt sein Land im Europapokal. Saisons, die vor dieser Neuerung gespielt wurden, und Saisons vor Spielbeginn zeigen weiter nur den Sieger (vor Spielbeginn mit Finalgegner aus den Weltdaten).

## Bestenlisten
Die Match-Engine zählt je Wettbewerb: **Tore, Vorlagen, Scorer** (Tore + Vorlagen), **Gelbe Karten, Rote Karten** (Gelb-Rot zählt mit) und die **Weiße Weste** (Spiele ohne Gegentor eines Torhüters). Ligen ohne volle Kader werden vereinsweise simuliert – dort zeigt die Statistik **Vereinswerte** (Tore, Gegentore, Siege, Zu-null-Spiele) und in der laufenden Saison die aus dem Spielerpool verteilten Einzelwertungen. Im Europapokal zählen die voll simulierten Spiele mit deutscher Beteiligung.

## Archiv
Am Saisonende werden alle Abschlusstabellen, alle Pokalrunden und die **besten 10** (Pokale: 5) jeder Kategorie archiviert. So kannst du jede vergangene Saison wieder aufrufen.

## Historie vor Spielbeginn (1963/64–1974/75)
Die echten Abschlusstabellen der 1. Liga seit 1963/64, der 2. Liga Nord/Süd 1974/75 und der DDR-Oberliga, alle Pokal- und Europapokal-Endspiele sowie der Verein des Torschützenkönigs sind hinterlegt – übertragen auf die Spiel-Vereine (Städtenamen). Sie stehen auch in der **Vereins-Historie** (Endplätze, Titel), in der **Ruhmeshalle** (Rekordmeister) und in der **Chronik**. Namen echter Spieler werden nicht verwendet.

## Vereine unterhalb der Ligen
Ehemalige Vereine der 1. Liga, die 1975 nur noch in den Amateurligen spielen, existieren als Vereine im **Pool** und können über den Auf-/Abstieg zurückkehren (siehe „Auf- und Abstiegsregeln“).`,
  },

  // ---------------------------------------------------------------------------
  // KADER & SPIELER
  // ---------------------------------------------------------------------------
  {
    id: 'squad-names-faces',
    category: 'squad',
    title: 'Namen, Herkunft & Gesichter',
    keywords: ['name', 'namen', 'vorname', 'spitzname', 'rufname', 'herkunft', 'nationalität', 'gesicht', 'porträt', 'foto', 'jahrgang', 'ddr', 'ausländer', 'ethnie', 'aussehen', 'migration'],
    body: `## Namen nach Herkunft und Jahrgang
Jeder neu erzeugte Spieler, Trainer und Mitarbeiter bekommt eine **Herkunft** (z. B. deutsch, ostdeutsch, Deutsch-Türke, Deutsch-Italiener, jugoslawisch, niederländisch, skandinavisch, polnisch, westafrikanisch, südamerikanisch). Welche Herkünfte wie oft vorkommen, ändert sich mit den Jahrzehnten – 1975 sind über 90 % der Neuen Deutsche, heute rund die Hälfte. Ostdeutsche Spieler kommen erst nach der Wiedervereinigung in größerer Zahl dazu.

Die **Vornamen** richten sich nach dem **Geburtsjahrgang**: Ein 1975 aufgestellter Kader besteht aus Jahrgängen der 1940er/50er (Klaus, Horst, Manfred), Jugendspieler der 2020er heißen eher Ben, Finn oder Elias. In der DDR geborene Spieler tragen die dort typischen Namen (Ronny, Enrico, Maik), ab Jahrgang 1990 gleichen sie sich dem Westen an. Nachnamen bleiben über die Zeit gleich.

**Bestehende Namen ändern sich nie** – der Name ist die Identität eines Spielers.

## Aussehen und Name
Jeder Spieler hat eine **verdeckte Ethnie**, die nur sein Aussehen bestimmt und nirgends angezeigt wird. Sie hängt von Land und Jahrgang ab: Mit den Jahrzehnten unterscheiden sich Nationalität und Herkunft der Familie immer öfter – etwa Franzosen, Engländer, Niederländer oder Belgier mit afrikanischen Eltern, Schweizer und Österreicher mit Wurzeln auf dem Balkan, Deutsche mit türkischen, polnischen oder ghanaischen Eltern. Im Ostblock bleibt das bis 1990 die große Ausnahme.

Der **Name passt zum Aussehen**: Der Nachname stammt aus der Herkunft der Familie, der Vorname bei älteren Jahrgängen meist auch, bei jüngeren immer öfter aus dem Land, in dem der Spieler aufgewachsen ist. Die Nationalität bleibt die des Landes. In manchen Ländern sieht man die Herkunft am Namen nicht – ein afro-brasilianischer Spieler heißt wie jeder Brasilianer.

Bei älteren Spielständen bleiben alle Namen, wie sie sind; einmalig wird nur das Aussehen eines Spielers angepasst, wenn sein Nachname eindeutig zu einer anderen Herkunft gehört.

## Spitznamen
Viele **Brasilianer** spielen nicht unter ihrem bürgerlichen Namen, sondern unter einem **Spitznamen** – oft eine Verkleinerung des Vornamens (Fabinho aus Fábio), eine Vergrößerung (Rodrigão), eine Kurzform, der Vorname mit der Herkunftsregion (Paulo Baiano) oder einfach der Vorname. Das Spiel vergibt solche Spitznamen an neu erzeugte Spieler aus **Brasilien** (in den 1970ern etwa drei von fünf, heute etwa zwei von fünf), **Portugal** (etwa jeder Achte) und **Spanien** (selten, heute etwas häufiger). Alle Spitznamen sind erfunden.

Der Spitzname **ersetzt den Namen** überall: in Tabellen, Aufstellung, Liveticker, Presse und Nachrichten. Das **Spielerprofil** zeigt neben dem Spitznamen den **bürgerlichen Namen**; die Suche findet den Spieler unter beiden. Söhne von Vereinslegenden tragen den Familiennamen, nicht den Spitznamen des Vaters. Spieler älterer Spielstände behalten ihren Namen.

Auch **Star- und Kaderspieler** (echte Kader) aus diesen Ländern tragen Spitznamen im üblichen Anteil. Im **Datensatz-Editor** hat jeder von ihnen das Feld **Spitzname** (Karteikarte › Person, in der Datei \`nickname\`): eigener Spitzname, leer = automatisch wie bei erzeugten Spielern, „-“ = keiner.

## Gesichter
Jedes Gesicht wird fest aus der Spieler-ID bestimmt: derselbe Spieler sieht immer gleich aus. Liegt ein **Porträtfoto** passend zur Herkunftsgruppe und zum Jahrzehnt seiner aktiven Zeit vor, zeigt das Spiel das Foto (mit Trikot in Vereinsfarben, wo eine Trikotmaske vorliegt) und lässt den Spieler über die Altersstufen 18/25/32/38 altern. Sonst erscheint das gezeichnete Gesicht – der Hautton passt dabei zur Herkunft. Trainer, Berater und Manager nutzen eigene Porträts der jeweiligen Zeit.

**Eigene Spielerbilder:** Hat der Datensatz zu einem Spieler oder Starspieler ein hochgeladenes **Spielerbild** (Datensatz-Editor › Spielerbilder & Fotos bzw. Starspieler), zeigt das Spiel dieses Bild überall statt des Gesichts – im Profil, in Listen und im Newscenter. Es gilt, solange der Spielstand mit diesem Datensatz läuft.

## Im Datensatz-Editor
Unter **Namen › Vornamen je Jahrgang** legst du je Herkunft fest, welche Vornamen ab welchem Geburtsjahr üblich sind (\`abJahr: Name, Name, …\`). Unter **Namen › Ethnie** stellst du je Herkunft die Anteile über die Jahre ein. Für einzelne Spieler wählst du die Ethnie unter **Spielerbilder & Fotos** (Zuordnung über den Namen, leer = automatisch) bzw. bei den **Ausnahmetalenten**.`,
  },
  {
    id: 'squad-table',
    category: 'squad',
    title: 'Kader-Tabelle',
    keywords: ['kader', 'tabelle', 'spalten', 'ovr', 'sterne', 'form', 'fitness', 'sortieren', 'gehalt', 'vertrag', 'marktwert', 'planung'],
    body: `## Kader als Tabelle
Der Kader-Bildschirm zeigt die Mannschaft als **Tabelle wie im Transfermarkt**: Gesicht, Name und darunter die Stammposition, dazu Nation, Positionen, Stärke, Potenzial, Form, Moral, Kaderstatus, Spiele und Tore und für die **Kaderplanung** Gehalt, Vertragsende (Jahr, rot, wenn der Vertrag in den nächsten zwölf Monaten endet) und Marktwert. Jede Spaltenüberschrift sortiert, ein zweiter Klick dreht die Reihenfolge um.

**Spieltagskader:** Unter dem Namen steht „Startelf“ oder „Bank“, wenn der Spieler im aktuellen Spieltagskader steht. **Rückennummer:** Ein Klick auf die Zahl ganz links vergibt sie neu (bei einer belegten Nummer tauschen die beiden Spieler). **Ausfälle** stehen rot in der Unterzeile (verletzt mit Resttagen, Sperre mit Spielen), Abstellungen aus der Jugend als Marke am Namen. **Frische und Fitness** haben keine eigene Spalte mehr: Ist ein Spieler müde oder hat Trainingsrückstand, steht das Symbol (Batterie bzw. Hantel) klein am Namen – zeigen verrät den Wert.

## Rechtsklick auf Spieler
Ein **Rechtsklick** auf einen Spieler – in Listen, Tabellen oder auf sein Gesicht – öffnet ein Menü mit den passenden Aktionen: Spielerprofil, Entwicklung, Vertrag, Medizin, bei eigenen Spielern **Transferliste** und **Zur Aufstellung**, bei fremden Spielern **Transferverhandlung**, dazu der Verein. Auf Touch-Geräten öffnet ein **langer Druck** dasselbe Menü.

## Spalten
- **#** Rückennummer – per Klick auf die Nummer vergibst du eine neue (1–99); trägt sie schon ein Mitspieler, tauschen beide.
- **Name**

## Rückennummern der anderen Vereine
Jeder Spieler jedes Vereins – auch im Ausland und in den unteren Ligen – trägt eine eigene Nummer, die im Kader nur einmal vorkommt. Bis **1992/93** gilt die klassische Vergabe: Die Stammelf trägt **1 bis 11 nach Position** (1 Torwart, 2 und 3 Außenverteidiger, 4 Vorstopper, 5 Libero, 6 defensives Mittelfeld, 7 rechts vorn, 8 Mittelfeld, 9 Mittelstürmer, 10 Spielmacher, 11 links vorn), der Ersatztorwart die 12, alle anderen fortlaufend. Zu jeder neuen Saison verteilen die anderen Vereine die Nummern neu. Ab **1993/94** gibt es feste Saisonnummern von 1 bis 40: Stammkräfte tragen oft noch die klassische Nummer, manche eine freie, die Stars gern die 7, 9 oder 10, Talente aus der Jugend eher 30 bis 40. Die Nummern bleiben dann über die Jahre, Neuzugänge bekommen eine freie, zur Position passende Nummer. **Deine eigenen Nummern ändert das Spiel nie** – neue Spieler bei dir bekommen nur eine freie Nummer.
- **Pos** natürliche Position
- **Alter**
- **OVR** Gesamtstärke, farbcodiert (Grün > 75, Gelb 60–75, Orange/Rot < 60)
- **Potenzial** als **goldene Sterne** (1.0–5.0), plus max. erreichbare OVR
- **Form** Indikator mit Pfeil & Farbe (siehe Kategorie „Form & Fitness")
- **Fitness** 0–100, farbcodiert
- **Wichtige Attribute** je nach Position (z.B. Torschuss, Passspiel, Zweikampf)
- **Status** fit / verletzt (mit Resttagen) / gesperrt

## Interaktion
- Jede **Zeile ist anklickbar** und öffnet das bestehende Spieler-Detailfenster (PlayerModal) mit Radar-Chart und allen Attributen.
- Sortierung nach OVR, Potenzial, Form oder Fitness möglich.`,
  },
  {
    id: 'club-profile',
    category: 'core',
    title: 'Vereinsprofil (Gegner-Info)',
    keywords: ['verein', 'profil', 'gegner', 'wappen', 'scouting', 'jugend', 'jugendspieler', 'unbekannt', 'historie', 'direkter vergleich', 'trainer', 'rekord', 'platzierung', 'ausland', 'leihe', 'transfers'],
    body: `## Aufruf
Fast jeder **Vereinsname und jedes Wappen** ist anklickbar und öffnet das Vereinsprofil: Tabelle (Liga und Zentrale), Spielplan und Spieltag, Landespokal, Europapokal, Transfermarkt, Verhandlungen, Torjäger, Spielbericht, Taktik („Nächster Gegner“) und das Spielerprofil (Vereinsname bzw. Wappen am Porträt). Das Profil liegt über allen anderen Fenstern; öffnest du daraus einen weiteren Verein, bringt dich **Zurück** zum vorherigen. Escape schließt erst das Spielerprofil, dann das Vereinsprofil.

## Reiter
- **Übersicht**: Stadt, Gründung, Liga und Tabellenplatz, Form, Ansehen. Kräftevergleich und Duelle mit deinem Verein (nächstes, letztes, Bilanz über alle Jahre). Trainer. **Kurzbewertung**: Ø der Stammkräfte je Mannschaftsteil (1 Torwart, je 4 Abwehr/Mittelfeld, 2 Angriff) als Spiegelbalken gegen dein Team; der stärkere Wert ist hervorgehoben. Stärkste Spieler und die letzten/nächsten Spiele.
- **Kader**: alle Spieler, sortierbar. Die Stärke siehst du wie auf dem Transfermarkt genau, das **Potenzial nur als Scouting-Spanne** (Sterne von–bis, je nach Scout-Qualität). Klick öffnet das Spielerprofil, **Verhandeln** startet direkt eine Transferverhandlung. Rechts Kaderstruktur und Vertragslage (auslaufende Verträge, wechselwillige Spieler).
- **Jugend**: die Jugendspieler des Vereins (dein Verein: alle Jugendmannschaften; andere Vereine: ihre Akademie bzw. die drei Jugendspieler der Weltvereine) mit Name, Nation, Position, Alter und Mannschaft, sortierbar. Bei **fremden Vereinen** sind die meisten Jugendlichen **unbekannt**: Stärke und Potenzial stehen als „?“, erst ab genug Kenntnissen (eigene Liga, häufige Duelle, Medien, Scouting-Mitarbeiter) als Spanne. **Scouten** schickt einen Scout los (Jugend: vier Tage länger, Reisegeld wie im Spielerpool; sind alle Scouts unterwegs, wird vorgemerkt). Nach dem Bericht stehen die Werte im Profil, unter **Transfermarkt › Scouting** und im Spielerpool unter **Gescoutet**.
- **Verein**: Stadion, Finanzen aus **Außensicht** (Umsatzklasse in der Liga, Umsatz der Vorsaison gerundet, Transferbudget als geschätzte Spanne, Kaderwert, Gehälter – Kontostand und Schulden bleiben geheim), Trikots, Ausbaustufen des Geländes, Marke/Bekanntheit, Nachwuchs.
- **Transfers**: alle Wechsel einer Saison in vier Listen – **Zugänge**, **Abgänge**, **Verliehen**, **Geliehen** – mit Ablöse und Saisonbilanz. Ein Wechsel zählt zur Saison des Tages, an dem der Spieler wechselt bzw. sein Vertrag beginnt (ab 1. Juli = neue Saison). Mit den Pfeilen blätterst du Saison für Saison, über die Auswahlliste springst du direkt zu einem weiter entfernten Jahr.
- **Historie**: Platzierungsverlauf über alle Ligaebenen (goldener Punkt = Meister, offener Punkt = laufende Saison; Hover zeigt Saison, Platz und Liga, eine gestrichelte Linie trennt die Ligaebenen nach Auf- oder Abstiegen), Titel, beste Platzierung, Auf-/Abstiege, direkter Vergleich Spiel für Spiel, Rekordspieler (Einsätze/Tore für den Verein) und Rekordtransfers.

## Simulierte Vereine
Vereine aus rein simulierten Ligen haben keinen Einzelkader. Ihr Profil zeigt Liga, Tabellenplatz, geschätzte Gesamtstärke, Spiele und die Historie; Kader und Vereinsdaten werden sichtbar, sobald sie in deine Liga kommen.

## Auslandsvereine
Vereine aus dem Ausland haben dasselbe Profil wie deutsche Vereine – alles kommt aus der Simulation der Welt:
- **Tabellenplatz, Punkte, Tore, Form** und die letzten/nächsten Ligaspiele stammen aus ihrer laufenden Liga, die Spieltag für Spieltag gespielt wird (ab dem ersten Spieltag).
- **Ansehen** ergibt sich aus Stärke, Größe des Vereins (Einzugsgebiet, Tradition, Geld – wächst mit Erfolg) und Meistertiteln.
- **Historie**: die **komplette Platzierungs-Geschichte** in 1. und 2. Liga – bei einem späteren Startjahr auch alle echten Saisons ab 1975 vor deinem Start. Meister- und Pokaltitel stehen unter Titel & Erfolge.
- **Transfers**: Auslandsvereine kaufen, verkaufen und verleihen selbst. Im **Sommerfenster** (Juli/August) wechseln herausragende Spieler zu stärkeren Vereinen, der abgebende Verein kauft Ersatz bei einem schwächeren Verein, Routiniers ohne Stammplatz gehen eine Stufe tiefer, junge Ergänzungsspieler werden für eine Saison verliehen (vor 1985 selten, ab 2005 oft; ins Ausland erst ab den 90ern nennenswert) und kehren zum 1. Juli zurück. Im **Winterfenster** (Januar) gibt es einzelne Wechsel und Leihen. Vor 1990 wechselt niemand über den Eisernen Vorhang. Ein Wechsel erscheint ab seinem Datum. Die letzten zehn Saisons sind vollständig gespeichert, ältere nur noch mit den Wechseln gegen Ablöse.

## Historie
Die Historie wird beim Saisonwechsel geschrieben (Endplätze aller Ligen inkl. DDR und Ausland, Meister, Landespokal, Europapokal, alle Pflichtspiele gegen deinen Verein) und bleibt vollständig erhalten. Für deutsche Vereine reicht sie bis 1963 zurück; ältere Spielstände füllen das Ausland einmalig aus den gespeicherten Tabellen nach, soweit sie vorhanden sind.`,
  },
  {
    id: 'squad-attributes',
    category: 'squad',
    title: 'Attribute & Overall (OVR)',
    keywords: ['attribute', 'overall', 'ovr', 'position', 'farben'],
    body: `## Overall (OVR)
Die Gesamtstärke wird aus den positionsrelevanten Attributen abgeleitet (0–100).

## Farbcodierung (überall einheitlich)
- **Grün:** > 75 (stark)
- **Gelb:** 60–75 (solide)
- **Orange/Rot:** < 60 (schwach)

## Potenzial-Sterne
Goldene Sterne (1.0–5.0 in 0.25-Schritten) zeigen das maximale Niveau (Softcap). Details siehe Kategorie „Entwicklung & Potenzial".`,
  },

  // ---------------------------------------------------------------------------
  // FORM & FITNESS
  // ---------------------------------------------------------------------------
  {
    id: 'condition-form',
    category: 'condition',
    title: 'Form-System',
    keywords: ['form', 'leistung', 'note', 'trend', 'pfeil', 'krise', 'bestform', 'system', 'daumen'],
    body: `## Was ist Form?
Form zeigt, **wie gut ein Spieler im System zurechtkommt** – Skala **0–100**, 50 = Durchschnitt. Wer in der Mannschaft gut funktioniert (gute Noten, Siege, sinnvolles Training), steigt; wer sich schwertut, fällt. Ausschläge sind flüchtig.

## Wirkung im Spiel
Form wirkt bewusst **gering**: Sie geht als Faktor in die Tagesstärke ein – Form 100 bringt **+2,5 %**, Form 0 **−2,5 %** Positionsstärke (\`formFactor\` in \`engine/match/team.ts\`). Ein Spieler in Topform spielt also leicht besser, mehr nicht.

## Wie ändert sich Form?
Nach jedem Spiel wird die Form der eingesetzten Spieler neu berechnet aus:
- **Ergebnis-Anteil:** Sieg +5, Unentschieden +1, Niederlage −5.
- **Leistungs-Anteil:** die Spielnote aus der Match-Engine (0–10). Note 5,4 ist neutral; jede Note darüber hebt, jede darunter senkt die Form (Faktor 2,4). Kurzeinsätze zählen das Ergebnis anteilig.
- **Zufalls-Rauschen:** kleine Streuung, damit es lebendig bleibt.
- **Rückkehr zur Mitte:** die Form driftet je Update ~5 % Richtung 50 – Ausschläge sind also flüchtig.

Nicht eingesetzte Spieler driften nur langsam Richtung 50.
Training kann die Form leicht heben; Überlastung (hohe Intensität bei niedriger Fitness) senkt sie.

## Anzeige (Daumen-Symbol)
In Kader, Aufstellung und Spielerprofil zeigt ein **Daumen nach oben** die Form – immer nach oben, nur die **Grünstufe** ändert sich: blasses Grau-Grün = Formtief, kräftiges Dunkelgrün = Topform (kein Rot). Fahre mit der Maus darüber, um den genauen Wert zu sehen (z. B. „Form 62/100 – kommt gut im System zurecht“).
| Form | Farbe | Hover | Kurzwort |
|------|-------|-------|----------|
| ≥ 68 | kräftiges Dunkelgrün | blüht im System auf | Topform |
| 56–67 | Grün | kommt gut im System zurecht | gute Form |
| 44–55 | Hellgrün | kommt im System zurecht | durchschnittlich |
| 32–43 | blasses Grün | tut sich im System schwer | schwache Form |
| < 32 | Grau-Grün | kommt im System nicht zurecht | Formtief |

## Moral (Smiley)
Die Moral hat fünf Stufen (sehr unzufrieden … sehr glücklich). Für die Anzeige wird sie auf 0–100 umgerechnet (10/30/50/70/90) und als **Smiley** gezeigt – von traurig in Rot bis strahlend in Dunkelgrün.

## Code
- \`engine/form.ts\`: \`updatePlayerForm\`, \`applyMatchEffects\`, \`applyTrainingForm\`, \`formIndicator\`.
- Feld: \`Player.form\` (0–100).
- Anzeige: \`components/status/\` (\`FormIcon\`, \`MoraleIcon\`, Umrechnung und Stufen in \`statusScale.ts\`).`,
  },
  {
    id: 'condition-fitness',
    category: 'condition',
    title: 'Fitness-System (Kondition/Ausdauer)',
    keywords: ['fitness', 'kondition', 'ausdauer', 'durchhalten', 'müdigkeit', 'regeneration', 'erschöpfung'],
    body: `## Was ist Fitness?
Fitness ist die **konditionelle Grundverfassung** eines Spielers (**0–100**) – also wie gut er über eine Saison hinweg **durchhält**. Sie ist bewusst **getrennt** von der neuen **Frische** (aktuell verfügbare Tageskraft, eigener Artikel): Fitness sinkt/steigt langsam über Wochen, Frische schwankt stark von Spiel zu Spiel.

## Fitness sinkt durch
- **Spiele:** Einsatzminuten kosten Fitness. Der Verlust skaliert mit der **Ausdauer** (stamina): ausdauernde Spieler verlieren weniger. Grober Rahmen: ~14–22 Punkte bei 90 Minuten (\`applyMatchFatigue\`).
- **Hartes Training:** hohe Intensität zehrt zusätzlich (siehe Training-Block).

## Fitness regeneriert durch
- **Ruhe-/leichte Tage:** tägliche Regeneration in \`engine/training.ts\` (\`dailyRecovery\`).
- **Regenerations-Training** (Fokus „Regeneration") mit geringer Last.

## Wirkung im Spiel
Fitness fließt als eigener **Fitness-Faktor** in die Tagesstärke ein: \`0.9 + fitness/100 * 0.1\` (0,9–1,0, \`conditionFactor\` in \`engine/match/team.ts\`). Hartes Training bei niedriger Fitness drückt zudem die Form.

## Anzeige (Hantel)
Fitness erscheint als **Hantel** (in der Aufstellung als Spalte neben der Frische) – die Farbe wechselt bei denselben Grenzen wie die Frische (90/75/60/45) von Dunkelgrün über Gelb bis Rot, je fitter, desto voller die Scheiben. Hover zeigt sofort den Wert („Fitness 82/100 – fit“).
| Fitness | Farbe | Wort |
|---------|-------|------|
| ≥ 88 | Dunkelgrün | topfit |
| 75–87 | Hellgrün | fit |
| 62–74 | Gelb | ordentlich |
| 48–61 | Orange | Trainingsrückstand |
| < 48 | Rot | kaum belastbar |

## Code
- Feld: \`Player.attributes.fitness\` (0–100).
- \`engine/form.ts\`: \`applyMatchFatigue\`. \`engine/match.ts\`: \`fitnessFactor\`. \`engine/training.ts\`: Trainingsverbrauch & \`dailyRecovery\`.`,
  },
  {
    id: 'condition-frische',
    category: 'condition',
    title: 'Frische-System (aktuelle Tageskraft)',
    keywords: ['frische', 'frisch', 'tageskraft', 'müdigkeit', 'ermüdung', 'belastung', 'rotation', 'regeneration', 'erholung'],
    body: `## Was ist Frische?
Frische ist die **aktuell verfügbare Kraft** eines Spielers (**0–100**) und ein **eigenes Attribut**, getrennt von der Fitness:
- **Fitness = Ausdauer/Durchhalten** über die Saison (ändert sich langsam).
- **Frische = wie ausgeruht der Spieler HEUTE ist** (fällt nach Spielen stark, kommt über Tage zurück).

Ein topfitter Spieler kann trotzdem „platt" (unfrisch) sein, wenn er drei Spiele in einer Woche gemacht hat – das ist der Kern der Rotationslogik.

## Frische sinkt durch
- **Spiele (stark):** Was ein Spiel kostet, hängt davon ab, wie lange und wie müde jemand gespielt hat: **12 Punkte je 90 Minuten + die Hälfte des Energieverlusts im Spiel** (höchstens 45). Ein Feldspieler über 90 Minuten verliert so meist **33–40**, bei hoher Intensität bis 45, der Torwart etwa **20**; Einwechselspieler und früh Ausgewechselte deutlich weniger.
- **Nicht eingesetzte Kaderspieler:** nur leichte Trainingsbelastung (**−2**).
- **Sehr hartes Training:** über 10 Belastungspunkte am Tag kostet jeder Punkt 0,4 Frische (z. B. Vorbereitungswoche mit Extraeinheit ≈ −2,4) – wer nur hart trainiert, pendelt sich bei gut 90 ein.

## Frische kommt zurück: je müder, desto schneller
Jeden Tag kommen **40 % der Lücke zu 100** zurück, mindestens 1 Punkt – je niedriger die Frische, desto mehr; die letzten Punkte kommen langsamer. Das Training des Tages verändert das Tempo (Faktor **1,15 − 0,025 × Tagesbelastung**, zwischen 0,6 und 1,3): Regeneration ×1,25, freier Tag ×1,15, normales Training ≈ ×1, hartes Training ×0,85, sehr hartes ×0,75. Ausdauer und Alter wirken wie bisher (Faktor 0,87–1,30: gute Ausdauer und ≤ 23 Jahre schneller, ab 32 langsamer). Am Spieltag selbst und bei KI-Vereinen gilt ein normaler Tag.

| Frische am Morgen | Regeneration | frei | normal (≈ 6,5) | hart (10) | sehr hart (16) |
|---|---|---|---|---|---|
| 40 | +32 | +29 | +25 | +23 | +17 |
| 50 | +27 | +25 | +21 | +19 | +14 |
| 60 | +21 | +20 | +17 | +15 | +10 |
| 70 | +16 | +15 | +13 | +12 | +7 |
| 80 | +11 | +10 | +8 | +8 | +4 |
| 90 | +5 | +5 | +4 | +4 | +1 |
| 95 | +3 | +3 | +2 | +2 | −1 |

(Ausdauer 70, Alter 26.) **Englische Woche** (Sa – Mi – Sa, Standard-Wochenplan): Nach dem Samstagsspiel liegt die Startelf bei rund 60–75, am Mittwoch wieder bei ≈ 95–98, am Samstag danach bei ≈ 90–96 – spielfähig, aber nicht ganz frisch; im Spiel startet die Energie entsprechend etwas tiefer (siehe unten), müde Spieler müssen früher raus.
- **Rückkehr aus Verletzung:** Frische wird auf **100** zurückgesetzt.

## Wirkung im Spiel
- **Startenergie:** 75 + 0,25 × Frische (Frische 60 → Energie 90 beim Anpfiff).
- **Tagesform:** Frische geht leicht in die Tagesstärke ein (\`0,95 + 0,05 × Frische/100\`).
- **Verletzungsrisiko im Spiel:** wer müde anreist, verletzt sich leichter – Frische ≥ 90 ×1, 80 ×1,1, 70 ×1,2, 60 ×1,35, ≤ 50 ×1,5 (zusätzlich zur Energie im Spiel, siehe Artikel *So rechnet die Match-Engine*).

## Anzeige (Batterie-Symbol)
Frische erscheint überall als **Batterie**: Der Füllstand entspricht dem Wert, die Farbe der Stufe – Dunkelgrün ab 90 (voll erholt), Hellgrün 75–89, Gelb 60–74, Orange 45–59, Rot unter 45 (erschöpft). Mit der Maus darüber siehst du den genauen Wert, im Spielerprofil steht er daneben. Im Textmodus zeigt dieselbe Batterie die **Kraft** während des Spiels.

## Erklärungen (i-Symbol)
Hinter vielen Begriffen im Spiel steht ein kleines **i**. Maus darüber, antippen oder per Tastatur fokussieren zeigt eine kurze Erklärung, oft mit Verweis auf den passenden Wiki-Artikel.

## Speicherstände
Save-Version **7**: Altstände ohne Frische werden beim Laden nachgerüstet (\`retrofitFrische\`: Frische = vorhandene Fitness, ersatzweise 100).

## Code
- Feld: \`Player.frische\` (0–100), eigenständig neben \`Player.attributes.fitness\`.
- \`engine/form.ts\`: \`noteMatchLoad\`/\`freshnessCostOf\` (Belastung aus der Match-Engine), \`applyMatchFreshnessDrain\` (Rückfall), \`recoverFreshness\`/\`freshnessGain\`/\`trainingRecoveryFactor\`, Anwendung in \`applyMatchEffects\`.
- \`engine/match/team.ts\`: \`conditionFactor\`, \`startEnergy\`; Kurven \`engine/match/fatigue.ts\`.
- \`engine/training.ts\` & \`engine/weeklyTraining.ts\`: tägliche/wöchentliche Regeneration.
- \`engine/save.ts\`: \`SAVE_VERSION = 7\`. \`App.tsx\`: \`retrofitFrische\` beim Laden.`,
  },
  {
    id: 'season-promises',
    category: 'condition',
    title: 'Erstes Training: Versprechen für die Saison',
    keywords: ['versprechen', 'erstes training', 'ansprache', 'saisonziel', 'glaubwürdigkeit', 'meister', 'aufstieg', 'rotation', 'disziplin', 'jugend', 'börse', 'stadionausbau', 'trainingsauftakt'],
    body: `## Worum geht es?
Am **ersten Trainingstag jeder Saison** (vor dem ersten Ligaspiel, nach dem Saison-Briefing) steht die Mannschaft vor dir. In einem Fenster gibst du bis zu **fünf Versprechen** ab – oder keins. Die einflussreichsten Spieler (Kapitän zuerst, dann nach Kabinen-Einfluss) zeigen live, wie sie reagieren. Den Stand findest du jederzeit unter **Kader › Kabine**, Reiter **Versprechen** – dort kannst du die Ansprache auch nachholen, solange noch kein Ligaspiel gespielt ist.

## Die Versprechen (alle messbar)
**Saisonziele:** Meister (Platz 1; nur höchste Spielklasse) · Pokalsieg · Europapokalsieg (nur als Teilnehmer; mit dem Ausscheiden gebrochen) · Aufstieg (nicht in der höchsten Klasse) · Nicht absteigen · Saisonziel erreichen bzw. übertreffen (Platz aus dem Saisonziel des Vorstands) · Nächstes Jahr international (Startplatz über Liga oder Pokal).
**Team:** Wer nicht fit ist, spielt nicht (höchstens 3 Startelf-Einsätze mit Frische unter 55) · Wer schlecht spielt, ist draußen (Note 3,0 oder schlechter → nächstes Ligaspiel nicht in der Startelf, 2 Ausnahmen) · Viel rotieren (im Schnitt mindestens 2 neue Spieler je Ligaspiel) · Disziplin (höchstens 2 Platzverweise und nicht mehr Gelbe als der Ligaschnitt) · Tolle Stimmung (Teamstimmung mindestens 60 am Saisonende) · Auf die Jugend setzen (mindestens 12 % der Startelf-Einsätze für Spieler bis 21) · Keine alten Spieler, nur gute (Leistungsträger ab 31 in mindestens 40 % der Ligaspiele in der Startelf).
**Infrastruktur:** Stadionausbau (mehr Plätze oder neu begonnener Umbau) · Börsengang (Anteilsverkauf an einen Investor; erst nach der Ausgliederung ab 1998) · Ich bleibe treu · Scouting verbessern · Trainingsanlagen ausbauen · Nachwuchsarbeit ausbauen.
Was gerade nicht passt, ist ausgegraut – mit Grund. Bei Saisonzielen steht, wie kühn das Ziel gemessen am Saisonziel des Vorstands ist (ehrgeizig, gewagt, tollkühn).

## Reaktion der Spieler
Jeder Spieler reagiert nach **Persönlichkeit, Kaderstatus und deiner Glaubwürdigkeit**: Ehrgeizige und Spieler im Rampenlicht mögen große Ziele – glauben sie aber nur, wenn sie realistisch sind oder du glaubwürdig bist; Profis werden bei Luftschlössern skeptisch. Stammspieler mögen keine Rotation, Ergänzungsspieler schon. Junge freuen sich über die Jugend, Routiniers über die Zusage an die Erfahrenen. Profis mögen Disziplin und Leistungsprinzip, Heimatverbundene und Loyale lehnen den Börsengang ab. Mehr als drei Versprechen wirken wie leeres Gerede. Die Reaktion wirkt **sofort** auf die Moral (bis ±6), die Teamstimmung folgt dem Schnitt. Öffentliche Ziele heben kurz die Fanstimmung.

## Prüfung und Folgen
Pokal-/Europapokal-Aus, zu viele Verstöße (Frische, Leistung, Platzverweise) brechen ein Versprechen sofort (montags geprüft). Am 2. Januar kommt ein Zwischenstand, beim Saisonwechsel die Bilanz.
- **Gehalten:** Glaubwürdigkeit +4, wer daran geglaubt hat +3 Moral, Teamstimmung +3; bei Saisonzielen und Ausbauten auch Vorstand und Fans etwas zufriedener.
- **Gebrochen:** Glaubwürdigkeit −8, wer daran geglaubt hat −5 Moral (dazu ein abklingender Faktor), Teamstimmung −4; bei öffentlichen Versprechen sinken Vorstandsvertrauen und Fanstimmung. Hat ein **Führungsspieler** daran geglaubt, stellt er dich vor der Mannschaft zur Rede (Zusammenhalt sinkt).
Die **Glaubwürdigkeit** ist dieselbe wie bei Versprechen in Transferverhandlungen.

## Der Co-Trainer kennt deine Versprechen
Lässt du automatisch aufstellen (Aufstellung › Auto, Vorschau „Co-Trainer stellt die beste Elf auf“), hält sich der Co-Trainer an offene Team-Versprechen, solange eine Elf mit Torwart übrig bleibt: Wer bei „Wer nicht fit ist, spielt nicht“ knapp an der Frische-Grenze ist (unter 58) oder bei „Wer schlecht spielt, ist draußen“ im letzten Ligaspiel Note 3,0 oder schlechter hatte, bleibt draußen; bei „Rotation“ setzen die zwei müdesten Feldspieler des letzten Ligaspiels aus; bei „Jugend“ bekommen Spieler bis 21 deutlich Vorrang, solange der Anteil unter dem Ziel liegt; bei „Keine alten Spieler“ bekommen deine Routiniers einen kleinen Vorrang. Eine fest gespeicherte Aufstellung ändert er nicht – die verantwortest du selbst.

## Wie oft halten Versprechen? (Langzeit-Messung)
30 Saisons mit einem Spitzenverein und einem Abstiegskandidaten, Aufstellung durch den Co-Trainer, ein realistisches Saisonziel plus Team-Versprechen: Realistische Ziele (Realismus ab 0,6 – etwa „Nächstes Jahr international“ beim Favoriten, „Nicht absteigen“) halten in rund **75–100 %** der Saisons, das Vorstandsziel „Meisterschaft“ selbst mit dem stärksten Kader nur etwa jede dritte Saison oder seltener – deshalb gilt es als ehrgeizig. Team-Versprechen halten mit dem Co-Trainer meist: Frische und Rotation praktisch immer, Leistung und Routiniers in 80–100 %, Disziplin (mit etwas weniger harter Gangart) in 83–93 %. Ohne Rücksicht des Co-Trainers waren es bei Rotation 0 %, bei Disziplin 30 %. „Tolle Stimmung“ (60) liegt nahe am Durchschnitt am Saisonende – mal klappt es in drei von vier Saisons, mal nur in jeder zweiten; Teamevents und Gespräche helfen. „Jugend“ hängt davon ab, ob deine Talente mithalten können (mit dem Co-Trainer 33–58 %). Wer Wort hält, steigt schnell auf eine hohe Glaubwürdigkeit; wer reihenweise bricht, landet bei null.`,
  },
  {
    id: 'condition-kabine',
    category: 'condition',
    title: 'Kabine: Moral, Einfluss und Teamstimmung',
    keywords: ['kabine', 'sprachkurs', 'sprache', 'moral', 'stimmung', 'teamstimmung', 'zusammenhalt', 'einfluss', 'führungsspieler', 'außenseiter', 'clique', 'gruppe', 'kapitän', 'mannschaftsrat', 'gespräch', 'spielergespräch', 'mannschaftssitzung', 'teamevent', 'streit', 'konflikt', 'sprachbarriere', 'kabinenpredigt', 'pyramide', 'saisonziel', 'krise', 'moral-sprung'],
    body: `## Worum geht es?
Unter **Kader › Kabine** siehst du, wie deine Mannschaft innen funktioniert: wer den Ton angibt, wer außen vor ist und warum – und wie es um die **Moral** jedes Spielers steht. Die Moral wirkt über die Tagesform direkt auf die Leistung im Spiel (sehr schlecht ×0,95 bis sehr gut ×1,03).

## Moral (0–100)
Jeder Spieler deines Vereins hat eine Moral von 0 bis 100. Sie folgt täglich langsam einem **Zielwert** (etwa 8 % des Abstands pro Tag). Was passiert, wirkt aber **sofort** (siehe „Sofortige Sprünge“). Der Zielwert ist die Summe sichtbarer Faktoren – beim Spieler im Fokus steht unter „Warum diese Moral?“ jeder einzelne mit + oder −:
- **Spielzeit gemessen am Kaderstatus:** Wer sich als Stammkraft sieht (Top 11 im Kader) und draußen sitzt, verliert deutlich – Ehrgeizige mehr. Ergänzungsspieler und Talente sind geduldiger. In Sommer- und Winterpause zählt die Spielzeit nicht.
- **Teamstimmung**, **eigene Form**, **Vertrag und Zufriedenheit** (siehe Kabinenfrieden).
- **Gehalt deutlich unter Gleichwertigen** (Spieler mit ähnlicher Stärke verdienen viel mehr) – Geldbewusste stört das mehr.
- **Sprachbarriere**, **Konflikte**, **gebrochene Versprechen**, **verweigerter Wechsel**, **Transferliste**, **außen vor**.

### Sprache und Sprachkurs
Ausländer lernen die Landessprache mit der Zeit im Land: schneller mit hoher Anpassungsfähigkeit oder als Sprachtalent, verwandte Sprachen (z. B. Niederländisch, Skandinavisch) haben einen Vorsprung. Bis dahin drückt die **Sprachbarriere** Moral und Zusammenspiel. Im Spielerprofil (Reiter **Allgemein**, Zeile **Gesprochene Sprachen**) schickst du einen Spieler auf einen **Sprachkurs**: Er kostet einmalig etwas Geld, danach lernt der Spieler deutlich schneller. Spricht er die Sprache, meldet sich der Co-Trainer in der Zentrale; die Sprache bleibt ihm auch nach einem Wechsel im Land erhalten.
- **Kapitän** (+) und **Mannschaftsrat** (+), Aufbruchstimmung bei Neuzugängen.
- **Gespräche, Ereignisse, Teamevents** wirken als Faktor, der langsam abklingt. Auch Ereignisse aus dem Postfach, Trainingslager oder Hallenturniere, die die Moral verändern, erscheinen hier.
- **Professionalität:** Profis stecken Rückschläge besser weg, andere lassen sich hängen.

Stufen: unter 24 sehr schlecht, ab 24 schlecht, ab 41 okay, ab 59 gut, ab 77 sehr gut.

## Sofortige Sprünge
Ereignisse verändern die Moral sofort; danach gleitet sie wieder zum Zielwert zurück (nach einer Woche ist gut die Hälfte des Sprungs verflogen). Beim Spieler im Fokus stehen sie unter „Zuletzt passiert“, z. B. „+6 Siegtor beim 2:1 gegen …“.
- **Spiele:** Sieg (+2 bis +5 je nach Höhe) bzw. Niederlage (−2 bis −5) für alle, **Tor** (+2, mehrere Tore mehr), **Siegtor** beim Sieg mit einem Tor Unterschied (+4), **Glanzleistung** (Note ab 8,0) bzw. **schwaches Spiel** (bis 3,0), **Platzverweis**. Wer sich als Stammkraft sieht und **nicht aufgestellt** wird, verliert sofort (−3 bis −5, Ehrgeizige mehr); **nur eingewechselt** ärgert Stammkräfte, Talente und Ergänzungsspieler freuen sich über die **Einwechslung**. Ein Spiel zählt höchstens ±10.
- **Pokal-Aus:** gegen Amateure ein Schock für alle (−5 sofort, dazu Teamstimmung und Zusammenhalt), sonst ein kleiner Dämpfer.
- **Gespräche** (Lob, Kritik, Einsatzzusage, Beruhigen), **Kapitän/Mannschaftsrat**, **Antworten auf Kabinen-Vorfälle**, **Zusagen** gehalten oder gebrochen: Sprung sofort, dazu ein abklingender Faktor.
- **Vertrag:** Verlängerung +6, abgelehntes Angebot −1, ein deutlich zu niedriges −4, abgebrochene Gespräche −7.
- **Transferliste:** draufgesetzt −8, heruntergenommen +4. **Versprechen** gehalten +5, gebrochen −22.
- Ereignisse aus dem Postfach, Trainingslager oder Hallenturniere, die die Moral-Stufe ändern, erscheinen mit dem Betreff der Nachricht.

## Einfluss (0–100)
Wie sehr ein Spieler die Kabine prägt: **Alter und Erfahrung**, **Jahre im Verein**, **Stammplatz**, **Stärke im Kader**, **Kapitän** (+15) und **Mannschaftsrat** (+8), **Führungsqualität** (Attribut), **Auftreten** (Rampenlicht, Ehrgeiz, Professionalität), **Sprachbarriere** und **neu im Verein** (−). Daraus ergibt sich die Rolle: **Führungsspieler** (der Einflussreichste und bis zu drei weitere ab 62), **Stütze** (ab 42), **Mitläufer** – oder **außen vor**.

## Außenseiter
Gründe werden gewichtet: keine Einsätze, Sprachbarriere (Landsleute im Kader helfen), Gehalt deutlich unter Gleichwertigen, gebrochenes Versprechen, Konflikt (mit einem Führungsspieler besonders schwer), abgelehnter Wechselwunsch, Transferliste, noch nicht angekommen. Erst mehrere Gründe zusammen machen einen Spieler zum Außenseiter. Außenseiter verlieren Moral und drücken Zusammenhalt und Stimmung.

## Gruppen
Jeder Spieler gehört einer Gruppe an: **Führungskreis**, **Sprachgruppen** (ab zwei Spielern gleicher Fremdsprache), **Neuzugänge** (ab drei), **Junge Wilde** (bis 22), **Routiniers** (ab 30), **Stammkräfte**, **Ergänzungsspieler**. Die **Kabinen-Pyramide** zeigt die Hierarchie: oben die Führungsspieler, darunter Stützen und Mitläufer, unten wer außen vor ist; je Stufe steht links der Einflussreichste. Der Smiley ist die Moral, die kleine Ziffer die Gruppe (Legende unter der Pyramide – zeigst du auf eine Gruppe, werden ihre Mitglieder hervorgehoben), gestrichelte Linien sind Konflikte.

## Zusammenhalt und Teamstimmung
**Zusammenhalt** steigt mit gemeinsamen Jahren der Stammkräfte und guter Führung; viele Neuzugänge, abgeschottete Sprachgruppen, Außenseiter, Konflikte und Unruhe auf der Bank senken ihn. Teamevents stärken ihn.
**Teamstimmung** folgt den letzten fünf Ligaergebnissen, dem **Saisonziel** (siehe unten), der Laune der Führungsspieler (nach Einfluss gewichtet), dem Zusammenhalt, Außenseitern, Konflikten und deinen Maßnahmen. Sie fließt in die Moral aller Spieler ein. Dazu wirkt sie **direkt im Spiel** auf die Stärke jedes Spielers (alle Zweikämpfe, Abschlüsse, Paraden und damit Angriff, Mittelfeld, Abwehr): ab einer Teamstimmung von **65** ein kleiner Bonus, der bis **90** auf **+4 %** steigt; zwischen 35 und 65 nichts; erst in der **Krise unter 35** ein Malus bis **−6 %** (bei 10 und weniger). Gemessen (gleich starker Gegner, Saison 1995): Stimmung 10 kostet etwa **0,17 Punkte je Spiel** (auf eine Saison rund 5–6 Punkte, wenn die Krise anhielte), Stimmung 80 bringt etwa **+0,15**, 95 etwa **+0,25**. In der Kabine steht dazu nur ein Satz („performt etwas besser“ / „spürbar weniger Leistung“). Das gilt für alle Vereine – Siege heben die Stimmung, die Stimmung hebt die Leistung, ohne dass daraus Serien erzwungen werden.

## Was du tun kannst
- **Spielergespräch** (Knopf „Gespräch führen“ beim Spieler im Fokus in der Kabine oder „Spielergespräch“ in der Aktionsleiste des Spielerprofils): Es öffnet sich ein Buch – links der Spieler mit Form, Fitness, Frische, Saisonwerten, Status und Moral, rechts die **Gesprächsthemen, die gerade passen**. Ob es ankommt, hängt von Persönlichkeit, Form und Lage ab (Einschätzung des Trainerteams neben dem Thema). Nach dem Gespräch antwortet der Spieler, links siehst du die Veränderung der Moral. Mit demselben Spieler frühestens nach 10 Tagen wieder; jedes weitere Gespräch innerhalb von 60 Tagen wirkt schwächer (×0,65). **Pro Woche (Montag bis Sonntag) hast du Zeit für drei Treffen.**
  - **Du hast gut trainiert!** – kleines Lob bei guter Form (Moral +3 bis +5, Form +1).
  - **Starke Leistung zuletzt** – nach einer guten Note oder in Topform; wer ohnehin sehr zufrieden ist, nickt nur.
  - **Gib im Training alles!** – Profis und Ehrgeizige ziehen an (Form +3), Unprofessionelle fühlen sich gegängelt (Moral −4).
  - **Ich gönne dir eine Pause** – nur bei müden Spielern (Frische unter 80): Frische +8, dazu etwas Moral. Wer nicht müde ist, fühlt sich aussortiert.
  - **Im nächsten Spiel brauche ich dich in Topform** – wenn innerhalb einer Woche ein Ligaspiel ansteht: Ehrgeizige und Nervenstarke legen zu (Form +3), andere spüren nur Druck.
  - **Höhere Ziele** – spornt Ehrgeizige und junge Spieler an (Form +2), Ältere hören das ungern.
  - **Kritik nach schwacher Leistung** – wie „Kritisieren“: weckt Profis (Form +4), kann aber nach hinten losgehen; Führungsspieler tragen Ärger in die Kabine.
  - **Du bekommst deine Chancen** – das **Einsatzversprechen**: hebt die Laune sofort, muss aber gehalten werden (zwei Startelf-Einsätze in vier Wochen), sonst sinken Moral und Glaubwürdigkeit.
  - **Was bedrückt dich?** – für Unzufriedene, Außenseiter und Streithähne; Loyale und Familienmenschen öffnen sich.
  - **Wir planen langfristig mit dir** – bei Vertragsende in höchstens 18 Monaten oder Unzufriedenheit: Loyale glauben dir, je nach deiner Glaubwürdigkeit (Vertragszufriedenheit +5); Geldbewusste wollen ein Angebot sehen.
  - **Führungsrolle** – für einflussreiche Spieler: gelingt es, steigt seine Moral und die Teamstimmung leicht.
- **Mannschaftsversammlung** (alle 14 Tage, Kabine › Maßnahmen): Der Anlass bestimmt die Themen. **In der Krise** (drei Niederlagen in Folge, vier Spiele ohne Sieg oder Stimmung im Keller): Zusammenhalt beschwören (wirkt, wenn die Führungsspieler mitziehen), Klartext reden (wirkt bei professionellen Mannschaften, kränkt Empfindliche), Schuld auf dich nehmen (sicher, kleiner Schub) oder kleine Ziele setzen. **Vor einem wichtigen Spiel** (Europapokal, Landespokal ab Viertelfinale, Derby, Spitzenspiel, Kellerduell, bis vier Tage vorher): einschwören (junge, nervöse Teams kann es lähmen), Ruhe ausstrahlen, an große Abende erinnern (zieht nur mit Titeln) oder eine Sonderprämie versprechen (ein Wochengehalt der Mannschaft). Gelingt es, steigt die Teamstimmung, und vor einem wichtigen Spiel bringt die Mannschaft in genau diesem Spiel etwas mehr auf den Platz. **Ohne Anlass** wirkt eine Versammlung nur halb so stark, Klartext versteht dann kaum einer. Wie es ankommt, siehst du an der Körpersprache der Spieler, nicht an Zahlen. Der Co-Trainer meldet sich im Newscenter, wenn eine Versammlung sinnvoll wäre. Zu viele Versammlungen nutzen sich ab.
- **Teamevent** (alle 30 Tage, kostet Geld): je nach Epoche Kegelabend, Dampferfahrt, Kartbahn, Hochseilgarten, Kurztrip. Hebt Stimmung und Zusammenhalt, Außenseiter kommen ins Gespräch. Ohne Geld auf dem Konto gibt der Vorstand nichts frei.
- **Kapitän und Mannschaftsrat** (bis zu drei Spieler): stärkt Einfluss und Moral der Gewählten. Wer die Binde verliert, ist enttäuscht; ein Kapitän ohne Rückhalt in der Kabine ist umstritten.

## Vorfälle
Selten (höchstens alle drei Wochen) meldet sich die Kabine im Postfach und unter „Vorfälle“: **Streit** zweier Spieler, ein **Führungsspieler fordert etwas** für die Mannschaft (je nach Epoche Siegprämie, Masseur, Familienbereich, freie Tage, Social-Media-Freiheiten), ein **Neuzugang findet keinen Anschluss** (Pate, Sprachkurs), der **Mannschaftsrat wünscht sich einen Teamabend**, **Grüppchenbildung nach einer Niederlagenserie** oder die Frage nach einer **Kabinenpredigt** nach einer hohen Niederlage. Ohne Antwort gilt nach sieben Tagen die vorsichtige Standardwahl.

## Saisonziel und Tabellendruck
Die Mannschaft kennt das Saisonziel des Vorstands. Ab etwa dem vierten Spieltag (volle Stärke nach zehn) drückt die Tabelle auf die Teamstimmung:
- **Saisonziel verfehlt:** je weiter du hinter dem verlangten Platz stehst, desto mehr, ab zwei Plätzen Rückstand (bis −18; Meisterschaft = Platz 1, Europapokal = Platz 4, Mittelfeld = Mitte, Klassenerhalt = über dem Strich).
- **Abstiegskampf wider Erwarten:** auf einem Abstiegsplatz, obwohl mehr verlangt war (−8).
- **Sieglos:** ab drei Ligaspielen ohne Sieg −2,5 je weiterem Spiel (bis −12).
- **Besser als erwartet** hebt die Stimmung etwas (bis +6).

## Ohne Eingreifen
Die Kabine läuft meist von selbst ordentlich – an etwa jedem 15. bis 25. Tag ist die Stimmung aber schlecht (unter 35), in Spielzeiten mit klar verfehltem Saisonziel etwa dreimal so oft. Mit Gesprächen (vor allem mit den Führungsspielern), gut dosierten Versammlungen und Teamevents kannst du das deutlich abfedern. Krisen entstehen vor allem durch Niederlagenserien, Tabellendruck, viele Neuzugänge mit Sprachproblemen, unzufriedene Stammkräfte auf der Bank und Konflikte. Steckt die Stimmung gut drei Wochen unter 35, raufen sich die Spieler selbst zusammen (mit einem anerkannten Kapitän stärker, je tiefer die Krise und je kürzer die letzte Aussprache zurückliegt, desto deutlicher) – eine Dauerkrise gibt es also nicht, aber schneller geht es mit dir. Eingreifen hilft spürbar – ständiges Eingreifen nutzt sich ab.

## KI-Vereine
Bei den anderen Vereinen folgt die Stimmung den letzten Ergebnissen; die Moral ihrer Spieler wandert wöchentlich in diese Richtung (Stammkräfte ohne Einsätze und Unzufriedene eine Stufe tiefer).

## Code
- \`engine/dressingRoom.ts\` (Rechnung, Tabellendruck \`goalFactors\`), \`game/dressingRoomGame.ts\` (Tageslauf, KI, Aktionen, \`goalOf\`), \`game/moraleJolt.ts\` (sofortige Sprünge), \`game/dressingRoomEvents.ts\` (Vorfälle), Seite \`views/squad/DressingRoomView.tsx\` + \`dressingRoom/RoomPyramid.tsx\`.
- Felder: \`Player.moraleScore\`, \`Club.dressingRoom\` (darin \`jolts\`, \`joltScan\`, \`listed\`).`,
  },

  // ---------------------------------------------------------------------------
  // NACHRICHTEN
  // ---------------------------------------------------------------------------
  {
    id: 'zentrale',
    category: 'messages',
    title: 'Die Zentrale',
    keywords: ['zentrale', 'dashboard', 'newscenter', 'übersicht', 'fan-app', 'videotext', 'stadionheft', 'sms', 'widgets', 'managerstatus', 'teamstatus'],
    body: `## Aufbau
Die **Zentrale** ist deine Startseite. Oben bleibt das Hauptmenü; den Kalender siehst du nur, solange die Zeit läuft (Überblendung).
- **Zurück / Vorwärts:** Die beiden Pfeile ganz links im Bereichskopf (unter dem Hauptmenü) bringen dich zur vorherigen Seite bzw. nach einem Zurück wieder vorwärts (je bis zu 20 Schritte, auch mit Alt+← / Alt+→). Sobald Zeit vergeht, beginnt der Verlauf neu.
- **Links** stehen kleine Übersichten: Ausschnitt der **Ligatabelle** um deinen Verein, **Liste der Spiele** (die letzten zwei Ergebnisse, die nächsten drei Termine; L = Liga, P = Pokal, E = Europapokal), **Budget** der laufenden Saison, **Managerstatus** (Saisonziel, Vertrauen des Vorstands, Fanstimmung, Mediendruck, Leitbild), **Sperren und Verletzungen**, **Teamstatus** (Stärke der Startelf, Fitness, Frische, Form, Moral) und deine **Taktik** in Kurzform. Ein Klick auf ein Kästchen öffnet die passende Seite. Die Spalte lässt sich scrollen.
- **In der Mitte** liegt das **Newscenter**: links deine Nachrichten, rechts die gewählte Nachricht. Ganz oben in der Liste steht der Block **Wartet auf dich** mit allen Nachrichten, die noch eine Entscheidung brauchen – zweizeilig mit Absender und Frist. Darunter folgen die übrigen Nachrichten nach Heute, Gestern, Diese Woche und Älter, mit kurzem Datum; ungelesene tragen einen lila Punkt. **Gleichartige Meldungen werden gestapelt** (etwa Arztberichte oder die wöchentliche Meldung „zurück in der Jugend“): eine Zeile mit der Anzahl. Ein Klick darauf zeigt rechts alle Meldungen des Stapels als Zeitleiste, ein Klick auf einen Eintrag öffnet die einzelne Meldung, „Alle N Meldungen“ führt zurück. Rechts siehst du oben den Absender mit Symbol und Datum, dann Betreff, Text, beteiligte Spieler und – bei einer offenen Entscheidung – große Knöpfe mit der Restzeit („noch 5 Tage · bis 11.01.1981“). Unten rechts stehen die Gesichter aller beteiligten Spieler (verknüpfte und alle eigenen Spieler, die im Text genannt sind, bis zu vier) mit Position, Alter, Stärke und Moral – ein Klick öffnet das Profil. Nach einer Entscheidung siehst du darunter, wie sich die Moral jedes Beteiligten verändert hat und wie er reagiert: Wer viel Ehrgeiz und Ego hat oder jung ist, reagiert heftig („ist erleichtert und freut sich riesig“, +5), ältere und gelassene Spieler kaum („lässt es ziemlich kalt“, +1). Die Liste zeigt immer nur ganze Zeilen; beim Scrollen rasten die Zeilen ein. Oben filterst du mit großen Knöpfen: **Alle**, **Ungelesen**, **Entscheidungen** (alles, was noch eine Antwort von dir braucht), **Spiele** (Liga und Pokal), **Transfers** (mit Verträgen) und **Verein** (Vorstand, Presse, Training, Medizin, Allgemeines); jede einzelne Kategorie wählst du über die Liste **Kategorie**. In der Liste steht die Kategorie als ruhige Textspalte, Nach jedem neuen Tag ist die **oberste Nachricht** gewählt (im gerade eingestellten Filter); wählst du eine andere, bleibt sie bis zum nächsten Tag gewählt, auch wenn du zwischendurch die Seite wechselst.
- **Was im Newscenter landet:** nur, was deinen Verein betrifft oder eine Entscheidung braucht. Meldungen aus dem übrigen Fußball – Spitzentransfers und Trainerwechsel anderer Vereine, Europapokalsieger, Relegation fremder Ligen, Pokal-Auslosungen nach deinem Aus, Gewinner und Verlierer der Bewertungsrunde – kommen nicht ins Newscenter. **Spielberichte** deiner Spiele (Liga, Pokal, Europapokal) kommen nicht als Nachricht: das Ergebnis siehst du im Spielbericht-Fenster, und unter Aufstellung › Spielplan. Den Trainingsbericht gibt es alle drei Monate, den Monatsabschluss nur, wenn das Konto spürbar geschrumpft ist, mehrere Verlängerungswünsche von Sponsoren kommen in einer Nachricht.
- **Offene Entscheidung:** Solange eine Nachricht eine Entscheidung verlangt, wird oben rechts aus „Weiter“ der rote Brief **Nachrichten**. Ein Klick darauf öffnet die Zentrale und wählt die offene Entscheidung direkt aus. Hast du ein Fenster wie Auslosung, Bewertungsrunde, Saison-Briefing oder Die Besten der Saison gesehen, gilt die passende Nachricht danach schon als gelesen. Solche Fenster kommen immer einzeln nacheinander (zuerst Spielbericht, Bewertung, Briefing und Budget, dann Auslosung, Trainingslager-Bilanz, Transferbilanz, Erstes Training, Kristallstern, Die Besten der Saison, zuletzt die Vorschau „Nächstes Spiel“); solange eines offen ist, steht die Zeit.
- **Rechts oben** die **Übersicht** aller Wettbewerbe der Saison (Deutschland, DDR, international, Auslandsligen der Vorsaison). Ein Klick öffnet Wettbewerbe › Liga, Pokal oder International mit genau diesem Wettbewerb. Dein Verein ist hervorgehoben.
- **Rechts unten** erfährst du, was die Fans über deinen Verein lesen – im Medium der Zeit: bis Mai 1980 das **Stadionheft**, ab Juni 1980 der **Videotext** der öffentlich-rechtlichen Sender, ab 1999 der **SMS-Dienst** aufs Handy, ab Juli 2008 die **Fan-App**.`,
  },
  {
    id: 'messages-system',
    category: 'messages',
    title: 'Nachrichten / E-Mail-System',
    keywords: ['nachrichten', 'berichte', 'email', 'inbox', 'ungelesen', 'badge', 'absender', 'betreff'],
    body: `## Von „Berichte" zu „Nachrichten"
Der frühere „Berichte"-Bereich heißt jetzt **Nachrichten** und funktioniert wie ein E-Mail-Postfach.

## Listenansicht
Jede Nachricht zeigt **Absender, Betreff, Kurztext, Datum, Kategorie** und einen **Ungelesen-Punkt**. In der unteren Navigation erscheint ein **Badge** mit der Zahl ungelesener Nachrichten.

## Detailansicht (E-Mail)
Ein Klick öffnet die **ausführliche Ansicht**: Absender, Betreff, Datum und ein **erklärender Fließtext**, was passiert ist. Beim Öffnen wird die Nachricht als **gelesen** markiert.

## Datenmodell (\`InboxMessage\`)
\`\`\`
id, date, category, from, subject, shortText, bodyText, read, actionRequired?, relatedId?
\`\`\`
Kategorien: transfer, injury, match, board, contract, training, media, general.

## Code
- \`engine/messages.ts\`: \`makeMessage\`, \`pushMessage\`, \`unreadCount\`, \`CATEGORY_META\`.
- Erzeugt u.a. bei Spielergebnissen, Transfers, Bewertungen und Saison-Ereignissen.`,
  },

  // ---------------------------------------------------------------------------
  // SPEICHERN & LADEN
  // ---------------------------------------------------------------------------
  {
    id: 'save-system',
    category: 'save',
    title: 'Startbildschirm, Spielstart & Speicherstände',
    keywords: ['speichern', 'laden', 'save', 'load', 'slot', 'startbildschirm', 'menü', 'manager', 'neues spiel', 'spielstart', 'vereinswahl', 'liga wählen', 'gesicht', 'profilbild', 'mann', 'frau', 'werdegang', 'schwierigkeit', 'datensatz', 'kombinieren', 'weiterspielen'],
    body: `## Startbildschirm
Beim Start erscheint das Hauptmenü. Hast du schon gespielt, steht daneben die Karte **Weiterspielen** mit dem zuletzt gespeicherten Stand.
- **Neues Spiel** – der Spielstart in acht Schritten (unten).
- **Multiplayer** – zwei bis vier Manager an einem Rechner (Artikel *Multiplayer (Hot Seat)*).
- **Spiel laden** – alle Spielstände mit Verein, Manager, Datum im Spiel und Zeitpunkt der Speicherung.
- **Einstellungen** – Spielablauf, Shows, Textmodus, Anzeige, Sprache und Ton (Artikel *Einstellungen und Sprache*).
- **Datensatz-Editor** – Ligen, Vereine, Starspieler und Chronik ändern (Artikel *Datensätze & Datensatz-Editor*).
- **Erfolge** – alle Erfolge und dein Fortschritt.
- **Beenden** – schließt das Spiel.

## Neues Spiel in acht Schritten
1. **Epoche:** das Startjahr (1975–2027) mit Bild und Text der Epoche, den Regeln der Saison (Punkte je Sieg, Auswechslungen, Ausländerregel, Vertragsende mit oder ohne Ablöse, Rückpassregel, Währung, geteiltes Deutschland) und „Was dich erwartet“ aus der Chronik. Oben rechts in der Regel-Box wählst du ein anderes Land aus einer Liste mit Flaggen, um dessen Regeln anzusehen; dein Heimatland legst du erst im Schritt Land fest. Unten wählst du den **Spielmodus**: Normal oder **Ironman** (ein Spielstand, kein Neuladen, Artikel *Ironman-Modus*). Das Startjahr kommt zuerst, weil sich Geburtsjahr und Vereinsauswahl danach richten.
2. **Charakter:** Vor- und Nachname, Geburtsdatum (Alter am 1. Juli des Startjahres), Herkunft (Nationalität, optional eine zweite), dein **Gesicht**, dein **Werdegang** und deine Spielidee. **Herzensverein** und **„Niemals trainieren würde ich“** sind Profilangaben; den „Niemals“-Verein bietet dir im Karrieremodus keiner an.
3. **Fähigkeiten:** Hier wählst du die **Schwierigkeit** und verteilst deine Fähigkeitspunkte auf acht Karten (Leicht 26, Normal 20, Schwer 14 Punkte, dazu die Punkte aus dem Werdegang). Alle Fähigkeiten beginnen auf Stufe 1, beim Start darfst du jede bis Stufe 10 heben. Was du nicht verteilst, bleibt auf dem Konto (Artikel *Manager-Fähigkeiten*). Als reiner Nationaltrainer entfällt der Schritt.
4. **Realismus:** Historisch, **Lebendige Geschichte** (Standard) oder Frei – und ob nur die Ligen oder Ligen und Vereine der Geschichte folgen (Artikel *Realismus: Historisch, Lebendige Geschichte, Frei*).
5. **Land:** alle spielbaren Länder des Startjahres nach Ligaruf; rechts das gewählte Land mit Ligaruf, Ligensystem, Währung und Regeln. Gibt es mehrere Datensätze, wählst du hier den Datensatz; mit **Kombinieren …** stellst du aus Bereichen mehrerer Datensätze einen neuen zusammen. Eine Simulationstiefe gibt es nicht: Alle Länder spielen Spieltag für Spieltag, deine Liga Minute für Minute.
6. **Verein:** oben **Verein wählen** (du suchst ihn selbst aus), **Karriere von unten** (drei Angebote schwächerer Vereine: einer aus dem unteren Drittel der 1. Liga und zwei Zweitligisten aus der oberen Hälfte – bis 1980 je einer aus Nord und Süd; ohne wählbare 2. Liga drei Vereine der 1. Liga) oder **Nur Nationaltrainer** (du betreust nur eine Nationalmannschaft; der Vereinsfußball läuft ohne dich weiter, ein Saison-Briefing gibt es dann nicht; endet deine Amtszeit, meldet sich nach zwei Wochen ein anderer Verband), daneben der Schalter **Zusätzlich Nationaltrainer**. Darunter Liga, Vereine der Liga (sortierbar nach Stärke, Name, Region) und die große Vorschau mit Wappen, Trikots, Stadion, Ansehen, Finanzkraft, geschätzter Kaderstärke, Ziel des Vorstands und Rivalen. Kaderstärke und Ziel sind **Einschätzungen** – die echten Kader entstehen beim Start. Mit Nationaltrainer folgt der Schritt **Nationalteam**.
7. **Feinschliff:** noch einmal die Schwierigkeit (sie gilt nur für die Startbedingungen: Leicht 25 % mehr Startguthaben und mehr Vertrauen des Vorstands, Schwer 20 % weniger und ein skeptischer Vorstand, dazu die Startpunkte für Fähigkeiten – auf den weiteren Spielverlauf hat sie keinen Einfluss), Verletzungen, Privatleben, zukünftige Regeländerungen, Hallenturniere (historisch, halb historisch oder durchgängig), **Starspieler** (alle, die meisten, manche oder keine – Fehlende ersetzt ein erfundener Star gleicher Stärke) und der **Einstieg** mit Saison-Briefing, Auftakt-Animation und begleiteter erster Saison.
8. **Anpfiff:** Die Spielwelt wird schon erzeugt; du siehst Wappen und Trikots, Liga, Saisonziel und Stadion, Kader, Stärke der ersten Elf, den besten Spieler, Mediendruck, Vertrauen des Vorstands und Stimmung der Fans (als Nationaltrainer: Flagge, Weltrangliste, Ziel und Vertrag, deinen Kandidatenkreis und das Vertrauen des Verbands). „Karriere starten“ übernimmt genau diese Welt, danach folgt das Saison-Briefing.

Über die Schrittleiste oben springst du jederzeit zu einem früheren Schritt zurück. Senkst du dabei die Schwierigkeit, kürzt das Spiel deine Verteilung der Fähigkeitspunkte. Das **Spieltempo** ist beim Start nicht wählbar – jedes Spiel beginnt mit 800 ms je Tag, ändern kannst du es im Spiel unter Einstellungen. Das **Punktesystem ist historisch automatisch** (2 Punkte bis 1994/95, ab 1995/96 3 Punkte).

## Dein Gesicht
Im Schritt Charakter wählst du zuerst **Mann** oder **Frau**, darunter stehen je 20 Gesichter. **Zufall** würfelt eines. Du kannst auch ein **eigenes Bild** hochladen; es wird mittig im Kopfformat zugeschnitten.
- **Frisur und Bart gehen mit der Zeit:** Jedes Gesicht gibt es in einer Fassung je Jahrzehnt. Bis 2029 folgt dein Bild dem laufenden Jahrzehnt, Frisur und Bart passen also immer zur Zeit.
- **Ab 2030 wirst du älter:** Dann bleibt der Look von heute, aber das Bild folgt deinem Alter in Stufen (etwa 45, 55, 65 und 75 Jahre).
- Ein eigenes Bild bleibt, wie es ist.

## Werdegang
Der Werdegang gibt dir **Fähigkeitspunkte** zusätzlich zur Schwierigkeit, in sechs Stufen zu je 5 Punkten: **Trainer-Legende** +20, **Ex-Profi** +15, **Taktik-Fuchs** +10, **Jugendtrainer** +5, **Newcomer** 0 (dafür 25 % mehr Erfahrung aus Spielen) und **Quereinsteiger** −5 (Abzug von den Startpunkten). Alle Punkte sind frei verteilbar. Dein Ruf hängt nicht am Werdegang: Er beginnt mit der Größe deines Vereins und entsteht danach im Spiel.

## Speicherstände
- **Spiel laden** und **Spiel speichern** sind ein und dasselbe Fenster, im Hauptmenü wie im Spiel (Zahnrad). Oben steht der aktuelle Stand, darunter **Eigene Spielstände**. Speichern legt einen **neuen Spielstand** an oder **überschreibt** einen vorhandenen (mit Rückfrage), Löschen fragt ebenfalls nach.
- Ironman-Stände tragen das Etikett **Ironman** und lassen sich nur löschen, nicht überschreiben.
- Der Laden-Knopf bleibt gesperrt und zeigt einen Ladekreis, bis das Spiel wirklich geladen ist.
- **Automatisch speichern** (Einstellungen › Spielablauf) sichert am Saisonende und bei wichtigen Meilensteinen.
- **Wo die Stände liegen:** Im Browser speichert das Spiel in der Datenbank des Browsers (auch sehr lange Karrieren passen hinein). Die Desktop-Fassung legt jeden Stand als Datei im Benutzerordner ab; **Spielstand-Ordner öffnen** im Hauptmenü zeigt ihn.
- Spielstände älterer Versionen werden beim Laden automatisch auf den neuen Stand gebracht. Einstellungen werden getrennt vom Spielstand gespeichert und gelten für alle Partien.`,
  },

  {
    id: 'settings',
    category: 'save',
    title: 'Einstellungen und Sprache',
    keywords: ['einstellungen', 'optionen', 'sprache', 'english', 'englisch', 'deutsch', 'übersetzung', 'dark mode', 'dunkel', 'nachtholz', 'obsidian', 'glas', 'hell', 'tischplatte', 'holz', 'auflösung', 'skalierung', 'schrift', 'ton', 'klick', 'spieltempo', 'autosave', 'shows'],
    body: `## Ein Fenster, vier Reiter
Die **Einstellungen** öffnest du im Hauptmenü oder im Spiel über das Zahnrad. Das Fenster hat vier Reiter. Gespeichert wird erst mit **Speichern**; **Standardwerte** setzt alles zurück. Die Einstellungen gelten für alle Spielstände.

## Spielablauf
- **Zeit & Speichern:** **Spieltempo** (wie lange ein Tag dauert, wenn die Zeit läuft; Start 800 ms) und **Automatisch speichern** (am Saisonende und bei wichtigen Meilensteinen).
- **Spielwelt:** **Zufallsereignisse** (Heimweh, Disziplinfälle, Mäzen, Fanprotest, Grippewelle …), **Gehälter anzeigen** (pro Jahr oder pro Woche – nur Anzeige und Eingabe, gerechnet wird gleich) und die **Qualifikation zum Hallenfinale** (1988–2001: Schnitt der Punkte je Spiel wie damals oder Platzierungspunkte je Turnier).

## Fenster & Shows
- **Saison & Spieltag:** Saison-Briefing, Auftakt-Animation, Vorschau „Nächstes Spiel“, **Gegnerbericht** vor dem Spiel, Spielbericht nach dem Spiel, Interviews & Pressekonferenzen, **Co-Trainer-Hinweise** (begleitete erste Saison) und der Transferfenster-Rückblick.
- **Wettbewerbe:** Pokalauslosung als Show (mit Tempo), Hallenturniere als Show oder im Hintergrund (mit Tempo) und die **Ehrungen** (Die Besten der Saison, Gala zum Kristallstern).
- **Kader:** die **Bewertungsrunde** als Show, ihr Tempo und ob sie nach jedem Spieler wartet.
Was du hier abschaltest, geht nicht verloren: Eine Nachricht kommt immer, und Spielbericht, Auslosung und Bewertung lassen sich später auf ihren Seiten nachlesen.

## Textmodus
- **Ablauf:** Lesetempo des Tickers, **Spannungsmoment** (bei Großchancen löst sich der Text erst spät auf) und **Automatische Wechsel** durch den Co-Trainer.
- **Anhalten:** zur Halbzeit (mit Halbzeitansprache), wenn ein Wechsel ansteht (Verletzung, Platzverweis, Erschöpfung oder Vorschlag des Co-Trainers), zur Schlussphase (75. Minute) und bei Rückstand.

## Anzeige & Ton
- **Darstellung Hell oder Dunkel:** Hell („Saphir-Lack“) ist Standard: weiße Hochglanz-Boxen mit Köpfen aus Navy-Lack vor einem Foto, das zum Bereich passt (Büro, Kabine, Trainingsplatz, Presseraum, Stadion …) und zum Jahrzehnt des Spiels – von den 1970ern bis in die 2030er. Über das kleine Bildsymbol links unten wählst du ein anderes Jahrzehnt; „Automatisch“ folgt dem Spieldatum. **Dunkel** („Obsidian-Glas“) schont abends die Augen: ein nächtliches Stadion als Hintergrund mit leichtem Schimmer in der Vereinsfarbe, Boxen aus dunklem Rauchglas, der gewählte Menüpunkt und die Hauptknöpfe glänzen in der Vereinsfarbe, das Spielerprofil hat einen festen dunklen Grund; Papier-Gegenstände wie Kalender, Karriere-Mappe und Zeitungen bleiben Papier, nur gedimmt. Der Datensatz-Editor übernimmt die Wahl.
- **Bildschirm:** **Auflösung** (das Spiel ist für 4K gestaltet und wird 1:1 verkleinert), Anzeige-Modus (Fenster, Randlos oder Vollbild), **UI-Skalierung** (größere Elemente, weniger Inhalt je Seite) und **Schrift vergrößern** (für Laptop und Steam Deck; Spalten werden dann enger).
- **Ton:** Klickgeräusch bei Knöpfen und Reitern mit Lautstärke und Probeklick.

## Sprache
Unter **Anzeige & Ton › Sprache** wählst du die Sprache aller Texte im Spiel. Der Wechsel gilt, sobald du **Speichern** klickst, auch mitten in einer Partie – ein Neustart oder Neuladen ist nicht nötig. Die Sprachen stehen in ihrem eigenen Namen in der Liste (**Deutsch**, **English**, **Español**, **Français**, **Português (Brasil)**).
- **Übersetzt wird alles, was du liest:** Seiten, Fenster, Nachrichten, Spielticker, Pressekonferenzen, Saison-Briefings, Auslosung, Hallenturniere, dieses Handbuch und der Datensatz-Editor.
- **Namen bleiben:** Spieler, Vereine, Städte und Stadien heißen in jeder Sprache gleich. Vereinsnamen sind schon in der Sprache ihres Landes erfunden („Milano Rossa“).
- **Datensätze** können eigene Texte je Sprache mitbringen (Chronik, Ligen, Einrichtungen, Pressefragen). Fehlt eine Fassung, gilt die eingebaute Übersetzung.
- Der Spielstand selbst ist von der Sprache unabhängig: Du kannst eine Partie auf Deutsch beginnen und auf Englisch weiterspielen.`,
  },
  {
    id: 'ironman',
    category: 'save',
    title: 'Ironman-Modus',
    keywords: ['ironman', 'eisenmann', 'ein spielstand', 'kein neuladen', 'neu laden', 'hardcore', 'speichern', 'laden', 'autosave', 'spielstart'],
    body: `## Was ist Ironman?
Ironman wählst du **gleich am Anfang des Spielstarts**. Die Partie hat dann **einen einzigen Spielstand**, den das Spiel selbst schreibt. **Neu laden gibt es nicht:** Jede Entscheidung, jeder Transfer und jedes Ergebnis bleibt, wie es gekommen ist. Später lässt sich Ironman nicht mehr ein- oder ausschalten.

## Wann gespeichert wird
- gleich nach dem Spielstart,
- **jeden Montag** im Spiel,
- **vor dem Anpfiff** eines eigenen Spiels im Textmodus und **direkt nach jedem eigenen Spiel**,
- am Saisonende (auch wenn „Automatisch speichern“ aus ist),
- beim Verlassen über *Hauptmenü* oder *Spiel beenden*.

*Speichern* im Zahnrad-Menü schreibt sofort an denselben Platz, ein Fenster mit weiteren Spielständen gibt es nicht. *Laden* fehlt im laufenden Spiel.

## Kein zweiter Versuch
Schließt du das Spiel, während ein eigenes Spiel im Textmodus läuft, wird es beim nächsten Laden **zu Ende simuliert**. Eine Nachricht im Newscenter sagt dir, was passiert ist; das Ergebnis steht im Spielbericht.
Endet die Amtszeit (Abstieg aus der untersten Liga), gibt es kein *Letzten Spielstand laden*.

## Spielstände
Ironman-Stände tragen in *Spiel laden* das Etikett **Ironman**. Weiterspielen geht wie gewohnt über den Startbildschirm. Andere Partien können einen Ironman-Stand nicht überschreiben; löschen kannst du ihn.`,
  },
  {
    id: 'hotseat',
    category: 'save',
    title: 'Multiplayer (Hot Seat)',
    keywords: ['multiplayer', 'hot seat', 'mehrspieler', 'mitspieler', 'zwei spieler', 'am zug', 'übergabe', 'zug weitergeben'],
    body: `## Was ist Hot Seat?
Zwei bis vier Manager spielen **abwechselnd an einem Rechner**, jeder mit **eigenem Verein**. Du startest es im Hauptmenü über **Multiplayer**.

## Spielstart
Zuerst wählt ihr die Zahl der Manager. Startjahr, Realismus, Land und Feinschliff gelten für alle.
- Charakter, Fähigkeiten und Verein wählt **jeder Manager selbst** über die Reiter oben (Manager 1, Manager 2 …).
- Ein Verein, den schon jemand gewählt hat, ist für die anderen **ausgegraut**.
- Vorerst spielen alle Manager **in derselben Liga** – der Liga des ersten Managers.

## Wer ist am Zug?
Oben in der Kopfleiste steht **Am Zug** mit dem Namen. Bei stehender Zeit gibst du dort den Zug von Hand an einen anderen Manager weiter. Ein **Übergabe-Bildschirm** deckt das Spiel ab, bis der nächste Manager auf *Zug übernehmen* klickt – so sieht niemand, was der andere offen hatte.

## Die Zeit läuft für alle
Die Zeit läuft, bis ein Manager handeln muss: sein **eigenes Spiel** steht an oder eine **Entscheidung** im Postfach ist offen. Dann hält sie **für alle** an und der Übergabe-Bildschirm ruft diesen Manager. Hat er gespielt oder entschieden, geht es mit *Weiter* weiter.
- Jeder Manager hat sein **eigenes Postfach**, eigenes Budget, eigenen Stab und eigene Fähigkeiten.
- Spielen zwei Manager gegeneinander, stellt der Manager am Zug seine Mannschaft auf; der Gegner spielt mit seiner gespeicherten Aufstellung.

## Saisonwechsel
Steigt nur ein Manager auf oder ab, bleibt er vorerst bei den anderen in der Liga; ein anderer Verein wechselt an seiner Stelle.`,
  },
  {
    id: 'league-system',
    category: 'save',
    title: 'Übersicht Ligensystem',
    keywords: ['ligensystem', 'pyramide', 'fünfjahreswertung', 'koeffizient', 'startplätze', 'relegation', 'aufstiegsrunde', 'pokale', 'trophäe', 'landespokal', 'gipfelpokal', 'ebene', 'aufstieg', 'abstieg', 'amateurligen', 'pool', 'ddr', 'ausland', 'ligareform', 'unterbau', 'archiv', 'archiviert', 'zeitraum', 'zeiträume', 'abschlusstabelle', 'sowjetunion', 'jugoslawien', 'tschechoslowakei', 'staffeln', 'ligen der welt'],
    body: `## Übersicht Ligensystem
Das Ligensystem eines Landes siehst du über seine **Flagge**: Ein Klick auf eine Flagge oder einen Ländernamen öffnet das Länderprofil, dort zeigt der Reiter **Ligensystem** die Ligapyramide der laufenden Saison als klickbare Kästen (im Assistenten „Neues Spiel“ steht sie beim gewählten Land). Ligen, die es nicht mehr gibt (DDR nach der Wiedervereinigung, aufgelöste Staaten), zeigen ihren letzten Stand (siehe „Archivierte Ligen“) – ihre alten Tabellen findest du unter Wettbewerbe › Liga.

**Ligen der Welt** und **Ligaansehen** stehen als Reiter unter **Wettbewerbe › Liga**, die Fünfjahreswertung unter **Wettbewerbe › International › Fünfjahreswertung**.

- **Kasten:** Trophäe der Liga (Meisterschale der 1. Ebene, Meisterteller einer Staffel darunter, DDR-Meisterpokal), Name, Zahl der Vereine, Meister-/Europapokalplätze und Auf- und Abstieg als Marken: **„3 Auf“** = direkte Aufsteiger, **„Aufstiegsrunde“** = die Staffelmeister (ab 2012/13 auch der Zweite der Regionalliga Südwest) spielen in gelosten Duellen weniger Plätze aus, **„+1 bester Zweiter“** = der stärkste Zweite aller Staffeln steigt mit auf (2. Liga Nord/Süd bis 1980/81), **„3 Ab“** = Absteiger, **„Relegation“/„Play-offs“** (gelbe Raute) = Entscheidungsspiele um einen Platz nach den Regeln des Landes und der Saison (Zeiger auf die Marke zeigt das Format, Artikel „Relegation & Play-offs“). Die Zahlen kommen aus derselben Rechnung wie der Saisonwechsel. „Dein Verein“ markiert deine Liga.
- **Pokale des Landes (rechts):** Landespokal (in der DDR FDGB-Pokal), Gipfelpokal bzw. Auftaktpokal und in Deutschland der Junioren-Pokal – je mit Trophäe, Format, Stand der Saison und Sieger (sonst dem letzten bekannten). Darunter der Platz des Landes in der Fünfjahreswertung mit seinen Startplätzen der nächsten Saison; „Ganze Wertung“ springt nach Wettbewerbe › International › Fünfjahreswertung. Trophäenfotos erscheinen automatisch, sobald es für eine Trophäe ein Foto gibt – sonst die gezeichnete Trophäe.
- **Liste links:** die Vereine der gewählten Liga – während der Saison als aktuelle Tabelle, vor dem Start als Prognose nach Stärke. Farbkanten zeigen die Zonen: Meister/Aufstieg, Europapokal/Aufstiegschance, Abstieg.
- **Bis zur 4. Ebene:** Für England, Spanien, Italien, Frankreich und Deutschland zeigt die Pyramide die Ligen historisch korrekt je Saison – Zahl der Ebenen, Staffeln und Mannschaften (z. B. Spanien ab 1977 mit einer zusätzlichen dritten Ebene in Staffeln). Die Namen folgen dem Schema in der Landessprache (1. League, 2. Ligue, 3. División …, Artikel „Ligareformen im Ausland“). Ebenen, die im Spiel nicht mit Vereinen laufen, sind **gestrichelt** und reine Strukturangabe („nicht simuliert“).
- **Unterbau:** Die Amateurligen spielen nicht selbst; ihre besten Vereine rücken im Tausch mit den Absteigern der untersten Liga nach.
- **Ligareformen:** Unten stehen die Umbauten (z. B. eingleisige 2. Liga, Wiedervereinigung, 3. Liga); vergangene sind blass, die Reform des gewählten Zeitraums ist hervorgehoben. Ein Klick auf eine vergangene Reform springt in ihren Zeitraum.

### Zeiträume
Oben rechts im Kopf der Box wählst du – wie die Saison unter Wettbewerbe › Liga – den **Zeitraum**: mit den Pfeilen blätterst du durch, die Liste zeigt alle Abschnitte, in denen die Ligastruktur des Landes gleich war (z. B. „1975/76 – 1977/78“, „1981/82 – 1990/91“, „2012/13 – heute“). Ein neuer Abschnitt beginnt, sobald sich eine Ebene ändert: neue Liga, andere Zahl der Staffeln oder Vereine. Die Abschnitte kommen aus denselben Daten, mit denen das Spiel die Ligen aufbaut (deutsche Ligareformen, historische Struktur je Land) und reichen nur bis zur laufenden Saison – kommende Umbauten verrät die Liste nicht.
- **Früherer Zeitraum:** Die Pyramide zeigt die Struktur der letzten Saison des Abschnitts (Ligen, Staffeln, Vereinszahl, Auf- und Absteiger). Links steht die **Abschlusstabelle** dieser Saison, soweit sie im Spielstand noch gespeichert ist; ältere Saisons fallen aus dem Archiv, dann steht dort ein Hinweis.
- **Laufender Zeitraum:** wie bisher die Pyramide der laufenden Saison mit der aktuellen Tabelle.

### Archivierte Ligen
Ligen, die es nicht mehr gibt – die **DDR** ab 1991/92 sowie **Sowjetunion**, **Jugoslawien** (beide ab 1992/93) und **Tschechoslowakei** (ab 1993/94) –, behalten ihr Ligensystem im Länderprofil. Sie zeigen immer ihren **letzten Stand** mit dem roten Stempel **„Archiviert“** und der Zeile „Diese Liga existiert seit … nicht mehr“; frühere Zeiträume dieser Ligen kannst du weiter durchblättern.

### Fünfjahreswertung
Die ganze Wertung steht unter **Wettbewerbe › International › Fünfjahreswertung** (letzter Reiter): eine Tabelle aller Länder, sortierbar nach **Gesamt** oder der **laufenden Saison** (Klick auf den Spaltenkopf).
- **Pl.** = Platz nach vier abgeschlossenen Saisons plus der **laufenden Saison (live)**, **Vorjahr** = amtlicher Platz nach der letzten abgeschlossenen Saison mit Bewegung (+/−). Nach dem amtlichen Platz richten sich die Startplätze dieser Saison.
- **Starter** = Vereine des Landes, die noch im Wettbewerb sind, in Klammern alle Starter der Saison (Zeiger zeigt sie je Wettbewerb).
- **Fünf Saisonspalten** (die laufende hervorgehoben), **Gesamt**, **Teampunkte** = alle Punkte der Starter dieser Saison zusammen, **Rückstand** auf den Platz davor.
- **Startplätze der nächsten Saison** je Wettbewerb (Kürzel der Epoche, Legende unten). Für dein Land stehen sie fest (unterstrichen – so rechnet der Saisonwechsel); bei den anderen Ländern sind sie eine Prognose nach dem heutigen Platz, denn sie werden beim Saisonwechsel mit der vollen laufenden Saison neu gereiht. Die Zeilen sind nach Gruppen gleicher Startplätze getönt (Legende unten), dein Land ist hervorgehoben.
- **Klick auf Punkte einer Saison** öffnet rechts die Punkte **je Verein**: Wettbewerb, in der laufenden Saison der Stand (dabei/ausgeschieden/Sieger), Summe ÷ Starter = Wert des Landes. Für frühere Saisons geht das nur, solange ihre Europapokale im Spielstand-Archiv stehen und die Nachrechnung genau den gespeicherten Wert ergibt; sonst ist die Zelle nicht anklickbar.
- **Klick auf ein Land** öffnet das Länderprofil.
**Punkte wie beim historischen Vorbild** (Regeln der jeweiligen Epoche): je Spiel **2 Punkte für einen Sieg, 1 für ein Remis** (nach Verlängerung; Elfmeterschießen zählt als Remis) – in K.-o.-Runden, Gruppen und Ligaphase gleich. Dazu **Bonuspunkte**: bis 2023/24 je 1 für Viertelfinale, Halbfinale und Finale (Europa-Trophäe ohne Viertelfinal-Bonus); Gruppenphase der Meisterliga bis 1994/95 2, bis 2003/04 1, bis 2008/09 3, danach 4; Achtelfinale der Meisterliga 2004/05–2008/09 1, danach 5; 2021/22–2023/24 Gruppensieger/-zweiter der Kontinental-Liga 4/2, der Europa-Trophäe 2/1 und das Achtelfinale der Kontinental-Liga 1. **Ab 2024/25** je Runde ab dem Achtelfinale 1,5 / 1 / 0,5 (Meisterliga / Kontinental-Liga / Europa-Trophäe) plus ein Bonus nach dem Platz in der Ligaphase (Platz 1: 12 / 6 / 4 bis ab Platz 25: 6 / 0 / 0). Die Teilnahme allein bringt nichts. Wert des Landes = Punkte aller Starter ÷ Zahl der Starter, auf drei Stellen abgeschnitten. Qualifikationsrunden gibt es im Spiel nicht – ihre Punkte fehlen.
- **Start:** Die Wertung beginnt nicht leer. Beim Start in jedem Jahr stehen die **echten Werte der fünf Vorsaisons** jedes Landes in der Tabelle (Europapokal-Länderwertung, Quelle: Bert Kassies, kassiesa.net) – 1975 also die Saisons 1970/71 bis 1974/75. Länder, die es damals noch nicht gab (Ukraine, Kroatien, Tschechien, Slowakei, Serbien), haben Werte erst ab ihrer ersten eigenen Saison; Sowjetunion, Jugoslawien, Tschechoslowakei und DDR stehen nur, solange es sie gibt. Beim Start 2027 ist die Saison 2026/27 noch nicht beendet – dort steht der Schnitt der fünf Saisons davor.
Kompakt stehen Rang, Punkte und Startplätze auch neben der Pyramide und im Länderprofil (Box „Fünfjahreswertung“, dieselben Zahlen wie in der Tabelle; Knopf „Ganze Wertung“).

### Ligen der Welt
Stand der höchsten Liga jedes anderen Landes: Spieltag, Tabellenführer und Ligaruf ± Vorsaison; ein Klick öffnet Tabelle und Begegnungen unter Wettbewerbe › Liga.

**Brasilien, Argentinien, Mexiko, USA, Japan, China und Saudi-Arabien** spielen mit der echten Zahl an Vereinen ihrer Zeit, z. B. Brasilien seit 2006 mit 20, Argentinien 2015 und 2025 mit 30, Japan seit 2024 mit 20, Saudi-Arabien seit 2023 mit 18. In den USA spielen alle Profivereine des Landes (1975–1984 die alte Profiliga, ab 1996 die neue, die mit jedem neuen Verein wächst; Vereine aus Kanada fehlen). Vereinfacht: Brasilien spielt bis 1986 mit 24 Vereinen in einer Tabelle statt in Gruppen, Argentinien in einer Tabelle statt in Zonen. Abstieg gibt es dort nicht – je Saison spielen die stärksten Vereine, die es zu der Zeit gab.

Die Zahlen folgen denselben Regeln wie der Saisonwechsel – was hier steht, passiert am Saisonende auch.`,
  },

  {
    id: 'world-start',
    category: 'leagues',
    title: 'Startjahr, Länder & Weltdaten',
    keywords: ['startjahr', 'start', 'jahr', 'länder', 'land', 'heimatland', 'england', 'italien', 'spanien', 'weltdaten', 'editor', 'simulation', 'spiel für spiel', 'hintergrund', 'echte vereine', 'untere liga', '3. liga', '4. liga', 'ausland'],
    body: `## Startjahr, Länder & Weltdaten
Im Assistenten „Neues Spiel“ wählst du gleich im ersten Schritt **Epoche** das **Startjahr** (1975 bis 2027, Standard 1975) – dort stehen auch die wichtigsten Regeln der Saison (Punkte, Auswechslungen, Ausländerregel, Bosman, Rückpassregel, Währung, DDR) und was in den Jahren danach kommt. Das Heimatland wählst du im Schritt danach. Die Welt entsteht dann so, wie sie in dieser Saison war:
- **Nach 2025/26:** Die echten Daten reichen bis zur Saison 2025/26. Für 2026/27 und 2027/28 schreibt das Spiel die Ligen fort: Tabelle aus der Stärke der letzten zehn Jahre mit etwas Zufall, Auf- und Abstieg und Europapokal-Plätze in der Zahl der letzten echten Saison.
- **Ligen:** Zusammensetzung der 1. und 2. Liga aus den Weltdaten (echte Vereine mit verfremdeten Namen: Stadt, bei mehreren Vereinen einer Stadt plus Farbe). Fehlt eine Saison, nimmt das Spiel die nächstgelegene bzw. die Vereine von 1975.
- **Struktur und Regeln der Epoche:** in Deutschland die Ligareformen bis zum Startjahr (eingleisige 2. Liga, Regionalligen, 3. Liga), die DDR bis 1990/91, Punkteregel des Landes, Währung, Europapokal-Format und die echten Europapokal-Teilnehmer der Saison.
- **Stärke:** Ansehen und Kaderstärke richten sich nach der Tabelle der **Vorsaison** – der Ausgang der Startsaison ist nicht vorgegeben.
- **Vorgeschichte:** Endplätze und Titel der Jahre davor stehen in der Vereins-Historie; Spieler und Starspieler sind im passenden Alter.

### Heimatland
Unter **Verein** wählst du zuerst das **Land**: Deutschland immer, bis 1990 auch die **DDR** (Oberliga oder DDR-Liga, Wiedervereinigung 1991/92 – siehe „DDR-Ligen & Wiedervereinigung“), dazu jedes Land, für das im Startjahr Weltdaten vorliegen. In einem anderen Land spielen die Einheimischen dieses Landes, es gilt dessen Punkteregel und dessen historische Ligastruktur (Größen, Auf- und Absteiger je Saison, Artikel „Ligareformen im Ausland“), es gibt keine deutschen Ligareformen, keine deutschen Hallenturniere (aber die Hallenturniere des eigenen Landes und der Nachbarn, Artikel „Hallenfußball & Hallenfinale“) und keine deutschen Jugendwettbewerbe; Deutschland läuft dann im Hintergrund mit.

**Start in der 3. oder 4. Liga im Ausland:** In den stärksten Ländern (Rang 1–8 der Länderwertung bis zur 4. Ebene, Rang 9–14 bis zur 3. Ebene – Artikel „Ligareformen im Ausland“) kannst du unter **Verein** auch eine Liga der 3./4. Ebene wählen, z. B. England 1995 die 3. oder 4. League, Spanien 2010 eine Staffel der 3. División. Deine Liga bekommt beim Start volle Kader (kleine Stadien, wenig Geld, Ansehen einer unteren Liga), die 1. und 2. Liga und die übrigen Staffeln laufen simuliert mit. Im Heimatland behalten die 3./4. Ebene beim Saisonwechsel die Staffelzahl des Startjahres, die Größen folgen der Geschichte; die Namen bleiben im Schema (3. League, 4. League).

Weltdaten gibt es für alle Länder, die im Europapokal spielten (40 Länder einschließlich der Staaten, die es heute nicht mehr gibt, und ihrer Nachfolger). Bei den großen Ländern stammen die 1. Ligen meist aus Ergebnisdaten; bei vielen kleineren Ländern und bei älteren 2. Ligen sind Meister, Europapokalplätze und Absteiger gesichert, die Reihenfolge im Mittelfeld ist dagegen eine Annäherung. Im Editor kannst du jede Saison korrigieren.

### Simulationstiefe
- **Deine Liga:** volle Kader, jedes Spiel mit der Match-Engine.
- **Übrige Ligen deines Landes und die DDR:** Spielplan und Tabelle Spieltag für Spieltag, Ergebnis aus der Vereinsstärke.
- **Alle anderen Länder:** 1. und 2. Liga ebenfalls **Spieltag für Spieltag** – Hin- und Rückrunde, Ergebnis aus Vereinsstärke und Heimvorteil, Punkteregel des Landes, Auf- und Abstieg; zu sehen unter **Wettbewerbe › Liga** (Länderwahl) und als Überblick unter **Wettbewerbe › Liga › Ligen der Welt**. Die Endtabelle bestimmt Meister und Europapokal-Starter des Landes. Dazu kommt in jedem Land der **Landespokal mit echten Runden** (alle Erst- und Zweitligisten, jede Runde neu gelost) und die **Einzelwertungen** (Torschützen, Vorlagen, Scorer, Karten, Weiße Weste) je Liga und Pokal aus dem Spielerpool. In den stärksten Ländern laufen auch die **3. und 4. Liga** Spieltag für Spieltag mit (ohne Kader und Einzelwertungen, Artikel „Ligareformen im Ausland“). Eine Wahl je Land („Spiel für Spiel“ oder „Hintergrund“) gibt es nicht mehr: jede Liga wird gleich gespielt, das kostet kaum Rechenzeit und wenig Speicher. Ältere Spielstände werden beim Laden umgestellt; die laufende Auslandssaison wird dabei einmal neu ausgespielt.

### Editor
Im Datensatz-Editor sind alle Länder – auch Deutschland – gleich bearbeitbar: unter **Vereine** jeder Verein mit Name, Kürzel, Stadt, Farben, Gründung, Stadion, späteren Umbenennungen, Wappen, Trikots und seiner Liga in jeder Saison; unter **Ligen je Saison** die 1./2. Liga in Tabellenreihenfolge, Pokalsieger und Europapokal-Teilnehmer. Gründung und Stadion gelten, wenn das Land beim Spielstart dein Heimatland ist. Geänderte deutsche Namen gelten auch für die Startvereine von 1975.`,
  },

  // ---------------------------------------------------------------------------
  // PLATZHALTER FÜR SPÄTERE BLÖCKE
  // ---------------------------------------------------------------------------
  {
    id: 'training-planner',
    category: 'training',
    title: 'Trainingsplan: Bausteine ziehen',
    keywords: ['training', 'trainingsplan', 'wochenplan', 'baustein', 'block', 'einheit', 'ziehen', 'vorlage', 'spieltag', 'regeneration', 'anreise', 'videoanalyse', 'pressing', 'athletik', 'hallentraining'],
    body: `## Trainingsplan
Unter **Training › Trainingsplan** legst du die Trainingswoche fest: **7 Tage** mit je **drei Feldern** – **Vormittag**, **Nachmittag** und **Abend / Zusatz** (die Zusatzeinheit belastet ×1,3, bringt aber auch etwas mehr Lernreiz). Die Seite hat fünf Reiter:
- **Mannschaftstraining:** die Woche in **Zeilen** (je Tag Vormittag, Nachmittag, Abend) mit einem Feld je Einheit; Spieltage erscheinen als dunkle Zeile mit dem Gegner, rechts die **Belastung** je Tag als Kästchen. Rechts oben das **gewählte Feld** als Foto mit Beschreibung, Leitung im Trainerteam, Intensität (Kästchen), Belastung und dem Bereich, auf den der Baustein am stärksten wirkt; darunter die **Wirkung der Woche** (Fitness je Tag, Verletzungsrisiko, Entwicklung als Wort von „sehr schlecht“ bis „stark“, Bereiche als Kästchen von „gering“ über „mittel“ bis „sehr stark“).
- **Individuelle Spieler:** der Kader als Liste mit **Förderung**, **Trainingsziel** – Mannschaftstraining oder eine **Zusatzposition** (Positionstraining) – und **Fortschritt** (fünf Kästchen bis zur Trainingsgrenze 85), dazu Fitness und Frische. Ein Klick auf eine Zeile zeigt den Spieler rechts groß; darunter wählst du in der Box **Trainingsziel** unter **Position** jede Position auf dem Spielfeld (Torwart getrennt) oder unter **Fähigkeit** einen **Schwerpunkt** und startest ihn mit **Ziel trainieren**: Ein gewählter Wert steigt deutlich schneller, alle übrigen Werte zusammen um genau so viel langsamer – der Spieler lernt nicht mehr, nur gezielter. Höchstens drei **Förderspieler**.
- **Jugendspieler:** links, wer aus der Jugend bei den Profis trainiert, und die Wirkung (alle lernen gleich viel schneller; der **Abzug Profis** als Wort: bis zum dritten „Keiner“, ab dem vierten „Minimal“); rechts alle Kandidaten ab 15 Jahren mit „Mittrainieren“.
- **Trainingsgruppen:** fünf Karten – **Torhüter**, **Abwehr**, **Mittelfeld**, **Angriff** und **Reha** (Verletzte und Spieler mit Fitness unter 50). Der Wochenplan gilt für alle; in jeder Karte stellst du ein, wie die Gruppe ihn umsetzt: **Leitung** (ein Trainer aus deinem Trainerteam – je besser im Fach, desto mehr Lernreiz; ohne eigenen Trainer leitet der Cheftrainer nebenbei; jeder Trainer leitet höchstens eine Gruppe; mehr als 8 Spieler je Trainer senken den Lernreiz), **Härte** (Schonen, Normal, Hart – verschiebt Lernreiz, Belastung und Verletzungsrisiko nur für diese Gruppe) und **Schwerpunkt** (ein Bereich steigt für die ganze Gruppe schneller, die übrigen um genau so viel langsamer). Darunter **Woche gesamt** mit Lernreiz, Belastung, Verletzungsrisiko und den Gruppen ohne eigenen Trainer.
- **Motto und Aufteilung:** Jede Gruppenkarte hat zusätzlich ein **Motto** (17 zur Auswahl, z. B. „Disziplin“, „Konkurrenzkampf“ oder „Kopf frei“), das Lernreiz, Belastung, Verletzungsrisiko und Form der Gruppe leicht verschiebt – die Auswahlliste nennt die Wirkung. Die Spieler stehen mit Gesicht, Position, Stärke und Potenzial in der Karte; ziehe einen Spieler in eine andere Karte, um ihn dort trainieren zu lassen. **Standardaufteilung** (oben in „Woche gesamt“) stellt die Aufteilung nach Positionen wieder her; Verletzte sind immer in der Reha.
- **Langfristig:** der **Saisonverlauf** Woche für Woche bis zum 30. Juni – mit den echten Spielterminen, Einheiten, Fitness je Tag, Risiko, Schwerpunkt, Trainingslagern und Winterpause. Wähle eine Woche und eine Vorlage: **ab diesem Montag lädt der Trainerstab die Vorlage** in deinen Wochenplan (die laufende Woche sofort). Darunter die **Philosophie** je Saisonabschnitt.

### Bedienung
- **Feld wählen:** Feld anklicken – rechts erscheint die Einheit. **Tauschen** (bzw. **Baustein wählen** bei einem freien Feld) zeigt die Bausteine in Reitern (Fitness, Technik, Taktik, Sonstiges); ein Klick setzt den Baustein ins gewählte Feld, Ziehen legt ihn in ein beliebiges Feld.
- **Ziehen:** Ein belegtes Feld auf ein anderes ziehen **tauscht** beide.
- **Leeren:** **Feld leeren**, auf „Frei“ (Reiter Sonstiges) setzen, **doppelklicken** oder **rechtsklicken**; „Woche leeren“ leert alle Felder.
- **Vorlagen („Trainingswoche laden“):** Ausgewogen, Vorbereitung, Englische Woche, Taktikwoche, Abschluss & Technik, Schonung.
- **Diese Woche / Nächste Woche:** Der Plan ist eine Wochenvorlage; die Ansicht zeigt, wie die echten Spiele ihn verändern.

### Spiele sperren Felder
- **Spieltag** (Liga, Pokal, Europapokal): kein Training.
- **Tag nach dem Spiel:** Vormittag fest **Auslaufen** (Regeneration).
- **Abend vor einem Auswärtsspiel:** **Anreise**, kein Training.

### Bausteine
Jeder Baustein hat ein Symbol, eine Intensität (Striche oben rechts), eine Belastung und gewichtete Attribute: Ausdauer, Kondition, Sprint, Koordination, Kraft, Technik, Dribbling, Passspiel, Flanken, Torschuss, Kopfball, Zweikampf, Taktik, Spielform, Torwart, Standards und Regeneration. Mit der Zeit kommen neue hinzu:
| Baustein | ab | Hintergrund |
|---|---|---|
| Pressing & Umschalten | 1988 | Mailand Rot-Schwarz macht das Pressing populär |
| Videoanalyse | 1993 | systematische Spielanalyse (Prozone/Amisco Mitte der 90er) – wirkt nur mit Analyst richtig |
| Mentaltraining | 2003 | Sportpsychologie wird Teil des Profialltags |
| Athletik & Stabilisation | 2004 | funktionelles Athletiktraining, senkt das Verletzungsrisiko |
| Hallentraining | 1976–2004 | Hallenfußball im Winter: leicht Technik/Ballgefühl/Wendigkeit, Nov.–Jan. volle Wirkung und Hallenform fürs nächste Turnier (Artikel „Hallenfußball & Hallenfinale“) |

### Was welcher Baustein trainiert
Jeder Baustein stärkt bestimmte Werte; die Bereiche der **Wirkung der Woche** fassen sie zusammen, und genau dieser Reiz geht jede Woche auf die Werte deiner Spieler. „Wirkt auf“ nennt den stärksten Bereich eines Bausteins und einen zweiten, wenn er mindestens 60 % davon erreicht. **Kopfball** zählt je zur Hälfte zu Offensive und Defensive, weil er vorn und hinten gebraucht wird.
| Baustein | Wirkt auf |
|---|---|
| Ausdauerlauf | Ausdauer |
| Konditionszirkel | Ausdauer |
| Sprinttraining | Schnelligkeit |
| Beweglichkeit & Balance | Schnelligkeit |
| Krafttraining | Kraft |
| Technikschulung | Technik |
| Dribbling & Finten | Technik |
| Passspiel | Passspiel |
| Flankentraining | Passspiel |
| Abschlusstraining | Offensive |
| Kopfballtraining | Offensive + Defensive |
| Zweikampf & Verteidigung | Defensive |
| Taktik & Positionsspiel | Spielverständnis |
| Spielform (Match Practice) | Spielverständnis |
| Torwarttraining | Torwart |
| Standardsituationen | Standards |
| Mentaltraining | Spielverständnis |
| Regeneration | – |
| Hallentraining | Technik |
| Pressing & Umschalten | Ausdauer + Defensive |
| Videoanalyse | Spielverständnis |
| Athletik & Stabilisation | Schnelligkeit + Kraft |

### Wochenwirkung
- **Schwerpunkte:** Balken je Bereich (Ausdauer, Schnelligkeit, Kraft, Technik, Passspiel, Offensive, Defensive, Spielverständnis, Standards, Torwart). Sie lenken, **welche** Attribute bei den nächsten Bewertungen wachsen.
- **Fitness je Tag:** Grund-Regeneration 10 minus Belastung.
- **Verletzungsrisiko:** Jeder Trainingstag birgt ein kleines Risiko (im Schnitt etwa jeder 200. Spieler je Einheit, wie in den Studien der Profivereine) – lockere Tage weniger, harte Tage mit viel Belastung deutlich mehr; müde Spieler (Fitness < 50) fast doppelt so viel. Fitness- und Medizinwissen im Trainerteam senkt es um bis zu 30 %. Welche Verletzungen es gibt, steht im Artikel *Verletzungen & Medizin*.
- **Entwicklung:** Der Trainingsumfang verändert das Entwicklungstempo leicht (etwa −6 % bei fast keinem Training bis +5 % bei vollem Programm; Überlastung kostet wieder).
- **Trainerteam:** Jeder Baustein wird von einem Fachgebiet angeleitet (Fitness, Technik, Taktik, Torwart, Mentales, Analyse). Der Beste deines Teams in diesem Fach bestimmt den Lernfaktor (0,85 ohne Fachmann bis 1,2 mit Spitzenkraft).`,
  },
  {
    id: 'injuries-medicine',
    category: 'condition',
    title: 'Verletzungen & Medizin',
    keywords: ['verletzung', 'verletzt', 'diagnose', 'kreuzband', 'muskelfaserriss', 'zerrung', 'meniskus', 'achillessehne', 'gehirnerschütterung', 'rückfall', 'behandlung', 'operation', 'arzt', 'mannschaftsarzt', 'arztbericht', 'reha', 'karriereende', 'früher zurück'],
    body: `## Wie oft
Die Häufigkeit folgt der Verletzungsstudie der europäischen Spitzenvereine (2001–2022): im Spiel etwa **27,5 Verletzungen je 1000 Spielstunden**, im Training **4,1** – rund **zwei Verletzungen je Spieler und Saison**, bei einem Verein also 35 bis 45 im Jahr. Im Schnitt fehlen **zwei bis drei Spieler** gleichzeitig. Die meisten sind kurz: etwa ein Fünftel dauert 1–3 Tage, ein Viertel 4–7 Tage, gut ein Drittel bis vier Wochen, knapp ein Fünftel länger.

## Diagnosen
Jede Verletzung ist eine echte Diagnose mit Ort, Hergang und Ausfallzeit nach der Studie, z. B.:
| Diagnose | typisch raus | Rückfälle |
|---|---|---|
| Prellungen (Oberschenkel, Fuß, Knie …) | 4–6 Tage | selten |
| Muskelfaserriss hinterer Oberschenkel (häufigste Verletzung) | 2–3 Wochen | jeder Sechste |
| Adduktorenzerrung | 1–2 Wochen | jeder Sechste |
| Außenbandverletzung Sprunggelenk | 1–2 Wochen | jeder Siebte |
| Innenbandriss Knie | 2–4 Wochen | jeder Zehnte |
| Meniskusriss | 5–7 Wochen | jeder Vierte |
| Kreuzbandriss | 7 Monate (heute) | selten |
| Achillessehnenriss | 5 Monate (heute) | selten, aber jeder Fünfte kehrt nie zurück |

Im **Spiel** passieren vor allem Prellungen, Bänder- und Knieverletzungen (Kreuzbandrisse 20-mal häufiger als im Training), im **Training** eher Zerrungen und Überlastungen. Ältere Spieler trifft es öfter an Wade und Achillessehne, junge häufiger mit Ermüdungsbrüchen im Mittelfuß.

## Medizin je Epoche
Die Behandlung hängt vom Jahr ab:
- **Kreuzbandriss:** bis 1984 Bandnaht und Gips – fast ein Jahr raus, oft das Karriereende; ab 1985 offene Kreuzbandplastik; ab 1995 per Gelenkspiegelung; heute rund sieben Monate.
- **Meniskus:** bis 1984 offene Entfernung (lange raus, das Knie leidet); ab 1985 Teilentfernung per Spiegelung (gut fünf Wochen); ab 2005 wahlweise **Naht** – länger raus, aber seltener Rückfälle.
- **Achillessehne, Schienbeinbruch, Knorpelschaden:** früher lange Gipszeiten und oft bleibende Schäden, heute deutlich bessere Aussichten.
- **Gehirnerschütterung:** vor 2014 gab es keine Pause-Regel – nach ein, zwei Tagen spielte man wieder (mit höherem Rückfallrisiko); seitdem Pause nach Protokoll.
- **Nasenbeinbruch:** ab 2000 spielt man mit Gesichtsmaske weiter.
- **Hamstring-Verletzungen** nehmen seit 2001 um etwa 4 % je Jahr zu (höheres Tempo).

## Rückfälle, Karriereende
- Nach der Rückkehr kann dieselbe Verletzung wieder aufbrechen – so oft, wie es die Studie für die Diagnose zeigt; die meisten Rückfälle kommen in den ersten zwei Monaten. Ein Rückfall dauert etwa ein Fünftel länger.
- Schwere Verletzungen können **Schnelligkeit, Antritt und Beweglichkeit** kosten. Wer älter als 28 ist, beendet nach einer schweren Knie- oder Achillessehnenverletzung manchmal seine Karriere im Sommer.

## Dein Mannschaftsarzt
- Ausfälle über zwei Wochen meldet er **einzeln**: Diagnose, Hergang, Behandlung, Rückkehr, Rückfallgefahr. Kennt die Epoche zwei Behandlungen (z. B. Meniskusnaht oder Teilentfernung, Schraube oder Gips, Operation der „weichen Leiste“), **entscheidest du** – sonst gilt nach zwei Tagen seine Empfehlung.
- Kürzere Ausfälle kommen **montags gesammelt im Arztbericht**.
- **Früher zurückholen:** Bei langen Ausfällen fragt er kurz vor Ende der Reha, ob der Spieler früher zurück soll – das spart Tage, macht einen Rückfall aber fast doppelt so wahrscheinlich.
- Medizinisches Personal, Mediziner im Trainerteam und das Reha-Zentrum senken das Risiko und verkürzen die Reha.
- Im Spielerprofil (Reiter **Details**) stehen Diagnose, Behandlung, Rückkehr und Rückfallgefahr sowie alle Verletzungen der Karriere.`,
  },
  {
    id: 'medical-check',
    category: 'condition',
    title: 'Medizincheck vor dem Transfer',
    keywords: ['medizincheck', 'medizinischer test', 'transfer', 'arzt', 'mrt', 'kernspin', 'röntgen', 'rückfall', 'verletzungsanfällig', 'ablöse nachverhandeln', 'fehlkauf', 'ki-vereine'],
    body: `## Wann
Hast du dich mit dem abgebenden Verein auf die Ablöse geeinigt, untersucht dein medizinischer Stab den Spieler, bevor du mit ihm über den Vertrag sprichst (bei ablösefreien Wechseln gleich zu Beginn). Am Verhandlungstisch ist das der Schritt **Medizincheck** zwischen „Verein“ und „Spieler“.

## Was der Arzt findet
Wie gründlich untersucht wird, hängt von der Zeit ab:
| Zeit | Untersuchung |
|---|---|
| 1975–1982 | Der Vereinsarzt schaut kurz drauf: abhören, Blutdruck, Gelenke abtasten. |
| 1983–1999 | Gründliche Untersuchung mit Röntgenaufnahmen und Ultraschall. |
| 2000–2011 | Kernspintomografie (MRT) der belasteten Gelenke, Laktattest. |
| ab 2012 | Komplettcheck: MRT, Herzultraschall und EKG, Bewegungsanalyse, Krankenakte. |
Ab 2000 braucht die volle Technik einen eigenen **Mannschaftsarzt**, sonst untersucht eine Klinik eine Stufe einfacher. Das Fachwissen **Medizin** deines Stabs macht jede Stufe etwas treffsicherer.

Eine aktuelle Verletzung sieht jeder Arzt. Was nicht ausgeheilt ist (ein drohender Rückfall), ein schwerer Folgeschaden und die verdeckte **Verletzungsanfälligkeit** findet 1975 kaum jemand, heute fast immer. Übersehenes bleibt im Spieler – es kann dich später erwischen.

## Deine Entscheidung
- **Weiter zum Spielergespräch:** Der Transfer läuft normal weiter.
- **Ablöse nachverhandeln:** Nur bei bedenklichem Befund, ein Versuch. Je nach Schwere senkt der Verein die Ablöse um 12 oder 25 % – harte Verhandler lehnen eher ab.
- **Transfer abbrechen:** Das Gespräch endet.

## Die anderen Vereine
Auch die KI-Vereine lassen jeden Neuzugang und jeden Leihspieler untersuchen – mit derselben Technik ihrer Zeit und ihrem eigenen Mannschaftsarzt. Große Vereine mit gutem Arzt finden mehr, kleine Vereine in den 70ern fast nichts.
- Droht ein Karriereende, platzt der Wechsel.
- Bei bedenklichem Befund (nicht ausgeheilt, lange Krankenakte, anfälliger Körper) drückt der Käufer die Ablöse um 12 % oder lässt den Wechsel meist platzen. Eine Leihe sagt er ab.
- Das gilt auch, wenn ein KI-Verein **deinen** Spieler kauft: Nimmst du ein Angebot an, kann der Käufer nach dem Medizincheck weniger zahlen oder abspringen.
- Übersieht der Arzt etwas, wird es ein **Fehlkauf**: Bricht die alte Verletzung beim neuen Verein innerhalb eines Jahres wieder auf oder fällt der Neuzugang lange aus, berichtet die Sportpresse darüber.`,
  },
  {
    id: 'opponent-report',
    category: 'tactics',
    title: 'Gegnerbericht',
    keywords: ['gegnerbericht', 'gegner', 'scout', 'vorbereitung', 'vorteil', 'empfehlung', 'gegnerbeobachter', 'videoanalyse', 'videoanalyst', 'datenanalyst', 'spielanalyst', 'nächstes spiel', 'vorschau'],
    body: `## Wo
Vor jedem eigenen Pflichtspiel kommt zuerst der **Gegnerbericht** deines Stabs. **Weiter zur Aufstellung** (Leertaste) bringt dich danach direkt zur Aufstellung; von dort geht es über „Nächstes Spiel“ wie gewohnt zum Anpfiff. **Überspringen** (Esc) öffnet gleich die Vorschau. In der Vorschau öffnet der Knopf **Gegnerbericht** das Blatt jederzeit wieder. Abschalten lässt sich das Fenster vor dem Spiel unter Einstellungen › Saison & Spieltag.

## Was drinsteht – je nach Zeit und Stab
| Bericht | Wann | Inhalt |
|---|---|---|
| Notiz von der Tribüne | bis 1992 (und später ohne Analysten) | Ein Spiel gesehen (mit Gegnerbeobachter zwei). Formation nur „vermutlich“, zwei gefährliche Spieler in Worten, Spielweise. Mit Gegnerbeobachter auch die Schwachstelle. |
| Videoanalyse | ab 1993 mit Videoanalyst oder Spielanalyst | Drei bis vier Spiele auf Video: sichere Formation, Stärken der drei gefährlichsten Spieler, Schwachstelle, Standards, Empfehlung. |
| Datenbericht | ab 2013 mit Datenanalyst oder Spielanalyst | Dazu Zahlen: Pressinghöhe, Abwehrlinie in Metern, Flügelspiel, lange Bälle, Tore und Gegentore je Spiel, Saisonwerte der Spieler. |
Das Fachwissen **Analyse** deines Stabs entscheidet, wie oft die Formation auf der Tribüne stimmt, wie genau die Zahlen sind und wie viel im Bericht steht. 

## Wirkung im Spiel
Jeder Bericht enthält Empfehlungen (Tribüne eine, mit viel Analyse-Wissen zwei; Video zwei; Daten drei). Stellst du deine **Taktik** danach ein, bekommt deine Mannschaft im Spiel einen kleinen Vorteil, wie eine gute Tagesform:

| Empfehlung | passt, wenn deine Taktik … |
|---|---|
| Hohe Abwehrlinie des Gegners | Tempo mindestens 60 |
| Gegner presst früh | Tempo mindestens 55 und kein kurzer Aufbau |
| Gegner lauert auf Konter | nicht offensiv, Abwehrlinie höchstens 50 |
| Gegner kommt über außen | Breite mindestens 60 (über die Flügel) |
| Gegner schwach in der Luft | hohe Flanken |
| Kein klares Muster | immer erfüllt |

Den vollen Vorteil gibt es, wenn alle Empfehlungen umgesetzt sind, sonst anteilig: Notiz von der Tribüne 0,3–0,5 %, Videoanalyse 0,45–0,75 %, Datenbericht 0,6–1 % (je nach Fachwissen Analyse). Das ist bewusst klein: über eine Saison ein paar Punkte. Auch die KI-Trainer bereiten sich auf dich vor, je nach ihrer Taktik-Fähigkeit: ein schwacher Trainer holt ein Drittel des Höchstwerts, ein starker vier Fünftel. Einen Vorsprung hast du also nur, wenn du gründlicher arbeitest als der Trainer gegenüber. Voraussetzung ist, dass du den Bericht **gelesen** hast (Fenster vor dem Spiel mit „Weiter zur Aufstellung“ oder in der Vorschau geöffnet); übersprungen gibt es nichts. Im Bericht zeigt ein Haken, welche Empfehlung deine Taktik schon erfüllt; auf der Aufstellungsseite steht im Kopf der Box „Taktik“ der Stand (z. B. „Gegnerbericht 1/2“).`,
  },
  {
    id: 'training-fitness',
    category: 'training',
    title: 'Fitness, Belastung & Regeneration',
    keywords: ['fitness', 'belastung', 'regeneration', 'müdigkeit', 'erholung', 'load', 'extraeinheit'],
    body: `## Fitness-Modell
Jeder Trainingstag verrechnet eine **Grund-Regeneration** gegen die **Trainingsbelastung**:

\`\`\`
Fitness-Delta (pro Tag) = 10  −  Summe der Slot-Belastungen
Extraeinheit: Belastung × 1.3
\`\`\`

- **Grund-Regeneration:** +10 Fitness/Tag (\`DAILY_BASE_RECOVERY\`).
- **Belastung** je Slot = Belastungswert des Blocks (siehe Blocktabelle). Die **Extraeinheit** zählt mit **Faktor 1.3**.
- Der **Regenerationsblock** hat eine negative Belastung (−4) und wirkt daher zusätzlich erholend.

### Faustregeln
- **Zwei mittlere Einheiten** (z.B. 3.5 + 3.0 = 6.5) → Delta ≈ **+3.5**: solides Training mit **leichter Regeneration**.
- **Zwei harte Einheiten + Extraeinheit** → Delta deutlich **negativ**: die Fitness sinkt (Übertraining droht).
- **Wenig/kein Training oder Regeneration** → starke Erholung (bis +10 und mehr).

Die Vorschau im Planer zeigt für jeden Tag das erwartete **Fitness-Delta** (grün = Erholung, gelb = neutral, orange/rot = Ermüdung) sowie die **Ø Fitness/Tag** der ganzen Woche.

### Auswirkungen
- Sinkt die Fitness dauerhaft unter ~35, drohen **Abwertungen durch Übertraining** (siehe Entwicklung).
- Müde Spieler **lernen langsamer** (die Frische dämpft den Lerneffekt).
- Verletzte Spieler trainieren nicht (nur Verletzungs-Countdown läuft weiter).`,
  },
  {
    id: 'player-hidden-values',
    category: 'development',
    title: 'Charakter, verdeckte Werte & Attribut-Wirkung',
    keywords: ['charakter', 'einstellung', 'professionalität', 'ehrgeiz', 'anpassungsfähigkeit', 'konstanz', 'nervenstärke', 'trainingsfleiß', 'fleiß', 'entwicklungstempo', 'ausnahmetalent', 'verdeckt', 'versteckt', 'einschätzung', 'scout', 'trainerteam', 'verletzungsanfälligkeit', 'attribut', 'wirkung', 'kenntnis'],
    body: `## Charakter
Jeder Spieler hat fünf Charakterwerte. Du siehst sie im Spielerprofil im Reiter **Allgemein** unter **Persönlichkeit** (zusammen mit Führungsqualitäten, Lauffreudigkeit und Aggressivität, acht Werte) in fünf Stufen: sehr niedrig, niedrig, mittel, hoch, sehr hoch (rot = niedrig, gelb = mittel, grün = hoch).
- **Professionalität:** wie ernst er Training und Lebenswandel nimmt. Sie treibt zusammen mit Ehrgeiz und Lauffreudigkeit die Entwicklung an (Profis ×0,7 bis ×1,3, Jugendspieler ×0,85 bis ×1,15) und bremst im Alter den Abbau. Wenig professionelle Spieler fallen eher durch Eskapaden auf.
- **Ehrgeiz:** wie sehr er nach oben will. Er beschleunigt die Entwicklung und macht mit 24–27 Jahren noch einen späten Leistungssprung möglich. Ehrgeizige Spieler verlangen aber mehr Gehalt, verlängern ungern bei kleineren Vereinen und lassen sich leichter weglocken.
- **Anpassungsfähigkeit:** wie schnell er sich in neuer Umgebung zurechtfindet. Er lernt die Sprache schneller, kommt in Kabine und Mannschaft eher an und lässt sich besser beruhigen.
- **Konstanz:** wie gleichmäßig er spielt. Unbeständige Spieler haben öfter schwache Tage und schwanken stärker von Spiel zu Spiel (bis etwa ±15 %), konstante liefern Woche für Woche. Erfahrung hilft zusätzlich.
- **Nervenstärke:** wie er mit Druck umgeht – in Derbys, Pokal- und Europapokalspielen, engen Schlussphasen und im Elfmeterschießen bis etwa ±6 % Leistung (zusammen mit der Ruhe am Ball).

### Wie genau du sie siehst
- **Eigene Spieler und eigene Jugend:** Das Trainerteam kennt die Werte genau.
- **Fremde Spieler:** Es zählt die **Kenntnis** wie in der Spalte „Kenntnis“ im Transfermarkt (Liga, Medien, direkte Duelle, Scouting-Stab, Software, Scouts im Ausland, Berichte, Verhandlungen). Wenig Kenntnis = **unbekannt** (gestrichelte Skala), ab „bekannt“ eine **grobe Einschätzung** über zwei benachbarte Stufen (z. B. „mittel bis hoch“ – die wahre Stufe liegt immer darin), ab „genau bekannt“ der genaue Wert.
- Im Datensatz-Editor stellst du die Charakterwerte der Starspieler in der Gruppe **Charakter** ein.

## Verdeckte Werte
**Verletzungsanfälligkeit** und **Entwicklungstempo** sind verdeckt – schon in der Jugend. Du siehst nie eine Zahl, nur eine **Einschätzung** („kaum kleinzukriegen“, „saugt alles auf“).
- **Verletzungsanfälligkeit:** robuste Spieler verletzen sich im Spiel nur gut halb so oft wie anfällige; auch im Training.
- **Entwicklungstempo:** wie schnell ein Spieler lernt – in der Jugend und als Profi ×0,8 (langsam) bis ×1,2 (sehr schnell).
- Dazu verdeckt: **Frühreife** (früh fertig oder Spätentwickler) und **Langlebigkeit** (verschiebt den Abbau um bis zu anderthalb Jahre).
- **Eigene Spieler:** Das **Trainerteam** (bzw. deine Scouts, wenn sie besser sind) urteilt. Jede volle Saison im Verein macht das Urteil treffsicherer; nach **drei vollen Saisons** (Jugendjahre zählen mit) ist es **genau** – wie beim Potenzial.
- **Fremde Spieler:** Die **Scouts** urteilen – je besser dein Scouting (und je länger ihr verhandelt), desto genauer. Ohne Kenntnis heißt es „noch kein Urteil“.
- Jede Einschätzung kann **danebenliegen**: Jeder Spieler hat einen festen Schätzfehler, der mit wachsender Kenntnis schrumpft.
- Im Spielerprofil (Reiter **Allgemein**, Spielerdaten) stehen auf freien Zeilen die **Verletzungsanfälligkeit** als Einschätzung, die **Verletzungen** seiner Karriere (Anzahl, zuletzt wann) und seine **Höchste Stärke** – mit dem Jahr und wie weit er heute darunter liegt; bei fremden Spielern als Spanne.

### Starspieler
Im Datensatz stecken bekannte Starspieler der Fußballgeschichte – etwa zehn der bekanntesten Spieler jedes Geburtsjahrgangs ab 1955, aus allen Kontinenten und für alle Positionen, mit verfremdeten Namen. Dazu kommen je Jahrgang ein paar unbekannte Überraschungen, und nach den realen Jahrgängen entstehen die Starspieler der Zukunft zufällig – sehr selten auch ein **Jahrhunderttalent**, das bis an die Spitze der Skala kommen kann (nur ein, zwei pro Jahrzehnt). Feste Vereine haben sie nicht: Wo sie aufwachsen, entscheidet jeder Spielstand neu. Sie werden nicht angekündigt und tragen keine Markierung.
- **Herkunft:** Mit 15 spielen sie in der Jugend eines Vereins ihres Heimatlandes – meist bei einem Verein der 1. Liga mit guter Jugendarbeit, selten in der 2. Liga, manchmal auch in deiner Akademie oder einem deiner Jugendcamps. Spieler aus Übersee wachsen in ihrer Heimat auf und wechseln im üblichen Alter nach Europa.
- **Wege:** Große Vereine ihres Landes werben sie schon in der Jugend ab. International wechseln sie erst, wenn es erlaubt ist (Schutz Minderjähriger, im Ostblock erst nach der politischen Öffnung – vorher nur durch eine seltene Flucht – aus der DDR häufiger als aus den anderen Ländern, meist bei einer Reise ins Ausland, danach ein Jahr gesperrt). Danach sind sie ganz normale Spieler auf dem Weltmarkt: Du kannst sie überall kaufen, KI-Vereine ebenso, und Topvereine im Ausland holen sie aus deiner Liga.
- **Laufbahn bis zum Spielstart:** Jeder Starspieler hat seine echte Laufbahn hinterlegt – Vereine, Wechseldaten, Ablösen, Leihen und Verträge. Startest du 1975, 1990 oder 2025, steht er bei dem Verein, bei dem sein Vorbild an diesem Tag spielte – **auch bei deinem Verein** –, und seine früheren Wechsel stehen im Spielerprofil unter Historie. Wer seine Karriere vor dem Start beendet hatte, taucht nicht mehr auf. Alles, was nach dem Spielstart kam, gilt nicht: ab dann schreibt das Spiel die Geschichte selbst. Im Datensatz-Editor (Starspieler › Laufbahn vor dem Spielstart) lassen sich alle Stationen ändern.
- **Alle übrigen Spieler** – auch die im Ausland und bei Amateurvereinen – bekommen beim Spielstart eine erzeugte Vorgeschichte: frühere Vereine ähnlicher Stärke, meist im Heimatland, mit Wechseldaten und Ablösen nach ihrem damaligen Wert. Wer erst mit 19 oder später zu seinem Verein kam, hat mindestens einen Verein davor. Nur Eigengewächse, die seit der Jugend im Verein sind, haben keine früheren Stationen.
- **Entwicklung:** Ob aus ihnen Weltklasse wird, entscheiden Umfeld, Einsatzzeit und Verletzungen. Manche wachsen über sich hinaus, andere bleiben „nur“ gute Spieler.
- **Wie viele beim Spielstart:** Im Feinschliff wählst du **Alle**, **Die meisten** (drei von vier), **Manche** (nur die größten Namen jeder Epoche) oder **Keine** vorgefertigten Starspieler. Wer wegfällt, wird durch einen **erfundenen Star gleicher Stärke** ersetzt – gleicher Jahrgang, gleiches Land, gleiche Position, gleicher Jugendverein, aber neuer Name und eigener Charakter. Die Welt hat also immer gleich viele Top- und Mittelklassespieler; nur die bekannten Namen werden weniger. Echte Kader der Vereine bleiben davon unberührt. Im Datensatz-Editor (Starspieler) legst du beliebig viele eigene an – mit **Sternen** (0,5–5 in halben Schritten, legen das Potenzial zum Karrierestart fest – siehe Tabelle unten), Erscheinungsjahr, **Startverein** (auch im Ausland; leer = nach den Regeln im Heimatland, die eingebaute Liste legt keinen fest) und Bedingungen (etwa „nur wenn das Ansehen des Vereins mindestens 80 ist“, sonst zufällig oder ein Jahr warten). Die Liste ist nach jeder Spalte sortierbar und lässt sich als Datei **exportieren und importieren** – wahlweise mit Spielerbildern –, so kann jeder eigene Starspieler-Datenbanken bauen und teilen. Eigene Starspieler sind **nicht begrenzt** – jeder erscheint mit seinen Sternen, auch hunderte in einem Jahrgang; stehen in einem Geburtsjahrgang mehr Starspieler in der Liste als üblich, entstehen entsprechend weniger zufällige.

| Sterne | Potenzial | typische Liga |
| --- | --- | --- |
| 5 ★ | 96–99 | Jahrhunderttalent, Weltspitze |
| 4,5 ★ | 90–95 | Weltklasse |
| 4 ★ | 85–89 | Spitzenspieler einer großen 1. Liga |
| 3,5 ★ | 80–84 | gute Erstligaspieler (oberes Zehntel einer 1. Liga) |
| 3 ★ | 75–79 | Stammspieler einer 1. Liga |
| 2,5 ★ | 71–74 | schwächere 1. Liga, Spitze der 2. Liga |
| 2 ★ | 66–70 | 2. und 3. Liga |
| 1,5 ★ | 61–65 | 3. und 4. Liga |
| 1 ★ | 55–60 | unterste Ebene (Regionalliga/4. Liga) |
| 0,5 ★ | 50–54 | Amateure (Oberliga und darunter) |

Grundlage: Stärke der Ligen in den Vorlagen (Ø der besten Elf: 1. Liga 77, 2. Liga 67–69, 3. Liga 60–65, 4. Liga 56). Unter 2,5 Sternen wachsen eigene Starspieler eher bei Vereinen der passenden Ebene auf.

### Echte Kader ab 2022
Startest du zwischen 2022 und 2026, stehen bei den Vereinen der deutschen 1., 2. und 3. Liga, der 1. und 2. Ligen Englands, Spaniens, Italiens und Frankreichs und der 1. Ligen der Niederlande, Portugals, Belgiens, der Türkei, Schottlands, Österreichs und der Schweiz, dazu der 1. Ligen Griechenlands, Dänemarks, Schwedens, Norwegens, Polens, Tschechiens, Kroatiens, Serbiens, der Ukraine, Rumäniens, Ungarns, Russlands, Brasiliens, Argentiniens, der USA und Saudi-Arabiens die Spieler, die dort in dieser Saison wirklich spielten – mit verfremdeten Namen, die nur an die echten erinnern. Wo die öffentlichen Daten für eine Saison nur einen Teil des Kaders kennen (oft in der neuesten Saison oder bei kleinen Aufsteigern), füllt das Spiel den Rest mit erfundenen Spielern auf.
- **Stärke je Saison:** Jeder dieser **Kaderspieler** hat zum Saisonstart eine eigene Stärke. Sie ist aus öffentlichen Leistungsdaten geschätzt: Einsätze und Rolle im Verein, Stärke des Vereins und der Liga, Länderspiele, Tore und Alter – keine Werte aus Spieledatenbanken. Startest du in einer Saison ohne Eintrag, gilt der nächste Eintrag mit der üblichen Alterskurve.
- **Stärken und Schwächen:** Bei den Topvereinen und bei bekannten Spielern der übrigen Ligen sind besondere Stärken und Schwächen hinterlegt, die man den Einsatzzahlen nicht ansieht – etwa Tempo (aus den Laufdaten der Ligen), Kopfball oder Freistöße. Diese Werte liegen deutlich über bzw. unter dem Rest des Spielers.
- **Nur beim Spielstart:** Kaderspieler erscheinen nur über ihre Laufbahn beim Spielstart. Ein Spielstand, der früher begonnen hat, holt sie später nicht nach – dort entstehen die Spieler wie gewohnt.
- **Im Datensatz-Editor** (Starspieler) haben Kaderspieler dieselbe Karteikarte wie Starspieler: unter **Werte & Charakter** die Stärke je Saison, unter **Person** Stärken, Schwächen und das Feld „Kaderspieler“, unter **Laufbahn** die Stationen.

### Echte Kader aller ersten Ligen Europas 2022–2026
Startest du zwischen 2022 und 2026, stehen auch bei den Vereinen **aller ersten Ligen Europas** (54 Länder, bis zu den kleinsten Verbänden) die Spieler, die dort in dieser Saison wirklich im Kader standen – mit Namen, die nur an die echten erinnern.
- **Stärke je Saison:** eigene Schätzung aus Einsatzminuten, Einsätzen, Toren, Alter und der Stärke des Vereins – keine Werte aus Spieledatenbanken.
- **Höchstens 30 je Verein und Saison:** Stehen mehr Spieler auf der Liste, zählen die mit den meisten Einsatzminuten.
- **Keine erfundenen Zusatzspieler:** Hat ein Verein beim Spielstart mindestens 16 echte Profis, entfernt das Spiel die erfundenen Profis (wie bei den Top-Vereinen).
- **Lücke:** Für Malta fehlen die Kader 2022/23 und 2023/24; dort füllt das Spiel wie gewohnt mit erfundenen Spielern auf.
- **Im Datensatz-Editor** stehen diese Spieler wie alle Kaderspieler unter Starspieler (Filter „Kaderspieler“).

### Echte Kader der Top-Vereine 1975–2021
Auch in den früheren Startjahren stehen bei den **100 größten Vereinen der Welt** (von den Spitzenvereinen Spaniens und Englands über München Rot bis zu den großen Vereinen der DDR) die Spieler, die in dieser Saison wirklich im Kader standen – mit Namen, die nur an die echten erinnern. Startest du etwa 1975, spielt München Rot mit der echten Mannschaft dieser Saison.
- **Keine erfundenen Zusatzspieler:** Hat ein solcher Verein beim Spielstart mindestens 16 echte Profis, entfernt das Spiel die erfundenen Profis. Nur wenn eine Position sonst unbesetzt wäre (z. B. kein zweiter Torwart), bleibt der beste erfundene Spieler dafür im Kader. Die eigene Jugend bleibt.
- **Stärke je Saison:** Aus Einsatzminuten, Einsätzen und Toren der Saison, dem Alter und der Stärke des Vereins geschätzt: Stammspieler liegen über dem Vereinsschnitt, Ergänzungsspieler darunter. Die besten 14 eines Kaders ergeben im Schnitt die übliche Stärke des Vereins in diesem Jahr – die Kräfteverhältnisse der Ligen bleiben also gleich.
- **Laufbahn:** Jeder Spieler hat seine echten Stationen mit Wechseldatum. Vereine, die es in einer Epoche unter anderem Namen gab (UdSSR, Jugoslawien, Tschechoslowakei), stehen in der Laufbahn mit dem Verein ihrer Zeit.
- **Spieler aus dem Ostblock:** Wer wirklich vor der Öffnung im Westen spielte (etwa geflüchtete Spieler), steht dort auch im Spiel. Für alle anderen gilt weiter: Ostblock-Spieler wechseln erst nach der Öffnung ihres Landes in den Westen.
- **Ausländerregel:** Die echten Kader übernehmen die tatsächliche Besetzung, auch wenn sie mehr Ausländer hat, als die Regel im Spiel heute erlauben würde.
- **Bekannte Starspieler** behalten ihre eigene Laufbahn und bekommen nur die fehlende Stärke je Saison dazu.
- **Im Datensatz-Editor** stehen diese Spieler wie alle Kaderspieler unter Starspieler (Filter „Kaderspieler“), mit Stärke je Saison und Laufbahn.

## Was beeinflusst ein Attribut?
Hinter jedem Attribut im Spielerprofil steht ein kleines **i**. Es zeigt, wo der Wert im Spiel direkt gerechnet wird (z. B. Kopfball: Kopfballduelle bei Flanken und Ecken, Kopfball-Abschluss), für welche Positionen er in die **Positionsstärke** eingeht (live aus der Epoche) und welche **Trainingsbausteine** ihn verbessern.

## Code
- Charakter: \`game/characterView.ts\` (\`characterOf\`, \`characterViewOf\`), Texte \`data/characterWords.ts\`, Reiter Allgemein › Persönlichkeit \`components/player/GeneralTab.tsx\`; fehlende Werte alter Spielstände setzt \`fillCharacter\` beim Laden.
- Einschätzung der verdeckten Werte: \`game/hiddenTraits.ts\` (\`hiddenKnowledge\`, \`estimateHidden\`), Worte \`data/hiddenTraitWords.ts\`.
- Wirkung: \`engine/talent.ts\` (\`tempoFactor\`, \`diligenceFactor\`, Körperuhr), \`engine/development.ts\`, \`engine/match/skills.ts\` (\`dayForm\`, \`nerveF\`).
- Attribut-Texte: \`data/attributeInfo.ts\`; Anzeige \`components/player/AttrTip.tsx\`.`,
  },
  {
    id: 'development-hidden',
    category: 'development',
    title: 'Training Woche für Woche',
    keywords: ['entwicklung', 'training', 'bedarf', 'konto', 'potenzial', 'wachstum', 'alter', 'folgetag', 'verletzung', 'woche'],
    body: `## Das Training wirkt jede Woche direkt
Jeder Wert eines Spielers hat ein eigenes **Trainingskonto**. Jede Einheit des Trainingsplans und jede Spielminute geben den passenden Werten **Reiz**. Am Sonntag wird die Woche verrechnet: Erreicht das Konto einen vollen Punkt, steigt der Wert **sofort** um 1, liegt es einen Punkt im Rückstand, sinkt er um 1. Die **Stärke** ergibt sich aus den Werten und ändert sich deshalb sofort mit. Was sich verändert hat, steht im **Spielerprofil › Entwicklung** unter „Training Woche für Woche“, jeweils mit Grund (Training, Spielpraxis, Alter, zu wenig trainiert, Verletzung, Comeback).

### Bedarf: was ein Wert zum Halten braucht
Jeder Wert braucht in der Woche einen **Grundreiz** (Bedarf), damit er hält. Der normale Wochenplan deckt den Bedarf und lässt die meisten Werte leicht steigen. Ein **Schwerpunkt** oder eine **Zusatzeinheit** hebt gezielt die trainierten Werte. Mehr als etwa das Dreifache des Bedarfs bringt nichts mehr. Wer viel spielt, bekommt Reiz über die Minuten, vor allem in den Werten seiner Position.

### Wer wie schnell lernt
- **Alter:** Bis etwa 21 lernen Körper- und Technikwerte am schnellsten, danach immer langsamer. Ab 28 steigt der Bedarf bei Tempo und Kraft, ab 30 auch bei der Technik: Ältere Spieler verlieren langsam an Tempo, wenn das Training es nicht auffängt. Kopfwerte (Übersicht, Ruhe …) wachsen vor allem durch Spielpraxis und lassen erst ab 31 leicht nach. **Torhüter** altern rund vier Jahre später.
- **Position:** Schlüsselwerte der Position wachsen etwas schneller (×1,2), wichtige Werte ×1,1, übrige ×1,0. Positionsfremde Werte steigen höchstens bis etwa fünf Punkte über die Stärke (Paradewerte ausgenommen), es entstehen keine Alleskönner.
- **Talent und Umfeld:** Potenzial, Charakter, Trainerteam, Anlagen, Moral und Epoche wirken als Lerntempo. Die Stärke steigt nie über das Potenzial.
- **Sättigung:** Je mehr ein Wert in einer Saison schon gewachsen ist, desto mühsamer wird der nächste Punkt (zur neuen Saison wieder frisch).

### Folgetag und Verletzung
Am Tag nach einem Spiel regeneriert, wer 30 Minuten oder mehr gespielt hat. Wer weniger spielte, trainiert **Spielform und Kondition**. In einer Verletzung sinken vor allem die Körperwerte; **80 %** des Verlusts kommen danach zügig zurück (Comeback).

### Auf- und Abwertungsrunden
Die Runden am **2. Januar** und nach allen regulären Vereinsspielen verrechnen kein Training mehr, sie zeigen nur **Ereignisse** (siehe „Auf- & Abwertungen“).`,
  },
  {
    id: 'development-events',
    category: 'development',
    title: 'Auf- & Abwertungen',
    keywords: ['aufwertung', 'abwertung', 'ereignis', 'begründung', 'wahrscheinlichkeit', 'hintergrund', 'still'],
    body: `## Auf- und Abwertungsrunden zeigen nur Ereignisse
Das Training wirkt jede Woche direkt auf die Werte (siehe „Training Woche für Woche“). Die **Auf- und Abwertungsrunden** verrechnen deshalb kein Training, sondern würfeln **Ereignisse** aus echter Leistung: Tore, Vorlagen, Noten, Zweikämpfe, Kopfbälle, Flanken, Paraden, Elfmeter, Derbys, große Spiele, Länderspieldebüt, Platzverweise, Verletzungen, Bankzeit und mehr – rund 30 Ereignisse, für jeden Wert eines in jede Richtung.

| Runde | Termin | Wer |
|---|---|---|
| Winter-Bewertung | **2. Januar** | alle Profis |
| Saison-Bewertung | **nach allen regulären Vereinsspielen** (Liga, Landespokal, Europapokal; Transatlantik-Pokal und Zusatzspiele kommen danach) | alle Profis |
| WM-Bewertung | **am Tag nach dem WM-Finale** | nur Spieler, die bei der WM dabei waren |

- Jedes Ereignis hat eine **Chance**, die aus der Leistung im Zeitraum entsteht (z. B. 12 Tore in der Hinrunde → hohe Chance auf „Torjäger“). Je Spieler und Runde gibt es **höchstens zwei Ereignisse**.
- Ein Ereignis verändert ein bis drei Werte um 1–2 Punkte, nach oben nie über den Deckel des Spielers.
- Eine Woche vor der Runde nennt der **Co-Trainer** die Spieler mit den größten Chancen; ein schwaches Trainerteam übersieht eher etwas.
- Die KI-Vereine durchlaufen dieselben Runden.

### Das Fenster
Die Runde hält die Zeit an und öffnet **„Auf- und Abwertungsrunde“**. Links steht der aktuelle Spieler mit Stärke alt → neu und je Ereignis eine Karte mit Stempel **Aufwertung** oder **Abwertung**, der Chance, dem Grund und den Werten alt → neu. Rechts steht der Kader: Spieler mit Ereignis und darunter, wer ohne Ereignis blieb. Unten wählst du das Tempo wie im Textmodus (**Pause, Normal, Schnell, Rasant**), mit **Jeden Spieler einzeln bestätigen** wartet die Runde auf **Weiter**. **Zum Ende** zeigt alles auf einmal; danach öffnet ein Klick auf einen Spieler im Kader seine Karten erneut. Leertaste = Pause, Enter = Weiter, Esc = Zum Ende bzw. Schließen.

Die Ereignisse der letzten Runden stehen auch im **Spielerprofil › Entwicklung** („Auf- und Abwertungsrunden“).

## Liga-Ticker nach den Bewertungen
Nach der Winter- und der Saison-Bewertung meldet der **Liga-Ticker** die größten Gewinner und Verlierer der anderen Vereine deiner Liga. Junge Spieler mit großen Sprüngen sind die Transferziele von morgen.

## Liga-Gleichgewicht
Zum 1. Juli vergleicht das Spiel die Durchschnittsstärke der 1. Liga mit dem Zielwert **72,5**. Liegt sie mehr als einen Punkt darüber, werden die **neuen** Jugendjahrgänge aller Akademien um 0,1 Sterne Potenzial schwächer erzeugt (bis −0,6), liegt sie darunter, etwas stärker (bis +0,5); im Zielkorridor läuft die Korrektur wieder aus. Bestehende Spieler werden nie nachträglich verändert. So bleibt die Liga über Jahrzehnte vergleichbar, ohne dass dein Kader bestraft wird.

## Weltklasse ist selten
Spieler mit Stärke **85 oder mehr** sind die Ausnahme: In der 1. Liga gibt es davon meist nur **rund 12 bis 20**, Spieler mit 90 oder mehr höchstens eine Handvoll. Maßstab ist die Weltspitze wie in den großen Fußballspielen der letzten Jahre: Der beste Spieler der Welt liegt meist bei **91–93**, die Nummer 10 der Welt bei **rund 89**, weltweit gibt es selten mehr als **zehn Spieler mit 90+**. Mehr als 93 erreichen fast nur die Jahrhunderttalente (ein, zwei pro Jahrzehnt). Unter 21 Jahren sind 80er schon selten (meist null bis drei), 85er eine Sensation: Selbst die größten Talente liegen mit 17 bei höchstens ~81, mit 19 bei ~86 und mit 21 bei ~90. Wie Stars entstehen, steht unter **Talente & Spielerkurven**.
- **Erzeugte Spieler** (Startkader, Aufsteiger, Nachrücker, Zugänge aus dem Ausland oder von unterklassigen Vereinen) kommen fast nie als fertige Weltklasse ins Spiel: höchstens 84 (Nachrücker 82, Ausland 83, unterklassig 79), junge Spieler altersgerecht schwächer. Auch ihr verdecktes Potenzial wird oberhalb von 82 deutlich gestaucht – nur seltene Ausnahmetalente haben wirklich Luft bis ganz nach oben. Einzige Ausnahme: Ein starker Kader, der neu ins Spiel kommt (Spielstart 1975 oder ein Verein aus der Hintergrund-Simulation), bringt seine etablierten Leistungsträger mit – je nach Kaderschnitt bis zu drei Spieler mit 85–89 im Alter von 23 bis 29. Unter seinen jungen Spielern (bis 23) steckt zudem mit 5 % ein kommender Star mit Weltklasse-Potenzial.
- **Weltklasse-Bremse:** Ab Stärke 82 wird jeder weitere Punkt schwerer (je Punkt rund 15 % langsamer, höchstens auf ein Fünftel des Tempos). Ab 88 – bei sehr großem Potenzial ab Potenzial − 3 – kommt eine **Wand** dazu: jeder Punkt kostet fast die Hälfte des verbliebenen Tempos. Junge Spieler bremst zusätzlich die Höchststärke ihres Alters (17: 81, 18: 84, 19: 86, 20: 88, 21: 90, 22: 91). Spitzentraining (gute Anlagen, großer Verein) schiebt den Beginn um bis zu 3 Punkte nach hinten – Weltklasse reift eher bei den Großen. Ausnahmetalente (verdecktes Potenzial über 88) spüren sie bis zu 5 Punkte später.
- **Breite der Spitze:** Zum 1. Juli zählt das Liga-Gleichgewicht auch die Spieler ab 85 in der 1. Liga und vergleicht mit dem Ziel 12,5. Je Spieler Abweichung verschiebt sich die Bremse im Folgejahr um 0,4 Punkte, dazu kommt ein langsamer Anteil aus den Vorjahren (insgesamt −5 bis +4): bei zu vielen früher, bei zu wenigen später. Die spätere Bremse hilft nur bis 88 – Spieler mit 90 oder mehr bleiben rar. Bleibt die Abweichung über Jahre bestehen, ändert sich auch das **Talent-Angebot**: Neue Talente und neu erzeugte junge Spieler haben dann seltener (oder häufiger) Weltklasse-Potenzial. Bestehende Spieler werden nie verändert.
- **Epochen-Ausgleich:** Sportwissenschaft und Leistungszentren bringen ab etwa 2000 mehr Spitzenspieler hervor, Mitte der 80er klafft dagegen eine Lücke, wenn die Stars der 70er abtreten. Die Bremse setzt deshalb 1983–1994 etwas später und ab 2002 etwas früher ein. Ist die Spitze dicht besetzt, bleiben Weltklasse-Kandidaten bis zu 2,5 Punkte unter ihrem Potenzial, und alternde Stars (83+) bauen schneller ab; fehlt Weltklasse, halten sie sich länger, und Spieler mit Potenzial ab 82 können bis zu 2 Punkte darüber hinauswachsen.
Für dich heißt das: Ein 85er ist ein echter Unterschiedsspieler – teuer, begehrt und schwer zu ersetzen.`,
  },
  {
    id: 'tactics',
    category: 'tactics',
    title: 'Aufstellung & Formationen',
    keywords: ['taktik', 'aufstellung', 'formation', 'libero', '4-4-2', '4-3-3'],
    body: `## Aufstellung & Formationen
Unter **Aufstellung › Aufstellung** stellst du deine Mannschaft – aufgebaut wie in modernen Fußballmanagern:

- **Links – Kaderliste:** drei Abschnitte *Startelf*, *Ersatzbank* und *Reserve*, aufgebaut wie die Tabelle im Transfermarkt. Oben wählst du die **Ansicht**: *Übersicht* (Alter, Zustand aus Frische, Fitness und Moral, Saisonnote, Potenzial-Sterne und Stärke), *Leistung* (Einsätze in der Saison – Startelf + eingewechselt –, Spielanteil als Balken im Vergleich zum Spieler mit den meisten Minuten, Tore/Vorlagen bzw. beim Torwart Spiele zu null, Durchschnittsnote) und *Karriere* (Pflichtspiele, Tore, Vorlagen, Länderspiele und Note der Laufbahn). Unter dem Namen stehen Flagge, Rückennummer und Stammposition. Die **Stärke** gilt in der Startelf für die aufgestellte Position; kommt der Spieler auf die Bank oder in die Reserve, zeigt sie wieder seine volle Stärke. Beim Wechsel der Ansicht bleiben Position, Name, Alter und Stärke an ihrem Platz stehen. Ein Klick auf eine Spaltenüberschrift sortiert innerhalb der Abschnitte; die Liste scrollt in ihrer Box.
- **Mitte – Spielfeld:** maßstabsgetreu nach Regeln des Weltverbands (105 × 68 m) mit Spielerkarten auf den Positionen: Position, Eignung, Name und Frischebalken; der farbige Rand zeigt, wie gut der Spieler auf diese Position passt. Darunter die **Ersatzbank** mit so vielen Plätzen, wie die Epoche erlaubt (bis 1994 fünf, ab 1995 sieben, ab 2020 neun).
- **Rechts:** Mentalität und Teamanweisungen im Überblick, Ø Stärke, Ø Eignung und **vertraute Positionen** (wie viele Spieler auf Stamm- oder Nebenposition stehen), darunter Kapitän, Standardschützen und **Hinweise** (Spieler außerhalb seiner Position, Verletzte/Gesperrte, müde Spieler, unausgewogene Formation, fehlender Ersatztorwart).

### Formationen
Die Formation wählst du oben im Spielfeld. Ganz oben stehen die **typischen Systeme der Zeit** (je Jahrzehnt), darunter **weitere Systeme**; ab 2000 folgen die Libero-Systeme unter **Aus der Mode**. Welche Systeme wann typisch sind, legt der Datensatz fest (Editor › Aufstellungen, je Aufstellung oder je Epoche – beide Ansichten hängen zusammen). Die KI-Trainer wählen bevorzugt typische Systeme ihrer Zeit.

${formationTableMd()}

**Passt zur Spielidee:** Beim Erstellen einer Taktik schlägt das Spiel zu jeder Spielidee vier Formationen der Zeit vor, jede mit einem Satz, warum. Bewertet wird nur der Aufbau der Formation: wie viele Spieler vorn, im Zentrum, auf den Flügeln und hinten stehen. Gegenpressing braucht etwa Spieler vorn, die anlaufen, und eine dichte Mitte; ein Abwehrriegel braucht fünf Mann hinten oder einen Libero; Ballbesitz braucht viele Spieler im Zentrum. Bei gleicher Bewertung steht vorn, was deine Mannschaft schon kennt. Ob dein Kader dazu passt, entscheidest du selbst.

**Libero ausgestorben:** Ab **1996** bildet niemand mehr neue Liberos aus – Jugend, neue Spieler und Positionstraining der KI werden Innenverteidiger. Ab der Saison **2000/01** stellen alle Vereine (auch deiner, beim Saisonwechsel) vom Libero-System auf das Nachfolgesystem mit gleich vielen Verteidigern um, und Spieler mit Stammposition Libero werden Innenverteidiger (Libero bleibt Nebenposition). Wer mag, wählt das Libero-System danach selbst wieder (**Aus der Mode**).

**Fest einrasten:** Das Feld hat 66 Rasterpunkte – je Linie Außen, Halbräume und Zentrum plus Zwischenlinien (tiefer Sechser, Achter, hoher Achter, Zehner, hängende Spitze).
| 5-4-1 | ab 2010 | der Bus vor dem Tor |

**Der Libero stirbt aus:** Ab der Saison 2000/01 spielt kein Verein mehr mit freiem Mann – kein Trainer (auch keine KI) wählt ein Libero-System, die Jugend bildet keine Liberos mehr aus, und die KI lässt niemanden mehr auf Libero umschulen. Bestehende Liberos spielen weiter, meist in der Innenverteidigung; lernen kann man die Position noch, nur nutzt sie keiner mehr.

Beim Wechsel der Formation bleibt deine Startelf zusammen und wird bestmöglich auf die neuen Positionen verteilt; eigene Positionsänderungen werden dabei verworfen.

### Ziehen und Tauschen (Drag & Drop)
Alles lässt sich ziehen – Karten auf dem Feld (auch am Kopf über der Karte), Bankspieler und jede Zeile der Kaderliste. Ziele sind die Karten und freien Plätze auf dem Feld, die Bankplätze, das Feld **Reserve** neben der Bank sowie die drei Abschnitte der Liste. Beim Ziehen hängt eine kleine Karte am Zeiger, die zeigt, wohin der Spieler beim Loslassen kommt; Bank und Reserve sind als Ablagezonen umrandet, das aktuelle Ziel leuchtet.
- Spieler aus der **Liste** oder von der **Bank** auf eine Karte im Feld ziehen setzt ihn dort ein (der bisherige Spieler tauscht den Platz – ein Bankspieler geht dafür auf die Bank, ein Reservespieler in die Reserve). Lässt du ihn irgendwo auf dem Rasen los, kommt er auf die nächstgelegene Position.
- Eine **Karte auf eine andere Karte** ziehen tauscht die beiden Spieler.
- Eine Karte auf die **Ersatzbank** ziehen: Der Platz in der Aufstellung wird **frei**, der Spieler setzt sich auf den nächsten freien Bankplatz. Ist die Bank voll, wird die Ablage abgewiesen (rot markiert) – lass ihn dann direkt auf einen Bankspieler fallen, die beiden tauschen.
- Eine Karte in die **Reserve** ziehen (Feld neben der Bank oder Abschnitt in der Liste): Der Platz wird frei, der Spieler gehört nicht zum Spieltagskader.
- **Eignung beim Ziehen:** Geeignete Spieler leuchten auf – **grün** ab Eignung 75, **orange** von 45 bis 74, jeweils mit der Zahl an der Karte. Feldkarten zeigen, wie gut der gezogene Spieler auf ihre Position passt; ziehst du einen Spieler vom Feld, leuchten Bank und Reserve danach, wie gut sie seine Position übernehmen können. In der Kaderliste links leuchten dabei Bank und Reserve genauso, die Spalte „Stärke“ zeigt solange ihre Stärke auf dieser Position. Ungeeignete Spieler (unter 45) leuchten nicht.
- Freie Plätze bleiben als gestrichelte Karte „frei“ stehen und sind selbst Ablageziel. Hinweis „Aufstellung unvollständig“ rechts und in der Vorschau „Nächstes Spiel“.
- **Escape** bricht das Ziehen ab, der Spieler bleibt, wo er war. Auf Touch-Geräten den Spieler kurz gedrückt halten, bis er sich anhebt, dann ziehen (ohne Halten scrollt die Liste). Ein langer Druck ohne Bewegung öffnet weiterhin das Spieler-Menü, ein Rechtsklick ebenso.
- Ein einfacher Klick auf Karte oder Zeile öffnet das Spielerprofil.

### Positionen verschieben
Ziehst du eine Karte auf eine freie Stelle des Rasens, verschiebst du die **Position selbst**:
- **Fest einrasten (an):** Die Karte springt auf das nächste freie Feld eines festen Rasters (Libero, Innenverteidiger links/zentral/rechts, Außenverteidiger, offensive Außenverteidiger, Sechser, zentrales und offensives Mittelfeld, Flügel, hängende Spitzen, Mittelstürmer). Das Ziel wird beim Ziehen hervorgehoben.
- **Fest einrasten (aus):** Die Karte bleibt genau dort, wo du sie loslässt. Die Position heißt wie das nächstgelegene Rasterfeld – beim Ziehen siehst du den Namen live.

Die so entstandene Position zählt im Spiel genauso wie eine Formationsposition (Eignung, Mannschaftsteile, Torschützenwahl). Der Torwart bleibt fest im Tor, kein Feldspieler kann ins Tor gezogen werden. **Zurücksetzen** stellt die Positionen der Formation wieder her. Die Einstellung *Fest einrasten* wird mit deiner Taktik gespeichert und ist anfangs aus.

**Speichern / Laden:** Im Kopf der Aufstellung speicherst du bis zu 12 Aufstellungen unter einem Namen (Formation, Startelf je Platz, Bank, eigene Positionen, Kapitän, Standardschützen) und lädst sie mit einem Klick wieder – etwa eine für Heimspiele und eine für Auswärtsspiele. Spieler, die inzwischen nicht mehr im Kader sind, fallen beim Laden weg; ihre Plätze bleiben frei.

### Auto
**Auto** besetzt alle Positionen nach bestmöglicher Eignung (nur einsatzfähige Spieler) und füllt die Bank so, dass jede Position der Startelf ausgewechselt werden kann – in dieser Reihenfolge: Torwart, Abwehr innen, Abwehr außen, Mittelfeld innen, Mittelfeld außen, Sturm außen, Sturm innen. Ist danach noch Platz, kommt für mehrfach besetzte Positionen ein zweiter Ersatz; fehlt für eine Position ein passender Spieler, füllen die besten Vertreter der übrigen Positionen auf. Formation, eigene Positionen und Anweisungen bleiben erhalten. Die KI-Vereine besetzen ihre Bank genauso.

### Was vor dem Anpfiff passiert
Das Spiel nimmt genau diese Aufstellung. Fällt ein Spieler bis dahin aus (verletzt, gesperrt) oder hast du einen Platz leer gezogen, setzt der Co-Trainer beim Anpfiff auf genau diese Position den passendsten freien Spieler – mit elf Mann wird immer angepfiffen. Freie Bankplätze füllt er mit den besten Übrigen auf, bevorzugt mit einem Ersatztorwart. Willst du das nicht dem Zufall überlassen, wähle in der Vorschau „Nächstes Spiel“ *Co-Trainer stellt die beste Elf auf* oder besetze die Plätze selbst.`,
  },
  {
    id: 'position-weights',
    category: 'tactics',
    title: 'Positions-Gewichtungen (Attribut-Tabelle)',
    keywords: ['gewichtung', 'attribut', 'position', 'eignung', 'tabelle'],
    body: `## Positions-Gewichtungen
Jede Position bewertet bestimmte Attribute stärker als andere. Diese Gewichte (in \`engine/positions.ts\`, \`POSITION_WEIGHTS\`) bestimmen, welche Fähigkeiten für die Eignung zählen. Je höher der Faktor, desto wichtiger das Attribut.

### Wichtigste Attribute je Position
| Position | Top-Attribute (Gewicht) |
|----------|--------------------------|
| Torwart (TW) | Reflexe 3.0, Fangsicherheit 2.5, Eins-gegen-Eins 2.0, Hohe Bälle 1.5, Ablaufen 0.8 (ab 1992 1.2) |
| Libero (LIB) | Stellungsspiel 2.5, Spielgespür 2.2, Deckung/Tackling 1.8, Passspiel 1.8 |
| Innenverteidiger (IV) | Deckung 2.8, Tackling 2.8, Kopfball 2.2, Kraft 2.0 |
| Rechter/Linker Verteidiger (RV/LV) | Tackling 2.0, Schnelligkeit 2.0, Ausdauer 2.0, Deckung 1.8 |
| Defensives MF (DM) | Tackling 2.2, Spielgespür 2.2, Stellungsspiel 2.0, Passspiel 2.0 |
| Zentrales MF (ZM) | Passspiel 2.5, Übersicht 2.2, Technik 2.0, Ausdauer 1.8, Ballannahme 1.8 |
| Rechter/Linker Mittelfeldspieler (RM/LM) | Flanken 2.2, Ausdauer 2.0, Schnelligkeit 1.8, Passspiel 1.6 |
| Offensives MF (OM) | Technik 2.2, Übersicht 2.2, Ballannahme 2.2, Passspiel 2.0, Dribbling 1.8, Laufwege 1.1 |
| Rechtsaußen/Linksaußen (RA/LA) | Schnelligkeit 2.4, Dribbling 2.2, Flanken 2.0, Antritt 2.0, Laufwege 1.2 |
| Mittelstürmer (MS) | Abschluss 2.8, Kopfball 2.0, Schusskraft 1.8, Ruhe 1.8, Laufwege 1.8 |
| Hängende Spitze (HS) | Abschluss 2.0, Dribbling 2.0, Technik 2.0, Ballannahme 1.8, Laufwege 1.6 |

Führungsqualitäten, Lauffreudigkeit und Aggressivität zählen seit 12/2026 als **Persönlichkeit** nicht mehr in die Eignung (sie stehen im Reiter Charakter und wirken weiter im Spiel: Kapitän, Pressing, Zweikampfhärte, Karten).

Rechte und linke Positionen haben dieselben Gewichte; die Seite entscheidet die **Vertrautheit**. Der **starke Fuß** zählt nicht in die Eignung, sondern nur im Spiel bei Pässen, Flanken und Schüssen (siehe *Positionen & Seiten*).

Ein Mittelstürmer mit starkem Abschluss erreicht also eine deutlich höhere Eignung als einer mit gleichem Gesamtwert, dessen Stärken aber in der Defensive liegen.

### Im Spielerprofil
Oben im Profil stehen die **sechs Positionen mit der besten Eignung**; ein Klick darauf, auf einen Punkt im kleinen Spielfeld oder die Auswahl „für …“ über den Fähigkeiten wählt eine Position. Die fünf für sie am stärksten gewichteten Attribute sind mit Name und Wert **dunkelgrün** eingefärbt (sehr wichtig, Schlüsselattribute), die übrigen gewichteten **hellgrün** (wichtig); „Nur wichtige“ blendet alle Attribute ohne Einfluss auf die Position aus. Die Gewichte gelten für das aktuelle Spieljahr – sie ändern sich mit den Epochen (Rückpassregel, Viererkette, Pressing, Spielaufbau).`,
  },
  {
    id: 'player-profile',
    category: 'squad',
    title: 'Spielerprofil – so ist es aufgebaut',
    keywords: ['spielerprofil', 'profil', 'fähigkeiten', 'trainingsfortschritt', 'trend', 'hütchen', 'allgemein', 'details', 'statistik', 'entwicklung', 'attribut-veränderungen', 'historie', 'stationen', 'spielerentwicklung', 'auszeichnungen', 'aktionsleiste'],
    body: `## Spielerprofil
Ein Klick auf einen Spieler öffnet sein Profil. Es ist in vier Bereiche geteilt:

- **Oben links:** Rückennummer, Name und Verein. **Hinter dem Namen** stehen Symbole für besondere Zustände – Führungsspieler (Teambonus), Kapitän, Jugendspieler (auch: zu den Profis abgestellt oder im Profitraining), Nationalspieler, Verletzung, Sperre, Transferliste, Leihe, Leihliste und ein Vertrag, der in den nächsten sechs Monaten ausläuft; Zeigen oder Antippen erklärt das Symbol. Jedes Symbol steht in einem gleich großen Rahmen: Führungsspieler in Bronze, Silber oder Gold (diese drei Stufen gibt es nur beim Teambonus), Nationalspieler und Sohn einer Vereinslegende als Diamant, die übrigen in einer Farbe je Bedeutung (Kapitän in der Vereinsfarbe, Jugend grün, Profitraining türkis, Verletzung und Sperre rot, Transferliste violett, Leihe blau, auslaufender Vertrag orange). Daneben Stärke, Potenzial (nur als Spanne deiner Scouts), Nation, die **vier besten Positionen** mit ihrer Stärke auf dieser Position (Farbe = Vertrautheit) – wählst du eine andere Position, erscheint sie auf dem fünften Platz –, starker Fuß, Spielertyp und Charakter (nur, wenn ihr ihn schon kennt). Der **Spielertyp** (z. B. Abwehrturm, Knipser, Spielmacher) richtet sich nach den Werten, die über dem für seine Stärke und Position Üblichen liegen, und nach dem Körper: Abwehrturm erst ab 1,85 m, Kopfballungeheuer ab 1,86 m, Wusler höchstens 1,76 m. Ragt nichts heraus, steht die Position (z. B. „Innenverteidiger“); bei fremden Spielern erst, wenn ihr sie kennt.
- **Oben rechts:** kleines Spielfeld mit allen Positionen (Farbe = Vertrautheit), Saisonbilanz aller Pflichtspiele und Vertragsstatus; darunter Vertrautheit und Eignung der gewählten Position. Das **Positionstraining** startest du im Reiter Details.
- **Erklärungen beim Zeigen:** Ruht die Maus eine halbe Sekunde über einem Wert (oder einem „i“), startet neben dem Zeiger ein kleiner Kreis; ist er nach einer Sekunde voll, öffnet sich die Erklärung. Bewegst du die Maus, schließt sie wieder.
- **Unten links – Fähigkeiten:** alle Attribute nach Gruppen, immer sichtbar. Ein **Klick auf eine Fähigkeit** zeigt ihren Verlauf im Reiter Entwicklung. Dunkelgrün = sehr wichtig, hellgrün = wichtig für die gewählte Position, grau = ohne Einfluss auf sie. Ein **grüner Pfeil** (bzw. roter nach unten) zeigt eine Veränderung seit der vorletzten Bewertungsrunde. Das **Hütchen** markiert, was dein Wochentraining gerade am stärksten fördert (nur eigener Kader). „Trainingsfortschritt zeigen“ schreibt hinter jeden Wert, wie viel er sich seit Beginn der Aufzeichnung verändert hat.
- **Unten rechts – Reiter:**
  - **Allgemein:** oben Alter, Größe, Gewicht und Erfahrung, unten Status, Fitness, Frische, Moral und Form; dazu die **Persönlichkeit** (acht Werte in fünf Stufen: Professionalität, Ehrgeiz, Anpassungsfähigkeit, Konstanz, Nervenstärke, Führung, Lauffreudigkeit, Aggressivität – eigene Spieler genau, fremde je nach Kenntnis; mehr im Artikel „Charakter, verdeckte Werte & Attribut-Wirkung“), Merkmale und gesprochene Sprachen.
  - **Details:** Anweisungen ans Trainerteam (zusätzliche Position trainieren, Schwerpunkt der Trainingswoche – nur eigener Kader), Aufstellung (Startelf/Bank, Kapitän und Standards), Verfügbarkeit, Belastung und alle **Verletzungen** mit Saison und Ausfallzeit.
  - **Statistik:** die Vereinsspiele, Saison und Karriere nebeneinander (Spiele, Startelf, Minuten, Tore, Vorlagen, Note, Karten, Zu-null-Spiele, Quoten; dazu Spiele in Folge, Serie ohne Tor bzw. ohne Gegentor, Bestnote) und die letzten Spiele.
  - **Entwicklung:** die **Spielerentwicklung** als Liniendiagramm – jeden Sonntag hält das Spiel für deinen Kader Stärke, Form, Frische, Fitness und Moral fest (bis zu 52 Wochen), am ersten Sonntag jedes Monats zusätzlich alle Fähigkeiten (bis zu zehn Jahre). Die **Stärke** ist immer im Bild, die Achse reicht immer von 0 bis 100. Dazu zeigt das Diagramm den Wert, den du **links unter Fähigkeiten anklickst** (die Zeile ist dann umrandet), oder du wählst oben rechts eine Vorauswahl als **Anzeige** (Stärke & Zustand, nur Stärke, eine Kategorie wie Physis oder Mental als Schnitt, oder eine einzelne Fähigkeit) und den **Zeitraum** (1 J. / 3 J. / 5 J. / 10 J. / Max – Stärke & Zustand nur bei 1 J., sonst die Stärke; sie reicht über alle Bewertungsrunden zurück). Häkchen blenden Linien ein und aus, „Kaderschnitt“ zeigt gestrichelt den Mittelwert deines Kaders. Fährst du mit der Maus über das Diagramm, siehst du Datum, **Alter** und Werte des Messpunkts. **Große Sprünge** (ab 3 Stärkepunkten, gleichgerichtete Schritte innerhalb von etwa vier Monaten zusammengefasst) tragen ein kleines **Symbol auf der Linie** – grün aufwärts, rot abwärts, das Bild zeigt die wichtigste Ursache (Pfeil = Bewertungsrunde, Kreuz = Verletzung, Pfeile = Vereinswechsel/Leihe, Ziel = Trainingslager, Spielfeld = Positionswechsel, Sanduhr = Karrierephase, Info = ohne bekannten Anlass). Zeigen öffnet die Aufschlüsselung, ein Klick heftet sie an: Bewertungen mit ihren Gründen und dem Beitrag in Punkten (nur dein Kader, die letzten neun Bewertungen), Verletzungen mit Ausfallzeit und Comeback, Wechsel und Leihen, Trainingslager, an denen er teilnahm, die Karrierephase nach Alter und bei Stärke & Zustand ein Form-Tief. Es steht nur da, was das Spiel festgehalten hat – sonst „Ohne bekannten Anlass“. Bei langen Zeiträumen sind nur die größten Sprünge markiert. **Anderer Verein:** Die Zeit, in der ein Spieler deines Kaders noch bei einem anderen Verein war (oder verliehen), ist schraffiert und die Linie gestrichelt – dafür gibt es nur die monatliche Stärke und die Bewertungsrunden, keine Wochenwerte, Fähigkeiten oder Gründe; Symbole erscheinen dort nur mit bekannter Ursache. Die Stärke hält das Spiel für **alle** Spieler jeden Monat fest (älter als zehn Jahre: ein Wert je Jahr), Fähigkeiten anderer Spieler stammen aus den Bewertungsrunden. Darunter die **Attribut-Veränderungen**: alle Fähigkeiten, die sich verändert haben, mit altem und neuem Wert – wahlweise **seit Verpflichtung**, **seit Saisonbeginn** oder seit einem Tag, den du im **Kalender** wählst (Vergleich mit dem letzten Messpunkt an oder vor dem Tag; liegt keiner davor, mit dem ersten danach). Ganz unten die Bewertungen mit Gründen. Bei fremden Spielern gibt es keine Verläufe, nur die Schätzung deines Stabs.
  - **Historie:** alle Vereine mit Zeitraum – auch die erste Station zeigt, seit wann er dort spielte (bei Spielern, die schon vor deinem Spielstart im Verein waren, passend zu ihrem Alter; Starspieler können im Editor ein festes Datum „Im Startverein seit“ bekommen) –, Ablöse (in der Währung des Wechseljahres), Spielen und Toren; Vereinsspiele der laufenden Saison je Wettbewerb; **Auszeichnungen** (Die Besten der Saison, Kristallstern) und Titel mit dem Verein; Saisonbilanzen.
  - **Vertrag:** Vertragsende, Grundgehalt, Marktwert, Ausstiegsklausel und alle Zusatzvereinbarungen, die es gibt – Sieg- und Remisprämie (Mannschaftsregel), Treueprämie, Erfolgsklausel, Rückkaufoption, Weiterverkaufsbeteiligung, Leihe, Vorvertrag –, dazu Zusagen beim Wechsel und das Vertragsgespräch.
  - Die **Wünsche** eines Spielers (was ihm wichtig ist, mit Gewicht) stehen am **Verhandlungstisch** links unter „Der Spieler“; den **Scoutbericht** öffnet der Augen-Knopf der Aktionsleiste. Bei Jugendspielern steht vorn der Reiter Akademie bzw. Scouting.
- **Aktionsleiste unten:** runde Knöpfe für Scoutbericht, Spielergespräch, Vertrag verlängern (öffnet den Verhandlungstisch), Transferliste (eigener Kader), Transferverhandlung (fremde Spieler) und Vereinsprofil. Was gerade nicht geht, ist ausgegraut; der Tooltip sagt warum.

Mit den Pfeilen oben rechts (oder den Pfeiltasten) blätterst du durch den Kader, Escape schließt das Profil. Verdeckt bleiben nur Verletzungsanfälligkeit und Entwicklungstempo – als Einschätzung deines Trainerteams bzw. deiner Scouts.`,
  },
  {
    id: 'suitability',
    category: 'tactics',
    title: 'Positionseignung – so wird sie berechnet',
    keywords: ['eignung', 'suitability', 'berechnung', 'farbe'],
    body: `## Positionseignung (0–100)
Für jeden Spieler auf jedem Slot zeigt das Feld eine **Eignungszahl** mit Farbcode:

- **grün** > 75 – Idealbesetzung
- **gelb** 60–75 – solide
- **orange** 45–59 – Notlösung
- **rot** < 60 (unterer Bereich) – ungeeignet

### Formel
\`Eignung = gewichteter Attribut-Mittelwert × Vertrautheits-Faktor\`

1. **Gewichteter Mittelwert:** Alle für die Position relevanten Attribute (siehe Positions-Gewichtungen) werden mit ihrem Gewicht multipliziert und gemittelt.
2. **Vertrautheits-Faktor:** Wie gut kennt der Spieler die Position?
3. **Fuß:** zählt nicht in die Eignung. Im Spiel wirkt er bei jeder Aktion mit dem Ball: Wer auf der Seite seines schwachen Fußes flankt, muss den Ball öfter mit dem schwachen Fuß spielen und flankt ungenauer; ein inverser Flügel zieht dagegen nach innen und schießt mit dem starken Fuß. Beidfüßige verlieren nie etwas.

Der Faktor kommt aus der **Positionsvertrautheit** des Spielers (0–100, siehe Artikel *Positionsvertrautheit*):

| Vertrautheit | Faktor |
|-----------|--------|
| ≥ 90 (natürlich) | 1.00 |
| 75 (gut) | 0.95 |
| 60 (solide) | 0.90 |
| 40 (Notlösung) | 0.78 |
| 0 (z. B. Feldspieler im Tor) | 0.40 |

Dazwischen steigt der Faktor gleichmäßig. Die Kurve ist bewusst mild: Die Attribute bilden schon ab, ob jemand zur Position passt (ein Innenverteidiger als DM verliert über sein schwächeres Passspiel). Die Vertrautheit zählt nur noch, ob er die Laufwege kennt.

Das Ergebnis wird auf 1–99 begrenzt. Deshalb kann ein Weltklasse-Stürmer als Innenverteidiger trotzdem nur eine mittelmäßige Eignung haben – ihm fehlt die Vertrautheit **und** die passenden Attribute.`,
  },
  {
    id: 'player-traits',
    category: 'tactics',
    title: 'Merkmale – was einen Spieler ausmacht',
    keywords: ['merkmal', 'gierig', 'genügsam', 'legionär', 'vereinstreu', 'edeljoker', 'kämpfer', 'hitzkopf', 'vorzeigeprofi', 'mentor', 'sprachtalent', 'allrounder', 'spezialist'],
    body: `## Merkmale
Im Spielerprofil steht im Reiter **Allgemein** unter „Merkmale“, was einen Spieler auszeichnet – höchstens drei, die meisten haben eins oder zwei, etwa jeder Vierte keins. Ruht die Maus über einem Merkmal, startet nach einer halben Sekunde ein kleiner Kreis; ist er voll, erscheint die Erklärung. Bei fremden Spielern siehst du sie erst, wenn deine Scouts ihn etwas kennen.

Merkmale entstehen aus seinem Charakter und seinen Wünschen. Ändert sich der Charakter (Bewertungsrunde, Vorbild), kann ein Merkmal dazukommen oder verschwinden.

### Geld und Wechsel
- **Gierig** verlangt mehr Gehalt und verzichtet kaum, **Genügsam** gibt sich mit weniger zufrieden.
- **Vereinstreu** kommt dir bei Verlängerungen entgegen; nach vielen Jahren im Verein wird er zur **Identifikationsfigur**.
- **Legionär**, **Heimatverbunden**, **Familienmensch**: zeigen, wohin es ihn zieht – das wirkt bei Wechselwünschen und Wunschvereinen.
- **Karrierist** will nach oben und trainiert härter.

### Auf dem Platz
- **Großes-Spiel-Typ**: wächst in Derbys, Endspielen und im Europapokal über sich hinaus.
- **Trainingsweltmeister**: lernt im Training schneller, wird am Spieltag unter Druck nervös.
- **Kämpfer**: legt in der Schlussphase bei Rückstand zu. **Mentalitätsmonster** reißt bei Rückstand die Mitspieler mit.
- **Schönwetterfußballer**: taucht bei Regen, Schnee oder Rückstand ab.
- **Edeljoker**: von der Bank kommend in den ersten Minuten besonders stark, in der Startelf etwas schwächer – und mit der Bank zufrieden.
- **Standardspezialist**: ein natürlicher Schütze für Freistöße, Ecken oder Elfmeter.
- **Spezialist** / **Allrounder**: lernt neue Positionen langsamer bzw. schneller (siehe *Positionsvertrautheit*).

### Kabine und Verhalten
- **Hitzkopf** sieht deutlich öfter Rot. **Vorzeigeprofi** zieht jede Reha konsequent durch.
- **Sprachtalent** lernt die Landessprache doppelt so schnell.
- **Lebemann**, **Mentor**, **Unruhestifter**, **Medienliebling**: prägen die Kabine und die jungen Spieler.

## Charakter-Entwicklung und Mentor
Der Charakter eines Spielers (Professionalität, Ehrgeiz, Anpassungsfähigkeit, Konstanz, Nervenstärke) ändert sich nie einfach so – nur in der **Bewertungsrunde** mit Begründung (z. B. „Professionalität steigt (Mentor Hansen)“) oder durch ein Ereignis mit Nachricht in der Zentrale. Ab 22 ist er weitgehend gefestigt.

- **Mentor zuweisen** (Rechtsklick auf einen eigenen Spieler von 15 bis 21 oder im Reiter Charakter): Du wählst einen Profi ab 24 aus deinem Kader. Das Fenster zeigt die **Eignung**, wie nah die Positionen sind und was der Junge **lernt** – oder sich abschaut: Ein Vorzeigeprofi macht ihn professioneller, ein Lebemann oder Hitzkopf eher nicht. Je jünger, desto stärker die Prägung. Ein Mentor betreut einen Jungen, mit dem Merkmal **Mentor** bis zu drei. Ein Mentor ist freiwillig.
- **Jugendtrainer:** Ein guter Jugendtrainer hebt die Professionalität der Spieler bis 19 langsam an – aber nur bis zu einem gewissen Maß, damit nicht jeder ein Vorzeigeprofi wird.
- Insgesamt kann sich ein Wert über die Jugend um höchstens 25 Punkte verschieben, je Bewertungsrunde höchstens um eine Stufe.`,
  },
  {
    id: 'position-skill',
    category: 'tactics',
    title: 'Positionsvertrautheit – mehrere Positionen lernen',
    keywords: ['vertrautheit', 'position', 'nebenposition', 'positionstraining', 'umschulen', 'natürlich', 'grün', 'etikett', 'farbe', 'pos'],
    body: `## Positionsvertrautheit (0–100)
Jeder Spieler hat für **jede** Position einen eigenen Vertrautheitswert. Im Spielerprofil siehst du oben auf dem kleinen Spielfeld je Position einen Punkt mit „Kürzel|Eignung“ – je grüner der Punkt, desto vertrauter:

- **Natürlich** (≥ 90, kräftiges Grün) – hier spielt er wie zu Hause.
- **Gut** (75–89, mittleres Grün) – kostet kaum etwas (1–5 %), zählt als Nebenposition.
- **Solide** (60–74, schwaches Grün) – gut brauchbar, kostet 6–10 %.
- **Notlösung** (40–59, grauer Rand) – geht für ein Spiel, kostet 11–22 %.
- **Ungeeignet** (< 40, neutral) – nur im Notfall.

Vorausgewählt ist die Position, auf der er am stärksten ist. Klickst du eine andere an, siehst du ihre Eignung und die dafür wichtigen Attribute: **dunkelgrün** = Schlüsselattribut, **hellgrün** = ebenfalls wichtig. Unter jeder Position zeigt ein Balken den Fortschritt; eine dezente Marke steht beim bisherigen Höchstwert.

### Ausgangslage
Im Schnitt hat ein Spieler eine natürliche Position, eine gute und zwei solide – zusammen etwa dreieinhalb brauchbare. Wie vielseitig er ist, liegt ihm im Blut: **Spezialisten** (etwa jeder Fünfte) kennen kaum etwas außer ihrer Stammposition und lernen neue Positionen 30 % langsamer; **Allrounder** (ebenfalls etwa jeder Fünfte) können fünf, sechs Positionen solide und lernen 30 % schneller. Welche Positionen es sind, entscheiden verwandte Rollen (IV–LIB, ZM–DM/OM, MS–HS, RV–RM–RA liegen nahe beieinander) und passende Attribute. Rechts und links sind getrennte Positionen: Ein rechtsfüßiger Rechtsverteidiger ist links meist nur „solide“, als RM oft „gut“, als LM kaum zu gebrauchen. Beidfüßige wechseln die Seite leichter. Torhüter sind auf dem Feld kaum zu gebrauchen und umgekehrt.

### Wachstum
Umschulen braucht Zeit: Als Faustregel bringt **eine Saison Stammplatz auf der neuen Position mit Positionstraining etwa +50 Punkte** (Spieler um die 27).
- **Spielen:** Jeder Einsatz auf einer Position steigert die Vertrautheit gleichmäßig – rund **+40 in einer Saison** mit 30 vollen Spielen. Kurzeinsätze zählen anteilig.
- **Positionstraining:** Im Spielerprofil wählst du für einen eigenen Spieler **eine** Zielposition („Position trainieren“). Er lernt dann an jedem Trainingstag dazu – bessere Trainingsanlagen helfen –, aber deutlich langsamer als im Spiel: etwa **+15 je Saison**. Training allein bringt ihn höchstens auf **85**; den letzten Schliff holt er sich nur in Spielen. Erreicht er eine neue Stufe, meldet sich der Trainerstab.
- **Ähnliche Positionen** lernt er schneller: Ist die neue Rolle der Stammposition verwandt (ZM → OM, RV → RM, IV → DM), schafft er mit Spielen und Training eher **+60 bis +65** je Saison; bei ganz fremden Rollen (IV → RA) eher +45 bis +50. Ein Seitenwechsel (z. B. RV → LV) geht etwas langsamer, weil die Laufwege anders sind.
- **Ab 80 geht es deutlich langsamer:** Die letzten Punkte bis zur natürlichen Position kosten etwa noch einmal eine Saison Stammplatz (80 → ≈ 95).
- **Alter:** Junge Spieler lernen schneller (mit 19 etwa +65 je Saison), ab Anfang 30 deutlich langsamer (mit 34 etwa +30).

### Abbau
Wer eine Position über ein Jahr nicht mehr spielt, verlernt sie langsam – nicht jeden Monat, sondern zufällig verzögert und umso langsamer, je näher der Wert an der Untergrenze liegt. Er fällt **nie unter 50 % seines Höchstwerts**. Die Stammposition und die gerade trainierte Position bauen nicht ab.

### Positionsetiketten in den Listen
Die Kürzel in Kader, Aufstellung, Transfermarkt usw. sind nach Mannschaftsteil gefärbt: **Torwart türkis**, **Abwehr grün** (LIB, IV, RV, LV), **Mittelfeld blau** (DM, ZM, RM, LM, OM), **Angriff rot** (RA, LA, HS, MS). Ein Spieler zeigt jede Position, auf der seine Vertrautheit mindestens **80** beträgt – die Stammposition immer. Vorne steht die Position, auf der er am **stärksten** ist (Positionseignung wie oben im Spielerprofil); bei Gleichstand die, auf der er in den **letzten 20 Spielen** am häufigsten stand. Kann er mehr als zwei Positionen, steht hinter den ersten beiden ein **„+“** – fährst du darüber (oder tippst darauf), siehst du alle mit Stufe und Eignung, dazu die Positionen, die noch unter 80 liegen (ab 60, „solide“). Auf dem Spielfeld der Aufstellung steht weiter nur die Position des Platzes, in derselben Farbe.

### Wirkung
Die Vertrautheit ist der Vertrautheits-Faktor der **Positionseignung** (siehe dort) und wirkt damit überall: Match-Engine, Aufstellungs-KI, Eignungsfarben in der Aufstellung und Einwechslungen. Alle Vereine nutzen das System: Die KI stellt Spieler auch auf guten Nebenpositionen auf und lässt zu Saisonbeginn je Verein höchstens einen jungen Spieler eine Position lernen, auf der die Formation dünn besetzt ist.

*Technik:* \`engine/positionSkill.ts\` (Erzeugung, Wachstum, Abbau), \`game/positionsGame.ts\` (Monat, KI, Nachrüstung), optionales Feld \`Player.positionSkill\`; Etiketten \`components/PosBadge.tsx\` + \`ui/positionBadges.ts\`.`,
  },
  {
    id: 'positions-sides',
    category: 'tactics',
    title: 'Positionen & Seiten (Kürzel)',
    keywords: ['position', 'kürzel', 'rv', 'lv', 'rm', 'lm', 'ra', 'la', 'iv', 'vorstopper', 'seite', 'fuß', 'linksfuß'],
    body: `## Positionen und ihre Kürzel
Positionen sind **seitengenau** wie in modernen Manager-Spielen:

| Kürzel | Position |
|--------|----------|
| TW | Torwart |
| LIB | Libero – freier Mann hinter der Abwehr, vor allem in den 70ern und 80ern |
| IV | Innenverteidiger – in Libero-Systemen der Vorstopper/Manndecker |
| RV / LV | Rechter / Linker Verteidiger |
| DM | Defensives Mittelfeld |
| ZM | Zentrales Mittelfeld |
| RM / LM | Rechter / Linker Mittelfeldspieler |
| OM | Offensives Mittelfeld |
| RA / LA | Rechtsaußen / Linksaußen |
| HS | Hängende Spitze |
| MS | Mittelstürmer |

Den **Vorstopper** gibt es nicht mehr als eigene Position: Er ist die Rolle des Innenverteidigers vor dem Libero und braucht dieselben Stärken (Manndeckung, Zweikampf, Kopfball). Offensive Außenverteidiger (Schienenspieler in der Fünferkette) sind RV/LV mit etwas höherer Lage auf dem Feld.

### Seite und starker Fuß
Die meisten Linksverteidiger und Linksaußen sind Linksfüßer, auf rechts dominieren Rechtsfüßer. Wer auf der Seite seines schwachen Fußes spielt, behält seine Eignung, flankt und schießt im Spiel aber öfter mit dem schwachen Fuß und damit ungenauer. Beidfüßige haben diesen Nachteil nie – ein großer Vorteil.

### Aufstellung
Im Raster heißen die Felder nach ihrer Lage: links LV/LM/LA, rechts RV/RM/RA. Setzt du einen Spieler frei, gilt die Position des nächstgelegenen Rasterpunkts.

### Alte Spielstände
Beim Laden werden die früheren Kürzel umgerechnet: VS → IV, AV → RV/LV, FL → RA/LA – die Seite folgt dem starken Fuß, bei Beidfüßigen der bisherigen Seite in der Aufstellung. Die Vertrautheit für neue Positionen (Gegenseite, RM/LM) leitet sich aus den bisherigen Werten ab. Auch die Kader-Planung der KI denkt jetzt in Seiten: Fehlt ein Linksverteidiger, sucht sie gezielt einen.

*Technik:* Helfer \`positionGroup\`, \`sideOf\`, \`roleOf\`, \`mirrorPosition\`, \`isFullBack\`, \`isWide\`, \`footFactor\`, \`normalizePosition\` in \`engine/positions.ts\`; Umrechnung \`game/positions2Migration.ts\`.`,
  },
  {
    id: 'tactic-options',
    category: 'tactics',
    title: 'Taktik-Anweisungen & ihre Wirkung',
    keywords: ['taktik', 'tempo', 'pressing', 'abseitsfalle', 'aufbau', 'anweisung', 'taktiktafel', 'zeichen', 'zeichensprache', 'legende', 'laufweg', 'deckung', 'manndeckung', 'raumdeckung', 'gegenpressing', 'vorlage', 'speichern', 'laden', 'aufstellung in zahlen', 'energieverlust', 'neue taktik', 'taktikerstellung', 'spielidee', 'grundidee', 'spielraum'],
    body: `## Die Taktik-Seite
Unter **Aufstellung › Taktik** steht alles auf einen Blick, in drei Spalten:
- **Oben** drei Karten über den Spalten: links die Formationen *Offensiv* (mit Ball) und *Defensiv* (gegen den Ball), in der Mitte deine **Grundidee** mit *Neue Taktik erstellen*, rechts *Taktik speichern* und *Taktik laden*.
- **Links** das Feld mit deiner Elf als Punkte, umschaltbar mit den großen Knöpfen **Offensiv** (mit Ball) und **Defensiv** (gegen den Ball). Defensiv siehst du die Form gegen den Ball: Pressing und Abwehrlinie schieben sie hoch oder tief; jeder Spieler steht mit Namen dort, wo er gegen den Ball verteidigt. Fährst du mit der Maus über einen Spieler, erscheint seine Infokarte. **Abwehr-Karte** (nur Defensiv, wenn ein Gegner feststeht): Rot sind die Räume, die der Gegner mit seiner Aufstellung und Taktik bespielen wird – je stärker seine Angreifer und je breiter er spielt, desto kräftiger. Deine Elf färbt die Räume grün, die sie abdeckt; starke Verteidiger decken etwas mehr Raum. Was rot bleibt, ist offen: Läuft ein Angriff über eine solche Seite oder die Mitte, hat der Gegner dort einen Vorteil (Flanken laufen außen, Kurzpässe und Steilpässe eher durch die Mitte). Ist ein Raum gut genug abgedeckt, ist er ganz grün und der Gegner hat dort keinen Vorteil mehr: Mit einer passenden Form gegen den Ball und guten Verteidigern bekommst du das Rot fast ganz weg, meist aber nicht überall zugleich. **Pressing ist eine Abwägung:** Je höher du presst, desto weiter rücken deine vorderen Spieler heraus und desto mehr Raum öffnet sich hinter ihnen (mehr Rot). Dafür zeigt eine **blaue Zone** vorn, wo du den Ball schon im Aufbau des Gegners eroberst – ein Teil seiner Angriffe endet dort früh, oft mit einem schnellen Gegenangriff von dir. Wie oft, hängt von Lauffreude, Ausdauer, Aggressivität und Antritt deiner Presser ab; spielt der Gegner lange Bälle oder ist er am Ball sicher, greift dein Pressing seltener. Gute KI-Trainer stellen ihre Form gegen den Ball vor dem Spiel auf dich ein, schwache nicht. Ein Klick auf einen Spieler öffnet sein Fenster mit dem großen Feld (Zeichensprache siehe unten), seiner **Rolle**, seinen **Einzelanweisungen** und der **Harmonie** mit den Nachbarn.
- **In der Mitte** die Anweisungen der Mannschaft als **Kacheln mit großen Symbolen** in drei Gruppen: *Mit Ball* (Mentalität, Aufbau, Tempo, Breite, Flanken), *Gegen den Ball* (Mentalität, Pressing, Abwehrlinie, Zweikampf, Deckung) und *Umschalten und Kraft* (Ballverlust, Abseitsfalle, Einsatz). Das Symbol ändert sich mit der Stufe. Die Pfeile unter einer Kachel verstellen sie um eine Stufe; ein Klick auf die Kachel öffnet ihr Fenster.
- **Rechts** die **Wirkung deiner Taktik** je Drittel (Angriffsdrittel, mittleres Drittel, Aufbaudrittel): was sie dir bringt (grüne Kästchen) und was sie riskiert (rote Kästchen), daneben klein die Anweisungen, die das auslösen. Darunter **Eingespielt**, **Energieverlust** in Worten (*Gering*, *Mittel*, *Hoch*, *Sehr hoch* – wie viel Kraft die Elf in 90 Minuten verliert), ab welcher Minute der Erste müde wird und die **Kraftkurve**: die durchschnittliche Energie der Feldspieler über 90 Minuten, gestrichelt der Spieler, der zuerst müde wird. Dann der **nächste Gegner** mit seiner Spielweise und dem *Gegenspieler im Fokus*, zuletzt **Kapitän und Standards**.

### Fenster je Anweisung
Links alle Stufen mit Symbol und Text; Stufen außerhalb deines Spielraums oder die die Zeit noch nicht kennt sind gesperrt und sagen warum, etwa „Gesperrt: Grundidee Normal, erlaubt ist eine Stufe daneben“. In der Mitte die gewählte Stufe groß, dein **Spielraum**, was der **Co-Trainer** dazu sagt (Plus und Minus mit Blick auf deine Elf), die **Wirkung** als Kästchen (grün hilft dir, rot schadet dir) und womit die Anweisung zusammenwirkt – samt Energieverlust. Rechts das Feld mit der Wirkung. Unten springst du zu den anderen Anweisungen der Gruppe. Erst *Übernehmen* ändert die Taktik.

Die **Formation** wählst du unter **Aufstellung › Aufstellung** (im Spiel im Wechsel-Bildschirm) oder in der **Taktikerstellung**. Die Seite selbst zeigt sie nur – auch das Laden einer Taktik ändert sie nicht.

### Neue Taktik erstellen
Der Knopf **Neue Taktik erstellen** oben rechts führt in drei Schritten zu einer ganzen Taktik. Links stehen die Schritte mit deiner Wahl und die Werte deiner Stammelf.
1. **Grundidee** – eine der Ideen der Zeit (spätere sind ausgegraut) oder *Eigene Idee* mit der jetzigen Taktik. Jede Idee zeigt eine kleine Spielzug-Skizze (eigenes Tor links: Fläche = wo die Elf steht, Pfeile = Pässe, gestrichelt = Läufe, Kreis = Ballgewinn, Kreuz = Ballverlust) und zwei Stichpunkte; **Empfohlen** heißt: der Co-Trainer findet sie passend zu deiner Elf. Rechts Intensität und Anspruch, Plus und Minus des Co-Trainers (mit Namen aus deiner Elf: wer die Idee trägt, wo sie bricht), alle Anweisungen und passende Formationen. Empfohlen werden zuerst gängige Formationen der Zeit und die Klassiker der Idee (etwa Ballbesitz mit falscher Neun), Sonderformen nur zusätzlich.
2. **Offensiv** – die Formation mit Ball: alle Formationen der Zeit als Karten (die Liste scrollt), die zur Grundidee passenden sind auch unter *Alle* als *Empfohlen* markiert. Je Karte Druck vorn, Kompaktheit und wie vertraut die Mannschaft damit ist.
3. **Defensiv** – die **Formation gegen den Ball**: *Wie mit Ball* oder eine eigene Form, ebenfalls aus allen Formationen der Zeit. Rechts beide Formen nebeneinander.

*Taktik übernehmen* speichert die alte Taktik unter *Taktik laden* („Vorher …“), legt die neue dort ebenfalls ab, macht sie zur **Grundidee** und führt auf die vorbelegte Taktik-Seite, wo du den Feinschliff machst. Bis dahin ändert der Assistent nichts.

### Formation gegen den Ball
Mit einer eigenen Form gegen den Ball stellt sich die Mannschaft bei Ballbesitz des Gegners um. Die Wirkung ist bewusst leicht: **ein Mann mehr in der Kette** senkt die Konter gegen dich, **ein Mann mehr vorn** presst stärker. Wer vorn Leute abzieht, schaltet nach Ballgewinn langsamer um, und jede Umstellung zwischen den Phasen kostet etwas Kraft. Im Textmodus taucht die Umstellung ab und zu auf.

### Grundidee und Spielraum im Alltag
Eine Taktik wird nicht von Spiel zu Spiel neu erfunden. Nach der Taktikerstellung (oder dem Laden einer Taktik oder Vorlage) gilt: **Mentalität** (mit und gegen den Ball) und **Einsatz** stellst du je Spiel frei ein. Jede andere Anweisung darf **eine Stufe** von der Grundidee abweichen. Auf den Kacheln siehst du das direkt: **Pfeile** erscheinen nur, wohin du noch verstellen darfst, die hellen Striche zeigen die erreichbaren Stufen, der dunkle die gewählte. **Deckung**, **Abseitsfalle** und **Gegenpressing** tragen ein **Schloss**: fest bis zur nächsten neuen Taktik. Formation, Rollen und Einzelanweisungen bleiben frei, ebenso alles während eines Spiels. Ohne Grundidee (ältere Spielstände) ist alles frei.

### Zeichensprache auf dem Feld
- **Weiß = Mannschaft.** Die weißen Zeichen folgen nur aus deinen Anweisungen, nicht aus der Formation – sie sehen in jedem System gleich aus. Alle Linien sind dünn und durchgezogen, die Beschriftung steht direkt am Weg und sucht sich eine Stelle, an der keine Karte liegt. Mit Ball: **Klammern** an beiden Seiten zeigen die *Breite* (je weiter außen, desto mehr über die Flügel), ein **Pfeil in der Mitte** das *Tempo* (je länger, desto schneller; ab „schnell“ mit Tempostrichen). Der **Aufbau**: kurze Wege aus dem Torraum nach außen (kurz), ein langer Bogen auf den Flügel (lang) oder beides (gemischt). **Flanken** von den Flügeln in den Strafraum, nur wenn nicht ganz durch die Mitte gespielt wird: gerade = flach, flacher Bogen = gemischt, hoher Bogen = hoch. Gegen den Ball: die durchgezogene **Pressinglinie**, die gestrichelte **Abwehrlinie** (mit Hinweis auf die *Abseitsfalle*) und dazwischen der **Block** als helle Fläche; am linken Rand steht, wie tief der Block ist (in Metern). Die Deckungsart (*Manndeckung* oder *Raumdeckung*) steht als Beschriftung im Feld, der *Gegenspieler im Fokus* zeigt ein Fadenkreuz mit Namen und einer Linie zu seinem Bewacher.
- **Co-Trainer erkennt:** Das Spiel liest deine Anweisungen zusammen mit den Werten deiner Startelf und markiert bis zu drei Stellen auf dem Feld – **grün** = passt (etwa ein schneller Stürmer für lange Bälle oder ein kopfballstarker Mann für Flanken), **rot** = Risiko (etwa ein langsamer Innenverteidiger hinter einer hohen Linie, ein unsicherer Innenverteidiger im kurzen Aufbau oder Raum hinter dem aufrückenden Außenverteidiger). Unten rechts erklärt der Kasten jede Nummer in einem Satz. Die Hinweise folgen festen Regeln, ohne Zufall.
- **Orange = gewählter Spieler**, aus seinen Einzelanweisungen bzw. den Vorgaben seiner Rolle: **durchgezogener Pfeil** = Laufweg (*Läufe in die Tiefe*: Normal kurz, Oft lang, Selten keiner), **gestrichelter Pfeil** = Pass (*Sicher*: kurz zu den Nachbarn, *Riskant*: lang in die Tiefe und auf den anderen Flügel), **Wellenlinie** = Dribbling (bei *Oft*), **Doppelpfeil** = Fernschuss (*Oft* kräftig, *Normal* dünner und kürzer, *Selten* keiner). Gegen den Ball: Pfeil nach vorn = *Anlaufen: Mehr*. Außenspieler laufen die Linie entlang, zentrale Spieler durch die Mitte oder den Halbraum, Verteidiger kürzer – die Richtung folgt aus seinem Platz.
- **Grün = Harmonie:** dünne Linien vom gewählten Spieler zu seinen Nachbarn, auf der Linie die Stufe (Blind, Gut, Okay, Fremd); **rot** bei Reibung.
- Unten links erklärt eine Legende die gerade gezeigten Linien des Spielers. Unten rechts stehen die Hinweise des Co-Trainers; gibt es keine, steht dort, welche Farbe wofür steht.

### Aufstellung in Zahlen
Oben, was deine Elf mitbringt: **Passspiel**, **Energie** vor dem Spiel und **Tempo** im Durchschnitt. Unten, was deine Taktik daraus macht: wie **eingespielt** die Mannschaft ist, wie viel **Energie** die Feldspieler in 90 Minuten verlieren und ab welcher Minute der **Erste müde** wird (die Einblendung nennt ihn). Wie gut eine Taktik zu deinem Kader passt, zeigt die Seite bewusst nicht – das findest du im Spiel heraus.

Die Taktik entscheidet, **auf welchem Weg** deine Elf angreift (Kombination durch die Mitte, Flanke, Steilpass, Dribbling, langer Ball, Konter) und verschiebt die **Einzelduelle** (siehe *So rechnet die Match-Engine*).

### Vorlagen und eigene Taktiken
Rechts oben auf der Seite: **Taktik speichern** legt die aktuellen Anweisungen, Rollen und Einzelanweisungen (siehe *Einzelanweisungen für Spieler*) unter einem Namen ab (höchstens 12, gleicher Name überschreibt); der *Gegenspieler im Fokus* gehört nicht dazu, er gilt nur für ein Spiel. **Taktik laden** zeigt deine eigenen Taktiken und die **Vorlagen** der Zeit (Ausgewogen, Abwehrriegel, Konterfußball, Flügelspiel, Lang und hoch, Sturmlauf, Kontrollierte Offensive – später Raum und Falle, Pressingmaschine, Ballbesitz, Gegenpressing). Rollen und Einzelanweisungen gehören zu einer Formation: Stammt eine gespeicherte Taktik aus einer anderen Formation, übernimmt das Laden nur die Anweisungen der Mannschaft. Die Aufstellung gehört nicht dazu – sie hat ihr eigenes Speichern auf der Aufstellungsseite.

### Passt die Taktik zum Kader?
Keine Taktik ist für jede Mannschaft die beste – es kommt auf die **Spielertypen deiner Startelf** an. Die Match-Engine vergleicht dafür sechs Eigenschaften der Elf mit ihrem eigenen Durchschnitt (es zählt vor allem das Profil, eine Spitzenelf ist nicht überall „stark“):
- **Passspiel** (Passen, Übersicht, Ballannahme): Riskanter Aufbau – hohes Tempo, langer Ball – kostet mit unsicheren Passspielern viele Bälle. Mit guten Passgebern gehen kaum Bälle verloren und es entsteht mehr Gefahr; dann holt das schnelle Spiel mehr heraus. Ruhiges Kurzpassspiel liefert immer solide – können ja alle –, aber weniger.
- **Laufstärke** (Ausdauer, Einsatzwille): Hohes Pressing fängt mit einer laufstarken Elf deutlich mehr Bälle ab.
- **Tempo der Abwehr**: Eine hohe Linie mit schnellen Verteidigern ist kaum zu überlaufen, mit langsamen ein Risiko.
- **Dribbling**: Hohes Tempo und offensive Ausrichtung bringen mit guten Dribblern mehr gewonnene Eins-gegen-eins.
- **Flanken** und **Lufthoheit**: Flügelspiel lohnt sich mit Flankengebern, hohe Flanken mit kopfballstarken Leuten vorne; ohne sie verpuffen die Flanken.

Genaue Zahlen dazu gibt es nicht – was am besten funktioniert, findest du durch **Ausprobieren**.

### Zwei Mentalitäten
- **Mentalität mit Ball** (oben unter *Mit Ball*, fünf Stufen von links nach rechts): Konter = tief stehen, weniger Ballbesitz, aber viel mehr Gegenstöße nach Ballgewinn. Defensiv = weniger Risiko, weniger Angriffe, mehr lange Bälle. Ausgewogen = Gleichgewicht. Offensiv = mehr Angriffe, Dribblings und Steilpässe. Sehr offensiv = fast alle gehen mit nach vorn: noch mehr Angriffe und Druck, aber hinten offen (mehr Konter gegen dich, etwas schwächere Abwehr) und mehr Kraftverbrauch – für Spiele, die man gewinnen muss. Ein Teil der offensiven KI-Trainer spielt so.
- **Mentalität gegen den Ball** (unten unter *Gegen den Ball*): Defensiv = hinten stabiler, kaum Räume für Konter. Offensiv = nach vorn verteidigen: mehr Ballgewinne in der Hälfte des Gegners, aber weniger stabil und offener für Konter. Ohne eigene Wahl richtet sie sich nach der Mentalität mit Ball (Konter = ausgewogen, Sehr offensiv = offensiv).
- Wie gut die Mannschaft deine Anweisungen eingeübt hat, zeigt die Kachel *Eingespielt* (siehe *Eingespieltheit*); beim Einsatz gibt es nichts einzuüben.
- **Einsatz (5 Stufen):** mehr gewonnene Zweikämpfe und Laufduelle in beide Richtungen, aber mehr Energieverbrauch, Frischeverlust, Karten und Verletzungen.

### Mit Ball
- **Aufbau kurz / gemischt / lang:** Kurz = höhere Passquote; lang = viele lange Bälle auf den Zielspieler (Kopfballduell), dazu Steilpässe – lohnt mit einem starken Mittelstürmer und gegen hohe Abwehrlinien. Gemischt liegt bei allem dazwischen: mal flach, mal lang. Auch bei der Eingespieltheit liegt Gemischt genau in der Mitte – der Wechsel von Kurz auf Gemischt kostet halb so viel wie der auf Lang.
- **Tempo (5 Stufen):** mehr Steilpässe, Dribblings und Konter, weniger Geduld und Distanzschüsse; schlechtere Passquote und mehr Energieverbrauch.
- **Breite (5 Stufen):** Flügel = deutlich mehr Flanken und Kopfballchancen, Mitte = Kombinationen, Steilpässe und mehr Distanzschüsse.
- **Flanken flach / gemischt / hoch:** Hoch führt zu Kopfballduellen (lohnt mit großen, kopfballstarken Stürmern), flach zu Abschlüssen aus dem Rückraum (für schnelle, abschlussstarke Angreifer). Die Flankenqualität des Flankengebers entscheidet mit, ob der Ball ankommt.

### Gegen den Ball
- **Deckung:** *Manndeckung* – jeder hat seinen Gegenspieler, stark im direkten Zweikampf. *Raumdeckung* – die Mannschaft verschiebt im Verbund: Sie fängt mehr Pässe ab, sichert den Raum hinter der Linie und macht die Abseitsfalle wirksamer, ist im Zweikampf und bei Flanken aber weniger eng am Mann. Raumdeckung greift nur mit **eingespielter** Mannschaft – frisch umgestellt ist sie klar schlechter als Manndeckung.
- **Pressing (5 Stufen):** Gegnerische Pässe werden öfter abgefangen, du kommst häufiger zum Konter – kostet aber viel Energie und bringt Fouls und Karten.
- **Abwehrlinie (5 Stufen):** Hoch = Raum hinter deiner Abwehr (gegnerische Steilpässe und Konter gewinnen leichter das Laufduell), aber mehr Abseits des Gegners; tief = sicher gegen Tempo, dafür mehr Distanzschüsse des Gegners.
- **Zweikampf (5 Stufen):** gewinnt mehr Zweikämpfe in der Abwehr, kostet aber Fouls, Freistöße, Elfmeter und Karten.
- **Abseitsfalle:** deutlich mehr gegnerische Abseitsstellungen; wird sie überlaufen, ist der Stürmer meist frei durch.
- **Ballverlust:** *Ordnen* oder *Gegenpressing* – sofortiges Nachsetzen stoppt gegnerische Konter früh und holt manchen Ball gleich wieder zurück, oft mit einer Chance gegen die noch ungeordnete Abwehr. Kostet Energie; eine laufstarke Elf holt mehr Bälle zurück.

**Im Textmodus sichtbar:** Jede Anweisung, die von „Normal“ abweicht, taucht ab und zu in ruhigen Phasen auf – etwa „Hohe Linie, hinter der Kette ist viel Platz“ oder „Manndeckung: jeder hat seinen Gegenspieler“. Wirken tut sie das ganze Spiel über, in den Wegen der Angriffe, in den Zweikämpfen und in der Art der Chancen.

### Taktik im Wandel der Jahrzehnte
Nicht alles gibt es von Anfang an, und manches schließt sich aus. Gesperrte Wahl-Boxen sind blass und gestrichelt; die Einblendung nennt den Grund. Gegenpressing erscheint erst, wenn es die Zeit kennt.
| Was | Wann |
| --- | --- |
| Raumdeckung | ab 1981, nie mit Libero; wirkt in den ersten Jahren schwächer, voll ab Mitte der 90er |
| Angriffspressing (höchste Pressing-Stufe) | ab 1988 |
| Spielender Verteidiger (Rolle) | ab 1990 |
| Mitspielender Torwart (Rolle) | ab 1992, mit der Rückpassregel |
| Einrückender Flügel, Inverser Flügel (Rollen) | ab 1998 bzw. 2004 |
| Gegenpressing | ab 2008 |
| Abwehrlinie „hoch“ | nicht mit Libero (höchstens „normal“) |
| Abwehrlinie „sehr hoch“ | nur mit Raumdeckung |
| Abseitsfalle | mit Libero etwas schwächer – der freie Mann steht hinter der Linie |

Dazu kommen die Regeln der Zeit, die schon immer im Spiel waren: bis 1990 ist gleiche Höhe Abseits (Steilpässe laufen öfter ins Abseits), ab 1992 gilt die Rückpassregel, ab 2005 wird passives Abseits nicht mehr gepfiffen. 
Die **KI-Trainer** gehen denselben Weg: Manndeckung mit Libero in den 70ern, die ersten Vorreiter der Raumdeckung in den 80ern, ab Mitte der 90er überall Raumdeckung, Gegenpressing ab 2008 vor allem bei offensiven Trainern. Sie spielen außerdem nach ihrem Kader (viele gute Flankengeber → mehr über die Flügel).

Im Textmodus kannst du während des Spiels im Wechsel-Bildschirm unter **Taktik öffnen** mit denselben Wahl-Boxen die **Ausrichtung**, die wichtigsten Anweisungen und den **Gegenspieler im Fokus** ändern, unter **Einzelne Spieler** auch Rolle und Einzelanweisungen – nur für dieses Spiel –, und **Zurufe** geben (siehe *Textmodus*). Ungewohnte Anweisungen kosten auch dort sofort Eingespieltheit.

*Messung für Entwickler:* \`MODE=tactics node scripts/matchbench.mjs\` (Tabelle Einstellung → Wirkung), \`npm run test:tactics\`.`,
  },
  {
    id: 'tactic-roles',
    category: 'tactics',
    title: 'Rollen der Spieler',
    keywords: ['rolle', 'rollen', 'manndecker', 'vorstopper', 'spielmacher', 'libero', 'ausputzer', 'abräumer', 'wandspieler', 'außenverteidiger', 'taktiktafel', 'mitspielender torwart', 'inverser flügel', 'schienenspieler', 'falsche neun', 'pressingstürmer', 'raumdeuter', 'box-to-box', 'halbraum', 'abkippender sechser', 'halbverteidiger', 'dreierkette'],
    body: `## Wie ein Spieler seine Position spielt
Eine **Position** sagt, wo ein Spieler steht – die **Rolle**, was er dort tut. Auf der Taktik-Seite (**Aufstellung › Taktik**) klickst du einen Spieler auf dem Feld an und wählst rechts unter *Anweisungen* seine Rolle; das „i“ an jeder Rolle erklärt sie. Jede Position hat eine **Grundrolle** ohne besondere Wirkung und ein bis drei Spezialrollen. Die Rolle hängt am Platz der Formation: Wechselst du den Spieler, übernimmt der Neue die Rolle des Platzes.

### Was eine Rolle bewirkt
- **Wer woran beteiligt ist.** Über einen *Spielmacher* laufen deutlich mehr Pässe – seine Passstärke prägt dann fast jeden Angriff. Ein *Offensiver Außenverteidiger* flankt etwa doppelt so oft wie ein defensiver. Ein *Wandspieler* geht in jedes Luftduell, ein *Strafraumstürmer* kommt öfter zum Abschluss.
- **Gewicht in der Mannschaft.** Jede Rolle verschiebt, wie stark der Spieler zu Angriff, Kontrolle und Abwehr zählt. Viele offensive Rollen bringen Tore und kosten hinten Stabilität – und umgekehrt.
- **Energie.** Laufintensive Rollen (Antreiber, Offensiver Außenverteidiger) verbrauchen mehr Energie.

### Passt die Rolle zum Spieler?
Die Match-Engine vergleicht die Schlüsselattribute der Rolle mit der Stärke des Spielers auf der Position: Ein Spezialist in seiner Rolle spielt bis zu 2,5 % besser, eine Fehlbesetzung bis zu 4 % schlechter. Die Grundrolle ist immer neutral. Eine Einschätzung zeigt die Taktik-Seite bewusst nicht – das „i“ an jeder Rolle erklärt, was sie verlangt; den Rest findest du durch Ausprobieren heraus.

### Die Rollen
| Position | Rollen |
| --- | --- |
| Torwart | Linientorwart · Mitspielender Torwart (ab 1992: läuft Steilpässe ab, hilft im Aufbau) |
| Libero | Ausputzer · Freier Mann (schaltet sich nach vorn ein) |
| Innenverteidiger | Innenverteidiger · Manndecker · Vorstopper · Spielender Verteidiger (ab 1990) · Kompromissloser Verteidiger · Halbverteidiger (ab 2010, Dreierkette) |
| Außenverteidiger | Außenverteidiger · Defensiver · Offensiver Außenverteidiger · Schienenspieler (ab 1986, Dreierkette) · Inverser Außenverteidiger (ab 2017) |
| Defensives Mittelfeld | Sechser · Abräumer · Taktgeber · Abkippender Sechser (ab 2008) |
| Zentrales Mittelfeld | Achter · Spielmacher · Antreiber · Wasserträger · Box-to-Box (ab 1990) · Halbraumspieler (ab 2010) |
| Mittelfeld außen | Außenläufer · Flankengeber · Einrückender Flügel (ab 1998) · Defensiver Flügel · Schienenspieler (ab 1986, Dreierkette) |
| Offensives Mittelfeld | Zehner · Spielmacher · Schattenstürmer · Pressing-Zehner (ab 2008) |
| Flügelstürmer | Flügelstürmer · Dribbler · Inverser Flügel (ab 2004) · Raumdeuter (ab 2010) |
| Hängende Spitze | Hängende Spitze · Zweite Spitze · Raumdeuter (ab 2010) |
| Mittelstürmer | Mittelstürmer · Strafraumstürmer · Wandspieler · Konterstürmer · Falsche Neun (ab 2008) · Pressingstürmer (ab 2008) |

Manndecker und Vorstopper gelten nach 2000 als **aus der Mode** – wählbar bleiben sie.

**Rollen der Dreierkette:** *Schienenspieler* und *Halbverteidiger* brauchen mindestens drei Innenverteidiger bzw. einen Libero mit zwei Innenverteidigern. In einer Viererkette fehlt ihnen der Raum – sie spielen dann etwa 3 % schlechter, und die KI wählt sie dort nicht.

**Im Textmodus** erkennst du die Rollen an ihrem Stil: Der Schienenspieler beackert die ganze Seite, die Falsche Neun lässt sich fallen und zieht den Innenverteidiger mit, der Pressingstürmer läuft den Torwart an.

### KI-Vereine
Die KI gibt jedem Spieler vor dem Spiel die Rolle, die am besten zu ihm passt; ohne klaren Vorteil bleibt es bei der Grundrolle. Eigene Taktiken speichern die Rollen mit (nur für dieselbe Formation).`,
  },
  {
    id: 'tactic-cohesion',
    category: 'tactics',
    title: 'Eingespieltheit',
    keywords: ['eingespielt', 'eingespieltheit', 'umstellen', 'umstellung', 'taktikwechsel', 'formation', 'stammelf', 'rotation', 'einüben', 'taktiktraining'],
    body: `## Eine Mannschaft spielt sich ein
Jede Mannschaft hat eine Taktik „im Kopf“: die Anweisungen, die sie eingeübt hat, die Formationen, die sie kennt, und eine Stammelf. Die **Eingespieltheit** (0–100, Box rechts oben auf **Aufstellung › Taktik**) misst, wie weit das, was du gerade verlangst, davon entfernt ist.

| Anteil | Gewicht | Was zählt |
| --- | --- | --- |
| Formation | 40 % | Vertrautheit mit dem System. Verwandte Formationen helfen: Wer ein 4-4-2 beherrscht, findet sich im 4-4-2 mit Raute schneller zurecht als in einem Libero-System. |
| Anweisungen | 40 % | Abstand zwischen Verlangtem und Eingeübtem. Schwer wiegen Deckung, die beiden Mentalitäten, Pressing und Abwehrlinie, leichter Tempo und Breite, kaum Flanken und Härte. Der Einsatz muss nicht eingeübt werden. |
| Stammelf | 20 % | Wie viele aus deiner aufgestellten Elf in den **letzten drei Pflichtspielen** begannen. Viel Rotation kostet Abstimmung. |

**Stammelf aus den letzten drei Spielen.** Für jedes der drei Spiele zählt der Anteil deiner Elf, der damals in der Startelf stand – das letzte Spiel mit **50 %**, das vorletzte mit **30 %**, das drittletzte mit **20 %**. Gibt es erst ein oder zwei Spiele, werden deren Gewichte auf 100 % hochgerechnet (zwei Spiele: 62,5 % und 37,5 %). Gemessen wird auf der Taktik-Seite und in der Aufstellung an der Elf, die gerade aufgestellt ist, im Spiel an der Startelf – Einwechslungen ändern den Wert nicht.

| Beispiel | Letztes Spiel | Vorletztes | Drittletztes | Stammelf |
| --- | --- | --- | --- | --- |
| Gleiche Elf wie immer | 11 von 11 | 11 von 11 | 11 von 11 | 100 |
| Elf hat sich nach und nach verändert | 11 von 11 | 8 von 11 | 5 von 11 | 0,5 · 100 + 0,3 · 73 + 0,2 · 45 ≈ 81 |
| Rückkehr zur alten Elf | 5 von 11 | 11 von 11 | 11 von 11 | 0,5 · 45 + 0,3 · 100 + 0,2 · 100 ≈ 73 |

**So entsteht die Gesamtzahl:** 0,4 · Formation + 0,4 · Anweisungen + 0,2 · Stammelf. Beispiel: Formation 80, Anweisungen 60, Stammelf 50 → 32 + 24 + 10 = **66**.

**Einziger Zusatz – Abzug für einen fremden Teil:** Liegt *Formation* oder *Anweisungen* unter 50, kostet jeder Punkt bis 50 zusätzlich 0,35 Punkte (die Box nennt den Abzug dann unten in Rot). Beispiel: Formation 90, Anweisungen 30, Stammelf 100 → 36 + 12 + 20 = 68, Abzug 0,35 · 20 = 7 → **61**. Wer alle Anweisungen auf einmal umwirft, landet so weit unter 50. Die Stammelf löst den Abzug nie aus. Solange beide Teile bei 50 oder darüber liegen, gilt die Rechnung 40/40/20 genau.

### Wirkung im Spiel
- **80 ist neutral.** Darüber spielt die Mannschaft besser (100 ≈ +1,6 % auf Angriff, Kontrolle und Abwehr), darunter schlechter (50 ≈ −2,4 %) und sie macht **mehr Fehler im Aufbau**.
- **Raumdeckung** braucht Abstimmung: Uneingespielt fängt sie kaum Pässe ab und ist schwächer als Manndeckung.
- Auch Umstellungen **während des Spiels** kosten sofort Eingespieltheit, wenn sie ungewohnt sind.

### Einüben
- **Jedes Pflichtspiel** rückt das Eingeübte ein gutes Stück an deine Vorgabe und festigt die Formation.
- **Taktische Trainingseinheiten** beschleunigen das: *Taktik & Positionsspiel* voll, *Spielform*, *Pressing & Umschalten* und *Videoanalyse* anteilig. Gute Trainer üben schneller ein. Mit einem Spiel und zwei Taktik-Einheiten je Woche sitzt eine größere Umstellung nach etwa acht Wochen, ohne Taktik-Training dauert es um die Hälfte länger.
- **Trainingslager** mit Punkten auf *Taktik* geben bei der Rückkehr einen kräftigen Schub – ideal für eine Umstellung in der Sommerpause.
- Formationen, die du nicht mehr spielst, verblassen langsam.

### Was das für dich heißt
- Eine kleine Änderung (eine Stufe Tempo) kostet fast nichts. Ein kompletter Stilwechsel mit neuer Formation wirft die Mannschaft für Wochen zurück.
- Wer von Spiel zu Spiel umstellt, bleibt zwischen zwei Taktiken hängen und beherrscht keine.
- Der Strich unter den Stufen zeigt das Eingeübte; **Eingeübtes wiederherstellen** stellt alle Anweisungen darauf zurück.
- KI-Vereine spielen sich genauso ein. Nach einem Trainerwechsel mit neuem Stil brauchen auch sie Zeit.`,
  },
  HARMONY_WIKI,
  DELEGATION_WIKI,
  MANAGER_SKILLS_WIKI,
  ROLES_WIKI,
  INVESTORS_WIKI,
  AI_JUDGEMENT_WIKI,
  {
    id: 'set-pieces',
    category: 'tactics',
    title: 'Standardschützen & Kapitän',
    keywords: ['standard', 'elfmeter', 'freistoß', 'ecke', 'kapitän', 'schütze'],
    body: `## Standardschützen
Im Kasten **Kapitän & Standards** auf der Aufstellungsseite legst du für jeden Standard eine **Reihenfolge** fest (bis zu fünf Spieler): Ein Klick öffnet ein kleines Fenster, dort wählst du die Plätze 1, 2, 3 … und schiebst sie mit den Pfeilen hoch oder runter. Es führt der Erste aus, der auf dem Platz steht; fehlt er, wird er ausgewechselt oder fliegt er vom Platz, übernimmt der Nächste. Steht keiner aus der Liste auf dem Platz, nimmt das Spiel den Feldspieler mit dem besten Wert. In der Box ist der aktuelle Schütze fett, Spieler außerhalb der Elf sind durchgestrichen.

- **Kapitän** – nach Attribut *Führung*; wird er ausgewechselt, trägt der Nächste der Reihenfolge die Binde
- **Elfmeter** – nach *Elfmeter*; im Elfmeterschießen treten zuerst die Spieler deiner Reihenfolge an
- **Freistöße direkt** – nach *Freistöße* (Schuss aufs Tor)
- **Freistöße als Flanke** – nach *Flanken* (Hereingabe in den Strafraum; leer = die Schützen für direkte Freistöße)
- **Ecken von links** und **Ecken von rechts** – getrennt, nach *Ecken*; die Ecken wechseln zwischen links und rechts

Ein guter Schütze verbessert die jeweilige Situation – ein guter Elfmeterschütze erhöht die Verwandlungschance, ein guter Eckenschütze die Qualität der Hereingabe. Der **Kapitän** trägt die Binde (Kennzeichen K) und gibt im Textmodus den Zurufen Gewicht: Je besser seine Führungsqualität, desto stärker wirkt ein Zuruf.`,
  },
  {
    id: 'match',
    category: 'match',
    title: 'Nächstes Spiel, Textmodus und Simulation',
    keywords: ['match', 'text', 'textmodus', 'live', 'kommentar', 'simulieren', 'schnell', 'wechsel', 'zuruf', 'halbzeit', 'ansprache', 'spannung', 'statistik', 'xg', 'nächstes spiel', 'vorschau', 'wetter', 'zuschauer', 'distanz', 'stadt', 'aufwärmen', 'co-trainer', 'schiedsrichter', 'formation', 'chancen-meter', 'chancen-spielfeld', 'wechsel-bildschirm'],
    body: `## Vor dem Anpfiff: „Nächstes Spiel“
Erreicht der Vorlauf einen Tag mit einem Spiel deines Vereins (Liga, Pokal, Europapokal), hält er an und zeigt die Vorschau **Nächstes Spiel**:
- **Bühne:** beide Wappen, Tabellenplätze, Stadion und Datum.
- **Schnelle Aufstellung:** deine Aufstellung übernehmen, den Co-Trainer die beste Elf nach Eignung aufstellen lassen (Taktik bleibt) oder zur Aufstellung wechseln.
- **Fakten:** Mannschaftsstärke der voraussichtlichen Elf (mit Rang in deiner Liga), Saison bisher (S-U-N, Punkte), Form der letzten fünf Pflichtspiele (aus allen Wettbewerben – Liga, Pokal, Europapokal, bei Auslandsvereinen ihre Liga; dieselbe Form wie im Vereinsprofil und in der Zentrale) und das Hinspiel – im Europapokal-Rückspiel mit Hinspielergebnis und Auswärtstorregel.
- **Historische Daten:** direkter Vergleich der letzten zehn Saisons (Ligaspiele; im Pokal mit Pokalspielen, im Europapokal die Europapokalspiele), H = im Stadion des heutigen Heimvereins, A = beim heutigen Gast.
- **Über die Stadt:** oben ein Bild der Stadt des Gegners mit einem kurzen Text.
- **Anreise:** Karte mit beiden Orten, die Luftlinie steht im Kopf der Karte. Liegen die Orte im selben Land weit auseinander, zeigt die Karte einen Europa-Ausschnitt.
- **Zuschauer:** Kapazität und erwartete Zuschauer – gleiche Rechnung wie am Spieltag (Nachfrage, Gegner, Derby, Monat, Wetter), nur ohne Zufall.
- **Wetter:** Die Vorhersage ist genau das Wetter, mit dem die Match-Engine das Spiel austrägt. Regen und Schnee bringen mehr Fehler im Aufbau und gefährlichere Fernschüsse und halten Zuschauer von offenen Plätzen fern, Hitze kostet schneller Kraft.

Unten rechts wählst du die Spielart:
- **Simulieren:** Das Spiel wird sofort berechnet, danach öffnet sich der Spielbericht – ebenso nach einem Spiel im Textmodus, sobald du ihn schließt (dort mit allen gezeigten Tickerzeilen). Unter Einstellungen › Fenster & Shows › Spielbericht nach dem Spiel wählst du **Immer**, **Nur Pokale** (Pokal und Europapokal) oder **Nie** – der Bericht bleibt dann unter Aufstellung › Spielplan abrufbar. Eine Spielbericht-Nachricht im Newscenter gibt es nicht.
- **Textmodus:** Eine eigene Oberfläche ohne Menü. Du verfolgst das Spiel live und greifst ein.

Hervorgehoben ist die zuletzt gewählte Art. Schließt du die Vorschau (Esc), öffnet der Knopf **Nächstes Spiel** oben rechts sie wieder. Mit **Diesen Bildschirm nicht wieder anzeigen** (auch unter Einstellungen umschaltbar) erscheinen stattdessen direkt oben rechts die zwei Knöpfe *Schnell simulieren* und *Textmodus*.

Beide Wege nutzen **dieselbe Match-Engine** und verbuchen alles identisch (Ergebnis, Statistik, Noten, Spielliste, Verletzungen, Karten).

## Der Spielbericht
Nach dem Simulieren sieht der Spielbericht aus wie das Ende eines Spiels im Textmodus: oben Wappen, Leiste mit **Landesflagge**, Verein und Tabellenplatz, das Ergebnis mit Halbzeitstand, Trainer, Mannschaftsstärke und Torschützen beider Teams, der **Spieler des Spiels** und die Zeitleiste 0–90 mit Druckphasen, Toren, Karten und Wechseln. Darunter steht der **vollständige Spielticker** mit Kommentar zu jeder Szene – Reiter **Alles**, **Highlights**, **Tore**, **Wechsel**, **Karten** wie im Textmodus –, rechts **Statistik**, **Aufstellungen** mit Noten und **Einzelwerte**. Auch ein im Textmodus verfolgtes Spiel lässt sich so später noch einmal nachlesen.
Den vollen Ticker behält der Spielstand für die **letzten zehn eigenen Spiele** (Liga, Pokal, Europapokal, Gipfelpokal); ältere Spiele, Spiele anderer Vereine und Spiele aus älteren Spielständen zeigen den kompakten Bericht mit Spielverlauf, Statistik und Aufstellungen – ebenfalls mit Flaggen vor den Vereinsnamen.

## Der Textmodus
- **Kopf:** beide Wappen, Leiste „(Platz) Heim – Gast (Platz)“ mit Ergebnis und darunter dem Halbzeitstand, Trainer und **Mannschaftsstärke** beider Teams, die Spieluhr als Kreis.
- **Chancen-Spielfeld:** Unter der Uhr zeigt ein kleines Spielfeld (schräg von der Tribüne gesehen), wer gerade angreift und wie gefährlich es wird. Die Heimmannschaft spielt nach rechts, die Gastmannschaft nach links. Jede Angriffshälfte hat drei Zonen, die sich Richtung Tor nacheinander füllen: Grün (Aufbau), Gelb (gefährlich), Rot im Strafraum (Großchance, das Tor leuchtet mit). Je weiter es zum Tor ausschlägt, desto größer die Chance. Danach leert sich das Feld wieder.
- **Zeitleiste 0–90** (bzw. 120): Tore, Karten, Wechsel und Verletzungen beider Teams in eigenen Spuren (oben Heim, unten Gast, darunter die Minuten), Druckphasen als feine Balken und der Ball als Fortschritt. Liegen mehrere Ereignisse dicht beieinander, rücken die Symbole nebeneinander statt sich zu überdecken.
- **Ereignisliste:** Tabelle Min. | Erg. | Symbol | Wappen | Ereignis, neueste oben. Jede Szene ist ein Block – Aufbau, Verlauf und Abschluss stehen untereinander. Spielernamen erscheinen mit Position, deine in deiner Vereinsfarbe, die des Gegners hellblau; ein Klick öffnet das Spielerprofil. Tore stehen fett mit „1:0 Name (n. Tor in dieser Saison)“. Reiter filtern: **Alles, Highlights, Tore, Wechsel, Karten**.
- **Angriffsstufen:** Jede Szene ist als kleine Leiter gegliedert – **Aufbau** (grüner Punkt), **Gefahr** (gelb) und **Chance** (rot), verbunden durch eine feine Linie. Je Stufe stehen ein bis drei kurze Zeilen, so siehst du auf einen Blick, wie weit ein Angriff gekommen ist. Dieselbe Leiter zeigt auch der Spielbericht.
- **Bedienung unten:** links groß **Pause** und die drei Tempostufen **Normal**, **Schnell** und **Rasant** (ein, zwei oder drei Pfeile); eine Tempostufe setzt ein angehaltenes Spiel fort. Rechts daneben **Anweisungen**, **Aufstellung**, **Taktik** und **Einstellungen**. Leertaste = Pause/Weiter, **Ende**-Taste = bis zur Halbzeit bzw. zum Abpfiff vorspulen.
- **Spannungsmoment:** Bei Großchancen, Elfmetern und direkten Freistößen flimmert im Block zuerst unleserlicher Text, der sich erst dann zu **TOR!**, **GEHALTEN!**, **DANEBEN!** oder **LATTE!** auflöst.
- **Schiedsrichter** (unter der Statistik): Name, Linie und Stimmung – abgeleitet aus Fouls und Karten dieses Spiels. Er hat keinen eigenen Einfluss, die Kartenhärte folgt der Epoche.
- **Rechts im Raster 2 × 2:** oben links die Aufstellung mit Reitern, oben rechts die Box **Seitenlinie** mit allen Zurufen (Regeln im Artikel *Seitenlinie: Zurufe, Ansprache, Gespräche, Aufwärmen*), unten links die Reiter **Tabelle live** und **Konferenz**, unten rechts die **Statistik** (nur Werte, die es in der Epoche schon gab) mit dem Schiedsrichter darunter. Die **Tabelle live** zeigt alle Plätze mit den aktuellen Spielständen – in der Liga, in der **Ligaphase** oder **Gruppe** eines Pokals die passende Tabelle, bei K.-o.-Spielen ein Hinweis. Die **Konferenz** zeigt die anderen Spiele desselben Spieltags (in der Liga alle Spiele zur selben Anstoßzeit, in Ligaphase oder Gruppe die übrigen Spiele dieses Spieltags) mit Wappen, eigener Spielminute (bei gleicher Anstoßzeit höchstens eine Minute auseinander) und Live-Stand; ein frisches Tor leuchtet kurz auf, darunter steht das letzte Tor. Die Tabelle live rechnet alle diese Spiele mit ein.
- **Reiter der Aufstellungs-Box:** **Team** (deine Aufstellung mit Live-Note, Stärke, Energie, Fitness, Karten/Verletzung; Bank mit Aufwärmen, ausgewechselte Spieler rot; auch hier lässt sich **ziehen**: Bankspieler auf einen Feldspieler = sofortiger Wechsel, Feldspieler auf Feldspieler = Positionstausch – gilt ohne Bestätigen, Escape bricht ab), **Taktik** (Ausrichtung), **Gegner** und **Tabelle** (ganze Tabelle vor dem Anpfiff).

## Wechsel und Taktik: der Wechsel-Bildschirm
Wechsel, Umstellungen und Ansprachen laufen über einen eigenen Bildschirm. Er öffnet sich über **Wechsel / Taktik** (oben rechts) bzw. die Knöpfe **Aufstellung, Taktik, Anweisungen**, zur **Halbzeit** und wenn eine Option das Spiel anhält. Das Spiel steht so lange still; alles ist ein Entwurf und gilt erst mit **Bestätigen** (Abbrechen verwirft ihn).
- **Aufstellung:** links die Spielerliste (Startelf und Bank mit Note, Stärke auf der Position, Fitness, Energie, Form, Moral und Potenzial-Einschätzung der Scouts), rechts das **Spielsystem** mit Formationswahl und dem Feld mit Gesichtern und „Position | Stärke“, die Bank daneben. Wechseln oder Positionen tauschen: zwei Spieler nacheinander anklicken (Liste oder Feld, auf dem Feld auch am Kopf) oder per **Ziehen & Ablegen** – zwischen Liste, Feld und Bank in jeder Richtung (Escape bricht ab). Ein Bankspieler auf einem Platz bedeutet eine Einwechslung; umgekehrt kommt ein Feldspieler nur per Wechsel auf die Bank – zieh ihn direkt auf den Bankspieler, der für ihn kommt (grün „rein“, der Ausgewechselte rot „raus“). Eine neue Formation verteilt deine Elf nach Eignung auf die Positionen. **Mannschaftsstärke** und **verbleibende Wechsel** rechnen sofort mit. Wechsel je nach Epoche: **2** (bis 1994), **3** (ab 1995), **5** (ab 2020).
- **Taktik öffnen:** dieselben Wahl-Boxen wie auf der Taktik-Seite, **nur für dieses Spiel** – deine gespeicherte Taktik bleibt unverändert. Reiter **Mannschaft**: Ausrichtung, Einsatz, Aufbau, Tempo, Breite, Pressing, Abwehrlinie und der **Gegenspieler im Fokus** (aus den Gegnern auf dem Platz). Reiter **Einzelne Spieler**: Spieler wählen, dann Rolle und Einzelanweisungen.
- **Kabinenansprache** (nur in der Pause, eigener Schritt nach „Aufstellung & Taktik“): an die ganze Mannschaft (Mut machen, ruhig analysieren, Kabinenpredigt, loben, Druck rausnehmen), an Abwehr, Mittelfeld oder Angriff (Band auf dem Feld anklicken) und an einzelne Spieler – die Botschaften sind große Knöpfe zum Drücken. Nach „Ansprache halten“ zeigt dieselbe Seite die Körpersprache der Spieler und die Stimmung in der Kabine, ohne Zahlen. Lob hilft bei Führung, Mut und Predigt bei Rückstand; falscher Ton kann schaden. Die Wirkung in Prozent steht im Artikel *Seitenlinie*.
- **Spielergespräche:** ein kurzes Wort an einzelne Spieler, einmal je Halbzeit. **Loben** stärkt Spieler, die gut spielen; **Mehr fordern** weckt schwache, kränkt aber starke; **Beruhigen** hilft Verwarnten und Nervösen; **Mut machen** hilft Verunsicherten. Die Wirkung ist klein (rund ±1–2 % Tagesleistung).

## Aufwärmen
Ersatzspieler machen sich vor jeder Einwechslung von selbst warm; der Ticker meldet es. Mit **Automatischen Auswechslungen** schickt der Co-Trainer einen Ersatz schon ein paar Minuten vorher an die Linie. Auf Energie oder Leistung wirkt das Aufwärmen nicht.

## Optionen (Knopf „Einstellungen“)
- **Automatische Auswechslungen:** Dein Co-Trainer wärmt bei nachlassender Energie einen Ersatz auf (unter Energie 65, ausgewechselt wird unter 55) und wechselt Erschöpfte und Verletzte selbst aus; den letzten Wechsel hebt er bis zur Schlussphase auf. Ausrichtung und Taktik bleiben deine Sache.
- Ohne Co-Trainer **humpelt ein Verletzter weiter**, bis du ihn auswechselst – das Spiel hält dann immer an. Hast du keinen Wechsel mehr, muss er raus und deine Elf spielt in Unterzahl.
- **Zur Halbzeit anhalten**, **Bei Auswechslungen anhalten** (Verletzung, Platzverweis, ein Spieler am Ende seiner Kräfte, Wechsel des Co-Trainers), **Zur Schlussphase anhalten** (75. Minute), **Bei Rückstand anhalten**, **Spannungsmomente** und die **Schnelligkeit** (Langsam, Normal, Schnell, Rasant). Die Schnelligkeit lässt sich auch direkt unten rechts über die **Tempo-Knöpfe** (ein bis vier Dreiecke) neben Pause und Vorspulen wählen. Alles wird gespeichert und gilt auch beim nächsten Spiel.
- **Pause** (runder Knopf unten rechts oder Leertaste) und **Vorspulen** bis zur Pause bzw. zum Ende – angehalten wird trotzdem, wenn eine Option greift.
- **Warum angehalten?** Neben den Reitern des Wechsel-Bildschirms steht der Grund mit Farbscheibe: **Verletzung** dunkelrot (Kreuz, Spieler kann kaum weiter) bzw. rot (Arztkoffer), **Platzverweis** anthrazit mit roter Karte, **Co-Trainer wechselt** blau, **Rückstand** orange, **Schlussphase** dunkelblau mit Sanduhr, **Halbzeit** grau mit Pfeife. Tore halten das Spiel nicht an.

## Statistik passend zur Zeit
Angezeigt wird nur, was es damals schon gab: Schüsse, Ecken, Fouls, Karten und Abseits immer; **Schüsse aufs Tor** ab 1985, **Ballbesitz** ab 1992, **Zweikampfquote** ab 1998, **Pässe, Passquote und Laufleistung** ab 2003, **Großchancen** ab 2013, **xGoals** (Expected Goals) ab 2020 (Saison 2020/21). Auch der Kommentar verändert sich: Libero und Bananenflanke in den Siebzigern, Gegenpressing und Halbräume heute, Videobeweis ab 2017.

## Abwechslung im Text
Der Kommentar wird aus einer Grammatik mit vielen ineinander verschachtelten Bausteinen gebaut (\`data/ticker/\`). Ein Gedächtnis verhindert, dass dieselbe Formulierung kurz hintereinander auftaucht; Wetter, Derby, Pokal, Spielstand und Epoche verändern die Wortwahl. Hinweise auf einen Regelwechsel (Rückpassregel, Bosman-Urteil, Auswärtstore …) erscheinen nur in den ersten rund zehn Jahren danach als Neuigkeit – später ist die Regel selbstverständlich und wird nicht mehr erwähnt bzw. neutral beschrieben.`,
  },
  PLAYER_INSTR_WIKI,
  OPP_FOCUS_WIKI,
  SIDELINE_WIKI,
  ACHIEVEMENTS_WIKI,
  PRESSCONF_WIKI,
  FAMILIES_WIKI,
  MUSEUM_WIKI,
  GENERATIONS_WIKI,
  {
    id: 'match-engine',
    category: 'match',
    title: 'So rechnet die Match-Engine',
    keywords: ['engine', 'simulation', 'stärke', 'position', 'eignung', 'heimvorteil', 'tore', 'xg', 'chance', 'note', 'energie', 'kraft', 'frische', 'epoche', 'attribute', 'schnelligkeit', 'antritt', 'teamwork', 'laufbereitschaft', 'konzentration', 'führung', 'abschlag', 'fangsicherheit', 'kommandos'],
    body: `## Spielerstärke im Spiel
Jeder Spieler bringt seine **Positionsstärke** auf der Position mit, auf der er tatsächlich spielt, dazu die **Tagesform** aus Form, Moral, Fitness und Frische. Während des Spiels sinkt die **Energie** (Batterie-Symbol): Sie startet je nach Frische bei 90–100 und fällt alle fünf Minuten – schneller bei geringer **Ausdauer**, hohem Pressing/Tempo/Einsatz, laufintensiven Rollen, Hitze und in der Verlängerung; in der Pause kommen 6 Punkte zurück. Nach 90 Minuten bleiben Feldspielern bei normaler Taktik mit geringer Ausdauer (unter 60) etwa 45–48, mit mittlerer (60–74) etwa 53–55, mit guter (ab 75) etwa 60–62, bei hoher Intensität rund 10 Punkte weniger (Untergrenze 20); der **Torwart** verliert deutlich weniger (meist 84–85). Deshalb lohnen sich Wechsel ab etwa der 60. Minute.

## Ab welcher Energie spielt ein Spieler schlechter?
Bis Energie **80** gibt es keinen Verlust, darunter wird es immer steiler (dazwischen linear). Technik leidet weniger als Laufen und Zweikampf:

| Energie | Duelle, Pässe, Tempo | Mannschaftsstärke | Abschluss | Torwart | Verletzungsrisiko |
|---|---|---|---|---|---|
| 80–100 | 0 % | 0 % | 0 % | 0 % | ×1 |
| 75 | −1,1 % | −1,2 % | −0,9 % | −0,6 % | ×1 |
| 70 | −2,2 % | −2,4 % | −1,8 % | −1,2 % | ×1 |
| 65 | −3,6 % | −4,0 % | −3,0 % | −2,0 % | ×1,08 |
| 60 | −5,0 % | −5,6 % | −4,2 % | −2,8 % | ×1,15 |
| 55 | −6,7 % | −7,4 % | −5,6 % | −3,7 % | ×1,25 |
| 50 | −8,3 % | −9,2 % | −6,9 % | −4,6 % | ×1,35 |
| 45 | −9,9 % | −11,0 % | −8,3 % | −5,5 % | ×1,48 |
| 40 | −11,5 % | −12,8 % | −9,6 % | −6,4 % | ×1,6 |
| 30 | −14,8 % | −16,4 % | −12,3 % | −8,2 % | ×1,9 |
| 20 | −18 % | −20 % | −15 % | −10 % | ×2,2 |

Laufbereitschaft folgt der Spalte „Duelle“, die Konzentration der Abwehr sinkt höchstens um 9 % (bei 50 ≈ −4 %). Das Verletzungsrisiko im Spiel gilt zusätzlich zur **Frische vor dem Anpfiff** (≥ 90 ×1, 80 ×1,1, 70 ×1,2, 60 ×1,35, ≤ 50 ×1,5) und zur Verletzungsanfälligkeit. Co-Trainer und KI wärmen unter 65 einen Ersatz auf und wechseln unter 55 aus – dort kostet ein Spieler schon rund 7 % je Duell. Code: \`engine/match/fatigue.ts\`.

## Jede Aktion ist ein Duell
Ein Angriff besteht aus mehreren Schritten, und jeder Schritt wird zwischen **zwei konkreten Spielern** mit den passenden Attributen entschieden:
- **Pass:** Passspiel, Technik, Übersicht, Entscheidungen gegen Spielgespür, Stellungsspiel, Konzentration des Verteidigers.
- **Zweikampf / Dribbling:** Dribbling, Beweglichkeit (Haken), Balance (bleibt nach Kontakt auf den Beinen), Antritt, Ballannahme, Kreativität gegen Tackling, Stärke, Aggressivität, Antritt, Manndeckung, Stellungsspiel.
- **Draufgehen oder stellen:** Vor jedem Zweikampf entscheidet der Verteidiger, ob er in den Zweikampf geht oder nebenher läuft und den Gegner stellt. Draufgehen zählt sein **Tackling** – gewinnt er, ist der Ball weg, verliert er, ist er ausgespielt und foult öfter. Stellen zählt **Stellungsspiel**, **Konzentration**, **Deckung**, Beweglichkeit und Tempo – der Angreifer kommt öfter vorbei, aber nur in eine schlechtere Lage. **Aggressive** Spieler gehen eher drauf, kluge (**Entscheidungen**) wählen die Haltung, die zu ihnen passt: gegen schnellere Gegner, am Strafraum und mit Gelber Karte eher stellen.
- **Selbst schießen oder ablegen:** Wer sich am Strafraum durchgesetzt hat, schießt meist selbst – steht ein Mitspieler mit besserem Abschluss frei, legt ein kluger Spieler (**Entscheidungen**) auch quer, wenn sein **Passspiel** den Ball sicher hinbringt. **Ehrgeiz** und **Flair** machen eigensinnig, **Teamwork** mannschaftsdienlich.
- **Körper und Luft:** Im Zweikampf zählt auch der Körper: **Kraft**, **Balance** und **Aggressivität** des Angreifers gegen die des Verteidigers. Wer aggressiv draufgeht, bringt mehr Wucht in den Zweikampf, foult aber öfter. In der Luft entscheiden **Sprungkraft**, **Kopfball**, Kraft und Größe deutlicher als am Boden. Eine zweikampfstarke, kopfballstarke Elf gewinnt mehr Duelle und hat dadurch mehr vom Spiel. Allein vor dem Torwart hilft **Nervenstärke** spürbar.
- **Flanke:** Erst muss der Außenspieler gegen seinen Gegenspieler zur Flanke kommen, dann zählt sein Wert **Flanken**. Hohe Bälle: **Kopfballduell** (Kopfball, Sprungkraft, Kraft, **Körpergröße**), der Torwart kann mit **Hohe Bälle** abfangen. Flache Bälle: Duell um den Ball im Rückraum.
- **Steilpass & Konter:** Pass in die Tiefe, dann das **Timing** des Läufers gegen die Abseitslinie, danach das **Laufduell** (Schnelligkeit, Antritt gegen Tempo und Stellungsspiel des Verteidigers).
- **Langer Ball:** Weiter Pass, Kopfballduell des Zielspielers, Ablage auf den zweiten Mann.
- **Abschluss:** Abschluss, Schusskraft, Ruhe, Technik (Distanzschuss: Fernschuss; Kopfball: Kopfball) gegen den Torwart in genau dieser Situation – Reflexe und Stellungsspiel, **Eins gegen eins** bei Großchancen, Strafraumbeherrschung bei Kopfbällen. Ein starker Schütze (85 statt 60) verwandelt rund 20 % mehr Chancen, ein starker Torwart lässt entsprechend weniger durch. Verteidiger können Schüsse blocken.
- **Standards:** Der Eckenschütze (Wert **Ecken**) bzw. Freistoßschütze bestimmt die Qualität der Hereingabe; bei Ecken rücken die Innenverteidiger mit auf. Direkte Freistöße und Elfmeter: Schütze gegen Torwart.
- **Fouls & Karten:** Ein geschlagener Verteidiger foult umso eher, je aggressiver und schlechter im Tackling er ist und je härter die Taktik. Auch wer ein Dribbling eigentlich stoppt, trifft manchmal den Mann statt den Ball – ein **misslungenes Tackling** ist ebenfalls ein Foul, im Strafraum ein Elfmeter; Karten hängen an Aggressivität und Disziplin (Ruhe, Konzentration) – **Erfahrung** hilft in hitzigen Phasen.
- **Erfahrung:** spiegelt die Laufbahn und sinkt nie. Sie wächst mit jedem Pflichtspiel (je Einsatzminuten; je wichtiger der Wettbewerb, desto mehr: Pokal und Gipfelpokal etwas, **Europapokal, Relegation, Transatlantik-Pokal/Klub-Weltturnier deutlich mehr**; Spieler bis 21 schneller, ab 32 etwas langsamer, je erfahrener, desto langsamer), mit **Länderspielen** (WM/EM-Spiele zählen mehr) und mit **Titeln** (Meisterschaft und Europapokalsieg am meisten, Stammspieler mehr als Ergänzungsspieler). **Vielfalt zählt:** Der erste Einsatz in einem neuen Wettbewerb (Pokal, Europapokal, Länderspiel, WM/EM, Relegation, Gipfelpokal, Transatlantik-Pokal) gibt einen einmaligen Schub, und wer schon in vielen verschiedenen Wettbewerben gespielt hat, nimmt aus jedem Spiel etwas mehr mit. Ein Stammspieler mit vielen Spielen kommt etwa mit 30–33 auf 90, Nationalspieler mit Europapokal und Turnieren schon mit 28–30, Reservisten fast nie. Im Profil (Reiter Allgemein) steht, woher die Erfahrung dieser Saison kommt, im Bewertungsprotokoll der Fortschritt seit der letzten Bewertung. Erfahrene Spieler schwanken weniger in der Tagesform (**Konstanz**) und spielen in wichtigen Spielen (Derby, Pokal, Europapokal, enge Schlussphase) etwas stärker – bis etwa 1,5 %, unerfahrene entsprechend schwächer.

Ein Duell 60 gegen 85 gewinnt der Bessere in gut zwei von drei Fällen – deutlich, aber mit Zufall. Die Mannschaftsstärke (Angriff gegen Abwehr), der **Heimvorteil** und deine **Ausrichtung** verschieben alle Duelle ein wenig.

## Wer am Ball entscheidet
Den Angriffsweg (Kombination, Flanke, Steilpass, Dribbling, langer Ball) wählt der Spieler, der den Angriff aufbaut. Deine Taktik gibt die Richtung vor, er spielt aber zu den Stärken seiner Elf gegen diesen Gegner: Mit kopfballstarken Stürmern gegen eine kleine Abwehr wird öfter geflankt, mit guten Dribblern gegen langsame Verteidiger öfter gedribbelt. Wie gut er die passende Lösung erkennt, hängt an seinen **Entscheidungen**; den Steilpass sieht er nur mit guter **Übersicht**; **Flair** lockt ihn zu Dribbling und Steilpass, auch wenn es riskant ist. Eine Elf mit viel **Teamwork** hält sich enger an deine Vorgaben.
Passt keiner der Wege, lässt ein kluger Spieler den Ball lieber laufen, bis sich eine bessere Lösung findet – das gelingt nur mit sauberem **Passspiel**, sonst geht der Ball dabei verloren. Gegen Pressing zählt der Spieler am Ball: Mit guter **Ballannahme**, **Nervenstärke** und **Technik** behält er ihn, ein laufstarker, aggressiver und antrittsschneller Jäger des Gegners erobert ihn öfter.

### Favorit gegen Außenseiter
Ein Angriff besteht aus mehreren Duellen hintereinander, deshalb setzt sich die bessere Mannschaft klar durch – aber nicht grenzenlos:
- **Abschluss:** Ein starker Schütze trifft gegen einen schwachen Torwart öfter, aber nur moderat über dem xG (Spitzenschützen etwa 10–20 %).
- **Schongang:** Wer mit drei oder mehr Toren führt, nimmt Tempo raus und greift seltener an (je weiteres Tor 15 % weniger, höchstens 45 %).
- **Sahnetag des Außenseiters:** Ab etwa 15 Punkten Unterschied in der Mannschaftsstärke hat der Schwächere manchmal seinen Tag, und der Favorit unterschätzt ihn: Für dieses Spiel schrumpft der Unterschied fast ganz. Das passiert in rund jedem fünften Spiel bei 15 Punkten Unterschied, bei sehr großem Unterschied in etwa jedem zwölften. Du siehst es an der Mannschaftsstärke im Textmodus.
- Richtwerte (Mannschaftsstärke): 20 Punkte Unterschied – Favorit gewinnt etwa 83 %, verliert etwa 6 %, im Schnitt 3,4:0,8. 35 Punkte – etwa 98 % Siege, im Schnitt gut 5:0,4; ab und zu gelingt dem Außenseiter trotzdem die Pokalsensation.

### Was jedes Attribut im Spiel bewirkt
Kein Wert ist Dekoration. Neben den Duellen oben wirken die Attribute so:
- **Schnelligkeit & Antritt:** entscheiden jedes Laufduell bei Steilpässen und Kontern. Gegen eine **hoch stehende Abwehr** zählt fast nur noch das Tempo (und der Unterschied wirkt stärker), gegen eine tiefe Abwehr hilft dem Verteidiger sein **Stellungsspiel**. Schnelle Angreifer gegen eine langsame Abwehr kontern öfter, die Mannschaft sucht dann auch öfter den Steilpass, und ein schneller Flügelspieler lässt seinen Gegenspieler im Dribbling einfach stehen.
- **Ausdauer:** wie schnell die Energie sinkt; müde Spieler verlieren Duelle, und die **Laufbereitschaft** sinkt mit der Energie.
- **Laufbereitschaft (Mannschaft):** mehr Spieler gehen mit nach vorn, das Pressing erzwingt mehr Fehler, und nach einem Ballverlust eilen alle zurück – der Gegner kontert seltener.
- **Teamwork:** Kombinationen, Steil- und Konterpässe kommen öfter an (abgestimmte Laufwege); die Abseitsfalle schnappt nur bei einer eingespielten Kette zu.
- **Konzentration:** weniger Patzer im Aufbau – besonders in der Schlussphase, wenn unkonzentrierte Abwehrreihen nachlassen.
- **Ballannahme, Technik, Ruhe und Erfahrung** von Abwehr und Mittelfeld: Pressingresistenz – wer sie hat, verliert unter Druck seltener den Ball. Die **Ballannahme** des Empfängers hilft auch bei jedem Pass in den Strafraum und beim Mitnehmen im Lauf.
- **Aggressivität:** mehr Fouls und Karten, aber auch ein wuchtigeres Pressing – ein Abwägen.
- **Führung:** Ein Kapitän mit Führungsqualität hebt die Elf leicht an (bis etwa 3 %), nimmt ihr in heiklen Momenten den Druck und sorgt für weniger Fehler.
- **Übersicht:** der eine Pass, der eine Großchance öffnet. **Kreativität:** der Kreative sucht nach dem Dribbling öfter selbst den Abschluss.
- **Laufwege:** wer im richtigen Moment startet, schlägt die Abseitsfalle und läuft sich im Strafraum frei. **Spielgespür:** das Spiel lesen – Pässe abfangen, Abpraller erahnen.
- **Ablaufen (Torwart):** kommt bei Steilpässen früh heraus und verkürzt den Winkel im Eins gegen Eins.
- **Deckung:** Zuordnung im Strafraum bei Flanken und Ecken. **Kommandos des Torwarts:** die Abwehr steht bei hohen Bällen besser, es gibt weniger Fehler.
- **Fangsicherheit:** ein Torwart, der den Ball festhält, lässt kaum Nachschüsse zu. **Spieleröffnung:** schneller Abwurf/Abschlag nach Paraden und gefangenen Flanken leitet Konter ein; jeder fünfte lange Ball kommt direkt vom Torwart.
- **Freistöße/Ecken/Elfmeter, Schusskraft, Weitschuss:** Qualität der Standards und der Fernschüsse.

Alle diese Wirkungen sind auf typische Ligawerte ausgerichtet: Eine durchschnittliche Mannschaft spielt wie bisher, Stärken und Schwächen verschieben das Spiel. Der **Kommentar** erzählt, welches Attribut eine Szene entschieden hat („… läuft ihm einfach davon“, „steigt am höchsten“, „eiskalt“, „Glanzparade“).

### Verdeckte Werte
- **Konstanz:** Die Tagesleistung schwankt je Spiel – wenig konstante Spieler streuen stärker nach oben und unten, im Schnitt sind sie nicht schlechter.
- **Nervenstärke (wichtige Spiele) und Ruhe:** wirken unter Druck – Derby, Pokal, Europapokal, Verlängerung, Elfmeter und eine knappe Schlussphase – auf Abschluss und Torwart.

## Minute für Minute
- **Ballbesitz** folgt der Spielkontrolle; daneben laufen in jeder Minute Zweikämpfe und Luftduelle im Mittelfeld (rund 220 je Spiel).
- **Angriffe** entstehen je nach Ballbesitz, Tempo und Ausrichtung; den Weg wählt die Taktik (siehe *Taktik-Anweisungen*). Ein verlorenes Duell beendet den Angriff – und kann einen **Konter** auslösen.
- Dazu kommen Fehler im Aufbau, Verletzungen, Nachspielzeit, im Pokal Verlängerung und Elfmeterschießen. Die **KI-Trainer** wechseln und ändern bei Rückstand die Ausrichtung.

## Statistik
Gezählt wird jede Aktion: Schüsse und Schüsse aufs Tor, Pässe (angekommen), Zweikämpfe und Luftduelle (gewonnen), Flanken, Dribblings, Balleroberungen und Torvorlagen je Spieler. Der Spielbericht zeigt sie unter **Einzelwerte**, das Spielerprofil (Reiter Statistik) die Quoten der Saison – jeweils nur, was es in der Epoche schon gab.

## Epochen (Soll-Werte mit Quellen in \`data/matchStats.ts\`)
- **Torschnitt** (echte Erstliga-Daten): 3,4 Tore pro Spiel 1975–84, 2,9 von 1985 bis 2014, 3,05 in 2015–23, heute knapp 3,2; 0:0 in 5–8 % der Spiele, gut 55 % der Tore fallen nach der Pause.
- **Auslandsligen:** Sie rechnen schlanker nach Vereinsstärke, haben aber ihr eigenes Torniveau je Land und Jahrzehnt nach echten Zahlen: Italiens 1. Liga in den 70ern und 80ern rund 2,1 Tore pro Spiel (viele 0:0 und Remis), England und Spanien gut 2,5, die Niederlande über 3; seit den 90ern rücken die Ligen auf 2,5–3 Tore zusammen.
- **Torarten heute:** etwa 16 % Kopfballtore, ein Viertel nach Standards (Ecken ~10 %, Freistöße ~7 %, Elfmeter ~6 %), ~13–15 % nach Kontern, ~12 % aus der Distanz. In den Siebzigern mehr Flanken, Kopfbälle, lange Bälle und Fernschüsse, weniger Pressing und Konter, weniger Pässe (gut 70 % Passquote statt heute über 80 %).
- **Heimvorteil:** in den Siebzigern deutlich stärker (rund 57 % Heimsiege, die Gastgeber schießen 1,7-mal so viele Tore wie die Gäste), 1985–2004 knapp 50 %, 2005–2023 rund 45 %, zuletzt gut 40 %. Remis: 24 %, 1985–94 sogar 29 % (Zwei-Punkte-Regel – bei Gleichstand gehen beide in der Schlussphase weniger Risiko).
- **Fouls:** bis etwa 2010 35–40 je Spiel (damalige Zählweise), heute rund 21; Gelb je Foul entsprechend seltener.
- **Karten, Wechsel, Videobeweis:** Gelb-Rot ab 1991/92, Gelbsperre ab 1979/80; **Notbremse** (Foul als letzter Mann): bis 1989 keine feste Strafe, die Karte richtet sich nach der Härte, ab 1990 Rot – im Strafraum also Elfmeter **und** Rot („Doppelbestrafung“), ab 2016/17 im Strafraum meist nur noch Gelb, wenn der Verteidiger den Ball spielen wollte; 2 Wechsel bis 1994, 3 ab 1995/96, 5 ab 2020/21; Videobeweis ab 2017/18. Regeln gelten ab dem **Saisonstart (1. Juli)**.

## Noten (0–10)
Jeder Spieler startet mit **5,0** und bekommt eine Note von **0 bis 10** (eine Nachkommastelle; **höher ist besser**, 10 = Weltklasse-Spiel, 5 = Durchschnitt, 0 = Totalausfall). Die Note ist ein laufendes Leistungskonto, das im Textmodus live mitläuft – auch wenn gerade niemand über den Spieler schreibt:
- **Szenen:** Tore, Vorlagen, Schlüsselpässe, Paraden, gehaltene Elfmeter, vergebene Großchancen, Fehler vor Gegentoren, Karten, Eigentore.
- **Stille Arbeit:** gewonnene und verlorene Zweikämpfe und Luftduelle, Ballgewinne und Blocks, Dribblings, Flanken, Pässe gegen die übliche Passquote der Zeit, Schüsse aufs und neben das Tor. Beim **Torwart** zusätzlich abgefangene Flanken und **verhinderte Tore**: Für jeden Schuss auf sein Tor zählt, wie viel wahrscheinlicher der Torwart auf der anderen Seite ihn hätte passieren lassen – ein starker Torwart sammelt so auch an ruhigen Tagen Punkte, ein schwacher verliert sie.
- **Mannschaft** (anteilig nach Einsatzzeit): Spielstand, Torchancen für und gegen je Mannschaftsteil (Stürmer profitieren von eigenen, Abwehr und Torwart leiden unter gegnerischen Chancen), Gegentore und Spiele zu null für Torwart und Abwehr; Angreifer verlieren etwas, wenn ihre Mannschaft gar nicht trifft (das Gegenstück zum Zu-null der Abwehr).
- **Gleiche Chancen auf jeder Position:** Ein Ausgleich je Position sorgt dafür, dass gleich starke Spieler im Mittel dieselbe Note bekommen und gleich oft sehr gute oder sehr schlechte Noten – ob Torwart, Innenverteidiger, Sechser oder Mittelstürmer. Tore und Vorlagen zählen weiter, aber Torhüter und Verteidiger haben eigene Wege zu Topnoten (Paraden, verhinderte Tore, Zweikämpfe, zu null).
- **Tagesform:** dieselbe Konstanz, die auch seine Zweikämpfe trägt, dazu ein kleiner Rest unsichtbarer Arbeit (Laufwege, Stellungsspiel) je Viertelstunde.

Das Konto läuft über eine sanfte Kurve auf 0–10: in der Mitte zählt jede Aktion fast voll, zu den Rändern hin immer weniger. So liegen die meisten Noten zwischen 3,5 und 7, ein Tor bringt im Schnitt gut eine Note, ein Dreierpack fast 9 – **10 und 0 gibt es nur in absoluten Ausnahmespielen**. Kurzeinsätze bleiben nahe 5. Spieler des Spiels ist die beste Note. Die Note trägt Form, Kabine, Kaderstatus, Saisonversprechen und Auszeichnungen. Alte Spielstände werden beim Laden umgerechnet (Schulnote 1,0 → 9,0, 3,5 → 5,0, 6,0 → 1,0). Messung: \`node scripts/run-ts.mjs tests/gradeBench.ts\`, Vergleich der Positionen \`node scripts/run-ts.mjs tests/gradeFairBench.ts\`.

## Kalibrierung
\`node scripts/matchbench.mjs\` simuliert tausende Spiele je Epoche und vergleicht Ist mit Soll; \`MODE=attrs\` misst Attribute 60 gegen 85, \`MODE=tactics\` die Taktik-Wirkung.`,
  },
  {
    id: 'cpu-ai',
    category: 'match',
    title: 'CPU-Aufstellung & Gegner-KI',
    keywords: ['cpu', 'ki', 'gegner', 'aufstellung', 'ai', 'formation'],
    body: `## CPU-Aufstellung & Gegner-KI
Nicht nur du stellst auf – **alle 17 anderen Vereine** bekommen eine sinnvolle Aufstellung und Taktik (\`engine/lineupAI.ts\`).

### So denkt die CPU
1. **Formationswahl:** Für jede der neun Formationen wird durchgerechnet, wie gut der Kader sie besetzen kann (Summe der Eignungen). Dazu kommen die Vorlieben des **Vereinstrainers** (Lieblingsformation, Stil) und der Zeitgeist: Libero-Systeme bekommen bis Mitte der 80er einen Bonus, ab den späten 90ern einen deutlichen Abschlag (siehe **Trainer der KI-Vereine**). Neu gewählt wird beim Trainerwechsel, zum Saisonstart und nach jedem Transferfenster.
2. **Besetzung** (\`assignToFormation\`): Alle (Slot, Spieler)-Paare werden nach Eignung sortiert und greedy vergeben – der beste passende Spieler bekommt zuerst seinen Platz.
3. **Standardschützen & Kapitän:** automatisch nach den passenden Attributen (Elfmeter, Freistöße, Ecken, Führung).
4. **Taktik-Werte:** folgen dem Stil des Trainers (offensiv, ausgewogen, defensiv, Konter) mit kleiner persönlicher Note – jeder Klub hat so den „Charakter" seines Trainers, und ein Trainerwechsel ändert ihn.

Weil jede CPU-Aufstellung dieselbe Eignungs- und Taktik-Logik nutzt wie deine, wirken sich Kaderqualität und Positionsbesetzung des Gegners real auf die Simulation aus. Ein Verein mit schlecht besetzten Positionen spielt spürbar schwächer.`,
  },
  {
    id: 'ai-coaches',
    category: 'ai',
    title: 'Trainer der KI-Vereine',
    keywords: ['trainer', 'ki', 'coach', 'stil', 'philosophie', 'formation', 'libero', 'gegner'],
    body: `## Trainer der KI-Vereine
Jeder andere Verein deiner Liga hat einen **Trainer** mit Namen, Alter, Herkunft, Ansehen (0–100) und zwei Eigenschaften (\`engine/aiManager.ts\`, \`game/coachCarousel.ts\`). Dort entscheidet der Vorstand über den Trainer: Steigt der Druck zu weit, wird er entlassen und ein Nachfolger kommt aus dem Trainerpool (Trainerkarussell).

Bei deinem Verein bist du der **Manager**: Den Cheftrainer stellst du selbst ein (Training › Trainerteam) und entlässt ihn auch. Der Vorstand kann dir einen Trainerwechsel nur nahelegen – siehe „Deine Managerkarriere“.

Im Vereinsprofil (Reiter Übersicht) zeigt die Trainer-Kachel Stil, Philosophie, Amtszeit, die **Ligabilanz** der Amtszeit (Siege-Remis-Niederlagen und Punkte je Spiel nach 3-Punkte-Wertung) und die Vorgänger mit ihrer Bilanz. Bei deinem Verein zeigt sie dich als Manager und deinen Cheftrainer; Vorgänger sind deine früheren Cheftrainer.

### Stil → Taktik
- **Offensiv:** Angriffsausrichtung, mehr Pressing und Tempo, höhere Linie.
- **Ausgewogen:** alles in der Mitte.
- **Defensiv:** tiefe Linie, weniger Tempo, Absicherung.
- **Konterfußball:** tief stehen, schnell umschalten (Konter-Bonus der Engine).

Jeder Trainer hat eine **Lieblingsformation**, die zu Stil und Epoche passt (Libero in den 70ern/80ern, Dreierkette und 4-4-2 in den 90ern, 4-2-3-1 ab 2000). Gewählt wird trotzdem nur, was der Kader besetzen kann. Die Stilverteilung ändert sich mit der Zeit: früher mehr Vorsicht, später mehr Pressing und Umschaltspiel.

### Philosophie → Kaderplanung
- **Jugend:** zieht Talente früh hoch, kauft eher junge Spieler, bekommt weniger Transferbudget.
- **Einkauf:** kauft lieber fertige Spieler, bekommt mehr Budget.
- **Ausgewogen:** je nach Lage.

### Herkunft
Überwiegend einheimische Trainer; ausländische kamen anfangs vor allem aus Österreich, Jugoslawien, Ungarn und den Niederlanden, später aus ganz Europa. Große Vereine holen bekanntere Trainer.

### Neuer Trainer
Ein neuer Trainer bringt seine Taktik mit und sorgt kurz für bessere Stimmung (Moral +1 Stufe) – der bekannte „Trainereffekt".`,
  },
  {
    id: 'ai-carousel',
    category: 'ai',
    title: 'Vorstandsdruck & Trainerkarussell',
    keywords: ['entlassung', 'trainer', 'druck', 'vorstand', 'karussell', 'ruhestand', 'abgeworben'],
    body: `## Vorstandsdruck & Trainerkarussell
### Erwartung
Vor jedem Urteil schätzt der Vorstand, wo der Verein stehen müsste: zu 60 % nach der Stärke der besten Elf, zu 40 % nach dem Ruf.

### Druck (0–100)
Jeden Montag ab dem 4. Spieltag bewegt sich der Druck auf einen Zielwert zu:
- Platz schlechter als erwartet erhöht ihn deutlich, besser senkt ihn.
- Die Form der letzten fünf Spiele zählt mit.
- Abstiegsplätze (+20) und die Plätze davor (+10) machen nervös.
- Bekannte Trainer genießen etwas mehr Geduld.

### Entlassung während der Saison
Ab Druck 63 (September bis April, frühestens 70 Tage nach Amtsantritt) wird es gefährlich – je höher, desto wahrscheinlicher. Nach etwa zehn Entlassungen in einer Saison wird die Liga zurückhaltender. Üblich sind wie in der echten 1. Liga **etwa fünf bis zehn Entlassungen pro Saison** (1963–2017 im Schnitt 7,5). Jede Entlassung meldet die Sportredaktion in deinen Nachrichten, samt Nachfolger.

### Zum Saisonende
- **Ansehen** steigt oder fällt mit dem Abschneiden gegenüber der Erwartung (Meister +6).
- **Ruhestand** ab 65 möglich, mit 70 sicher.
- **Entlassung**, wenn das Ziel klar verfehlt wurde.
- **Vertragsende** nach einigen Jahren.
- **Abgeworben:** Ein großer Verein ohne Trainer holt sich gern den Trainer eines kleineren Vereins, der klar über den Erwartungen lag.

Die Sportredaktion fasst das Karussell in einer Nachricht zusammen.

### Arbeitslose Trainer
Entlassene Trainer und solche ohne neuen Vertrag bleiben im **Trainerpool** und können später woanders wieder anfangen – nur nicht sofort bei dem Verein, der sie gerade entlassen hat. Mit 70 hören sie auf.`,
  },
  {
    id: 'ai-squad-planning',
    category: 'ai',
    title: 'Kaderplanung der KI-Vereine',
    keywords: ['ki', 'transfer', 'kader', 'bedarf', 'jugend', 'ausland', 'nachrücker', 'transferliste', 'angebot', 'kadergröße'],
    body: `## Kaderplanung der KI-Vereine
Die anderen Vereine kaufen nicht zufällig, sondern nach **Bedarf** (\`game/aiClubs.ts\`).

### Markttage
Im Sommer jede Woche von Anfang Juli bis Ende August, im Winter jede Woche im Januar. An jedem Markttag prüft jeder KI-Verein seinen Kader; nicht jeder schlägt jedes Mal zu.

### Bedarf je Positionsgruppe
Tor, Innenverteidigung, Außenverteidigung, Mittelfeld, Flügel, Sturm. Die Formation bestimmt die Stammplätze, die gewünschte Tiefe ist etwa das Doppelte (im Tor drei). Bewertet werden:
- **Breite:** zu wenige Spieler (Spieler ab 33 zählen halb, im Winter fehlen Langzeitverletzte),
- **Qualität:** ein Stammspieler deutlich unter dem Niveau der Mannschaft,
- **Alter:** alle Stammkräfte der Gruppe über 30.

### Wie der Bedarf gedeckt wird
1. **Jugend**, wenn ein Talent ab 17 gut genug ist (Trainer mit Jugend-Philosophie sind großzügiger). Sie ziehen zum Saisonstart zusätzlich ihr bestes Talent hoch.
2. **Kauf bei einem anderen KI-Verein:** Ablöse über die Verhandlungslogik des Transfermarkts (Marktwert, Rekordkurve, Vertragslaufzeit, Bedeutung im Kader). Wer sonst selbst eine Lücke hätte, gibt nur zur vollen Forderung ab. Der Spieler muss wollen (Vereinsgröße, Aussicht auf Spielzeit).
3. **Kauf bei einem Verein der Liga darunter** (z. B. 2. Liga): jünger, etwas schwächer, günstiger. Gekauft wird ein echter Spieler dieser Vereine.
4. **Kauf im Ausland** – in den 70ern selten, nach dem Bosman-Urteil etwa jeder zweite Versuch. Auch hier sind es echte Spieler ausländischer Vereine, begrenzt durch die Ausländerregel der Saison.

Bei jedem Kauf muss der Spieler **selbst wollen** (Vereinsgröße, Liga, Aussicht auf Spielzeit, Heimat, Rivalität, Ehrgeiz), und seine Gehaltsforderung muss in den **Gehaltsrahmen** des Vereins passen. Die Ablöse kommt aus dem **Transferbudget** (Kontostand über der Reserve, gemessen am Umsatz). So stellt jeder Verein einen Kader zusammen, der zu seinen Mitteln und seinem Anspruch passt: Große Vereine holen Stars, kleine finden ihre Spieler eher bei Zweitligisten.

Die Wechsel stehen in der Nachricht zum Fensterschluss.

### Aufsteiger
Ein Aufsteiger in deine Liga rüstet in seiner ersten Saison kräftig auf, vor allem im Sommer: Er rechnet schon mit dem höheren Fernsehgeld der neuen Liga (ein Fünftel des erwarteten Umsatzes zusätzlich im Transferbudget), misst seinen Bedarf am Mittelfeld der neuen Liga statt am eigenen Kader, holt bis zu vier Spieler mehr als üblich (im Winter einen mehr) und lockt mit der neuen Liga auch Spieler, die sonst nicht zu ihm kämen. So steigen Aufsteiger nicht mehr fast immer sofort wieder ab, bleiben aber meist im unteren Tabellendrittel.

### Kadergröße je Epoche und Verein
Wie groß ein Profikader ist, hängt von der Zeit ab. In den 70ern reichten 20 bis 22 Spieler (1979/80 in der 1. Liga meist 20 bis 25), Ende der 80er waren es um 25, um 2000 schon bis über 30, heute stehen in den großen Ligen meist 25 bis 30 Spieler im Kader. Jeder KI-Verein hält eine **Zielgröße**, die das Spiel aus der Epoche rechnet (Mittelwert 1975 etwa 21–22, 1985 23–24, 1995 25, ab 2005 27–28) und nach dem Verein abwandelt. Zwischen dem kleinsten und dem größten Kader einer Liga liegen so meist 4 bis 7 Spieler; in den 1. Ligen ab 2010 haben alle Vereine **25 bis 30** Spieler:
- **Liga:** Zweitligisten haben einen Spieler weniger, Vereine darunter zwei.
- **Vereinsgröße:** Spitzenvereine leisten sich einen Spieler mehr, kleine Vereine einen weniger.
- **Kaderstil:** Jeder Verein hat eine feste Vorliebe für einen schlanken oder breiten Kader (bis zu drei Spieler weniger oder mehr) – manche setzen auf wenige feste Kräfte, andere auf viele Ergänzungsspieler.

Um diese Zielgröße herum kauft und verkauft die KI: Unter der Untergrenze (Ziel minus zwei) sucht sie Nachschub, über der Obergrenze (Ziel plus zwei) gibt sie ab – spätestens zum Schluss jedes Transferfensters –, im Sommer gibt sie auch über dem Ziel schon Überzählige ab. Schon beim Spielstart haben alle Vereine einen Kader dieser Größe; zusätzliche Ergänzungsspieler sind etwas schwächer und verdienen weniger. Dein eigener Kader ist davon nicht betroffen.

### Mengen je Epoche
Wie viel gewechselt wird, hängt von der Zeit ab:
- **Bis 1995:** höchstens fünf Zugänge im Sommer, zwei im Winter, sieben pro Saison. Ein Verein kauft nur bei klarem Bedarf.
- **1995–2004 (nach Bosman):** bis zu sechs im Sommer und acht pro Saison. Die Vereine verstärken sich öfter und geben dafür Ergänzungsspieler ab.
- **Ab 2005:** bis zu sieben im Sommer, drei im Winter und zehn pro Saison.

Hat ein Verein im Sommer mehr als 25 Spieler, gibt er an Markttagen gern einen Ergänzungsspieler an einen kleineren Verein oder ins Ausland ab. Topvereine im Ausland kaufen Leistungsträger aus der Liga: bis 1995 höchstens vier je Sommer, danach sieben, ab 2005 zehn.

### Abgänge
Überzählige einer Gruppe kommen auf die **Transferliste** (für dich und die Konkurrenz sichtbar). Ist der Kader zu groß, werden die schwächsten oder ältesten abgegeben; im Sommer verabschieden sich Routiniers über 32, die nicht mehr mithalten, zu unterklassigen Vereinen.

### Notnagel
Fehlen nach dem Sommerfenster immer noch Spieler (unter 20), rücken neue Spieler nach. Das ist nur noch selten nötig.

### Dein Verein
Dein Kader wird nie automatisch verändert. Angebote für deine Spieler kommen bevorzugt von Vereinen, die auf der Position Bedarf haben.

### Angebote für deine Spieler
Ein Kaufangebot oder eine Leihanfrage kommt als Nachricht mit Entscheidung (Frist fünf Tage, danach wird abgelehnt). Du antwortest direkt in der Nachricht oder unter **Transfermarkt › Verhandlungen** im Abschnitt „Angebote für deine Spieler“ – dorthin führt auch der Knopf „Angebot verhandeln“. Dort kannst du annehmen, ablehnen oder **mehr fordern**: +10 %, +25 % oder +50 %. Liegt die Forderung im Rahmen des Käufers, ist der Wechsel perfekt; sonst bessert er manchmal bis an seine Grenze nach – je dreister die Forderung, desto eher springt er ab. Will der Spieler wechseln, enttäuscht ihn ein Nein.`,
  },
  {
    id: 'ai-contracts-loans',
    category: 'ai',
    title: 'Verträge und Leihen der KI-Vereine',
    keywords: ['ki', 'vertrag', 'verlängerung', 'bosman', 'ablösefrei', 'vorvertrag', 'leihe', 'kaufoption', 'altstar'],
    body: `## Verträge und Leihen der KI-Vereine
Die anderen Vereine planen ihre Verträge wie ein Sportdirektor (\`game/aiContracts.ts\`, \`game/aiLoans.ts\`).

### Vorzeitige Verlängerung
Leistungsträger (die besten 13 des Kaders) und große Talente bekommen rechtzeitig einen neuen Vertrag, wenn ihrer in höchstens 20 Monaten endet. Vor dem Bosman-Urteil eilt das kaum – auch ohne Vertrag gab es eine Ablöse –, deshalb sprechen die Vereine nur im Frühjahr und seltener mit ihren Spielern. Ab Sommer 1995 sind es drei Stichtage (1. Oktober, 1. Februar, 20. April).

Nicht jeder unterschreibt: Ehrgeizige, unzufriedene oder für den Verein zu gute Spieler **lehnen ab**. Nach Bosman passiert das deutlich häufiger – und über die Jahrzehnte immer öfter (Beratermarkt, kürzere Bindung).

### Ablösefrei – wie oft?
- **Bis 1995** gab es in Deutschland auch nach Vertragsende eine Ablöse. Ablösefrei wechselten fast nur Spieler am Karriereende oder in den Amateurbereich: in der ganzen Liga eine Handvoll pro Saison.
- **Ab 1995/96** (Bosman) werden es schnell mehr; heute verlässt jeden Verein der 1. Liga pro Saison im Schnitt gut zwei Spieler ablösefrei, rund ein Viertel der Zugänge kommt ohne Ablöse.
- Die KI ist auf diese Größenordnungen eingestellt (Quellen und Soll-Werte: \`docs/research/free-transfers.md\`).

### Altstars laufen aus
Spieler ab 34 – und ab 32, wenn sie nicht mehr zur Stammelf gehören – bekommen keinen neuen Vertrag. Zum 1. Juli wechseln sie zu einem Verein, der sie noch will, oder gehen unterklassig bzw. beenden die Karriere.

Nach Bosman lassen die Vereine auch **Ergänzungsspieler** (ab Platz 16 im Kader, ab 25 Jahren) öfter auslaufen, statt ihnen einen neuen Vertrag zu geben – in den ersten Bosman-Jahren selten, heute bei gut zwei Dritteln von ihnen. So entsteht der Großteil der ablösefreien Abgänge.

### Bosman-Planung
Ab 1995/96 verkaufen KI-Vereine Spieler, die nicht verlängern wollen, lieber im letzten Vertragsjahr (Sommer bei höchstens 12, Winter bei höchstens 6 Monaten Restlaufzeit), statt sie ablösefrei zu verlieren. Die Ablöse fällt dann niedriger aus. Findet sich im Inland kein Abnehmer, geht der Spieler oft ins Ausland. Wer im Winter noch da ist, wird eher per Vorvertrag umworben – Interessenten warten lieber auf den ablösefreien Wechsel.

### Vorverträge
Ab Bosman unterschreiben auslaufende Spieler zwischen Mitte Januar und Mitte März einen **Vorvertrag** bei einem anderen KI-Verein und wechseln am 1. Juli ablösefrei. Dasselbe kann mit deinen Spielern passieren (siehe Verträge). In der Liga sind das in den ersten Bosman-Jahren etwa 6–7 pro Saison, ab 2005 rund 9 und heute etwa 11 – vor allem Spieler, die eine Verlängerung abgelehnt haben.

### Leihen
Größere Vereine verleihen junge Ersatzspieler (18–22 Jahre, ab 1995 bis 23, außerhalb der ersten 15) für eine Saison; ab 2005 werden auch Ergänzungsspieler bis 26 ohne Stammplatz „geparkt“. **Wohin** hängt von der Epoche ab: an kleinere Vereine der eigenen Liga mit Bedarf auf der Position, an einen Verein **eine Klasse tiefer** (z. B. 2. Liga), an Vereine **noch weiter unten** (3. Liga, Regionalliga) oder **ins Ausland**. Vor 1990 bleiben Leihen fast immer im Land, ab den 90ern geht etwa jede fünfte ins Ausland, ab 2005 gut jede vierte – bevorzugt in Nachbarligen (aus Deutschland vor allem Österreich, Schweiz, Niederlande, Belgien). Der Leihverein ist etwa so stark, dass der Spieler dort spielt; ein Verein nimmt höchstens zwei (Liga: zwei, ab 2005 drei) Leihspieler auf. Dort sammeln sie Spielpraxis – Einsatzminuten treiben die Entwicklung; bei Vereinen außerhalb deiner Liga zählt das Spiel nach Stärke gegen die Vereinsstärke, Einsätze und Tore stehen danach als eigene Station in der Historie. In den 70ern war das selten, ab den 90ern üblich. Ab 2000 gibt es gelegentlich eine **Kaufoption**: Hat der Spieler beim Leihverein regelmäßig in der Startelf gestanden oder gute Noten bekommen und gibt die Kasse die Ablöse her, zieht der Leihverein sie zum Saisonende – das passiert bei gut einem Viertel der vereinbarten Optionen (bei Stammspielern meist, bei Ergänzungsspielern selten, bei kaum eingesetzten fast nie). Sonst kehrt der Spieler zum Stammverein zurück.

Auch bei dir fragen KI-Vereine an, ob sie einen deiner jungen Ergänzungsspieler ausleihen dürfen. Du entscheidest in den Nachrichten: ausleihen (ab 2000 wahlweise mit Kaufoption) oder ablehnen.

### Im Sim-Bericht
\`AI=1 node scripts/sim.mjs 30\` zeigt je Saison frühe Verlängerungen, auslaufende Altstars, Bosman-Verkäufe, Vorverträge, ablösefreie Abgänge und Leihen – und am Ende den Schnitt je Epoche.`,
  },
  {
    id: 'manager-career',
    category: 'ai',
    title: 'Deine Managerkarriere: Bilanz, Trainer, Vorstand',
    keywords: ['karriere', 'manager', 'bilanz', 'trainer', 'cheftrainer', 'entlassung', 'ansehen', 'vorstand', 'rückendeckung', 'meilenstein', 'rekord', 'eigengewächs'],
    body: `## Deine Managerkarriere
Du führst **einen Verein über die Jahrzehnte** – als Manager mit der Gesamtverantwortung. Den Cheftrainer und das übrige Trainerteam stellst du selbst ein (Training › Trainerteam); sie sind Angestellte des Vereins. Jobangebote anderer Vereine, Vereinswechsel und eine Entlassung gibt es nicht – auch nicht im Karriere-Modus (dort wählst du zu Beginn nur einen von drei kleineren Vereinen). **Einzige Ausnahme:** der Abstieg aus der untersten Liga – siehe Wiki „Abstieg aus der untersten Liga: Ende der Amtszeit“.

### Privat › Karriere
Drei Reiter (früher unter Zentrale; Privat siehe Wiki „Privatleben, Junger Manager und Generationen“), alles aus dem echten Spielverlauf (\`game/managerLog.ts\`, \`game/managerView.ts\`):
- **Bilanz:** alle Pflichtspiele seit deinem Amtsantritt (Liga, Landespokal, Europapokal; die laufende Saison zählt mit), Punkte je Spiel nach 3-Punkte-Wertung, Bilanz je Wettbewerb, dein **Ansehen je Saison** als Verlauf, Titel und Rekorde (beste Platzierung, beste Ligasaison, meiste Tore, beste Abwehr, längste Sieges- und Ungeschlagen-Serie) sowie **Meilensteine** (1., 50., 100., 250., 500. … Pflichtspiel).
- **Saisons:** jede Saison mit Liga, Platz, Saisonziel (erreicht/verfehlt), Ligabilanz, erreichter Pokal- und Europapokalrunde, Titeln und Ansehen; dazu deine höchsten Siege und Niederlagen.
- **Trainer & Spieler:** **Deine Trainer** – alle Cheftrainer unter dir mit Amtszeit, Ligabilanz, Punkten je Spiel und wie ihre Zeit endete (entlassen, Vertragsende, abgeworben, Ruhestand); die **Transferbilanz** deiner Amtszeit (Einnahmen, Ausgaben, teuerste Zu- und Abgänge – Beträge über das Preisniveau 1975 vergleichbar); die Spieler mit den meisten Einsätzen und Toren unter dir und deine **Eigengewächse**.

Alte Spielstände werden aus Vereins-Historie, Liga-Archiv, Spielerstationen und Finanzbilanzen nachgetragen, soweit das gespeichert ist.

### Ansehen (0–100)
Dein Ansehen (Ruf) wählst du nicht, es wird im Hintergrund berechnet. Startwert = Größe deines Vereins (der Werdegang gibt Fähigkeitspunkte, keinen Ruf). Am Saisonende zählt, wie weit du über oder unter dem Saisonziel gelandet bist; Meisterschaft, Pokal, Europapokal und Aufstieg geben zusätzlich Ansehen. Je höher es schon ist, desto langsamer wächst es.

**Wirkung in Verhandlungen:** Spieler wechseln lieber zu einem angesehenen Manager (wie bei einem renommierten Trainer, ab etwa 60 ein Plus, darunter ein Minus), das senkt ihre Forderungen. Mitarbeiter geben bei einem bekannten Namen eher nach. Auf deine Fähigkeiten wirkt das Ansehen nicht.

### Vorstandsdruck – gegen den Trainer, nicht gegen dich
Läuft es sportlich klar schlechter als das Ziel, richtet sich der Druck gegen deinen **Cheftrainer** (\`game/boardPressure.ts\`). Der Vorstand prüft am 1. jedes Monats von Oktober bis April (ab 8 Ligaspielen) und nach der Saison am 5. Juni: Vertrauen unter 30 oder klar hinter dem Ziel bei Vertrauen unter 45 (am Saisonende: Ziel um mehr als zwei Plätze verfehlt, Vertrauen unter 35). Dann legt er dir per Nachricht einen Trainerwechsel nahe – „Weiter“ hält an, bis du entscheidest (Frist 5 Tage):
- **Trainer entlassen:** Abfindung (halbe Restlaufzeit, mindestens zwei Monatsgehälter), der Vorstand sieht, dass du handelst (Vertrauen +6). Den Nachfolger suchst du unter Training › Trainerteam aus.
- **Rückendeckung geben** (auch ohne Antwort): Der Trainer bleibt, Vertrauen −2. Einen Monat später prüft der Vorstand nach: Ist der Abstand zum Ziel um mindestens zwei Plätze kleiner geworden oder das Ziel erreicht, gibt es +4 – sonst −10.

Höchstens zwei solche Nachrichten je Saison, mindestens 45 Tage auseinander; ein neuer Trainer hat 60 Tage Schonfrist. Ohne Cheftrainer mahnt der Vorstand einmal je Saison an, die Bank zu besetzen.

**Was dich trifft:** nur das Vertrauen. Unter 40 kürzt der Vorstand die Transfermittel, unter 20 halbiert er sie, und dein nächstes Saisonbudget gibt er nach dem Vertrauen frei (Finanzen › Budget). Entlassen wirst du deshalb nie (nur der Abstieg aus der untersten Liga beendet deine Amtszeit) – warum: Du sollst deinen Verein über Jahrzehnte formen; schlechte Phasen kosten Geld und Spielraum, nicht das Spiel.

### Alte Spielstände
Offene Jobangebote, Ultimaten und zugesagte Vereinswechsel aus früheren Versionen werden beim Laden als „hinfällig“ abgelegt und halten „Weiter“ nicht mehr an.`,
  },
  RELEGATION_WIKI,
  CLUB_NAMES_WIKI,
  {
    id: 'relegation-end',
    category: 'leagues',
    title: 'Abstieg aus der untersten Liga: Ende der Amtszeit',
    keywords: ['abstieg', 'unterste liga', 'entlassung', 'spielende', 'amtszeit', 'amateurbereich', 'unterbau', 'angebote', 'karriere', 'teammanager', 'abschluss', 'karrierebilanz', 'regionalliga', 'ddr-liga'],
    body: `## Abstieg aus der untersten Liga
Unterhalb der untersten gespielten Liga beginnt der **Amateurbereich** (Unterbau). Dorthin kann auch dein Verein absteigen – einen Schutz gibt es nicht mehr. Wer dort landet, wird nicht mehr mit vollem Kader geführt, und der Vorstand trennt sich von dir.

### Welche Liga ist die unterste?
Immer die tiefste Ebene, die in deinem Land gespielt wird: in Deutschland bis 1994 die Amateurligen bzw. Oberligen (dritte Ebene), dann die Regionalligen, ab 2008 die Regionalligen als vierte Ebene; in der DDR die DDR-Liga; im Ausland je nach Land die 1. bis 4. Ebene. Steigst du aus einer höheren Liga ab, spielst du einfach eine Ebene tiefer weiter.

### Abstiegsplätze
Es zählen genau die Plätze, die beim Saisonwechsel mit dem Amateurbereich tauschen – dieselbe Rechnung wie der Auf-/Abstieg (\`ownDropInfo\` in \`game/relegationGame.ts\`): in Deutschland bei einer Staffel die letzten drei, bei zwei Staffeln je vier, ab drei Staffeln je zwei; in der DDR-Liga die letzten zwei; im Ausland die historische Zahl des Landes. In **Wettbewerbe › Liga** sind sie rot markiert. Ein Zwangsabstieg wegen Überschuldung zählt als letzter Platz. In der Saison einer Ligareform gibt es keinen Tausch mit dem Amateurbereich – dann steigt niemand ab.

### Vorwarnung
- Zum Saisonstart nennt der Vorstand die Abstiegsplätze (Nachricht zum Spielbeginn bzw. beim Saisonziel) und im Briefing steht die Aufgabe „Abstieg bedeutet das Ende deiner Amtszeit“.
- Stehst du am 1. Februar, März, April oder Mai auf einem Abstiegsplatz, mahnt der Vorstand.

### Was passiert beim Abstieg?
Am Tag nach dem letzten Ligaspiel steht es fest. Dein Ansehen sinkt um 6 Punkte, bis zum 30. Juni führst du die Geschäfte weiter.
- **Teammanager** (du hast dir einen Verein für immer ausgesucht): Mit dem Saisonende ist das **Spiel zu Ende**. Der Knopf oben rechts heißt dann „Abschluss“ und zeigt deine Karrierebilanz – Saisons, Titel, beste Platzierung, Bilanz aller Pflichtspiele und Ansehen. Von dort geht es ins Hauptmenü oder zum letzten gespeicherten Spielstand. Weiterspielen ist nicht möglich.
- **Karriere:** Du wirst entlassen und bekommst bis zu drei **Angebote** von Vereinen deiner bisherigen Liga, die nicht absteigen und zu deinem Ansehen passen (Vereinsgröße höchstens Ansehen + 12). Du musst dich entscheiden (ohne Antwort gilt das erste Angebot) und wechselst zum 1. Juli: neues Saisonziel, das Trainerteam des neuen Vereins, dein altes bleibt zurück. Passt kein Verein zu deinem Ansehen, endet das Spiel wie beim Teammanager.

Warum: Schlechte Phasen kosten sonst nur Geld und Vertrauen. Der Abstieg aus der letzten Liga ist die eine Grenze, an der es wirklich um deinen Posten geht.

### Dein alter Verein
Er spielt als Amateurverein im Unterbau weiter, sein sportlicher Nachrücker steigt auf. Wird er dort stark genug, kann er in späteren Jahren wieder aufsteigen.

### Simulationen
Im Sim-Lauf (\`node scripts/sim.mjs\`) übernimmt der Autopilot zum Saisonwechsel einen anderen Verein derselben Liga, damit der Lauf weitergeht (Zeile \`ABSTIEG\` im Bericht). Test: \`npm run test:relegation\`.`,
  },
  {
    id: 'league-reputation',
    category: 'leagues',
    title: 'Ligaruf & Entwicklung der Ligen (frei oder historisch)',
    keywords: ['ligaruf', 'ruf', 'liga', 'länder', 'fünfjahreswertung', 'koeffizient', 'uefa', 'top 5', 'historisch', 'frei', 'europapokal', 'startplätze', 'landesniveau', 'portugal', 'italien', 'spanien', 'england'],
    body: `## Ligaruf & Entwicklung der Ligen
Jedes Land im Europa-Hintergrund hat einen **Ligaruf** von 0 bis 100 – die beste Liga einer Zeit steht bei rund 90, um 75–85 liegen die übrigen großen Ligen, um 60 solide Mittelklasse, um 40 kleine Ligen. **100 ist schwer zu erreichen:** Die letzten zehn Punkte gibt es nur, wenn die Vereine eines Landes **mehrere Jahre hintereinander fast alle Europapokale** gewinnen (gezählt werden die letzten fünf Saisons; ein Jahr mit allen Titeln allein reicht nicht). Das gilt auch für dein Heimatland. Der Ruf bestimmt das **Landesniveau**: **4 Punkte Ruf = 1 Punkt Stärke** für die Vereine des Landes (20 Punkte also 5 Stärkepunkte). Die Vereine wachsen über zwei, drei Jahre an das neue Niveau heran. Damit wirkt der Ruf auf alles Weitere: Europapokal-Ergebnisse, **Fünfjahreswertung** und die Zahl der **Startplätze** im Europapokal.

### Beim Spielstart wählen
Im Schritt **Realismus** wählst du einen von drei Graden (Artikel „Realismus: Historisch, Lebendige Geschichte, Frei“):
- **Historisch:** Die Ligen folgen grob der echten Geschichte – Westdeutschland, England und die Niederlande in den 70ern, Italien in den 90ern, Spanien und England in den 2000ern und 2010ern. Erfolge zählen trotzdem, aber nur auf Zeit: Liegt ein Land am Saisonende **über** seinem historischen Ruf, wird **mindestens ein Viertel** des Vorsprungs abgezogen – auch wenn seine Vereine gerade alles gewinnen. Beispiel: Gewinnt ein portugiesischer Verein fünfmal in Folge die Landesmeister-Runde und steht Portugal dadurch 20 Punkte über dem historischen Wert, verliert es am Saisonende mindestens 5 Punkte. Liegt ein Land **darunter**, holt es genauso auf. Nach 2025 gibt es keine echte Geschichte mehr: Die Lenkung läuft dann langsam aus (2050 nur noch halb so stark, 2075 ein Viertel), die Zukunft entscheiden die Ergebnisse.
- **Lebendige Geschichte** (Standard): Die Ergebnisse zählen wie bei Frei, dazu gibt es am Saisonende nur eine **kleine Auf- oder Abwertung** Richtung echtem Ruf – ein Zehntel der Abweichung, **höchstens 2 Punkte** je Saison. Das gilt für **alle Länder gleich** – es gibt keine Überraschungsländer. Wer international stark spielt, kann sich trotzdem anders entwickeln als in Wirklichkeit.
- **Frei:** Kein Eingriff von außen. Der Ruf entsteht nur aus den Ergebnissen: Die Länder werden nach der Fünfjahreswertung gereiht, der Erste verdient den höchsten Ruf, den es in diesem Jahr gab, der Zweite den zweithöchsten usw.; der Ruf geht jede Saison ein Stück dorthin. Wer im Europapokal stark ist, wird stärker, bekommt mehr Startplätze und kann sich oben festsetzen – 2027 können ganz andere Länder zu den Top 5 gehören als in Wirklichkeit.

Die Wahl steht nach dem Start fest. Spielstände aus älteren Versionen laufen ohne Ligaruf weiter: Dort verschiebt sich das Landesniveau wie bisher fest nach den Jahrzehnten.

### Dein Heimatland
Das Land, in dem du spielst, wird nie verändert: Seine Vereine haben volle Kader, ihre Stärke kommt aus den Spielern. Es zählt aber in der Fünfjahreswertung mit und kann so andere Länder verdrängen. Spielst du in einem anderen Land, läuft Deutschland im Hintergrund mit eigenem Ligaruf.

### Wo du ihn siehst
Unter **Wettbewerbe › Liga** zeigt der Reiter „Ligen der Welt“ je Land die höchste Liga, den Spieltag (gespielt/gesamt), den Tabellenführer und den Ligaruf mit der Veränderung zur Vorsaison; der Hinweis daneben nennt den historischen Wert der Zeit. Ein Klick auf ein Land öffnet dessen Tabelle unter Wettbewerbe › Liga.

Die ganze Rangliste steht unter **Wettbewerbe › International › Ruf**: alle Länder der Welt mit eigener Liga nach ihrem Ligaruf (derselbe Wert wie oben im Länderprofil), mit Platz der Vorsaison, Veränderung zur Vorsaison und über fünf Saisons, Kontinent, Platz in der Fünfjahreswertung (nur Europa) und der Nationalmannschaft (Stärke, Platz in der Weltrangliste). Oben rechts filterst du nach Kontinent, die Spaltenköpfe „± Vorj.“, „± 5 J.“ und „Nationalteam“ sortieren um. Ein Klick auf ein Land öffnet sein Länderprofil.

### Untere Ligen
Die Tabelle **Ligaansehen** zeigt auch die **2. bis 4. Ligen**, die das Spiel führt. Eine untere Liga erbt einen Anteil am Ansehen der Liga darüber: **zwei Drittel bis gut vier Fünftel**, je nach **Kaufkraft** des Landes (reiche Länder tragen auch ihre 2. Liga mit Fernsehgeld und Zuschauern). **Halbprofis** kosten davon noch einmal 7 %, **Amateure** 15 %. Ob eine Ebene Profi-, Halbprofi- oder Amateurliga ist, hängt von Land und Epoche ab – die deutsche 3. Liga etwa ist erst seit 2008 eine Profiliga, in England sind alle vier Ebenen Profiligen.

So steht die deutsche 2. Liga heute um Platz 15 der Welt, die englische 2. Liga in den Top 10 – wie in den Ranglisten der Datenanbieter, die Ligen nach der Stärke ihrer Vereine ordnen. Das Ansehen der unteren Ligen ist eine Anzeige und wirkt noch auf nichts im Spiel. Über **Nur 1. Ligen** blendest du sie aus.

### Die gewählte Liga
Klick links auf eine Liga: Die Box rechts oben zeigt Ansehen, Veränderung und Kaufkraft, einen Satz zur Lage (Trend, Platz, Fünfjahreswertung, Nachbarn in der Tabelle) und den Verlauf seit 1975 neben deinem Land. Darunter steht **Was das Ansehen bewegt**: je Ursache die Punkte der letzten fünf Saisons, also **wann** sie dazukamen oder verloren gingen – Europapokal, Titelserie, Geschichte, Größe des Landes sowie Wirtschaft und Generationen. Einzeln festgehalten werden die Ursachen mit der Option **Entwicklung der Ligen**; ohne sie folgt das Ansehen der Geschichte. Bei unteren Ligen zeigt die Box, wie viel vom Ansehen der 1. Liga kam und wie viel von Kaufkraft und Status. Die Box darunter, **Geld im Weltfußball**, zeigt die großen Investoren.

### Grundlage
Die historische Kurve ist aus der Fünfjahreswertung je Jahrzehnt abgeleitet (z. B. 1975–79 Westdeutschland vor England und Belgien, 1991–95 Italien klar vorn, 1996–2000 Spanien vor Italien, 2004–08 England knapp vor Spanien, 2020–24 England vor Italien und Spanien) – grob übersetzt, keine Messwerte.`,
  },
  {
    id: 'ai-history-mode',
    category: 'ai',
    title: 'Realismus: Historisch, Lebendige Geschichte, Frei',
    keywords: ['realismus', 'historisch', 'lebendige geschichte', 'standard', 'frei', 'historische entwicklung', 'überraschungsländer', 'geschichte', 'zufällig', 'großklubs', 'option', 'spielstart', 'entwicklung der anderen vereine', 'entwicklung der ligen', 'nur ligen', 'ligen und vereine'],
    body: `## Realismus: Historisch, Lebendige Geschichte, Frei
Beim Spielstart wählst du im Schritt **Realismus** einen von drei Graden und darunter, **was der Geschichte folgt**: nur die Ligen oder Ligen und Vereine. Beides legt fest, wie sich die Welt im Hintergrund über die Jahrzehnte entwickelt, und steht danach fest. Alle Länder starten in jedem Fall mit den echten Stärken des Startjahres.

| Grad | Ligen (Ligaruf) | Vereine (mit „Ligen und Vereine“) |
|---|---|---|
| **Historisch** | deutliche Lenkung, mind. ein Viertel der Abweichung je Saison | deutlich zur Geschichte gezogen – die echten Großklubs landen meist oben |
| **Lebendige Geschichte** (Standard) | kleine Auf-/Abwertung aller Länder am Saisonende (höchstens 2 Punkte) | leicht zur Geschichte gezogen, Überraschungen bleiben häufig |
| **Frei** | nur Europapokal-Ergebnisse | nur Erfolg, Geld und Glück |

- **Historisch:** Die Ligen folgen ihrem echten Ruf: Italien wird in den 90ern stark, England nach 2000. Mit „Ligen und Vereine“ landen die echten Großklubs meist oben: Mönchengladbach und Hamburg Blau in den 70ern/80ern, München Rot dauerhaft und ab etwa 2012 erdrückend, Dortmund ab Mitte der 90er; im Ausland der rote Verein aus Liverpool in den 70ern/80ern, Manchester ab 1990, der weiße Verein aus Madrid und Barcelona, Paris ab 2011.
- **Lebendige Geschichte:** Der echte Verlauf mit Wendungen. Die Ligen werden nur sanft korrigiert, und drei Länder entwickeln sich anders als damals – zwei steigen auf, eines fällt zurück. Mit „Ligen und Vereine“ haben die historischen Großklubs Rückenwind, Überraschungen bleiben aber häufig.
- **Frei:** Ab dem Anpfiff zählen nur Ergebnisse – auch Braunschweig kann eine Ära prägen, auch München Rot kann absteigen.

**Nur die Ligen:** Die Stärke der Länder folgt dem gewählten Grad, jeder Verein ist frei. Bei **Frei** gibt es diese Wahl nicht.

**Nach 2025** endet die echte Geschichte: Die Lenkung läuft langsam aus – 2050 wirkt sie nur noch halb so stark, 2075 zu einem Viertel.

Was mit den Ligen genau passiert, steht im Artikel „Ligaruf & Entwicklung der Ligen“. Die Lenkung der Vereine gibt es derzeit nur mit Heimatland Deutschland; in einem anderen Heimatland wirkt der Grad nur auf die Ligen. Auch die Investoren im Weltfußball richten sich nach dem Grad.

Alte Spielstände behalten ihre Einstellungen (früher zwei Fragen „Entwicklung der Vereine/der Ligen“; ohne Angabe: Vereine frei, Landesniveau fest nach Jahrzehnten).

### Was bei den Vereinen gelenkt wird – und was nicht
Jeder Verein mit echtem Vorbild hat eine **Zielkurve** über die Jahre (Titel, Europapokal, Umsatzranking ab 1996). Daran ausgerichtet werden nur die Mittel der KI-Vereine:
- **Ruf und Marke** – sie bestimmen Zuschauer, Sponsoren, wen der Verein auf dem Star-Markt holen kann, welche Spieler kommen wollen, welchen Trainer er bekommt und wie viel er in den Nachwuchs steckt,
- **Geld aus dem Umfeld** – Großklubs erhalten zum Saisonstart einen Zufluss (Gönner, Konzern, Investor, Vermarktungsvorsprung), abgestürzte Vereine tragen Altlasten,
- **Stärke** der nur simulierten Vereine anderer Ligen (und der DDR) – Großklubs drängen nach oben,
- **Größe** der Auslandsvereine im Europa-Hintergrund.

Es gibt **keine Ergebnisvorgabe** und keinen Eingriff ins Spiel selbst: Ein Großklub mit schlechtem Kader oder Trainer kann trotzdem scheitern.

### Dein Verein
Für deinen Verein gilt die Kurve **nie** – egal welche Stufe. Wechselst du den Verein, gilt sie wieder für den Verein, den du verlassen hast.

### Fiktive Namen
Die Vereine tragen Städtenamen. Wo der echte Verein fehlt, trägt der Verein derselben Stadt die Kurve (z. B. **Manchester** für die beiden großen Stadtklubs, **London Nord** für die Klubs aus dem Londoner Norden, **Leipzig** ab 2009 für den neuen Leipziger Spitzenverein).`,
  },
  {
    id: 'staff-people',
    category: 'staff',
    title: 'Mitarbeiter als Personen — Fähigkeiten, Eignung, Laufbahn',
    keywords: ['mitarbeiter', 'trainer', 'cotrainer', 'fähigkeiten', 'eignung', 'stelle', 'stärke', 'potenzial', 'methoden', 'fortbildung', 'versetzen', 'beförderung', 'eigenschaft', 'talentförderer', 'vereinstreu', 'abwerbung', 'ex-profi', 'ruhestand'],
    body: `## Mitarbeiter sind Personen wie Spieler
Jeder Mitarbeiter hat **13 Fähigkeiten** mit einer **Stärke von 1 bis 99** – dieselbe Skala wie bei Spielern:

| Training | Menschen | Fachwissen | Verein |
|---|---|---|---|
| Taktik | Führung | Analyse | Wirtschaft |
| Technik | Mentales | Medizin & Reha | Öffentlichkeit |
| Fitness | Nachwuchs | Spielerkenntnis | Organisation |
| Torwart | | | |

## Eignung: jede Person für jede Stelle
Eine Person ist nicht auf einen Beruf festgelegt. Jede **Stelle** gewichtet andere Fähigkeiten – beim Cheftrainer zählen Taktik und Führung, beim Co-Trainer Taktik und Technik, beim Scout die Spielerkenntnis, beim Mannschaftsarzt die Medizin, beim Kaufmännischen Leiter die Wirtschaft. Der gewichtete Wert ist die **Eignung** (1–99). Dieselbe Person kann als Co-Trainer 82 und als Cheftrainer 74 sein. Das Profil zeigt ihre besten Stellen und markiert, welche Fähigkeiten für die betrachtete Stelle zählen.

Richtwerte: ab 88 herausragend, ab 80 sehr gut, ab 72 gut, ab 62 ordentlich, ab 50 ausreichend, darunter ungeeignet.

Die Zahl, die du siehst, ist genau der Wert, mit dem das Spiel rechnet – es gibt keine versteckte zweite Skala. Die Wirkung wächst dabei nicht gleichmäßig: Eine Kraft mit 84 bringt etwa doppelt so viel wie eine mit 65, und unter 50 kommt kaum noch etwas an. Lernen im Beruf geht in kleinen Schritten mit Nachkommastellen voran; angezeigt wird gerundet.

## Laufbahn
- **Lernen im Beruf:** Jede Fähigkeit hat einen erreichbaren Höchststand. Wer angestellt ist, nähert sich ihm an – die Fähigkeiten der eigenen Stelle schneller, bei sportlichem Erfolg schneller, in jungen Jahren deutlich schneller als mit Mitte 50. Wer lange ohne Stelle ist, rostet ein; ab 60 lässt jeder nach.
- **Aussicht:** „viel Luft nach oben“, „kann noch zulegen“ oder „ausgereift“ sagt, wie weit jemand in einer Stelle noch kommen kann. Bei eigenen Leuten zeigt ein Strich im Balken, wie weit die Fähigkeit reicht.
- **Fortbildung** (drei Monatsgehälter, einmal im Jahr): bringt den Methodenstand auf heute und die Fähigkeiten der Stelle ein Stück voran.
- **Methodenstand:** Nach acht Jahren ohne Fortbildung verliert die Arbeit spürbar an Wirkung: Jedes weitere Jahr kostet 2,5 % des Abstands über 49, höchstens ein gutes Drittel (Lernfreudige höchstens 5 %).
- **Versetzen:** Eigene Leute kannst du auf eine andere, freie Stelle setzen – etwa den Jugendtrainer zum Co-Trainer befördern oder den Co-Trainer zum Cheftrainer. Das Gehalt sinkt dabei nie; verlangt die neue Stelle mehr, steigt es.
- **Saisonende:** Du bekommst eine Übersicht, wessen Eignung sich verändert hat. Mit spätestens 69 ist Schluss.

## Eigenschaften
Etwa jede dritte Person hat eine besondere Eigenschaft:
- **Talentförderer:** als Chef-, Co- oder Jugendtrainer entwickeln sich Spieler bis 21 um 6 % schneller.
- **Kennt die Routiniers:** als Chef-, Co- oder Fitnesstrainer bauen Spieler ab 30 um 8 % langsamer ab.
- **Lernfreudig:** lernt anderthalbmal so schnell und bleibt bei den Methoden auf dem Laufenden.
- **Vereinstreu:** lässt sich nicht abwerben und verlängert zu fairen Bedingungen.

## Woher die Leute kommen
- **Ehemalige Spieler:** Wer seine Karriere beendet, bleibt mit einer gewissen Wahrscheinlichkeit im Fußball. Erfolgreiche Spieler (Titel, viele Einsätze, hohe Spitzenstärke, Kapitän) tun das öfter und haben im Schnitt mehr Potenzial – eine Garantie ist es nicht. Ihre Stärken stammen aus der Spielerzeit: Spielintelligenz → Taktik, Technik → Technik, Athletik → Fitness, Torhüter → Torwarttraining, Führungsstärke → Führung, Übersicht → Spielerkenntnis. Am Anfang sind sie unerfahren und günstig.
- **Einer von uns:** Hört ein Spieler auf, der lange für deinen Verein gespielt hat, meldet er sich bei dir. Er wartet ein Jahr auf dein Angebot, bevor die Konkurrenz zugreifen darf, und kommt dir beim Gehalt entgegen.
- **Quereinsteiger** aus vielen Berufen: Sportlehrer, Amateurtrainer, Mediziner, Masseure, Talentspäher, Kaufleute, Verwaltungsfachleute, Handwerker, später Journalisten, Sportwissenschaftler, Physiotherapeuten, Marketingfachleute, Juristen, Analysten, Psychologen, Informatiker und Datenwissenschaftler.
- **Nachwuchskräfte:** Jedes Jahr kommt ein Jahrgang junger Leute auf den Markt – noch schwach, mit Luft nach oben.`,
  },
  {
    id: 'staff-trainerteam',
    category: 'staff',
    title: 'Trainerteam und Stellenplan',
    keywords: ['trainerteam', 'cheftrainer', 'co-trainer', 'torwarttrainer', 'fitnesstrainer', 'athletiktrainer', 'analyst', 'videoanalyst', 'jugendtrainer', 'stellenplan', 'abfindung', 'verlängern', 'entlassen'],
    body: `## Stellenplan
Unter **Training › Trainerteam** besetzt du Cheftrainer, Co-Trainer (bis zu zwei, ab 1990 bis zu drei), Torwarttrainer (ab 1980), Fitnesstrainer (ab 1983), Reha-Trainer und Videoanalyst (ab 1993), Athletiktrainer, Spielanalyst und Sportpsychologe (ab 2003) sowie bis zu zwei Jugendtrainer. Alle übrigen Stellen – sportliche Leitung, Medizin, Scouting, Medien, Verwaltung – stehen unter **Verein › Mitarbeiter**. Beide Seiten sind gleich aufgebaut: links der Stellenplan, rechts oben der Arbeitsmarkt, rechts unten das Profil der gewählten Person.

Jede Zeile des Stellenplans zeigt die Eignung der Person für ihre Stelle, Alter, Herkunft, Gehalt und Vertragsende. Offene Stellen haben den Knopf **Suchen** – er stellt den Arbeitsmarkt auf diese Stelle ein. Rot markiert sind Stellen, die dein Verein **braucht**: der Cheftrainer und so viele Co-Trainer, wie ein Verein deiner Größe in der Zeit hat (ein kleiner Verein 1975 einen, ein Spitzenverein zwei, heute bis zu drei).

Ein neues Spiel beginnt mit Cheftrainer, den gebrauchten Co-Trainern, Masseur und Mannschaftsarzt.

## Verlängern, Versetzen, Entlassen
- **+2 Jahre:** erst im letzten Vertragsjahr (höchstens 12 Monate Restlaufzeit), nie weiter als 4 Jahre über die laufende Saison hinaus, zur aktuellen Forderung.
- **Vertragsende** (30.6.): Treue Leute verlängern von selbst zu ihrer Forderung, andere gehen.
- **Versetzen:** im Profil unter „Eignung je Stelle“, wenn die Stelle frei ist.
- **Entlassen:** Abfindung = halbe Restlaufzeit (mindestens zwei, höchstens 18 Monatsgehälter). Die Person kehrt auf den Arbeitsmarkt zurück, ein Cheftrainer in den Trainerpool der Liga.

## Weitere Wirkungen des Trainerteams
- **Lernfaktor je Trainingsbaustein** (siehe „Trainingsplan“): Jeden Baustein leitet, wer im Team die passende Fähigkeit am besten beherrscht.
- **Weniger Trainingsverletzungen** durch Fitness- und Medizinwissen.
- **Spezialisten:** Ein Torwarttrainer hilft den Torhütern, ein technisch starker Trainer vor allem Offensivspielern, ein Taktiker der Abwehr.
- Wie das Trainerteam die **Entwicklung** jedes einzelnen Spielers bestimmt, steht unter „Trainerteam und Spielerentwicklung“.`,
  },
  {
    id: 'staff-coaching',
    category: 'staff',
    title: 'Trainerteam und Spielerentwicklung',
    keywords: ['niveau', 'trainerniveau', 'cheftrainer', 'co-trainer', 'potenzial', 'decke', 'lerntempo', 'entwicklung', 'aufwertung', 'abwertung', 'schub', 'unterfordert', 'gebremst', 'torwarttrainer'],
    body: `## Das Niveau des Trainerteams
Dein Trainerteam hat ein **Niveau** auf der Skala der Spielerstärke (1–99): **65 % Cheftrainer, 35 % Co-Trainer** (der beste Co-Trainer zählt doppelt; es zählen so viele, wie dein Verein braucht). Für **Torhüter** gilt das Niveau des Torwarttrainers; ohne ihn bleibt nur das allgemeine Training, ab 1980 mit deutlichem Abschlag.

Dieses Niveau steht jedem Spieler gegenüber – bei dir genauso wie bei allen anderen Vereinen der Liga (dort aus dem Ansehen des Cheftrainers und seinem Co-Trainer).

## Die Decke: Wie weit kommt ein Spieler?
Sein **volles Potenzial** erreicht ein Spieler nur, wenn das Niveau im Bereich seines Potenzials liegt: höchstens **5 Punkte darunter** (mehr als 90 braucht niemand). Je Punkt, der fehlt, bleiben **0,4 Punkte** liegen, höchstens 8.

Beispiel: Ein Talent mit Potenzial 88 braucht ein Trainerteam von 83. Bei Niveau 73 bleiben 4 Punkte liegen – er kommt bei dir nur bis etwa 84. Das Potenzial selbst geht nicht verloren: Holst du bessere Trainer oder wechselt er zu einem Verein mit stärkerem Trainerteam, geht es weiter – solange er jung genug ist.

## Das Lerntempo
Arbeitet das Trainerteam **klar über dem Niveau eines Spielers**, sammelt er schneller Entwicklungspunkte: je Punkt Vorsprung 1,2 %, bis **+30 %**. Neutral sind 4 Punkte Vorsprung. Liegt der Spieler über seinen Trainern, lernt er langsamer (bis −15 %). Ein schwacher Spieler bei einem deutlich stärkeren Trainerteam hat damit deutlich bessere Aussichten auf eine Aufwertung.

## Auf- und Abwertungen
In der Winter- und der Saison-Bewertung wirkt das Trainerteam zusätzlich:
- **Schub:** Ist es einem Spieler bis 27 um mindestens 8 Punkte voraus, bekommt er mit bis zu 30 % Wahrscheinlichkeit einen Extrapunkt.
- **Unterfordert:** Liegt ein Spieler ab 22 um mindestens 8 Punkte über seinen Trainern, verliert er mit bis zu 25 % Wahrscheinlichkeit etwas.
- **Abbau im Alter:** Starke Trainer bremsen ihn (bis 12 %), schwache beschleunigen ihn (bis 8 %).
Die Begründung jeder Bewertung nennt diese Ursachen, wenn sie eine Rolle gespielt haben.

## Besetzung: Ohne Trainer geht es abwärts
- **Kein Cheftrainer:** Die Trainingsqualität sinkt um 10 Punkte, und das Niveau bricht ein – dein Co-Trainer muss den Laden allein schmeißen (sein Wert minus 8). Ganz ohne Trainer liegt das Niveau bei 35.
- **Zu wenige Co-Trainer** für die Größe deines Vereins: je fehlendem 5 Punkte Trainingsqualität und 1,5 Punkte Niveau.
- **Güte der Trainer:** Ein ordentliches Team bringt etwa +10 bis +15 % Entwicklung, ein Spitzenteam bis +20 % – Spitzentrainer sind also nur etwas besser im Tempo, vor allem aber heben sie das Niveau und damit die Decke.

## Wo du es siehst
**Training › Trainerteam**, Ansicht **Wirkung**: Niveau mit Rang in der Liga, Trainingsqualität, und drei Listen – wen dein Trainerteam **bremst** (mit dem Niveau, das er bräuchte), wer **besonders viel lernt** und wer **unterfordert** ist. Gerechnet wird dort mit deiner Einschätzung des Potenzials (Sterne), nicht mit dem verdeckten Wert. Im Verhandlungsfenster siehst du vor der Unterschrift, wie ein neuer Trainer Niveau und Entwicklung verändert.`,
  },
  {
    id: 'staff-market',
    category: 'staff',
    title: 'Arbeitsmarkt und Verhandlung',
    keywords: ['arbeitsmarkt', 'bewerber', 'filter', 'eignung', 'verhandlung', 'forderung', 'ablöse', 'abwerben', 'cheftrainer', 'trainerpool', 'ex-profi', 'quereinsteiger', 'vereinslos'],
    body: `## Ein Pool für alle Stellen
Der Arbeitsmarkt ist **ein großer Pool** für alle Stellen des Vereins: Vereinslose und die Angestellten der anderen Vereine. Wähle oben eine **Stelle** – die Liste ordnet sich nach der Eignung dafür. Bei „Alle Stellen“ steht jede Person mit ihrer besten Stelle.

**Filter:** eine Fähigkeit ab einem Mindestwert (60, 70, 80), Höchstalter (bis 35, bis 45), **Anstellung** (vereinslos | angestellt | alle), **Verein** (deine Liga, weitere Vereine im Land, Ausland) und „Ex-Profis“. Die Spalte **Aussicht** sagt bei Vereinslosen, ob jemand noch zulegen kann; bei Angestellten stehen dort **Vertragsende** und geschätzte **Ablöse**.

Für jede Stelle, die es in der Zeit gibt, stehen immer einige brauchbare Bewerber bereit; jedes Jahr kommen ein Jahrgang Nachwuchskräfte und die Spieler dazu, die ihre Karriere beendet haben. Ältere gehen in den Ruhestand, wer lange keine Stelle findet, wechselt den Beruf.

## Cheftrainer
Als Cheftrainer stehen die **freien Trainer der Liga** auf dem Markt (der Trainerpool, aus dem auch die anderen Vereine schöpfen) – mit Spielidee und Ansehen. Unter „angestellt“ siehst du auch die Trainer der anderen Vereine und die, die im Ausland arbeiten. Große Namen kommen nicht zu einem deutlich kleineren Verein. Wirbst du einen Trainer ab, holt sich sein Verein einen Nachfolger.

## Verhandlung
Mit Mitarbeitern verhandelst du am **Verhandlungstisch** (siehe „Der Verhandlungstisch“) – nicht mehr nur über das Gehalt, sondern über ein Paket:
| Punkt | Bedeutung |
| --- | --- |
| Gehalt, Laufzeit | Die **Forderung** richtet sich nach der Eignung für die Stelle und deren Gehaltsklasse. Wer in seinem eigentlichen Beruf mehr verdient, verlangt mindestens 80 % davon. |
| Handgeld | Einmalzahlung bei Unterschrift, wird sofort gebucht. |
| Erfolgsprämie | Wird am Saisonende gezahlt, wenn das Saisonziel erreicht ist. |
| Abfindung | Was bei einer Entlassung fällig wird: höchstens drei Monatsgehälter, die halbe oder die volle Restlaufzeit. |
| Abwerbeschutz | Solange der Vertrag läuft, lässt er sich nicht von einem anderen Verein abwerben. |
| Fortbildung | Du schickst ihn gleich nach der Unterschrift auf einen Lehrgang (du zahlst). |
- Das **Kräfteverhältnis** links zeigt, wer am längeren Hebel sitzt: Vereinslose und dem Verein Verbundene geben eher nach, begehrte Spitzenkräfte und Angestellte anderer Vereine lassen sich bitten.
- Höchstens **fünf Runden**. Verliert er die Geduld, ist das Gespräch gescheitert und er redet 30 Tage (nach einem dreisten Angebot 60 Tage) nicht mehr mit dir.
- **Abwerben** kostet eine **Ablöse** an den bisherigen Verein (siehe „Abwerben“ unten) und gelingt nur, wenn die Gründe für den Wechsel überwiegen.
- Hat die Stelle mehrere Plätze (Co-Trainer, Scouts, Jugendtrainer), füllen sie sich der Reihe nach. Erst wenn alle besetzt sind, **ersetzt** der Neue den Schwächsten – der bekommt seine Abfindung.
- Rechts unter **Auswirkung** siehst du, wen der Neue ersetzt und – bei Trainern – Niveau und Entwicklung vorher und nachher.
- Auch **Verlängerungen** eigener Mitarbeiter laufen über den Tisch (Profil › „Verlängern“).

## Abwerben
Angestellte Mitarbeiter anderer Vereine – in deiner Liga, bei Sim-Vereinen und im Ausland – kannst du abwerben.
**Ablöse** an den Verein: einige Monatsgehälter nach der **Restlaufzeit** (Mitarbeiter knapp die Hälfte der Restmonate, Cheftrainer gut die Hälfte), mehr für **Schlüsselleute** (der Beste seiner Stelle, Cheftrainer) und starke Kräfte, **mitten in der Saison** (August bis April) rund 30 % mehr, und ein großer Verein lässt seine Leute ungern zu einem Kleineren ziehen. Bis in die 80er waren solche Ablösen klein; für Cheftrainer steigen sie seit den 2000ern deutlich. Höchstens 24 Monatsgehälter (Cheftrainer 36).
**Wechselwunsch:** Profil und Verhandlungstisch zeigen seine Gründe – dafür: größerer Verein, mehr Gehalt, sein früherer Verein, die Chance auf den Cheftrainerposten, bessere Aussichten, Unzufriedenheit, auslaufender Vertrag; dagegen: kleinerer Verein, weniger Gehalt, eine niedrigere Stelle, Vereinstreue, ein gerade erst begonnener Vertrag, Zufriedenheit. Überwiegen die Gründe dagegen oder gilt ein **Abwerbeschutz**, lehnt er Gespräche ab.
**Die KI wirbt auch bei dir:** Am Saisonende, im Sommer und in der Winterpause kann ein größerer Verein (oder ein Spitzenverein im Ausland) ein Angebot für einen deiner Leute machen. Du kannst ihn **freigeben** (Ablöse), mit **+15 % Gehalt halten** oder **ablehnen** – will er unbedingt weg, ist er dann enttäuscht. Vereinstreue, neu Verpflichtete und Leute mit Abwerbeschutz bleiben unbehelligt.

## Die anderen Vereine
Alle Vereine haben einen Stab – siehe „Stäbe der anderen Vereine“.`,
  },
  {
    id: 'staff-ai',
    category: 'staff',
    title: 'Stäbe der anderen Vereine',
    keywords: ['ki', 'andere vereine', 'stab', 'mitarbeiter', 'spitzentrainer', 'ausland', 'spielstärke', 'abwerben', 'trainerkarussell'],
    body: `## Jeder Verein stellt ein
„Spitzentrainer kann sich nicht jeder Verein der 1. Liga leisten“: Alle Vereine mit vollem Kader stellen für ihre Stellen Leute aus **demselben Arbeitsmarkt** ein wie du – Co-Trainer, Torwarttrainer, Arzt, Physio, Analysten, Verwaltung.
- **Anspruch** nach Ruf, Kasse und Epoche: Reiche holen Spitzenleute, kleine Vereine nehmen Mittelmaß. Mit den Jahrzehnten wird der Abstand größer; wer Schulden hat, spart.
- **Neue Berufe** (Reha-Trainer, Videoanalyst, Datenanalyst …) besetzen zuerst die großen Vereine, nach rund zehn Jahren fast alle – kleine Vereine haben bis dahin **Lücken**.
- **Konkurrenz um die Besten:** Große Vereine wählen zuerst und werben kleineren gelegentlich eine Schlüsselkraft ab (gegen Ablöse, höchstens fünf je Saison).
- **Verträge** über ein bis drei Jahre, meist verlängert; schwache Leute werden ersetzt. Freie Stellen besetzen die Vereine zum Monatsanfang nach.
- **Gehälter** zahlen sie monatlich wie du (Finanzen: „Gehälter Mitarbeiterstab“, mit Cheftrainer).
- **Trainerkarussell:** Wird ein Trainer entlassen, rückt manchmal der Co-Trainer auf; ein neuer Trainer bringt öfter seinen eigenen Co-Trainer mit.

## Gleiche Wirkung für alle
Der Stab wirkt bei jedem Verein nach **derselben Formel** wie bei dir (siehe „Mitarbeiter“): Fehlende oder schwache Leute kosten bis **4 %** Spielstärke, ein **Spitzenstab** bringt stufenlos bis **+2 %** – 1975 halb so viel, ab 2010 voll. Medizinisches Personal senkt auch bei ihnen das Verletzungsrisiko; das Trainerteam bestimmt ihre Entwicklung.
Auslandsvereine im Europapokal haben den Stab, den ein Verein ihrer Größe hätte.

## Sim-Vereine und Ausland
Vereine ohne vollen Kader (2. Ebene, DDR-Oberliga) und die rund 40 stärksten Auslandsvereine besetzen nur **wenige Schlüsselstellen**: Auslandsvereine je nach Größe Co- und Torwarttrainer, Sim-Vereine einen Co-Trainer. Wer dort arbeitet, ist vom Markt verschwunden – du siehst ihn unter „angestellt“ und kannst ihn abwerben. Eine Wirkung auf die Spielstärke dieser Vereine hat das nicht.

## Jeder Verein der Welt hat einen Cheftrainer
Nicht nur die Vereine deiner Liga: **Jeder Verein** – 2. Liga, DDR-Ligen, Regionalligen, alle Auslandsligen bis in die tieferen Ebenen, Gegner von anderen Kontinenten – hat einen Cheftrainer aus demselben Kreis von Trainern.
- **Herkunft:** meist ein Einheimischer (Engländer in England, Italiener in Italien …); mit den Jahrzehnten arbeiten mehr Trainer im Ausland.
- **Ansehen** passend zur Vereinsgröße – große Vereine holen bekannte Trainer.
- **Trainerkarussell auch im Ausland:** Wer weit hinter den Erwartungen zurückliegt, steht im Dezember und März zur Disposition; zum Saisonende gibt es Entlassungen, Ruhestand und Vertragsenden. Größere Vereine werben erfolgreiche Trainer kleinerer Vereine ihres Landes ab.
- **Freie Trainer** finden neue Vereine, auch in anderen Ländern; bekannte Auslandstrainer tauchen gelegentlich im Trainerkarussell deiner Liga auf. **Ehemalige Profis** aus aller Welt werden nach dem Karriereende Trainer – berühmt werden sie erst mit Erfolgen auf der Bank.
- **Auf- und Absteiger** behalten ihren Trainer.
- Spielst du gegen einen solchen Verein (Europapokal, Pokal, Transatlantik-Pokal), steht sein Trainer in der Vorschau, auf der Seite **Aufstellung › Gegner** und im Textmodus; die **Spielweise** des Gegners folgt seinem Stil wie bei den Vereinen deiner Liga. Im Vereinsprofil siehst du Trainer und Stab.`,
  },
  {
    id: 'training-philosophy',
    category: 'training',
    title: 'Trainingsphilosophie, Förderspieler & Trainingsbericht',
    keywords: ['philosophie', 'schwerpunkt', 'belastung', 'schonung', 'förderspieler', 'trainingsbericht', 'phase', 'vorbereitung', 'rückrunde'],
    body: `## Vier Phasen, eine Entscheidung je Phase
Statt jede Woche alles neu zu planen, legst du für **Vorbereitung, Hinrunde, Winter und Rückrunde** je einen Schwerpunkt fest (Training → Trainingsplan):
- **Ausgewogen:** keine Nebenwirkungen.
- **Hohe Belastung:** +6 % Entwicklung, aber weniger Frische und gelegentlich **Überlastungsverletzungen** (medizinisches Personal senkt das Risiko).
- **Technik & Taktik:** +5 % für Offensivspieler und junge Spieler, etwas weniger für Ältere.
- **Schonung:** mehr Frische und weniger Verletzungen, dafür −5 % Entwicklung.
- **Talente fördern:** Spieler bis 23 +10 %, Ältere −4 %.

## Förderspieler
Bis zu **drei Spieler** bekommen besondere Aufmerksamkeit: +25 % Entwicklungstempo (+15 %, wenn das Trainerteam überlastet ist). Der Rest des Kaders bekommt dafür etwas weniger (−3 %).

## Trainingsbericht alle drei Monate
Am 1. Oktober, 1. Januar und 1. April meldet der Trainerstab für die zurückliegenden Monate, wer auffällig zulegt, wer trotz Luft nach oben stagniert, wer Spielpraxis braucht und wie es den Förderspielern geht. Er weist auf einen zu großen Kader und veraltete Methoden hin. Die Einschätzung ist umso genauer, je besser dein Co- oder Cheftrainer ist.`,
  },
  {
    id: 'finance-overview',
    category: 'finance',
    title: 'Finanzen – Überblick',
    keywords: ['finanzen', 'kontostand', 'budget', 'bilanz', 'dm', 'mark', 'euro', 'währung', 'wirtschaft', 'epoche'],
    body: `## Bereich "Finanzen"
Ein Klick auf **Finanzen** öffnet direkt das **Konto**: Kontostand mit Verlauf und Prognose bis Saisonende, Transfer- und Gehaltsbudget, Einnahmen und Ausgaben der Saison, Kredite mit Kreditrahmen sowie die letzten Buchungen – umschaltbar auf die **festen Monatsposten** (Sponsoring, TV, Mitglieder, Gehälter, Stadion …). Daneben: **Bilanz** (die Jahre im Vergleich), **Kredite** (Bonität, Lizenz & Schulden, Kreditantrag, Fans, Börse), **Budget**, **Sponsoring**, **Fanartikel** und **Marketing**.

## Währung des Heimatlands — automatisch
Alle Beträge erscheinen in der **Währung deines Heimatlands, wie sie an diesem Tag galt** – Kontostand, Gehälter, Ablösen, Eintrittspreise, Prämien, Nachrichten und auch die Beispielbeträge hier im Wiki:
- **Deutschland:** D-Mark bis 31.12.2001, ab 1.1.2002 Euro (1\u2060 € = 1,95583\u2060 DM). **DDR:** Mark bis 30.6.1990, dann D-Mark.
- **Euro-Länder:** Der Euro gilt einheitlich ab der Einführung des **Bargelds** – Italien (Lire), Spanien (Peseten), Portugal (Escudos), Frankreich (Francs), Niederlande (Gulden), Belgien und Luxemburg (Francs), Österreich (Schilling), Finnland (Finnmark), Irland (Pfund) und Griechenland (Drachmen) am 1.1.2002. Von 1999 bis 2001 gab es den Euro nur als Buchgeld; Preise und Gehälter nannte man weiter in der Landeswährung, deshalb zeigt das Spiel sie so (zum festen Umrechnungskurs). Später: Zypern und Malta 1.1.2008, Slowakei 1.1.2009, Kroatien 1.1.2023, Bulgarien 1.1.2026.
- **Ohne Euro:** England, Schottland, Wales, Nordirland (Pfund Sterling), Schweiz (Franken), Schweden, Norwegen, Dänemark, Island (Kronen), Polen (Złoty), Ungarn (Forint), Tschechien (Krone), Rumänien (Leu), Türkei (Lira), Russland (Rubel), Ukraine (Hrywnja), Serbien (Dinar), Albanien (Lek), Israel (Schekel).
- **Währungsreformen am echten Stichtag,** auch mitten in der Saison: Island 1.1.1981 (100 : 1), Jugoslawien 1.1.1990 (10.000 : 1), Polen 1.1.1995 (10.000 : 1), Ukraine 2.9.1996 (Hrywnja, 100.000 : 1), Russland 1.1.1998 (1.000 : 1), Bulgarien 5.7.1999 (1.000 : 1), Türkei 1.1.2005 (1.000.000 : 1), Rumänien 1.7.2005 (10.000 : 1). Malta nennt sein Pfund ab 1983 Lira.
- **Aufgelöste Staaten:** Beginnst du in der Tschechoslowakei, der Sowjetunion oder Jugoslawien, wechselt die Währung mit dem Staat deines Vereins – Prag rechnet ab 8.2.1993 in tschechischen Kronen, Bratislava in slowakischen Kronen und ab 2009 in Euro; Kiew über den Karbowanez zur Hrywnja, Tiflis zum Lari, Wilna zum Litas und 2015 zum Euro; Zagreb über den kroatischen Dinar zur Kuna und 2023 zum Euro, Ljubljana zum Tolar und 2007 zum Euro, Sarajevo zur Konvertiblen Mark. Maßgeblich ist die Stadt des Vereins.
- **Wechselkurse** gelten je Jahr (Jahresmittel gegenüber der D-Mark, ab 1999 aus dem Eurokurs). Hochinflation wie in der Türkei, Polen oder Jugoslawien ist eingerechnet – dort werden die Zahlen von Jahr zu Jahr größer, bis Nullen gestrichen werden.

Intern rechnet das Spiel durchgehend in nominalen D-Mark; nur die Anzeige wird umgerechnet, die Kaufkraft im Spiel ändert sich durch eine Umstellung nicht. Beträge anderer Länder (etwa die Ablöse eines Auslandsvereins) stehen in deiner Währung; am Verhandlungstisch zusätzlich in der Währung des Verkäufers. Im Saison-Briefing meldet der Berater jede Umstellung mit dem Umstellungskurs. **Formeln** im Wiki (in grauer Schreibmaschinenschrift) nennen die Rechenwerte in D-Mark von 1975; die Beispielbeträge daneben stehen in deiner Währung.

## Das Finanzniveau ist recherchiert
1975/76 setzt ein Verein der 1. Liga im Mittel rund **4,5 Mio. DM** um: etwa 70 % Eintritt (Ø 23.000 Zuschauer × 8 DM), dazu Catering,
Trikot- und Bandenwerbung, ein kleiner TV-Anteil (das öffentlich-rechtliche Fernsehen zahlte 4,8 Mio. DM für die ganze Liga), Programmhefte und Mitgliedsbeiträge.
Kleine Vereine kommen auf knapp 2–3 Mio., große Zuschauermagneten auf 7–9 Mio. DM. Ein Stammspieler verdient rund 75.000 DM im Jahr,
ein Star 250.000–350.000 DM (heute: Stammspieler einige Mio. €, Stars 20–30 Mio. € und mehr – die Spitze wächst viel schneller als die Breite). Ablösen folgen der echten Rekordkurve: 1975 ist ein Spitzenspieler für 0,5–1,5 Mio. DM eine Investition
von einem Viertel des Jahresumsatzes. Bis heute wächst ein mittlerer Verein der 1. Liga auf rund 200 Mio. € (TV-Explosion ab 1988/1992/2000,
Vermarktung ab den 2000ern), die Spitze auf ein Vielfaches davon.

## Steigende Finanzbasis über die Jahrzehnte
Die gesamte Finanzbasis des Fußballs **wächst über die Jahre real mit** — Sponsoring, TV-, Ticket- und Fanartikel-Erlöse
sowie die Fixkosten skalieren gemeinsam mit einem **Wirtschafts-Index** (economyScale). Bezugsjahr ist **1975 ≈ 1×**,
bis **2030 ≈ 130×**. Die Erlösarten wachsen unterschiedlich schnell (siehe *Finanzen im Wandel der Epochen*). Details siehe *Chronik: Steigende Finanzbasis & Währungen*.

## Kontostand & Budgets
- **Kontostand:** wird real fortgeschrieben (rot bei Minus, türkis bei Plus).
- **Transferbudget:** verfügbares Geld für Spielerkäufe.
- **Gehaltsbudget:** Sollwert für die Spielergehälter; ein Balken zeigt die aktuelle Auslastung (Summe der Kadergehälter ÷ Gehaltsbudget), farbcodiert.
- **Gehälter pro Jahr, Monat oder Woche:** Alle Gehälter (Kader, Verträge, Verhandlungen, Mitarbeiter) stehen auf die Mark bzw. den Euro genau da, z. B. „312.457 DM / Jahr“. Standard ist **landesüblich**: der Zeitraum richtet sich nach der Sprache des Spiels (Deutsch und Spanisch pro Jahr, Englisch pro Woche, Französisch und Portugiesisch pro Monat) und wechselt mit ihr. In den **Einstellungen › Spielablauf › Gehälter anzeigen** kannst du fest **pro Jahr**, **pro Monat** oder **pro Woche** wählen – Anzeige und Eingabe in Verhandlungen folgen der Einstellung, gerechnet wird intern unverändert (Jahr = 12 Monate = 52 Wochen).

## Saldo
- **Saldo Saison:** Gesamteinnahmen − Gesamtausgaben seit Saisonbeginn.
- **Monatssaldo (fix):** fester monatlicher Netto-Wert (Sponsoring + Platzierungsbonus − Gehälter − Fixkosten), ohne Heimspiel-Einnahmen.

## Fortschreibung & Speichern
Buchungen entstehen automatisch beim Zeitfortschritt: **bei jedem Heimspiel** (Zuschauereinnahmen) und zum **Monatsabschluss** (Gehälter/Fixkosten). Alles wird im Spielstand persistiert; für den Manager-Verein wird zusätzlich eine Einzelbuchungs-Historie und ein Monats-Verlauf geführt.`,
  },
  {
    id: 'finance-income',
    category: 'finance',
    title: 'Einnahmen & Formeln',
    keywords: ['einnahmen', 'stadion', 'zuschauer', 'ticket', 'fanartikel', 'tv', 'sponsor', 'prämie', 'transfer', 'catering', 'würstchen', 'programmheft', 'trikot', 'banden', 'mitglied', 'beitrag'],
    body: `## Einnahmeposten (mit Formeln)

### Stadioneinnahmen (pro Heimspiel)
\`Zuschauer × Ticketpreis × Preismix der Tribünen\`
Zuschauer = \`Kapazität × Grund-Auslastung × Preis-Reaktion × Gegner × Derby × Nachfrage der Epoche\` (siehe *Ticketpreis & Preiselastizität*).
Die **Grund-Auslastung** folgt bei KI-Vereinen Ruf, Tabellenplatz und Liga (1975 etwa 40–50 %, die Stadien waren groß), beim eigenen Verein der Fanstimmung.
Große Gegner ziehen bis zu 20 % mehr, kleine bis zu 12 % weniger, ein Derby 15 % mehr. Der Ticketpreis liegt 1975 bei **5–11 DM** (Schnitt 8 DM).

### Fanartikel / Merchandising (pro Heimspiel)
\`Zuschauer × ProKopf × Fanshop-Faktor\`, mit \`ProKopf = 0,10 + (Reputation / 100) × 0,27\` DM (1975 ≈ 0,30 DM, Schals und Wimpel).
Wächst mit der **Vermarktung** und der Marke: ab den 1990ern wird der Fanshop zu einer eigenen Säule.

### TV- & Mediengelder (monatlich)
Zentral vermarktet (siehe *Finanzen im Wandel der Epochen*): 1975 rund 230.000 DM je Verein der 1. Liga und Jahr. Pokalspiele bringen je Heimspiel \`2.500 + Reputation × 50\` DM × TV-Skala.

### Catering / Würstchenbuden (pro Heimspiel)
\`Zuschauer × Netto-pro-Kopf\`, wobei der Pro-Kopf-Erlös von **Ausbaustufe** und **Betriebsform** abhängt (Eigenbetrieb > Umsatzbeteiligung > Verpachtung). Details siehe *Catering & Betriebsformen*.

### Programmhefte & Spieltagserlöse (pro Heimspiel)
\`Zuschauer × 0,25\` DM (1975-Basis). Skaliert direkt mit der Auslastung.

Alle Preise je Besucher (Eintritt, Catering, Programm, Logen) wachsen mit der **Preis-Skala** = Stadionumsatz-Skala ÷ Zuschauer-Nachfrage der Epoche.

### Sponsoring & Werbung (monatlich, aus echten Verträgen)
Monatsrate = Summe aller Verträge der Partner-Pyramide ÷ 12 (Brust, Ausrüster, Ärmel, Premium-/Co-/Regionalpartner …; Banden und Wettpartner als „Werbung“). Details: Artikel **Sponsoring & Werbung**.


### Mitgliedsbeiträge (monatlich)
Jahreswert = \`30.000 + Reputation × 1.000\` DM, monatlich gebucht (\`÷ 12\`). Wächst mit dem Ansehen des Vereins.

### Prämien
- **Siegprämie (Sponsoren/Gönner):** \`6.000 + Reputation × 50\` DM pro Sieg (1975; wächst wie die Preise im Stadion).
- **Remisprämie:** \`2.000\` DM pro Unentschieden.
- **Sponsor-Platzierungsbonus (monatlich):** Platz 1–3 → 9.000 DM · Platz 4–6 → 4.500 DM · Platz 7–10 → 2.000 DM.
- **Pokal und Europapokal:** Preisgeld je gewonnener Runde (siehe *Landespokal* und *Europapokal*).

### Transfererlöse
Spielerverkäufe fließen über die Transfer-Engine ein (Ablösesumme als Einnahme gebucht, sobald ein Deal abgeschlossen ist).`,
  },
  {
    id: 'finance-expenses',
    category: 'finance',
    title: 'Ausgaben & Formeln',
    keywords: ['ausgaben', 'gehalt', 'stab', 'unterhalt', 'trainingsbetrieb', 'fixkosten', 'transfer', 'gebäude', 'einrichtung', 'catering', 'pacht'],
    body: `## Ausgabeposten (mit Formeln, überwiegend monatlich)

### Spielergehälter
\`Summe der Wochengehälter des Kaders × 4,33\` (Wochen je Monat).
Die Wochengehälter der Spieler richten sich nach dem **Marktgehalt**. Bis Stärke 72 verdoppelt es sich alle 11 Stärkepunkte, darüber wird die Spitze mit den Jahrzehnten immer steiler: 1975 verdoppelt es sich alle 9,5 Punkte, 1995 alle 7,2, 2025 alle 5,6 Punkte (Bosman, TV-Geld, Weltstars). Ein typischer Erstliga-Kader kostet insgesamt so viel wie früher – die Stars verdienen mehr, die Ergänzungsspieler weniger.
Richtwerte bei einem durchschnittlichen Verein der 1. Liga: 1975 Stärke 72 ≈ 69.000 DM im Jahr, 90 ≈ 256.000 DM; 1990 Stärke 90 ≈ 1,3 Mio. DM; 2010 Stärke 90 ≈ 6 Mio. €; 2025 Stärke 72 ≈ 2,7 Mio. €, 85 ≈ 13,5 Mio. €, 90 ≈ 25 Mio. €. Aktive Nationalspieler verdienen bis zu 15 % mehr (Vermarktung), große Vereine zahlen mehr, unterklassige weniger.
Verlängerungen verhandelst du selbst (siehe Artikel **Verträge, Bosman & Kabine**). KI-Vereine verlängern meist automatisch: Laufzeit nach Alter, neues Gehalt = Mittel aus altem Gehalt und Marktgehalt.

### Gehaltsrahmen der KI-Vereine
Jeder KI-Verein plant zum Saisonstart einen **Gehaltsrahmen** aus seinem Umsatz. Stars bekommen mindestens 80 % ihres Marktgehalts, auch beim reichsten Verein höchstens das 1,25-Fache; ein Teil des Rahmens bleibt für Zugänge frei. Einen Spieler holt die KI nur, wenn sein Gehalt in den Rahmen passt; sprengen die Gehälter den Rahmen, gibt der Verein seinen teuersten Spieler ab. Eine feste Grenze für Stars gibt es nicht: Reiche Vereine können sich mehrere leisten – wer Stars abgibt, hat danach Geld für neue.

### Auflauf- und Siegprämien
Je Sieg zahlt der Verein der Mannschaft gut ein halbes Wochengehalt des Kaders (\`× 0,55\`), je Remis ein Fünftel. Über eine Saison sind das rund 15–20 % der Grundgehälter (Recherche).

### Betreuerstab
\`Spielergehälter × 0,18\` – Trainer-, Betreuer- und Verwaltungspersonal.

### Stadionunterhalt
\`Kapazität × 0,3 + (100 − Zustand) × 250\` DM/Monat (1975: 50.000 Plätze ≈ 250.000 DM im Jahr). Ein schlechterer Stadionzustand erhöht die Kosten.

### Gebäude-Fixkosten (Unterhalt)
Jede **gebaute Einrichtung** verursacht monatliche Fixkosten (ersetzt den alten Pauschalposten "Trainingsbetrieb"):
\`Basis × Stufen-Multiplikator\` (era-skaliert), summiert über alle Einrichtungen.
- **Stufen-Multiplikator** (Stufe 1..5): \`1 · 1,4 · 1,9 · 2,5 · 3,2\`.
- **Basis-Unterhalt/Monat (1975-DM):** Trainingszentrum 1.400 · Medizin 875 · Fanshop 700 · Reha-Zentrum 1.050 (Jugendakademie und NLZ: Kosten über **Jugend → Akademie**) · Leistungszentrum 1.575 · Datenanalyse 1.225.
- **Stadion** ist ausgenommen (steckt im Stadionunterhalt), **Catering** ist Sonderfall je Betriebsform (siehe *Catering & Betriebsformen*).
- Zukunfts-Einrichtungen (Reha, NLZ, Leistungs-/Datenzentrum) zählen erst ab **Stufe ≥ 2** als gebaut.

### Catering-Fixkosten & -Pacht (monatlich)
Fixkosten je Betriebsform/Stufe; bei **Verpachtung** zusätzlich eine feste Monatspacht als Einnahme (siehe *Catering & Betriebsformen*).

### Betrieb & Vermarktung (monatlich)
Wareneinsatz der Fanartikel (35 % des Fanartikel-Umsatzes der Vorsaison), Betreuung der Sponsoren (5 % der Sponsoring- und Vermarktungserlöse 1975, 12 % ab 2010) und Geschäftsstelle, Berater, Reisen (1975 nichts, 2020 5 % des Vorjahresumsatzes). Ein Weltverein mit großem Fanartikel- und Sponsorengeschäft hat davon deutlich mehr; KI-Vereine planen ihre Gehälter nach dem Umsatz abzüglich dieser Kosten.

### Sonstige Fixkosten
\`2.500 + Reputation × 200\` DM/Monat (Reisen, Organisation, Verwaltung, Versicherungen; Ruf 75 ≈ 210.000 DM im Jahr).

Alle Werte gelten in 1975-DM. Stadionunterhalt und sonstige Fixkosten wachsen über die Jahrzehnte mit dem **Stadiongeschäft** (bis heute etwa um das 25-Fache), Gehälter mit dem gesamten Fußballmarkt (etwa um das 100-Fache; die Spitze deutlich mehr, die Breite weniger).

## Liga-Ebene
Der Boom von Vermarktung und Stadiongeschäft kam vor allem in der 1. Liga an. Unterklassige Vereine wachsen deshalb nur mit einem Anteil über das Niveau von 1975 hinaus: Trikot, Banden und Fanartikel in der 2. Liga mit gut einem Drittel, in der 3. Liga mit 15 %, darunter mit 8 %; Eintrittspreise, Catering, Sponsorenprämien, Stadionbetrieb, Gebäudeunterhalt und Mitgliedsbeiträge in der 2. Liga mit 70 %, in der 3. Liga mit 45 %, darunter mit 30 %. 1975 macht das keinen Unterschied, heute trennt es die Ligen deutlich. TV-Gelder werden je Liga verteilt (2. Liga ein Fünftel bis ein Viertel des Erstliga-Topfs).

Entsprechend zahlen unterklassige Vereine weniger: Das Marktgehalt gilt für die 1. Liga, in der 2. Liga liegt das Gehaltsniveau 1975 bei 45 % (heute rund ein Viertel), in der 3. Liga bei 20 % (heute rund 7 %), darunter noch tiefer. Forderungen bei Verlängerungen und Wechseln richten sich nach dem Niveau der Liga, in der dein Verein spielt.

### Transferausgaben
Spielerkäufe werden als Ausgabe gebucht (Ablöse verringert Kontostand und Transferbudget).

## Warnungen
Die Seite warnt automatisch bei: Konto im Minus, negativer Saisonend-Prognose, Gehaltssumme über Gehaltsbudget und negativem festen Monatssaldo. Eine **Finanz-Nachricht** („Monatsabschluss“) kommt nur noch, wenn ein Monat ein spürbares Minus gebracht hat (mindestens ein Zehntel des Kontostands); bei Minus auf dem Konto warnt zusätzlich der Vorstand. Alle Monate stehen unter Finanzen › Konto.`,
  },
  {
    id: 'finance-budget',
    category: 'finance',
    title: 'Saisonbudget & Finanzberater',
    keywords: ['budget', 'saisonbudget', 'finanzberater', 'reserve', 'gehaltsbudget', 'transferbudget', 'prognose', 'schatzmeister'],
    body: `## Ablauf
Zu Spielbeginn und nach jedem Saisonwechsel (direkt nach dem Saison-Briefing) legt dir dein **Finanzberater** das Saisonbudget vor. Verhandelt wird nicht: Du siehst die Saisonziele des Vorstands und verteilst das Geld selbst. Schließt du das Fenster, gilt der Vorschlag des Beraters. Unter **Finanzen › Budget** kannst du jederzeit umschichten und siehst Soll/Ist.

## Erwartete Einnahmen
Die Prognose rechnet mit denselben Formeln wie die Buchungen: Fernsehgeld, Sponsoren & Vermarktung, Zuschauer & Spieltag (erwartete Zuschauer je Heimspiel), Fanartikel, Mitgliedsbeiträge und Prämien. Zuschauersperren (Geisterspiele ab März 2020, halbe Ränge 2021/22) rechnet der Berater je Heimspieltermin ein. Im Pokal sind zwei Runden eingeplant, im Europapokal nur das Startgeld – jede weitere Runde ist Zusatzgeld. Verfügbar ist der Kontostand zu Saisonbeginn plus diese Einnahmen.

## Budgets und ihre Wirkung
- **Gehälter:** Spieler, Trainerstab, Mitarbeiter und Prämien. Harte Grenze für neue Verträge und Verlängerungen (früher 115 % des Rahmens). Der Berater schlägt rund 60 % des Umsatzes plus Mitarbeiter vor.
- **Transfers:** wird zum Transferbudget (Ablösen, Handgelder, Beraterhonorare). Verkäufe füllen es wieder auf.
- **Infrastruktur:** Rahmen für bar bezahlte Bauvorhaben an Stadion, Gelände und Einrichtungen. Kreditfinanzierte Bauten belasten es nicht.
- **Jugend:** laufende Kosten der Akademie plus Ausbauten der Nachwuchs-Bausteine.
- **Betrieb & Sonstiges:** Stadion, Gebäude, Verwaltung, Vermarktung, Sicherheit, Kreditraten – fest eingeplant.
- **Reserve:** was am Saisonende übrig bleibt. Der Vorstand verlangt mindestens 8 % des Umsatzes (ab 1988 10 %, ab 2002 12 %; mehr bei Krediten, Lizenzauflagen oder geringem Vertrauen).

## Reaktionen und Bilanz
Vorstand, Fans und Sponsoren reagieren auf deine Aufteilung (Vertrauen und Stimmung ändern sich beim Bestätigen um wenige Punkte). Am Saisonende schreibt der Berater eine Bilanz: Einnahmen gegen Plan, Ausgaben je Posten, Kontostand gegen Mindestreserve. Hast du selbst bestätigt, bewertet der Vorstand das Ergebnis (+1/+2 bei gehaltener Reserve, bis −6 bei deutlicher Unterschreitung).

## Sonderbudget für Bauvorhaben
Reicht das Infrastruktur-Budget für einen bar bezahlten Stadionbau nicht, bietet der Stadion-Planer im Schritt **Prüfen** zwei Wege: **Budget umschichten** verschiebt freie Mittel aus dem Transferbudget (zuerst) und dem Jugendbudget ins Infrastruktur-Budget, mit denselben Reaktionen wie unter Finanzen › Budget. **Sonderbudget beantragen** fragt den Vorstand. Er stimmt zu, wenn die Mindestreserve auch danach hält, und duldet je nach Vertrauen ein Loch darunter: vor 1990 großzügig (bis rund 30 % des Umsatzes, Schulden gehörten dazu), in den 1990ern bis rund 18 %, ab 2002 mit der Lizenzierung nur noch rund 8 %. Kredite machen ihn vorsichtiger, Lizenzauflagen lassen keinen Spielraum, unter 25 Vertrauen gibt es nichts. Geht er unter die Reserve, kostet das einen Punkt Vertrauen; für sehr große Vorhaben verweist er auf einen Kredit. Nach einer Ablehnung nimmt er erst 30 Tage später einen neuen Antrag an. Die Antwort kommt zusätzlich als Nachricht.

## Epochen
Der Berater ordnet jedes Jahr ein: 1975 lebt ein Verein vom Eintritt (TV-Rechte der ganzen Liga 4,8 Mio. DM), ab 1988 bringt das Privatfernsehen planbares Geld, Bosman (1995) verschiebt Ablösen in Gehälter, die Pleite der Rechte-Mediengruppe 2002 verlangt mehr Reserve, ab den 2010ern tragen TV und Vermarktung die Etats.`,
  },
  {
    id: 'finance-forecast',
    category: 'finance',
    title: 'Verlaufsgraph & Prognose',
    keywords: ['graph', 'verlauf', 'prognose', 'hochrechnung', 'endkontostand', 'chart', 'zeitraum', 'max', 'diagramm'],
    body: `## Kontostand-Verlauf (Graph)
Das Diagramm zeigt den Kontostand an jedem **Monatsabschluss** plus den heutigen Stand; unter der Maus siehst du den genauen Wert. Eine gestrichelte rote Linie markiert die Null-Marke, Minus-Punkte sind rot.

## Zeitraum: 1 J. / 3 J. / 5 J. / 10 J. / Max
Alle Verlaufsdiagramme haben oben rechts dieselbe Zeitraum-Wahl: **Kassenstand** (Finanzen) und **Kontostand** (Bilanz), **Teamstimmung** (Kader › Kabine), **Umsatzentwicklung** (Fanartikel › Statistiken), **Ansehen je Saison** (Privat › Karriere), **Platzierungen** (Vereinsprofil › Historie) und die **Spielerentwicklung** (Spielerprofil › Statistiken). Die Wahl gilt je Diagrammart und bleibt gespeichert.
- Bei **1 J.** beschriftet die Achse die Monate, bei längeren Zeiträumen die Jahre.
- **Max** zeigt den ganzen Verlauf: Kontostand und Teamstimmung hält das Spiel jeden Monat über alle Jahre fest; Platzierungen, Ansehen und Fanartikel-Umsatz je Saison. Bei älteren Spielständen reichen die Monatswerte so weit zurück wie gespeichert (Kontostand davor: ein Wert je Saisonende).
- Zeiträume, die nicht mehr zeigen würden als der kürzere, sind gesperrt, bis genug Verlauf da ist. Werte je Saison (Ansehen, Platzierungen) beginnen bei 3 J.; beim Fanartikel-Umsatz zeigt 1 J. die Wochen der laufenden Saison, längere Zeiträume die Saisons. In der Spielerentwicklung gibt es Form, Frische, Fitness und Moral nur bei 1 J., darüber die Stärke.

## Prognose bis Saisonende
Hochrechnung des erwarteten Endkontostands:
\`Endkontostand ≈ aktueller Kontostand + (fester Monatssaldo × Restmonate) + (erwartete Heimspiel-Einnahmen × Restheimspiele)\`

- **Restmonate:** aus aktuellem Datum bis Saisonende (UTC-basiert).
- **Erwartete Heimspiel-Einnahme:** \`erwartete Zuschauer × (Ticketpreis + Catering + Fanartikel + Programm)\` zum laufenden Preisniveau; TV kommt über den Monatssaldo.
- Zusätzlich werden erwartete Gesamt-Einnahmen und -Ausgaben separat ausgewiesen.

## Budget-Aufteilung
Transferbudget (Spielerkäufe) und Gehaltsbudget (Wochenlohnsumme) werden getrennt dargestellt, damit Investitionen in Ablöse und in laufende Gehälter unabhängig planbar sind.`,
  },
  {
    id: 'finance-catering',
    category: 'finance',
    title: 'Catering & Betriebsformen (Würstchenbuden)',
    keywords: ['catering', 'jahresvertrag', 'caterer', 'würstchen', 'imbiss', 'getränke', 'betriebsform', 'eigenbetrieb', 'umsatz', 'verpachtung', 'pacht', 'pro-kopf', 'spieltag'],
    body: `## Catering / Würstchenbuden
## Deine Entscheidung je Saison: Eigenbetrieb oder Jahresvertrag
Unter **Finanzen › Marketing** bieten dir zu jeder Saison drei Caterer einen **Jahresvertrag** mit fester Summe an – mal über, mal unter dem, was der Eigenbetrieb voraussichtlich bringt (die Box zeigt den Erwartungswert und die Spanne je nach Zuschauern). Bis zum **31. Juli** wählst du: **Eigenbetrieb** (Erlös je Besucher, hohe Fixkosten – läuft die Saison gut und kommen viele Zuschauer, verdienst du mehr) oder einen **Vertrag** (feste Summe in Monatsraten, kaum Kosten – du bist gegen leere Ränge abgesichert, verschenkst aber den Mehrerlös einer starken Saison). Ohne Wahl bleibt der Eigenbetrieb; zur nächsten Saison gibt es neue Angebote. Die Betriebsformen unten gelten weiter für die KI-Vereine und ältere Spielstände bis zum nächsten Saisonwechsel.

Catering ist eine **ausbaubare Einrichtung** (Bereich **Gelände**, 5 Stufen) mit eigenem Icon. Der Erlös entsteht **pro Heimspiel**:
\`Zuschauer × Netto-pro-Kopf\` (era-skaliert, 1975-Basis). Die **Betriebsform** wählst du im Bereich **Marketing** oder direkt an der Catering-Einrichtung im **Gelände**.

## Die drei Betriebsformen
- **Eigenbetrieb:** höchster Pro-Kopf-Erlös, aber die höchsten monatlichen Fixkosten.
- **Umsatzbeteiligung:** mittlerer Pro-Kopf-Erlös, mittlere Fixkosten.
- **Verpachtung:** niedrigster Pro-Kopf-Erlös, dafür kaum Fixkosten und eine **feste Monatspacht** als planbare Einnahme.

## Netto-Erlös pro Besucher (DM, 1975-Basis) je Stufe 1..5
| Betriebsform | St.1 | St.2 | St.3 | St.4 | St.5 |
|---|---|---|---|---|---|
| Eigenbetrieb | 0,60 | 0,85 | 1,10 | 1,35 | 1,60 |
| Umsatzbeteiligung | 0,45 | 0,62 | 0,80 | 0,98 | 1,18 |
| Verpachtung | 0,20 | 0,28 | 0,36 | 0,44 | 0,52 |

## Monatliche Fixkosten (DM, 1975-Basis) je Stufe 1..5
| Betriebsform | St.1 | St.2 | St.3 | St.4 | St.5 |
|---|---|---|---|---|---|
| Eigenbetrieb | 3.000 | 4.500 | 6.500 | 9.000 | 12.000 |
| Umsatzbeteiligung | 1.500 | 2.200 | 3.000 | 4.200 | 5.500 |
| Verpachtung | 800 | 1.100 | 1.500 | 2.000 | 2.600 |

## Monatspacht (nur bei Verpachtung, DM 1975-Basis) je Stufe 1..5
\`4.000 · 6.000 · 8.000 · 11.000 · 14.000\` DM/Monat (als Einnahme im Bucket **catering** gebucht).

## Faustregel
Große Vereine mit hoher Auslastung profitieren stärker vom **Eigenbetrieb** (viele Besucher × hoher Pro-Kopf-Erlös), kleine Vereine fahren mit **Verpachtung** risikoärmer (feste Pacht, kaum Fixkosten).`,
  },
  {
    id: 'finance-epochs',
    category: 'finance',
    title: 'Finanzen im Wandel der Epochen — TV, Vermarktung, Marke',
    keywords: ['tv', 'fernsehgelder', 'vermarktung', 'hospitality', 'marke', 'sponsoring', 'epoche', 'strahlkraft', 'erbe', 'altschulden', 'startjahr', 'fairplay', 'ffp', 'lizenz', 'schulden', 'zinsen', 'marktwert', 'gehaltsquote'],
    body: `## Der Erlös-Mix verschiebt sich
1975 lebt ein Verein vom Stadion: rund 60 % des Umsatzes sind Eintritt, Catering und Programmhefte. Ab Ende der 1980er wachsen die **TV-Gelder** (Privatfernsehen, Pay-TV), ab den 2000ern **Vermarktung** (Lizenzen, Partner) – Logen und Business-Seats zählen als Eintritt ihrer Platzkategorie. Jede Erlösart wächst deshalb unterschiedlich schnell. Seit 2014 folgen die Anteile den echten Zahlen der deutschen 1. Liga (bpb, Wirtschaftsbericht des Ligaverbands); der Rest bis 100 % sind Transfererlöse und Sonstiges:

| Jahr | Spieltag | TV | Vermarktung |
|---|---|---|---|
| 1975 | 60 % | 7 % | 24 % |
| 1992 | 42 % | 22 % | 29 % |
| 2000 | 26 % | 36 % | 31 % |
| 2014 | 20 % | 28 % | 30 % |
| 2024 | 12 % | 33 % | 28 % |

Die **Teuerung** insgesamt folgt dem Umsatz der deutschen 1. Liga (2010 1,8 Mrd. €, 2020 3,8 Mrd. €, 2024 5,12 Mrd. €; Corona geglättet) und gilt für alle Länder gleich.

## TV-Gelder (zentrale Vermarktung)
- Zu Saisonbeginn wird der TV-Topf der Liga verteilt und **monatlich** ausgezahlt. 1975 umfasst er 4,2 Mio. DM für die 1. Liga (das öffentlich-rechtliche Fernsehen zahlte 4,8 Mio. für die 1. Liga), heute über eine Milliarde Euro.
- Die Größe des Topfs folgt den echten Rechteverträgen (1. Liga ≈ 80 %): 1984/85 rund 8 Mio. DM, 1988/89 (Privatfernsehen) 32, 1992/93 (Samstagsshow im Privatfernsehen) 116, 1997/98 204, 2000/01 (Mediengruppe) rund 555 Mio. DM; 2006/07 ≈ 330 Mio. €, 2017/18 mit Auslandsrechten über 1,1 Mrd. €, 2024/25 ≈ 1,17 Mrd. €. Die Pleite der Mediengruppe 2002/03 drückt den Topf vorübergehend.
- Die Verteilung richtet sich nach **Liga** (2. Liga ein Fünftel bis ein Viertel, darunter wenig) und dem **Tabellenplatz der Vorsaison**. Bis 1990 fast gleichmäßig (15 % leistungsabhängig), ab 2000 zu 35 %, ab 2017/18 (vier Säulen) zu 50 % – der Meister bekommt dann gut das Doppelte des Letzten.

## Marke: regional, national, international
- Jeder Verein hat eine **Marke** aus drei Werten (0–100). Sie wächst mit Tabellenplätzen, Titeln, Pokalsiegen und Europapokal-Erfolgen und kehrt langsam zu dem Niveau zurück, das der Ruf erwarten lässt.
- Die **internationale Bekanntheit** zählt anfangs kaum, wird aber über die Jahrzehnte immer wichtiger (Globalisierung).
- Die Marke bestimmt die **Reichweite** im Sponsoring (siehe **Sponsoring & Werbung**), multipliziert **Fanartikel** und die **Vermarktung** (Lizenzen). International bekannte Vereine verkaufen außerdem **Fanartikel weltweit** (Lizenzen, Versand): eine echte Weltmarke 2024 bis rund 130 Mio. € im Jahr, ein bekannter Klub der 1. Liga eher 5–15 Mio. €. Alle Klubs der 1. Liga zusammen setzen 2024/25 rund 300 Mio. € mit Fanartikeln um (echt 285 Mio. €, gut 5 % des Umsatzes).

## Strahlkraft: Erfolg über Jahrzehnte
- Wer einen Verein über viele Jahre erfolgreich führt, baut ein **Erbe** auf: mehr Fans im ganzen Land, mehr Zuschauerpotenzial, einen größeren Markt für Logen und Business-Seats, mehr Trikotverkäufe und Sponsoren. Jede Saison in der 1. Liga zählt (Meister am meisten, Tabellenmitte wenig), dazu Titel und Europapokalsiege; ältere Spielzeiten verblassen (Halbwertszeit gut 13 Jahre).
- Die **Strahlkraft** ist ein Faktor zwischen 0,85 und 1,5 gegenüber dem Mittel der eigenen Liga-Ebene – der Durchschnitt bleibt gleich, nur die Spitze setzt sich ab, und auch ein Dauermeister kommt nicht über das Anderthalbfache hinaus.
- Spielzeiten **vor deinem Spielbeginn** zählen nur zu 40 %: Wer 1975 beginnt und einen Verein fünf Jahrzehnte oben hält, verdient 2025 spürbar mehr als derselbe Verein, den man erst 2025 übernimmt. Für die KI-Vereine gilt dieselbe Regel.
- Sichtbar im **Markenfaktor** (Sponsoring, Fanartikel).

## Startjahr und Altschulden
- Spieltagserlöse, Fanartikel und Startguthaben sind für jedes Startjahr an echten Größen geeicht (Umsatz der 1. Liga ohne Transfers: Median 1975 ≈ 4,5 Mio. DM, 2025 ≈ 165 Mio. €). Ein späterer Start beginnt mit weniger Kasse (heute ≈ 10–15 % des Umsatzes statt eines Viertels).
- Vereine, die im Startjahr nachweislich hoch verschuldet waren (etwa Dortmund 2005, Gelsenkirchen 2009, Manchester Rot nach der fremdfinanzierten Übernahme, Valencia, Barcelona 2021), beginnen mit einem Kredit **„Altschulden“** – Zins und Tilgung gehen jeden Monat vom Konto ab.

## Europapokal
- 1975 verdient ein Verein im Europapokal vor allem an den **Heimspielen** (volle Ränge); die Prämien sind klein. Prämien und **Startgelder** wachsen mit der Wirtschaft. Ab 1992 (Meisterliga mit Gruppenphase) steigen die Prämien im Landesmeister-Wettbewerb bis 2000 auf das Fünffache, in den anderen Wettbewerben auf das Doppelte. Mit der Gruppenphase der Meisterliga kommen hohe **Startgelder** dazu: Ein Teilnehmer bekommt 1999/2000 rund 8 Mio. €, heute rund 45 Mio. € schon fürs Dabeisein, international bekannte Vereine über Marktpool und Koeffizient bis knapp das Doppelte (München Rot 2024/25 insgesamt 106 Mio. € bis zum Viertelfinale); im Europa-Pokal ab der Gruppenphase 2004 und der Kontinental-Liga 2009 deutlich weniger. Europäischer Erfolg ist damit der stärkste Hebel für eine Dynastie – garantiert aber nichts.

## Preisschilder und Kontostand
- **Gehälter, Marktwerte und das Transferbudget** sind Preisschilder in 1975-Werten und werden mit dem Spieljahr hochgerechnet angezeigt und gebucht. Der **Kontostand** ist nominal.
- **Marktwerte** werden zu jeder Saison neu bewertet: Bis 1990 verdoppelt sich der Wert alle fünf Stärkepunkte; danach zieht der Markt die Spitze auseinander (Bosman, Fernsehgeld), ab 2020 verdoppelt er sich etwa alle dreieinhalb Punkte. Junge Spieler mit Luft nach oben sind teurer, ältere günstiger.
- Das **Transferbudget** legt der Vorstand zu Saisonbeginn fest: je nach Vertrauen 40–90 % des Polsters über einer Reserve von einem Viertel des Jahresumsatzes.

## Schulden, Lizenz, Finanzielles Fairplay
- Ein **negativer Kontostand** kostet monatlich Zinsen (etwa 8 % im Jahr).
- Liegt der Kontostand am Saisonende unter **−40 % des Jahresumsatzes**, gibt es die Lizenz nur mit **Transfersperre**.
- Ab **2011/12** gilt das **Finanzielle Fairplay**: Liegt das Ergebnis der letzten drei Saisons mehr als 5 % des Umsatzes im Minus, folgt eine Verwarnung, beim zweiten Verstoß eine Transfersperre.

## Die anderen Vereine wirtschaften mit
- KI-Vereine passen ihre Gehälter dem Umsatz an (Gehälter, Stab und Prämien zusammen gut zwei Drittel des Vorjahresumsatzes; wer viel Geld auf dem Konto hat, zahlt deutlich mehr, ab Bosman 1996 etwas mehr als vorher), verkaufen bei Schulden Spieler, investieren Überschüsse in Gelände und Stadion und geben ein **Transferbudget** frei. Als Reserve bleibt rund **ein Zehntel des Jahresumsatzes**; vom Überschuss darüber fließt ein Viertel in Gelände und Stadion (Ränge nur, wenn das Stadion fast voll ist; verschuldete Vereine bauen teure Einrichtungen zurück), vom Rest werden 85 % zum Transferbudget ( Trainer mit Einkaufs-Philosophie bekommen mehr, solche mit Jugend-Philosophie weniger). Wofür es ausgegeben wird, entscheidet die Kaderplanung (siehe **Kaderplanung der KI-Vereine**). Geld bleibt nicht einfach auf dem Konto liegen – auch die Konkurrenz wird stärker, wenn sie erfolgreich ist.
- Jeder KI-Kader hält **zwei Torhüter**: Beendet einer seine Karriere oder wird verkauft, holt der Verein vor allen anderen Wechseln Ersatz (Ersatztorwart eines Liga-Rivalen oder aus dem Ausland, bei leerer Kasse ablösefrei).`,
  },
  {
    id: 'sponsor-events',
    category: 'finance',
    title: 'Sponsoren: Stimmung, vorzeitige Verlängerung und Ereignisse',
    keywords: ['sponsor', 'stimmung', 'verlängern', 'vorzeitig', 'abwerben', 'abwerbeangebot', 'herausforderer', 'schieflage', 'krise', 'aufstockung', 'skandal', 'sonderprämie', 'ereignis', 'partner', 'verhandlungstisch', 'überbieten'],
    body: `## Stimmung der Partner
Jeder Sponsor des eigenen Vereins hat eine **Stimmung**: verärgert, enttäuscht, abwartend, zufrieden oder begeistert (fünf lila Segmente, nie als Zahl). Sie ändert sich jeden Monat ein Stück und folgt dem Abschneiden gegen die Erwartung, der Stimmung im Umfeld, der Fernsehpräsenz, erfüllten oder verpassten Pflichtreisen, Fan-Kritik an umstrittenen Partnern, verfehlten Mindestplatzierungen und deinem **Ruf bei Sponsoren**. Was sie gerade bewegt, zeigt der Zeiger über der Stimmung in der Kategorie des Partners (Finanzen › Sponsoring).

## Vorzeitig verlängern
Begeisterte Partner bieten von sich aus an, schon vor dem letzten Vertragsjahr zu verlängern – mit mehr Geld ab der nächsten Saison. Du darfst auch selbst fragen: einmal je Saison und Partner („Vorzeitig verlängern anfragen“). Zufriedene Partner machen ein Angebot, alle anderen wollen abwarten. Im letzten Vertragsjahr kommt wie bisher im Januar das normale Verlängerungsangebot.

**Verhandeln** öffnet den Verhandlungstisch wie bei jedem Sponsor: mehr Geld, eine andere Laufzeit, weitere Prämien, Klauseln streichen oder eine Verlängerungsoption. Begeisterte Partner geben eher nach; sagt der Partner zu, ist die Verlängerung unterschrieben.

## Abwerbeangebot
Ist der Verein mehr wert geworden, als ein Vertrag zahlt, wirkt ein Partner unzufrieden oder steckt er in der Krise, meldet sich ein **Herausforderer**: Er bietet einen Aufschlag (je nach Epoche bis etwa 60 %) und übernimmt die Ablöse an den bisherigen Partner. Das Fenster zeigt beide nebeneinander.
- **Annehmen** ist sicher: Der neue Vertrag gilt sofort, der alte Partner geht verärgert.
- **Verhandeln** öffnet den Verhandlungstisch mit beiden Firmen: zwei Spalten mit ihren Angeboten, eine Forderung an beide. Verhandelbar sind alle Vertragspunkte – Jahresbetrag, Laufzeit, alle Prämien, Klauseln streichen, Verlängerungsoption und Gegenleistungen. Wer überboten wird, legt nach, solange seine Grenze es erlaubt; der bisherige Partner hat dabei mehr Spielraum, je zufriedener er ist. Zu hohe Forderungen kosten Geduld, bei leerer Geduld steigt eine Firma aus. Du nimmst jederzeit ein Angebot an oder entscheidest später.
- **Verhandlungsart** – vor der ersten Forderung wählst du links am Tisch: **Mit beiden zugleich** heißt eine Forderung an beide; sie überbieten sich eher. Aber jede Firma hat eigene Vorlieben (Laufzeit, eine Prämie, die sie nicht mag, eine Klausel, die ihr wichtig ist) – passt die gemeinsame Forderung nicht dazu, schwindet ihre Geduld schneller. **Getrennte Angebote** heißt: Jede Firma bekommt ihre eigene Forderung und hat eigene Runden; oben wählst du, mit wem du sprichst. Niemand legt dann von selbst nach.
- **Ablehnen**: Du hältst zum bisherigen Partner. Er ist dankbar, dein Ruf bei Sponsoren steigt.
- **Später entscheiden**: Das Fenster schließt, die Entscheidung wartet bis zur Frist.

## Weitere Ereignisse
- **Schieflage**: In Wirtschaftskrisen (Ölkrise, Anfang der 1980er, 1993, Internetblase, Finanzkrise, Pandemie, Energiekrise) bitten Partner der betroffenen Branchen um eine Kürzung. Wer hilft, gewinnt einen treuen Partner; wer auflöst, wirkt hart.
- **Will weniger zahlen**: Verärgerte Partner wollen kürzen, sonst steigen sie zum Saisonende aus.
- **Aufstockung**: Begeisterte Partner zahlen mehr für ein zusätzliches Freundschaftsspiel je Saison.
- **Skandal**: Festhalten, Entschädigung fordern oder ohne Ablöse beenden.
- Meldungen ohne Entscheidung: Sonderprämie, Trikotverkauf über Plan (Ausrüster), Fan-Protest gegen umstrittene Partner, Übernahme des Partners.

Abwerbeangebote und Schieflagen kommen als Fenster, alles andere in der Box **Ereignisse** der jeweiligen Kategorie und als Nachricht. Läuft eine Frist ab, entscheidet der Partner selbst (bei der Schieflage kürzt er, ein Abwerbeangebot wird zurückgezogen). In den 1970ern bewegt sich wenig, ab den 1990ern mehr, ab 2008 am meisten.`,
  },
  {
    id: 'finance-contracts',
    category: 'finance',
    title: 'Sponsoring & Werbung: Partner-Pyramide, Klauseln, Verhandlung',
    keywords: ['sponsoring', 'trikot', 'brust', 'ärmel', 'ausrüster', 'banden', 'led', 'werbung', 'vertrag', 'laufzeit', 'klausel', 'katar', 'trainingslager', 'wetten', 'krypto', 'tabak', 'premium', 'partner', 'verhandlung', 'prämie', 'abstieg', 'exklusiv'],
    body: `## Werbeflächen nach Epochen
Jede Fläche ist ein eigener Vertrag mit Partner, Branche, Herkunftsland, Jahreswert, Laufzeit, Prämien und Klauseln (Finanzen › Sponsoring).

| Fläche | ab | Hinweis |
|---|---|---|
| Trikot-Brust | 1975 | seit Braunschweig 1973 (Spirituosen-Hersteller) |
| Ausrüster | 1975 | erst ab den 1990ern viel Geld |
| Banden | 1975 | Wert = Zuschauer × TV-Präsenz, ab 2010 LED (+20 %) |
| Regionalpartner | 1975 | 2–4 kleine Partner, in den unteren Ligen das Rückgrat |
| Premium-Partner | 1990 | 1 → 3 Plätze (1. Liga) |
| Trainingsanzug & Kollektion | 1994 | 1. und 2. Liga |
| Co-/Exklusivpartner | 1995 | 2 → 6 Plätze |
| Nachwuchs-Partner | 2001 | Teil zweckgebunden für den Jugendetat |
| Wettpartner | 2005 | 2006–2011 verboten, ab 2012 mit Lizenz |
| Digitalpartner | 2012 | Technologie, Streaming |
| Ärmel | 2017/18 | vorher vermarktete die Liga den Ärmel |
| Krypto/NFT | 2021–22 | Einbruch nach der FTX-Pleite im November 2022 |

## Zum Spielstart: alle Verträge offen

Dein Vorgänger hat alle Werbeflächen vergeben – du übernimmst diese Verträge. Bis zum **31. August** des Startjahres (mindestens 45 Tage) darfst du über **jeden** davon neu verhandeln. Darauf weist dich zum Start eine Nachricht hin.

- **Neu verhandeln:** Jeder bisherige Partner hat ein Angebot hinterlegt (Zusatz „Neuverhandlung“). Annehmen oder am Verhandlungstisch nachbessern – die neuen Bedingungen gelten **sofort**, nicht erst ab der nächsten Saison.
- **Neu vergeben:** Ein übernommener Vertrag lässt sich in dieser Zeit **ohne Ablöse** auflösen. Danach melden sich neue Interessenten für die freie Fläche.
- **Nichts tun:** Die Verträge laufen einfach weiter. Nach der Startphase gelten sie wie unterschrieben, eine Auflösung kostet wieder den halben Restwert.

Namensrechte am Stadion (ab 2000) verkaufst du im Reiter **Namensrechte**. Rechtsform & Investor stehen unter Verein › Verein, Lizenz & Schulden sowie Kredite, Bonität, Fan-Anleihe und Börsengang unter Finanzen › Kredite, die Einnahmen und Ausgaben der letzten Jahre unter Finanzen › Bilanz.

## Die Seite Sponsoring
Die Reiter folgen den Kategorien: **Übersicht** (Sponsoring pro Jahr, freie Flächen, offene Angebote, auslaufende Verträge und alle Flächen auf einen Blick, je Kategorie eine Zeile mit Karten), **Trikot** (Brust, Ausrüster, Ärmel), **Premium**, **Nebensponsoren**, **Lokal**, **Banden** (Banden und Wettpartner) und **Stadion** (Stadionname und Tribünennamen). Im Reiter **Stadion** wählst du per Klick den Stadionnamen oder eine Tribüne; die Box darunter zeigt alles direkt: Vereinslegende wählen und Tribüne benennen, Sponsorangebote für den Tribünennamen annehmen, alten Namen wiederherstellen. Angebote (Stadionname und alle Werbeflächen) haben zwei Knöpfe: **Verhandeln** führt an den Verhandlungstisch, wo du auch unterschreibst, **Ablehnen** schickt die Firma weg. Vereinslegenden ernennst du in einem eigenen Fenster, erreichbar hier und unter Verein › Erfolge › Ruhmeshalle: links die **Ehrenwand** mit 11 Plätzen, rechts die Kandidaten (mindestens 120 Pflichtspiele), jeder mit Gesicht, Jahren im Verein, Spielen, Toren und den **Titeln**, die der Verein in seinen Saisons gewann (Saisons mit mindestens 8 Einsätzen). Alle Beträge sind **pro Jahr**. Jede Kategorie zeigt links ihre Verträge mit Stimmung, Laufzeit, Betrag pro Jahr, **Prämien max.** (höchstmögliche Erfolgsprämien einer Saison: Meister, Pokal, Europapokal-Sieg, Klassenerhalt) und Lage – freie Plätze als hellrote Zeile, Flächen einer späteren Epoche blass –, rechts oben die Angebote mit **Unterschreiben** und **Verhandeln** und rechts unten ihre Ereignisse. Ein **roter Punkt** am Reiter zeigt, dass in dieser Kategorie ein Platz frei ist. Rechtsklick auf einen Partner bietet auch **Vorzeitig verlängern anfragen** (einmal je Saison und Partner, nicht im letzten Vertragsjahr). **Linksklick** auf ein Logo, eine Bande oder Tribüne öffnet die Karteikarte mit allen Daten und Aktionen, **Rechtsklick** (Touch: lange drücken) ein Menü: Annehmen, Verhandeln, Ablehnen, Option ziehen, Auflösen, Namensrechte verkaufen bzw. verhandeln. Alle Firmen und ihre Logos sind erfunden – Ähnlichkeiten mit echten Marken sind nicht gewollt. Die Logos werden aus Name, Branche und Jahrzehnt gezeichnet (später teils als Bild). Ältere Spielstände mit früheren Firmennamen werden beim Laden auf die heutigen Namen umgestellt.

## Was ein Vertrag wert ist
- Grundlage ist der Marktwert der Fläche für einen durchschnittlichen Verein der 1. Liga in diesem Jahr (1975 Brust ≈ 0,25 Mio. DM, 2024 ≈ 9 Mio. €).
- Darauf wirkt die **Reichweite**: regionale Marke (Regionalpartner), nationale Marke (Brust, Banden, Premium) oder weltweite Strahlkraft (Ausrüster, Ärmel, Digital). Je weiter die Globalisierung, desto stärker zählt Größe (1975 Reichweite^1,25, ab 2020 ^2,5): Ein Weltverein bekommt heute ein Vielfaches des Durchschnitts – München Rot nahm 2024/25 240 Mio. € mit Sponsoring ein.
- Unterklassige Vereine wachsen nur anteilig mit (wie bei Trikot und Banden früher).
- Werte stehen in 1975-Basis und steigen mit der Inflation – nicht mit dem schnelleren Werbemarkt. Lange Verträge werden deshalb mit der Zeit günstig für den Sponsor; die Verlängerung bringt dann den Sprung.

## Branchen im Wandel
1970er Spirituosen und Brauereien, 1980er Unterhaltungselektronik, ab 1992 Telekommunikation, ab 1998 Energie und IT, ab 2000 Fluggesellschaften, ab 2011 Staatsfonds und Tourismus vom Golf, ab 2012 Wettanbieter, 2021/22 Krypto. **Regulierung:** Tabak nur auf Banden (Fernsehwerbung seit 1975 verboten), ab 2007 gar nicht mehr; Spirituosen ab 2000 nicht mehr auf dem Trikot; Wettanbieter 2006–2011 untersagt. Ein Verbot beendet laufende Verträge zur neuen Saison. Im März 2022 enden alle Verträge mit russischen Energiekonzernen.

## Sponsoren im Ausland
Spielst du in **England** (auch Schottland, Wales, Nordirland), **Italien, Spanien, Frankreich, den Niederlanden, Portugal oder Belgien**, kommen die meisten Angebote von Firmen aus deinem Land: Regionalbrauerei, Sparkasse, Supermarktkette, Versicherer, ab den 1990ern Mobilfunk, später Energie, Online-Handel und Fluggesellschaften – je Epoche wie in Deutschland. Dazu kommen internationale Konzerne (Japan, USA, Golfstaaten, Schweiz …), die in jedem Land werben, aber nur bei Vereinen mit Strahlkraft. Firmen, die nur im eigenen Land werben, findest du im Ausland nicht. In den übrigen Ländern vermarktest du wie in Deutschland.
Die Regeln gelten je Land: **Frankreich** verbietet ab 1991 Alkohol- und Tabakwerbung im Sport ganz (Loi Évin), **Spanien** Spirituosen ab 1988. **Wettanbieter:** in England erlaubt, in Italien bis 2018, in Spanien bis 2020, in Frankreich ab 2010, in Portugal ab 2015, in Belgien bis 2024, in den Niederlanden nur 2021–2024.

## Klauseln
- **Pflicht-Trainingslager / Pflicht-Sommerreise im Herkunftsland:** Katar (ab 2011, nur für Vereine, die Doha buchen dürfen), VAE, Türkei; China, Japan, Korea, USA mit Sommertour. Erinnerung sechs Wochen vorher; findet das Lager woanders statt, kostet es **25 % des Jahreswerts** Vertragsstrafe. Der Sponsor zahlt für die Klausel rund 12 % mehr.
- **Freundschaftsspiel beim Sponsor:** einmal im Winter, Einnahme, Spieler etwas müde.
- **Abstieg:** Ausstieg oder Kürzung um 30–50 %, solange der Verein unten spielt.
- **Mindestplatzierung** (Topklubs): unter Platz 4 bzw. 6 sinkt der Wert in der nächsten Saison.
- **Exklusivität:** kein zweiter Partner derselben Branche.
- **Verlängerungsoption:** du kannst im letzten Jahr um zwei Saisons verlängern (+10 %).
- **Jugend:** Fällt der Jugendetat unter die Zweckbindung, zieht sich der Nachwuchs-Partner zurück.
- **Umstrittene Partner** (Tabak, Wetten, Krypto, Golfstaaten, ab 2014 russische Energie): Sie zahlen mehr, aber die Fan-Stimmung leidet bei der Unterschrift und jeden Monat – heute stärker als 1980.
- **Erfolgsprämien:** Meister, Pokal, Europapokal, Klassenerhalt – am Saisonende gebucht.

## Verhandlung
Jedes Angebot kannst du annehmen, ablehnen oder verhandeln. **Verhandeln** öffnet den **Verhandlungstisch** – derselbe Aufbau wie bei Spielern und Mitarbeitern (siehe „Der Verhandlungstisch“): links der Sponsor mit Logo, Branche, Land, Image, Reichweite deines Vereins und Marktwert der Fläche, in der Mitte die Verhandlungsposition und die Vertragspunkte (**Jahresbetrag, Laufzeit, Erfolgsprämien, jede Klausel einzeln, Verlängerungsoption**), rechts Stimmung, Gespräch und was der Vertrag bringt. Hier sind die Rollen vertauscht: **Du forderst, der Sponsor bietet.** Er rechnet dein Paket in Kosten pro Jahr – eine gestrichene Klausel kostet ihn ihren Wert (Pflichtreise 12 %, Exklusivität 10 %, Mindestplatzierung 8 % …), eine verlangte Verlängerungsoption 4 %, höhere Prämien nach deiner Erfolgsaussicht; eine längere Laufzeit ist ihm etwas wert. Bis zu seiner verdeckten Obergrenze (je interessierter, desto höher) unterschreibt er, darüber macht er einen Gegenvorschlag; Kernklauseln gibt er erst spät oder nie her, Image- und Jugendklauseln sind fest. Höchstens **vier Runden**; ist die Geduld aufgebraucht, **zieht er sein Angebot zurück**. Brichst du selbst ab, bleibt das Angebot zu seinen letzten Bedingungen bestehen. Auch die **Namensrechte am Stadion** verhandelst du dort (Jahresbetrag und Laufzeit 3–10 Jahre); nach einem Abbruch meldet sich die Firma einige Monate nicht. Im **Januar** melden sich Partner im letzten Vertragsjahr mit einem Verlängerungsangebot; neue Konditionen gelten ab der nächsten Saison. Für freie Flächen kommen im Lauf der Saison neue Interessenten.

## KI-Vereine
Sie füllen freie Flächen zu Saisonbeginn mit dem besten von zwei Angeboten, ziehen Verlängerungsoptionen und unterliegen denselben Abstiegs-, Prämien- und Verbotsregeln.

## Betrieb & Vermarktung (Ausgaben)
Vermarktung kostet: Wareneinsatz der Fanartikel (35 %), Betreuung der Sponsoren (5 % 1975 → 12 % ab 2010) und eine wachsende Geschäftsstelle mit Beratern und Reisen (0 → 5 % des Umsatzes). Große Marken haben davon mehr – ihre Personalquote liegt deshalb niedriger (München Rot 2024/25: Personal 47 % des Umsatzes ohne Transfers).`,
  },
  {
    id: 'tickets-sales',
    category: 'finance',
    title: 'Kartenverkauf',
    keywords: ['kartenverkauf', 'ticket', 'tickets', 'eintritt', 'eintrittspreis', 'tribüne', 'haupttribüne', 'gegentribüne', 'hinter dem tor', 'ecke', 'topzuschlag', 'topspiel', 'rabatt', 'preiskategorie', 'prognose', 'spanne', 'zuschauer'],
    body: `## Die Seite
**Verein → Kartenverkauf** (auch über die Kassen auf der Stadionseite): oben die **Heimspiele der Saison als Fotokarten** – sechs auf einmal, beginnend mit den zwei letzten gespielten, weitere über die Pfeile. Jede Karte zeigt Gegner, Datum, Wettbewerb, Zuschauer (gespielt: Ist-Wert, sonst die erwartete Spanne) und die Auslastung. Das Etikett oben rechts ist die **Preiskategorie**; bei kommenden Spielen schaltet ein Klick darauf um (automatisch → Normal → Top → Rabatt). Ein Klick auf die Karte wählt das Spiel für die Prognose in den Eintrittspreisen. Darunter drei Boxen: die **Übersicht** mit Zuschauerschnitt, letzter Saison, Platz in der Zuschauertabelle der Liga, Fanbasis, Kapazität und Draufsicht des Stadions, die **Eintrittspreise** je Tribüne und die **besonderen Preise**.

## Acht Tribünen
Die 14 Blöcke des Stadions sind zu acht Tribünen zusammengefasst: **Haupttribüne** (3 Blöcke, West), **Gegentribüne** (3, Ost), **Hinter dem Tor 1** (2, Nord), **Hinter dem Tor 2** (2, Süd) und die **Ecken 1–4** (die Kurven, im Uhrzeigersinn ab Nordwest). Gebaut wird weiter blockweise auf der Stadionseite; die Tribünen sind nur die Einteilung für die Preise. In der Draufsicht zeigt jede Tribüne beim Überfahren ihre Kapazität und ob gerade gebaut wird.

## Preise je Tribüne
Jede Platzart (Steh, Sitz offen, Sitz überdacht, ab 1988 Premium, Business, ab 1985 Logen) kann auf jeder Tribüne einen eigenen Preis haben; „Alle Tribünen“ setzt eine Platzart überall gleich. Der Gästeblock hat einen Preis. Die Nachfrage einer Platzart richtet sich nach dem Mittel der Tribünenpreise (nach Plätzen gewichtet); verkauft wird zuerst auf den günstigeren Tribünen – eine teure Haupttribüne bleibt also eher leer als die Ecken. Solange alle Tribünen den Preis der Platzart haben, rechnet das Spiel genau wie ohne Tribünen.

## Preiskategorie je Spiel
Jedes Heimspiel hat eine Preiskategorie: **Normal**, **Top** (Zuschlag, Standard +25 %) oder **Rabatt** (Standard −25 %). Ein Klick in der Spielliste schaltet automatisch → Normal → Top → Rabatt. Automatisch heißt: Topzuschlag gegen die besten Mannschaften der Tabelle (einstellbar, vor dem 1. Spieltag nach Ansehen) und – wenn eingeschaltet – Rabatt gegen Gegner aus tieferen Ligen (Pokal). Zuschlag und Rabatt gelten für Steh-, Sitz-, Premium- und Gästeplätze; Business-Seats und Logen laufen über Saisonverträge. Höhere Preise verkaufen weniger Karten (Elastizität wie bei den Platzkategorien).

## Prognose als Spanne
Für jedes kommende Heimspiel siehst du je Tribüne und Platzart eine Spanne, z. B. „Stehplätze Hinter dem Tor 1: 7.800–9.400“. Der tatsächliche Verkauf liegt **gleichmäßig verteilt** in der Spanne – mal am unteren, mal am oberen Ende, mal dazwischen, nie systematisch in der Mitte – und in etwa **jedem zehnten Fall knapp außerhalb**. Die Breite hängt ab von:
- **Mitarbeitern:** Kaufmännischer Leiter, Marketing-, Event-, CRM-Manager und Datenanalyst machen sie bis zu 55 % enger.
- **Unsicherheit:** Derby (+20 %), Pokal (+10 %) bzw. Europapokal (+15 %), Wetterbericht mehr als fünf Tage vor dem Spiel noch offen (+25 %) bzw. Regen/Schnee (+10 %), weniger als drei ausgewertete Heimspiele (+20 %).
Änderst du Preise oder ändert sich der Zuspruch, wandert die Spanne mit. Am Spieltag wird die Spanne gespeichert; nach dem Spiel steht der Ist-Wert daneben („unteres Ende“, „über der Spanne“ …), und die **Prognose-Bilanz** zählt, wie oft die Spannen gestimmt haben. Ausverkauft deckelt die Spanne oben bei den vorhandenen Plätzen.

## Dauerkarten und Freundschaftsspiele
Dauerkarten gibt es im Spiel (noch) nicht; Freundschaftsspiele bringen einen festen Erlös ohne Kartenverkauf.`,
  },
  {
    id: 'merchandise',
    category: 'finance',
    title: 'Fanartikel: Sortiment, Lager, Preise',
    keywords: ['fanartikel', 'merchandising', 'fanshop', 'trikot', 'replika', 'schal', 'wimpel', 'lager', 'rabatt', 'ladenhüter', 'beflockung', 'poster', 'video', 'megastore'],
    body: `Unter **Finanzen › Fanartikel** führst du den Fanshop deines Vereins selbst. KI-Vereine verkaufen weiter pauschal.

## Sortiment je Epoche
- **1975:** Schals & Mützen, Wimpel & Aufnäher (für die Kutte), Vereinsmagazin & Jahrbuch, Poster & Autogrammkarten, Bälle & Sportartikel, Vereinsschallplatte.
- **ab 1978:** Trikot-Replika – zuerst eine Randerscheinung, ab den 1980ern der Renner, später rund 40 % des Umsatzes.
- **ab 1980/1982:** Accessoires & Haushalt (Tassen, Feuerzeuge, Bettwäsche), Fankleidung (T-Shirts, Sweatshirts, Jacken).
- **1986–2016:** Video & DVD (Saisonrückblick).
Wimpel, Aufnäher, Hefte und Poster verlieren über die Jahrzehnte an Gewicht.

## Nachfrage
Die Nachfrage kommt aus denselben Größen wie bisher: **Zuschauer × Ruf × Fanshop-Stufe × Vermarktung der Epoche × Marke**. Zum **Richtpreis** und mit vollem Lager verkaufst du im Mittel genau so viel wie früher die Pauschale. Drei Viertel kaufen am Spieltag, der Rest als Nachverkauf in der Woche danach. Spitzenspieler und neue Stars heben Trikots und Poster um bis zu 15 %.

## Preis und Rabatt
- Preis in 5-%-Schritten zwischen 50 und 200 % des Richtpreises. Die Nachfrage reagiert deutlich: +30 % Preis ≈ −38 % Stück.
- **Rabatt** (bis 50 %) wirkt wie ein niedrigerer Preis und macht vor allem **Ladenhüter** verkäuflich.

## Einkauf und Lager
- **Stückpreise** folgen den Verbraucherpreisen, nicht den Fußball-Finanzen: ein Schal kostet 1975 12 DM, 1995 gut 22 DM. Trikots haben einen Markenaufschlag (≈ 55 DM 1978, ≈ 120 DM 1995, ≈ 85 € 2015, ≈ 100 € 2024). Dass der Fanartikelmarkt viel stärker wächst als die Preise, zeigt sich in **mehr verkauften Stücken**.
- Einkaufspreise liegen bei 30–45 % des Richtpreises; der Einkauf wird unter *Betrieb & Vermarktung* gebucht.
- **Mengenrabatt:** ab 250 Stück 3 %, ab 1.000 6 %, ab 3.000 10 %, ab 8.000 14 %, ab 20.000 18 %.
- **Lagerplätze** hängen an der Fanshop-Stufe (Vereinsgelände) und einem **Megastore** im Umfeld (+40 % je Stufe); sie wachsen mit dem Fanartikelmarkt. Ein Schal = 1 Platz, Ball 2, Fankleidung 1,5, Aufnäher/Poster 0,3.
- Ist ein Artikel ausverkauft, gehen Kunden leer aus (Statistik „Nicht lieferbar“).

## Ladenhüter
Bis 1989 gibt es alle zwei Jahre, danach jede Saison ein **neues Trikotmodell**. Restbestände werden zum Vorjahresmodell: Sie gehen nur noch schleppend weg, mit Rabatt deutlich besser. Oder du gibst sie einem **Restpostenhändler** (15 % des Einkaufspreises).

## Assistent
Ist der Assistent an (Standard), bestellt er montags nach, sobald ein Artikel unter vier Wochen Vorrat fällt, setzt auf Ladenhüter 30 % Rabatt und räumt Auslaufartikel ab.

## Trikots je Spieler
Seit **1995/96** tragen Fan-Trikots Namen und feste Rückennummern; gut sechs von zehn Trikots werden beflockt und dem Spieler zugerechnet. Vorher misst das Spiel die Beliebtheit über **Poster und Autogrammkarten**. Es zählen Stärke, Einsätze, Tore, Position (Stürmer vor Torhütern), Kapitänsbinde, Eigengewächs und Neuzugang (erste vier Monate).

## Was nicht im Fanshop steckt
Lizenzen und Versand an Fans im Ausland (*Fanartikel weltweit*, Sponsoring) sowie Megastore-/Online-Erlöse des Stadionumfelds werden weiter dort gebucht.`,
  },
  {
    id: 'finance-elasticity',
    category: 'finance',
    title: 'Platzkategorien, Ticketpreise und Nachfrage',
    keywords: ['ticket', 'ticketpreis', 'preis', 'elastizität', 'auslastung', 'zuschauer', 'nachfrage', 'referenzpreis', 'richtpreis', 'stehplatz', 'sitzplatz', 'business', 'business-seat', 'loge', 'logen', 'premium', 'gästeblock', 'gäste', 'vip', 'hospitality', 'rollstuhl', 'schätzung', 'marktforschung'],
    body: `## Sieben Platzkategorien
Jeder Platz im Stadion gehört zu einer Kategorie mit **eigenem Preis** und **eigener Nachfrage**:

| Kategorie | ab | Herkunft im Stadion | Richtpreis 1. Liga (Ruf 70) |
|---|---|---|---|
| Stehplätze | 1975 | Stehränge | 1975 ≈ 5,60 DM · 2024 ≈ 15 € |
| Sitzplätze (offen) | 1975 | Bänke/Schalensitze ohne Dach | 1975 ≈ 10,50 DM · 2024 ≈ 30 € |
| Sitzplätze (überdacht) | 1975 | Bänke/Schalensitze unter Dach (Teildach: halb) | 1975 ≈ 15 DM · 2024 ≈ 50 € |
| Premium-Sitze | 1988 | Komfortsitze | 1990 ≈ 45 DM · 2024 ≈ 90 € |
| Business-Seats | 1980 | VIP-Bereich eines Blocks (≈ 200 Plätze), ab 1992 ganze Business-Ränge | 1985 ≈ 90 DM · 2024 ≈ 360 € je Spiel |
| Logen | 1985 | Logen der Blöcke (≈ 11 Gäste) | 1990 ≈ 3.500 DM · 2024 ≈ 9.000 € je Spiel |
| Gästeblock | 1984 | 10 % der Plätze (im Europapokal 5 %), zuerst aus Stehplätzen | wie Stehplatz, etwas teurer |

Größere Vereine dürfen mehr verlangen (Fans wie der faire Preis nach Ruf, Business und Logen deutlich steiler). Das **Hospitality-Modul** des Stadionumfelds (VIP-Zelt, Business-Club, Premium-Hospitality) hebt Nachfrage (+6/15/25 %) und Preisbereitschaft (halb so viel) für Business-Seats und Logen. Ab 2002 sind 1 % der Sitzplätze Rollstuhlplätze (Pflicht, nur Anzeige).

## Unabhängige Nachfrage
- **Fans:** Zuschauerpotenzial des Vereins × Zuspruch (Erfolg, Stimmung) × Nachfrage der Epoche × Gegner × Derby. Aufgeteilt nach Vorlieben der Zeit: 1975 wollen 70 % stehen, 1998 noch 42 %, heute rund ein Drittel; Sitzplatz-Fans wollen zunehmend ein Dach; ab 1988 kommt ein kleiner Premium-Markt dazu. Gästefans hängen am Gegner (Ruf, Derby).
- **Business & Logen:** eigene, absolute Märkte aus Vereinsgröße, Marke, Wirtschaftskraft der Region (München, Frankfurt, Stuttgart … stärker; Ostdeutschland nach 1990 schwächer; in der DDR-Oberliga gar keine) und Reife des Hospitality-Markts (1980 kaum, ab den WM-Stadien 2006 voll). Wer mehr Business-Seats baut, als der Markt hergibt, bekommt leere Plätze – VIP lässt sich nicht beliebig stapeln.
- **Wetter:** Bei Regen bleiben offene Plätze leer (−18 %), überdachte sind gefragter.
- **Ausweichen:** Wer in seiner Kategorie keinen Platz bekommt, nimmt teils die Nachbarkategorie (Steh → Sitz, Sitz ↔ Tribüne, Business → Premium, Logen → Business).
- Das Potenzial hängt **nicht** an der Kapazität: Ein größeres Stadion zieht über Jahre neue Fans an (15 % je Saison), aber nur bis zur Obergrenze, die der Ruf hergibt.

## Preise und Elastizität
Nachfrage × (1 − Elastizität × (Preis/Richtpreis − 1)); günstiger als der Richtpreis lockt etwas mehr. Elastizität: Steh 0,6, Gäste 0,5, Sitz 0,75, Tribüne 0,8, Premium 0,95, Business 1,05, Logen 1,15 – teure Plätze reagieren stärker. Je teurer die Kategorie, desto mehr bringt der einzelne Platz: Ein Business-Seat erlöst ein Vielfaches eines Stehplatzes.
Die Preise wachsen jede Saison mit dem Richtpreis der Epoche mit (dein Preisniveau bleibt). Das Preisniveau der Fanplätze (Steh, Sitz, Tribüne, Gäste; Stehplätze zählen 1,5-fach) bestimmt die Fanstimmung.

## Nachfrage nur geschätzt
Unter **Verein → Kartenverkauf** siehst du den erwarteten Verkauf als **Spanne** je Spiel und Kategorie, nicht als genaue Zahl (siehe *Kartenverkauf*). Grundunschärfe: Kurve ±16 %, Sitzplätze ±20 %, Premium ±28 %, Business ±34 %, Logen ±40 %. Genauer wird es durch **Kaufmännischen Leiter, Marketing-/Sponsoringmanager, Stadion-/Eventmanager, Fan-Data/CRM-Manager und Datenanalyst** (je nach Qualität, zusammen höchstens −55 %) und durch Erfahrung: jedes Heimspiel, in dem die Kategorie **nicht** ausverkauft war, verrät mehr. Ausverkauft heißt nur: Die Nachfrage ist mindestens so groß wie das Kontingent.

## KI-Vereine
KI-Vereine haben keine Blöcke, aber Kontingente je Kategorie: Sie bauen ihren Platzmix jede Saison ein Stück in Richtung Epoche um (Sitzplatz-Boom ab den 1990ern, Business-Seats und Logen nach Nachfrage) und erhöhen Preise, wenn sie ausverkauft sind, oder senken sie bei leeren Rängen.

## Größenordnung
Ein Verein der 1. Liga nimmt 1975 je Heimspiel rund 150.000 DM Eintritt (≈ 70 % des Umsatzes inkl. Catering und Programm), ein Spitzenverein 2024 mit voller Arena rund 6–8 Mio. € (München Rot 2023: ≈ 121 Mio. € Spieltagserlöse, ≈ 5,2 Mio. € je Heimspiel).

Quellen: Angaben großer Vereine der 1. Liga (Arena 2026: 106 Logen, 2.200 Business-Plätze, 227 Plätze für Menschen mit Behinderung; ein WM-Stadion von 1974 mit 17.000 von 54.000 Sitzplätzen; Hospitality: Loge ab 640 € je Platz und Spiel, Business ab ≈ 360 €), Stehplatz-Dauerkarten 2024/25 (Schnitt 213 €), Gästekontingent im Europapokal 5 %. Annahmen: VIP-Bereiche 1980, Logen 1985, Gästeblock 1984, Premium 1988.`,
  },
  {
    id: 'facilities-grounds',
    category: 'facilities',
    title: 'Das Vereinsgelände',
    keywords: ['vereinsgelände', 'gelände', 'ausbau', 'gebäude', 'bauplatz', 'kunstrasen', 'halle'],
    body: `## Eine Anlage, die mitwächst
Unter **Verein → Vereinsgelände** siehst du deine Anlage als Zeichnung. Oben liegt das **Stadionviertel**, südlich der Stadionstraße der **Campus** in drei Quartieren an zwei Alleen: **Trainingszentrum**, **Nachwuchs** und **Verwaltung & Medizin**. Jedes Quartier hat feste Modul-Plätze: Was gebaut ist, steht; die nächste Ausbaustufe ist als **gestrichelte Fläche** mit „Stufe n“ vorgemerkt – du siehst also, wohin der Ausbau führt. Diese Quartiere gehören dem Verein von Anfang an.

### Nachbargrundstücke
Rund um den Campus – westlich, östlich der Campusstraße und südlich – liegen **zwölf Nachbargrundstücke** mit 2 bis 4 Parzellen. Du siehst von Anfang an, was darauf steht, und ein kleines Schild zeigt Art und Größe der Grundstücke, die zu haben sind: **Brachland** (Unkraut, Schutt, alter Schuppen), **Kleingärten**, **Wohnhäuser** mit Gärten oder **Gewerbe** (Halle mit Hof). Welche Grundstücke zu kaufen sind und was darauf steht, ist je Verein fest: In der **Innenstadt** sind es wenige und überwiegend bebaute, am **Stadtrand** viele und meist Brachland. Die übrigen sind normale Nachbarschaft und stehen nicht zum Verkauf.

Klick auf ein Grundstück öffnet rechts die Ansicht **Grundstück** mit Art, Größe, Preis und dem Knopf „Grundstück kaufen“; dieselbe Liste steht unter *Lage & Wirkung › Nachbargrundstücke*. Der **Preis** ist der Grundpreis der Lage je Parzelle × Größe × Art: Brachland ×1, Kleingärten ×1,4, Wohnhäuser ×2,4, Gewerbe ×3 (Entschädigung und Abriss). Jeder Kauf verteuert die übrigen Grundstücke um 8 %.

Ein gekauftes Grundstück wird geräumt und ist **Bauland** (Bauzaun, Bauschild in Vereinsfarbe); seine Parzellen kommen zu deiner Fläche. Im Fenster des eigenen Grundstücks steht **„Hier kannst du bauen“**: jedes Gebäude des Umfelds (Parkplatz, Vereinsheim, Hospitality, Museum …), dessen Fläche auf das Grundstück passt. Baust du von dort, steht das Gebäude danach auf diesem Grundstück statt an seinem festen Platz; ein Grundstück nimmt ein Gebäude auf. Du kannst weiter auch über die Bauliste bauen – harte Grenze bleibt allein die Gesamtfläche.

**Bedienung:** Mit gedrückter **linker Maustaste** verschiebst du das Gelände, mit dem **Mausrad** zoomst du (oder über − / + oben rechts); „Zentrieren“ stellt die Ausgangslage her. Ein kurzer Klick wählt wie gewohnt ein Gebäude.

Jede Einrichtung ist ein Gebäude oder Platz, der mit der Ausbaustufe wächst:

| Einrichtung | Was sich zeigt |
|---|---|
| Stadion | Folgt deinen Blöcken: Höhe je Seite aus den Rängen, Dächer, bei vier vollen Dächern eine Arena; Laufbahn, solange alle Blöcke nur einen Rang haben. Laufender Bau: Kran |
| Trainingszentrum | Ein Platz je Stufe bis Stufe 3 (dritter Platz ab 1995 Kunstrasen), Kabinentrakt wächst mit, ab Stufe 4 Flutlicht, Stufe 5 Trainingshalle |
| Jugendakademie | Jugendplatz, ab Stufe 3 zweiter Platz, ab Stufe 4 Internat, ab Stufe 5 Kleinfeld; Jugendhaus von der Holzbaracke bis zum Campus |
| Medizin, Fanshop, Buden | wachsen sichtbar mit jeder Stufe |
| Umfeld | Bahnstrecke mit Sonderzügen und Stadion-Bahnhof, Shuttlebusse, Parkplatz bis Parkhaus, VIP-Zelt bis Premium-Hospitality, Familienbereich, Museum, Fan-Zone, Pressezentrum mit Ü-Wagen, Flutlicht je Lux-Stufe, Vereinsheim, Megastore, Versandlager, Fanprojekt, Fanräume – noch nicht Gebautes als **Bauplatz** (siehe *Stadionumfeld*) |
| Reha-Zentrum, NLZ, Leistungszentrum, Datenanalyse | erscheinen erst, wenn ihre Zeit gekommen ist – zuerst als **Bauplatz** |

Der Baustil folgt der Epoche (Backstein und Satteldach in den 70ern und 80ern, Putz und Flachdach ab 1990, Glas ab 2010), die Jahreszeit ist sichtbar (Herbstlaub, Schnee im Winter), und der Parkplatz füllt sich mit dem Ansehen des Vereins. Ein Klick auf ein Gebäude zeigt Stufe, Wirkung, Fixkosten und den nächsten Ausbau.`,
  },
  {
    id: 'youth-competitions',
    category: 'youth',
    title: 'Jugendwettbewerbe',
    keywords: ['jugendwettbewerbe', 'a-jugend', 'b-jugend', 'u19', 'u17', 'jugendmeister', 'junioren-bundesliga', 'nachwuchsliga', 'junioren-pokal', 'youth league', 'ddr', 'endrunde', 'verbandsliga', 'regionalliga', 'c-jugend', 'd-jugend', 'e-jugend', 'f-jugend', 'bambini', 'kreisliga', 'bezirksliga', 'spielfest', 'funino', 'kinderfußball'],
    body: `## Was gespielt wird
Unter **Jugend › Jugendwettbewerbe** laufen die Meisterschaften und Pokale des Nachwuchses – für alle Vereine, nicht nur für dich. Die Seite ist aufgebaut wie Wettbewerbe › Liga: oben Saison und Wettbewerb, links Tabelle, Gruppen oder Endrunde (Turnierbaum oder Runden), rechts die Bestenlisten (Tore, Vorlagen, Scorer, Karten, Weiße Weste) und deine Lage. In der Auswahl stehen nur Wettbewerbe, die es in der gewählten Saison gibt und die schon Teilnehmer haben: Ligen und Spielklassen tauchen erst ab dem Jahr ihrer Einführung auf, eine Endrunde erst nach ihrer Auslosung.

## Formate nach Epoche
- **A-Jugend (U19):** bis 1995/96 Verbandsligen der Landesverbände, deren Meister (16 Plätze) spielen die **Endrunde** im K.-o.-System mit Hin- und Rückspiel, Endspiel in einem Spiel. 1996/97–2002/03 fünf **Regionalligen** (Nord, Nordost, West, Südwest, Süd) und eine Endrunde der letzten Acht. Ab 2003/04 **A-Junioren-Liga** mit drei Staffeln à 14 (Nord/Nordost, West, Süd/Südwest); die drei Meister und der Zweite aus Süd/Südwest spielen das Halbfinale. Ab 2024/25 **Nachwuchsliga**: Vorrunde in regionalen Gruppen, Hauptrunde Liga A, Achtelfinale in einem Spiel.
- **B-Jugend (U17):** ab 1976/77 wie die A-Jugend; Regionalligen ab 2000/01, 1. Liga ab 2007/08, Nachwuchsliga ab 2024/25.
- **Junioren-Pokal (U19):** ab 1986/87 mit den Pokalsiegern der Landesverbände, ab 2017/18 mit 32 und ab 2025/26 mit 64 Teams. Ein Spiel, Verlängerung, Elfmeterschießen; Amateure haben Heimrecht.
- **DDR:** Junioren- bzw. Nachwuchsoberliga der 14 Oberligisten (Doppelrunde, ohne Auf- und Abstieg) bis 1990/91.
- **Jugend-Meisterliga:** ab 2013/14 die Jugend der Meisterliga-Vereine (Gruppen, dann K.-o., Final Four in Nyon); ab 2015/16 zusätzlich der Meisterweg mit dem deutschen A-Jugend-Meister des Vorjahres; ab 2024/25 Ligaphase mit 36 Teams.
In Regionalliga und 1. Liga steigen je Staffel drei Vereine ab; nachrücken die Vereine der Region mit der stärksten Jugend.

## C- bis G-Jugend: deine Staffel
Jede deiner Jugendmannschaften hat ihren eigenen Wettbewerb; in der Auswahl sind sie nach Jugend gruppiert (A-Jugend, B-Jugend, C-Jugend …). Simuliert wird nur die **Staffel, in der deine Mannschaft spielt** – Gegner sind Jugendteams von Vereinen aus deiner Region bzw. deinem Landesverband und Ortsvereine aus deinem Kreis.
- **C-Jugend (U15):** Verbandsliga deines Landesverbands (Bayern: Bezirksoberliga, ab 2005 Bayernliga), darunter die Landesliga. **C-Junioren-Regionalligen:** Nord ab 2004/05, Süd ab 2010/11 (als letzte der fünf), West, Nordost und Südwest im Spiel ab 2008/09. 11 gegen 11.
- **D-Jugend (U13):** Bezirksliga, darunter Kreisliga. 11 gegen 11, ab 2011/12 9 gegen 9 auf Kleinfeldtore.
- **E-Jugend (U11):** Kreisliga bzw. Kreisklasse, 7 gegen 7 – in jeder Saison mit Meisterschaft.
- **F-Jugend (U9):** Kreisliga bzw. Kreisklasse, 7 gegen 7, ab 2010/11 als Fair-Play-Liga ohne Schiedsrichter – im Spiel in jeder Saison mit Meisterschaft (historisch gab es Staffeln erst ab 1984/85).
- **Meisterschaft der E- und F-Jugend:** Nach der Staffel spielen an einem Wochenende im Juni acht Kreismeister des Landesverbands um den Titel (Viertel- und Halbfinale samstags, Endspiel sonntags). Dabei ist der Meister deiner Staffel, wenn er aus der oberen Klasse kommt, dazu die Meister der anderen Kreise – echte Vereine und Ortsvereine, die nur im Jugendbereich spielen. Die Endrunde findest du in der Auswahl unter „E-Jugend-Meisterschaft …“ bzw. „F-Jugend-Meisterschaft …“; der Titel zählt für die Jugendhoheit.
- **G-Jugend (Bambini, U7):** nie eine Meisterschaft, nur Spielfeste und Turniere.
- **Kinderfußball-Reform 2024/25:** Für die G-Jugend gibt es nur **Spielfeste** (Minitore, viele Ballkontakte, alle spielen). Die Seite zeigt dann **keine Tabelle**, sondern die Termine der Spielfeste und wie oft deine Kinder dabei waren. E- und F-Jugend spielen im Spiel weiter um die Meisterschaft (Wunsch des Spiels, abweichend von der Reform).
Je Altersklasse gibt es zwei Spielklassen: Wird deine Mannschaft in der unteren Erster, steigt sie auf; landet sie in der oberen auf einem Abstiegsplatz, steigt sie ab. Die Stärke deiner Mannschaft ist die deiner echten Spieler; die Gegner liegen je nach Ausbildungsqualität und Ruf darüber oder darunter – je jünger, desto größer der Abstand zwischen Nachwuchsleistungszentrum und Dorfverein. In E- und F-Jugend gibt es keine Karten.

## Wie gespielt wird
Jugendspiele sind sonntags (Europapokal mittwochs), mit Winterpause wie bei den Profis; alles ist vor dem Saisonende entschieden. Die Ergebnisse folgen der **Stärke der A- bzw. B-Jugend**: Bei dir zählt die beste Elf deiner echten Mannschaft (Jugend › Jugend). Bei anderen Vereinen ergibt sie sich aus Ausbildungsqualität und Ruf der Akademie (Jugend › Akademie) bzw. der Vereinsgröße; ihre bekannten Talente spielen mit, die übrigen Spieler werden erzeugt.

## Was es bringt
- Titel (und ein Endspiel) heben den **Ruf der Akademie** – und damit die Anziehungskraft im Wettbewerb um Talente.
- Siege geben deinen eingesetzten Jugendspielern einen kleinen **Entwicklungsschub**, ein Titel zusätzlich Moral.
- Meistertitel stehen in der **Vereins-Historie** (Vereinsprofil › Historie), auch Staffelsiege deiner C- bis F-Jugend; vergangene Saisons bleiben im Archiv (Tabellen, Runden, die besten Spieler je Kategorie).
- C- bis F-Jugend: Siege geben einen etwas kleineren Entwicklungsschub, Spielfeste einen ganz kleinen – plus etwas Moral für alle Kinder, die dabei sind.
- Jugend › Jugend zeigt je Mannschaft Liga und Tabellenplatz.
Alte Spielstände starten sofort mit der laufenden Saison; bereits vergangene Spieltage werden beim Laden nachgespielt (auch für die C- bis G-Jugend, wenn ein Spielstand sie noch nicht kennt).`,
  },
  {
    id: 'youth-overview',
    category: 'youth',
    title: 'Jugendsystem — Überblick',
    keywords: ['jugend', 'nachwuchs', 'talente', 'akademie', 'jugendakademie', 'überblick'],
    body: `## Die Jugendakademie
Jeder Verein besitzt eine **Jugendakademie**. Ihre **Nachwuchs-Investitionen** (Bereich **Jugend → Akademie**, siehe Artikel
**Nachwuchs-Investitionen**) bestimmen, **wie viele** und **wie gute** Talente entstehen und **wie schnell** sie sich entwickeln.

Die Jugendakademie ist ein **eigenständiger Bildschirm** (Bereich **Jugend**, Symbol in der unteren Navigation).
Dort sind alle Talente **nach Altersklassen** (Jahrgängen) gruppiert — von der G-Jugend (Bambini) bis zur A-Jugend:
- Reiterleiste unter dem Menü (**Jugend › Jugend**): **A-Jugend** bis **Bambini** (G-Jugend) und **Alle**, jeweils mit Anzahl der Spieler.
- Je Altersklasse eine eigene Tabelle mit Position, Alter, Gesamtstärke (OVR) und Attributen (farbcodiert).
- Das **geschätzte Potenzial** wird als **goldene Sterne-Spanne** angezeigt (nicht als exakter Wert!).
- Klick auf ein Talent öffnet die Detailansicht mit Altersklasse, allen Attributen und der Schaltfläche **Hochziehen in den Profikader**.

## Deutsche Altersklassen (Jahrgänge)
Nach dem deutschen Jugendfußball-System durchläuft jedes Talent die Altersklassen von der G-Jugend (Bambini) bis
zur A-Jugend. Die Klasse ergibt sich **direkt aus dem Alter**:

| Altersklasse | Alter | Bezeichnung |
|---|---|---|
| **G-Jugend (Bambini)** | bis 7 | U7 |
| **F-Jugend** | 8–9 | U9 |
| **E-Jugend** | 10–11 | U11 |
| **D-Jugend** | 12–13 | U13 |
| **C-Jugend** | 14–15 | U15 |
| **B-Jugend** | 16–17 | U17 |
| **A-Jugend** | 18–19 | U19 |

## Kernideen
- **Eintritt mit 7 Jahren:** Neue Talente kommen als **G-Jugend (Bambini)** mit **7 Jahren** in die Akademie.
- **Jährliches Aufrücken:** Zum **1. Juli** altern alle Talente um ein Jahr und rücken eine Altersklasse auf; ein neuer G-Jugend-Jahrgang kommt nach (siehe *Hochziehen & Nachwuchs-Rhythmus*).
- **Abgang am Ende der A-Jugend:** Mit ~19→20 Jahren verlassen die Talente die Akademie — bei dir nur mit Folgevertrag in den Profikader, der Rest verlässt den Verein.
- **Verstecktes Potenzial:** Das wahre Potenzial ist verborgen — die Scouts nennen nur eine Spanne, die bei jungen Jahrgängen besonders breit ist (siehe *Verstecktes Potenzial & Scouting*).
- **Echte Attribute & Entwicklung:** Talente haben vollwertige Attribute; sehr junge Jahrgänge sind spielerisch noch schwach, haben aber viel Entwicklungsspielraum (siehe *Talententwicklung*).
- **Getrennte Verwaltung:** Talente zählen NICHT zum 26er-Profikader, bis sie hochgezogen werden.

## Farbcodierung der Attribute
Wie im gesamten Spiel: <span>&gt; 75 grün</span>, 60–75 gelb, 45–59 orange, darunter rot. Potenzial-Sterne sind stets **golden**.`,
  },
  {
    id: 'youth-potential',
    category: 'youth',
    title: 'Verstecktes Potenzial & Scouting-Spanne',
    keywords: ['potenzial', 'scouting', 'sterne', 'spanne', 'verborgen', 'talent', 'einschätzung', 'trainerteam', 'jahre im verein', 'genau bekannt', 'datenzentrum'],
    body: `## Warum eine Spanne statt eines Werts?
Das **wahre Potenzial** eines Talents (interne Potenzial-Sterne, 1.0–5.0) ist **verborgen**. In der Jugend-Liste und im
Detail siehst du stattdessen die **Scouting-Einschätzung** als **Sterne-Spanne** *min – max* (golden).

Beispiel: Ein Talent mit wahrem Potenzial **4.0** kann anfangs als **3.25 – 4.75** angezeigt werden. Erst mit der Zeit
verengt sich die Spanne auf den echten Wert.

## Anfangs-Unschärfe (alters- und akademieabhängig)
Die anfängliche Spanne hängt von der **Akademie-Stufe** UND vom **Alter** des Talents ab — bessere Akademien scouten
präziser, und je jünger das Talent, desto unsicherer die Einschätzung:
\`Unschärfe je Seite ≈ (1,5 − Akademie-Stufe × 0,12) × Alters-Faktor × Zufall(0,5–1,0) Sterne\`

Der **Alters-Faktor** verbreitert die Spanne für junge Jahrgänge deutlich:

| Alter (Altersklasse) | Alters-Faktor |
|---|---|
| ≤ 9 (G-/F-Jugend, Bambini) | ×2,20 |
| 10–11 (E-Jugend) | ×1,90 |
| 12–13 (D-Jugend) | ×1,55 |
| 14–15 (C-Jugend) | ×1,25 |
| 16–17 (B-Jugend) | ×1,05 |
| 18–19 (A-Jugend) | ×0,90 |

Ein 7-jähriges G-Jugend-Talent (Bambini) lässt sich also praktisch nicht einschätzen (sehr breite Spanne), während ein A-Jugend-Talent
schon recht konkret bewertet wird. Es gilt stets: \`min ≤ wahres Potenzial ≤ max\`. Die Grenzen liegen im 0,25-Raster.

## Annäherung an den wahren Wert
Bei jeder wöchentlichen Jugendentwicklung rückt die Spanne einen Raster-Schritt näher an das wahre Potenzial:
- **Standard:** je Woche **0,25 Sterne** enger (min steigt Richtung Wahrheit, max sinkt Richtung Wahrheit).
- **Akademie-Stufe 4–5:** gelegentlich **0,5 Sterne** pro Woche (schnellere Klärung).

Sobald \`min = max\`, steht das Potenzial faktisch fest. Beim **Hochziehen in den Profikader** gilt die Regel für
Profis (unten): die Jahre in deiner Jugend zählen als Jahre im Verein – wer schon drei volle Saisons bei dir ist, ist genau bekannt.

## Profis: Wovon die Genauigkeit abhängt
- **Fremde Spieler** schätzen deine **Scouts**: je besser Scouting-Stab und **Datenzentrum**, desto enger die Spanne und desto
  kleiner der Schätzfehler. Ältere Spieler (ab 27) sind leichter einzuschätzen.
- **Dein eigener Kader** wird zusätzlich vom **Trainerteam** beurteilt, das ihn täglich sieht – es zählt das Bessere aus
  Scouts und Trainern (bei Torhütern der Torwarttrainer).
- **Kader beim Spielstart und Neuzugänge:** Deinen Startkader kennst du, als wärst du schon länger im Verein – Potenzial
  und verdeckte Werte sind **sofort genau bekannt**. Das gilt auch für jeden **Neuzugang** (Transfer, Leihe, gekaufter
  Jugendspieler): Wen du holst, hast du vorher gescoutet.
- **Eigengewächse – Jahre im Verein:** Wer aus deiner Jugend kommt, wird mit jeder vollen Saison bei dir genauer eingeschätzt
  (Jahre in deiner Jugend zählen mit). Nach **drei vollen Saisons** ist das Potenzial **genau bekannt** (ein Wert statt einer
  Spanne). Ein Sommer zählt die laufende Saison voll; ein Winter erst ab der nächsten.
- Neu eingeschätzt wird bei der Winter- und der Großen Saison-Bewertung, zu jeder neuen Saison und beim Hochziehen.

## Talent-Verteilung bei der Erzeugung
Grobe Wahrscheinlichkeiten (mit Akademie-Bonus leicht nach oben verschoben):
- ~6 % **Ausnahmetalent** (4,5–5,0 Sterne)
- ~24 % **hohes Talent** (3,75–4,5)
- ~40 % **solides Talent** (3,0–3,75)
- Rest **Durchschnitt** (2,0–3,0)

Das Potenzial liegt nie unter der aktuellen Gesamtstärke — jedes Talent hat Luft nach oben.`,
  },
  {
    id: 'youth-development',
    category: 'youth',
    title: 'Talententwicklung',
    keywords: ['entwicklung', 'training', 'wachstum', 'lernrate', 'akademie', 'attribute'],
    body: `## Startstärke je Alter
Die aktuelle Spielstärke eines Talents ist **stark altersabhängig**. Ein 7-jähriges G-Jugend-Talent (Bambini) ist spielerisch
noch sehr schwach, ein A-Jugend-Talent bereits deutlich weiter:
\`Grundstärke ≈ 8 + (Alter − 7) × 3,7 + Akademie-Qualitätsbonus × 0,55 (+ Streuung)\`

Das ergibt grob eine Grund-Gesamtstärke von ~8 (7 Jahre) bis ~52 (19 Jahre), begrenzt auf 6–70. Junge Talente
haben also eine **niedrige aktuelle Stärke**, aber oft **viel verstecktes Potenzial** und den größten Entwicklungsspielraum.

## Wöchentliches Wachstum
Talente entwickeln sich **jeden Sonntag** (wie die Profi-Wochenentwicklung). Pro Woche wird ein versteckter
**Attribut-Akkumulator** gefüllt; erreicht er für ein Attribut **1,0**, gibt es **+1 sichtbaren Punkt** (max. +1 pro Attribut/Woche).

Der wöchentliche Lernreiz je Attribut:
\`Zuwachs = Grundwert(0,26) × Altersfaktor × Kopffreiheit-Faktor × Akademie-Lernrate × Streuung\`

- **Altersfaktor:** ≤ 20 Jahre = 1,5 · 21–23 = 1,2 (jüngere Talente lernen am schnellsten).
- **Kopffreiheit-Faktor:** \`(Potenzial − aktuelle Stärke) / 20\`, begrenzt auf 0,1–1,0. Je größer der Abstand zum Potenzial, desto schneller.
- **Akademie-Lernrate** (academyGrowthFactor) je Stufe:

| Akademie-Stufe | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Lernrate ×    | 0,85 | 1,0 | 1,15 | 1,3 | 1,5 |

## Softcap durch das Potenzial
Erreicht die Gesamtstärke das aus dem wahren Potenzial abgeleitete Maximum (+2 Toleranz), stoppt das Wachstum —
weitere Fortschritte werden „gestaut". So bestimmt das (verborgene) Potenzial die Obergrenze jedes Talents.

## Gesamtstärke (OVR)
Jeder sichtbare Attribut-Punkt füllt zusätzlich einen OVR-Akkumulator (0,34 pro Punkt). Bei 1,0 steigt der OVR um 1.
Mit dem OVR steigt auch der Marktwert des Talents.

## Wo sehe ich Fortschritte?
Die aktuellen Werte stehen jederzeit im Bereich **Jugend**. Zusätzlich verengt sich mit jeder Entwicklungswoche die
Scouting-Spanne des Potenzials.`,
  },
  {
    id: 'youth-call-up',
    category: 'youth',
    title: 'Jugendspieler bei den Profis (Verfügbar machen)',
    keywords: ['verfügbar machen', 'abstellen', 'jugend', 'profis', 'aushelfen', 'spielpraxis', 'rechtsklick', 'zurückschicken', 'mittrainieren', 'profitraining', 'dauerhaft'],
    body: `## Zeitweise zu den Profis
Rechtsklick auf den Namen eines **eigenen Jugendspielers** › **Verfügbar machen** › **1 Spiel**, **1 Woche**, **2 Wochen** oder **4 Wochen**.
In dieser Zeit steht er in **Kader › Kader** (Marke mit Jugend-Symbol und Restdauer), in der **Aufstellung** (Kaderliste, Bank, Feld)
und darf in Pflichtspielen eingesetzt werden. Er trainiert mit den Profis und sammelt Spielminuten und Erfahrung.
- **1 Spiel** = bis nach dem nächsten Pflichtspiel deines Vereins (Liga, Pokal, Europapokal).
- Danach geht er **von selbst zurück** in seine Jugendmannschaft, eine Nachricht fasst Einsätze, Minuten und Stärke zusammen.
- Per Rechtsklick lässt sich die Dauer ändern oder er sofort **zurück in die Jugend schicken**.
- Sein **Platz in der Jugendmannschaft bleibt frei** – in Jugendspielen fehlt er in dieser Zeit (nie zwei Spiele am selben Tag).
- Höchstens **5 Jugendspieler** gleichzeitig; zum Saisonende kehren alle zurück.

## Wer darf?
In Pflichtspielen der Profis sind Jugendspieler ab **17 Jahren** spielberechtigt (A-Jugend-Jahrgang), ab der Saison **2020/21**
auch schon mit **16** (älterer B-Jugend-Jahrgang). Ausländerregel und Europapokal-Meldeliste gelten wie für alle: in die
automatische A-Liste kommt er nicht, ab 2006 aber als Eigengewächs unter 21 über die **B-Liste**.

## Was bringt es?
Jugendliche entwickeln sich über die Jugendentwicklung – bei den Profis mit einem **Zuschlag**: am meisten, wenn die Mitspieler
etwas besser sind, dazu Spielpraxis. Wer schon an seiner altersgemäßen Reife-Grenze steht, gewinnt vor allem Erfahrung.
Einsatzminuten zählen außerdem als Entwicklungspunkte, die in der ersten Bewertungsrunde nach dem Hochziehen wirken.
**Überforderung:** Sehr junge (bis 17) und deutlich schwächere Spieler laufen nur hinterher – kein Zuschlag, die Moral sinkt.
Die Berufung selbst macht stolz (Moral steigt), wer nie spielt, kommt etwas ernüchtert zurück.

## Nur mittrainieren (auch dauerhaft)
Jugendspieler ab **15 Jahren** können bei den Profis **mittrainieren, ohne spielberechtigt zu sein**: Rechtsklick ›
**Mit den Profis trainieren** (unter dem Mindestalter, 1/2/4 Wochen) oder **Dauerhaft mit den Profis trainieren** (bis du es
beendest) – bzw. in **Training › Trainingsplan › Jugendspieler**. Sie bleiben in ihrer Jugendmannschaft und spielen dort weiter,
stehen nicht in der Aufstellung der Profis und tragen in Jugend und Training die Marke **Profitraining**.
- **Zuschlag** auf die Jugendentwicklung: etwas kleiner als bei „Verfügbar machen“ (keine Spielpraxis) und für **alle gleich** –
  ganz gleich, wie weit ein Talent noch von den Profis entfernt ist. Die altersgemäße Reife-Grenze bleibt – schneller hin,
  nicht höher hinaus.
- **Zu viele Jugendspieler** bremsen das Training der Profis. Die Seite zeigt den **Abzug Profis** als Wort: bis zum dritten
  Jugendspieler (mittrainierende und abgestellte zusammen) **Keiner**, ab dem vierten **Minimal**, dann **Gering**,
  **Spürbar** und höchstens **Deutlich** (Begründung in den Bewertungsrunden).
- Höchstens **8** Jugendspieler zugleich im Profitraining (inkl. abgestellter).

## Computer-Vereine
Die KI-Vereine nutzen beides: Ihre besten Talente trainieren mit (eins, mit Jugend-Philosophie des Trainers bzw. guter
Ausbildung bis drei), und bei **Personalnot** (weniger als 16 einsatzbereite Profis oder kein Torhüter) oder für ein **großes
Talent** nahe am Kader holen sie Jugendspieler ab dem Mindestalter wochenweise zu den Profis. Nie mehr als drei zugleich –
also ohne Abzug am Training. Auslandsvereine ohne vollen Kader: ihre zwei größten Talente entwickeln sich etwas schneller.`,
  },
  {
    id: 'youth-promotion-intake',
    category: 'youth',
    title: 'Hochziehen & Nachwuchs-Rhythmus',
    keywords: ['hochziehen', 'beförderung', 'profikader', 'promotion', 'jahrgang', 'intake', 'nachwuchs', 'juli'],
    body: `## Hochziehen in den Profikader
In der Detailansicht eines Talents (Bereich **Jugend**) gibt es die Schaltfläche **⬆ Hochziehen**:
- Das Talent wandert aus der Jugend in den **Profikader** (A-Mannschaft) und erhält eine freie Rückennummer.
- Das **verborgene Potenzial wird offengelegt** und fortan als exakter Sterne-Wert angezeigt.
- Ein hochgezogenes Talent trainiert danach ganz normal mit dem Wochen-Trainingsplan.
- Eine Nachricht des Akademieleiters bestätigt die Beförderung samt endgültigem Potenzial.

**Kadergröße beachten:** Der Profikader fasst maximal **26 Spieler**. Ist er voll, musst du zuerst einen Spieler abgeben,
bevor ein weiteres Talent hochgezogen werden kann (die Schaltfläche ist dann gesperrt).

## Jahrgangsabschluss am Ende der A-Jugend
Talente, die nach dem Aufrücken **20 Jahre** alt sind (die A-Jugend also beendet haben), verlassen die Jugendakademie:
- **Dein Verein:** Die Jugendverträge enden am **30. Juni** nach dem letzten A-Jugend-Jahr. Nur wer einen **Folgevertrag**
  (Profivertrag ab 1. Juli) unterschrieben hat, kommt in den Profikader – alle übrigen **verlassen den Verein** ablösefrei.
  Der Leiter der Jugendakademie erinnert dich zweimal mit einer Liste der Spieler ohne Folgevertrag: zu **Saisonbeginn** und
  zum **Beginn der Rückrunde** – ein reiner Hinweis, keine Entscheidung. Per Rechtsklick auf den Spieler › „Profivertrag
  anbieten“ verhandelst du am **Verhandlungstisch** wie bei einer Verlängerung; das Gehalt gilt ab dem 1. Juli, bis dahin
  spielt er weiter in der A-Jugend.
- **Angebote anderer Vereine:** Ab der Rückrunde (bis Ende Mai) darf ein anderer Verein einem Talent ohne Folgevertrag einen
  Vorvertrag zum 1. Juli anbieten – selten, eher bei starken Talenten. Du erfährst es per Nachricht und kannst ihm direkt
  selbst einen Profivertrag anbieten (Frist 14 Tage) oder ihn ziehen lassen. Dann zahlt der neue Verein eine
  **Ausbildungsentschädigung** (in Deutschland für den ersten Vertragsspieler-/Lizenzvertrag unter 23, international ab 2001
  nach den Regeln des Weltverbands; vorher übliche Ablöse für Amateure).
- **CPU-Vereine:** ziehen 1–3 Talente hoch – Grundregel ab **3,5 Sternen**, gute Akademien (Ausbildung ≥ 55) und Trainer mit
  Jugend-Philosophie schon ab 3,25 bzw. 3,0 Sternen, Einkaufs-Trainer erst ab 3,75. Der Rest verlässt den Verein.
- Für deinen Verein fasst die Nachricht **„Jahrgangsabschluss der A-Jugend"** zusammen, wer hochgezogen wurde und wer gegangen ist.

## Nachwuchs-Rhythmus (neue Jahrgänge)
Jeweils zum **1. Juli** vollzieht jede Akademie den Jahreswechsel — in dieser Reihenfolge:
1. Alle bestehenden Talente **altern um ein Jahr** und rücken damit eine **Altersklasse auf** (G→F→E→D→C→B→A).
2. **Jahrgangsabschluss** (siehe oben): die A-Jugend-Absolventen (nun 20) werden hochgezogen oder verlassen den Verein.
3. Ein neuer **G-Jugend-Jahrgang (Bambini, 7 Jahre)** rückt nach — **1 bis 4 Kinder**, je nach Ausbildungsqualität,
   Plätzen und Jugendetat (siehe **Nachwuchs-Investitionen**). Ausbildung und Ruf heben außerdem Grundstärke und
   Potenzial der neuen Talente – bessere Akademien liefern mehr, stärkere und potenzialträchtigere Talente.
   Vorher (ebenfalls am 1. Juli) läuft der **Wettbewerb um Talente**: herausragende 12- bis 16-Jährige wählen ihren Verein.

4. Für deinen Verein erscheint die Nachricht **„Neuer G-Jugend-Jahrgang (Bambini) in der Jugendakademie"** mit der Liste der Neuzugänge.
5. **Nur dein Verein:** Die Jugendmannschaften werden auf volle Stärke gebracht – siehe Artikel **Volle Jugendmannschaften & Rekrutierung**.

## Startjahrgang (kompletter Altersaufbau)
Zu Spielbeginn (Saison 1975/76) besitzt jeder Verein einen **vollständigen Altersaufbau** von der G-Jugend (Bambini) bis
zur A-Jugend: für **jeden Jahrgang von 7 bis 19 Jahren** wird je nach Akademie-Stufe **ein Talent** (Stufe 1–3) bzw. **zwei
Talente** (Stufe 4–5) erzeugt. So besitzt jeder Verein von Beginn an eine glaubhaft besetzte Jugendabteilung über alle Altersklassen.

## Altstände & Migration
Ältere Spielstände werden beim Laden automatisch angepasst: fehlt die Jugend ganz, wird ein kompletter Altersaufbau
erzeugt; sind nur ältere Jahrgänge vorhanden, werden die **fehlenden jüngeren Jahrgänge (7–16 Jahre) nachgefüllt**. Die
Altersklasse selbst wird nicht gespeichert, sondern stets aus dem Alter abgeleitet — bestehende Talente ordnen sich damit
automatisch korrekt ein.`,
  },
  {
    id: 'chronicle-history-future',
    category: 'chronicle',
    title: 'Echte Geschichte bis 2026/27, danach fiktive Zukunft',
    keywords: ['geschichte', 'zukunft', 'fiktiv', 'pokalsieger', 'geisterspiele', 'heim-wm', 'tv-krise', 'gehaltsquote', 'meisterliga'],
    body: `## Bis 2026/27: angelehnt an die echte Geschichte
Neben Regeln (Rückpass, 3 Punkte, Wechsel) prägen echte Ereignisse das Spiel – mit Wirkung:
- **1985–1990:** Englische Vereine sind von den Europapokalen ausgeschlossen.
- **1988:** Privatfernsehen kauft die Liga, die TV-Gelder steigen stark.
- **1999/2000:** Der **Pokal der Pokalsieger** endet; Pokalsieger spielen im Europa-Pokal.
- **2002/03–2003/04:** Krise des TV-Marktes – spürbar weniger TV-Geld.
- **2006:** Heim-WM – die Grundauslastung aller Stadien steigt.
- **März 2020 bis Frühjahr 2022:** Geisterspiele, danach halbe Kapazität – die Spieltagseinnahmen brechen ein.
- Europapokal-Teilnahme: Maßgeblich ist immer die Tabelle der **1. Liga**.

## Ab 2027/28: eine glaubwürdige, erfundene Zukunft
Die Chronik markiert diese Ereignisse als **fiktive Zukunft**, z. B. halbautomatisches Abseits, der Streit um eine geschlossene Europaliga, eine **Gehaltsquote** als Lizenzauflage (ab 2034/35: höchstens 70 % des Umsatzes, sonst Verwarnung und Transfersperre), Klimaauflagen für Stadien und weltweite Streaming-Rechte.`,
  },
  {
    id: 'transfer-pool',
    category: 'squad',
    title: 'Spielerpool, Bekanntheit & Scouting',
    keywords: ['spielerinfo', 'beobachtungsliste', 'beobachtungslisten', 'beobachtung', 'liste', 'verschieben', 'beobachten', 'vorvertrag', 'spielerpool', 'transfermarkt', 'sterne', 'empfehlung', 'kenntnisse', 'weltspieler', 'scouting', 'scout', 'bekanntheit', 'schätzung', 'ausland', 'amateure', 'jugend', 'bericht', 'mehrfachauswahl', 'strg', 'umschalt', 'warteschlange', 'vormerken'],
    body: `## Transfermarkt-Tabelle
Im **Transfermarkt**, im **Spielerpool** und in der **Beobachtung** zeigt jede Zeile, was dein Stab über den Spieler weiß: **Stärke** als Zahl (sicher) bzw. als Spanne (geschätzt), **Potenzial** als Sterne – **gelb** ist sicher, **weiß** zeigt, wie weit die Einschätzung noch reichen kann (Viertelsterne; fahr über die Sterne für die genaue Spanne). Über **Filter** in der Reiterleiste grenzt du nach Alter, Stärke, Potenzial, Marktwert, Herkunft, Kenntnissen, Vertragsende und Abgabe ein (im Spielerpool zusätzlich Name, Position, Land und Liga); die Einstellungen gelten, sobald du unten auf **Anwenden** klickst. Auf dem Transfermarkt stehen nicht nur Spieler der **Transferliste**, sondern auch **wechselwillige** – unzufrieden (Zufriedenheit unter 60) und deshalb abwerbbar; der Filter „Abgabe“ trennt beide. **Marktwert** und **Gehalt** stehen als Spanne, die mit wachsenden **Kenntnissen** enger wird. Kenntnisse siehst du als Balken, der sich von unten füllt und von Rot nach Grün wechselt. Die **Empfehlung** vergleicht den geschätzten Spieler mit deinen Spielern im selben Mannschaftsteil (1 = Leistungsträger … 4 = keine Verstärkung; ohne genug Kenntnisse: Scouting erforderlich). „Nur gescoutete Spieler“ blendet alle aus, die du nicht gut kennst; Spaltenköpfe sortieren.

## Aufbau der Spielerliste
Transfermarkt, Spielerpool und Beobachtung zeigen dieselbe Liste: links das **Kästchen** zum Markieren, dann **Spieler** (Gesicht, Info-Knopf, Name, darunter die Hauptposition), **Alter**, **Nat.** (Flagge – der Name erscheint beim Zeigen), **Verein** mit Land und Liga darunter, **Pos.** (bis zu zwei Positionen, weitere als grauer Chip „+1“, „+2“ … – beim Zeigen siehst du alle), **Stärke**, **Potenzial**, **Marktwert**, **Gehalt/Jahr**, **Empf.** als Kreis (Text beim Zeigen) und ganz rechts deine **Kenntnisse** als Balken. Der **Marktwert** ist überall dieselbe Schätzung deines Stabs; was der Verein tatsächlich verlangt, steht in der Spielerinfo als **Ablöse**. Der Spielerpool ist nach Marktwert sortiert (100 Spieler je Seite, Blättern oben rechts); ein Klick auf einen Spaltenkopf sortiert über alle Seiten um. Verhandelt wird über die Spielerinfo rechts – in der Beobachtung, die keine Spielerinfo hat, über den Knopf in der Zeile. Auf kleinen Bildschirmen fallen zuerst Gehalt, dann Positionen weg.

## Spielerinfo
Im **Transfermarkt** und im **Spielerpool** steht rechts neben der Tabelle die **Spielerinfo** des gewählten Spielers. Ein Klick auf eine Zeile wählt ihn (beim Öffnen ist der erste gewählt), **Pfeil hoch/runter** wechselt, ein **Doppelklick** öffnet das Profil, der Rechtsklick das Menü.
- **Kopf**: Positionen, Status (Transferliste, Wechselwillig, Vertrag endet, Vereinslos), Name, Alter, Nation und Verein.
- **Empfehlung** deines Scouts als farbiges Band, darunter **Stärke** und **Potenzial**.
- **Charakter und Einstellung**: die fünf Charakterwerte und dazu Führungsqualitäten, Lauffreudigkeit und Aggressivität in Worten – grün gut, gelb mittel, rot schwach (bei der Aggressivität ist „hoch“ rot: Fouls und Karten), grau **unbekannt**. Wie genau du sie siehst, hängt wie alles von deinen **Kenntnissen** ab (grob = zwei Stufen, z. B. „mittel bis hoch“).
- **Das weiß dein Scout**: bis zu vier Punkte (bei kleinen Bildschirmen zwei) – Interesse an deinem Verein, Stärken und Schwächen, Wechselwunsch, Vertragslage. Grünes Plus = gut für dich, rotes Minus = dagegen, Punkt = neutral. Kennt dein Scout ihn kaum, steht genau das da.
- **Preis**: geschätzte Ablöse und Gehaltsforderung als volle Beträge – die Spanne wird enger, je besser du ihn kennst.
- **Beobachten** setzt ihn in deine Beobachtungsliste „Beobachtet“ (**Transfermarkt › Beobachtung**), ein zweiter Klick beendet die Beobachtung; **Scouten** schickt einen Scout los (sind alle unterwegs: vormerken).
- **Mit Verein verhandeln** / **Mit Spieler verhandeln**: Normal klärst du erst die Ablöse mit dem Verein; das Spielergespräch wird frei, sobald ihr euch geeinigt habt. Läuft ein Vertrag in höchstens sechs Monaten aus, kannst du ab dem **Bosman-Urteil** (ab 1996) wählen: jetzt gegen Ablöse kaufen oder mit dem Spieler einen **Vorvertrag** schließen – ablösefrei zum 1. Juli. Vorher kostet auch ein auslaufender Vertrag Ablöse. Kann nicht verhandelt werden (DDR vor dem Mauerfall, Ostblock vor 1989, Leihspieler, Transfersperre, Spielermeldung), sind beide Knöpfe grau und der Grund steht darunter.

## Beobachtungslisten
Unter **Transfermarkt › Beobachtung** führst du deine eigenen Listen – es gibt keine automatisch berechneten Vorschläge mehr. Jede Liste ist ein Reiter mit der Zahl ihrer Spieler.
- **Beobachtet** ist die Standardliste und immer da. Dorthin setzt „Beobachten“ einen Spieler – in der Spielerinfo (Transfermarkt, Spielerpool) oder per Rechtsklick auf einen Spieler, auch für eine ganze Mehrfachauswahl.
- In der Box **Deine Listen** legst du weitere Listen an (Name eingeben, „Anlegen“), wählst eine aus, benennst die gewählte um oder löschst sie. Die Standardliste kannst du umbenennen, aber nicht löschen. Wird eine Liste gelöscht, sind ihre Spieler nicht mehr auf der Beobachtung.
- **Verschieben**: Jede Zeile hat eine Auswahl „Verschieben“ – andere Liste wählen oder **Beobachtung beenden**. Hakst du mehrere Spieler an (Kästchen links, Strg/Umschalt), steht dieselbe Auswahl für alle in der Kopfzeile der Tabelle.
- Ein Spieler steht immer in höchstens **einer** Liste. Höchstens **10 Listen** mit je **60 Spielern**; ist eine Liste voll, nimmt sie niemanden mehr auf.
- Auf den Listen stehen Spieler deiner Liga genauso wie Weltspieler; eigene Spieler (z. B. nach einem Wechsel zu dir) werden nicht angezeigt. Beobachten allein macht einen Spieler nicht bekannter – dafür schickst du einen Scout.

## Spielerpool
Unter **Transfermarkt › Spielerpool** stehen alle Spieler der Welt: die Kader der Liga mit vollen Kadern, deren Jugend und die **Weltspieler** – jeder Auslandsverein und jeder deutsche Verein ab der 2. Liga hat einen eigenen Kader mit rund 22 Spielern und drei Jugendlichen. Weltspieler werden älter, entwickeln sich, beenden ihre Karriere, Talente rücken nach, und herausragende Spieler wechseln zu stärkeren Vereinen. **Steigt ein Verein in deine Liga auf, bringt er genau diese Spieler mit** (die Stärksten bis zur üblichen Kadergröße); steigt ein Verein aus deiner Liga ab, läuft sein Kader als Weltspieler weiter. So bleiben Namen, Alter, Stärke und Potenzial erhalten – nur die Einzelwerte und die Karrierestatistik beginnen beim Wechsel in einen vollen Kader neu. Auch für sie gilt der Maßstab der Weltspitze: Die besten Vereine der Welt haben eine Stärke um 85, ihre Stars liegen selten über 91, junge Spieler nie über der Höchststärke ihres Alters.
- Voreinstellung **Weltbeste** nach geschätzter Stärke; weitere Reiter: Talente bis 21, Jugend bis 18, Deutschland, Ausland, Gescoutet.
- Je Seite 100 Spieler. Filter rechts: Name, Position, Alter, Land, Liga, Stärke, Potenzial, Bekanntheit.
- Klick zeigt den **Steckbrief** mit Scouting und Verhandlung, Doppelklick das Profil (nur Spieler der Liga mit vollen Kadern).
- **Mehrfachauswahl** (auch im Transfermarkt und in der Beobachtung): **Strg**-Klick nimmt einzelne Spieler dazu oder heraus, **Umschalt**-Klick wählt alle Spieler zwischen dem letzten Klick und diesem. Ein Rechtsklick auf die Auswahl öffnet das Gruppenmenü: alle scouten, laufende Aufträge abbrechen, alle beobachten, Beobachtung beenden, Auswahl aufheben.

## Bekanntheit
Wie gut dein Stab einen Spieler kennt, entscheidet, wie genau du seine Werte siehst. Fremde Spieler zeigen **Stärke, jedes Attribut und die Eignung je Position als Spanne** (z. B. „64–72“) – im Transfermarkt, im Profil, auf der Infokarte, im Vereinskader und auf der Gegner-Seite. Der wahre Wert liegt **immer in der Spanne**, aber nicht unbedingt in der Mitte: mal am oberen, mal am unteren Ende. Je besser du einen Spieler kennst, desto enger wird die Spanne um den wahren Wert; genau bekannte Spieler zeigen eine Zahl. Sortiert und eingefärbt wird nach der **Mitte der Spanne**. Der Filter **Potenzial ab** (Transfermarkt, Spielerpool, Spielersuche) zeigt nur Spieler, die **sicher** so viele Sterne haben – die untere Grenze ihrer Spanne zählt. Verläufe (Stärke-Kurve, Attribut-Veränderungen, Bewertungen) siehst du nur bei eigenen oder genau bekannten Spielern.
- Spieler **deiner Liga** kennst du gut, Gegner aus **häufigen Duellen** (Liga, Pokal, Europapokal der letzten drei Jahre) noch besser.
- **International bekannte Spieler** kennt jeder: Stars der **Topklubs**, Spieler von Vereinen, die regelmäßig und erfolgreich im **Europapokal** spielen, **Nationalspieler** (je stärker die Nation, desto mehr) und Spieler mit **Auszeichnungen** (Kristallstern, Torjägerstern, Elf der Saison). Ein Weltstar eines Topklubs ist ab etwa Mitte der 80er praktisch genau bekannt; in den 70ern gab es weniger Bilder, ab den 90ern Fernsehen, ab 2005 das Internet.
- **Amateure, Jugendliche und kleine Auslandsligen** kennst du kaum.
- **Junge Spieler bis 21** kennt kaum jemand, auch wenn sie bei einem bekannten Verein spielen: Je jünger, desto weniger kommt von Liga, Medien und Ruf des Vereins an (mit 17 etwa ein Drittel, mit 21 gut zwei Drittel). Bekannt wird ein Talent erst, wenn es sich zeigt – mit **Profieinsätzen**, **Länderspielen** oder einem **Stammplatz**. Auch Scouts im Ausland erfassen unbewährte Talente nur halb. Ihr **Potenzial** bleibt deshalb eine breite Spanne, bis du sie **scouten** lässt; was die Akademie ihres Vereins über sie weiß, erfährst du nicht.
- **Fernsehen, Internet und Datenbanken** machen die Welt über die Jahrzehnte bekannter; 1975 weißt du über das Ausland fast nichts.
- Gute **Scouting-Mitarbeiter** heben das Grundwissen über alle Spieler; **Software und Abos** sowie **Scouts im Ausland** füllen die Lücke je Region bzw. Land.
- Ein **Scoutingbericht** macht einen Spieler fast genau bekannt; ein **laufendes Gespräch** und jede Gesprächsrunde mit dem Spieler verraten etwas mehr.
- **Eigene Spieler** (auch verliehene) kennst du ganz – nur ihr Potenzial bleibt eine Einschätzung von Scouts und Trainerteam, bis sie drei volle Saisons bei dir sind.

**Nicht jeder Wert ist gleich schnell erkannt.** Was man in jedem Spiel sieht – Abschluss, Schnelligkeit, Antritt, Kopfball, Technik, Dribbling, Flanken, Standards, Reflexe – kennt dein Stab früh genau; Passspiel, Zweikampf, Körperkraft oder Ballannahme brauchen mehrere Beobachtungen; Ausdauer, Konzentration, Entscheidungen, Nervenstärke, Stellungsspiel, Einsatz, Teamgeist und Führung zeigen sich erst über Monate. Bei einem gut bekannten Ligaspieler steht der Abschluss deshalb oft schon als Zahl da, die Ausdauer noch als Spanne. Wie schnell genau, schwankt von Spieler zu Spieler etwas. Vor allen Einzelwerten kennt dein Stab die **Gesamtstärke**: Sie steht schon ab mittlerer Kenntnis (etwa 60 %) als genaue Zahl da, während die Einzelwerte im Schnitt erst deutlich später genau werden.

**Positionen:** Die Stammposition kennst du immer. Wie vertraut er mit anderen Positionen ist, schätzt dein Stab: Im Positionsfeld des Profils und auf der Infokarte zeigt die Farbe nur die **sichere** Stufe, ein **weißer Anteil** (wie bei den Sternen) heißt, dass er dort auch besser sein könnte.

**Marktwert und Gehalt** fremder Spieler siehst du ebenfalls als Spanne (Profil, Infokarte, Vereinsprofil, Transfermarkt, Verhandlungstisch).

**Ø Stärke eines Vereins** ist der Durchschnitt seiner **stärksten Elf**, keine Spanne. Kennt dein Stab die meisten dieser elf Spieler kaum, steht ein **≈** davor (Tooltip: wie viele kaum bekannt sind).

Es gibt nur **eine** Kenntnis je Spieler: Transfermarkt, Spielerpool, Beobachtung, Spielerinfo, Profil, Infokarte, Vereinskader, Rechtsklick-Menü und Verhandlungstisch zeigen dieselben Spannen. Ab einer Kenntnis von etwa einem Drittel kennst du den Charakter-Typ, ab knapp der Hälfte grob die Charakterwerte, ab gut der Hälfte Wünsche und Haltung beim Wechsel. Verdeckte Werte (z. B. Entwicklungstempo) bleiben bei fremden Spielern vage – die sieht erst dein Trainerteam.

## Scouting
Im Steckbrief, per Rechtsklick („Scout schicken …“) oder im Vereinsprofil schickst du einen Scout los. Im Fenster wählst du auf einem Balken in 10-%-Schritten das **Ziel** – wie gut du den Spieler nach dem Bericht kennen willst (mindestens 50 %, 100 % = genau); unter jedem Schritt steht die Dauer. Die ersten Prozente gehen schnell, die letzten dauern am längsten (50 → 60 % geht etwa fünfmal schneller als 90 → 100 %). Was du schon weißt, zählt mit; gute Scouts und Analysten sind schneller, Auslandsreisen und Jugendspieler dauern länger. Die **Prognose** zeigt Dauer, Rückkehr, Reisekosten und Ergebnis – sie trifft genau ein. Ein Bericht senkt nie, was du schon weißt. **Mehrere Spieler** wählst du mit Strg/Umschalt (dann Rechtsklick) oder mit den Häkchen in den Spielerlisten („n scouten“): Ein Scout fährt sie nacheinander ab und belegt dabei nur einen Platz. Jeder weitere Spieler verlängert den Auftrag, Spieler desselben Vereins gehen schneller (gleiche Spiele), die Reise zahlst du je Verein einmal; die Berichte kommen einzeln an, die Nachricht, wenn der Scout zurück ist. Jeder Scouting-Mitarbeiter übernimmt einen weiteren Auftrag gleichzeitig. Sind alle Scouts unterwegs, wird der Spieler **vorgemerkt** (bis zu 40): Der nächste freie Scout fährt los, das Reisegeld wird erst dann gebucht. Die Warteschlange siehst du unter Transfermarkt › Scouting. Jugendspieler anderer Vereine scoutest du auch direkt im **Vereinsprofil** (Reiter **Jugend**). Berichte veralten mit den Jahren – Spieler verändern sich.

## Weltspieler kaufen
Auch über Weltspieler kannst du verhandeln: Ablöse mit dem Verein, dann Gehalt mit dem Spieler. Auslandsvereine nehmen keinen Tauschspieler. Spieler aus dem Ostblock dürfen vor 1989 nicht in den Westen wechseln. Ohne Scoutingbericht kaufst du die Katze im Sack.`,
  },
  {
    id: 'transfers-market',
    category: 'squad',
    title: 'Transfers: Ablösen, Verhandlungen & Versprechen',
    keywords: ['transfer', 'ablöse', 'rekord', 'verhandlung', 'forderung', 'berater', 'handgeld', 'versprechen', 'stammplatz', 'ausstiegsklausel', 'raten', 'weiterverkauf', 'ausland', 'leihe', 'leihspieler', 'vorvertrag', 'fest verpflichtet'],
    body: `## Verhandlungen im Überblick
Unter **Transfermarkt › Verhandlungen › Übersicht** stehen alle **laufenden Verhandlungen** als Tabelle (Spieler, Verein, Gesprächsphase, aktueller Stand, Beginn und das Datum, an dem das Gespräch ohne neues Angebot einschläft). Daneben **Fest verpflichtet**: Spieler, die schon unterschrieben haben, aber erst später kommen (Einigung außerhalb des Transferfensters → Wechsel beim Öffnen; Vorvertrag → Tag nach Vertragsende), dazu eigene Spieler, die per Vorvertrag gehen, und der Stand des Transferfensters. Unten die **Leihspieler** in beide Richtungen mit Einsätzen, Minuten, Toren, Vorlagen und Note der Saison. Der Reiter **Meldungen & Bilanz** zeigt Meldungen, Wechselkandidaten, Transferbilanz und die Wechsel des Vereins.

## Die Rekordkurve
Ablösen folgen einer **Kurve der Spitzenablösen** je Jahr, recherchiert aus echten Rekordtransfers von 1975 bis heute (geglättet; ab 2027 fiktiv fortgeschrieben). Es gibt zwei Linien: **deutsche Vereine** (1976 etwa 1 Mio. DM, 2023 rund 95 Mio. €) und **international** (1975 etwa 3,6 Mio. €, 2017 Ausreißer 222 Mio. €).

- **Marktwert:** Bis 1990 ist ein Spieler mit Stärke 90 etwa die deutsche Spitzenablöse wert; schwächere entsprechend weniger, Stärkere höchstens das 1,3-Fache. Ab 1990 wächst die Spitze schneller als die Breite: Heute ist ein Weltklassespieler um 130–200 Mio. € wert (höchstens etwa das 1,5-Fache der Weltrekordablöse), ein guter Erstligaspieler um 15–25 Mio. €, ein Zweitligaspieler um 1 Mio. €. Was ein Verein tatsächlich verlangt, bleibt an die Rekordablösen seines Marktes gebunden.
- **Weiche Obergrenze:** Bis 70 % der Kurve wirkt sie nicht, darüber werden Forderungen gestaucht. Bei Spitzengeschäften kann ein **Bieterwettstreit** die Kurve übertreffen – in Simulationen liegt die Saisonspitze im Schnitt bei etwa 95 % der Kurve, in rund jeder vierten Saison darüber.
- **Ausland:** Große Auslandsvereine bieten nach der internationalen Kurve – ein Star bringt dort deutlich mehr.

## Verhandeln mit dem Verein
Im Transfermarkt und in deinen Beobachtungslisten startest du mit **Verhandeln** ein Gespräch. Dein Sportdirektor schätzt die Forderung – je besser dein Scouting, desto enger und genauer die Spanne. Die **Schmerzgrenze** des Vereins bleibt verdeckt.

| Einfluss auf die Forderung | Wirkung |
| --- | --- |
| Vertrag ≥ 3 Jahre / 2 Jahre | +25 % / +10 % |
| Vertrag endet in ≤ 1 Jahr (ab Bosman) | −35 bis −55 % |
| Leistungsträger (Top 3) / Ergänzungsspieler | +30 % / −12 % |
| Verein in Geldnot, Spieler auf der Transferliste, Spieler will weg | jeweils günstiger |
| Du bist ein Rivale | +15 % |
| Verhandlungshärte des Vereins | −8 bis +17 % |
| Bester Spieler eines gleich großen Vereins | „unverkäuflich“: +50 % |

Dein Angebot besteht aus **Ablöse**, **Zahlung** (sofort, zwei Raten – der Verein bewertet sie mit 93 % – oder ab 1990 drei Raten, 89 %), **Weiterverkaufsbeteiligung** (0/10/20 %), **Nachschlag nach Einsätzen** (fällig bei 20 Einsätzen), **Nachschlag bei Europapokal** (fällig am Saisonende, wenn du dich qualifizierst), bis 1998 einem **Ablösespiel** (Freundschaftsspiel beim Verkäufer, Einnahmen für ihn) und optional einem **Spieler-Tausch**: Der Verkäufer rechnet deinen Spieler mit 50–85 % seines Marktwerts an – je nachdem, ob er auf dessen Position Bedarf hat –, und der Tauschspieler muss selbst wechseln wollen. Leihen verhandelst du an einem eigenen Tisch („Leihe anfragen“, siehe Artikel „Leihen“). Ab **2005** die **Rückkaufoption** für den Verkäufer (zwei Jahre, senkt den Preis etwas). Ist dein Verein **direkter Tabellennachbar**, verlangt der Verkäufer 8 % mehr. Der Verein antwortet mit einem vollständigen **Gegenvorschlag** – je nach Lage besteht er auf Sofortzahlung, einer Beteiligung am Weiterverkauf oder einem Ablösespiel; übernimmst du den Gegenvorschlag, ist man sich einig. Punkte, die du für **nicht verhandelbar** erklärst, lässt er stehen und verlangt den Gegenwert anderswo (kostet Geduld). Wie der Tisch aufgebaut ist, steht im Artikel „Der Verhandlungstisch“. Lächerliche Angebote kosten viel **Geduld**; ist sie aufgebraucht, endet das Gespräch. Liegt die Ablöse (bei Raten: die erste Rate) über deinem **Transferbudget**, gibt der Vorstand das Angebot nicht frei: Es wird **nicht abgeschickt**, der Grund steht im Verlauf und unter dem Knopf. Unter **Auswirkung** kannst du dann direkt umschichten oder den Vorstand um mehr Transferbudget bitten (siehe „Der Verhandlungstisch“).

## Verhandeln mit dem Spieler
Danach überzeugst du den Spieler am selben Tisch – mit allen Vertragspunkten wie bei einer Verlängerung (Artikel „Vertragsverhandlung“); je mehr ihn dein Verein reizt, desto früher unterschreibt er. Was er will, hängt von seiner **Persönlichkeit** ab (Artikel „Spielerwünsche“). Sein **Berater** (bzw. er selbst) nennt eine überhöhte Forderung, das echte Mindestgehalt bleibt verdeckt. Du bietest **Gehalt** (pro Jahr oder pro Woche, je nach Einstellung), **Laufzeit**, **Handgeld** (zählt anteilig wie Gehalt, Geldgierige schätzen es mehr), **Beraterprovision** (fehlt sie, rät der Berater ab), **Treueprämie** (fällig bei Vertragsende, wenn er bleibt), **Erfolgsklausel** (+10/+20 % Gehalt bei einem Europapokal-Platz), ab **1996** eine **Ausstiegsklausel** (reizt Ehrgeizige und Abenteurer; zahlt ein Verein sie, wechselt der Spieler ohne Verhandlung) und **Versprechen**:

| Versprechen | Wird geprüft (Saisonende) |
| --- | --- |
| Stammplatz | mind. 60 % der Ligaspiele in der Startelf (Mahnung am 2. Januar) |
| Kapitänsbinde | Kapitän zum Saisonende |
| Europapokal / Um Titel spielen | Platz 1–5 / Platz 1–3 |
| Weitere Verstärkungen | mind. ein Zugang auf seinem Niveau |
| Einsätze zur Entwicklung (bis 21 J.) | mind. 15 Pflichtspiele |
| Freigabe bei Topangebot | du lehnst kein Angebot eines größeren Vereins ab |
| Umzug & Familie | sofort erfüllt, kostet einmalig etwas |
| Wunschposition | am Saisonende Startelf-Anteil ≥ 40 % und Einsatz in seinem Mannschaftsteil |
| Kein Verkauf an Rivalen | gilt die ganze Vertragslaufzeit; gebrochen, wenn du ihn an einen Rivalen verkaufst |

Was ihm wichtig ist, erfährst du im ersten Gespräch – mit gutem Scouting schon vorher (Wichtigkeit als Punkte neben jedem Versprechen). Die drei wichtigsten Versprechen zählen voll, jedes weitere bringt nur noch wenig – schaden tut ein zusätzliches Versprechen aber nie.

**Glaubwürdigkeit** (Start 70): Gehaltene Versprechen +5, gebrochene −15 – der Spieler verliert stark an Zufriedenheit und Moral. Wenig loyale oder sehr ehrgeizige Spieler wollen danach weg und lehnen ein halbes Jahr lang Vertragsgespräche ab. Die **Kabine** bekommt es mit: alle Mitspieler −2 Zufriedenheit, wer selbst offene Versprechen hat −4.

## Abschluss
Im Transferfenster (Juli/August, Januar) wird sofort gewechselt, sonst zum nächsten Fenster. Ab Bosman kannst du Spieler, deren Vertrag in höchstens sechs Monaten endet, ohne Ablöse per **Vorvertrag** holen. Du kannst beliebig viele Verhandlungen gleichzeitig führen; ohne neue Angebote schläft ein Gespräch nach 30 Tagen ein. Auch Spieler ausländischer Vereine (etwa aus den Europapokal-Kadern) sind verhandelbar – vor 1989 aber nicht aus dem Ostblock.

## Wenn andere bieten
Für deine Spieler bieten vor allem KI-Vereine, die auf seiner Position **Bedarf** haben und sich die Ablöse leisten können (Kaderplanung); für Stars melden sich auch einfach die Großen. Sie bieten nach ihrer verdeckten Höchstgrenze. Forderst du 25 % mehr, zahlen sie, wenn es in ihren Rahmen passt – sonst bessern sie oft bis zur Grenze nach oder springen ab.`,
  },
  {
    id: 'loans',
    category: 'squad',
    title: 'Leihen: ausleihen, verleihen, Bedingungen',
    keywords: ['leihe', 'leihen', 'ausleihen', 'verleihen', 'leihspieler', 'leihgebühr', 'kaufoption', 'kaufpflicht', 'einsatzgarantie', 'rückruf', 'stammverein', 'weiterverleihung', 'leihliste', 'fifa', 'leihgrenze'],
    body: `## Wo finde ich Leihen?
Unter **Transfermarkt › Leihen** mit drei Reitern: **Ausgeliehen** (deine Leihspieler mit Einsätzen, Minuten, Toren und Stärke seit Beginn, laufende Leihgespräche, Leihkandidaten anderer Vereine und die Regeln der Saison), **Verliehen** (deine verliehenen Spieler mit ihrer Entwicklung beim Leihverein, Einsatzgarantie, Kaufoption/Kaufpflicht und Rückruf; dazu die Leihliste) und **Angebote** (Leihangebote anderer Vereine). Einzelne Spieler erreichst du auch über das **Spielerprofil** (runder Knopf mit den zwei Pfeilen) und das **Rechtsklick-Menü**: „Leihe anfragen“ bei fremden, „Zur Leihe anbieten“ bei eigenen Spielern.

## Ausleihen
„Leihe anfragen“ öffnet den **Verhandlungstisch** mit drei Schritten: Verein → Spieler → Abschluss. Die Punkte:
- **Laufzeit:** halbe Saison (bis 31.12., Rückkehr im Winterfenster; bis 2021/22), bis Saisonende oder – von 1990 bis 2021/22 – über zwei Spielzeiten. Seit 2022 höchstens ein Jahr.
- **Gehaltsübernahme** 25–100 %: Den Rest zahlt der Stammverein; er erstattet ihn dir jeden Monatsersten.
- **Leihgebühr:** einmalig beim Wechsel, ab 1990 üblich.
- **Kaufoption** (ab 2000): Am Saisonende entscheidest du, ob du ihn zum vereinbarten Preis kaufst.
- **Kaufpflicht** (ab 2010): unbedingt, ab 20 Pflichtspielen für dich oder bei deinem Klassenerhalt (nicht unter den letzten drei). Ist die Bedingung am Saisonende erfüllt, wechselt er automatisch fest.
- **Einsatzgarantie mit Strafzahlung** (ab 2000): Fehlen am Leihende die zugesagten Pflichtspiele, zahlst du die Strafe.
- **Rückrufklausel** (ab 1995): Der Stammverein darf ihn im Januar zurückholen – die KI tut das, wenn er bei dir kaum in der Startelf steht.
- **Einsatz gegen den Stammverein:** In Deutschland erlaubt, per Absprache auszuschließen; in England verbietet es eine Ligaregel. Ein gesperrter Leihspieler fehlt in diesen Spielen automatisch.
- **Weiterverleihung:** bis 2021/22 per Klausel auszuschließen, seit 2022 verboten.

**So entscheidet der Stammverein:** Er rechnet die Leihe in Geld – übernommenes Gehalt, Leihgebühr, Klauseln – und vergleicht mit seiner Forderung; zu knappe Angebote kosten Geduld. **Leistungsträger** (Top 3 seines Kaders) und **Stammspieler** (Top 11, außer jungen Spielern ab Platz 9) verleiht er nicht. **Talente** (bis 21 oder bis 23 mit Luft nach oben) gibt er gern ab – aber nur, wenn sie spielen: Wären sie bei dir nicht Stammspieler, besteht er (ab 2000) auf einer **Einsatzgarantie**. Bei großen Talenten schrecken ihn Kaufpflicht und eine Kaufoption unter Marktwert ab. In den 70ern sind Leihen unüblich – die Vereine verlangen mehr und haben weniger Geduld.

**Der Spieler** stimmt zu, wenn er bei dir spielen würde (Stammspieler oder Rotation) oder mindestens zehn Einsätze garantiert sind; erfahrene Spieler lassen sich ungern als Ergänzung verleihen, und ein zu großer Schritt nach unten schreckt ab.

**Abschluss:** im Transferfenster (Juli/August, Januar) sofort, sonst mit dem nächsten Fenster. Sein Vertrag beim Stammverein läuft weiter (mindestens bis zum Leihende).

## Verleihen
Setze Spieler mit „Zur Leihe anbieten“ auf die **Leihliste**. Im Transferfenster melden sich montags und donnerstags Vereine mit Bedarf auf seiner Position, **bei denen er spielen würde** – Vereine deiner Liga, aber (wie bei der KI) meist eine oder zwei Klassen tiefer und je nach Epoche auch aus dem Ausland, bevorzugt aus den Nachbarländern – mit Laufzeit, Gehaltsanteil, eventuell Leihgebühr, und je nach Epoche Kaufoption, Kaufpflicht (nach Einsätzen), Einsatzgarantie oder Rückrufklausel. Auch ohne Leihliste fragen Vereine am 25.7. und 17.1. nach jungen Ergänzungsspielern. Antworten: **Annehmen**, **Bessere Bedingungen fordern** (volles Gehalt und eine Leihgebühr – wer den Spieler dringend braucht, geht mit, sonst ist das Angebot vom Tisch) oder **Ablehnen**; Frist fünf Tage.

Beim Leihverein sammelt er **Spielpraxis**: Einsatzminuten treiben seine Entwicklung wie bei dir. Unter Verliehen siehst du Einsätze, Minuten, Tore und die Stärke seit Leihbeginn; mit Rückrufklausel holst du ihn im Januar per Knopf zurück. Zieht der Leihverein am Saisonende die Kaufoption oder greift die Kaufpflicht, ist er weg – die Ablöse geht an dich. Bei Vereinen ohne vollen Kader (2. Liga abwärts, Ausland) spielt er sonntags simulierte Ligaspiele; Angebote von dort gelten bis Saisonende, mit vollem Gehalt.

## Ende der Leihe
- **31.12.** (halbe Saison): Rückkehr zum Winterfenster, Strafzahlung/Kaufpflicht werden vorher abgerechnet.
- **29./30.6.:** Einsatzgarantie (Strafzahlung), Kaufpflicht, dann Kaufoption (deine Entscheidung bzw. die der KI nach Einsätzen und Noten) oder Rückkehr. Leihen über zwei Spielzeiten zählen Einsätze über beide Saisons.
- Rückkehrer stehen wieder in deinem Kader; eine Nachricht nennt Einsätze und Stärke.

## Grenzen je Epoche
- **Bis 2021/22** keine Höchstzahl (KI-Vereine nehmen bis 2004 höchstens zwei Leihspieler, bis 2014 drei, danach vier).
- **Weltverband ab 2022/23:** höchstens 8 ver- bzw. ausgeliehene Profis je Verein, 2023/24 7, ab 2024/25 6; höchstens drei zwischen denselben zwei Vereinen; Spieler bis 21 und Eigengewächse zählen nicht. Laufzeit höchstens ein Jahr, keine Weiterverleihung.
- **National (Ligaverband)** im Spiel ab 2025/26 ebenfalls sechs; U21 ausgenommen.
- **England:** Leihen zwischen Vereinen derselben Liga sind erst ab 2003 erlaubt (die Football League ließ sie seit 1966 nur zwischen verschiedenen Ligen zu). Sonst sind Leihen innerhalb derselben Liga erlaubt. Die Ausländer- und Melderegeln (Kader › Spielermeldung) gelten auch für Leihspieler.

## Häufigkeit
Leihen sind in den 70ern selten, in den 80ern und frühen 90ern gelegentlich, ab Mitte der 90er üblich und ab den 2000ern Alltag (1. Liga 2003/04 rund 75 Leihen, 2023/24 rund 228).

**So verhalten sich die KI-Vereine:** Sie verleihen junge Ergänzungsspieler (18–22, ab 1995 bis 23) ohne Stammplatz mit Luft nach oben, ab 2005 auch geparkte Ergänzungsspieler bis 26 – an kleinere Vereine der Liga, meist aber eine oder zwei Klassen tiefer und ins Ausland. Umgekehrt **leihen sie selbst aus**: junge Ersatzspieler stärkerer Auslandsvereine für eine Position, auf der sie Bedarf haben (kleinere Vereine öfter als die Spitze; in Italien, Portugal und Spanien mehr als in Deutschland). Ab 2000 gibt es gelegentlich eine Kaufoption, ab 2010 auch eine Kaufpflicht (nach 20 Einsätzen oder bei Klassenerhalt), ab 1990 vereinzelt Leihen über zwei Spielzeiten. Am Saisonende kehren die Spieler zurück, sofern der Leihverein nicht kauft – Stammspieler beim Leihverein werden eher übernommen.

## Quellen
${LOAN_SOURCES.map((x) => `- ${x}`).join('\n')}`,
  },
  {
    id: 'transfers-window',
    category: 'squad',
    title: 'Transferbilanz & Top-Transfers',
    keywords: ['transferbilanz', 'top-transfers', 'transferfenster', 'fensterschluss', 'gerüchteküche', 'trainerkarussell', 'vertragsverlängerung', 'transfer des fensters', 'leihe', 'ablösefrei'],
    body: `## Wann erscheint sie?
Am **Tag nach jedem Fensterschluss** (Sommer: 31. August, Winter: 31. Januar) hält das Spiel an. Zuerst kommt die Zeitungsseite **Top-Transfers**: die zehn stärksten Neuzugänge der Vereine **deiner Liga**, die drei besten auf dem Podest. Mit **OK** geht es zur **Transferbilanz**. Abschalten kannst du beides mit „Diesen Bildschirm nicht wieder anzeigen“ oder in den Einstellungen; nachträglich öffnest du sie jederzeit im **Transfermarkt** über „Transferbilanz“ (mit Auswahl des Fensters).

## Was zählt zu einem Fenster?
Alle Wechsel seit dem letzten Fensterschluss – auch die außerhalb der Fristen, etwa Spieler mit Vertragsende am 1. Juli, Vorverträge, Leih-Rückkehrer oder Verkäufe ins Ausland. Gezählt werden die Vereine mit vollem Kader, die Unterklasse und das Ausland, soweit sie beteiligt sind.

## Aufbau
- **Links:** deine Liga und der **Transfer des Fensters** – der teuerste Wechsel (ohne Ablöse: der stärkste Neuzugang) mit Potenzial-Einschätzung deiner Scouts, Positionen, Ablöse und Vertragsende.
- **Reiter Transfers:** alle Wechsel, sortierbar nach jeder Spalte. Rechts filterst du nach national/international, Mannschaftsteil, Mindest-Ablöse und Mindeststärke. „Verein auswählen“ zeigt nur einen Verein.
- **Verträge:** Verlängerungen der Vereine (im Sommer nach dem Vertragsende, dazu deine eigenen).
- **Gerüchteküche:** gute Spieler der Liga mit auslaufendem Vertrag, auf der Transferliste oder unzufrieden – und welcher Verein angeblich interessiert ist. Nur Gerede.
- **Trainerkarussell:** Entlassungen, Rücktritte, Nachfolger und Trainer, die zum Fensterschluss wackeln.

Namen öffnen das Spielerprofil, Wappen und Vereinsnamen das Vereinsprofil. Dein Verein ist hervorgehoben.

## Speicher
Das Spiel merkt sich die letzten acht Fenster; die beiden neuesten vollständig, ältere mit den 60 bedeutendsten Wechseln. Bei älteren Spielständen wird das laufende Fenster aus den Spielerverläufen nachgebaut – Spieler, die das Spiel schon verlassen haben, fehlen dort.`,
  },
  {
    id: 'transfers-search',
    category: 'squad',
    title: 'Spieler suchen',
    keywords: ['spielersuche', 'suche', 'filter', 'transfermarkt', 'suchprofil', 'realistische transfers', 'eingespieltheit', 'herkunft', 'heimatregion', 'fähigkeiten'],
    body: `## So funktioniert es
Im **Transfermarkt** öffnet „Spieler suchen“ ein großes Suchfenster. Durchsucht werden **alle Spieler** der Vereine mit vollem Kader (nicht nur die abgabebereiten). Das Ergebnis erscheint in der Liste des Transfermarkts; „Suche aufheben“ zeigt wieder die abgabebereiten Spieler.

## Vorgaben
- **Allgemein:** Name, Nationalität, Alter, Stärke, **Potenzial** (nur als Spanne deiner Scouts – ein Spieler passt, wenn sich die Spanne mit deinem Bereich überschneidet), Form, Erfahrung, starker Fuß, Mindestgröße, „Darf nicht verletzt sein“.
- **Position:** Position oder ganzer Mannschaftsteil, Seite (links/zentral/rechts), „Nur beste Position“ (nur die Stammposition; sonst zählen Nebenpositionen und Spieler, die die Position fast so gut spielen).
- **Herkunft:** bis zu drei Heimatregionen bzw. Länder („oder“).
- **Fähigkeiten:** bis zu vier Attribute mit Mindestwert – dieselben Werte, die das Spielerprofil zeigt.
- **Eingespieltheit:** Positionsvertrautheit (0–100) auf einer Position.
- **Finanzen:** Marktwert und Gehalt (von/bis), Vertragsstatus (läuft in zwölf Monaten aus / langfristig gebunden), Transferstatus (Transferliste / abgabebereit). Ab **1996** gibt es Ausstiegsklauseln, ab **2005** Rückkaufoptionen – erst dann erscheinen die Häkchen.
- **Nur realistische Transfers:** nur Spieler, die nach ihren Wünschen grundsätzlich zu dir wechseln würden (siehe „Spielerwünsche“). Ob ihr Verein verkauft, steht auf einem anderen Blatt.
- **Suchgebiet:** alle Vereine, deine Liga oder Amateure/Unterklasse. Ausländische Vereine führt das Spiel ohne Kader.

Suchen kannst du benennen und speichern; sie liegen im Browser und gelten für alle Spielstände.`,
  },
  {
    id: 'transfers-wishes',
    category: 'squad',
    title: 'Spielerwünsche: Persönlichkeit, Wunschverein, Gehalt',
    keywords: ['persönlichkeit', 'charakter', 'wünsche', 'ehrgeiz', 'loyalität', 'geld', 'heimat', 'abenteuer', 'rampenlicht', 'familie', 'karrierephase', 'berater', 'provision', 'handgeld', 'verzicht', 'rivale', 'wunschverein', 'interesse'],
    body: `## Persönlichkeit
Jeder Spieler hat sieben verdeckte Charakterzüge (0–100): **Ehrgeiz**, **Loyalität**, **Geld** (Geldgier), **Heimatverbundenheit**, **Abenteuerlust**, **Rampenlicht** und **Familie** (wiegt mit dem Alter schwerer). Im Spielerprofil stehen unter **Charakter** die prägenden Züge (ab einem deutlichen Wert, höchstens zwei, der stärkste zuerst) als orange Marken; sticht keiner heraus, steht dort **Ausgeglichen**. Dazu kommen **Heimat** (Region seines Herkunftsvereins), **Jugendverein** und die **Karrierephase**:

| Phase | Alter | Was zählt |
| --- | --- | --- |
| Talent / Durchbruch | bis 24 | Spielzeit, Entwicklung; nimmt weniger Gehalt |
| Leistungshöhepunkt | 25–29 | Titel, Europapokal, großer Verein |
| Spätphase | 30–32 | der letzte große Vertrag: mehr Gehalt, längere Laufzeit |
| Ausklang | ab 33 | Ruhe, Familie, Nähe zur Heimat; Größe zählt kaum noch |

Am **Verhandlungstisch** (links, „Der Spieler“) stehen Persönlichkeit und Wünsche – bei fremden Spielern nur als Einschätzung, deren Genauigkeit von deinem Scouting und dem Verlauf der Gespräche abhängt; erst mit genug Kenntnis siehst du, was ihm wirklich wichtig ist.

## Wohin will er?
Der Reiz eines Vereins setzt sich aus Punkten zusammen (50 = neutral):
- **Größe** gegenüber seinem jetzigen Verein und gegenüber seiner Klasse – ein Star geht ungern zu einem Verein unter seinem Niveau (je ehrgeiziger, desto weniger).
- **Stammplatz-Chance**: wie viele Spieler seiner Positionsgruppe besser sind. Talente gewichten das am stärksten.
- **Europapokal**, **Trainer-Ansehen**, **tiefere Liga** (stark negativ).
- **Heimat**: Heimkehr zum Jugendverein, Rückkehr in die Region, Abschied aus der Heimat; **Ausland** reizt Abenteurer und schreckt Familienmenschen.
- **Große Bühne** (Großstadt, Spitzenverein) für Spieler mit viel Rampenlicht.
- **Bindung** an den jetzigen Verein (Loyalität × Jahre) und **Unzufriedenheit**.
- **Rivale**: Ein Wechsel zum Erzrivalen seines Vereins kostet viel; sehr loyale Spieler mit langer Bindung (oder Jugendverein) wechseln **nie** dorthin.

Die Interesse-Ampel: „Will unbedingt zu euch“, „offen“, „zögerlich“, „kein Interesse“. Ohne Interesse hilft höchstens sehr viel Geld – und nur bei Geldgierigen.

## Sofortige Absage
Ist ein Spieler **viel zu gut für deinen Verein** – seine Stärke liegt mindestens 8 Punkte über dem Ruf deines Vereins – und reizt ihn der Wechsel kaum, sagt er gleich ab, statt zu verhandeln. Ein kleines Fenster zeigt sein Gesicht, einen Satz von ihm oder seinem Berater und die Gründe (etwa: spielt mit seinem Verein im Europapokal, euer Verein ist zu klein, will in der Heimat bleiben). Je größer der Abstand, desto weniger genügt ein „zögerlich“. Die Schwelle entspricht der KI: Auch ein KI-Verein bekommt solche Spieler nie. Wächst der Ruf deines Vereins, öffnen sich diese Türen.

## Gehalt und Verzicht
Grundlage ist das **Marktgehalt** (Stärke, Liga-Niveau), dazu Karrierephase, Geldgier und die Größe des Vereins (große Vereine zahlen mehr). Wer wechselt, will mindestens 6 % mehr als bisher. Reizt ihn der Verein, **verzichtet** er auf bis zu 30 %; reizt er ihn nicht, verlangt er bis zu 35 % **Aufschlag** – Geldgierige verzichten kaum.

- **Bosman (ab 1996):** Ablösefreie Spieler verlangen 10 % mehr Gehalt und ein hohes **Handgeld** (8–25 Wochengehälter) – die gesparte Ablöse landet beim Spieler.
- **Berater:** In den 70ern verhandeln die meisten selbst. In Deutschland war Arbeitsvermittlung bis 1994 Sache der Bundesanstalt für Arbeit; der Weltverband regelt Spielervermittler ab 1994; nach Bosman hat fast jeder Profi einen Berater. Die übliche Provision (5–10 % des Gehalts über die Laufzeit) zahlt der Verein einmalig. Wer die Berater sind und wie sie verhandeln, steht im Artikel **Spielerberater**.

## Die KI hält sich an dieselben Regeln
KI-Vereine kaufen nur Spieler, die auch wollen. Deshalb sammeln sich die Stars bei den großen Vereinen: Die angesehensten Vereine holen im Sommer gezielt die Leistungsträger kleinerer Vereine, die Kleinen kassieren Ablöse und kaufen günstiger nach. Spieler ohne Vertrag suchen sich ihren Wunschverein unter den Vereinen, die sie brauchen; ehrgeizige Leistungsträger kleiner Vereine verlängern seltener. Von außen (Ausland, untere Ligen) bekommt ein Verein nur Spieler, die zu seinem Ansehen passen.`,
  },
  {
    id: 'agents',
    category: 'squad',
    title: 'Spielerberater',
    keywords: ['berater', 'spielerberater', 'anwalt', 'manager', 'agentur', 'superberater', 'provision', 'verhältnis', 'bosman', 'bluff', 'angebot', 'beraterwechsel'],
    body: `Berater sind eigene Personen mit Namen, Charakter und Einfluss. Wer einen Spieler vertritt, steht im Spielerprofil unter **Vertragsstatus › Berater** – beim Verweilen mit der Maus erscheinen seine Eigenschaften. Am Verhandlungstisch steht er neben dem Spieler und spricht mit Namen („sein Berater Krüger …“).

## Berater über die Epochen
| Zeit | Wer verhandelt | Einfluss |
| --- | --- | --- |
| 1975–1984 | Die meisten Spieler selbst, einzelne Stars mit einem **Anwalt** | gering |
| 1985–1993 | Persönliche **Manager** kommen auf | mittel |
| ab 1994 | Lizenzierte **Spielervermittler** (Regel des Weltverbands) | wachsend |
| ab 1996 | Nach Bosman hat fast jeder Profi einen Berater, erste **Agenturen** | groß |
| ab 2010 | Einige wenige **Superberater** vertreten viele Weltklassespieler | sehr groß |

Berater gehen in Rente, neue kommen nach, und manch kleiner Berater wächst über die Jahre zur Agentur oder zum Superberater.

## Charakter
Jeder Berater hat vier Eigenschaften: **Gier** (höhere Forderung und Provision), **Druck** (weniger Geduld am Tisch), **Seriosität** (wer wenig seriös ist, blufft öfter mit angeblichen Interessenten) und **Netzwerk** (sein Einfluss, mit der Epoche gewichtet). Superberater verlangen rund das Anderthalbfache der üblichen Provision.

## Dein Verhältnis zu einem Berater
Das Verhältnis reicht von **zerrüttet** über **neutral** bis **sehr gut**. Es steigt, wenn ihr euch einigt (mehr, wenn du die volle Provision zahlst) oder du einer Gehaltsforderung nachgibst; es sinkt, wenn Gespräche scheitern oder du eine Forderung ablehnst. Ohne Kontakt kühlt es jedes Jahr etwas ab.
- **Gutes Verhältnis:** etwas niedrigere Forderung und Provision, mehr Geduld.
- **Schlechtes Verhältnis:** teurer und ungeduldiger.
- **Zerrüttet mit einem mächtigen Berater:** Er bringt seine Spieler gar nicht erst zu dir – die Anfrage endet mit einer sofortigen Absage. Zerrüttete Verhältnisse heilen aber jeden Monat ein Stück, niemand bleibt für immer gesperrt.

## Berater bieten dir Spieler an
Ab 1988 melden sich Berater über das Newscenter und bieten dir Klienten an – selten und nur, wenn es passt: Der Spieler ist besser als dein schwächster Stammspieler auf seiner Position, will zu deinem Verein, und Ablöse und Gehalt passen ungefähr ins Budget. Angebote kommen im Transferfenster; die großen Agenturen und Superberater melden sich schon einige Wochen vorher (Juni, ab 10. Dezember). Ab 1996 kommen auch Hinweise auf Klienten, deren Vertrag im Sommer ausläuft. Mit Beratern, mit denen du schon Abschlüsse hattest, passiert das öfter. Jedes Angebot macht weitere im selben Fenster etwas seltener. Sagst du zu, beginnt das normale Transfergespräch – mit etwas mehr Geduld, weil er auf dich zukam.

## Berater wechseln
Im Spielergespräch kannst du einem eigenen Spieler raten, sich einen anderen Berater zu suchen – das Thema erscheint, wenn sein Berater gierig ist, euer Verhältnis schlecht ist oder Vertragsgespräche gescheitert sind. Gierige Berater und Spieler mit gutem Charakter (professionell, loyal, wenig geldgierig) machen die Zustimmung wahrscheinlicher, mächtige Berater halten ihre Klienten fester. Klappt es, könnt ihr gescheiterte Vertragsgespräche sofort neu aufnehmen, und für 120 Tage laufen Verhandlungen mit ihm etwas leichter. Der alte Berater ist verärgert; lehnt der Spieler ab, erfährt der Berater trotzdem davon. Einmal je Jahr und Spieler.`,
  },
  {
    id: 'private-life',
    category: 'core',
    title: 'Privatleben und Generationen',
    keywords: ['privat', 'privatleben', 'familie', 'partner', 'hochzeit', 'kinder', 'sohn', 'tochter', 'nachfolger', 'generation', 'erbe', 'junger manager', 'hintergrundgeschichte', 'freizeit', 'hobby', 'golf', 'energie', 'urlaub', 'weiterbildung', 'vermögen', 'haus', 'villa', 'auto', 'aktien', 'sparbuch', 'spende'],
    body: `## Wo
Der Menüpunkt **Privat** bündelt dein Leben neben dem Verein: **Karriere** (Managerbilanz, früher unter Zentrale – ein Klick auf Privat öffnet sie direkt), **Familie**, **Freizeit** und **Vermögen**. Im Karriere-Reiter **Lebenslauf** stehen dein Steckbrief, die **Wirkung auf den Verein** (Training, Gespräche, Kontakte, Spenden) und alle Stationen deines Lebens; Energie, Laune und die Bilanz der letzten Woche zeigt Freizeit › Zustand. Das Privatleben lässt sich beim Spielstart abschalten (Spielmodus › Einstellungen).

## Junger Manager (alte Spielstände)
Den eigenen Spielmodus „Junger Manager“ gibt es nicht mehr: Wer jung anfangen will, wählt im Teammanager ein Geburtsjahr ab 18 Jahren. Ältere Spielstände mit Hintergrundgeschichte (Das Erbe, Das Knie, Das Wunderkind, Der Notnagel) laufen unverändert weiter.

## Freizeit: der Wochenplan
Eine Woche hat **7 Abende**, jedes Pflichtspiel kostet einen; in Sommer- und Winterpause sind alle 7 frei. Sie verteilen sich auf Erholung, Partner, Familie, Hobby, Kontakte und Weiterbildung; montags wird ausgewertet. Unter **Wie planst du?** wählst du: **Automatisch** (Standard: mehr Erholung bei wenig Energie, englische Wochen kürzen zuerst Kontakte und Weiterbildung, Urlaub in der Pause wird gebucht), einen festen **Wochenrhythmus** (Arbeitstier, Ausgewogen, Familienmensch) oder **Selbst planen** (Abende frei verteilen, mit Vorschau).
- **Energie** sinkt mit jedem Spiel (Niederlagen etwas mehr) und steigt mit Erholung, Hobby und Urlaub. **Unter 30** wirkt das Training 3 % schwächer und Spielergespräche gelingen seltener.
- **Laune** folgt Ergebnissen, Hobby und den Menschen um dich. **Gesundheit** sinkt ab 50 langsam; Bewegung (Laufen, Rennrad, Fitness) hält dagegen.
- **Hobbys** kosten unterschiedlich viel und bringen Erholung – Golf, Segeln und Tennis zusätzlich **Kontakte**. Fitnessstudio ab 1982, Rennrad ab 1985.
- **Urlaub** (nur in den Pausen): Kurzurlaub eine Woche, Familienurlaub zwei Wochen mit Bonus für Beziehung und Kinder.
- **Lehrgänge**: Ein Lehrgang gilt einer Manager-Fähigkeit und bringt am Ende **direkt eine Stufe** (bis Stufe 6, darüber nur über Erfolge). Je höher die Stufe, desto **länger und teurer** der Lehrgang; Weiterbildungs-Abende machen ihn schneller, ein pausierter behält seinen Stand.

## Kontakte
Jeden Monat können Kontakte etwas bringen (Chance ≈ Kontakte ÷ 5 %): einen **Zuschuss eines Unternehmers** für den Verein, einen **Abend mit dem Vorstand** (Vertrauen +4) oder **gute Presse** (Ansehen).

## Partner und Familie
Ohne Partner lernst du eher jemanden kennen, wenn du Zeit für Partner und Hobby einplanst (Nachricht mit Wahl). Die **Beziehung** wächst mit gemeinsamer Zeit und sinkt, wenn nur der Verein zählt; unter 22 kommt es zur Krise (Urlaub, Reden oder Trennung). Ab 65 kannst du einen **Antrag** machen. Mit **Kinderwunsch** und guter Beziehung kommt Nachwuchs (bei gleichgeschlechtlichen Paaren oder später im Leben über Adoption). Eine **Scheidung** kostet die Hälfte des Vermögens.

## Kinder
Jedes Kind hat verdeckte Anlagen: **Fußballlust** (wächst mit gemeinsamer Zeit und Siegen), **Talent** (ab 6 als Einschätzung der Jugendtrainer), **Führungsstärke** und **Bindung** zu dir. Mit 6 entscheidest du über den Nachmittag (Verein, Musikschule, selbst wählen); **Söhne können ab 7 in deine eigene Jugend** – sie werden echte Jugendspieler mit deinem Nachnamen und entwickeln sich wie alle anderen (Frauenfußball läuft außerhalb des Spiels). Mit 16 fällt die Entscheidung: Profikarriere, Sportmanagement-Studium oder eigener Weg.

## Nachfolge und Generationen
Ab 18 kann ein Kind **den Verein übernehmen** (Privat › Familie). Dann **wechselst du die Person**: Du spielst mit deinem Sohn oder deiner Tochter weiter – eigenes Alter, eigenes Privatleben, eigene Familie. Die Hälfte des Vermögens geht mit, das Haus bleibt bei den Eltern; spielt das Kind noch, endet seine Spielerkarriere. Das Startansehen hängt von Führungsstärke und Studium ab. Ab 68 fragt der Vorstand nach dem Ruhestand, spätestens mit 78 übergibst du – ohne Kind an einen Nachfolger von außen, mit dem eine neue Familie beginnt. Der **Stammbaum** (links auf Privat › Familie, über die ganze Höhe) zeigt alle Generationen als Porträtkarten und wer wann Manager war; die Karten deiner Kinder tragen ihre Einschätzung (Lust auf Fußball, Talent, Führung, Bindung) und die Knöpfe „In die Jugend“ und „Geschenk“. Rechts stehen Partnerschaft und Nachfolge.

## Vermächtnis
Unter **Privat › Karriere › Vermächtnis** steht der **Vermächtnis-Wert** deiner Amtszeit mit seiner Rechnung: **Saisons im Amt × 3** und **Wert der Erinnerungsstücke** im Vereinsmuseum **× 5**. Übergibst du den Verein, wird der Wert festgehalten, und dein Nachfolger startet mit mehr Ansehen (je 60 Punkte +1, höchstens +8). Darunter zeigt die **Vitrine** in zwei Reihen jeden Titel deiner Amtszeit einmal mit Anzahl und Jahren, rechts daneben die Bilanz. Die **Nachfolge** zeigt schon vor dem Mindestalter, wer infrage käme (Co-Trainer, Vereinslegenden, dein Kind); übergeben kannst du ab 60.

## Vermögen
Dein **Gehalt** richtet sich nach Größe des Vereins und deinem Ruf (Fußballgehälter wachsen mit der Zeit stark). **Kosten** für Leben, Wohnen, Auto, Hobby und Kinder folgen den Verbraucherpreisen; Häuser wurden 2010–2022 zusätzlich teurer. Geld liegt auf dem **Konto**, dem **Sparbuch** (Zins der Zeit) oder im **Aktienfonds** (Boom und Crash wie an den großen Börsen, z. B. 1987, 2000–2002, 2008). Vom Mietwohnung bis zum Landsitz und vom Kleinwagen bis zum Sportwagen; ein schöneres Zuhause hebt Laune und Beziehung. Mit **Verein unterstützen** gibst du Privatgeld als Zuschuss an den Verein – der Vorstand rechnet es dir an.`,
  },
  {
    id: 'team-boost',
    category: 'core',
    title: 'Führungsspieler mit Teambonus',
    keywords: ['teambonus', 'führungsspieler', 'anführer', 'leader', 'bronze', 'silber', 'gold', 'führungsstärke', 'erfahrung', 'mitreißen'],
    body: `## Was ist das?
Ganz wenige Spieler mit **überragender Führungsstärke und viel Erfahrung** reißen ihren Mannschaftsteil mit. Sie tragen einen **Teambonus** in drei Stufen:
- **Bronze:** +0,5 %
- **Silber:** +1 %
- **Gold:** +2 %

Der Bonus wirkt **nur auf den Mannschaftsteil, in dem er spielt**: Torwart und Abwehrspieler stärken die Abwehr, Mittelfeldspieler die Spielkontrolle, Stürmer den Angriff – **solange er auf dem Platz steht** (wird er ausgewechselt oder fliegt vom Platz, ist er weg). Mehrere Führungsspieler im selben Mannschaftsteil addieren sich, je Teil höchstens **+3 %**.

## Woran erkennt man ihn?
Hinter dem **Namen** jedes Führungsspielers steht ein kleines **Wappenschild mit Winkeln** – überall, wo der Name eines Spielers mit vollem Datensatz erscheint (eigene und fremde Spieler): Kaderlisten, Aufstellung (Feld, Bank, Kaderliste), Textmodus und Wechsel-Bildschirm, Spieler-Infokarte, Transfermarkt, Spielerpool und Beobachtung, Kabine, Vereins- und Länderprofil, Gegner-Seite und Vorschau „Nächstes Spiel“.
- **Bronze**, ein Winkel: +0,5 %
- **Silber**, zwei Winkel: +1 %
- **Gold**, drei Winkel: +2 %

Die Zahl der Winkel zeigt die Stufe auch ohne Farbe. Zeigst du auf das Schild (oder tippst darauf), erscheint die Erklärung mit dem Bonus. Wird ein langer Name gekürzt, bleibt das Schild sichtbar. Unter Kader › Kader erklärt eine kleine Legende die drei Stufen, wenn dein Kader einen Führungsspieler hat. Im Spielerprofil steht der Teambonus zusätzlich unter dem Charakter. Weltspieler ohne vollen Datensatz (Spielerpool im Ausland) haben nie einen Teambonus.

## Wie bekommt man ihn?
Nur in der **Auf- und Abwertungsrunde**: Infrage kommt, wer mindestens 25 ist, als **höchste jemals erreichte Stärke** mindestens 66 hat und bei Führungsstärke und Erfahrung ganz oben steht. Maßgeblich ist immer die Höchststärke der Karriere, nicht die aktuelle Form. Meist geht es mit Bronze oder Silber los; Gold gibt es fast nur über spätere Aufwertungen. Im ganzen Spiel gibt es selten mehr als eine Handvoll bis etwa zwanzig solcher Spieler – Erfahrung sammeln vor allem frühe Stammspieler, Nationalspieler, Europapokal-Spieler und Titelträger – deshalb sind es meist gestandene Leistungsträger.

## Wie verliert man ihn?
Im Alter: Hat ein Führungsspieler **10 % seiner höchsten jemals erreichten Stärke** verloren, steigt die Chance langsam, dass er den Bonus in einer Bewertungsrunde verliert; ab **15 %** steigt sie drastisch. Weil der Abbau ab etwa 33 deutlich steiler wird, endet der Teambonus meist mit dem Karriereherbst.`,
  },
  {
    id: 'opponent',
    category: 'core',
    title: 'Der nächste Gegner (Aufstellung › Gegner)',
    keywords: ['gegner', 'gegneranalyse', 'nächstes spiel', 'direkter vergleich', 'mannschaftsteile', 'ausfälle', 'torjäger', 'taktik des gegners', 'spieltag', 'vorbereitung'],
    body: `## Wo
Der Hauptmenüpunkt heißt **Aufstellung** (früher Spieltag) mit Aufstellung, Taktik, **Gegner** und Spielplan. Die Seite Gegner zeigt immer das nächste eigene Pflichtspiel – Liga, Landespokal, Europapokal oder Gipfelpokal, je nachdem, was zuerst kommt.

## Aufbau
Oben zeigt ein **Stadionbild** die Paarung mit beiden Wappen, Datum, Stadion und Heim- oder Auswärtsspiel. Rechts stehen Tabellenplatz (aus der Liga des Gegners, auch im Ausland), Ø Stärke der Elf, Tore, der **direkte Vergleich** aus deiner Sicht und die Form der letzten fünf Spiele. Darunter drei Boxen:
- **Kräftevergleich:** die Mannschaftsteile (Ø der Besten je Teil: Torwart 1, Abwehr 4, Mittelfeld 4, Angriff 2) als Balken – deine Elf grau links, der Gegner dunkelblau rechts, in der Mitte der Abstand. Darunter die letzten vier Duelle.
- **Grundordnung:** die voraussichtliche Elf des Gegners auf einem liegenden Feld – gleiche Farben und Punkte wie deine eigene Taktik, die gefährlichsten Spieler mit Ring. Darunter Ausrichtung, Tempo, Pressing und Abwehrlinie als Kästchen.
- **Gefährlichste Spieler:** die drei stärksten Feldspieler mit Gesicht, Position, Stärke und Saisonwerten, darunter alle Ausfälle (verletzt, gesperrt, auf Länderspielreise).

Gegen Vereine ohne vollen Kader (Amateure im Pokal, Auslandsvereine) gibt es nur die geschätzte Stärke.`,
  },
  {
    id: 'world-club-cups',
    category: 'cup',
    title: 'Transatlantik-Pokal, Klub-Weltturnier und die anderen Kontinente',
    keywords: ['weltpokal', 'klub-wm', 'klub-weltmeisterschaft', 'interkontinentalpokal', 'tokio', 'südamerika', 'afrika', 'asien', 'kontinentalpokal', 'kontinente', 'welt', 'meisterliga', 'gruppenphase', 'pokalsieger', 'südamerika-pokal', 'afrika-pokal', 'asien-pokal', 'mittelamerika-pokal'],
    body: `## Wo
**Wettbewerbe › International › Welt** zeigt Transatlantik-Pokal, Klub-Weltturnier und Kontinentalsieger-Pokal (Modus der Epoche, Gruppen, Turnierbaum, Siegerliste) sowie die Kontinentalpokale Südamerikas, Nord- und Mittelamerikas, Afrikas, Asiens und Ozeaniens. Ein Klick auf eine Flagge öffnet das **Länderprofil** – auch für Brasilien, Mexiko, Ägypten oder Japan: Meister je Saison, Vereine mit Stärke, Titel im Kontinentalpokal.

## Wann spielst du mit?
Gewinnst du den Pokal der Landesmeister bzw. die Meisterliga, bist du in der folgenden Saison dabei. Deine Spiele stehen im Kalender und laufen wie ein Pokalspiel: Vorschau „Nächstes Spiel“, Textmodus oder Schnellsimulation, Spielbericht, Prämie, Titel in der Vitrine (Verein › Erfolge).

## Die Formate
- **Transatlantik-Pokal 1960–1979:** Hin- und Rückspiel gegen den Sieger Südamerikas (Herbst/Winter). Europas Meister sagten damals oft ab – im Spiel verzichtet ein KI-Meister manchmal, dann springt der Finalist ein oder der Transatlantik-Pokal fällt aus. Du sagst nie ab.
- **Transatlantik-Pokal 1980–2004:** ein Endspiel im Dezember auf neutralem Platz in Tokio.
- **Klub-Weltturnier Januar 2000:** acht Teams in zwei Vierergruppen, die Gruppensieger im Finale.
- **Klub-Weltturnier 2005–2023 (Dezember):** die sechs Kontinentalsieger, ab 2007 dazu der Meister des Gastlandes. Europa und Südamerika steigen im Halbfinale ein.
- **Kontinentalsieger-Pokal ab 2024 (Dezember):** die übrigen Kontinentalsieger spielen den Finalgegner aus, Europas Meister steigt im Finale ein.
- **Großes Klub-Weltturnier ab 2025, alle vier Jahre:** 32 Teams (12 aus Europa) in acht Vierergruppen, Achtelfinale bis Finale. Im Spiel im **Juli vor dem Ligastart**, damit das Turnier nicht über den Saisonwechsel läuft.

## Die anderen Kontinente
Dort kannst du nicht spielen, aber jedes Land mit 1. Liga läuft Spieltag für Spieltag mit (Wettbewerbe › Liga). Die Kontinentalpokale nehmen ihre Teilnehmer aus den **echten Endtabellen** dieser Ligen – auch aus Bolivien, Honduras, Senegal oder dem Irak, nicht nur aus den großen Ländern. Wer Meister wird, spielt im nächsten Jahr mit.

Modus und Startplätze folgen der Epoche, zum Beispiel:
- **Südamerika:** bis 1987 je Land Meister und Vizemeister in fünf Vierergruppen (je zwei Länder), dann Halbfinalgruppen mit dem Titelverteidiger und ein Finale mit Hin- und Rückspiel; 1988–1999 Achtelfinale; ab 2000 mehr Plätze für Brasilien und Argentinien, Mexiko bis 2016 als Gast, acht Gruppen; ab 2019 Finale in einem Spiel.
- **Nord- und Mittelamerika:** lange reines K.-o. mit Zonenrunden, 2009–2017 mit Gruppen, ab 2024 27 Teams und ein Endspiel.
- **Afrika:** bis 1996 nur die Meister im K.-o., ab 1997 Meisterliga mit Gruppen, später auch die Vizemeister der stärksten Länder.
- **Asien:** 1972–1985 kein Wettbewerb, danach Endrunden an einem Ort, ab 2003 Meisterliga mit Gruppen (West und Ost getrennt), ab 2024 Elite-Meisterliga mit zwei Ligaphasen zu zwölf Teams.
- **Ozeanien:** einzelne Turniere, jährlich ab 2005; Australien spielt ab 2006 in Asien.

## Pokalsieger und weitere Kontinentalpokale
Neben den Meisterpokalen laufen die zweiten Wettbewerbe der Kontinente, jeweils ab ihrem echten Einführungsjahr und im Modus der Epoche (Auswahl **Pokalsieger & weitere Pokale**). Weil die Ligen dort keinen Landespokal haben, gilt als **Pokalsieger** ein fest ausgeloster Verein unter den nächsten vier der Tabelle, die nicht im Meisterpokal stehen.
- **Südamerika:** Pokal der Südamerika-Sieger 1988–1997 (alle früheren Sieger des Meisterpokals), Südamerikanischer Verbandspokal 1992–1999, die Einladungsturniere Pokal des Südens und Pokal des Nordens 1998–2001 und ab 2002 der **Südamerika-Pokal** – ab 2017 mit den Absteigern aus dem Pokal der Landesmeister, ab 2021 mit Gruppenphase.
- **Afrika:** Afrika-Pokal der Pokalsieger 1975–2003, Afrikanischer Verbandspokal 1992–2003, ab 2004 beide zusammen als **Afrika-Pokal** (Pokalsieger, Ligadritte und Verlierer der Meisterliga-Qualifikation).
- **Asien:** Asien-Pokal der Pokalsieger 1991–2002, Asien-Pokal 2004–2024 für die Länder ohne feste Meisterliga-Plätze, ab 2025 **Asiatische Meisterliga 2** auch mit Japan, Korea oder Saudi-Arabien.
- **Nord- und Mittelamerika:** Pokal der Pokalsieger 1991 und 1993–1995 (die übrigen Ausgaben wurden nie zu Ende gespielt), Mittelamerika-Liga 2017–2022, ab 2023 **Mittelamerika-Pokal** mit vier Fünfergruppen.
- **Ozeanien** hatte nie einen dauerhaften zweiten Wettbewerb.
Titel dort zählt das Länderprofil (Kontinentalpokal, Titel der Vereine).

Die Spiele selbst werden nur nach Stärke ausgerechnet (kein Kader, kein Spielbericht). Mit „Historische Entwicklung der Vereine“ (Historisch/Streng) haben die echten Sieger einen Vorteil. Gruppen und Turnierbaum stehen für die letzten acht Jahre, ältere Jahre nur mit Sieger und Finale.

## Gegner
Spielst du gegen einen Verein eines anderen Kontinents, bekommt er für dieses Spiel einen vollen Kader – Namen und Gesichter passend zum Land, Stärke wie sein Verein. Nach der Saison wird der Kader wieder gelöscht.`,
  },
  {
    id: 'supercup',
    category: 'cup',
    title: 'Gipfelpokal, Auftaktpokal und Europäischer Gipfelpokal',
    keywords: ['supercup', 'ligapokal', 'europäischer supercup', 'saisonauftakt', 'meister gegen pokalsieger', 'double', 'kleine pokale', 'titel'],
    body: `## Wo
**Wettbewerbe › Nationale Pokale › Gipfelpokal** (bzw. Auftaktpokal in seiner Epoche) zeigt den Wettbewerb deines Landes in der laufenden Saison, die Regeln der Epoche, die Siegerliste seit deinem Start und die letzten Sieger der übrigen Länder. Eigene Spiele stehen im Kalender und laufen wie ein Pokalspiel (Vorschau, Textmodus, Schnellsimulation). Der **Europäische Gipfelpokal** hat einen eigenen Reiter unter **Wettbewerbe › International** (Spiel der Saison, Regeln, alle Sieger seit deinem Start).

## Wer spielt?
Meister gegen Pokalsieger der Vorsaison. Holte der Meister das Double, rückt je nach Land und Zeit der **Pokalfinalist** oder der **Vizemeister** nach.

## Deutschland
- **1987–1996 Gipfelpokal:** ein Spiel im Juli, Gegner beim Double der Pokalfinalist.
- **1997–2007 Auftaktpokal:** sechs Mannschaften im Juli – Meister und Pokalsieger direkt im Halbfinale, die nächsten Plätze der Liga im Viertelfinale.
- **ab 2010 Gipfelpokal:** ein Spiel eine Woche vor dem Ligastart beim Pokalsieger, bei Remis direkt Elfmeterschießen; beim Double spielt der Vizemeister.
- Die DDR spielte 1989 einen einzigen Gipfelpokal.

## Andere Länder
Jedes Land der Spielwelt spielt seinen Gipfelpokal in den historischen Epochen (z. B. England schon 1975 mit geteiltem Titel bei Remis bis 1992, Italien ab 1988, Spanien ab 1982 mit Hin- und Rückspiel, ab 2019 mit vier Mannschaften im Januar, Frankreich ab 1995). Spielst du dort, gelten die Regeln dieses Landes.

## Europäischer Gipfelpokal
Der Sieger des Landesmeister-Wettbewerbs (Meisterliga) gegen den Sieger des Pokalsieger-Wettbewerbs (bis 1999) bzw. des Europa-Pokals (ab 2000), vereinfacht in einem Spiel Ende August.

## Lohn
Antrittsgeld und Siegprämie (Auftaktpokal und Europäischer Gipfelpokal höher), Heimspieleinnahmen für den Ausrichter, ein Titel im Trophäenschrank und in der Karriere – und ein Spiel unter Wettkampfbedingungen kurz vor dem Ligastart. Siege und Niederlagen wirken wie gewohnt auf Form und Moral.`,
  },
  {
    id: 'national-teams',
    category: 'squad',
    title: 'Nationalmannschaften, Länderspiele, WM und EM',
    keywords: ['nationalmannschaft', 'länderspiel', 'länderspielpause', 'abstellung', 'wm', 'em', 'weltmeisterschaft', 'europameisterschaft', 'turnier', 'bundestrainer', 'marktwert', 'nationalspieler', 'qualifikation', 'nationenliga', 'kontinentalturniere', 'südamerikameisterschaft', 'afrikameisterschaft', 'asienmeisterschaft', 'ozeanienmeisterschaft', 'heimische liga', 'olympia', 'olympisches turnier', 'u20', 'u17', 'u21', 'junioren-weltmeisterschaft', 'golfpokal', 'südostasienmeisterschaft', 'ostasienmeisterschaft', 'goldpokal', 'weitere turniere'],
    body: `## Wo
**Wettbewerbe › Nationalteams** zeigt unter „Übersicht“ die Nationalmannschaft deines Landes (Stärke, Platz in der Weltrangliste, Termine), das aktuelle Aufgebot, deine Nationalspieler, das laufende bzw. letzte Turnier mit Gruppen und K.-o.-Runden sowie Länderspiele und Turniersieger (alle Turniere: eigene Seiten Weltmeisterschaft und Europameisterschaft, siehe unten); der Reiter **Weltrangliste** zeigt die ganze Liste (siehe „Weltrangliste der Nationalmannschaften“). Im Spielerprofil stehen Länderspiele und Tore.

## Wer spielt mit?
Alle Mitglieder des Weltverbands spielen – rund 210 Nationen, jede mit Flagge und Stärke je Epoche, auch die, deren Spieler du nie siehst. Aufgebote stellt der jeweilige Nationaltrainer aus den Spielern der Spielwelt zusammen: drei Torhüter, dann die Besten nach Stärke, mit einer leichten persönlichen Note; ab Mitte 30 wird es schwer. Verletzte fahren nicht mit. Die Deutschen der DDR-Vereine spielen bis zur Einheit (3. Oktober 1990) für die DDR, danach für Deutschland.

## Staaten, die es nicht mehr gibt
Ein Land gilt für Spieler, Trainer und Mitarbeiter nur, solange es besteht. Bis 1992 heißt die Nationalität **Tschechoslowakei**, bis 1991 **Sowjetunion** und **Jugoslawien** – auch wenn die Herkunft eines Spielers „Kroatien“ oder „Russland“ ist. Am **1. Januar nach dem Zerfall** (1992 Sowjetunion und Jugoslawien, 1993 Tschechoslowakei) wechseln alle aktiven Spieler zur Nachfolge-Nation: Tschechien oder Slowakei, Russland oder Ukraine, Serbien, Kroatien, Bosnien-Herzegowina, Slowenien oder Nordmazedonien. Wer wohin gehört, steht fest: zuerst nach der Herkunft, dann nach dem Nachnamen, sonst fest je Spieler nach der Größe der Länder – beim nächsten Laden kommt dasselbe heraus. Einheimische eines Vereins im Ausland tragen die Nation seines Landes (Verein in der Slowakei: Slowakei, in der Ukraine: Ukraine, in Bulgarien: Bulgarien). Flagge und Text im Spielerprofil, Listen, der Filter „Land“ und die Aufgebote der Nationalmannschaften richten sich danach. Ältere Spielstände werden beim Laden einmalig umgestellt.
Hat ein Land nicht genug Spieler in der Spielwelt, füllt der Verband sein Aufgebot mit Spielern aus der eigenen Liga auf: Sie stehen mit **„Spielt in der heimischen Liga“** statt eines Vereins im Aufgebot, altern von Jahr zu Jahr mit und verschwinden, sobald genug echte Spieler dieses Landes da sind.
Die **Stärke** einer Nation ist die Startelf aus ihrem Aufgebot. Spielt der Großteil ihrer Spieler außerhalb der Spielwelt (Südamerika, Afrika, Asien), zählt die Grundstärke des Landes mehr.

## Länderspielpausen
Die Termine folgen dem Länderspielkalender der jeweiligen Zeit:
- **Bis 1995/96:** einzelne Länderspiele mittwochs im September, Oktober, November, März und April. Die Liga spielt samstags weiter; abgestellt wird Dienstag und Mittwoch.
- **1996/97 bis 2013/14:** Doppel-Fenster mit zwei Spielen (Samstag + Mittwoch, ab 2010 Freitag + Dienstag) im September und Oktober, im März und Juni, wenn im Sommer kein Turnier ist, und im November vor einem Turnier (Entscheidungsspiele). Die Liga pausiert an diesen Wochenenden. Dazu einzelne Freundschafts-Mittwoche im August (ab 1998), Februar und November.
- **2014/15 bis 2025/26:** Fenster von Montag bis Dienstag der Folgewoche mit zwei Spielen im September, Oktober, November, März und – ohne Turnier – im Juni. 2020/21 gab es drei Spiele je Fenster, im September 2021 ebenso. Wegen der WM im Winter 2022 spielten die Nationen im Juni 2022 viermal, im September spät, im Oktober und November gar nicht.
- **Ab 2026/27:** ein langes Fenster Ende September bis Anfang Oktober (16 Tage, vier Spiele), dazu November, März und – ohne Turnier – Juni mit je zwei Spielen.
Fällt ein Fenster in eine WM oder EM, entfällt es. Nationen, die gerade bei einem Turnier sind, spielen in einem Fenster nicht mit. Freundschafts-Termine bleiben Freundschaftsspiele.
In den Fenstern laufen zuerst die **Qualifikationsgruppen** und die **Nationenliga**; wer gerade kein solches Spiel hat, bestreitet ein Freundschaftsspiel.

## Qualifikation
Jedes Turnier mit Qualifikation (WM je Kontinent, EM, Afrika-, Asien- sowie Nord- und Mittelamerikameisterschaft) hat echte Gruppen mit Hin- und Rückspielen. Gastgeber sind gesetzt. Die Plätze verteilen sich nach der Tabelle: bei vielen Plätzen die Ersten und Zweiten (dazu die besten Zweiten bzw. Dritten nach Punkten je Spiel), sonst die Gruppensieger. Gibt es mehr Gruppen als Plätze, spielen die Gruppensieger am Ende **Entscheidungsspiele** mit Hin- und Rückspiel. In **Europa** folgt die Qualifikation dem Modus der jeweiligen Ausgabe: EM 1976 acht Gruppen, deren Sieger im Viertelfinale (Hin und Rück) die vier Endrundenteilnehmer ermitteln – der Gastgeber wird erst danach bestimmt; 1980–1992 sieben Gruppensieger; 1996 die Sieger und die besten Zweiten; 2000, 2004 und 2012 Sieger direkt, Zweite in Entscheidungsspielen; ab 2008 die beiden Ersten. Bei der WM ebenso je Ausgabe (z. B. 1998–2022 Gruppensieger direkt, Zweite in Entscheidungsspielen). Bei der Afrikameisterschaft ist der Titelverteidiger bis 2012 gesetzt. Die Gruppengröße richtet sich nach den Terminen bis zum Stichtag (40 Tage vor dem Anpfiff); was bis dahin nicht gespielt ist, wird dann nachgeholt. Beginnt dein Spiel mitten in einer Qualifikation, sind die bisherigen Spieltage schon gespielt. Die Südamerikameisterschaft und die Ozeanienmeisterschaft spielen alle Mitglieder bzw. die Besten ohne Qualifikation.

## Nationenliga
Ab 2018 spielt Europa im Herbst gerader Jahre die **Nationenliga**: Ligen A bis D mit Vierergruppen (2018 kleiner), Hin und Rück. Die Gruppensieger der Liga A spielen im Folgejahr die Endrunde (Halbfinale, Finale), Gruppensieger steigen auf, Gruppenletzte ab. Nord- und Mittelamerika hat ab 2019 eine eigene Nationenliga (Ligen A bis C, Endrunde im Folgejahr).
Liga (1. und 2. Ebene), Landespokal, Europapokal und Nachholspiele werden nie in ein Fenster gelegt. Abgestellte Spieler fehlen dir vom Beginn des Fensters (einzelne Termine: Vortag; Doppel-Fenster bis 2013: zwei Tage vor dem ersten Spiel; ab 2014: Montag) bis zum letzten Spiel, kommen weniger frisch zurück und können sich verletzen (selten).

## WM und EM
Gastgeber, Termine und Teilnehmerzahl wie historisch: EM 1976 mit 4 Teams, 1980–1992 mit 8, 1996–2012 mit 16, ab 2016 mit 24; WM 1978 mit 16, 1982–1994 mit 24, 1998–2022 mit 32, ab 2026 mit 48. Der **Modus** folgt der Geschichte: WM 1978 mit einer Zwischenrunde in zwei Vierergruppen (Sieger ins Finale, Zweite um Platz 3), WM 1982 mit vier Dreiergruppen und Halbfinale, ab 1986 K.-o. ab dem Achtelfinale (mit den besten Dritten). Die K.-o.-Runden folgen dem festen **Turnierbaum** der Verbände (1A gegen 2B, die besten Dritten nach den damaligen Tabellen), gelost wird mit **Töpfen** (Gastgeber und Gesetzte in Topf 1, bei der WM höchstens ein Team je Kontinent in einer Gruppe, aus Europa zwei). Ein **Spiel um Platz 3** gibt es bei jeder WM und bei der EM bis 1980. Bei Gleichstand nach 90 Minuten: Verlängerung und Elfmeterschießen, bei EM 1996/2000 und WM 1998/2002 mit **Golden Goal** (das erste Tor entscheidet), bei der EM 2004 mit **Silver Goal**. Ab 1994 zählt ein Sieg drei Punkte. Die Teilnehmer kommen aus der Qualifikation (siehe unten), bei der WM mit den historischen Plätzen je Kontinent; der Weltmeister ist bis 2002 ohne Qualifikation dabei. Kader: 22 Spieler bis 2000, 23 bis 2020, 26 ab 2021. Die WM 2022 in Katar läuft im Winter – die Liga pausiert dafür.
**Wer gewinnt?** Die Stärke der Mannschaften zählt bei Turnieren deutlich: Die vier stärksten Nationen holen etwa die Hälfte der Titel, Außenseiter kommen manchmal weit, gewinnen aber selten. Der Gastgeber hat Heimvorteil, alle anderen spielen auf neutralem Platz. Jeder Spielstand hat seinen eigenen Turnierverlauf: Dieselbe WM kann in zwei Spielständen verschiedene Sieger haben.
**25 Tage vor dem Anpfiff** stehen die Aufgebote fest; eine Woche vorher reisen die Spieler ins Quartier und bleiben weg, bis ihre Mannschaft ausscheidet. Danach kommen sie weniger frisch zur Vorbereitung.

## Kontinentalturniere
Unter **Wettbewerbe › Kontinentalturniere** wählst du im Reiter das Turnier: **Südamerika** (Südamerikameisterschaft, bis 1983 über Monate verteilt mit Hin- und Rückspielen, ab 1993 mit Gästen aus Nord- und Mittelamerika oder Asien), **Afrika** (ab 1976, 8 bis 24 Teams), **Asien** (ab 1976), **Nord-/Mittelamerika** (ab 1977, bis 1989 als Liga, ab 1991 im Sommer der ungeraden Jahre), **Ozeanien** (ab 1980), **Kontinentalmeister** (Turnier der Kontinentalmeister 1992–2017 mit Gastgeber, Weltmeister und den Kontinentalmeistern, Golden Goal 1995–2003), **Duell** (Europameister gegen Südamerikameister 1985, 1993 und 2022) sowie die **Nationenliga** Europas und Nord-/Mittelamerikas. Gastgeber, Termine, Teilnehmerzahl und Modus folgen der echten Geschichte – auch das Spiel um Platz 3 (z. B. Afrika ab 1978, Asien bis 2011, Südamerika ab 1987) und dass in Südamerika ab 1993 vor dem Finale ohne Verlängerung gleich ein Elfmeterschießen folgt; danach geht es im gewohnten Rhythmus weiter. Die Seite zeigt wie bei WM und EM Gruppen, K.-o.-Runden oder Finalrunden, den Steckbrief und die Siegerliste – vor deinem Spielstart die echten Sieger. Über den Schalter **Endrunde | Qualifikation** siehst du die Gruppen der Qualifikation.
Spieler deines Vereins fahren auch zu diesen Turnieren und fehlen dir dann (über Monate verteilte Turniere ausgenommen). Ein Titel steigert den Marktwert etwas weniger als ein WM- oder EM-Titel.

## Weitere Turniere
Unter **Wettbewerbe › Weitere Turniere** stehen im Reiter: **Olympia** (Olympisches Fußballturnier, bis 1988 mit A-Teams – Profis aus Westeuropa und Südamerika fehlen, die Staatsamateure des Ostblocks sind stark; ab 1992 Auswahlteams unter 23, ab 1996 mit bis zu drei älteren Spielern), **U20-WM** (Junioren-Weltmeisterschaft ab 1977, 16 Teams, ab 1997 24), **U17-WM** (ab 1985, 16 bis 48 Teams, ab 2025 jährlich), **U21-EM** (ab 1978, bis 1992 über Monate mit Hin- und Rückspielen, ab 2021 16 Teams), **Golfpokal** (die Länder am Golf, bis 2003 jeder gegen jeden), **Südostasien** (ab 1996), **Ostasien** (ab 2003, vier Teams jeder gegen jeden) und **Goldpokal** (die Weltmeister 1980/81 in Montevideo).
Jugend- und Olympiateams spielen mit eigenen **Jahrgangsaufgeboten** aus den Spielern der Spielwelt (fehlen welche, ergänzt der Verband Talente aus der heimischen Liga). Für diese Turniere werden **keine Spieler abgestellt** – sie bleiben dir erhalten. Sie zählen nicht als A-Länderspiele, nicht für die Weltrangliste und nicht für deine Arbeit als Nationaltrainer. Golfpokal, Südostasien, Ostasien und Goldpokal spielen die A-Teams: Wer dabei ist, fährt hin, und die Spiele zählen für die Weltrangliste.
## Seiten Weltmeisterschaft und Europameisterschaft
Unter **Wettbewerbe › WM** und **Wettbewerbe › EM** hat jedes Turnier eine eigene Seite. Oben rechts wählst du die Ausgabe (Pfeile blättern, die Liste nennt das laufende Turnier und das nächste geplante). Links stehen Gruppen und K.-o.-Runden – Ergebnisse wie immer erst ab ihrem Spieltag –, rechts oben Gastgeber, Termine, Modus, Sieger, Endspiel, das Abschneiden deines Landes und die Torjäger, rechts unten die **Siegerliste** (Klick öffnet das Turnier) bzw. umgeschaltet die **Titel je Land**.
- Turniere, die im Spiel gespielt wurden, bleiben mit Gruppen und Spielen gespeichert (die letzten 16 je Turnier).
- Turniere **vor deinem Spielstart** (WM ab 1930, EM ab 1960) zeigen nur das echte Endspiel – grau in der Siegerliste. Die BR Deutschland zählt dort als Deutschland.
- Aus älteren Spielständen kennt das Spiel für frühere Turniere nur Sieger, Finalist und Torschützenkönig.

## Folgen für deinen Verein
- **Marktwert:** Nationalspieler sind mehr wert (bis +15 % mit vielen Einsätzen, solange sie berufen werden). Ein starkes Turnier gibt einen zusätzlichen Schub – Titel +30 %, Finale +20 %, Halbfinale +12 %, Viertelfinale +6 %, dazu Tore –, der über zweieinhalb Jahre abklingt. Gilt für Verkauf, Kauf und alle Vereine.
- **Form und Moral:** Siege im Nationaltrikot heben die Form ein wenig, Welt- und Europameister kommen mit Schwung und Stolz zurück.
- **Fehlzeiten:** Wer viele Nationalspieler hat, verliert sie in den Fenstern – plane Ersatz ein, vor allem in Epochen ohne Länderspielpause.

## Selbst Nationaltrainer
Zusätzlich zum Verein kannst du eine Nationalmannschaft betreuen – siehe „Nationaltrainer: zusätzlich eine Nationalmannschaft“.`,
  },
  {
    id: 'world-ranking',
    category: 'squad',
    title: 'Weltrangliste der Nationalmannschaften',
    keywords: ['weltrangliste', 'rangliste', 'elo', 'punkte', 'fifa', 'platz', 'nationalmannschaft', 'länderspiel', 'ausgabe', 'verlauf'],
    body: `## Wo
**Wettbewerbe › Nationalteams › Weltrangliste** zeigt alle Nationen mit Platz, Veränderung, Kontinent, Punkten und Punkte-Veränderung (Filter je Kontinent), dazu dein Land mit dem Verlauf seines Rangs und die größten Sprünge seit der letzten Ausgabe. Im **Länderprofil** (Klick auf eine Flagge) steht auf der Übersicht die Box „Weltrangliste“: Platz, Punkte, ± zur Ausgabe davor, die Nachbarn in der Liste (bei wenig Platz nur die eigene Zeile) und der Verlauf über die Jahre. Fährst du mit der Maus über einen Verlauf, zeigt ein Kärtchen die Ausgabe (je Jahr die Ausgabe zum Jahresende, rechts die aktuelle), den Platz und die Veränderung seit dem Punkt davor; bei der aktuellen Ausgabe auch Punkte und ± Punkte. Frühere Punktzahlen speichert das Spiel nicht, nur den Platz.

## Wie wird gerechnet?
Wie bei der bekannten Elo-Weltrangliste des Fußballs: Jede Nation hat Punkte, jedes Länderspiel verschiebt sie. Wer gewinnt, bekommt Punkte vom Verlierer – umso mehr, je stärker der Gegner war, je wichtiger das Spiel und je deutlicher das Ergebnis.
- **Gewicht:** WM-Endrunde 60, EM-Endrunde und Kontinentalturniere 50, Qualifikation, Nationenliga und Ozeanienmeisterschaft 40, Freundschaftsspiel 20.
- **Deutlichkeit:** Sieg mit zwei Toren ×1,5, mit drei ×1,75, danach je Tor ein Achtel mehr.
- **Heimvorteil:** die Heimmannschaft wird mit 100 Punkten mehr gerechnet – ein Heimsieg bringt deshalb weniger als ein Auswärtssieg. Bei WM und EM spielt nur der Gastgeber zu Hause.
- **Elfmeterschießen** zählt als Unentschieden, ein Sieg nach Verlängerung als Sieg.

## Start und Fortschreibung
Zu Spielbeginn stehen die Nationen so, wie es die Geschichte nahelegt (1975 vorne: BR Deutschland, Niederlande, Brasilien, Polen, England) – nachgerechnet aus allen echten Länderspielen bis zum Startjahr. Danach zählt **nur, was im Spiel gespielt wird**: Länderspielfenster, Qualifikation, WM und EM. Ein Spiel geht am Tag danach in die Punkte ein. Damit die Liste über Jahrzehnte glaubwürdig bleibt (Länder spielen meist nur gegen Nachbarn aus dem eigenen Kontinent), rückt jede Nation am Monatsersten ein Stück an ihren Richtwert heran (6 % des Abstands, wer ein Jahr lang nicht spielt 10 %). Der Richtwert ist ihr historischer Wert – ist die Mannschaft im Spiel stärker oder schwächer als ihre Grundstärke, verschiebt er sich mit. Ergebnisse bewegen die Liste also kurz- und mittelfristig (ein Turniersieg wirkt etwa ein Jahr nach), die Stärke im Spiel auf Dauer. Spiele außerhalb Europas in Fenstern der EM-Qualifikation zählen als Freundschaftsspiel.
Nachfolgestaaten übernehmen die Punkte: Russland die der Sowjetunion, Serbien die Jugoslawiens, Tschechien die der Tschechoslowakei. Neue Nationen beginnen bei ihrem Richtwert.

## Ausgaben
Wie beim Weltverband erscheint die Liste **am Monatsersten**. Das ± vergleicht mit der Ausgabe davor. Die Januar-Ausgabe hält den Platz zum Jahresende fest – daraus entsteht der Verlauf (die letzten 30 Jahre). Ältere Spielstände bekommen die Liste beim Laden aus den Richtwerten; der Verlauf bis dahin und die Ausgabe davor kommen dann ebenfalls aus den historischen Richtwerten, ab dem Laden zählen die Länderspiele im Spiel.

## Weltrangliste und Stärke
Die **Stärke** einer Nation (Startelf aus den Spielern der Spielwelt) entscheidet über Ergebnisse, Qualifikation und die Ziele eines Nationaltrainers. Die **Weltrangliste** misst dagegen, was dabei herauskommt – eine starke Mannschaft mit schwachen Ergebnissen steht hinten, bis sie gewinnt.`,
  },
  {
    id: 'national-coach',
    category: 'squad',
    title: 'Nationaltrainer: zusätzlich eine Nationalmannschaft',
    keywords: ['nationaltrainer', 'bundestrainer', 'aufgebot', 'nominieren', 'nominierung', 'verband', 'vertrauen', 'ziel', 'rücktritt', 'entlassung', 'angebot', 'kopfleiste', 'umschalten', 'nationalteam'],
    body: `## Wie wirst du Nationaltrainer?
- **Bei Spielbeginn:** im Assistenten (Schritt Spielmodus) „Zusätzlich Nationaltrainer“ einschalten und eine Nation wählen – alle, die im Startjahr bestehen und spielen dürfen, mit ihrem Rang nach Grundstärke. Standard: aus.
- **Mitten im Spiel nur über Angebote:** Nach jedem großen Turnier trennen sich Verbände, deren Ziel verfehlt wurde (manchmal auch andere), von ihrem Trainer. Passt dein Ansehen (Privat › Karriere), fragt dich der Verband per Nachricht – kleine Nationen früh, große erst nach Erfolgen. Nur wenn du gerade keine Nationalmannschaft hast; bewerben kannst du dich nicht.

## Verein und Nationalteam
Du bleibst Manager deines Vereins. Oben in der Kopfleiste stehen dann Wappen und Flagge nebeneinander: die gerade nicht gewählte Seite ist ausgegraut, unter der Maus farbig. Ein Klick auf die Flagge schaltet die ganze Oberfläche in die **Sicht des Nationalteams** – schlankes Menü (Zentrale mit Länderspiel-Widgets, Nationalteam, Beobachten = Spielerpool/Scouting, Wettbewerbe, Privat), Akzent in den Landesfarben. Ein Klick aufs Wappen schaltet zurück. Das ist nur eine Ansicht: Zeitlauf und Spielstand bleiben gleich. In der Vereinssicht markieren Wettbewerbe › Nationalteams und das Länderprofil deine Nation mit „Dein Team“, der Kalender zeigt ihre Termine.

## Aufgebot
Drei Tage vor jedem Länderspielfenster und kurz vor dem Turnier kommt der Termin **„Aufgebot nominieren“** – eine Nachricht mit Entscheidung, die Zeit hält an. Unter Nationalteam › Aufgebot stehen alle Kandidaten der Nation (Spieler der Spielwelt), dein Co-Trainer hat einen Vorschlag gemacht. Du kannst Spieler tauschen (bis zur Kadergröße der Epoche: 22, ab 2001 23, ab 2021 26; in Fenstern höchstens 23), eine Formation und deine Startelf wählen. Lässt du alles so, nominiert der Co-Trainer am Stichtag die Besten – genau wie ohne Nationaltrainer.
Die **Stärke** deiner Nation kommt dann aus deinem Aufgebot und deiner Startelf, sonst ist alles dieselbe Simulation. Mit gewählter Formation kostet jeder Spieler außerhalb seines Mannschaftsteils 0,5 Stärke. Spieler deines Vereins im Aufgebot fehlen ihm wie bisher. Lässt du deutlich bessere Spieler daheim, fragt die Presse nach (Vertrauen −2), übergangene Spieler deines Vereins sind etwas verstimmt.

## Ziel, Vertrauen, Vertrag
- **Ziel je Turnier** aus dem Stärke-Rang unter den Nationen, die mitspielen dürfen (EM nur Europa): Rang r → erwartet etwa Platz 2r+1, also vom achtbaren Auftreten über die Qualifikation bis zum Titel.
- **Qualifikation:** fünf Tage vor der Nominierung entschieden – aus der Stärke deiner Aufgebote der Länderspielfenster im Zyklus plus einem Bonus für Ergebnisse über der Erwartung (±3).
- **Vertrauen** (Start 60): jedes Länderspiel gegen die Erwartung ein wenig, Qualifikation und Turnier gegen das Ziel viel (bis +30 bzw. −35).
- **Vertrag** bis zum Ende des nächsten großen Turniers. Erreichst du das Ziel, bietet der Verband eine Verlängerung um einen Turnierzyklus an (ohne Antwort angenommen); sonst läuft der Vertrag aus.
- **Entlassung** unter 20 Vertrauen – abschaltbar im Assistenten („Entlassung möglich“, Standard an). Ist sie aus, hält der Verband immer an dir fest und bietet nach jedem Turnier die Verlängerung an.
- **Rücktritt** jederzeit auf Nationalteam › Übersicht; mitten im Zyklus kostet er 3 Punkte Ansehen.
Alle Amtszeiten mit Bilanz und Turnieren stehen in Privat › Karriere › Nationalteam.`,
  },
  {
    id: 'profile-pages',
    category: 'squad',
    title: 'Profile als Seite – Zurück und Verhandlungstisch',
    keywords: ['profil', 'seite', 'zurück', 'spielerprofil', 'vereinsprofil', 'länderprofil', 'verhandlungstisch', 'verhandlung läuft', 'schließen'],
    body: `## Profile öffnen als Seite
Spieler-, Vereins- und Länderprofil öffnen nicht als Fenster über dem abgedunkelten Spiel, sondern **als eigene Seite**: das Profil liegt als Blatt auf dem Tisch zwischen Bereichskopf und Fußleiste. Der Bereichskopf zeigt dann „Spielerprofil“, „Vereinsprofil“ oder „Länderprofil“ und daneben, **woher** du kommst (z. B. „aus Kader“ oder „aus Gert Tougaard“).

## Zurück
- **Pfeil links im Bereichskopf**, **Esc** oder **Alt+←** schließen das oberste Profil. Die Seite darunter steht genau so da wie vorher – Filter, Sortierung und Bildlauf bleiben erhalten.
- Öffnest du aus einem Profil das nächste (Spieler → Verein → Land), stapeln sie sich; Zurück geht Schritt für Schritt zurück. Im Vereins- und Länderprofil führt Zurück erst zum vorher geöffneten Verein bzw. Land.
- Ein Klick auf einen Menüpunkt oder einen Reiter verlässt alle Profile und öffnet die gewählte Seite.

## Aus dem Verhandlungstisch
Am Verhandlungstisch öffnet ein Klick auf den Namen des Spielers (oder auf einen Verein bzw. eine Flagge) das Profil. Der Tisch tritt zur Seite, das Profil steht etwas gestaucht unter der Leiste **„Verhandlung läuft“**; die Zeit steht, Menü und „Weiter“ sind so lange gesperrt. **„Zurück zum Verhandlungstisch“** (oder Esc) bringt dich ohne Verlust an den Tisch zurück.

## Wann bleibt es ein Fenster?
Liegt gerade ein anderes großes Fenster offen – etwa der Spielbericht, das laufende Spiel im Textmodus oder ein Pausen-Fenster –, öffnet das Profil darüber wie bisher als Fenster mit Schließen-Knopf. Die kleine Spieler-Infokarte (Rechtsklick, „i“) bleibt immer ein schwebendes Fenster.`,
  },
  {
    id: 'country-profile',
    category: 'squad',
    title: 'Länderprofil',
    keywords: ['land', 'länder', 'länderprofil', 'flagge', 'ligaruf', 'fünfjahreswertung', 'startplätze', 'nationalkader', 'ligensystem', 'meister', 'pokalsieger', 'rekordmeister'],
    body: `## Wo
Ein Klick auf eine **Flagge** oder einen **Ländernamen** (Weltrangliste, Nationalteams, Nachrichten, Ligennamen wie „1. Liga Serbien“, Spielerkarten …) öffnet das Profil des Landes – in Tabellen, Spielerprofilen, Bestenlisten, Nationalteams, Ligensystem und überall sonst. Das gilt auch für Flaggen in Vereins- und Spielernamen, Knöpfen und klickbaren Zeilen: der Klick auf die Flagge öffnet das Land, ein Klick daneben weiter die Zeile. Nur in Auswahllisten (z. B. Land wählen) wählt die Flagge wie bisher aus. Wie Vereins- und Spielerprofile stapeln sich die Fenster: das zuletzt geöffnete liegt oben, „Zurück“ führt zum vorher geöffneten Land.

## Reiter
- **Übersicht:** Steckbrief (Kontinent, Bestehen, Vorgänger und Nachfolger, wie das Land im Spiel läuft), **Ligaruf international** (0–100 mit Veränderung zur Vorsaison, Rang in der Fünfjahreswertung, Startplätze im Europapokal), **Weltrangliste** (Platz, Punkte, Veränderung seit der letzten Ausgabe, Ausschnitt der Liste rund um das Land und Verlauf des Rangs über die Jahre), Meister und Pokalsieger, die stärksten Vereine und die besten Spieler des Landes nach Nationalität.
- **Länderspiele:** Bilanz der Saison mit Platz in der Weltrangliste, nächste Termine, alle gespeicherten Länderspiele, das laufende Turnier mit Gruppe und K.-o.-Runden sowie die WM- und EM-Sieger seit deinem Start.
- **Nationalkader:** das aktuelle Aufgebot (vor der ersten Berufung der Saison: wen der Nationaltrainer heute berufen würde) mit Gesicht, Position, Alter, Verein, Länderspielen und Stärke, Kennzahlen des Kaders und die nächsten Kandidaten.
- **Ligen:** Tabellen der 1. und 2. Liga (laufend oder letzte gespeicherte Saison), Meister und Pokalsieger je Saison – vor deinem Start aus den Weltdaten – und die Rekordmeister. Der Knopf öffnet das Land unter **Wettbewerbe › Liga**.
- **Ligensystem:** die Pyramide des Landes mit allen Ebenen und Zonen, Zeiträumen gleicher Struktur, den Pokalen des Landes und seinem Platz in der Fünfjahreswertung. Nur hier ist das Ligensystem zu sehen.

## Heimatland und DDR
Für dein Heimatland und – mit Heimat Deutschland – die DDR zeigt das Profil dieselben Reiter aus den vollen Daten. Der Ligaruf des Heimatlandes ist nur ein Richtwert: Es wird nie gesteuert, seine Stärke kommt aus den echten Kadern.

## Keine Daten
Länder ohne Liga im Spiel (Südamerika, Afrika, Asien) haben nur die Nationalmannschaft. Staaten, die es in der Saison nicht (mehr) gibt, und ältere Saisons, die das Spiel nicht speichert, stehen als „keine Daten“ da.`,
  },
  {
    id: 'squad-registration',
    category: 'squad',
    title: 'Spielermeldung, Ausländer- und Eigengewächs-Regeln',
    keywords: ['registrierung', 'meldefrist', 'arbeitserlaubnis', 'nicht-eu', 'spielermeldung', 'meldeliste', 'ausländer', 'ausländerregel', '3+2', 'bosman', 'fußball-deutscher', 'nicht-europäer', 'local player', 'homegrown', 'eigengewächs', 'b-liste', 'nachmeldung', 'kaderauflagen'],
    body: `## Wo
**Kader › Kader**, Box **Registrierung** (rechts unten): je Wettbewerb eine Zeile mit Status (offen, gemeldet, Fehler) und Frist. Ein Klick öffnet das Popup: Spieler an- und abhaken, Zähler je Regel (Gemeldet, Torhüter, Ausländer, Homegrown, Kaderauflagen), Regeltext der Epoche, „Automatisch auswählen“ (Vorschlag des Trainerteams), Melden/Speichern. Darunter stehen knapp die Ausfälle und Spieler mit wenig Frische.

**Jugend und zweite Mannschaft:** Unter den Profis stehen getrennt die Abschnitte **Zweite Mannschaft** (Jugendspieler, die zuletzt bei den Amateuren spielten) und **Jugend** – alle eigenen Jugendspieler ab 17 Jahren (ab 2020/21 ab 16). Gemeldete Jugendspieler zählen als Lizenzspieler für die Kaderauflagen der Liga (zwölf Einheimische, Local Player) und sind spielberechtigt, sobald du sie per Rechtsklick › Verfügbar machen zu den Profis holst oder hochziehst. Fehlen Einheimische oder lokal Ausgebildete, nimmt „Automatisch auswählen“ die stärksten passenden Jugendspieler dazu (zuerst im Verein Ausgebildete). Die Jugend-Meldung gilt für die laufende Saison.
**Kader › Spielermeldung** zeigt dieselben Daten ausführlicher: Regeln und Verlauf, Kaderauflagen, Ausländer mit Status.

## Meldung je Wettbewerb
- **Liga** (gilt auch für Landespokal und nationalen Gipfelpokal): Frist ist der Tag vor dem ersten Pflichtspiel der Saison. Danach Nachmeldungen nur im Wechselfenster (Juli/August, Januar); eigene Nachwuchsspieler bis 21 jederzeit. Neuzugänge kommen automatisch auf die Liste, solange sie offen ist und Platz hat.
- **Europapokal**: Frist ist der Tag vor dem ersten Europapokalspiel (siehe unten).
- Meldest du bis zur Frist nicht, meldet das Trainerteam nach seinem Vorschlag und schreibt dir. **Nicht Gemeldete sind nicht spielberechtigt.**
- Läufst du Gefahr, zu wenige Spieler einer Art zu haben (Torhüter, Homegrown, Einheimische) oder zu viele Ausländer, oder läuft die Frist ab, meldet sich der Co-Trainer in der Zentrale – je Thema höchstens einmal je Frist bzw. Wechselfenster.

## Andere Heimatländer
Jedes Land hat eigene Regeln je Epoche (\`data/registrationAbroad.ts\`), z. B.:
| Land | Regeln |
|---|---|
| England | bis 1977/78 praktisch keine Ausländer (Britische Inseln zählen als Einheimische), dann EG frei und Arbeitserlaubnis für alle anderen (siehe unten); ab 2010/11 Meldeliste 25 mit acht Homegrown, U21 zusätzlich; nach dem Brexit Arbeitserlaubnis auch für EU-Bürger |
| Schottland | keine Ausländergrenze, Arbeitserlaubnis wie in England, ab 2021 eigenes Punktesystem der SFA |
| Niederlande, Belgien | nach Bosman keine Grenze; Spieler ohne EU-Pass brauchen ein Mindestgehalt (Niederlande 150 % des Ligaschnitts, mit 19/20 Jahren die Hälfte) |
| Spanien | ab 1973 zwei Ausländer, 1991 vier gemeldet/drei im Spiel, nach Bosman Nicht-EU-Plätze (4, ab 2003 drei), Meldeliste 25, Cotonou-Staaten ab 2007 wie EU |
| Italien | bis 1980 Grenzen zu, dann 1/2/3 Ausländer (1980/1982/1988), nach Bosman fünf Nicht-EU, ab 2003 höchstens zwei neue Nicht-EU-Spieler aus dem Ausland je Saison, ab 2015 Meldeliste 25 mit 4 + 4 lokal Ausgebildeten |
| Frankreich | zwei, ab 1990 drei Ausländer, nach Bosman vier Nicht-EU-Plätze, Cotonou ab 2001 |
| Schweiz | Bosman gilt erst mit der Freizügigkeit 2002, danach fünf Nicht-EU |
| DDR, Ostblock | bis 1989 keine Ausländer |
Länder ohne eigene Tabelle folgen einer Rückfallregel je Epoche (zwei Ausländer, 1991 drei, nach Bosman Nicht-EU drei bzw. außerhalb der EU fünf). Die KI-Vereine des Heimatlandes halten dieselben Regeln ein.

## Arbeitserlaubnis (England, Schottland)
Spieler von außerhalb der Britischen Inseln (bis 2020 nur ohne EU-Pass, Iren nie) brauchen für den Wechsel eine Arbeitserlaubnis. Ohne sie ist die Verhandlung gesperrt – mit Grund in der Spielerinfo-Box, am Verhandlungstisch (Zeile „Arbeitserlaubnis“, Aufschlüsselung im Tooltip) und im Registrierungsfenster. Die KI englischer Vereine kauft ohne Erlaubnis keinen Spieler aus dem Ausland.
| Zeitraum | Regel |
|---|---|
| 1978–1998 | nur etablierte Nationalspieler: Stammspieler der Nationalelf (die Hälfte der Pflichtländerspiele der letzten zwei Jahre) oder 25 Länderspiele; Ausnahme für Spitzentransfers |
| 1999–2014 | mindestens 75 % der Pflichtländerspiele in zwei Jahren, Land im Schnitt unter den Top 70 der Weltrangliste; sonst Panel nach Ablöse, Gehalt, Spitzenliga, Europapokal (ab 4 Punkten) |
| 2015–2020 | Anteil je nach Weltranglistenplatz: Top 10 30 %, bis 20 45 %, bis 30 60 %, bis 50 75 % (unter 21 Jahren zwölf Monate); sonst Exceptions Panel |
| ab 2021 | Punktesystem: Länderspiele × Weltranglistenplatz (mit automatischer Erlaubnis), Ligaminuten und Europapokal-Minuten beim abgebenden Verein, Abschlussplatz, Europapokal-Fortschritt, Ligaqualität (Band 1–6). 15 Punkte = Erlaubnis, 10–14 Panel nur noch im Sommer 2021 (danach abgeschafft); ab 2023 bis zu vier ESC-Plätze für Spieler darunter |
Die Weltrangliste im Spiel führt 71 Nationen; die Grenzen des Weltverbands sind umgerechnet (Platz 54 im Spiel ≈ Platz 70 der Rangliste des Weltverbands). Länderspiele werden für alle Spieler der Welt aufgezeichnet; zu Spielbeginn schätzt das Spiel die Zeit davor aus der aktuellen Nominierung („ca.“). Wer schon bei einem Verein des Landes spielt, hat seine Erlaubnis und behält sie.

## Deutschland
## Ausländer im Spiel (alle Vereine, auch die KI)
Die Grenze gilt für den **Spielberichtsbogen** (Startelf und Bank), damit auch Einwechslungen sie einhalten. Überzählige Ausländer ersetzt der Co-Trainer beim Anpfiff; die Aufstellung warnt vorher.
| Ab | Regel |
|---|---|
| bis 1991/92 | höchstens zwei Ausländer |
| 1992/93 | drei Ausländer; wer seit fünf Jahren im Land spielt (davon drei in der Jugend), zählt als „Fußball-Deutscher“ nicht mit |
| 1996/97 | nach dem Bosman-Urteil sind Europäer frei; höchstens drei Nicht-Europäer |
| 2004/05 | zusätzlich höchstens fünf Nicht-Europäer unter Vertrag (2005/06: vier) – Verhandlungen über einen weiteren sind gesperrt |
| 2006/07 | keine Ausländergrenze mehr; dafür zwölf einheimische Lizenzspieler und lokal ausgebildete Spieler: 4 (2 im eigenen Verein), 2007/08 6 (3), ab 2008/09 8 (4) |

Die Kaderauflagen prüft die Liga nach jedem Transferfenster (1.9. und 1.2.). Ein Verstoß kostet eine Geldstrafe.

## Europapokal
- Bis 1990/91 gilt die Ausländerregel des eigenen Verbands, 1991/92–1995/96 die **3+2-Regel** (drei Ausländer plus zwei assimilierte Spieler), danach keine Grenze.
- Ab 1999/2000 meldest du eine **Liste mit höchstens 25 Spielern**. Ab 2006/07 sind Plätze für lokal ausgebildete Spieler reserviert (4/6/8, die Hälfte aus dem eigenen Verein) – fehlen sie, schrumpft die Liste entsprechend. U21-Eigengewächse stehen zusätzlich auf der **B-Liste**.
- Die **Vorauswahl** stellt eine gültige Liste zusammen (Pflichtplätze, drei Torhüter, dann die Stärksten). Ändern kannst du bis zum ersten Europapokalspiel, danach nur im Januar (bis zu drei Nachmeldungen).
- Nur gemeldete Spieler spielen im Europapokal.

Quellen und Vereinfachungen: \`data/registrationRules.ts\`, \`data/registrationAbroad.ts\`, \`docs/research/registration-abroad.md\`.`,
  },
  {
    id: 'negotiation-table',
    category: 'squad',
    title: 'Der Verhandlungstisch',
    keywords: ['verhandlungstisch', 'verhandlung', 'verhandlungsposition', 'chance auf zusage', 'vertragspunkt hinzufügen', 'transferbudget', 'umschichten', 'vorstand fragen', 'betrag eintippen', 'kräfteverhältnis', 'hebel', 'geduld', 'gegenvorschlag', 'nicht verhandelbar', 'paket', 'ablösespiel', 'nachschlag', 'weiterverkaufsbeteiligung', 'raten', 'stempel', 'gescheitert', 'einig', 'mitarbeiter', 'transfer', 'sponsor', 'namensrechte'],
    body: `## Ein Tisch für alle Verhandlungen
Vereine (Ablöse), Spieler (Vertrag), Mitarbeiter (Anstellung, Verlängerung) und Sponsoren (Werbeverträge, Namensrechte am Stadion) verhandeln am selben Bildschirm. Solange er offen ist, steht die Zeit. Bei einem Transfer zeigt die Leiste oben die Schritte **Verein → Spieler → Abschluss**.

## Aufbau
- **Links** dein Gegenüber und das **Kräfteverhältnis**: ein Zeiger zwischen dir und der anderen Seite, darunter die Hebel, die ihn verschieben (Vertrag läuft aus, andere Interessenten, Kassenlage des Verkäufers, vereinslos …). Grün hilft dir, Rot dem Gegenüber – du stehst links, das Gegenüber rechts; die Kästchen hinter jedem Hebel wachsen zur selben Seite (grün nach links, rot nach rechts).
- **Mitte oben** die **Chance auf Zusage** in Worten und fünf Stufen (unklar, kaum, gering, offen, gut, sicher). Sie wandert sofort mit, wenn du etwas einstellst. Daneben rät dein Stab (Sportdirektor, Marketing …), wie hoch der Hauptbetrag für eine gute Chance sein müsste und ab wo es knapp wird; ein Knopf setzt ihn direkt, die übrigen Punkte bleiben, wie sie sind. Wie genau der Rat ist, hängt von deinem Stab und den bisherigen Runden ab.
- **Mitte unten** die Punkte des Pakets: Forderung bzw. Gegenvorschlag (ein Klick übernimmt den Wert), dein Angebot, der **Stand** (einig / offen / Bedingung) und wie **wichtig** der Punkt der anderen Seite ist. **Geldbeträge** stellst du per Regler ein oder klickst auf den Betrag und tippst ihn ein (etwa „1,5 Mio“, „450 Tsd“ oder „450.000“); Enter übernimmt, Esc bricht ab.
- **Vertragspunkt hinzufügen:** Am Tisch liegen zuerst nur die Kernpunkte und alles, was die andere Seite selbst verlangt oder bietet. Weitere Prämien, Optionen, Klauseln und Gegenleistungen holst du über den Knopf unter der letzten Zeile dazu – ohne Obergrenze. Neue Punkte sind lila markiert und mit × wieder weg. Beim Sponsor kannst du so auch Gegenleistungen anbieten (Freundschaftsspiel, Branchen-Exklusivität): Er zahlt dafür mehr.
- **Rechts** Stimmung mit Geduld und Runden, das Gespräch als Wortwechsel und die **Auswirkung** auf deine Kasse.

## Paket statt Einzelzahl
Die andere Seite bewertet immer das **ganze Paket**. Was ihr wichtig ist, zählt mehr – ein Verein in Geldnot will Geld sofort statt Raten, ein Ausbildungsverein schätzt die Weiterverkaufsbeteiligung, ein kleiner Verein ein Ablösespiel gegen den großen Käufer. Ein Gegenvorschlag ist ein vollständiges Paket: Übernimmst du ihn unverändert, gilt er als angenommen.

## Bausteine beim Verein
| Punkt | Wirkung |
| --- | --- |
| Ablöse, Zahlung | sofort oder in zwei bis drei Raten (klamme Verkäufer bestehen auf Sofortzahlung) |
| Nachschlag nach Einsätzen | wird fällig, wenn der Spieler bei dir genug Spiele macht |
| Nachschlag bei Europapokal | wird am Saisonende fällig, wenn du dich für den Europapokal qualifizierst |
| Weiterverkaufsbeteiligung | Anteil des alten Vereins an einer späteren Ablöse |
| Ablösespiel (bis 1998) | Freundschaftsspiel beim Verkäufer, die Einnahmen gehören ihm; deine Stammspieler verlieren etwas Frische |
| Tauschspieler, Rückkaufoption, Leihe mit Kaufoption | wie bisher |
Unter den Punkten zeigt ein Balken, **was dein Paket dem Verkäufer wert ist** – und wie weit es noch bis zur Forderung ist.

## Transferbudget nachverhandeln
Liegt die Sofortzahlung (Ablöse oder erste Rate, bei Leihen die Leihgebühr) über deinem **Transferbudget**, zeigt die Box **Auswirkung**, wie viel fehlt, und bietet zwei Wege: **Umschichten** verschiebt freie Mittel aus dem Infrastruktur- (zuerst) und dem Jugendbudget ins Transferbudget, mit denselben Reaktionen wie unter Finanzen › Budget. **Vorstand fragen** bittet um genau die Lücke: Er entscheidet wie beim Sonderbudget für Bauvorhaben nach Mindestreserve, Vertrauen und Epoche (vor 1990 großzügig, ab 2002 streng), Kredite und Lizenzauflagen machen ihn vorsichtiger. Geht er unter die Reserve, kostet das einen Punkt Vertrauen. Nach einer Ablehnung nimmt er erst 30 Tage später einen neuen Antrag an; die Antwort kommt auch als Nachricht. Während einer Transfersperre gibt es kein Transferbudget.

## „Nicht verhandelbar“
Mit dem Schloss am Zeilenende erklärst du einen Punkt für fest. Die andere Seite lässt ihn dann stehen und holt sich den Gegenwert an anderer Stelle – jedes Schloss kostet aber etwas Geduld.

## Geduld und Runden
Jede Absage kostet Geduld, dreiste Angebote besonders viel. Ist die Geduld aufgebraucht oder die letzte Runde vorbei (Spieler sieben, Mitarbeiter fünf, Sponsoren vier Runden), bricht die andere Seite ab und will für einige Wochen nicht mehr reden – ein Sponsor zieht sein Angebot dann ganz zurück.

## Sponsoren: umgekehrte Rollen
Beim Sponsor **forderst du**, er **bietet**. Die Spalten heißen deshalb „Sponsor bietet“ und „Deine Forderung“, und auf der Verhandlungsposition liegt die Einigung dort, wo deine Forderung **unter** seiner geschätzten Obergrenze bleibt (Einschätzung deiner Marketingabteilung). Sein Gegenvorschlag ist nie schlechter als sein letztes Angebot und nie besser als deine Forderung; übernimmst du ihn, unterschreibt er. Mehr im Artikel „Sponsoring“.

## Das Ergebnis
Am Ende schließt sich das Fenster nicht einfach: Ein Blatt mit Stempel zeigt das Ergebnis – **Einig**, **Transfer perfekt**, **Verlängert**, **Eingestellt**, **Unterschrieben**, **Verkauft** (Namensrechte) oder **Gescheitert** –, dazu die vereinbarten Punkte, die Bilanz der Verhandlung (Runden, erste Forderung, Abschluss) und wie es weitergeht.`,
  },
  {
    id: 'squad-contracts2',
    category: 'squad',
    title: 'Vertragsverhandlung: der Verhandlungstisch',
    keywords: ['verhandlungstisch', 'vertragsverhandlung', 'handgeld', 'wechselwunsch', 'untergrenze', 'grundgehalt', 'spitzengehalt', 'einsatzprämie', 'torprämie', 'zu-null-prämie', 'titelprämie', 'klassenerhalt', 'staffelung', 'gehaltssteigerung', 'ausstiegsklausel', 'festgeschriebene ablöse', 'option', 'vereinsoption', 'spieleroption', 'abstiegsklausel', 'berater', 'provision', 'geduld', 'gegenangebot', 'bluff'],
    body: `## Der Bildschirm
Den Verhandlungstisch öffnest du über den Knopf **Vertrag** im Spielerprofil, das Rechtsklick-Menü („Vertrag verlängern“), Vertragsnachrichten im Newscenter und Kader › Verträge (auslaufende Verträge). Bei einem Transfer folgt das Spielergespräch am selben Tisch direkt auf die Einigung mit dem Verein. Solange er offen ist, steht die Zeit. Aufbau, Verhandlungsposition, „nicht verhandelbar“ und das Ergebnisblatt erklärt der Artikel **Der Verhandlungstisch**.
- **Links** der Spieler: Stärke, Potenzial, das Kräfteverhältnis, Persönlichkeit als Einschätzung (nie als Zahl), Karrierephase und bisheriger Vertrag.
- **Mitte** oben die Verhandlungsposition, darunter alle Vertragspunkte: seine **Forderung** (ein Klick übernimmt sie), **dein Angebot** (Regler bzw. Umschalter), der **Stand** je Punkt und wie **wichtig** ihm der Punkt ist (ein bis drei Punkte). Unten erklärt ein Streifen den Punkt unter dem Zeiger.
- **Rechts** Stimmung und Geduld, der Gesprächsverlauf mit Spieler, Berater und Sportdirektor, und die **Auswirkung**: Gehaltsbudget danach (Grenze 110 % des bestätigten Gehaltsbudgets), Kosten der ersten Saison und über die Laufzeit (nominal), Handgeld + Provision gegen das Transferbudget.

## Vertragspunkte je Epoche
| Punkt | ab | Wirkung |
| --- | --- | --- |
| Grundgehalt, Laufzeit, Handgeld | 1975 | Handgeld zahlt das Transferbudget |
| Einsatz-, Tor-, Zu-null-Prämie | 1975 | gebucht nach jedem Spiel (Tor nur Feldspieler, Zu-null nur Torwart/Abwehr) |
| Titel- und Klassenerhalt-Prämie | 1975 | am Saisonende bzw. nach dem Auf-/Abstieg |
| Treueprämie, Erfolgsklausel, Zusagen | 1975 | wie beim Transfer |
| Gehaltssteigerung (Staffelung) | 1985 | zu jedem Saisonstart |
| Abstiegsklausel | 1985 | Gehaltskürzung nach einem Abstieg |
| Festgeschriebene Ablöse | bis 1995 | Ablöse, wenn er nach Vertragsende geht (vor Bosman) |
| Vereinsoption / Spieleroption | 1990 / 2000 | ein Jahr mehr – du bzw. er entscheidet |
| Ausstiegsklausel | 1996 | wer sie zahlt, bekommt ihn ohne Verhandlung |
| Beraterprovision | wenn er einen Berater hat | in den 70ern selten (Anwalt), nach Bosman fast immer |

Bis 1972 begrenzte das Lizenzspielerstatut Gehalt und Handgeld; ab 1975 ist alles frei verhandelbar.

## Wie er rechnet
Er bewertet das **ganze Paket** in „Gehalt pro Woche“. Jeder Punkt zählt mit seinem persönlichen Faktor: Geschäftstüchtige und ältere Spieler mögen **Handgeld** (oft mehr, als es dich kostet), ehrgeizige Stammspieler **Prämien**, Familienmenschen hassen **Abstiegsklauseln**, Freiheitsliebende (ehrgeizig, abenteuerlustig, jung) wollen eine niedrige **festgeschriebene Ablöse** bzw. **Ausstiegsklausel** und keine **Vereinsoption**. Junge Ehrgeizige wollen kurze Laufzeiten, Routiniers lange.
Daraus entsteht **Paketlogik**: Bietest du mehr von dem, was ihm viel bedeutet, darf das Gehalt sinken. Er sagt es dir manchmal selbst.

## Wechsel- und Bleibewunsch
Wie sehr er zu dir will, steht ganz oben im Kräfteverhältnis – samt ungefährem Verzicht bzw. Aufschlag aufs Gehalt:

| Haltung | Gehalt gegenüber einem Durchschnittsspieler |
| --- | --- |
| Will unbedingt zu euch | deutlich weniger (etwa ein Viertel) |
| Offen für den Wechsel | normal |
| Zögert – muss mit Geld überzeugt werden | deutlich mehr (etwa ein Drittel) |
| Will eigentlich nicht | nur viel Geld überzeugt ihn |

Gründe: Größe und Liga deines Vereins gegen seinen jetzigen, Stammplatz, Heimat, Trainer, Europapokal, Vereinstreue, Unzufriedenheit beim jetzigen Verein. Geldgierige verzichten weniger und schlagen mehr auf. Bei einer **Verlängerung** gilt dasselbe: Wer gern bleibt, nimmt etwa 10 % weniger; wer zögert, lässt sich mit etwa 12 % Aufschlag bitten.

## Grundgehalt: die Untergrenze
Handgeld und Prämien können einen Teil des Gehalts ersetzen – aber nicht beliebig viel. Unter etwa **70–90 % seines fairen Gehalts** (Geldgierige und Spieler ab 30 bestehen auf mehr) unterschreibt er nicht, egal wie viel Handgeld dazukommt; das sagt er dir dann auch so. Bei einer Verlängerung nimmt ein Spieler unter 31 keine Kürzung seines bisherigen Gehalts hin, ältere höchstens 20 %. Auch seine Gegenangebote gehen nie unter diese Grenze. Die Grenze steht im Kräfteverhältnis, sobald du seine Wünsche kennst.

## Handgeld und Prämien je Epoche
- **Handgeld** (Einmalzahlung, Transferbudget): vor Bosman bei einem Wechsel etwa 4–14 Wochengehälter, bei Verlängerungen wenige; nach Bosman bei Wechseln mit Ablöse 4–16 Wochen, **ablösefrei** ein Viertel bis drei Viertel eines Jahresgehalts (statt Ablöse; knappe KI-Vereine handeln es herunter), bei Verlängerungen kurz vor Vertragsende ein Vierteljahr bis halbes Jahr.
- **Prämien**: In den 1970ern und frühen 80ern machten Auflauf-, Punkt- und Meisterprämien einen großen Teil des Einkommens aus – die Spieler fordern dann mehr Prämien als später.
- **KI-Vereine** zahlen Handgeld und Provision beim Zugang ebenfalls (Transferausgabe), Prämien pauschal für den ganzen Kader.

## Runden, Geduld, Abbruch
- Er (bzw. sein Berater) eröffnet mit einer Forderung über seiner echten Schmerzgrenze.
- Lehnt er ab, kostet das **Geduld**: knapp daneben wenig, deutlich daneben mehr, ein **beleidigendes** Angebot sehr viel (dazu Moral −4).
- Nach jeder Ablehnung nennt er ein **Gegenangebot** (Spalte Forderung): Bei Punkten, die ihm wenig bedeuten, kommt er dir entgegen, bei wichtigen kaum. Ein Gegenangebot reicht ihm immer – „Forderung übernehmen“ ist also ein sicherer, aber teurer Weg.
- Bei Geduld null oder nach sieben Runden **bricht er ab**: Moral −7 und einige Wochen keine Gespräche (nach einer Beleidigung zwei Monate).
- **Berater-Bluff**: „Es gibt andere Interessenten“ – manchmal stimmt es (ein reizvoller Verein, der ihn braucht), dann verlangt er etwas mehr. Dein Sportdirektor prüft das Gerücht, je besser dein Scouting-Stab, desto verlässlicher.

## Nach der Unterschrift
Gehalt und Laufzeit gelten sofort (Laufzeit ab der nächsten Saison). Handgeld und Provision werden gebucht, Zusagen landen bei den Versprechen (ab März gelten sie für die nächste Saison). Vereinsoption: in der letzten Vertragssaison am Verhandlungstisch „Option ziehen“. Spieleroption: Am Vertragsende bleibt er ein Jahr, wenn er zufrieden ist und nicht nach Höherem strebt.

## KI-Vereine
Die anderen Vereine verhandeln vereinfacht, zahlen Handgeld und Beraterprovision beim Zugang und Prämien pauschal (Sieg- und Punktprämien für den ganzen Kader).

## Spitzengehälter
Das Gehalt richtet sich nach Stärke, Ruhm und der **Kraft des Vereins** – nicht nach der echten 1. Liga: Wird deine Liga die stärkste der Welt, verdienen ihre Stars auch so viel wie die Weltspitze. Große Vereine zahlen Stars bis zum 1,6-Fachen des Marktgehalts, wenn ihr Umsatz es trägt. Die Spitze folgt den echten Festgehältern je Epoche (ohne die Ausreißer aus Saudi-Arabien): etwa 0,3 Mio. DM um 1975, 2,5 Mio. DM für den Besten Mitte der 80er, nach Bosman schnell zweistellige Millionen, heute rund 25–35 Mio. € für die Top 10.`,
  },
  {
    id: 'squad-contracts',
    category: 'squad',
    title: 'Verträge, Bosman & Kabine',
    keywords: ['vertrag', 'verlängerung', 'bosman', 'ablösefrei', 'vorvertrag', 'angebot', 'zufriedenheit', 'gehaltsgefüge', 'spielzeit'],
    body: `## Verlängern
Verhandelt wird am **Verhandlungstisch** (siehe „Vertragsverhandlung: der Verhandlungstisch“), frühestens 30 Monate vor Vertragsende. Der Spieler nennt **Haltung**, **Forderung** und **Wunschlaufzeit**:

| Einfluss | Wirkung auf die Forderung |
| --- | --- |
| Marktgehalt | Grundlage (Stärke) |
| Stellenwert im Kader | Leistungsträger bis +30 %, Ergänzungsspieler bis −12 % |
| Alter | ab 31 J. und bis 21 J. etwa −10 % |
| Zufriedenheit | unter 40: +18 %, über 75: −4 % |
| Ehrgeiz | ± bis 12 % |
| Bosman (ab 1996) | im letzten Vertragsjahr +10 % |

Ob er überhaupt will, hängt von Zufriedenheit, Moral, Ehrgeiz, **Loyalität** und dem **Ansehen deines Vereins im Verhältnis zu seiner Stärke** ab („gern“, „offen“, „zögerlich“, „ablehnend“). Geldgierige fordern bis zu 17 % mehr, Loyale etwas weniger. Wie er ein ganzes Paket aus Gehalt, Prämien, Klauseln und Zusagen bewertet, wann er Geduld verliert und abbricht, steht im Artikel zum Verhandlungstisch. Der Vorstand gibt keine Erhöhung frei, wenn die Gehälter danach über dem Gehaltsbudget lägen (alte Spielstände ohne bestätigtes Saisonbudget: 115 %).

## Vertragsende und Bosman
Wer am 30. Juni ohne neuen Vertrag ist, wechselt zum 1. Juli:
- **bis Sommer 1995:** gegen eine Ablöse (60 % des Marktwerts bzw. die im Vertrag festgeschriebene Ablöse) – so war es vor dem Bosman-Urteil.
- **ab Sommer 1996:** **ablösefrei**. Zusätzlich können andere Vereine ab dem 15. Januar **Vorverträge** mit deinen auslaufenden Leistungsträgern schließen – dann ist er weg, außer du verkaufst ihn im Winter.

Der Sportdirektor erinnert dich am 2. Januar und am 1. April an alle Verträge, die im Sommer enden.

## Angebote der Konkurrenz
In den Transferfenstern (Juli, August, Januar) bieten größere Vereine für deine besten Spieler – umso eher, je stärker der Spieler im Vergleich zu deinem Verein ist und je unzufriedener er ist. Du kannst **annehmen**, **ablehnen** oder **25 % mehr fordern** (die Hälfte der Vereine springt dann ab). Lehnst du ab, obwohl der Spieler wechseln wollte, sinken Zufriedenheit und Moral. Ohne Antwort gilt das Angebot nach fünf Tagen als abgelehnt.

## Kabinenfrieden
Monatlich verschiebt sich die **Zufriedenheit**:
- **Gehaltsgefüge:** Verdient ein schwächerer Mitspieler über 35 % mehr, kostet das bis zu 4 Punkte im Monat.
- **Spielzeit:** Stammkräfte (Top 11, ab 21 J.) ohne Einsätze verlieren 4–5 Punkte im Monat; regelmäßige Einsätze bringen Punkte zurück.
- Ohne Anlass kehrt die Zufriedenheit langsam zur Mitte (60) zurück.

Unzufriedene Spieler fordern mehr, verlängern ungern, sinken in der Moral und ziehen Angebote anderer Vereine an.`,
  },
  {
    id: 'chronicle-briefing',
    category: 'chronicle',
    title: 'Saison-Briefing',
    keywords: ['briefing', 'saisonbriefing', 'damals', 'heute', 'neu im spiel', 'gesellschaft', 'saisonwechsel', 'ausgangslage', 'archiv', 'auftakt', 'animation', 'aufgaben', 'tipps', 'epoche'],
    body: `## Wann es erscheint
Zu **Spielbeginn** und nach jedem **Saisonwechsel** öffnet sich automatisch das Saison-Briefing als großes Papierfenster: links eine dunkelblaue Leiste mit Wappen, Saison, den Reitern und der Epoche, rechts der Inhalt. Solange es offen ist, steht die Zeit. „Los geht’s“ bzw. „Saison starten“ schließt es. Abschalten kannst du das unter **Einstellungen → Saison-Briefing automatisch anzeigen**; das Briefing liegt trotzdem als Nachricht im Posteingang. Beim Laden eines Spielstands öffnet es sich nicht.

## Auftakt
Vor dem Briefing läuft ein kurzer Auftakt (etwa 6 Sekunden): Mittelkreis und Mittellinie zeichnen sich, die Saisonzahl rollt ein, dann folgen Schlagzeile der Saison, Epoche, dein Wappen, Liga und Saisonziel. Ein Bogen in deiner Vereinsfarbe läuft dabei einmal um den Mittelkreis. Die Anmutung wechselt mit der Zeit – bis Mitte der Achtziger als Fallblatt-Anzeigetafel mit Fernsehzeilen, später Video-, Neunziger- und digitale Optik. Der Auftakt bleibt stehen, bis du unten rechts auf **Los geht’s** klickst. Abschalten: **Einstellungen → Auftakt-Animation vor dem Saison-Briefing zeigen**; bei „Bewegung reduzieren“ im Betriebssystem entfällt er automatisch.

## Aufbau
- **Überblick:** oben **deine Ausgangslage** als Kennzahlen-Leiste (Saisonziel des Vorstands und Liga, Kaderstärke im Ligavergleich, Vertrauen, Transferbudget und Kontostand, bester Spieler), darunter die 3–5 wichtigsten Punkte der Saison mit Foto und rechts deine Aufgaben samt den Tipps der Epoche.
- **Deine Aufgaben** (Überblick und Reiter **Aufgaben & Tipps**): aus deinem Spielstand abgeleitete Empfehlungen, sortiert nach **Dringend**, **Wichtig** und **Tipp** – mit Knopf, der direkt zur passenden Seite springt. Erkannt werden: weniger als zwei Torhüter, zu kleiner oder aufgeblähter Kader, dünn besetzte Mannschaftsteile, abgelaufene und auslaufende Verträge deiner wichtigsten 14 Spieler (ab Bosman dringend, weil sie ablösefrei gehen), ungenutztes Transferbudget (mit dem schwächsten Mannschaftsteil), ein Saisonziel deutlich über der Kaderstärke (oder darunter), geringes Vertrauen des Vorstands, noch nicht gebuchte Trainingslager im Sommer und Winter, fehlende NLZ-Bausteine (ab drei Jahre vor der Pflicht), Talente ab 17 mit hohem Potenzial oder schwache Nachwuchsarbeit, Konto im Minus, Punktabzug, knappe Reserve für Kreditraten, fehlender oder auslaufender Trikotsponsor, unbesetzte Bandenwerbung und neu freigeschaltete Bauten in Umfeld, Einrichtungen und Akademie. Die Aufgaben werden bei jedem Öffnen neu berechnet – Erledigtes verschwindet. Im Archiv früherer Saisons gibt es keine Aufgaben.
- **Typisch für diese Spielzeit:** Trainer-Tipps je Epoche (z. B. 1975 Libero und Manndeckung, Zuschauer als Haupteinnahme, Trikotsponsor; ab 1995 Bosman, Drei-Punkte-Regel, drei Wechsel; ab 2000 Viererkette, NLZ-Pflicht, Euro und Fernsehkrise; ab 2011 Finanzielles Fairplay und Gegenpressing) – jeweils mit dem, was es im Spiel für dich heißt.
- **Fußball** und **Gesellschaft:** was sich in dieser Saison im Fußball ändert und was das Land bewegt – Politik, Alltag, Kultur.
- **Damals & heute:** In der ersten Saison alle Unterschiede zum heutigen Fußball (2025/26), nach Thema geordnet. Danach nur die Wechsel: was **ab jetzt wie heute** ist, was **neu anders** wird, was **zum letzten Mal** gilt – der Rest aufklappbar unter „Noch anders als heute“.
- **Neu im Spiel:** automatisch aus den Spielregeln abgeleitet – Chronik-Meilensteine (z. B. 1995/96 drei Punkte pro Sieg), Ligareformen, neue Trainingslager-Ziele, Beginn und Ende von Hallenturnieren und Hallenfinale, neue Nachwuchs-Bausteine und die NLZ-Pflicht, neue Bauten und Lizenzauflagen im Stadionumfeld, neue Einrichtungen und die Umstellung von D-Mark auf Euro (1. Januar 2002).

## Archiv
Unter **Zentrale → Briefing** findest du die Briefings aller Saisons dieses Spiels; „Briefing öffnen“ zeigt dasselbe Fenster ohne Auftakt. Alte Spielstände führen das Archiv ab der Saison, in der sie zuerst geladen werden.

## Vorschau und Chronik
Am **2. Januar** kündigt der Verband an, was ab der nächsten Saison gilt. Die Einzelmeldungen der Chronik zum Saisonstart sind im Briefing zusammengefasst; alle Meilensteine stehen weiter in der **Fußball-Chronik** (im Menü Wettbewerbe).`,
  },
  {
    id: 'chronicle-hall-of-fame',
    category: 'chronicle',
    title: 'Ruhmeshalle & Spieler-Archiv',
    keywords: ['ruhmeshalle', 'archiv', 'karriereende', 'rekorde', 'vereinslegende', 'ehemalige', 'profil'],
    body: `## Was nach dem Karriereende bleibt
Beendet ein Spieler seine Karriere, verlässt er den aktiven Spielbetrieb. Sein **Profil bleibt aber abrufbar**, wenn er bemerkenswert war: Wer in einer Ehrung oder Bestenliste steht (Kristallstern, Die Besten der Saison, Torjägerstern, Elf der Saison, Torjäger- und Scorerlisten) oder die Archiv-Regel unten erfüllt, wird mit dem Stand seines **letzten Tages als Spieler** eingefroren: Fähigkeiten, Positionen, Persönlichkeit, Statistik und der ganze **Entwicklungsverlauf** bleiben so, wie sie zuletzt waren. Ein Klick auf seinen Namen öffnet das Profil mit dem Hinweis **Karriereende**; statt Vertrag stehen dort der letzte Tag als Spieler und die Karrierebilanz. Wechselt ein Spieler ins Ausland, findet ihn jeder Link unter seiner neuen Kennung weiter (oder er erscheint mit dem Hinweis **Ins Ausland gewechselt**).

Spieler, die schon vor dieser Regel aufgehört haben, sind trotzdem anklickbar: Dann zeigt ein kleines Fenster ihre **Eckdaten ohne Werte** (Nation, Position, Jahrgang, letzter Verein, Stationen, Spiele und Tore, soweit bekannt).

Zusätzlich bleiben bemerkenswerte Karrieren als **Eckdaten** im Archiv: Name, Position, Geburts- und Abschiedsjahr, Spitzenstärke, Einsätze, Tore und die letzten Stationen.

Archiviert werden:
- alle Spieler, die zuletzt bei **deinem Verein** waren,
- Karrieren mit **Spitzenstärke ab 78** oder **250 Einsätzen**,

Höchstens 4000 Einträge; darüber fallen zuerst die unauffälligsten fremden Karrieren heraus.

## Ruhmeshalle
Unter **Verein → Erfolge → Ruhmeshalle** siehst du die größten Karrieren, deine Vereinslegenden (nach Einsätzen), die Rekordhalter und die Weltklassespieler (Spitze 85+) im Ruhestand. Die Titel deines Vereins stehen im Reiter **Vereinspokale** (siehe „Erfolge & Vereinspokale“).`,
  },
  {
    id: 'club-trophies',
    category: 'chronicle',
    title: 'Erfolge & Vereinspokale',
    keywords: ['erfolge', 'vereinspokale', 'trophäen', 'titel', 'meisterschale', 'pokal', 'vitrine', 'aufstieg', 'staffelsieg', '3d', 'museum'],
    body: `## Die Vitrine
Unter **Verein → Erfolge → Vereinspokale** steht jeder Titel deines Vereins als Trophäe. Oben wählst du die Kategorie, links die Saison, rechts erscheint die Trophäe groß mit den Eckdaten der Saison.

## Pokale in 3D
Jede Trophäe steht als **3D-Modell** in der Vitrine und dreht sich langsam. Mit gedrückter Maustaste drehst du sie selbst. Die Modelle sehen genauso aus wie die Pokalbilder im übrigen Spiel. Auch die **Nachbildungen im Museum** zeigen den Pokal; ein Klick auf das Bild lässt ihn drehen. Bei der **Kristallstern-Gala** dreht sich der Kristallstern auf der Bühne. Ohne Grafikkarte (WebGL) siehst du stattdessen das Foto.

## Kategorien
- **Liga** – Deutsche Meisterschaft (Meisterschale), DDR-Meisterschaft (Deckelpokal) und Staffelsiege in der 2. Liga, Regionalliga, Oberliga oder DDR-Liga (Silberteller).
- **Pokal** – Landespokal, Gipfelpokal und Auftaktpokal.
- **Kontinental** – Pokal der Landesmeister (ab 1992 Meisterliga), Pokal der Pokalsieger (ab 2021 Europa-Trophäe) und Europa-Pokal (ab 2009 Kontinental-Liga) – jeweils unter dem Namen der Saison.
- **Jugend** – Deutsche A-/B-Jugend-Meisterschaft, Junioren-Pokal, DDR-Juniorenmeister, Jugend-Meisterliga und Staffelsiege der C- bis F-Jugend.
- **Andere** – Hallenfinale und Aufstiege ohne Staffelsieg (Medaille).

## Was gezeigt wird
Nur, was der Spielstand kennt: Endstand und Bilanz der Liga mit Vorsprung, Finale (bei Hin- und Rückspiel beide Ergebnisse), gewonnene K.-o.-Runden, der beste Torschütze deines Vereins im Wettbewerb und der Trainer. Titel aus der Zeit **vor Spielbeginn** (1963/64–1974/75) stammen aus den echten Abschlusstabellen und Endspielen und sind markiert.

## Andere Vereine
Im **Vereinsprofil** jedes Vereins zeigt der Reiter **Erfolge** dieselbe Vitrine für diesen Verein.`,
  },
  {
    id: 'club-honours',
    category: 'chronicle',
    title: 'Vereinsauszeichnungen',
    keywords: ['auszeichnung', 'bonus', 'bronze', 'silber', 'gold', 'talentschmiede', 'festung', 'spitzenklub', 'eigengewächs', 'achievement', 'medaille'],
    body: `## Dauerhafte Boni für besondere Leistungen
Unter **Verein → Erfolge → Auszeichnungen** stehen 16 Vereinsauszeichnungen in vier Gruppen: Nachwuchs und Kader, Sportlicher Erfolg, Spielweise und Mannschaft, Wirtschaft und Umfeld. Jede gibt es in **Bronze** (kleiner Bonus), **Silber** (mittlerer) und **Gold** (großer). Aktive Medaillen leuchten in ihrer Farbe, nicht aktive sind grau. Fährst du über eine Medaille, siehst du für alle drei Stufen die Voraussetzung und die Wirkung, dazu den letzten Stand deines Vereins.

## Laufzeit
- Am Saisonende prüft das Spiel jede Hürde – für deinen Verein und alle anderen Vereine deiner Liga.
- Eine Stufe gilt **5 Jahre**. Schaffst du dieselbe oder eine höhere Hürde erneut, beginnen die 5 Jahre neu.
- Eine höhere Stufe ersetzt die niedrigere sofort. Schaffst du nur eine niedrigere, behältst du die höhere bis zum Ablauf.
- Die Hürden sind bewusst hoch: Bronze haben nur wenige Vereine gleichzeitig, Gold ist eine Ausnahme.

## Eigengewächse
Als Eigengewächs zählt, wer aus deiner Jugend kommt, mindestens ein Jahr in der Jugend war und danach höchstens verliehen wurde. Wer verkauft und zurückgeholt wird, zählt nicht mehr. Die Talentschmiede verlangt 1.500 Spielminuten bei 34 Spieltagen, bei anderen Ligagrößen anteilig.

## Wirkungen
Die Boni wirken direkt im Spiel: Anziehungskraft der Akademie, Gehaltsforderungen und Reiz für Wechselkandidaten, Entwicklung der Jugend, Sponsorwert, Zuschauer (auch nur in Pokalspielen), Heimstärke, Fanartikel und Mitglieder, Moral, Vertragsverlängerungen, Kreditzins, geforderte Ablösen und der Reiz für Trainer. Am Saisonende fasst eine Nachricht der Vereinschronik zusammen, was neu ist, was sich verlängert hat und was bald ausläuft. Die aktiven Auszeichnungen jedes Vereins siehst du auch im Kopf seines Vereinsprofils.`,
  },
  {
    id: 'development-talent',
    category: 'development',
    title: 'Talente & Spielerkurven',
    keywords: ['talent', 'jahrhunderttalent', 'ausnahmetalent', 'frühreif', 'spätentwickler', 'frühstarter', 'höhepunkt', 'karriere', 'weltklasse', 'potenzial', 'startwerte', 'spielstart', 'alter', 'torhüter', 'alterskurve'],
    body: `## Jeder Spieler folgt denselben Regeln
Es gibt keine fest geplanten Stars: Die Startkader sind in jedem Spiel gleich, wer daraus und aus den Akademien zum Star wird, würfelt jedes Spiel neu aus. Jeder Spieler – ob aus deiner Akademie, einem anderen Verein oder dem Ausland – entwickelt sich nach denselben Regeln: **Talent** (verdecktes Potenzial), **Training**, **Spielpraxis**, **Charakter**, **Umfeld** und etwas Glück.

## Typische Kurven
- **Normalprofi:** Stammspieler mit 22–23, Höhepunkt mit 26–29 um 73, ab 31 spürbarer Abbau.
- **Erstliga-Topspieler:** oft früh im Profikader, aber erst mit 26–29 auf der Höhe (um 80–83), manchmal Nationalspieler erst mit 28.
- **Weltstar:** Durchbruch mit 20–21, Weltklasse (85+) ab etwa 23, Plateau bis 30 um 88.
- **Jahrhunderttalent:** mit 17 im Profikader, mit 19–21 schon Weltklasse (um 86–90), danach acht bis zehn Jahre bei 92–95. So etwas gibt es in der ganzen Fußballwelt nur alle 10–20 Jahre – in der 1. Liga noch seltener.

## Was die Kurve formt
- **Potenzial:** Die meisten Talente reichen für die 2. Liga oder einen Platz im Kader eines Vereins der 1. Liga. Nur etwa 1–2 von 100 Akademie-Talenten haben Weltklasse-Potenzial (85+), und davon wieder nur ein kleiner Teil 90 oder mehr; mehr als 93 ist ohne Ausnahmetalent der Geschichte nicht möglich. Bessere Nachwuchsarbeit erhöht die Chance etwas.
- **Frühreife (verdeckt):** Frühreife Spieler wachsen bis 20 deutlich schneller und sind mit 16–19 schon weiter; Spätentwickler holen zwischen 23 und 27 auf. Große Talente zeigen sich meist früh.
- **Langlebigkeit (verdeckt):** verschiebt den Abbau um bis zu anderthalb Jahre. Gutes Training und Professionalität bremsen ihn zusätzlich.
- **Torhüter** altern später: Höhepunkt und Abbau kommen bei ihnen etwa zwei Jahre nach den Feldspielern. Ebenso später kommt ihr **Karriereende**: Gute Torhüter spielen oft bis 36–38.
- **Spielpraxis:** Ein junges Talent ohne Einsätze entfaltet sein Potenzial nicht ganz – mit viel Spielzeit manchmal mehr als erwartet.
- **Verletzungen:** Schwere Verletzungen in jungen Jahren kosten Entfaltung.

## Werte beim Spielstart
Bei jedem neuen Spiel werden die Werte aller Spieler frisch aus ihrem Talent und ihrem Alter im Startjahr gebildet – mit denselben Alterskurven, nach denen sie sich danach im Spiel weiterentwickeln:
- **Junge Spieler** liegen noch unter ihrem Potenzial, frühreife etwas näher dran.
- **Spieler auf dem Höhepunkt** (Mitte bis Ende 20) liegen knapp darunter.
- **Ältere Spieler** haben vor allem an Tempo, Antritt, Ausdauer und Sprungkraft verloren, dafür Spielverständnis, Stellungsspiel und Ruhe behalten oder dazugewonnen – so, als hätten sie ihre Laufbahn schon im Spiel erlebt.
- Wie stark der Abbau schon ist, hängt von der **Epoche** (in späteren Jahrzehnten hält man länger durch), der verdeckten **Langlebigkeit** und der Position ab (Torhüter später).
- **Starspieler** der Geschichte erscheinen beim Start mitten in der Karriere genau so: ein Stürmer-Star mit 33 ist langsamer als mit 25, liest das Spiel aber besser. Etwas Zufall sorgt dafür, dass derselbe Star nicht in jedem Spiel exakt gleich aussieht.

## Frühstarter
Zum 1. Juli ziehen die Vereine Jugendspieler von 16 bis 19 hoch, die schon auf dem Niveau ihrer Profimannschaft spielen. Das sind nur sehr wenige. Spielt ein solches Talent in **deiner** Jugend, meldet sich der Leiter der Jugendakademie – hochziehen musst du es selbst. Ausnahmetalente schickt beim Jahrgangsabschluss niemand fort; notfalls wird der Kader kurz größer.

## Ältere Spielstände
Früher gab es fiktive „Legenden“ mit festen Jahrgängen. Dieses System ist entfernt: Spieler, die in einem alten Spielstand Legenden waren, bleiben ganz normale Spieler mit ihrem bisherigen Können und Potenzial.`,
  },
  {
    id: 'stadium-events',
    category: 'environment',
    title: 'Stadion: Veranstaltungen',
    keywords: ['veranstaltungen', 'veranstaltungswert', 'konzert', 'länderspiel', 'endspiel', 'vermieten', 'miete', 'sommerpause', 'winterpause', 'weihnachtsfeier', 'eishockey', 'rugby', 'public viewing', 'firmen'],
    body: `## Veranstaltungswert
In der Sommer- und Winterpause kannst du dein Stadion an fremde Veranstalter vermieten (Verein → Stadion & Gelände → **Veranstaltungen**). Wie viele anfragen und wie viel sie zahlen, entscheidet der **Veranstaltungswert** von 0 bis 100. Er setzt sich zusammen aus **Größe**, **Modernität** (Komfort gegen den Stand der Technik des laufenden Jahres), **Überdachung**, **Logen & VIP** (ab 1980), **Anzeigetafel** und **Anreise** (Nahverkehr und Parkplätze). Ein altes Stadion verliert also Jahr für Jahr an Wert, auch wenn du nichts änderst.

## Anfragen
- Am **1. Mai** kommen die Anfragen für die Sommerpause (Termine von Ende Mai bis Ende Juli), am **1. November** die für die Winterpause (Termine in der Winterpause deiner Liga; ohne Winterpause nur Weihnachtsfeiern im Dezember).
- Jede Anfrage beantwortest du mit **Zusagen** oder **Absagen**; ohne Antwort gilt sie nach drei Wochen als abgesagt. Mit **Geschäftsstelle sagt zu** wird jede Anfrage sofort angenommen.
- An den Tagen deiner Pflichtspiele gibt es keine Termine. Wird im Stadion gebaut, kommen keine Anfragen, und zugesagte Termine fallen aus.

## Was wann kommt
- **Konzerte** ab 20.000 Plätzen: in den Siebzigern selten, ab den Achtzigern regelmäßig, heute mehrere Abende je Sommer.
- **Leichtathletik-Sportfeste** und bis Mitte der Neunziger **Speedway-Rennen** brauchen eine Laufbahn.
- **Länderspiele** ab 30.000 Plätzen, **Endspiele** auf neutralem Platz ab 35.000 Plätzen (nur gute Stadien) und seltene **Boxkämpfe**.
- **Rugby** nur in Rugby-Ländern, **Football-Gastspiele** ab 1990, **Public Viewing** ab 2006 in Turnierjahren und nur mit Videowand.
- **Firmenveranstaltungen** und **Weihnachtsfeiern** in den Logen ab 1985: Je mehr Logen, desto mehr Termine.
- Im Winter: **Eishockey unter freiem Himmel** ab 2008 in Eishockey-Ländern, **Motorsport-Shows** und **Konzerte** nur unter vollem Dach.
- Im Ostblock vor 1990 und in kleineren Märkten kommen deutlich weniger Anfragen.

## Geld
Die Miete steht in der Bilanz in einer eigenen Zeile **Veranstaltungen im Stadion**. Nach Veranstaltungen auf dem Rasen zahlst du einmal je Pause neuen Rollrasen, Konzerte kosten etwas Fanstimmung. Ein modernes Spitzenstadion bringt so heute rund ein Zehntel des Umsatzes, ein altes Stadion kaum etwas.`,
  },
  {
    id: 'property-rent',
    category: 'environment',
    title: 'Immobilien und die wachsende Stadt',
    keywords: ['immobilie', 'immobilien', 'miete', 'mieteinnahmen', 'vermieten', 'mietshaus', 'gewerbehof', 'wohnhäuser', 'rendite', 'grundstück', 'stadt', 'stadtplanung', 'neubau', 'vorstand', 'vorschlag', 'inflation'],
    body: `## Die Stadt wächst mit
Rund um dein Stadion bleibt die Stadt nicht stehen. Über die Jahrzehnte wird **Brachland bebaut** (Wohnhäuser, Gewerbe, in der Innenstadt Wohnblöcke), **Kleingärten** weichen Wohnhäusern, **alte Betriebe schließen** und auf ihrem Gelände entstehen später Wohnungen oder ein moderner Gewerbehof, in der Innenstadt werden aus Häusern Wohnblöcke. Wald bleibt Wald. Was wann geschieht, steht für deinen Verein fest.

Jede Änderung kündigt die Stadt im **Newscenter** an, gut ein Jahr vorher (im März). Bis zum Baubeginn im September kannst du das Grundstück noch zum alten Preis kaufen; dann behält es seine Art und der Bau der Stadt fällt aus. Während der Bauzeit siehst du im 3D-Modell eine Baustelle, und das Grundstück ist nicht zu haben. Im Juli ist der Neubau fertig und steht in der Bauart seines Baujahrs da. Ein neues Gebäude macht ein Grundstück teurer; wird ein Betrieb geschlossen, wird es billiger.

## Immobilien kaufen und vermieten
Klickst du Wohnhäuser, Gewerbe oder einen Wohnblock an, hast du zwei Wege:
- **Kaufen und räumen:** wie bisher. Der Preis enthält Entschädigung und Abriss, danach ist das Grundstück Bauland.
- **Kaufen und vermieten:** Das Gebäude bleibt stehen, die Mieter bleiben. Du zahlst 80 % des Preises. Vor dem Grundstück steht ein Schild in Vereinsfarbe.

Auf einem **leeren eigenen Grundstück** kannst du auch selbst bauen und vermieten: **Wohnhäuser**, ein **Mietshaus** (ab 4 Parzellen) oder einen **Gewerbehof**. Das Gebäude belegt das ganze Grundstück. Weil das Land schon dem Verein gehört, rentiert sich ein Neubau schneller als ein Kauf.

## Miete
Die Miete kommt jeden Monat und steht in der Bilanz als **Mieteinnahmen**. Sie ist netto, also nach Instandhaltung und Leerstand: Wohnhäuser bringen im ersten Jahr 5 % des Kaufpreises, ein Mietshaus 5,5 %, Gewerbe 6,5 %. Danach steigt sie jedes Jahr mit den **Verbraucherpreisen** des Spiels, nicht mit den viel schneller wachsenden Fußballgeldern. So hat eine gekaufte Immobilie ihren Preis nach etwa 13 bis 18 Jahren eingespielt, ein Neubau auf eigenem Land nach etwa 10 bis 14. Das Fenster zeigt, wie viel schon eingenommen ist und wie lange es noch dauert.

Brauchst du das Land später für eigene Gebäude, lässt du das Mietobjekt **räumen**: Die Mieter werden entschädigt (der Rest bis zum Preis „kaufen und räumen“), danach ist das Grundstück Bauland und die Miete fällt weg. **Verkaufen** bringt 90 % des heutigen Werts; der Käufer übernimmt Gebäude und Mieter.

## Vorschläge des Vorstands
Der **Vorstand** meldet sich, wenn er eine gute Gelegenheit sieht: Liegt ein eigenes Grundstück seit Monaten leer, schlägt er ein Mietobjekt vor; liegt viel Geld auf dem Konto, eine Immobilie in der Nachbarschaft, die sich am schnellsten rentiert. Plant die Stadt einen Neubau neben deinem Land, rät er, das Grundstück vorher zu sichern. Es sind nur Vorschläge – gekauft und gebaut wird nur, was du im Grundstücksfenster unter Verein › Stadion & Gelände auslöst.`,
  },
  {
    id: 'club-quarter',
    category: 'environment',
    title: 'Das Vereinsviertel: Gebäude auf eigenen Grundstücken',
    keywords: ['vereinsviertel', 'viertel', 'planer', 'nachbarn', 'bonus', 'vorschau', 'stern', 'busparkplatz', 'gästefans', 'bolzplatz', 'soccer-court', 'hotel', 'vereinshotel', 'geschäftshaus', 'bürohaus', 'veranstaltungshalle', 'arena', 'halle', 'solar', 'solarpark', 'mobilitätsstation', 'leihräder', 'ladesäulen', 'grundstück', 'megastore', 'fanhaus', 'fanprojekt', 'abriss', 'abreißen', 'erstattung', 'ziehen'],
    body: `## Wozu Grundstücke kaufen?
Fanshop, Buden, Kassen und Museum gehören auf den Vorplatz des Stadions. Gekaufte Grundstücke in der Nachbarschaft füllst du mit dem **Vereinsviertel**: Gebäude, die es nur dort gibt. Sie stehen unter Verein › Stadion & Gelände › *Gelände* im Bereich **Vereinsviertel** und im Grundstücksfenster unter *Hier bauen*. Ohne eigenes Grundstück mit genug freien Parzellen lassen sie sich nicht bauen.

## Die Gebäude
- **Busparkplatz Gästefans** (ab 1980, 1 Parzelle): Parkgebühren je Heimspiel, weniger Ärger auf dem Weg ins Stadion. Ab 1995 als Busterminal mit Gästeschleuse.
- **Bolzplatz** (ab 1975, 1 Parzelle): billig, hebt die Stimmung im Viertel. Ab 1990 Kunstrasen mit Flutlicht, ab 2008 Soccer-Court mit Streetball.
- **Vereinshotel** (ab 1990, 2 Parzellen): Zimmer für Gästefans und Geschäftsleute, jeden Monat Einnahmen. Ab 2005 mit Tagungsbereich.
- **Geschäftshaus** (ab 1990, 2 Parzellen): Büros und Läden zur Miete. Ab 2010 Bürohaus mit Partneretage.
- **Veranstaltungshalle** (ab 2000, 3 Parzellen): Konzerte und Messen an spielfreien Tagen. Ab 2012 Arena mit 9.000 Plätzen.
- **Solarpark** (ab 2005, 1 Parzelle): verkauft Strom, kaum Pflege. Ab 2015 mit Stromspeicher auf 2 Parzellen.
- **Mobilitätsstation** (ab 2020, 1 Parzelle): Leihräder und Ladesäulen, mehr Platz bei der Anreise am Spieltag.

## Rechnet sich das?
Hotel, Geschäftshaus, Halle und Solarpark bringen nach Abzug des Unterhalts jeden Monat Geld. Wie bei Mietobjekten dauert es viele Jahre (grob 13 bis 20), bis der Bau bezahlt ist. Busparkplatz, Bolzplatz und Mobilitätsstation verdienen wenig, helfen aber am Spieltag und bei der Stimmung.

## Planen: Vorschläge, Vorschau, Nachbarn
Klickst du ein eigenes Grundstück an, stehen unter *Hier bauen* alle Gebäude, die hier passen. Die drei besten Vorschläge tragen einen **Stern**: Sie passen, bringen Nachbar-Boni und sind eher günstig. Fährst du mit der Maus über ein Gebäude, erscheint es **halb durchsichtig im 3D-Modell** auf dem Grundstück, und die Grundstücke der Nachbarn, mit denen es sich hilft, sind gelb umrandet.

**Nachbarn helfen sich**, wenn sie auf demselben oder auf angrenzenden eigenen Grundstücken stehen (Anlagen auf dem Vorplatz gelten als Nachbarn der ersten Reihe):
- Vereinshotel neben Trainings- oder Leistungszentrum: Gastmannschaften übernachten, 20 % mehr Einnahmen für das Hotel.
- Veranstaltungshalle neben Parkplatz oder Busparkplatz: 15 % mehr Einnahmen; neben der Mobilitätsstation 8 %.
- Geschäftshaus neben Hotel oder Halle: je 10 % mehr Miete.
- Solarpark neben Halle, Hotel oder Geschäftshaus: 25 % mehr Einnahmen (Strom direkt ins Nachbarhaus).
- Bolzplatz neben Jugendakademie oder Nachwuchsleistungszentrum: Talente aus dem Viertel, die Fans sind etwas zufriedener.
- Mobilitätsstation neben einem Parkplatz: etwas mehr Zuschauer.

- Megastore neben Parkplatz, Busparkplatz oder Mobilitätsstation: Einkaufen vor dem Anpfiff, 12 % mehr Einnahmen.
- Fanhaus (Fanprojekt mit Fanhaus) neben dem Bolzplatz oder dem Busparkplatz: Die Fanszene wird ruhiger, die Fans sind zufriedener.

Strafen gibt es keine: Ein Gebäude am anderen Ort funktioniert genauso, es bekommt nur keinen Bonus. Die Boni stehen in der Bilanz als eigene Zeilen „Nachbarn: …“ und im Grundstücksfenster unter *Nachbarn helfen sich*.

**Ziehen:** Du kannst ein Gebäude aus der Liste *Hier bauen* mit gedrückter Maustaste auf ein anderes eigenes Grundstück im 3D-Modell ziehen. Unterwegs zeigt das Modell das Gebäude halb durchsichtig dort, wo die Maus gerade ist, mit den passenden Nachbarn in Gelb. Lässt du los, öffnet sich der Bau genau für dieses Grundstück.

## Megastore und Fanhaus
Der **Megastore am Stadion** (ab Stufe 2) und das **Fanprojekt mit Fanhaus** brauchen Platz. Passen sie nicht mehr auf den Vorplatz oder baust du sie über *Hier bauen* auf einem eigenen Grundstück, stehen sie dort als eigene Häuser: der Megastore als Halle mit Glasfront, Kundenparkplatz und Lieferhof, ab dem Erlebnis-Megastore mit Glaswürfel und Videowand; das Fanhaus als Klinkerhaus mit bemalter Front, überdachtem Treffpunkt, Tischtennisplatte und Fahrradständern.

## Abreißen
Ein Gebäude lässt sich Stufe für Stufe abreißen. Du bekommst dabei einen Teil des Geldes zurück: ein Viertel der heutigen Baukosten der obersten Stufe, weniger, wenn das Gebäude heruntergekommen ist (bis auf knapp ein Drittel davon), und nie mehr als die Hälfte dessen, was die Stufe beim Bau gekostet hat. Der Betrag steht auf dem Knopf *Abreißen* und in der Bilanz. Die frei gewordenen Parzellen kannst du sofort neu bebauen.

## Vorschläge des Vorstands
Liegt ein eigenes Grundstück frei und reicht das Geld locker für das Doppelte der Baukosten, schlägt der Vorstand ein passendes Gebäude des Vereinsviertels vor, zuerst die zuletzt neu erfundenen. Gebaut wird nur, was du selbst auslöst.

## Im 3D-Modell
Jedes Gebäude steht mit Vorplatz, Parkplätzen, Wegen und Grün auf seinem Grundstück und sieht man seiner Stufe und Bauzeit an: Busse an den Buchten, Flutlicht am Bolzplatz, Glasfassaden ab den 2000ern, das gewölbte Dach der Halle, Modulreihen im Solarfeld.`,
  },
  {
    id: 'stadium-blocks',
    category: 'environment',
    title: 'Stadion: Blöcke, Ränge und Dächer',
    keywords: ['stadion', 'ausbauen', 'planung', 'entwurf', 'neubau', 'baujahr', 'komfort', 'anspruch', 'bauweise', 'look', 'block', 'tribüne', 'haupttribüne', 'gegengerade', 'kurve', 'ecke', 'nordtribüne', 'südtribüne', 'schüssel', 'rang', 'oberrang', 'sitzplätze', 'stehplätze', 'dach', 'vip', 'logen', 'lounge', 'anzeigetafel', 'videowand', 'umbau', 'all-seater'],
    body: `## 14 Blöcke
Unter **Verein → Stadion** siehst du dein Stadion als **3D-Modell** mit dem Park und den Gebäuden ringsum. Mit gedrückter **linker Maustaste** verschiebst du die Ansicht, mit der **rechten Maustaste** drehst du sie, mit dem **Mausrad** holst du das Stadion näher oder weiter weg. Mit der Tastatur geht es auch: **W/A/S/D** oder die **Pfeiltasten** verschieben, **Q/E** drehen, mit gedrückter **Umschalttaste** doppelt so schnell. Es besteht aus **14 Blöcken**:
- **Haupttribüne** (West) und **Gegengerade** (Ost) mit je drei Blöcken: Nord, Mitte, Süd.
- **Nord- und Südtribüne** hinter den Toren mit je zwei Blöcken: West und Ost.
- **Vier Kurven** in den Ecken (Nordwest, Nordost, Südwest, Südost), gebogen um die Eckfahne. Sie schließen das Stadion zur Schüssel.

Das Modell zeigt Stufen, Sitzreihen in Vereinsfarbe, das Logenband, Außenwände und Dächer; Stehränge bleiben grau. Beton, Ziegel, Blech und Pflaster haben eine sichtbare Struktur, in den Sitzreihen erkennst du einzelne Sitze; dazu kommen Geländer, Zugänge in den Rängen, Trainerbänke und der Spielertunnel. Rund um dein Grundstück liegt hinter der Ringstraße die Nachbarschaft deines Vereins, auf jeder Seite sieben Grundstücke in zwei Reihen: Wohnhäuser mit Gärten und Garagen, Wohnblöcke, Gewerbehallen, Kleingärten, Brachland und im Westen meist ein Wald. Was wo liegt, hängt von der Lage deines Stadions ab (Innenstadt dicht bebaut, Stadtrand mit viel Wald und Brachland) und bleibt für deinen Verein immer gleich. **Grundstücke kaufen:** Klick im Modell auf ein Grundstück der Nachbarschaft; was du gerade kaufen kannst, trägt einen gelben Streifen am Rand. Das Fenster zeigt, was dort steht, die Größe in Parzellen und den Preis. Kaufen kannst du nur Land, das an die Ringstraße oder an eigenes Land grenzt; die zweite Reihe erreichst du also erst über die erste. Brachland ist am günstigsten und in zwei Wochen geräumt, Kleingärten brauchen einen Monat, Wohnhäuser vier, Gewerbe sechs Monate. Ein Wohnblock ist nur mit Zustimmung der Stadt zu haben. Steht ein Grundstück nicht zum Verkauf, verlangt der Eigentümer die Hälfte mehr; viele kommen erst in späteren Jahren auf den Markt. **Wald** ist billig und bleibt nach dem Kauf stehen, bis du die Rodung beauftragst (45 Tage). Während der Räumung siehst du Bauzaun, Bagger und Schutt, bei der Rodung fallen die Bäume Reihe für Reihe. Erst danach zählt die Fläche zum bebaubaren Gelände deines Vereins. Ein leeres Grundstück kannst du zu 70 % des heutigen Preises zurückgeben. **Einrichtungen auf dem Gelände:** Trainingszentrum, Jugendakademie, Nachwuchsleistungszentrum und Leistungszentrum stehen bevorzugt im Westen, Medizinische Abteilung und Reha-Zentrum im Osten. Du siehst ihnen die Ausbaustufe an: erst ein holpriger Platz mit Kabinenhaus, dann gepflegte Plätze mit Linien und Toren, ab Stufe 3 Ballfangzäune und Flutlicht, ab Stufe 4 eine kleine Tribüne und zweigeschossige Häuser, auf Stufe 5 eine Trainingshalle und ein Kunstrasenplatz. Ein Klick auf das Grundstück zeigt, was dort steht, und öffnet die Einrichtung zum Ausbauen. Das Land für den Bestand gehört zur Grundfläche deines Vereins und ist nicht verkäuflich. **Platzmaße:** Jeder Trainingsplatz ist so groß wie der Rasen im Stadion, 105 mal 68 Meter, und liegt mit der langen Seite in die Tiefe des Grundstücks. Zwei Parzellen fassen einen Platz. Nur die Jugendakademie auf einer einzelnen Parzelle hat ein Kleinfeld von 55 mal 35 Metern. **Leben auf dem Gelände:** Auf Rechnern mit Grafikkarte bewegt sich das Modell. Auf den Trainingsplätzen läuft das Training der Profis und der Jugend, Besucher gehen zwischen den Toren und Fanshop, Buden, Vereinsheim und Museum hin und her, und auf geräumten Grundstücken schwenkt ein Bagger, während ein Kipper zur Straße pendelt. Auf schwachen Rechnern steht alles still. **Verkehr:** Südlich der Nachbarschaft liegen die Hauptstraße und der Bahndamm. **Fläche:** Es gibt zwei Orte zum Bauen, den Vorplatz des Stadions und eigene Grundstücke. Jedes Gebäude steht ganz an einem Ort. Trainingszentrum, Nachwuchs, Medizin und Reha stehen immer auf Grundstücken, alles andere auf dem Vorplatz, solange dort Platz ist. Klickst du ein eigenes Grundstück an, zeigt *Hier bauen*, was darauf passt; der Bau entsteht dann genau dort. Ein bebautes Grundstück heißt nach dem, was darauf steht. Hinter deinen Grundstücken geht die Stadt weiter: Diese Viertel, Wälder und Gärten **kannst du nicht kaufen**. Die Häuser der Nachbarschaft **wandeln sich mit den Jahrzehnten**, aus Häusern der Siebziger werden nach und nach Reihenhäuser und moderne Flachdachhäuser. Ab der dritten Stufe der Verkehrsanbindung steht an der Hauptstraße ein **U-Bahn-Abgang**, aus dem regelmäßig Leute heraufkommen. An den Haltestellen **steigen Fahrgäste aus**, sobald Bus, Straßenbahn oder Zug halten, und gehen davon; am Spieltag sind es deutlich mehr, viele in deinen Vereinsfarben. Die Leute auf dem Gelände gehen mit schwingenden Armen und Beinen. Stadion und Vereinsgelände sind **eine Seite** (Verein › Stadion & Gelände): Der Knopf *Gelände* unten öffnet Lage und Wirkung sowie die Bauliste aller Einrichtungen und Anlagen. Busse und Bahnen fahren im Rechtsverkehr: jede Fahrbahn und jedes Gleis hat nur eine Richtung, an Haltebucht und Bahnsteig wird gehalten. In der Grundstücks-Box steht unter *Hier könnte stehen*, bis zu welcher Stufe jede Einrichtung auf die freien Parzellen passt. Was dort fährt, hängt an der Stufe deiner ÖPNV-Anbindung: Mit den Sonderbussen pendeln Busse zur Haltebucht, mit dem Straßenbahn-Anschluss fährt eine Bahn in der Straßenmitte, mit dem Kombiticket eine zweite, und mit dem Stadion-Bahnhof hält der Regionalzug am eigenen Bahnsteig. Ohne Bahnhof fahren die Züge durch. Mit der rechten Maustaste (oder Umschalt und Ziehen) verschiebst du den Blick über das Gelände. Ein Block ohne Rang (offene Ecke, fehlende Tribüne) ist ein flacher Bauplatz, den du anklicken kannst. Der gewählte Block leuchtet hell, geplante Blöcke blau, Blöcke im Bau orange. Jeder Block ist in einem **Stil** gebaut: Es gibt fünf Linien – Backstein & Giebel, Sichtbeton, Stahl, Geschwungene Schale und Glaskasten –, die je Epoche (bis 1987, ab 1988, ab 2003, ab 2022, 2030er) anders aussehen und mit der Zeit aufwendiger werden, vom Giebeldach auf Stützen bis zur geschwungenen Aluminium-Welle. Im Bau-Fenster eines Blocks und beim Neubau wählst du die Linie; ältere Epochen gibt es nur, solange noch Teile aus dieser Zeit stehen. Der Stil ist reine Optik und ändert weder Komfort noch Plätze. Der Zaun an der Ringstraße zeigt die **Grundstücksgrenze**; jedes unter Verein › Stadion & Gelände zugekaufte Nachbargrundstück liegt als eingezäunte Fläche außerhalb der Baumreihe. Über **Veranstaltungen** vermietest du das Stadion in der Sommer- und Winterpause; wie viele Veranstalter anfragen, hängt von der Qualität deines Stadions ab (siehe *Stadion: Veranstaltungen*). Der Schalter **Spieltag** in der Leiste unten füllt das Stadion mit Zuschauern, so voll wie deine letzten Heimspiele im Schnitt waren: in der Fankurve fast nur Vereinsfarben, im Gästeblock die Farbe der Gäste. Dazu zeigt das Modell **Wetter und Tageszeit deines nächsten Heimspiels**: das Wetter wie in der Vorschau *Nächstes Spiel*, die Sonne so, wie sie am Spieltag zur Anstoßzeit über deiner Stadt steht (mit langen Schatten am Abend und Abendrot bei Sonnenuntergang), Wolken am Himmel, Regen, Schneefall, Nebel und Wind. Bei Regen glänzt der Boden nass, bei Schnee liegen Umfeld und Dächer weiß und das Feld ist verschneit, nur die Linien sind freigeräumt (mit Rasenheizung bleibt das Feld grün). Wird es dunkel, im dichten Nebel oder unter einem schweren Regenhimmel, brennt das Flutlicht; in Nebel, Regen und Schnee siehst du die Lichtkegel (unter Einstellungen › Anzeige › 3D-Grafik: aus, dezent oder kräftig; dort wählst du auch die Grafikstufe). Ohne Flutlicht wird nicht im Dunkeln gespielt. Neben dem Schalter kannst du Wetter und Uhrzeit zum Ansehen frei wählen, rechts daneben stehen Tag, Anstoß, Wetter und Temperatur. Auf schwachen Rechnern stehen Regen und Schnee still. Beim Planen und im Neubau bleibt das Stadion leer, am Nachmittag. Ohne Spieltag fällt im Winter (Dezember bis Februar, in Städten mit kaltem Winter) Schnee, auch beim Planen, und bleibt auf Wiesen, Dächern und Nadelbäumen liegen; ohne Rasenheizung wird auch das Feld weiß. **Bäume und Grün** passen zu deiner Stadt und zur Jahreszeit: in Mitteleuropa Linden, Eichen, Ahorn, Platanen, Birken und Pappeln, im Norden mehr Fichten und Kiefern, am Mittelmeer Pinien, Zypressen und Oliven, in warmen Ländern Palmen, Feigen und blühende Jacarandas. Im Frühling ist das Laub hell, im Herbst färben sich die Laubbäume, im Winter stehen sie kahl, bei Wind wiegen sich die Kronen und bei Schnee liegt er auch auf Kronen und Hecken. Das Stadion liegt in einem **Park**: Direkt um die Tribünen läuft ein schmaler befestigter Umlauf, der jeder Tribüne einzeln folgt und mit ihr wächst. Dahinter beginnt gemähter Rasen mit Streifen und ein Baumgürtel aus Gruppen und Lichtungen (in den Siebzigern dicht, das Stadion steht wie im Wald; später lichter). Wege führen vom Umlauf zu den vier Toren, Buden, Läden und Museum stehen auf eigenen Vorplätzen, und rundum läuft eine breite Promenade mit einer Allee. Außen schlängelt sich ein Parkweg mit Bänken und Laternen durch die Ecken; dort liegen ein Teich mit Schilf, ein Rondell (Rosen mit niedriger Hecke bis 1989, danach Stauden und Gräser) und eine Spielwiese mit einem großen Einzelbaum, an der Grundstücksgrenze eine Hecke. Der Park reicht ohne Trennung bis an die Ringstraße, erst dort steht der Zaun mit den vier Toren. Außen läuft ein Spazierweg als Runde mit Bänken und Bäumen, in den Ecken verbinden Wege ihn mit dem inneren Parkweg. Fanshop, Megastore, Fan-Zone, Museum, Parkplatz, Hospitality, Vereinsheim und Würstchenbuden stehen verteilt im ganzen Park, jedes mit eigenem Weg zur Promenade; Kassen und Haltestelle bleiben nah am Stadion. Kaufst du ein Grundstück, liegt es neben den Gebäuden, das Grün weicht und der Weg führt dahinter vorbei. Bis 1989 sind die Wege aus Kies und Asphalt, danach gepflastert. Die Beete am Rand der Promenade folgen der Epoche: Rasenbeete mit Rosen in den Siebzigern, Betonkübel ab 1990, Baumscheiben mit Rundbänken ab 2010 und Regengärten mit Gräsern ab 2020. Ein laufender Umbau ist als **Baustelle** zu sehen: eingerüstete Blöcke mit Bauzaun und Turmdrehkran; beim Abriss und beim Neubau wächst der Rohbau Rang für Rang aus dem abgeräumten Baugrund (beim Neubau erst die eine Hälfte des Stadions, dann die andere). Auch die **Ausstattung** siehst du: die Banden rund ums Feld in ihrer Art (Holz, Kunststoff, Prismenwender, leuchtende LED-Banden), die Anzeigetafeln an ihren Orten, den Videowürfel unter dem Dach und das Flutlicht – als vier Masten in den Ecken oder, wenn beide Geraden voll überdacht sind, als Lichtband an der Dachkante. Das **Stadiongelände** liegt fest außerhalb der größtmöglichen Tribünen: Um das Stadion bleibt Platz, in den alle drei Ränge vollständig hineinpassen – beim Ausbau wachsen nur die Tribünen und ihr Umlauf, Buden und Läden bleiben an ihrem Ort. Der Knopf **„Stadion ausbauen“** unten links (oder ein Klick auf einen Block) öffnet den **Planungsmodus** – siehe *Stadion ausbauen: planen, dann bauen*. Rund ums Stadion stehen **Würstchenbuden, Fanshop, Megastore, Kassen, Parkplatz, ÖPNV-Haltestelle, Hospitality, Vereinsheim, Fan-Zone und Museum** – anklicken und direkt ausbauen (dieselben Regeln wie auf dem Vereinsgelände). Die Leiste unten filtert, was anklickbar ist (Tribünen, Gastronomie, Handel, Anreise, Hospitality); die **Kassen** bzw. der Knopf „Kartenverkauf“ führen zur Seite *Kartenverkauf* (Preise je Tribüne, Preiskategorie je Spiel, Prognose-Spannen).

**Flüssig von Anfang an:** Während du an anderen Seiten arbeitest und keine Zeit läuft, baut das Spiel dein Stadion unbemerkt im Hintergrund auf. Öffnest du danach *Stadion & Gelände*, steht es sofort da, und auch der Schalter *Spieltag* schaltet ohne Wartezeit um. Mit **Escape** schließt du offene Fenster auf der Seite. Freie Bauplätze sind weiß umrandet und an den Ecken mit Pfosten markiert. Wie aufwendig das Stadion gezeichnet wird, stellst du unter **Einstellungen › Anzeige › 3D-Grafik** ein: Automatisch (misst einmal, was dein Rechner schafft), Hoch, Mittel (ohne weiche Schatten in Ecken und Fugen) oder Niedrig (einfache Formen, kein Vorladen).

Spielstände aus der Zeit vor den festen Größen (freie Reihenzahlen, 12/2026) werden einmalig umgestellt: Jede Tribüne bekommt die Größen, die ihrer bisherigen Höhe am nächsten kommen, die Kapazität bleibt ungefähr gleich, Platzarten, Dächer und Logen bleiben. Ältere Spielstände mit vier Blöcken werden beim Laden umgewandelt: Die Kurven übernehmen den Aufbau der Hintertor-Tribünen, Kapazität, Logen und VIP-Bereich bleiben erhalten.

## Was du planst
- **Ränge:** bis zu drei (Unter-, Mittel-, Oberrang). Jeder Rang hat **vier feste Größen**: 8, 16, 26 oder 36 Reihen. Die Ränge gelten immer für die **ganze Tribüne** (Haupttribüne, Gegengerade, Nord, Süd) – ihre Blöcke sind gleich hoch, nur Platzart, Dach, Logen und Platzangebot wählst du je Block. Ein **weiterer Rang** ist erst möglich, wenn der Rang darunter Größe 3 oder 4 hat. Außer der Haupttribüne darf eine Tribüne auch ganz fehlen.
- **Ecken:** drei Zustände – **offen** (keine Plätze), **niedrig** (so hoch wie die niedrigere der beiden Nachbartribünen) oder **voll** (so hoch wie die höhere). Eine Ecke ist nie höher als ihre Nachbarn; wird eine Tribüne niedriger, kürzt der Entwurf die Ecke mit.
- **Platzangebot je Block:** **eng** (10 % mehr Plätze, weniger Komfort), **normal** oder **großzügig** (10 % weniger Plätze, mehr Komfort). Ein Wechsel kostet ein Viertel der Sitzkosten. Im 3D-Modell siehst du den Unterschied am Abstand der Sitze.
- **Logenebene:** Logen und VIP-Bereich bilden ein eigenes Geschoss über dem vollständigen Unterrang: ein Balkon mit zwei Reihen Logensesseln hinter einer Glasbrüstung, dahinter die verglasten Logen. Der Mittelrang beginnt erst über den Logen, die Tribüne wird dadurch höher.
- **Kosten:** Ein neuer Rang kostet 30 % Aufschlag, Abriss 15 DM je Platz. Baukosten je Platz (1975): Stehplatz 35 DM, Holzbank 65, Schalensitz 120, Komfortsitz 210, Business-Seat 550; Teildach 22, volles Dach 55 DM; VIP-Tribüne 125.000, Loge 55.000 DM.
- **Platzart je Rang:** Stehplätze (fassen doppelt so viele Menschen wie Sitze), Holzbänke (bis 1999) und Schalensitze (offen oder überdacht je nach Dach), Komfortsitze als **Premium** (ab 1988), Business-Seats (ab 1992, nur auf Haupttribüne und Gegengerade, höchstens ein Business-Rang je Block, wenig Platz). Jede Platzart wird als eigene **Platzkategorie** mit eigenem Preis und eigener Nachfrage verkauft (siehe *Platzkategorien, Ticketpreise und Nachfrage*).
- **Dach:** keins, Teildach oder volles Dach. Überdachte Plätze locken bei Regen bis zu 7 % mehr Zuschauer an, im Winter 3,5 %. Ein neues Dach hebt die Fan-Stimmung um 2 Punkte.
- **VIP-Bereich** (ab 1980, nicht in den Kurven): Business-Club mit rund 200 Business-Seats (Gerade). **Logen** (ab 1985; je Block: Haupttribüne Mitte bis 6, sonst auf den Geraden bis 3 bzw. 4 in der Gegengerade Mitte, hinter dem Tor bis 2, Kurven bis 1) brauchen einen zweiten Rang oder ein volles Dach. Logen werden je Heimspiel vermietet – so viele, wie der Hospitality-Markt des Vereins hergibt.
- **VIP und Logen für eine ganze Seite:** Mit „Ganze Haupttribüne“ (bzw. Gegengerade, Nord-, Südtribüne, „Alle 4 Kurven“) schaltet der VIP-Schalter den VIP-Bereich auf allen Blöcken der Seite, und jeder Klick auf „+“ bei den Logen setzt **eine Loge mehr je Block**.

## Ausstattung: Anzeigetafel, Banden, Laufbahn
Im Planer im Schritt **Ausstattung** – vier Karten mit Auswahl-Kacheln (Bild, Zeitraum, Preis), den Ort der Anzeigetafel klickst du auf einem Stadionplan an (gebaut wird mit dem übrigen Entwurf):
- **Anzeigetafel** – Art je Epoche: Handanzeigetafel (bis 1995), Elektronische Tafel (1965–2012), Videowand (ab 1994), LED-Videowand (ab 2004), **Videowürfel** über dem Mittelkreis (ab 2005, braucht ein volles Dach über Haupttribüne und Gegengerade). Ort: hinter dem Tor Nord/Süd oder in einer der vier Ecken, höchstens zwei Tafeln. Kosten je Tafel (1975-Basis): 8.000 / 20.000 / 60.000 / 45.000 DM, Würfel 110.000 DM. Auch beim **Neubau** wählst du im Schritt „Ausstattung“ Anzeigen, Banden und Laufbahn: Tafel und Banden der Zeit sind im Baupreis enthalten, jede andere Wahl kostet den Aufpreis und wird mit dem Stadion fertig. **Kombinieren:** Es gibt drei Typen – Anzeigetafel (Hand, elektronisch), Videowand (Videowand, LED-Videowand, Videoring) und „Über dem Spielfeld“ (Videowürfel, Großer Videowürfel, Videoring am Dach). Im selben Typ tauscht deine Wahl die Anzeige aus, verschiedene Typen stehen nebeneinander, etwa eine elektronische Tafel in der Ecke, LED-Wände hinter den Toren und der Würfel darüber. Je Typ bis zu zwei Orte, ein Ort trägt nur eine Anzeige; für den Komfort zählt die beste Anzeige. Der **Videoring** (ab 2012, 220.000 DM) läuft als Bildband rund um das ganze Stadion und braucht Ränge auf allen Seiten. Der **Videoring am Dach** (ab 2019, 330.000 DM) hängt an der Innenkante des Dachs über dem Spielfeldrand und zeigt nach außen zu den Rängen; er braucht rundum ein volles Dach in gleicher Höhe. Haben alle Tribünen und Kurven dieselben Ränge, ist das Dach immer gleich hoch; sonst nennt dir der Planer die Tribünen, die zu niedrig sind. Ab 2018 gibt es den **Großen Videowürfel** mit vier breiten Bildflächen und Laufband (220.000 DM), mit demselben vollen Dach wie der Würfel. Bessere Tafeln an zwei Orten heben den Komfortteil „Anzeigetafel“. Die Tafel steht immer **im Stadion** in Blickrichtung der Ränge: ohne Dach auf Pfosten hinter der letzten Reihe, unter einem Dach hängt sie flach und breit an der Rückwand unter der Dachkante.
- **Banden** – Holz (bis 2005), Kunststoff (ab 1978), Prismenwender (1990–2015), LED (ab 2006). Sie bestimmen den Wert der Bandenwerbung (×0,95 / ×1,0 / ×1,08 / ×1,2); ohne eigene Wahl gilt die Bande der Epoche.
- **Laufbahn** – rückt die Zuschauer vom Feld weg: weniger Komfort („Nähe zum Feld“) und −2 Stimmung beim Bau, +2 beim Rückbau.

## Fans im Stadion: Gästeblock und Fankurve
Ebenfalls im Entwurf, aber **sofort wirksam** (kein Bau): Du legst die Tribüne für den **Gästeblock** fest (ab 1984; das Gästekontingent – in Deutschland 10 % der Plätze – wird zuerst von dieser Tribüne genommen; auf der Haupttribüne kostet das teure Plätze) und die **Fankurve** deiner eigenen harten Fans – auf einem Tribünenplan: oben wählst du „Fankurve“ oder „Gästeblock“, dann klickst du Tribünen an. Fankurve und Gästeblock dürfen mehrere Tribünen umfassen (z. B. Hintertor und Ecke); das Gästekontingent wird dann zuerst von allen Tribünen des Gästeblocks genommen. Hat eine Tribüne mehrere Ränge, wählst du darunter, welche Ränge Fankurve oder Gästeblock belegen (z. B. nur den Unterrang). Im Grundriss des Planers zeigt ein farbiges Band an der Innenkante, wo Fankurve und Gästeblock liegen. Sind die Stehplätze dort günstig (unter dem Richtpreis), sind die Fans zufrieden: bis **+6 Stimmung je Monat**; teure Stehplätze kosten bis −6, eine Kurve fast ohne Stehplätze −3. Gästeblock und Fankurve gibt es in allen Ländern (England: „Home End“, Italien: „Curva“, Spanien: „Grada de Animación“). Wo in den oberen Ligen nur Sitzplätze erlaubt sind (England 1994–2021, Spanien ab 1998, Italien ab 1990), zählen die günstigsten Sitzplätze der Kurve – mit halber Wirkung. Die Preise je Tribüne setzt du unter *Kartenverkauf*.

## Stadion planen: Schritt für Schritt
**„Stadion planen“** unten links (oder ein Klick auf eine Tribüne im Modell) öffnet den Planer: ein festes Fenster mit nummerierten Schritten. Unten stehen immer Kosten, Plätze, Bauzeit und Fertigstellung sowie **Zurück** und **Weiter**; über die Schrittleiste oben springst du frei. Gebaut oder bezahlt wird erst im letzten Schritt, das Modell zeigt die ganze Zeit den Entwurf.
1. **Vorhaben:** *Stadion umbauen* (einzelne Tribünen ändern, der Rest bleibt stehen) oder *Neues Stadion bauen*. Beim Neubau gibst du Plätze, Stehplätze hinter den Toren, Dach und Stil vor und bekommst einen runden Entwurf, den du im nächsten Schritt anpasst. Ein Neubau hat vier Schritte: der Bauablauf entfällt, gespielt wird bis zur Eröffnung im alten Stadion.
2. **Tribünen:** oben siehst du einen **Grundriss** des Stadions mit allen Tribünen – Haupttribüne, Gegengerade, Nord, Süd und den runden **Kurven** in den Ecken. Gewählte Tribünen leuchten lila. Ein **Klick** wählt nur diese Tribüne, mit **Strg** nimmst du eine einzelne dazu oder wieder weg, mit **Shift** alle Tribünen zwischen der letzten Wahl und der neuen (waren schon alle gewählt, werden sie abgewählt). Der Knopf **Ganzes Stadion auswählen** wählt alles. Das geht genauso im Modell. Darunter öffnet sich ein Kasten für alle Gewählten: jede Einstellung gilt für alle zusammen. Die Kennzahlenleiste oben zeigt im Planer immer **heute › Entwurf** mit der Änderung in Farbe (Plätze, Sitzplätze, Dach, Komfort, Zuschauer, Einnahmen). Du planst immer die **ganze Tribüne**, nicht einzelne Blöcke. Die **Größe** ist ein einziger Regler mit zwölf Stufen: vier Größen je Rang (8, 16, 26, 36 Reihen), und der nächste Rang beginnt automatisch, wenn der Rang darunter voll ausgebaut ist (höchstens drei Ränge). Die **Platzart wählst du je Rang** (Unter-, Mittel-, Oberrang), Stehplätze gehen in jedem Rang; Business-Plätze liegen in einem Rang über dem Unterrang. Oben im Kasten zeigt ein **Querschnitt** die Tribüne mit ihren Rängen als Stufen, Logenreihe und Dach; ein Klick auf einen Rang markiert seine Kachel. Über der Liste stellst du die **Logen fürs ganze Stadion** mit einer Zahl ein – verteilt wird Haupttribüne zuerst, dann Gegengerade, dann hinter den Toren. Der Knopf **Vorher/Nachher** unten in der Leiste zeigt das ganze Stadion und teilt das Bild mit einem Schieber: links der Entwurf, rechts das Stadion heute. Dazu Platzangebot, Dach, VIP-Bereich (Mittelblock oder ganze Tribüne), Logen und Stil. Die **Kurven** stellst du gemeinsam ein: offen, niedrig oder voll. „Zurücksetzen“ nimmt eine Tribüne wieder aus dem Entwurf. Jede Wahl zeigt ein Bild mit Namen und darunter kleine Vorschaubilder aller Möglichkeiten zum direkten Anklicken; alle Bilder einer Wahl zeigen dasselbe Stadion aus demselben Blick, nur die Tribünen ändern sich. Beim Stil siehst du das ganze Stadion in diesem Stil. Bei mehreren gewählten Tribünen rasten Minus und Plus bei der **Größe** alle auf dieselbe Stufe ein (Plus auf die größte, Minus auf die kleinste, sind alle gleich groß, eine Stufe weiter). Sind die Kurven mitgewählt, gilt eine neue Platzart eines Rangs auch für diesen Rang der Kurven (Komfort- und Business-Sitze gibt es dort nicht, sie werden zu Schalensitzen).
3. **Ausstattung:** Anzeigetafel, Banden, Laufbahn sowie Fankurve und Gästeblock (siehe oben).
4. **Bauablauf:** in Etappen, Abriss mit Ausweichstadion oder alles gleichzeitig (siehe unten), mit gesperrten Plätzen und Kapazität im Bau.
5. **Prüfen:** **Plätze je Kategorie** vorher und nachher mit den **Zuschauern eines Durchschnittsspiels** (Gegner mit durchschnittlichem Ruf; darunter, wie viel mehr gegen den Topgegner und wie viel weniger gegen den schwächsten Gegner kämen), die Wirkung auf Eintritt, **Stadion-Komfort** und Fanstimmung, und die **Prüfung**: Genehmigung (Regeln der Epoche, höchstens 150.000 Plätze), Baustelle frei, Kasse und Saisonbudget (Infrastruktur) bei Barzahlung bzw. die Bank beim Kredit. Was nicht passt, steht dort rot mit dem Grund.

Ältere Stadien können Tribünen mit eigenem Zuschnitt haben, der auf keiner Stufe liegt; Minus oder Plus bringt sie auf die nächste feste Stufe.

Unten wählst du die Finanzierung und klickst **„Bauen“** (zur Sicherheit ein zweites Mal): Alle geplanten Blöcke und die Ausstattung werden in **einem** Bauprojekt umgebaut – auf eine von drei Arten (**Bauablauf**):
- **In Etappen:** eine Seite nach der anderen (Nordseite mit den Nordkurven, Südseite, Gegengerade, Haupttribüne); gesperrt ist nur die laufende Etappe, die übrigen bleiben offen. Jede fertige Etappe öffnet sofort. Dauert am längsten (Summe der Etappen), 4 % teurer.
- **Abriss & Ausweichstadion:** alles auf einmal; die Heimspiele finden bis zur Fertigstellung in einem **Ausweichstadion** statt, das du aus den Angeboten wählst: das **städtische Stadion** (klein, günstig, mit Laufbahn), bis zu zwei Stadien von **Nachbarvereinen** der Region (viele Plätze, höchste Miete) und ein **Partnerverein** in einer anderen Stadt (viele Plätze für wenig Miete, aber die weite Anfahrt drückt die Fanstimmung um weitere 2 Punkte). Jedes Angebot zeigt ein Bild, die Plätze und die Miete je Monat. Am schnellsten (¾ der Bauzeit), 8 % günstiger, die Fans murren beim Auszug (−3) und freuen sich über die Rückkehr (+2).
- **Alles gleichzeitig:** wie bisher, je Block ist die Hälfte gesperrt. **„Entwurf verwerfen“** (im ersten Schritt) löscht den Entwurf, **×** schließt die Planung und behält ihn (bis du ihn verwirfst oder baust; er wird je Spielstand im Browser gemerkt).

## Bauen
Jeder Umbau ist ein Bauprojekt: 2–18 Monate Bauzeit, in der die Hälfte des Blocks gesperrt ist. Die Kosten sind ein Preisschild in 1975-Basis × Wirtschaftsskala. Du zahlst bar (Kontostand und Infrastruktur-Budget müssen reichen) oder per Kredit über 10 oder 20 Jahre; die Bank lehnt ab, wenn alle Raten zusammen mehr als 12 % des Jahresumsatzes kosten. Es läuft immer nur ein Umbau, der aber beliebig viele Blöcke umfassen kann (Planungsmodus) – auch eine ganze Seite: Mit **„Ganze Haupttribüne“** (bzw. Gegengerade, Nord-, Südtribüne oder **„Alle 4 Kurven“**) gelten Ränge und Dach für alle Blöcke der Seite. Gemeinsam gebaut ist es 5 % günstiger; die Bauzeit ist die des längsten Blocks plus ein Monat je weiterem Block (höchstens 24 Monate). Mehr als 150.000 Plätze genehmigt die Stadt nicht – so viele gehen nur mit Stehplätzen in engen Reihen über drei Ränge.

## Bauweise je Block
Jeder Block ist in der Bauweise seiner Zeit gezeichnet: **Betonschüssel** (bis 1987: Sichtbeton, Stahlrohrdach auf Stützen), **Stahl & Farbe** (ab 1988: Kragdach an Pylonen, Sitze in Vereinsfarben), **Arena** (ab 2003: Glasfassade, helles Dach mit Lichtband) und **Moderne Arena** (ab 2022: Lamellenfassade, Membrandach mit Solarfeldern, LED-Band). Beim Umbau eines Blocks wählst du unter **Bauweise**, ob er wie der Bestand oder im aktuellen Look gebaut wird. Das ist reine Optik – ein neuer Look passt nur nicht mehr zu den Nachbarn. Der Wechsel kostet 25 DM je Platz (1975-Basis) und einen Monat Bauzeit. Dazu wählst du den **Stil**: fünf Linien (Backstein & Giebel, Sichtbeton, Stahl, Geschwungene Schale, Glaskasten), die sich über die Epochen weiterentwickeln. Ab 2022 kommen drei weitere dazu – **Holzbau**, **Faltwerk** und **Raumfachwerk & Glas** –, sodass du für neue Stadien zwischen acht Stilen wählst. Auch der Stil ist reine Optik. Auf Rechnern mit Grafikkarte sind die fünf Linien jeder Epoche in **Fotoqualität** gebaut: echte Stahlprofile und Fachwerke, Trapezblech mit Rippen, Glasfassaden mit Pfosten, Ziegelbögen, Lamellen, Rautengitter und Kissendächer; Sitze sind aus der Nähe geformte Schalen. Im Planer zeigt jede Stil-Kachel ein Vorschaubild der Tribüne in diesem Stil.

**Logen und VIP-Bereich** sind im Modell zu sehen: Jede Loge ist ein eigener verglaster, beleuchteter Raum im Band zwischen Unter- und Mittelrang (bei nur einem Rang als Reihe hinter der obersten Stufe), davor drei Reihen Logenplätze mit dunklen Polstern und gläsernen Trennwänden. Der VIP-Bereich liegt in der Mitte der Tribüne: Business-Club mit durchgehender Glasfront und Vereinsfarbe, davor dunkle Polstersitze hinter einer Glasbrüstung.

**Gestaltung** (Planer-Schritt nach der Ausstattung): Jede Tribüne bekommt ihre eigene Sitzfarbe (Vereinsfarbe, Zweitfarbe oder eine feste Farbe), und auf Haupt- und Gegentribüne kannst du einen **Schriftzug** aus andersfarbigen Sitzen setzen – bis 18 Zeichen, im obersten Rang über die ganze Länge, nur bei durchgehenden Sitzplätzen. Beides ist reine Optik, kostet nichts und gilt sofort. Ein Datensatz kann Farben und Schriftzüge je Verein voreinstellen (Editor › Vereine).

## Baujahr, Komfort und Anspruch der Fans
Dein Stadion hat ein **Baujahr**. Es legt die **Komfort-Obergrenze** fest – den Stand der Technik seiner Zeit: 1930 = 28, 1975 = 56, 2000 = 71, 2030 = 90, danach jedes Jahr 0,4 mehr. Der **Komfort** ist Obergrenze × Ausstattung (60 % sind die Substanz, 40 % verdienst du dir): Sitzqualität (33 %), Überdachung (24 %), Anzeigetafel (10 %), Nähe zum Feld (5 %, ohne Laufbahn), Zustand (13 %) – das ist der **Stadion-Komfort**, den die Stadionseite zeigt – plus das **Umfeld**: Verpflegung und Anreise (15 %). Den **Gesamtkomfort** (Stadion + Umfeld) gegen den Anspruch der Fans siehst du unter *Verein › Stadion & Gelände*.

**Jede Tribüne altert für sich:** Wird eine Tribüne umgebaut (Ränge, Dach, VIP-Bereich oder Logen), bekommt sie das Jahr der Fertigstellung als eigenes Baujahr und damit die Obergrenze dieses Jahres. Der Komfort des Stadions ist der Durchschnitt aller Tribünen nach Plätzen. Im Planer steht bei jeder Tribüne ihr Komfort und Baujahr, im Popover **Bausubstanz** die Liste aller Tribünen.

**Anzeige 0–100:** Im Spiel wird der Komfort am Stand der Technik des laufenden Jahres gemessen – 100 ist ein heute gebautes, voll ausgestattetes Stadion. Weil der Stand der Technik jedes Jahr steigt, **veraltet ein Stadion und verliert so mit der Zeit an Komfort**, auch wenn es gepflegt wird.

Die **Fans erwarten jedes Jahr mehr**: drei Viertel dessen, was vor 14 Jahren Stand der Technik war (unterklassig je Liga 5 Punkte weniger). Je Punkt Abstand kommen 0,6 % mehr oder weniger Zuschauer – höchstens **−15 %** bei einem veralteten und **+8 %** bei einem modernen Stadion. Liegt der Komfort 6 Punkte oder mehr unter dem Anspruch, meldet sich der Fanbeauftragte. Bei Spielbeginn und in älteren Spielständen ist das Baujahr so gesetzt, dass dein Stadion den Ansprüchen gerade genügt. Alles dazu steht im Popover **Bausubstanz** (Knopf „Neubau“ unten in der Leiste).

## Neubau
Ist die Bausubstanz ausgereizt, hilft nur ein **Neubau**: Du legst Plätze (8.000–150.000), Stehplätze, Dach, VIP-Bereich und Logen fest. Ein Neubau ist **aus einem Guss**: alle Tribünen und Ecken bekommen dieselben Ränge, Dach und Fassade laufen in einer Höhe rundum. Die gewünschte Platzzahl wird deshalb nur ungefähr getroffen (meist auf 1–3 % genau). Er ersetzt alle 14 Blöcke in der aktuellen Bauweise, setzt das Baujahr auf das Jahr der Eröffnung und erlaubt mehr Logen (Baujahr ab 1998 doppelt, ab 2015 dreimal so viele je Block; große Neubauten ab 2000 bekommen VIP-Bereiche über die ganze Haupttribüne und Gegengerade). Neu bauen kostet 20 % mehr als Aufstocken, dazu der Abriss (15 DM je alten Platz). Bauzeit 18–36 Monate; so lange spielst du im alten Stadion mit 60 % der Plätze. Bezahlt wird bar oder per Kredit über 10, 20 oder 30 Jahre – für einen Neubau trägt die Bank Raten bis 20 % des Jahresumsatzes. Die Eröffnung hebt die Fan-Stimmung um 6 Punkte, verlorene Stehplätze ziehen wie beim Umbau ab (höchstens 8). Frühestens zehn Jahre nach dem letzten Neubau.

## Fans
Werden Stehplätze zu Sitzplätzen, murren die Fans: bis zu 12 Punkte Stimmung, bei Traditionsvereinen (Tradition ab 70) und in der Ultra-Zeit (2005–2014) anderthalbmal so viel. Neue Stehplätze ab 2005 freuen die Kurve ein wenig.

## Europapokal
Ab 1998 sind im Europapokal nur Sitzplätze erlaubt: Bei Europapokal-Heimspielen werden deine Stehränge mit Klappsitzen bestuhlt und fassen dann nur die Hälfte. Wer oft international spielt, baut deshalb früher auf Sitzplätze um.

## Gegner
KI-Vereine bauen weiter vereinfacht aus (Kapazität wächst mit Überschüssen) und stellen ihren Platzmix je Saison um; Blöcke hat nur dein eigener Verein.`,
  },
  {
    id: 'club-business',
    category: 'environment',
    title: 'Stadionbau, Kredite, Namensrechte, Investoren und Überschuldung',
    keywords: ['stadion', 'ausbau', 'kredit', 'zins', 'logen', 'vip', 'namensrechte', 'arena', 'ausgliederung', 'kapitalgesellschaft', 'investor', 'mehrheitseigner', 'eigentümer', '50+1', 'dividende', 'punktabzug', 'zwangsabstieg', 'überschuldung', 'vorstand'],
    body: `## Stadionausbau als Bauprojekt
Dein eigenes Stadion baust du Block für Block um (siehe *Stadion: Blöcke, Ränge und Dächer*). Die folgenden Regeln gelten für den alten Ausbau in Stufen (+6.000 Plätze), der in älteren Spielständen noch zu Ende läuft:
- **Bauzeit:** Stufe 2–3 eine Saison, Stufe 4 zwei, Stufe 5 drei Spielzeiten. Fertig wird immer zum 1. Juli.
- **Während des Baus** sind rund 8 % der Plätze gesperrt.
- **Kosten:** Preisschild in 1975-Basis × Wirtschaftsskala; ab 2004 (Arenen) ×1,1.
- **Finanzierung:** bar oder per Kredit über 10, 15 oder 20 Jahre. Die Monatsrate (Annuität: Zins + Tilgung) wird jeden Monat gebucht. Die Bank lehnt ab, wenn alle Kreditraten zusammen mehr als 12 % des Jahresumsatzes kosten würden.
- **Zinsen je Epoche:** etwa 8,5 % (1975), 10,5 % (1981), 6 % (1998), 2–3 % (2016–2021), danach wieder rund 4,5 %. Wer im Minus steht, zahlt 1,5 Prozentpunkte Aufschlag.

## Logen
Ab 1985 bringt jeder Ausbauschritt Logen mit (8 bis 1992, 16 bis 2003, danach 28). Logen sind eine eigene Platzkategorie mit Preis und begrenzter Nachfrage (siehe *Platzkategorien, Ticketpreise und Nachfrage*).

## Namensrechte (ab 2000)
Unter **Finanzen → Sponsoring → Namensrechte** liegen drei Angebote fiktiver Firmen (3, 5 oder 8 Jahre). Der Jahreswert richtet sich nach Kapazität und Ansehen und wächst mit Vermarktungs-Skala und Marke; er wird monatlich gebucht. Traditionsvereine zahlen mit Fan-Stimmung (je nach Tradition und Leitbild 2–15 Punkte). Läuft der Vertrag aus, heißt das Stadion wieder wie früher; im letzten Vertragsjahr bietet der Partner eine Verlängerung (+10 %).

## Tribünennamen & Vereinslegenden
Ein Klick auf eine Tribüne (Finanzen → Sponsoring → Namensrechte) öffnet ihre Karteikarte mit allem, was dazugehört:
- **Vereinslegenden ernennen:** Wer mindestens 120 Pflichtspiele für deinen Verein bestritten hat (im Kader, früher oder schon in Rente), kann zur Legende ernannt werden – höchstens 11. Die Fans freuen sich über jede Ernennung.
- **Tribüne nach einer Legende benennen** (z. B. „Hans-Müller-Tribüne“, hinter dem Tor „…-Kurve“, Ecken „…-Ecke“): kein Geld, aber Ansehen – die Fan-Stimmung steigt sofort und dauerhaft (+1,5 Punkte Ziel-Stimmung je Tribüne, höchstens vier zählen). Mehr Stimmung heißt mehr Zuschauer und Mitglieder. Jede Legende gibt nur einer Tribüne ihren Namen; den Namen wieder zu entfernen, verärgert die Fans.
- **Tribünennamen verkaufen** (ab 2005): je Tribüne zwei Angebote (3 oder 5 Jahre), der Wert richtet sich nach dem Anteil der Tribüne an allen Plätzen. Ersetzt ein Firmenname eine Legende, sind die Fans empört.

## Ausgliederung, Investor und Anteilseigner (ab 1998)
- **Ausgliederung** des Profibereichs bringt einmalig Kapital (12 % des Jahresumsatzes) und +8 Vorstandsvertrauen. Die Saisonziele fallen danach eine Stufe ehrgeiziger aus. Je nach Leitbild murren die Fans (bis −8, Traditionsvereine −3 zusätzlich).
- **Investor:** Danach kannst du Anteile verkaufen (10, 15 oder 24 %), höchstens 49 % wegen der **50+1-Regel**. Preis ≈ 4 % des Umsatzes je Prozentpunkt × Marke (Vorbild: strategische Partner eines Topklubs zahlten für 8–9 % etwa ein Drittel bis knapp die Hälfte eines Jahresumsatzes). Ab 25 % steigen die Ziele noch eine Stufe.
- **Renditedruck:** Nach jeder Saison erhält der Investor seinen Anteil am Gewinn. Ohne Gewinn sinkt das Vorstandsvertrauen um 5.
- **Sponsoren als Anteilseigner:** Sponsoren der großen Flächen (Brust, Ausrüster, Premium, Co-Partner) kaufen 5, 8 oder 10 % – etwa 10 % teurer als beim Investor, nach Vorbild der strategischen Partner großer Vereine. **Bonus:** Ihr Vertrag steigt um 8 %, läuft zwei Jahre länger und verlängert sich zum Saisonwechsel automatisch um zwei Jahre, wenn er ausläuft. **Malus:** Sie erhalten ihren Anteil am Gewinn, der Vertrag ist nicht kündbar, und sie reden im Aufsichtsrat mit.
- **Aufsichtsrat:** Jeder Sponsor mit Anteilen und der Investor ab 10 % haben einen Sitz. Jeder Sitz verstärkt die monatliche Bewegung des Vorstandsvertrauens um 20 % – Rückendeckung, wenn es läuft, schnellere Kritik, wenn nicht.
- **50+1** gilt für alle zusammen: Investor, Sponsoren und Börse halten in Deutschland höchstens 49 % (Schweden: 51-Prozent-Regel). In Ländern ohne solche Regel (England, Italien, Spanien …) dürfen Dritte bis 90 % halten; Kapitalgesellschaften sind dort teils früher erlaubt (England von Anfang an, Italien ab 1981, Spanien ab 1992). Mehr unter *Kredite, Fan-Anleihe und Börsengang*.
- **Mehrheitseigner** (nur ohne 50+1): Hält der Investor mehr als 50 %, bestimmt er mit. Er ist **Renditeinvestor** (will Gewinn, achtet auf Gehälter), **Mäzen** (will Erfolg, schießt bei guter Laune einmal je Saison Kapital nach – 5 % des Umsatzes ins Transferbudget) oder **Spekulant** (will Wertsteigerung, verlangt Gehaltsdisziplin). Seine Zufriedenheit folgt jeden Monat Tabellenplatz gegen Saisonziel und Finanzlage. Unter 35 mischt er sich ein (Vorstandsvertrauen −4, höchstens alle 60 Tage), unter 20 kürzt er die Transfermittel um ein Viertel (einmal je Saison). Zum 1. August stellt er eine **Forderung** (Platz, Gewinn oder 10 % weniger Gehaltssumme), am 29. Juni wird abgerechnet: erfüllt +15 Zufriedenheit und +5 Vertrauen, verfehlt −20 und −8 und eine Verwarnung. Zwei Verfehlungen in Folge = **Ultimatum**, bei der dritten fordert er Gesellschafterdarlehen zurück (8 % des Umsatzes) und das Vorstandsvertrauen fällt auf höchstens 18 – die Transfermittel werden halbiert. Ein Rückkauf unter 50 % beendet seinen Einfluss. Zustand, Forderung und Verwarnungen zeigt die Box *Rechtsform & Anteile*.
- **Rückkauf:** Jeden Anteilseigner kannst du zum aktuellen Wert plus 20 % Aufschlag auskaufen; Fans sehen das gern, der Sitz im Aufsichtsrat entfällt.
- **Rückführung in den e. V.:** Liegen alle Anteile wieder beim Verein, kann die Mitgliederversammlung die Rückführung beschließen: Die Gesellschaft bringt ihren Geschäftsbetrieb in den Verein ein und wird aufgelöst (rechtlich möglich, aber teuer: Steuern, Beratung und Notar ≈ 3 % des Jahresumsatzes). Fan-Stimmung und Identität steigen, das Vorstandsvertrauen sinkt leicht (−3), die Saisonziele werden wieder bodenständiger. Eine spätere neue Ausgliederung ist möglich.
- **Fanprotest:** Jeder Verkauf kostet Stimmung (stärker ab 2005 und bei bodenständigen Vereinen). Liegt die Stimmung danach unter 45, gibt es Proteste und etwas weniger Zuschauer.

## Vorstandsvertrauen
Unter 40 gibt der Vorstand weniger Transfermittel frei, unter 20 halbiert er das Transferbudget zusätzlich. Entlassen wirst du nicht.

## Überschuldung: Punktabzug und Zwangsabstieg
Zum Saisonstart prüft der Verband **alle Vereine**: Schulden (negativer Kontostand + ein Viertel der Restschuld von Stadion- und Investitionskrediten + die volle Restschuld aller übrigen Kredite und Anleihen) im Verhältnis zum Jahresumsatz.
- über 60 %: **3 Punkte Abzug**, über 90 %: **6**, über 120 %: **9** – sichtbar in der Tabelle.
- Wer schon in der Vorsaison einen Abzug hatte und über 150 % liegt, steigt **zum Saisonende zwangsweise ab** (landet auf dem letzten Platz).
- Dazu kommen die Lizenzauflagen (Transfersperre) wie bisher.`,
  },
  {
    id: 'finance-taxes',
    category: 'environment',
    title: 'Steuern auf den Gewinn',
    keywords: ['steuer', 'steuern', 'ertragsteuer', 'körperschaftsteuer', 'gewerbesteuer', 'gewinn', 'verlustvortrag', 'finanzamt', 'steuerbescheid', 'bilanz'],
    body: `## Finanzen › Steuern
Profifußball ist auch beim eingetragenen Verein ein **steuerpflichtiger Geschäftsbetrieb**. Zum Saisonstart versteuert jeder Ligaverein – deiner wie alle KI-Vereine – den **Gewinn der Vorsaison** (Ergebnis vor Steuern, Ablösen zählen im Jahr der Zahlung). Die Finanzabteilung schickt dir den Steuerbescheid ins Postfach.

**Steuersatz** (Körperschaft- und Gewerbesteuer zusammen, gemittelt über die großen Fußballländer):
- bis 1989: 50 %
- 1990–2000: 45 %
- 2001–2007: 38 %
- ab 2008: 30 %

**Verlustvortrag:** Eine Saison mit Verlust kostet keine Steuern. Der Verlust wird vorgetragen und mit späteren Gewinnen verrechnet, bis er aufgebraucht ist. Wer investiert (Transfers, Ausbau), zahlt also weniger – wer nur hortet, gibt einen Teil ans Finanzamt ab.

In der **Bilanz** stehen die Steuern als eigener Posten „Steuern“.`,
  },
  {
    id: 'finance-credit',
    category: 'environment',
    title: 'Kredite, Fan-Anleihe und Börsengang',
    keywords: ['kredit', 'bonität', 'zins', 'tilgung', 'laufzeit', 'endfällig', 'bank', 'liquidität', 'transferkredit', 'fan-anleihe', 'spende', 'spendenaufruf', 'börse', 'aktie', 'börsengang', 'bilanz', 'altschulden', '50+1'],
    body: `## Finanzen › Kredite
Ein **Kreditantrag** für alles: Du wählst den **Betrag**, die **Laufzeit** exakt in Jahren per Regler, die **Tilgung** (Raten oder endfällig) und die **Gutschrift**:
- **Konto:** das Geld steht frei zur Verfügung – günstiger als die Überziehung des Kontos (rund 8 % im Jahr).
- **Transferbudget:** zusätzlich kommt der Betrag sofort ins Transferbudget.
- **Investitionen:** Stadion, Gelände, Akademie; erweitert das Infrastruktur-Budget. Mit dem Gegenwert als Sicherheit gibt die Bank mehr Geld und lange Laufzeiten, bei der Überschuldung zählt der Kredit nur zu einem Viertel. Stadionausbauten lassen sich zusätzlich direkt auf der Stadionseite per Kredit bezahlen.

**Laufzeit je Epoche:** Ohne Sicherheit bis 8 Jahre (1975), 10 (ab 1990) bzw. 12 Jahre (ab 2005) – wie Firmenkredite damals. Investitionen wie eine Baufinanzierung bis 20, 25 bzw. 30 Jahre. Bei Bonität C höchstens 15, bei D höchstens 3 Jahre.

**Tilgung:** Ratenkredite zahlen jeden Monat Zins und Tilgung (Annuität). Endfällig (höchstens 10 Jahre und nur bei Bonität A oder B) zahlst du monatlich nur Zinsen, die Restschuld am Ende. Vorzeitig ablösen kostet bis zu 2 % Gebühr. Zinsen sind Ausgaben, die Tilgung nicht – sie mindert nur den Kontostand. Kredite aus älteren Spielständen (Betriebsmittel-, Transfer-, Investitionskredit) laufen unverändert weiter.

## Bonität
Die Hausbank bewertet den Verein (0–100, Note A–E): Schulden gegen Umsatz, Rücklagen, Ergebnisse der letzten drei Jahre, laufender Kapitaldienst, Gehaltsquote, Ansehen und Punktabzug. Die Note bestimmt den Zinsaufschlag (A +0,5 bis D +4,5 Prozentpunkte), die Höchstsumme und die längste Laufzeit; bei D gibt es nur noch kurzfristiges Geld aufs Konto, bei E gar nichts. Alle Raten zusammen dürfen 10 % (mit Sicherheit 15 %) des Jahresumsatzes nicht übersteigen. In derselben Box steht **Lizenz & Schulden** (Schulden gegen Umsatz, Lizenzauflage, Punktabzug).

**Zinsen je Epoche:** Grundlage ist das Bauzins-Niveau (1975 ≈ 8,5 %, 1981 ≈ 10,5 %, 1998 ≈ 6 %, 2016–2021 2–3 %, ab 2023 wieder um 5 %), dazu nur Aufschläge für Bonität und Laufzeit (0,1 Punkte je Jahr vom 4. bis 10. Jahr, danach 0,04 – 30 Jahre kosten rund 1,5 Punkte mehr als drei) und endfällig +0,4.

**Altschulden:** Startet ein Verein mit Schulden, laufen sie als Kredit „Altschulden“ weiter.

## Fans um Geld bitten
Einmal je Saison kannst du einen **Spendenaufruf** starten. Er gelingt selten – außer das Konto steht im Minus: Dann helfen treue Fans (Rettungs-Trikots, Benefizspiel, Spendenkonto), je besser Stimmung und Tradition, desto eher. Jeder Aufruf kostet Ansehen (in der Not wenig, ohne Not deutlich mehr und schlechte Stimmung). Ab 2011 gibt es die **Fan-Anleihe**: Fans und Mitglieder leihen dem Verein Geld für sechs Jahre zu einem Zins über Bankniveau, zurückgezahlt am Ende.

## Börsengang
Nur für große Vereine der 1. Liga mit ausgegliederter Kapitalgesellschaft, ab dem ersten realistischen Jahr des Landes (Deutschland 1998 – Vorbild ist der bisher einzige Börsengang eines Vereins der 1. Liga im Jahr 2000; England 1983, Dänemark 1987, Schottland 1995, Italien/Niederlande/Portugal 1998, Türkei 2002, Frankreich 2007; in Spanien nicht). 10, 20 oder 25 % gehen in den Streubesitz; sie zählen zu den Fremdanteilen (50+1). Danach gehen Dividenden an die Aktionäre (ein Drittel ihres Gewinnanteils), der Kurs folgt Umsatz, Marke und Ergebnis, und Teile der Fans sehen den Schritt kritisch. Eine börsennotierte Gesellschaft lässt sich nicht in den e. V. zurückführen.

## KI-Vereine
Auch die KI nutzt Kredite: Vereine mit tiefem Minus schulden einen Teil der Überziehung in einen Betriebsmittelkredit um (das Konto bleibt im Minus, der Sparzwang bleibt), ehrgeizige Vereine mit guter Bonität nehmen gelegentlich einen Transferkredit. Bei Überschuldung und Lizenz zählen diese Kredite voll.

## Finanzen › Bilanz
Oben steht die gewählte Saison als großes Foto mit **Ergebnis** (Einnahmen minus Ausgaben, ohne Kreditauszahlung und Tilgung), **Kontostand**, offenen **Krediten** und **Gehaltsquote** (Gehälter von Spielern und Stab im Verhältnis zum Umsatz ohne Transfers; über 70 % wird es eng). Rechts daneben das **Ergebnis je Saison** als Säulen (Gewinn blau, Verlust rot) für zwölf Jahre, ältere über die Pfeile; ein Klick auf eine Säule zeigt diese Saison auf der ganzen Seite.

Unten: **Woher das Geld kommt** – die fünf größten Einnahmen als Fotokarten mit Betrag und Anteil – und **Wohin es geht** – alle Ausgaben als Balken, dazu Kreditauszahlung und Tilgung der Saison und der Blick auf die letzten zehn abgeschlossenen Jahre (Summe der Ergebnisse, beste und schwächste Saison).`,
  },
  {
    id: 'environment-overview',
    category: 'environment',
    title: 'Vereinsumfeld — Fans, Mitglieder, Medien, Vorstand',
    keywords: ['fans', 'stimmung', 'mitglieder', 'medien', 'vorstand', 'vertrauen', 'leitbild', 'identität', 'derby', 'rivalen', 'fankultur', 'saisonziel', 'ticketpreis'],
    body: `## Stimmung als Zustand
Die **Fan-Stimmung** (0–100) wird jeden Monat fortgeschrieben: Ergebnisse der letzten Spiele, **Derbys** gegen Rivalen aus der Region (gleiche Stadt oder dieselbe Region und höchstens 160 km Luftlinie entfernt) und gegen Rivalen aus der Spielgeschichte, das **Leitbild** des Vereins, zu hohe **Eintrittspreise**, **Publikumslieblinge** im Kader und die Laune der **Fanszene** bewegen sie (siehe „Rivalitäten, Fanszene und Publikumslieblinge“). Gute Stimmung füllt das Stadion langsam, schlechte leert es.

## Leitbild (Identität)
Jeder Verein hat ein Leitbild, das die Fans erwarten:
- **Ausbildungsverein:** junge und eigene Spieler sollen spielen.
- **Offensivfußball:** viele Tore.
- **Bodenständig & solide:** gesunde Finanzen, keine Abenteuer.
- **Titel und Stars:** Spitzenplätze und Stars im Kader.
- **Arbeiter und Kämpfer:** Einsatz, keine Klatschen.
Wie gut du es erfüllst, steht unter Verein → Fans.

## Mitglieder
Die Mitgliederzahl ist echt: Sie wächst mit Erfolg, guter Stimmung und der Fankultur der Epoche und bestimmt die **Mitgliedsbeiträge** (40 DM je Mitglied und Jahr, 1975-Wert).

## Fankultur im Wandel
| Epoche | Prägung |
|---|---|
| bis 1984 | Kuttenzeit: Stimmung ändert sich langsam |
| 1985–1992 | Krawall-Jahre: Sicherheitskosten, schwache Spielzeiten leeren die Kurve |
| 1993–2004 | Eventisierung: höhere Preise werden akzeptiert, Mitglieder wachsen |
| 2005–2014 | Ultra-Kultur: Choreos, aber Proteste gegen teure Tickets |
| ab 2015 | Soziale Medien: Stimmung schwankt so stark wie nie |

## Medien & Vorstand
- Der **Medien-Druck** steigt mit dem Ansehen des Vereins, der Epoche und Negativserien. Er verstärkt die Ausschläge beim **Vorstandsvertrauen**.
- Das Vertrauen bewegt sich monatlich mit Tabellenplatz gegenüber dem **Saisonziel**, Fan-Stimmung, Finanzen und Leitbild.
- Der Vorstand setzt jede Saison ein Ziel nach der Kaderstärke (Meisterschaft, Europa-Pokal-Platz, Mittelfeld, Klassenerhalt; in unteren Ligen Aufstieg).
- **Entlassen wirst du nicht** – aber das Vertrauen bestimmt, wie viel vom finanziellen Polster der Vorstand als **Transferbudget** freigibt (40–90 %). Unter 30 und 15 gibt es Warnungen.

## Verein → Fans: Überblick
Links steht das **Leitbild der Fans** auf einem Foto: was den Anhängern wichtig ist, wie gut du es erfüllst, Tradition, Stimmung und Medien-Druck als Balken, dazu die Fankultur der Epoche. Oben rechts zeigen Fotokarten die letzten sechs **Heimspiele** mit Ergebnis, Zuschauern und Auslastung (fehlen noch Spiele, stehen die nächsten Heimspiele blass mit der erwarteten Kulisse daneben). Darunter die zwei heißesten **Rivalitäten** (ein Klick öffnet den Reiter Rivalitäten) und die **Mitglieder** mit ihrer Entwicklung der letzten Jahre.`,
  },
  {
    id: 'environment-rivals',
    category: 'environment',
    title: 'Rivalitäten, Fanszene und Publikumslieblinge',
    keywords: ['rivale', 'rivalität', 'erzfeind', 'derby', 'finale', 'titelkampf', 'idol', 'verrat', 'fanszene', 'fanclub', 'ultras', 'hooligans', 'familienblock', 'online', 'choreo', 'boykott', 'publikumsliebling', 'identifikationsfigur', 'blockfahne', 'pyro', 'bengalo', 'schal', 'fahne', 'finaltag', 'siegerehrung', 'pokal', 'einlaufen', 'podest'],
    body: `## Fans im Stadion (3D)
Unter **Verein › Stadion** zeigt der Schalter **Spieltag** dein Stadion voll mit Zuschauern. Was die Kurve zeigt, folgt der Epoche, dem Land, deiner **Fanszene** und der Rivalität mit dem nächsten Heimgegner: in den 70ern und 80ern Strickschals, große Schwenkfahnen an langen Stangen, Zaunfahnen der Fanclubs und Papierschnipsel; mit den **Ultras** Doppelhalter, Vorsänger auf dem Podest, Trommeln und Choreos (Papptafel-Bild, Blockfahne über den Rang, Folienbahnen), im Süden früh auch Rauch und Bengalos. Im Derby gibt es öfter eine Choreo und mehr Pyrotechnik; auf den Britischen Inseln bleibt es nach 1990 bei hochgehaltenen Schals. Der Knopf **Tor!** zeigt den Torjubel. Rein zur Anzeige – auf Stimmung und Einnahmen wirkt das nicht.

## Finaltag im Stadion (3D)
Steht ein Endspiel deines Vereins an (Landespokal, Europapokal oder Auftaktpokal), zeigt die Spieltagsansicht unter **Verein › Stadion** den Pokal auf einem Podest zwischen Spielertunnel und Seitenlinie. Die Karte **Finaltag** oben rechts spielt das **Einlaufen** ab: Beide Mannschaften laufen links und rechts am Pokal vorbei und stellen sich vor der Haupttribüne auf. Bei der **Siegerehrung** steigen die Sieger auf eine Bühne vor der Haupttribüne, der Präsident übergibt dem Kapitän den Pokal, und der reckt ihn in die Luft.
Bis 1989 steht der Pokal auf einem Tisch mit weißem Tuch und die Bühne ist ein Holzpodest, bis 2005 gibt es eine Fernsehbühne mit Konfetti, ab 1996 Einlaufkinder, danach eine große Bühne mit Lichtwand, Konfettikanonen und Funken. Vor dem Spiel zeigt die Siegerehrung deinen Verein als Vorschau, nach dem Spiel den echten Sieger. Ohne Endspiel lässt sich der Finaltag als Vorschau einschalten. Rein zur Anzeige.

## Rivalitäten aus der Geschichte
Neben den **Derbygegnern** aus der Region (gleiche Stadt oder dieselbe Region, höchstens 160 km entfernt) entstehen Rivalitäten aus dem, was in deinem Spiel passiert. Jede Rivalität hat eine **Hitze** von 0 bis 100:

| Anlass | Hitze |
|---|---|
| Verlorenes Finale (Landespokal, Europapokal) | +38 |
| Publikumsliebling wechselt direkt zum Gegner | bis +36 (zum Rivalen mehr, Publikumsliebling halb so viel wie Identifikationsfigur) |
| Titelkampf (die beiden Ersten trennen höchstens drei Punkte) | +24 (verloren), +19 (gewonnen) |
| Gewonnenes Finale | +18 |
| Aufstiegsrennen (2. Liga und tiefer) | +16 |
| Du holst den Liebling eines anderen Vereins (mit Verdiensten dort) | +10 bis +16 |
| Pokal-Aus ab dem Viertelfinale | +8 |
| Niederlage mit vier Toren Unterschied | +7 |
| Sieg mit vier Toren Unterschied | +4 |

Je heißer eine Rivalität schon ist, desto weniger kommt dazu. **Stufen:** unter 40 Spannung, ab 40 **Rivalität**, ab 70 **Erzfeind**. Höchstens acht Rivalitäten werden gemerkt.

**Abkühlen:** Eine Saison ohne neuen Anlass kostet ein Viertel der Hitze und 3 Punkte. Unter 12 ist die Rivalität vergessen – außer sie war einmal ein Erzfeind: Dann bleibt ein Sockel von 20, ein großes Finale vergessen die Fans nie ganz.

## Was Rivalitäten bewirken
- **Fan-Stimmung:** Ab der Stufe Rivalität zählt ein Spiel wie ein Derby (Sieg/Niederlage ±8 Punkte auf den Zielwert, bei Rivalitäten 55–125 % davon nach Hitze).
- **Sicherheit:** Heimspiele gegen Rivalen gelten als Hochrisikospiel (Polizeigebühr, höheres Risiko von Ausschreitungen).
- **Spielerwechsel:** Ein **Erzfeind** gilt für Spieler als Erzrivale – in beide Richtungen. Vereinstreue Spieler wechseln nicht dorthin.
- Vor Spielen gegen Rivalen kann die Polizei vor Krawallen warnen (1980er/90er häufiger).

Alles unter **Verein › Fans › Rivalitäten**: Liste nach Hitze, Geschichte der Anlässe und der direkte Vergleich.

## Fanszene je Epoche
Die Kurve besteht aus Gruppen, die mit der Zeit kommen und gehen (Verein › Fans › Fanszene):

| Gruppe | Wann | Achtet auf |
|---|---|---|
| Fanclubs | immer, prägend bis Mitte der 80er | Ergebnisse, Tradition, Publikumslieblinge |
| Hooligans | ab 1977, Höhepunkt 1982–1992, ab 2010 nur noch ein Rest | Derbys und Rivalen |
| Ultras | Italien schon vor 1975, Südeuropa ab Mitte der 80er, Deutschland/Mitteleuropa ab Mitte der 90er, England erst ab 2012 und klein | günstige Stehplätze, Derbysiege, Treue – gegen Investoren, Namensrechte, teure Karten |
| Familien & Sitzplatz | ab 1990 | Sicherheit, Komfort, faire Preise |
| Online-Fans | ab 2005 | die letzten Ergebnisse – Hype und Krise |

Jede Gruppe hat einen Anteil an der Kurve und eine eigene Laune. Weicht die Laune der Szene von der Fan-Stimmung ab, zieht sie diese mit (höchstens ±6 Punkte auf den Zielwert). Hooligans und verärgerte Ultras erhöhen das Risiko von Ausschreitungen (bis × 1,8), ein großer Familienblock senkt es.

Beim Saisonwechsel wandern die Anteile Richtung Epoche: Neue Gruppen gründen sich (mit Nachricht), alte lösen sich auf. Seltene Ereignisse: **Choreo** der Ultras bei bester Laune (Stimmung +2), **Stimmungsboykott** bei schlechter Laune (−2), **Polizeiwarnung** vor unruhigen Hooligans, **Jubiläen** von Fanclubs.

## Publikumslieblinge und Identifikationsfiguren
Lange dabei zu sein reicht nicht – ein Liebling muss **Besonderes geleistet** haben.
- **Publikumsliebling:** mindestens sechs Spielzeiten am Stück und 150 Pflichtspiele für den Verein, dazu mindestens ein Verdienst: starker Notenschnitt (etwa die besten 15 % der Stammspieler), 60 Tore, 300 Einsätze, Kapitän oder ein großer Titel (Meisterschaft, Landespokal, Europapokal) mit dem Verein.
- **Identifikationsfigur:** dieselben Verdienste, acht Spielzeiten am Stück und sehr vereinstreu (Merkmal im Spielerprofil).
Etwa ein Spieler je Verein erfüllt das.

Im Kader heben sie die Fan-Stimmung: +1,5 je Identifikationsfigur, +0,75 je Publikumsliebling (höchstens +4,5 auf den Zielwert); bei Fanclubs und Ultras zusätzlich die Gruppenlaune.

Verlässt einer den Verein:
| Wohin | Fan-Stimmung sofort | Rivalität |
|---|---|---|
| zu einem Rivalen | −12 | heftig (Erzfeind möglich, Nachricht „Verrat!“) |
| zu einem anderen Verein im Land | −6 | Spannung mit dem neuen Verein |
| ins Ausland | −4 | – |
| vereinslos | −3 | – |
| Karriereende | +3 (Abschied) | – |
Für Publikumslieblinge gilt jeweils die Hälfte. Verliehene Spieler zählen nicht als Abgang.`,
  },
  {
    id: 'environment-events',
    category: 'environment',
    title: 'Zufallsereignisse',
    keywords: ['zufall', 'ereignis', 'entscheidung', 'heimweh', 'berater', 'disco', 'werbung', 'mentor', 'sturm', 'gönner', 'sponsor', 'shitstorm'],
    body: `## Selten und persönlich
Etwa **drei Ereignisse pro Saison** betreffen einzelne Spieler; den ganzen Verein trifft es nur ungefähr einmal in vier Spielzeiten (Sturmschaden, Gönner, Pleite des Trikotsponsors). Es gibt **keinen künstlichen Ausgleich**: Gute und schlechte Ereignisse werden unabhängig gewürfelt.

## Passend zur Epoche
Der Spieler, der eine Kneipe eröffnen will, gehört in die 1970er und 80er, der fordernde **Berater** in die Zeit nach 1995, der **Shitstorm** in die Ära der sozialen Medien. Wunderheiler verschwinden mit der modernen Sportmedizin.

## Entscheidungen
Viele Ereignisse fragen nach deiner Entscheidung (Nachrichten → Knöpfe unter dem Text), z. B. Heimweh, Disco-Eskapade, Werbeangebot, Berater-Forderung, öffentliche Kritik oder Wunderheiler. Sie wirken auf Moral, Zufriedenheit, Professionalität, Form, Sperren, Vorstandsvertrauen oder kosten Geld.
Wer eine Woche nicht reagiert, bekommt die vorsichtige **Standardwahl** – das Spiel bleibt nie stehen.

## Kleine Glücksmomente
Ein Routinier nimmt ein Talent unter seine Fittiche, ein junger Spieler zerreißt sich im Training, ein Spieler wird Vater: Solche Ereignisse geben Entwicklungs- oder Moralschübe ohne Entscheidung.

## Vereinsereignisse
Daneben gibt es seltene Ereignisse für den ganzen Verein, jeweils mit drei Jahren Sperrzeit:

| Ereignis | Wann | Entscheidung | Wirkung |
| --- | --- | --- | --- |
| Mäzen bietet Geld | bis 1998, häufiger bei Schulden | annehmen / ablehnen | 6–12 % eines Jahresumsatzes, aber Vorstandsvertrauen −6 |
| Derby-Warnung | häufiger 1980–1999 | Sicherheit verstärken / nichts tun | ohne Ordner zu 50 % Strafe, Fanstimmung −4 |
| Fanprotest | ab 2000, bei schlechter Stimmung | Gespräch / Preise −10 % / aussitzen | Stimmung +4 / +8 / −6 |
| Pressekampagne | ab 1984, nach 3 Niederlagen in Folge | Interview / schweigen | Vertrauen und Mediendruck ± |
| Flutlichtschaden | eher in alten Stadien | sofort / verschieben | Kosten oder Ärger |
| Grippewelle | November–Februar | – | 2–4 Spieler 4–9 Tage krank |
| Probetraining | jederzeit | Ausbildungsvertrag / absagen | 16-jähriges Talent mit unbekanntem Potenzial |
| Konjunktur | September | – | ±3 % eines Jahresumsatzes |
| WM-Euphorie | WM-Sommer (1978, 1982 …) zu 50 % | – | eine Saison 5–10 % mehr Zuschauer bei allen Vereinen |

## Häufigkeit und fester Zufall
In den **Einstellungen** wählst du „Ereignisse: wenige · normal · viele“ (Faktor 0,5 / 1 / 1,8). Gewürfelt wird mit einem festen Zufall aus Verein und Datum – Neuladen ändert nichts an den Ereignissen eines Tages.

## Regeln mit Vorlauf
Am 2. Januar kündigt der Verband an, welche Regeln, Wettbewerbe und Ligareformen ab der nächsten Saison gelten.`,
  },
  {
    id: 'youth-teams-recruit',
    category: 'youth',
    title: 'Volle Jugendmannschaften & Rekrutierung',
    keywords: ['jugendmannschaft', 'kader', 'breite', 'aussortiert', 'aufhören', 'rekrutierung', 'leichtathlet', 'handball', 'probetraining', 'sichtung', 'ereignis'],
    body: `## Volle Mannschaften
Dein Verein hat in jeder Altersklasse eine volle Mannschaft:

| Klasse | G | F | E | D | C | B | A |
|---|---|---|---|---|---|---|---|
| Spieler | 10 | 12 | 14 | 16 | 20 | 20 | 22 |

Den Kern bilden die **Akademie-Talente** (je nach Ausbaustufe 1–4 pro Jahr). Aufgefüllt wird mit **Breitensportlern**: rund 70 % haben unter 2 Sterne Potenzial, 22 % 2–2,75, 7 % 3–3,5 und nur 1 % mehr. Die meisten spielen aus Freude am Fußball – im Test schafften es über 15 Jahre nur etwa **13 %** der A-Jugend-Abgänger zu den Profis.

Zum **1. Juli** rücken alle auf. Danach:
- **Abgänge:** bis 11 Jahre 4 %, bis 15 Jahre 8 %, darüber 12 % pro Jahr – im schwächsten Drittel fast doppelt so oft, erkennbare Talente (≥ 3,5 Sterne laut Scouts) nur selten. Gründe: aufhören, Schule, Ausbildung, Umzug, andere Sportart, Nachbarverein.
- **Aussortieren:** Ist eine Mannschaft zu groß, gehen die Schwächsten (Stärke plus erkennbares Potenzial). Spieler mit Fördervertrag bleiben.
- **Auffüllen:** Lücken werden mit neuen Spielern auf den fehlenden Positionen geschlossen (je Mannschaft 1–2 Torhüter, sonst etwa 36 % Abwehr, 36 % Mittelfeld, 28 % Angriff).

KI-Vereine behalten schlanke Akademien – so bleiben Spielstände klein.

## Rekrutierungs-Ereignisse
Etwa **einmal pro Jahr** (Einstellung „Ereignisse“ wirkt mit) bietet sich eine besondere Chance – ein Leichtathlet aus der Leichtathletikabteilung, ein Handballtorwart, der lieber Fußball spielen will, ein Straßenfußballer vom Bolzplatz. Jedes Ereignis bringt eigene Stärken und Schwächen mit, passt zur Epoche und kommt höchstens alle acht Jahre wieder. Du entscheidest: **aufnehmen** oder **absagen** (manche kosten eine Ausbildungsentschädigung).

**Zufall:** Ein verdeckter Wurf entscheidet über die wahre Klasse – 8 % **Glücksgriff** (+0,75 Sterne), 17 % besser als gedacht (+0,25), 60 % wie erwartet, 15 % **Blender** (−0,75). Die Scouts sehen nur die übliche Sterne-Spanne.

## Alle Ereignisse
| Ereignis | Zeitraum | Alter | Positionen |
|---|---|---|---|
` + YOUTH_RECRUIT_EVENTS.map((e) => `| ${e.title} | ${e.from ?? 1975}–${e.to ?? 'heute'} | ${e.ages[0]}–${e.ages[1]} | ${[...new Set(e.positions)].join(', ')} |`).join('\n'),
  },
  {
    id: 'youth-gems-scouting',
    category: 'youth',
    title: 'Verborgene Juwelen & Talente anderer Vereine',
    keywords: ['juwel', 'verborgen', 'spätzünder', 'talent', 'abwerben', 'fördervertrag', 'ausbildungsentschädigung', 'scouting', 'jugend', 'heimat'],
    body: `## Verborgene Juwelen
- Etwa jedes 40. Talent eines Jahrgangs (und selten ein junger Profi) ist ein **verborgenes Juwel**: Lange wirkt es unauffällig, die Scouts sehen nur ein normales Potenzial.
- Mit **18 oder 19 Jahren platzt der Knoten**: Das Potenzial steigt um 7–13 Punkte, Profis bekommen zur Großen Saison-Bewertung zusätzlich einen Entwicklungsschub (Kennzeichen **Juwel**).
- Erst danach korrigieren die Scouts ihre Einschätzung. Wer einem unscheinbaren Talent Spielzeit und Geduld schenkt, wird manchmal belohnt – sicher erkennen kann ein Juwel niemand.

## Talente anderer Vereine
- Unter **Transfermarkt › Beobachtung** zeigen deine Scouts Talente aus fremden Akademien. Wie viele Akademien sie im Blick haben, hängt vom **Scouting-Personal** (und später vom Datenzentrum) ab; die Sichtungen wechseln monatlich.
- **Mindestalter** für einen Wechsel: bis 1990 16 Jahre, bis 2010 15, danach 14.
- Pro Talent und Saison hast du **einen Versuch**. Hürden:
  - **Blockade:** Vereine geben ihre zwei größten Talente nicht frei, wenn sie nicht deutlich kleiner sind als du. Ab 1990 binden sie Talente mit **Förderverträgen**.
  - **Wechselwille:** Ansehen beider Vereine, Qualität der Akademien, Anpassungsfähigkeit und Alter zählen; wer in eine andere Stadt müsste, bleibt lieber in der Heimat.
  - **Ausbildungsentschädigung:** abhängig vom geschätzten Potenzial, ab 2000 deutlich teurer; sie geht vom Transferbudget ab.

## Deine Talente schützen
- Größere Vereine versuchen zum Saisonwechsel, deine besten Talente (ab ca. 3,75 Sterne, bis 18 Jahre) abzuwerben – ab 2010 häufiger. Du erhältst dann eine Ausbildungsentschädigung.
- Ab 1990 schützt ein **Fördervertrag** (Jugend → Talent öffnen) für ein Jahr. Er kostet jährlich, je nach Potenzial.`,
  },
  {
    id: 'reserve-teams',
    category: 'youth',
    title: 'Zweite Mannschaften in der Ligapyramide',
    keywords: ['zweite mannschaft', 'amateure', 'u23', 'ii', 'reserve', 'regionalliga', '3. liga', 'oberliga', 'zwangsabstieg', 'aufstieg gesperrt', 'dfb-pokal', 'amateur-oberliga', 'nachrücker', 'pokalbindung', 'amateurliga', 'nachwuchsoberliga', 'ddr-liga', 'b-team', 'filial'],
    body: `## Zweite Mannschaften in der Ligapyramide
Die zweiten Mannschaften der großen Vereine – bis 2005 „Amateure“, danach „II“ – spielen im echten Ligasystem mit. Auch die KI-Vereine der 1. und 2. Liga haben eine (bis 2008 alle Vereine der 1. Liga und die meisten Zweitligisten, 2008–2014 Pflicht für alle, danach melden einige ab). Ihre Stärke kommt aus dem Nachwuchs des Stammvereins; deine eigene spielt mit der Elf, die ihr Trainer nach deinem Schwerpunkt aufstellt.

## Wo sie spielen dürfen
| Zeit | Höchste Liga für zweite Mannschaften |
|---|---|
| bis 1978 | Amateurliga (dritte Ebene) |
| 1978–1994 | Amateur-Oberliga (dritte Ebene) – die 2. Liga bleibt gesperrt |
| 1994–2008 | Regionalliga (dritte Ebene; 2000–2008 nur Nord und Süd) |
| ab 2008 | 3. Liga; je Regionalliga-Staffel höchstens sieben zweite Mannschaften |

Immer gilt: **nie in der 2. Liga**, **nie in derselben oder einer höheren Liga als die erste Mannschaft**. Wird eine zweite Mannschaft Meister und darf nicht aufsteigen, bekommt der Nächste den Platz (**Nachrücker**). Steigt die erste Mannschaft in die Liga der zweiten ab, muss die zweite eine Liga tiefer (**Zwangsabstieg**). Spielt die erste Mannschaft unterhalb der 2. Liga, darf die zweite höchstens in der Oberliga (Amateurliga) spielen; KI-Vereine unterhalb der dritten Ebene melden sie ab.

## Deine zweite Mannschaft
Spielt sie unterhalb der simulierten Ligen, tritt sie in der **höchsten Amateurliga deiner Region** an: Vereine aus dem Amateur-Pool, zweite Mannschaften der Region und Amateurvereine. Der **Meister steigt auf**, wenn die Ebene darüber erlaubt ist; die letzten drei steigen in die Verbandsliga ab (Meister dort kommt zurück). In einer simulierten Staffel (Regionalliga, 3. Liga) zählt deren Tabelle. Jugend › 2. Mannschaft zeigt Liga, Zonen und den Hinweis „Aufstieg gesperrt“. Neu angelegt beginnt sie in der höchsten Amateurliga; ältere Spielstände mit Ausbaustufe 2 („U23“) werden beim ersten Einordnen direkt in die unterste simulierte Staffel gesetzt, wenn es sie gibt. Die Ausbaustufe macht die Vertragsamateure stärker, die freie Plätze füllen. Ab 2008 stellt der Trainer höchstens **drei Spieler über 23** auf.

## Amateurligen: die KI-Amateure spielen mit
Unterhalb der simulierten Ligen laufen die **höchsten Amateurligen als echte Tabellen** – je Verbandsgruppe eine Staffel: Nord, Berlin (ab 1991 Nordost), Nordrhein, Westfalen, Südwest, Hessen, Baden-Württemberg, Bayern. Bis 1994 sind die Amateurligen/Oberligen selbst simuliert (dritte Ebene) – die Tabellen hier sind dann die Verbandsligen darunter (bis 1978 Landesligen); ab 1994 die Oberligen. Jede Staffel hat 18 Mannschaften: die zweiten Mannschaften der Gruppe (höchstens acht), die stärksten Amateurvereine und Ortsvereine. Gespielt wird sonntags (nicht im Juni/Juli) mit dem schlanken Ergebnis-Modell der Auslandsligen – es gibt nur die Tabelle, keine Einzelspiele. Deine zweite Mannschaft spielt in der Staffel ihrer Gruppe. Am Saisonende meldet die Fußball-Chronik die Meister; **Meister haben beim Aufstieg Vorrang** (bis 1994 in die Oberliga, danach in die Regionalliga). Eine zweite Mannschaft als Oberliga-Meister darf bis 1994 nie in die 2. Liga aufsteigen – an der Aufstiegsrunde nimmt der Bestplatzierte dahinter teil. Alle Tabellen: Wettbewerbe › Liga (Deutschland, Ebene unter den simulierten Ligen).

## Landespokal
Von 1974 bis 2007/08 konnten sich Amateurmannschaften über die Verbandspokale für den Landespokal qualifizieren – 1993 stand eine Amateurmannschaft sogar im Finale. Im Spiel bekommen je Saison bis zu drei zweite Mannschaften einen Amateurplatz: deine bei Platz 1–3 der höchsten Amateurliga bzw. ihrer Staffel, die KI nach dem Endplatz in Staffel oder Amateurliga. **Deine Amateure spielen mit ihrem echten Kader**: dieselbe Auswahl wie am Liga-Sonntag (Schwerpunkt, Positions-Trainees, Altersregel, A-Jugend hilft aus), fehlende Plätze und die Bank füllen Vertragsamateure. Spielen die Profis am selben Tag, sind ihre Startelf und Bank gesperrt. **Pokalbindung**: Wer in einer Saison für die Amateure im Pokal gespielt hat, darf in dieser Saison im Pokal nicht mehr für die Profis auflaufen – und umgekehrt (Spielannahme; die Spielordnung des Fußballbunds regelt den Einsatz in zweiten Mannschaften bei Pokalspielen eigens, § 12). Nach dem Spiel kommt eine Nachricht vom Trainer der Amateure mit Spielbericht. KI-Amateure spielen mit Vertragsamateuren. Seit 2008/09 sind zweite Mannschaften ausgeschlossen.

## DDR
Die zweiten Mannschaften der DDR-Oberligisten spielen bis 1976 in der DDR-Liga (ohne Aufstiegsrecht), 1976–1984 alle in der eigenen **Nachwuchsoberliga** (Tabelle unter Wettbewerbe › Liga › DDR), 1984–1990 wieder in der DDR-Liga ohne Aufstiegsrecht, ab 1990/91 gibt es keine mehr. Weil die DDR-Liga im Spiel nur eine Staffel mit zwölf Vereinen hat, spielen dort höchstens vier zweite Mannschaften (etwa der historische Anteil); steigt der Stammverein ab, muss die zweite weichen, eine abgestiegene zweite Mannschaft verschwindet in der Bezirksliga. Nach der Wiedervereinigung bekommen die Vereine aus dem Osten wie alle anderen ihre zweite Mannschaft im gesamtdeutschen System.

## Ausland
In den Weltdaten stehen B-Teams als eigene Vereine (Spanien, Portugal). Die Hintergrund-Welt hält sie an die Regeln des Landes: Spanien und Portugal höchstens 2. Liga, nie in oder über der Liga der ersten Mannschaft (gesperrter Aufsteiger → der Nächste; Abstieg der ersten Mannschaft → Zwangsabstieg in den Unterbau), im Landespokal Spanien bis 1989/90, Portugal nie. Englands Reserveteams spielen in eigenen Reserveligen, Italiens U23 (ab 2018, 3. Ebene) und Frankreichs Reserveteams (höchstens vierte Ebene) unterhalb der simulierten Ebenen – sie tauchen in der Hintergrund-Welt nicht auf. Ist dein Heimatland Spanien oder Portugal, gelten dieselben Regeln in deiner Pyramide.

## Vereinfachungen
Die Stammspieler-Regel für Profis (nicht, wer in mehr als der Hälfte der Profispiele eingesetzt wurde) ersetzt im Spiel die Regel „wer in der Profi-Startelf steht, spielt nicht mit“. Deine eigene zweite Mannschaft spielt in einem anderen Heimatland in einer Amateurliga ohne Pyramide.`,
  },
  {
    id: 'youth-invest',
    category: 'youth',
    title: 'Nachwuchs-Investitionen (Akademie)',
    keywords: ['akademie', 'nachwuchs', 'investition', 'jugendtrainer', 'internat', 'schule', 'scouting', 'zweite mannschaft', 'amateure', 'u23', 'nlz', 'leistungszentrum', 'ruf', 'durchlässigkeit', 'talentwettbewerb', 'jugendetat'],
    body: `## Worum es geht
Unter **Jugend → Akademie** entscheidest du, wie viel du in den Nachwuchs steckst – und worin. Die Wirkung kommt **verzögert**:
Eine Investition zahlt sich typischerweise erst nach **3–6 Jahren** aus. Wer kürzt, verliert schneller, als er aufgebaut hat.

## Die Bausteine
Jeder Baustein hat Stufen mit **Baukosten**, **Bauzeit** und **jährlichem Unterhalt** (Preise wachsen mit der Epoche). Neue Stufen werden erst in ihrer Zeit verfügbar; die Seite zeigt je Baustein nur die Stufen, die es schon gibt – kommt eine neue hinzu, erscheint sie dort.

| Baustein | Stufen | Wirkung |
|---|---|---|
| **Jugendtrainer** (Qualität × Anzahl) | Ehrenamt → Lizenztrainer → hauptamtlich → Fußballlehrer (ab 1985) → Ausbilder-Team (ab 2001) | stärkster Hebel der Ausbildung; volle Wirkung nur mit genug Trainern (7, ab 2001: 10) |
| **Plätze & Halle** | Rasenplatz → Flutlicht → Kunstrasen & Halle (ab 1985) → Campus (ab 1998) | Ausbildung, mehr Kinder je Jahrgang |
| **Internat** | Gastfamilien → Jugendhaus (ab 1988) → Internat im Campus (ab 2003) | auswärtige Talente kommen; etwas Ausbildung |
| **Schulkooperation** | Partnerschule (ab 1985) → Eliteschule des Fußballs (ab 2006) | Trainingszeit am Vormittag |
| **Sportwissenschaft** | Ernährung & Diagnostik (ab 1995) → Psychologie (ab 2004) → Analyse-Team (ab 2012) | kleine Ausbildungs-Vorteile |
| **Scouting-Netz** | lokal → regional → national (ab 1985) → international (ab 1996) | wie viele Talente du im Wettbewerb überhaupt kennst |
| **Zweite Mannschaft** | Amateure → U23 (ab 1994) | Spielpraxis für junge Profis bis 23; stärkere Vertragsamateure; Liga siehe Artikel „Zweite Mannschaften in der Ligapyramide“ |

Dazu kommt der **Jugendetat** je Saison (Fahrten, Turniere, Material, Sichtungstage): mehr Breite und etwas Qualität; über der Empfehlung flacht die Wirkung ab.

## Was die Akademie ausmacht
- **Ausbildung (0–100):** aus Trainern, Plätzen, Etat, Internat, Schule, Wissenschaft. Die *wirksame* Ausbildung folgt dem Ziel nur um **etwa 20 % pro Jahr** (Abbau ≈ 35 %). Sie steuert Lernrate der Talente (×0,8 bis ×1,65), wie reif sie mit 18/19 sind (bis +8 % Spielstärke), Zahl und Potenzial der Bambini und wie genau deine Scouts einschätzen.
- **Ruf (0–100):** Langzeitwert. Jedes Jahr ≈ 15 % Richtung Ausbildung, Vereinsgröße und **Erfolg eigener Absolventen** (wer spielt, wie gut).
- **Durchlässigkeit (0–100):** bekommen eigene Talente bis 23 Einsatzzeit bei den Profis? Eine zweite Mannschaft hilft ein wenig.

## Wettbewerb um Talente (1. Juli)
Jedes Jahr gibt es eine Handvoll herausragender **12- bis 16-Jähriger** (ab 1990 und 2002 mehr; ab 1996 auch aus dem Ausland). Sie wählen den Verein mit der größten **Anziehungskraft**: Ruf der Akademie, Ansehen des Vereins, Durchlässigkeit und Ausbildung – Heimatvereine haben einen Bonus, auswärtige Talente brauchen ein **Internat**. Du konkurrierst nur um Talente, die dein **Scouting-Netz** kennt. Die Nachricht „Talentwettbewerb“ zeigt Zu- und Absagen.

## Zweite Mannschaft & Potenzial
Junge Profis, die bei den Profis kaum spielen, verloren früher Jahr für Jahr Entfaltung (Potenzial). Mit **Amateuren** sammeln **Eigengewächse** (Spieler aus einer Jugendakademie) bis 23 gewichtete Minuten (40 %), mit einer **U23** mehr (55 %). Eingekaufte junge Profis profitieren davon nicht. Das hält sie im Rhythmus; echte Sprünge gibt es weiter nur mit Einsätzen bei den Profis.

**Deine zweite Mannschaft** (Jugend › 2. Mannschaft) spielt in der Ligapyramide mit – wo genau, regelt der Artikel „Zweite Mannschaften in der Ligapyramide“. Ihr Trainer stellt nach deinem **Schwerpunkt** auf: *Nachwuchs fördern* (U23 und Eigengewächse zuerst, Spielpraxis +15 %), *Ergebnisse* (die Stärksten, −5 %) oder *Rückkehrer aufbauen* (Profis ohne Einsätze, nach Verletzung oder im Formtief zuerst; über 23 gewinnen sie Form). Profis über 23 spielen nur mit, wenn du es erlaubst. Bei deinem Verein bekommt Spielpraxis nur, wer wirklich aufgestellt wird – dafür auch eingekaufte junge Profis. Unter **Positionen trainieren** legst du bis zu drei Spieler fest, die dort auf einer gewählten Position spielen und sich an sie gewöhnen. Wer in der Profi-Startelf steht, spielt nicht mit. Die KI-Vereine führen ihre zweite Mannschaft automatisch.

## Leistungszentrum-Pflicht
Nach dem EM-Aus 2000 wurde ein Leistungszentrum Lizenzbedingung: **ab 2001 für die 1. Liga, ab 2002 für die 2. Liga**. Mindestens: Fußballlehrer als Jugendtrainer, zwei Plätze mit Flutlicht, Gastfamilien, Partnerschule und 8 Jugendtrainer. Fehlt etwas, gibt es jedes Jahr eine **Geldstrafe** und der Ruf leidet. Ein Jahr vorher kommt eine Ankündigung. 2002 startet das **Talentförderprogramm** (Stützpunkte): Alle Scouting-Netze finden mehr Talente.

## Was kostet das?
Alle Preise sind Preisschilder in 1975-Basis und wachsen mit der Epoche. Ein üblicher Verein der 1. Liga gibt 1975 rund **100 Tsd. DM** im Jahr für den Nachwuchs aus, ein stark investierender 200–300 Tsd. – grob 3–6 % des Umsatzes. Ein volles Leistungszentrum der 2010er/2020er liegt bei mehreren Millionen bis über 20 Mio. €. Die Kosten erscheinen in der Bilanz unter **Nachwuchs**.

## KI-Vereine
KI-Vereine investieren vereinfacht einen Anteil ihres Umsatzes – Trainer mit **Jugend-Philosophie** deutlich mehr, Einkaufs-Trainer weniger – höchstens einen neuen Ausbau pro Jahr, und erfüllen die Leistungszentrum-Pflicht.`,
  },
  {
    id: 'facilities-overview',
    category: 'facilities',
    title: 'Vereinsgelände — Überblick',
    keywords: ['vereinsgelände', 'gelände', 'infrastruktur', 'ausbau', 'stufen', 'gebäude', 'überblick'],
    body: `## Das Vereinsgelände
Im Bereich **Gelände** (Symbol in der unteren Navigation) baust du deine Einrichtungen aus. Jede hat **5 Stufen**
und einen **konkreten, real wirkenden Effekt** in den Spiel-Engines.

| Einrichtung | Wirkung |
|---|---|
| Stadion | +Zuschauerkapazität → mehr Stadioneinnahmen |
| Trainingszentrum | schnellere Attribut-Entwicklung des ganzen Kaders |
| Jugendakademie | mehr & bessere Talente, schnellere Jugendentwicklung |
| Medizinische Abteilung | schnellere Fitness-Regeneration & kürzere Ausfälle |
| Fanshop / Merchandising | höherer Fanartikel-Erlös je Besucher |
| Catering / Würstchenbuden | Pro-Kopf-Erlös je Heimspiel; Betriebsform wählbar |

Das **Catering** wird über ein eigenes \`<Icon>\` (kein Emoji) dargestellt und hat eine wählbare **Betriebsform** (Eigenbetrieb/Umsatzbeteiligung/Verpachtung) — direkt an der Einrichtung oder im Bereich **Marketing**. Details siehe *Catering & Betriebsformen*.

## Monatliche Gebäude-Fixkosten
Jede **gebaute Einrichtung** verursacht laufende Fixkosten (Unterhalt), die je Einrichtung auf der Karte ausgewiesen und im **Monatsabschluss** gebucht werden: \`Basis × Stufen-Multiplikator (1 · 1,4 · 1,9 · 2,5 · 3,2)\`, era-skaliert. Stadion ist ausgenommen (im Stadionunterhalt), Catering ist Sonderfall je Betriebsform. Zukunfts-Einrichtungen zählen erst ab Stufe ≥ 2. Details: *Ausgaben & Formeln*.

## Ausbau & Kosten
- Der Ausbau wird **sofort vom Vereinskonto** abgebucht (ära-gerechte Währung, Größenordnung steigt mit dem Spieljahr) und ist nur bei
  **ausreichendem Kontostand** möglich.
- Jede Karte zeigt die **aktuelle Stufe**, den **aktuellen Effekt**, den **Effekt nach dem Ausbau** und die **Kosten**.
- Nach Abschluss erhältst du eine Vorstands-Nachricht mit neuem Effekt und Kontostand.

Die Ausbaukosten steigen überproportional mit der Zielstufe:
\`Kosten(Zielstufe) = Basiskosten × Faktor × Wirtschaftsskala des Jahres  (auf 5.000 gerundet)\`
mit den Faktoren **Stufe 2 = ×1,0**, **Stufe 3 = ×2,1**, **Stufe 4 = ×3,6**, **Stufe 5 = ×5,4**. Die Basiskosten sind Preise von 1975; später steigen sie mit der Inflation des Fußballs.
Das **Stadion** ist die Ausnahme: Es wird als Bauprojekt mit Bauzeit und wahlweise per Kredit ausgebaut (siehe *Stadionbau, Kredite, Namensrechte, Investoren und Überschuldung*).

## Startausstattung
Größere Vereine (höhere Reputation) starten mit besserer Infrastruktur (Stufen 1–3). Auch die KI-Vereine besitzen
Infrastruktur-Stufen; ihre Stadion- und Akademie-Effekte wirken ebenfalls (z. B. auf ihren Nachwuchs).

Details zu Kosten und Effekten je Einrichtung: siehe *Einrichtungen im Detail*.`,
  },
  {
    id: 'facilities-details',
    category: 'facilities',
    title: 'Einrichtungen im Detail (Kosten & Effekte)',
    keywords: ['stadion', 'trainingszentrum', 'medizin', 'fanshop', 'merchandising', 'kosten', 'kapazität', 'effekte', 'dm'],
    body: `Alle Kosten in **DM von 1975** (später × Wirtschaftsskala), auf 5.000 gerundet. Stufe 1 ist die Grundausstattung (kostenlos).

## Stadion — Basiskosten 450.000 DM
Jede Stufe über 1 erhöht die **Kapazität um 6.000 Plätze**. Mehr Kapazität → höhere Zuschauerzahl und damit
**mehr Stadion- und Fanartikel-Einnahmen** pro Heimspiel (wirkt direkt in den Finanzen und in der Saisonprognose).

| Zielstufe | 2 | 3 | 4 | 5 |
|---|---|---|---|---|
| Kosten | 450.000 | 945.000 | 1.620.000 | 2.430.000 |
| Kapazität ggü. Stufe 1 | +6.000 | +12.000 | +18.000 | +24.000 |

## Trainingszentrum — Basiskosten 100.000 DM
Setzt die **Anlagenqualität** (facilitiesQuality), die das Training direkt multipliziert — höhere Qualität = schnelleres
Attribut-Wachstum des gesamten Profikaders.

| Zielstufe | 2 | 3 | 4 | 5 |
|---|---|---|---|---|
| Kosten | 100.000 | 210.000 | 360.000 | 540.000 |
| Anlagenqualität (Stufe 1→5) | 68 | 78 | 88 | 96 |

(Stufe 1 = Qualität 55.)

## Jugendakademie — Basiskosten 80.000 DM
Steuert **Anzahl** und **Qualität** neuer Talente sowie die **Lernrate** der Jugendentwicklung (Details im Bereich *Jugendsystem*).

| Zielstufe | 2 | 3 | 4 | 5 |
|---|---|---|---|---|
| Kosten | 80.000 | 170.000 | 290.000 | 430.000 |
| Talente/Jahr | 2 | 2 | 3 | 4 |
| Qualitäts-Bonus | +3 | +6 | +9 | +13 |
| Lernrate × | 1,0 | 1,15 | 1,3 | 1,5 |

(Stufe 1 = 1 Talent/Jahr, Bonus 0, Lernrate ×0,85.)

## Medizinische Abteilung — Basiskosten 60.000 DM
Beschleunigt die **Fitness-Regeneration** deiner Spieler und **verkürzt Ausfallzeiten** nach Verletzungen (wirkt täglich
auf den Profikader).

| Zielstufe | 2 | 3 | 4 | 5 |
|---|---|---|---|---|
| Kosten | 60.000 | 125.000 | 215.000 | 325.000 |
| Regeneration/Tag | +1 | +2 | +3 | +5 |
| Reha-Verkürzung/Tag | – | −1 Tag | −1 Tag | −2 Tage |

(Stufe 1 = kein Bonus.) „Regeneration/Tag" sind zusätzliche Fitnesspunkte pro Tag, „Reha-Verkürzung" reduziert die
verbleibenden Verletzungstage zusätzlich.

## Fanshop / Merchandising — Basiskosten 55.000 DM
Multipliziert den **Fanartikel-Erlös pro Besucher** (wirkt bei jedem Heimspiel in den Finanzen).

| Zielstufe | 2 | 3 | 4 | 5 |
|---|---|---|---|---|
| Kosten | 55.000 | 115.000 | 200.000 | 295.000 |
| Erlös-Multiplikator | ×1,15 | ×1,3 | ×1,5 | ×1,75 |

(Stufe 1 = ×1,0. Grund-Erlös 1975 ≈ 0,25–0,35 DM je Besucher, abhängig von der Reputation; wächst mit der Vermarktung.)

## Catering / Würstchenbuden — Basiskosten 60.000 DM
Steigert den **Pro-Kopf-Erlös je Heimspiel**. Die Betriebsform bestimmt Erlös und Fixkosten (vollständige Tabellen: *Catering & Betriebsformen*).

| Zielstufe | 2 | 3 | 4 | 5 |
|---|---|---|---|---|
| Kosten | 60.000 | 125.000 | 215.000 | 325.000 |
| Netto/Besucher (Eigenbetrieb) | 0,85 | 1,10 | 1,35 | 1,60 |

(Stufe 1 = 0,60 DM/Besucher im Eigenbetrieb.)

## Monatliche Fixkosten je Einrichtung
Basis-Unterhalt/Monat (1975-DM, Stufe-1-Basis), skaliert mit \`1 · 1,4 · 1,9 · 2,5 · 3,2\` je Stufe:
Trainingszentrum 1.400 · Medizin 875 · Fanshop 700 · Reha-Zentrum 1.050 (Jugendakademie und NLZ: Kosten über **Jugend → Akademie**) · Leistungszentrum 1.575 · Datenanalyse 1.225. Stadion ausgenommen; Catering je Betriebsform.`,
  },
  {
    id: 'facilities-future',
    category: 'facilities',
    title: 'Zukünftige Einrichtungen (Epochen)',
    keywords: ['zukunft', 'reha-zentrum', 'nlz', 'leistungszentrum', 'datenanalyse', 'epoche', 'freischalten', 'ausgegraut'],
    body: `## Epochen-Einrichtungen
Neben den fünf Grund-Einrichtungen schalten sich im Laufe der Jahrzehnte **vier weitere** Einrichtungen frei.
Mit der Checkbox **„Zukunft anzeigen"** siehst du sie schon vorab **ausgegraut** samt Freischaltjahr.

| Einrichtung | ab | Basiskosten | Wirkung |
|---|---|---|---|
| Reha-Zentrum | 1990 | 75.000 | verkürzt Ausfallzeiten & steigert die Regeneration zusätzlich |
| Nachwuchsleistungszentrum (NLZ) | 1998 | 115.000 | beschleunigt die Jugendentwicklung (Wachstums-Bonus) |
| Leistungszentrum | 2003 | 100.000 | hebt die Anlagenqualität → schnellere Kaderentwicklung |
| Datenanalyse-Zentrum | 2013 | 90.000 | präzisiert das Scouting im Nachwuchs (Genauigkeit) |

## Wirkung im Spiel (real)
- **Reha-Zentrum**: addiert zu Medizin & Reha-Personal — kürzere Verletzungsausfälle und mehr tägliche Regeneration.
- **NLZ**: erhöht den Wachstums-Bonus in der wöchentlichen Jugendentwicklung (\`developYouthWeekly\`).
- **Leistungszentrum**: fließt in die **Anlagenqualität** (facilitiesQuality) ein — wie das Trainingszentrum, aber
  additiv on top — und beschleunigt so die Attribut-Entwicklung des Profikaders.
- **Datenanalyse-Zentrum**: erhöht die Scouting-Genauigkeit im Nachwuchs, zusätzlich zum Scouting-Personal.

Alle vier Einrichtungen haben — wie die Grund-Einrichtungen — **5 Stufen** und werden erst ab ihrem Freischaltjahr
ausbaubar.`,
  },
  {
    id: 'facilities-surroundings',
    category: 'facilities',
    title: 'Stadionumfeld: Anreise, Handel, Fans, Medien',
    keywords: ['umfeld', 'stadionumfeld', 'parkplatz', 'parkhaus', 'öpnv', 'kombiticket', 'bahnhof', 'anreise', 'chaos', 'vereinsheim', 'megastore', 'onlineshop', 'museum', 'führung', 'ordnungsdienst', 'fanprojekt', 'familienblock', 'fan-zone', 'choreo', 'hospitality', 'vip', 'business', 'presse', 'tv', 'flutlicht', 'lux', 'lizenz', 'grundstück', 'fläche', 'genehmigung', 'anwohner', 'protest', 'polizei', 'strafe', 'ausschreitungen', 'sanierung', 'abriss'],
    body: `## Das Umfeld rund ums Stadion
Unter **Verein → Vereinsgelände** steuerst du neben Training, Jugend und Medizin auch das **Umfeld**: wie die Fans anreisen, was sie rund ums Spiel kaufen, wie sicher es ist und wie Presse, Fernsehen und Sponsoren arbeiten. Rechts wählst du **Lage & Wirkung** (Kennzahlen) oder die **Bauliste**; ein Klick auf ein Gebäude in der Zeichnung öffnet die Details.

## Lage und Fläche
Jeder Verein hat eine feste **Lage**: **Innenstadt** (viele kommen zu Fuß, gute Bahn, aber nur ~12 Parzellen und empfindliche Nachbarn), **Stadtteil** (~18 Parzellen) oder **Stadtrand** (~26 Parzellen, billiges Land, fast alle kommen mit dem Auto). Trainingsplätze, Gebäude und Umfeld teilen sich die Fläche. Ist sie voll, kaufst du ein **Nachbargrundstück** dazu (2 bis 4 Parzellen; Brachland billig, Kleingärten, Wohnhäuser und Gewerbe deutlich teurer – in der Innenstadt gibt es nur wenige und fast nur bebaute, am Stadtrand viele und meist Brachland) oder **reißt** etwas ab. Alle kaufbaren Grundstücke siehst du von Anfang an in der Zeichnung; gekauftes Land ist Bauland, auf dem du je nach Größe bauen kannst (siehe *Das Vereinsgelände*). Fehlt Platz für einen Bau, zeigt das Fenster des Bauplatzes die günstigsten Grundstücke gleich mit Kauf-Knopf.

## Bauen: Kosten und Bauzeit
Ein Bau beginnt sofort: Die Kosten werden beim Auftrag gebucht, danach läuft nur noch die **Bauzeit**. Eine Baugenehmigung brauchst du nicht. Höchstens zwei Vorhaben laufen gleichzeitig.

## Anbindung & Anreise
| Teil | Stufen | Wirkung |
|---|---|---|
| Parkplätze | Schotter → Asphalt → Parkhaus (ab 1985) → Leitsystem (ab 2000) | Parkgebühr je Pkw, mehr Anreisekapazität; das Parkhaus braucht weniger Fläche |
| ÖPNV | Shuttlebusse → Sonderzüge (Verhandlung) → **Kombiticket** (ab 1993, Vorbild Freiburg 1993/94) → eigener Stadion-Bahnhof (ab 2000) | mehr Kapazität, Auslastung +1 bis +5 %; Kosten je Spiel bzw. je Zuschauer |

Ab Stufe 2 verhandelst du mit der **Stadt**: Sie zahlt mit, entscheidet aber nach sechs bis zehn Wochen selbst (besser mit hohem Ansehen, schlechter nach Ausschreitungen). Liegt die Nachfrage über der Kapazität (Autos, Bus & Bahn, Wildparken), gibt es **Anreise-Chaos**: Fans verpassen Buden und Shop (entgangener Umsatz), die Stimmung sinkt, dauerhaft zu kleine Kapazität kostet Auslastung.

## Gastronomie & Handel
Buden und Fanshop baust du wie bisher aus (Betriebsform des Caterings unter Marketing). Dazu: **Vereinsheim** (Pacht jeden Monat, etwas Stimmung), **Megastore** (ab 1990 als City-Filiale, ab 1995 am Stadion; braucht Fanshop Stufe 3), **Versand & Onlineshop** (Katalog ab 1985, Onlineshop ab 1998, international ab 2010 – je bekannter der Verein, desto mehr), **Vereinsmuseum** (ab 2004, Vorbild Museum von Hamburg Blau) und **Stadionführungen** (ab 1998). Handelserlöse laufen mit der **Marke** und litten 1997–1999 unter der Fanartikel-Flaute (-30 %).

## Fanbereich & Sicherheit
Jedes Heimspiel kann **Ausschreitungen** bringen: Grundrisiko 4 % (bis 1979), **12 % in der Hooligan-Zeit 1980–1992**, 6 % ab 1993, 9 % in der Pyro-Zeit 2005–2014, danach 8 %; **Derbys ×2,2**, schlechte Stimmung ×1,3. Folge: **Verbandsstrafe**, in den 80ern bleiben Familien weg, die Stimmung leidet. Dagegen helfen **Ordnungsdienst** (bis −65 %, kostet je Zuschauer), **Fanprojekt** (ab 1981 – erstes deutsches Fanprojekt in Bremen; wirkt nach etwa einem Jahr voll; ab 1993 tragen Stadt, Land und Fußballbund nach dem NKSS den Großteil), **Familienblock** (ab 1990: mehr Zuschauer, weniger Krawall, aber Rabatte; zur Ultra-Zeit murrt die Kurve), **Fanräume & Choreo-Lager** (ab 1998, Stimmung) und die **Fan-Zone** (ab 2006, Erlös vor dem Spiel, laut).
Ab **2015** stellen manche Länder **Polizeikosten** für Hochrisikospiele (Derbys) in Rechnung (Bremen, erster Bescheid ~425.000 € für Bremen – Hamburg Blau), ab **2025** häufiger (Urteil des Bundesverfassungsgerichts). Ein guter Ordnungsdienst senkt die Rechnung.

## Hospitality & Medien
**Hospitality** (VIP-Zelt ab 1985, Business-Club ab 1995, Premium ab 2005) liefert Räume, Küche und Service für die Business-Seats und Logen im Stadion: +6/15/25 % Nachfrage und halb so viel mehr Preisbereitschaft. Eigene Plätze hat das Modul nicht mehr – ohne Business-Seats oder Logen im Stadion bringt es nichts. **Presse & TV** (Pressezentrum ab 1988, TV-Compound ab 1992, Medienzentrum ab 2008) und **Flutlicht** (300 lx bis LED 1.600 lx) stärken die nationale Marke bzw. erlauben Abendspiele.
**Lizenzauflagen** (1. und 2. Liga) prüft der Verband zu jedem Saisonstart: Flutlicht in der 1. Liga ab 1988 TV-tauglich, ab 2000 1.200 lx, ab 2008 1.400 lx, **ab 2019 1.600 lx** (Ligaverband; 2. Liga je eine Stufe weniger), Presse ab 1992 ein TV-Compound. Fehlt etwas, gibt es eine Geldstrafe, die bei Wiederholung steigt, und der Vorstand verliert Vertrauen.

## Zustand und Modernisierung
Alles nutzt sich ab. Der **Zustand** bestimmt die Wirkung (100 % → voll, 0 % → 60 %). Nach der **Lebensdauer** (z. B. Onlineshop 10, Flutlicht 25 Jahre) gilt eine Anlage als **veraltet**: Sie wirkt schwächer und verfällt doppelt so schnell. **Sanieren** stellt den Zustand her und modernisiert.

## Was es kostet (Größenordnung)
Preise sind 1975-Basis und wachsen mit dem Stadiongeschäft (bis 2025 etwa ×27). Ein Schotterparkplatz kostet 1975 rund 40.000 DM, ein Parkhaus 1985 etwa 2,5 Mio. DM, Premium-Hospitality 2025 rund 16 Mio. €. 1975 ist das Umfeld ein Nebengeschäft (einige zehntausend DM im Jahr); ein voll ausgebautes Umfeld eines Spitzenclubs bringt 2025 netto über 10 Mio. € im Jahr.

## KI-Vereine
Die anderen Vereine ziehen vereinfacht mit: Zum Saisonstart bauen sie je nach Ruf und freiem Geld höchstens zwei Stufen aus, sanieren Verfallenes und erfüllen Lizenzauflagen sofort.`,
  },
  // ---------------------------------------------------------------------------
  // MITARBEITER (Personal)
  // ---------------------------------------------------------------------------
  {
    id: 'staff-overview',
    category: 'staff',
    title: 'Mitarbeiter — Überblick',
    keywords: ['mitarbeiter', 'personal', 'staff', 'anstellen', 'entlassen', 'gehalt', 'stellen', 'epoche', 'kostenklasse'],
    body: `## Mitarbeiterstab
Mitarbeiter sind Personen wie Spieler: mit Fähigkeiten, einer Eignung für jede Stelle und einer Laufbahn (siehe „Mitarbeiter als Personen“). Das **Trainerteam** besetzt du unter **Training › Trainerteam**, alle übrigen Stellen – sportliche Leitung, Medizin & Reha, Scouting & Analyse, Medien & Marketing, Verwaltung – unter **Verein › Mitarbeiter**. Beide Seiten greifen auf denselben Arbeitsmarkt zu.

## Epochen
Jede Stelle gibt es erst ab ihrem **Freischaltjahr** – passend zur Professionalisierung des Fußballs. Die Stellen kommen in sechs Wellen: **1975** (Grundstab), **1983** (beginnende Professionalisierung), **1993** (Kommerzialisierung), **2003** (moderne Strukturen), **2013** (Datenzeitalter), **2021** (KI & Nachhaltigkeit). Der Stellenplan nennt unter jedem Bereich, was als Nächstes kommt.

## Kosten
Jede Stelle hat eine **Kostenklasse K1–K5** mit einem Grundgehalt (Basisjahr 1975):

| Klasse | K1 | K2 | K3 | K4 | K5 |
|---|---|---|---|---|---|
| Gehalt/Monat (Basis) | 400 | 800 | 1.700 | 3.500 | 8.000 |

Was eine Person tatsächlich verdient, hängt von ihrer Eignung für die Stelle ab (gute Leute verlangen ein Mehrfaches). Trainer und sportliche Leitung verdienen über die Jahrzehnte fast so viel mehr wie der Fußball insgesamt, Fachpersonal deutlich weniger, Verwaltung und Medien etwa wie gute Angestellte. Die Summe aller Monatsgehälter wird **monatlich** (am 1.) unter **„Betreuerstab“** gebucht.`,
  },
  {
    id: 'staff-effects',
    category: 'staff',
    title: 'Mitarbeiter — Effekte & Obergrenzen',
    keywords: ['effekt', 'gedeckelt', 'cap', 'verletzung', 'reha', 'regeneration', 'scouting', 'reichweite', 'sieg-bonus'],
    body: `## Stab und Spielstärke
Jede Stelle bringt für sich nur wenig, zusammen aber spürbar Leistung auf den Platz: Co-Trainer, Torwart-, Athletik- und Konditionstrainer, Ärzte und Physios, Analysten, sportliche Leitung und die guten Geister wie Zeug- und Platzwart. Gezählt werden nur Stellen, die es in der Epoche schon gibt, bewertet nach der Eignung der Person für ihre Stelle und ihrem Methodenstand. Ganz ohne Stab verliert deine Mannschaft bis zu **4 % Spielstärke** (1975 etwa die Hälfte, damals gab es kaum Fachpersonal), ein **Spitzenstab** (alle Stellen mit Spitzenkräften, Stärke ab etwa 88) bringt stufenlos bis **+2 %** – auch das 1975 halb so viel, ab 2010 voll. Dieselbe Formel gilt für alle anderen Vereine (siehe „Stäbe der anderen Vereine“). Die Zeile „Spielstärke“ unter Verein › Mitarbeiter zeigt den aktuellen Wert.

## Gehälter
Trainer und sportliche Leitung verdienen über die Jahrzehnte fast so viel mehr wie der Fußball insgesamt; Fachpersonal (Medizin, Analyse) deutlich weniger, Verwaltung und Medien etwa wie gute Angestellte.

## Effekte sind real & GEDECKELT
Mehrere Rollen derselben Wirkung **addieren** sich, aber nur bis zu einer festen Obergrenze. Es gibt bewusst
**KEINEN direkten Sieg-Bonus** — Personal verbessert die Rahmenbedingungen, nicht das Ergebnis per Knopfdruck.

| Wirkung | Obergrenze | Wirkt im Spiel |
|---|---|---|
| Verletzungsrisiko | −20 % | vorbereitet* |
| Ausfallzeit / Reha | −25 % | **real** (kürzere Ausfälle) |
| zusätzl. Regeneration | +3 Fitness/Tag | **real** (tägliche Fitness) |
| Scouting-Genauigkeit | +15 % | **real** (präzisere Talentbewertung) |
| Reichweite / Fanbindung | +20 % | Nebenerträge / atmosphärisch |

Die Ansicht „Wirkung“ unter Verein › Mitarbeiter zeigt jederzeit den aktuellen Wert und die jeweilige Obergrenze. Je besser jemand für seine Stelle geeignet ist, desto mehr trägt er bei.

## So wirken die Effekte konkret
- **Reha-Verkürzung & Regeneration**: fließen täglich in \`App.processDay\` ein — zusammen mit der Medizinischen
  Abteilung und dem Reha-Zentrum verkürzen sie Ausfälle und heben die Fitness schneller.
- **Scouting-Genauigkeit**: verengt im Nachwuchs die Potenzial-Einschätzung schneller (\`developYouthWeekly\`),
  zusammen mit dem Datenanalyse-Zentrum.
- **Reichweite**: erzeugt keine direkten Punkte, sondern speist kleine Marketing-Nebenerträge.

(*) Die Verletzungs-Reduktion senkt das Risiko von Spiel- und Trainingsverletzungen deiner Spieler. Im Spiel
verletzen sich im Schnitt etwa **0,3 Spieler je Mannschaft und Spiel** (rund neun Verletzungen pro Verein und
Saison, meist Prellungen und Zerrungen von wenigen Tagen, jede zehnte schwer mit 40–90 Tagen Pause). Anfällige,
müde und überlastete Spieler trifft es häufiger.`,
  },
  // ---------------------------------------------------------------------------
  // MARKETING
  // ---------------------------------------------------------------------------
  {
    id: 'core-kits',
    category: 'core',
    title: 'Trikots & Wappen',
    keywords: ['trikot', 'trikots', 'baukasten', 'trikotvorstellung', 'ausweichtrikot', 'ausrüster', 'torwarttrikot', 'rückennummer', '3d', 'heimtrikot', 'auswärtstrikot', 'wappen', 'editor', 'vereins-editor', 'muster', 'schnitt', 'polokragen', 'v-ausschnitt', 'rundhals', 'vorlage', 'design', 'kosmetisch'],
    body: `## Trikots aus dem Trikot-Studio
Jeder Verein trägt ein Heim- und ein Auswärtstrikot mit Licht, Falten und Stoff. Auf der Brust sitzt immer das **Wappen des Vereins**. Die Trikots sind rein kosmetisch – sie wirken nicht auf Spiele, Finanzen oder Sponsoren.

## Selbst gestalten
Öffne unter **Verein › Verein** im **Vereinsausweis** **Trikots & Wappen gestalten**. Oben wählst du den Verein, rechts die Reiter **Wappen**, **Heimtrikot** und **Auswärtstrikot**:
- **Schnitt:** Rundhals, V-Ausschnitt oder Polokragen.
- **Epoche und Muster der Epoche:** Wähle die Epoche des Trikots (1970er bis 2030er). Darunter stehen die 50 Muster dieser Epoche als Bilder zum Anklicken (beim Torwart die 10 Torwartmuster). Nimmst du den Haken bei **Nur Muster der Epoche anzeigen** heraus, erscheinen auch die Muster aller anderen Epochen, nach Epoche getrennt.
- **Muster:** 50 Muster von Einfarbig, Streifen und Ringel über Schärpe, Brustring, Seitenbahnen und Trikolore bis Waben, Marmor, Tarnmuster und Pixel. Jedes Muster taucht bei den erzeugten Trikots erst in seiner Zeit auf (Pixel und Tarnmuster erst ab 2010).
- **Farben:** Grundfarbe, Musterfarbe, Akzent (Paspel, Verlauf, Linien), Kragen, Bündchen und Ärmel.
- **Schalter:** Ärmel in eigener Farbe, Muster nur auf dem Rumpf, Muster spiegeln, Ärmel getauscht (bei Zweigeteilt/Geviertelt).
- **Regler:** Anzahl, Breite, Winkel, Versatz/Höhe und Welle – angezeigt werden nur die Regler, die beim gewählten Muster etwas bewirken.
- **Zufällig** würfelt ein Trikot, **Zurücksetzen** holt das automatische Trikot zurück. Statt eines Designs kannst du auch ein **eigenes Bild** hochladen.

**Speichern** übernimmt Wappen und Trikots spielweit: über alle Spielstände hinweg und auch für neue Spiele.

## Automatische Trikots
Vereine ohne eigenes Trikot bekommen es aus ihren **Vereinsfarben** – fest für jeden Verein, passend zur Epoche: in den 70ern Polokragen und Rundhals mit klassischen Mustern, ab den 80ern auch V-Ausschnitt, Nadelstreifen und Schulterkeile, ab den 90ern auch kühnere Muster. Alle drei bis vier Jahre gibt es neue Trikots; das klassische Muster eines Vereins bleibt meist erhalten. Das Auswärtstrikot ist hell oder dunkel, damit es sich klar vom Heimtrikot abhebt.

## Datensatz-Editor
Im Datensatz-Editor (Vereine › Trikots) gestaltest du die Trikots jedes Vereins mit derselben Steuerung. Sie gelten für neue Spiele mit diesem Datensatz.

## Trikot-Baukasten je Jahrzehnt
Unter **Verein › Trikots** siehst du die Ausrüstung deines Vereins als ganzes Set: links groß das Trikot, rechts daneben Hose und Stutzen im Schnitt der Epoche, mit passendem Muster (zum Beispiel Seitenbahnen, durchgehender Druck oder Ringel an den Stutzen): Heim, Auswärts, Ausweich (ab 1993) und Torwart. Zu jedem Trikot gehört, was seine Epoche ausmacht:
| Epoche | Passform | Stoff | Rückennummer |
|---|---|---|---|
| 1970er | eng, kurze Hosen | Baumwolle | schlichte Blockziffern |
| 1980er | eng, sehr kurze Hosen | glänzender Kunststoff mit Schattenmuster | Ziffern mit Kontur |
| 1990er | weit, lange Hosen | Polyester | breite Ziffern, ab 1994 mit Namen |
| 2000er | normal, knielang | Netzstoff | schmale Ziffern mit Kontur |
| 2010er | schmal geschnitten | gestrickter Kunststoff | schmale Ligaschrift |
| 2020er | eng anliegend | Strick mit Luftzonen | schmale Ligaschrift |
| 2030er | nahtlos gestrickt | gelaserte Luftzonen, technische Raster | schmale Ligaschrift |
Jede Epoche hat ihre eigenen **Trikotschnitte** (Kragen, Ärmel, Stoffstruktur, Vorder- und Rückseite) und **50 Feldmuster sowie 10 Torwartmuster**, die zu ihrer Zeit passen. Der **Torwart** trägt ein eigenes Muster mit langen Ärmeln und bekommt jede Saison ein neues Trikot.
Dazu kommt ein **Ausrüster** (erfundene Firmen mit eigenem Zeichen), der alle vier bis sechs Jahre wechselt und eine typische Zierde mitbringt: Paspeln in den 70ern, Bänder über den Schultern in den 80ern und 90ern, Einsätze an den Seiten ab den 2000ern. Hose und Stutzen passen zum Trikot, der Torwart trägt eine Farbe der Epoche, die sich von beiden Vereinsfarben abhebt. Unter **Im Lauf der Zeit** schaust du dir die Trikots früherer Jahrzehnte an. Der Brustsponsor ist dein aktueller Trikotsponsor. Alles ist rein kosmetisch.

## Neue Trikots zum Saisonstart
Jedes Jahr Anfang Juli stellt dein **Ausrüster** (der Ausrüster-Partner aus dem Sponsoring, sonst der Ausrüster der Epoche) neue Trikots vor: Heim, Auswärts und ab 1993 ein **Ausweichtrikot**, oft in einer Sonderfarbe wie Gold, Silber oder Schwarz. Die **Vereinsfarben gewinnen**: Das Heimtrikot trägt immer die Grundfarbe deines Vereins, meist mit dem traditionellen Muster.
Die Trikots werden in einem Fenster einzeln enthüllt. Darunter zeigt ein Balken, wie sie bei den Fans ankommen, mit einem kurzen Urteil. Gut kommen klare Vereinsfarben, das traditionelle Muster und edle Sonderfarben an, schlecht laute Grafiken auf dem Heimtrikot, zu viel Ähnlichkeit mit dem Vorjahr und billiger Stoff. Je nach Urteil steigt oder sinkt die Fanstimmung um bis zu 3 Punkte. Hast du im Vereins-Editor eigene Trikots gestaltet, bleibt es bei deinen.

## Trikots der nächsten Saison selbst gestalten
Ab Januar fragt dein Ausrüster im Postfach, wer die Trikots der nächsten Saison entwirft. **Selbst gestalten** öffnet unter **Verein › Trikots** den Knopf „Trikots … gestalten“ mit dem Trikot-Editor (Muster der Epoche, Farben, Kragen); Abgabe ist bis Ende März (am 21. März erinnert der Ausrüster), was du bis dahin nicht gestaltest, entwirft der Ausrüster ohne Aufpreis. **Dem Ausrüster überlassen** kostet eine kleine Entwurfsgebühr, die mit der Zeit mitwächst. Antwortest du nicht, entscheidet nach zehn Tagen der Ausrüster.

## Trikotwünsche der Fans
Mit der Frage nach den neuen Trikots (ab Januar) schreibt der **Fanbeauftragte**, was sich die Kurve wünscht. Meist ist es Vertrautes: Tradition auf dem Heimtrikot, ein schlichtes Heimtrikot ohne laute Grafik oder die Vereinsfarbe auch auswärts. Manchmal wünschen sich die Fans etwas **Besonderes**: ein Auswärts- oder Ausweichtrikot in einer Farbe, die der Verein sonst nicht trägt (weit weg von beiden Vereinsfarben, Weiß zählt nicht), mit einem auffälligen Muster, oder ab 1995 ein Retro-Heimtrikot mit der Vorlage eines früheren Jahrzehnts. Im Gestaltungsfenster steht unten, ob dein Entwurf den Wunsch schon erfüllt (ganz, zum Teil oder nicht). Bei der Enthüllung im Juli sagen die Fans unter dem betroffenen Trikot, was sie davon halten. Ein erfüllter Wunsch hebt die Zustimmung zu diesem Trikot deutlich (bei besonderen Wünschen am meisten) und die Fanstimmung um einen Punkt, ein übergangener Wunsch senkt beides. Überlässt du den Entwurf dem Ausrüster, erfüllt er vertraute Wünsche oft, besondere nur selten.

## Trikotwünsche der Fans
Mit der Frage nach den neuen Trikots (ab Januar) schreibt der **Fanbeauftragte**, was sich die Kurve wünscht. Meist ist es Vertrautes: Tradition auf dem Heimtrikot, ein schlichtes Heimtrikot ohne laute Grafik oder die Vereinsfarbe auch auswärts. Manchmal wünschen sich die Fans etwas **Besonderes**: ein Auswärts- oder Ausweichtrikot in einer Farbe, die der Verein sonst nicht trägt (weit weg von beiden Vereinsfarben, Weiß zählt nicht), mit einem auffälligen Muster, oder ab 1995 ein Retro-Heimtrikot mit der Vorlage eines früheren Jahrzehnts. Im Gestaltungsfenster steht unten, ob dein Entwurf den Wunsch schon erfüllt (ganz, zum Teil oder nicht). Bei der Vorstellung im Juli hebt ein erfüllter Wunsch die Zustimmung zu diesem Trikot deutlich (bei besonderen Wünschen am meisten) und die Fanstimmung um einen Punkt, ein übergangener Wunsch senkt beides. Überlässt du den Entwurf dem Ausrüster, erfüllt er vertraute Wünsche oft, besondere nur selten.

## Trikots und Fanshop
Wie gut die Trikots bei den Fans ankommen, entscheidet mit über den Absatz: Das Urteil zum Heimtrikot (zu einem Drittel auch der Schnitt aller Trikots) gilt eine Saison lang als Faktor auf die Trikotverkäufe im Fanshop, von etwa × 0,8 bei einem Fehlgriff bis × 1,3 bei einem Liebling der Fans. Den aktuellen Wert zeigt **Finanzen › Fanartikel** unter „Beliebtheit der Trikots“.`,
  },
  {
    id: 'marketing-overview',
    category: 'marketing',
    title: 'Werbung — Kanäle, Werbeziele & Wirkung',
    keywords: ['marketing', 'werbung', 'werbeziel', 'regler', 'sättigung', 'kosten', 'nutzen', 'marke', 'zuschauer', 'mitglieder', 'fanartikel', 'sponsoring', 'kampagne', 'lohnt'],
    body: `## Werbung
Unter **Finanzen › Marketing** steht jeder Werbekanal der Epoche als Karte: oben ein Foto mit Name und Stufe, darunter Beschreibung, laufende Kosten und die Stufenleiste. Die Karte zeigt, was die **nächste Stufe** bringt und was sie im Monat zusätzlich kostet. **Ausbauen auf Stufe …** öffnet ein kleines Fenster mit den **Kosten** (im Monat und im Jahr), dem **späteren Nutzen** je Werbeziel bei voller Wirkung in Worten – **kaum**, **etwas**, **spürbar**, **deutlich** oder **viel mehr**, gemessen an der Höchstwirkung, die Werbung für dieses Ziel überhaupt erreichen kann und der **Ausbaudauer** (wann die Hälfte und wann fast die volle Wirkung erreicht ist); erst mit der Bestätigung dort wird die Stufe geschaltet. Das **−** nimmt eine Stufe ohne Rückfrage zurück. Kanäle späterer Epochen erscheinen erst, wenn es sie gibt. Neue Kanäle kommen mit der Zeit dazu: **1975** (Stadionaktionen, Lokale Presse & Plakate), **1984** (Fernsehwerbung), **1993** (überregionale Kampagnen, Merchandising-Kampagne), **2000** (Online), **2010** (Social Media), **2020** (Influencer & Content, internationale Digitalkampagnen).

## Werbeziele: worauf Werbung wirkt
Jeder Kanal zahlt auf bestimmte **Werbeziele** ein – sie stehen unter dem Kanalnamen:
| Werbeziel | Wirkung | Höchstens |
|---|---|---|
| Zuschauer | höhere Nachfrage nach Eintrittskarten bei jedem Heimspiel | +5 % |
| Mitglieder | mehr Mitgliedsbeiträge | +12 % |
| Fanartikel | mehr Nachfrage im Fanshop | +12 % |
| Marke regional / national / international | Aufschlag auf deine **Marke**. Die Marke treibt Sponsoring, Vermarktung und Fanartikel | +8 / +10 / +12 Punkte |
Stadionaktionen und Lokalpresse füllen Stadion und Mitgliederkartei, Fernsehen und überregionale Kampagnen bauen die nationale Marke, die Merchandising-Kampagne den Fanshop, Online- und Social-Media-Kanäle mehrere Ziele zugleich, internationale Kampagnen die Auslandsmarke.

Das Höchstmaß eines Ziels erreichst du, wenn **alle Kanäle der Epoche**, die darauf einzahlen, voll laufen. Kommen neue Medien dazu, verlieren die alten an Gewicht – wer 2015 nur Plakate klebt, erreicht weniger als 1975.

## Kosten linear, Wirkung flacht ab
- Die **Kosten** steigen mit jeder Stufe um denselben Betrag. Große Vereine zahlen für dieselbe Stufe mehr (größere Kampagnen), kleine weniger. Maßgeblich ist der Ruf – höchstens aber der Markt, den dein Verein wirklich erreicht (Spieltag, Mitglieder, Fanartikel der Vorsaison gegen den Ligaschnitt): Ein Traditionsverein mit kleinem Stadion zahlt also nicht den Preis eines Großklubs.
- Die **Wirkung** flacht ab: Stufe 1 bringt schon rund ein Drittel, die halbe Leiste rund zwei Drittel. **Wenige Stufen in vielen Kanälen** sind deshalb fast immer besser als ein Kanal am Anschlag.

## Anlauf, Verfall und bleibender Wert
- Eine Kampagne braucht Zeit: Die Wirkung läuft der Reglerstellung Monat für Monat hinterher und ist nach rund **einem halben Jahr** fast voll da. Streichst du die Werbung, klingt sie ebenso langsam ab.
- **Markenwerbung hält länger:** Sie baut sich etwas langsamer auf, klingt nach dem Ende der Werbung aber erst über gut ein Jahr ab. Mehr als 100 Punkte hat keine Marke – wer regional schon alles erreicht hat, braucht dort keine Werbung mehr.

## Zugkraft: Erfolg verstärkt die Werbung
Werbung schiebt an, was dein sportliches Abschneiden ohnehin bewegt – Zuschauer, Mitglieder, Fanartikel, Marke. Wie stark sie zündet, hängt von der **Zugkraft** deines Vereins ab (×0,7 bis ×1,4):
- **Tabellenplatz gegen das Saisonziel:** besser als erwartet = mehr Zugkraft, hinter den Erwartungen = weniger.
- **Form** der letzten fünf Spiele.
- **Titel der Vorsaison** (Meisterschaft, Pokal, Europapokal).
Die Zugkraft steht in der Box „Wirkung der Werbung“. Läuft es sportlich, wirkt jede Kampagne stärker; in der Krise verpufft ein Teil.

## Lohnt sich das? Der einträglichste Einsatz
Die Box **Wirkung der Werbung** zeigt je Ziel die Wirkung **jetzt** und das **Ziel** deiner Regler in Prozent bzw. Markenpunkten, dazu eine Schätzung in Geld: Kosten im Jahr gegen den geschätzten Mehrertrag (aus deinen Erlösen der letzten Saison). So kannst du abschätzen, wie viele Zuschauer mehr kommen oder wie viel mehr Fanartikel du verkaufst.
- Werbung **trägt sich in aller Regel** – aber nicht jede Stufe bringt gleich viel. Es gibt einen **einträglichsten Einsatz**, bei dem am meisten übrig bleibt: darunter verschenkst du Ertrag, darüber frisst jede weitere Stufe mehr, als sie bringt.
- Dieser Punkt **wandert**: mit der Zugkraft (läuft es, lohnt mehr Werbung), mit der Größe deines Vereins und deinen Erlösen, mit neuen Kanälen. Der Hinweis unter der Tabelle sagt dir, ob eine Stufe mehr oder weniger geschätzt mehr einbrächte.
Die Kosten werden monatlich am 1. gebucht (Ausgaben „Sonstiges“), die Erträge kommen über Eintritt, Mitgliedsbeiträge, Fanartikel und Sponsoring herein – nicht als eigene Buchung.

## Weitere Erlösquellen im Marketing-Bereich
Unter den Werbereglern zeigt der Bereich drei zusätzliche Karten des Finanzsystems:
- **Mitgliedsbeiträge:** erwartete Monats-/Jahreseinnahme (ansehensabhängig, siehe *Einnahmen & Formeln*).
- **Catering-Betriebsform:** Umschalter Eigenbetrieb/Umsatzbeteiligung/Verpachtung mit Netto-pro-Kopf- und Fixkosten-Vergleich (siehe *Catering & Betriebsformen*).
- **Programmhefte / Spieltag:** erwartete Zuschauerzahl sowie erwarteter Programm- und Catering-Erlös je Heimspiel (siehe *Ticketpreis & Preiselastizität*).`,
  },
  // ---------------------------------------------------------------------------
  // KALENDER & AKTIVITÄTEN
  // ---------------------------------------------------------------------------
  {
    id: 'calendar-overview',
    category: 'calendar',
    title: 'Kalender & planbare Aktivitäten',
    keywords: ['kalender', 'monat', 'aktivität', 'trainingslager', 'freundschaftsspiel', 'teambuilding', 'planen', 'freie tage', 'kollision', 'kalenderstreifen', 'zeitlauf', 'pause', 'termine', 'liste', 'raster', 'saisonende', 'hallenturnier', 'trophäe', 'benefizspiel', 'abschiedsspiel', 'jugendsichtung', 'sichtungstag', 'sponsorentermin', 'fanclub', 'fanclubbesuche', 'karriereende', 'sättigung', 'sommertournee', 'tournee', 'asienreise', 'antrittsgeld', 'weihnachtsfeier', 'weihnachten'],
    body: `## Kalenderstreifen während des Zeitlaufs
Einen festen Kalenderstreifen oben auf den Seiten gibt es nicht mehr – die Seiten nutzen die volle Höhe. Sobald du
**Weiter** drückst (oder die **Leertaste**), blendet sich in der Bildschirmmitte ein Streifen mit **11 Tagen** ein:
**3 vergangene Tage**, **heute** im festen Rahmen in deiner Vereinsfarbe und die **7 kommenden Tage**. Mit jedem Tageswechsel
gleitet der Streifen einen Tag weiter (so schnell wie dein Spieltempo); die äußeren Tage blenden zum Rand hin aus.

Je Tag siehst du das wichtigste Ereignis und bis zu zwei weitere: **eigene Spiele** mit Wappen des Gegners,
Heim/Auswärts und Wettbewerb (Liga, Pokal, Europapokal, Testspiel) – gespielte Partien links mit **Ergebnis** –,
dazu **Auslosungen**, **Transferfenster**, **Vertragsenden** im eigenen Kader, **Hallenturniere**, **Trainingslager**,
Bewertungen, Winterpause, Saisonstart und -ende.

Der Hintergrund ist währenddessen unscharf und abgedunkelt; nur der **Pause**-Knopf oben rechts bleibt klar.
Anhalten kannst du mit dem Knopf, der Leertaste oder einem Klick irgendwo auf den Hintergrund. Hält das Spiel von
selbst an (dein Spieltag, Auslosung, Briefing, Ereignis mit Entscheidung, Saisonende), blendet der Streifen weich aus;
Popups (Auslosung, Briefing, Textmodus, Spielbericht) erscheinen nie zusammen mit ihm.

## Monatskalender: Raster oder Liste
Unter **Zentrale › Kalender** liegt der Monat als **Ringblock** auf dem Schreibtisch, wahlweise als **Raster** (Mo–So) oder als **Liste**; du
blätterst mit den Pfeilen **‹** / **›**, **Heute** springt zurück zum aktuellen Monat. Die Wahl Raster/Liste merkt sich das Spiel.

- **Heute** hat ein dunkelblaues, gefülltes Datumsfeld und das Etikett „Heute“; **vergangene Tage** sind ausgegraut.
- **Eigene Spiele** sind dunkelblaue Kacheln: oben der Wettbewerb (1. Liga, Pokal, Europapokal …), darunter Wappen und
  Gegner, Heimspiel oder Auswärts und die Runde, unten das **Ergebnis aus deiner Sicht** (2:1 = ihr habt 2 Tore geschossen)
  mit **Sieg**, **Remis** oder **Niederlage** – vor dem Spiel „in 3 Tagen“. Vergangene Spiele sind grau.
- Die übrigen Termine eines Tages stehen in Worten darunter, z. B. „2 Jugendspiele“ oder „Auslosung Europa-Pokal“
  (der Mauszeiger auf dem Tag zeigt alle).
- Die **Liste** zeigt alle Termine des Monats Tag für Tag – Spiele mit Wappen, Wettbewerb und Ergebnis aus deiner Sicht.

Im Kalender stehen: **eigene Spiele** (Liga, Pokal, Europapokal, Testspiel), die übrigen Spieltage,
**Auslosungen** (Pokal, Europapokal), **Transferfenster** (öffnet/schließt) und am Tag danach die **Transferbilanz**,
**Bewertungsrunden** (Herbst, Winter, Saison), **Trainingslager** (Abreise/Rückkehr), **Hallenturniere**,
**Kristallstern** (20. Dezember), **Die Besten der Saison** (Tag nach dem letzten Ligaspiel), **Saisonbudget** (Saisonstart),
Spiele und Spielfeste deiner **Jugendmannschaften**, **Vertragsenden** im Kader sowie Winterpause, Saisonstart und
**Saisonende** (29. Juni – am 30. Juni ist die Saison vorbei, dann startest du die neue) und alles, was du rechts **geplant** hast.

**Ein Klick** auf einen Tag oder Termin springt zur passenden Seite: Spielplan, Pokal, International, Transfermarkt,
Kader (Bewertung), Trainingslager, Halle, Auszeichnungen, Budget, Jugendwettbewerbe, Verträge oder Briefing.
## Planen: zehn Kacheln
Rechts neben dem Kalender liegen zehn Kacheln mit Foto: **Freundschaftsspiel**, **Trainingslager**, **Teambuilding**,
**Benefizspiel**, **Abschiedsspiel**, **Jugendsichtungstag**, **Sponsorentermin**, **Fanclubbesuche**, **Sommertournee** und
**Weihnachtsfeier**. Jede zeigt in einer
Zeile, was gerade gilt (geplant am …, schon gelaufen, noch offen), und öffnet mit **Planen** ein Fenster fester Größe.
Geplantes lässt sich bis zum Tag selbst **stornieren** (Kosten werden erstattet). Jeder Termin braucht **freie Tage** –
kein Spiel und kein anderer Termin. Im Monatsblatt sind eigene Spiele dunkelblau, belegte Tage grau; dein Zeitraum ist
hell markiert, rot bei einer Kollision. **Heute** trägt einen Rahmen in Vereinsfarbe mit dem Etikett „Heute“ – wie in der
Kalenderleiste. Alle geplanten Termine stehen danach im Kalender.

- **Freundschaftsspiel:** Vereine, die gerade einen Gegner suchen (Filter 1. Liga / 2. Liga / darunter), jeweils mit
  **Deal**: Antrittsgeld für uns (auswärts), Einnahmen 50 : 50, Rückspiel zusagen (bei uns, ohne Gage) oder wir zahlen die
  Gage eines großen Namens (die Kasse bleibt bei uns). Dazu die **Spielform**: 2 × 45 Minuten, **2 × 60 Minuten mit zwei
  Teams** (Fitness für alle, danach etwas müder), **3 × 30 Minuten durchgewechselt** oder **90 Minuten mit
  Elfmeterschießen** (Übung für den Pokal). Am Spieltag gibt es Ergebnis, Erlös und die Wirkung auf Fitness und Form.
- **Trainingslager:** ein geführter Planer in sieben Schritten – Zeitraum, Ziel (Foto, Klima, Anreise, Preis), Unterkunft,
  Programm, Reisegruppe, Testspiele vor Ort, Buchen. Rechts steht die Planung Schritt für Schritt und was der Co-Trainer
  dazu sagt; über **Großer Planer** geht es zu Training › Trainingslager.
- **Teambuilding:** erst das **Ziel** (Zusammenhalt, Neue integrieren, Frust abbauen, Führungsspieler stärken, Feiern –
  mit dem Anlass aus deinem Kader), dann die **Idee** passend zur Zeit (vom Kegelabend bis zur Städtereise; zwei Tage auf der
  Skihütte bergen ein kleines Verletzungsrisiko). **Sättigung:** Im Schnitt verträgt die Mannschaft **zwei Events pro
  Halbjahr** (Januar–Juni, Juli–Dezember). Das dritte wirkt nur noch etwa halb so stark, ab dem vierten kaum noch – und
  manche Routiniers sind genervt. Am Tag des Events zeigt ein **Ergebnisfenster**, wie es ankam: Note, Teamstimmung und
  Zusammenhalt, die Reaktionen einzelner Spieler und den Rat des Co-Trainers, ob sich noch ein Event lohnt.
- **Benefizspiel:** für einen **guten Zweck** (z. B. Kinderklinik, Hochwasserhilfe – Ansehen, Presse, Fans) oder für einen
  **Verein in Not**, dessen Lizenz wackelt: Der Erlös geht vollständig an den Empfänger, du trägst nur Stadion und Ordner.
  Dafür steigen Fan-Stimmung, Vorstand und Ansehen in der Region. Einmal pro Saison.
- **Abschiedsspiel:** nur für **verdiente Spieler** – mindestens 200 Spiele für den Verein, mindestens 5 Jahre im Club,
  höchstens 6 Monate Restvertrag und ein **angekündigtes Karriereende**. Solange keiner das erfüllt, ist die Kachel gesperrt;
  zeigst du darauf, erklärt sie warum und nennt den Spieler, der am nächsten dran ist. Du wählst den Gegner (Weggefährten,
  eine Auswahl oder ein befreundeter Verein) und wer den Erlös bekommt (Tradition: ganz der Spieler).
- **Jugendsichtungstag:** einmal im **Kalenderjahr** laden Jugendtrainer und Scouts die Talente der Region ein –
  Einzugsgebiet, Jahrgänge und Aufwand bestimmen Teilnehmer und Kosten. Danach meldet der Jugendleiter die Besten; du
  entscheidest, wer in die Akademie kommt. Ist im Januar noch nichts geplant, erinnert dich der Jugendleiter.
- **Sponsorentermin:** links sagen deine Partner (Ausrüster, Trikot, Bande, Regional), wie zufrieden sie sind; rechts wählst
  du die Art (Empfang im Stadion, Golfturnier, Gala-Abend mit Mannschaft) und bis zu vier Spieler. Danach melden sich neue
  Interessenten, bestehende Partner fühlen sich betreut. Oben links zeigt ein Foto in Worten, was die gewählte Art bringt
  (neue Interessenten nur bei freien Werbeflächen, ab drei Spielern mehr; Angebote minimal höher bis höher; Bekanntheit
  steigt leicht bis deutlich), darunter Bekanntheit und freie Flächen und deine Partner mit ihrer Stimmung (das Zitat
  erscheint beim Zeigen auf die Zeile).
  Einmal pro **Saison**; im Januar erinnert der kaufmännische Leiter.
- **Fanclubbesuche:** zwei bis fünf Spieler fahren zu Fanclubs der Region. An diesem Tag fällt das Training aus (Frische +3),
  die Fans danken es mit Stimmung und Treue. Abends zeigt ein Bericht, wo jeder war, wie es ihm gefiel (Moral) und was die
  Fans angesprochen haben – Lob wie Kritik.
- **Sommertournee:** einmal pro Saison in der Vorbereitung (ab Saisonstart bis eine Woche vor dem ersten Pflichtspiel).
  Am 1. Juli melden sich die Veranstalter; wer einlädt, hängt von **Epoche** und **Ruf** ab: die **Provinztour** bei
  Amateurvereinen gibt es für jeden (später „Tour durch die Region“, ab 2005 „Fan-Tour“), ab Ruf 52 ein **Turnier im
  Nachbarland**, ab 58 die **Nordlandreise** (bis 1999), ab 68 das **Einladungsturnier an der Küste** gegen Spitzenvereine
  mit Pokal, für die Großen die **Amerika-Reise** (1975–1984), die **Fernost-Reise** (1978–1994), die **USA-Tour** (ab 1994),
  die **Asienreise** (ab 1995) und das **Turnier am Golf** (ab 2008). Das **Antrittsgeld** richtet sich nach dem Umsatz des
  Vereins und seiner Zugkraft und kommt am letzten Tag. Dagegen stehen **Risiken**: höhere Verletzungsgefahr (Holperplätze
  bei Amateuren, harte Gegner, Hitze), **Reisemüdigkeit** (lange Flüge, Zeitverschiebung, Frische sinkt) und Zwischenfälle –
  der Veranstalter zahlt nicht alles, ein Spiel fällt aus, die Fans daheim kritisieren die Kommerzreise (ab 2010 bei Fernreisen),
  ein Spieler fällt negativ auf. Es kann auch gut laufen: ausverkaufte Spiele bringen einen Aufschlag, beim Küstenturnier
  winkt der Turniersieg. Immer steigen Zusammenhalt, Spielpraxis und – bei Auslandsreisen – das Ansehen im Ausland.
  Abenteuerlustige Spieler genießen weite Reisen, Familienmenschen vermissen ihre Familie.
- **Weihnachtsfeier:** einmal pro Saison zwischen 1. und 23. Dezember. Der **Ort** passt zur Epoche: vom Vereinsheim mit
  Familien und dem Gasthaus mit Kegelbahn über das Festessen mit Kabarett bis zur Eventlocation und der Party im Club. Dazu
  gibt es immer die **Feier mit den Fans** (Festzelt mit den Fanclubs, später Fan-Weihnachtsfeier, ab 2003 Weihnachtssingen im
  Stadion) mit **Erlös** und mehr Fan-Stimmung. Als **Gäste** kommen Familien (halbieren die Gefahr eines Ausrutschers) und
  Sponsoren (fühlen sich eingebunden, sind aber dabei, wenn etwas schiefgeht). Je wilder die Feier, desto mehr Stimmung und
  Zusammenhalt – und desto größer die Gefahr, dass ein Spieler in die **Zeitung** kommt (früher Lokalzeitung, dann
  Boulevardpresse, ab 2008 Handyvideo, ab 2014 soziale Medien). Dann entscheidest du im Postfach: **Geldstrafe**, **Gespräch
  unter vier Augen** oder **eine Woche suspendieren**. Eine professionelle Mannschaft feiert ruhiger. Ist am 1. November
  noch nichts geplant, fragt der Mannschaftsrat nach.

## Karriereende ankündigen
Spieler ab 31, deren Vertrag in der laufenden Saison endet, kündigen zwischen Oktober und April manchmal ihr **Karriereende**
an (Nachricht in der Zentrale). Verlängerst du doch noch, ist die Ankündigung vom Tisch; sonst hört der Spieler mit
Vertragsende auf. Erst mit dieser Ankündigung kommt ein **Abschiedsspiel** in Frage.

## Trophäen im Kalender
In den Spielkacheln steht unten rechts die Trophäe des Wettbewerbs als Miniatur: Meisterschale (bzw. Meisterteller in den
unteren Ligen), Pokal, Henkelpokal, Pokal der Pokalsieger, Europa-Pokal oder die Weltkugel-Trophäe. Am Tag des
**Kristallsterns** zeigt der Kalender den Kristallstern.

## Buchung & Wirkung
- **Kosten** werden **sofort bei der Planung** vom Vereinskonto gebucht (ära-gerecht skaliert); Erlöse (Testspiel,
  Abschiedsspiel) kommen am Tag selbst.
- Die **Wirkung** tritt am letzten Tag des Termins ein (Tagesablauf \`processDay\` in game/day.ts); Teambuilding und
  Fanclubbesuche, Sommertournee und Weihnachtsfeier halten dafür mit einem Ergebnisfenster an, die übrigen melden sich als
  Nachricht.
- Alle Datumsberechnungen laufen in **UTC**.

Zugesagte Hallenturniere (Einladungen in der Zentrale, Seite Halle) und gebuchte Lager erscheinen im Kalender als belegte Tage.`,
  },
  {
    id: 'winter-break',
    category: 'calendar',
    title: 'Winterpause & Spielplan',
    keywords: ['winterpause', 'rückrunde', 'hinrunde', 'spielplan', 'englische woche', 'pause', 'wm', 'katar', 'ddr', 'spieltag'],
    body: `## Historische Winterpause
Die Pause liegt in jeder Saison dort, wo sie in der 1. Liga wirklich lag (Verbandsstatistik, RSSSF; Jahre ohne Beleg werden innerhalb ihrer Epoche interpoliert):

| Epoche | typische Pause | Wochen | Beispiel |
|---|---|---|---|
| 1975–1985 | Mitte Dezember bis Mitte/Ende Januar | 3–8 (meist 5–6) | 1975/76: 6.12. bis 17.1. |
| 1986–1996 | Anfang Dezember bis Mitte/Ende Februar | 8–11 | 1986/87: 6.12. bis 21.2. (elf Wochen) |
| 1997–2008 | Mitte Dezember bis Ende Januar | 5–9 (meist 6) | 1997/98: 20.12. bis 31.1. |
| 2009–2019 | kurz vor Weihnachten bis Mitte/Ende Januar | 4–6 | 2017/18: 16.12. bis 13.1. |
| ab 2020 | so nah an Weihnachten wie möglich bis ~10. Januar | 3 | 2025/26: 20.12. bis 10.1. |

Sonderfälle: **WM in Katar 2022** – Pause vom 13. November bis 20. Januar. Die Corona-Unterbrechung 2019/20 und die gestauchte Pause 2020/21 werden **nicht** nachgebaut.
Ab 2027/28 wird die heutige Regel fortgeschrieben (Annahme: WM 2034 wieder im Winter).

## Spielplan
- Spieltage liegen **samstags**. Die Pause beginnt nicht immer nach der Hinrunde – wie 1987/88 (19 Spieltage vor der Pause) oder 2024/25 (15).
- Passen nicht alle Spieltage auf die Samstage, gibt es **englische Wochen** (Mittwoch) – vor allem in der 2. Liga mit 38 Spieltagen und in den langen Pausen der 80er/90er.
- **Saisonende** je Epoche: bis 1991 Mitte Juni, danach Ende Mai, in WM-Jahren Mitte Mai oder früher (1986: 26. April). Die 2. Liga beginnt eine bzw. (ab 2009) zwei Wochen früher.
- **DDR-Oberliga/DDR-Liga** (bis 1990/91): 26 Spieltage ab Mitte August, Pause von Mitte Dezember bis Ende Februar (9–11 Wochen), Saisonende Ende Mai.
- Laufende Saisons behalten ihren Spielplan; die neuen Termine gelten ab dem nächsten Saisonwechsel.
- Wochentage, Pokal-/Europapokaltermine, Mindestabstände, Spielabsagen und Nachholspiele: Artikel **„Spielplan & Termine“**.

## In der Pause
- Die Pause gilt für **alle Pflichtspiele**: Auch der **Landespokal** spielt nicht zwischen dem letzten Spieltag vor und dem ersten nach der Pause. Fällt eine Runde (z. B. das Viertelfinale) in die Pause, rückt sie in die erste Pokalwoche danach – so wie der Landespokal damals vor der Pause oder ab Februar/März spielte. Europapokalspiele im Dezember gibt es weiterhin; für ihre Teilnehmer beginnt die Pause erst danach.
- **Deine Winterpause** beginnt zwei Tage nach deinem letzten Pflichtspiel (Liga, Pokal, Europapokal) und endet drei Tage vor dem ersten danach. Nur in diesem Fenster liegen deine **Hallenturniere**, das **Hallenfinale** (Mitte Januar) und das **Winter-Trainingslager** (KI-Vereine in den letzten vier Wochen vor dem Rückrundenstart).
- **Frische und Fitness** erholen sich täglich. Ohne Spielrhythmus driftet die **Form** aller Spieler leicht zur Mitte (0,5 % je Tag): Formstarke verlieren in drei Wochen ≈ 1–2 Punkte, in elf Wochen ≈ 6; Formschwache fangen sich. Training bringt in der Pause Fitness, aber kein Form-Plus.`,
  },
  {
    id: 'match-calendar',
    category: 'calendar',
    title: 'Spielplan & Termine',
    keywords: ['spielplan', 'termine', 'nachholspiel', 'absage', 'spielabsage', 'verlegung', 'schnee', 'frost', 'nebel', 'rasenheizung', 'freitagsspiel', 'sonntagsspiel', 'montagsspiel', 'englische woche', 'pokalwoche', 'europapokal', 'donnerstag', 'ruhetage', 'abstand', 'hallenturnier', 'rahmenterminkalender'],
    body: `## Die Grundregeln (alle Epochen)
- **Kein Verein spielt an zwei aufeinanderfolgenden Tagen.** Zwischen zwei Pflichtspielen liegen mindestens **zwei Tage** (≈ 48 Stunden), angestrebt werden **zwei Ruhetage** (≈ 72 Stunden).
- **Pokalwochen und Europapokalwochen** sind getrennt: Landespokal-Runden liegen dienstags/mittwochs in Wochen ohne Europapokal, mit drei Tagen Abstand zum Wochenende. Der Europapokal wird danach angesetzt und weicht Liga und Pokal aus.
- **Hallenturniere** gibt es nur, wenn die Winterpause eines Vereins begonnen hat: frühestens zwei Tage nach seinem letzten Pflichtspiel vor der Pause (Liga, Pokal inklusive Wiederholungsspiel, Europapokal) und spätestens drei Tage vor dem ersten danach – für dich und für jeden anderen Teilnehmer. Heiligabend, der 1. Weihnachtstag, Silvester und Neujahr bleiben hallenfrei.
- Der **Landespokal** spielt nie in der Winterpause.
- **Ungerade Vereinszahl** (z. B. England 1987/88 mit 21, Italiens 2. Liga 2018/19 mit 19): Je Spieltag hat ein Verein **spielfrei**, die Saison hat dann zwei Spieltage mehr. Niemand fällt dafür aus der Liga.
- Der **erste und die letzten zwei Spieltage** finden zeitgleich statt (Saisonfinale am Samstag); das **Pokalendspiel** ist ein Samstag, frühestens eine Woche nach dem letzten Spieltag.

## Je Epoche
| Epoche | 1. Liga | Pokal | Europapokal | Wetter |
|---|---|---|---|---|
${CALENDAR_ERAS.map((e) => `| ${e.label} | ${e.league} | ${e.cup} | ${e.euro} | ${e.weather} |`).join('\n')}

Die 2. Liga: ${CALENDAR_ERAS.map((e) => `${e.label}: ${e.league2}`).join(' · ')}

Verteilte Spieltage (Freitag bis Montag) gibt es nur an normalen Wochenenden – rund um englische Wochen sowie am ersten und an den letzten zwei Spieltagen spielen alle am Samstag (bzw. Mittwoch). Simulierte Ligen spielen ihren Spieltag geschlossen am Hauptspieltag.

## Verlegungen
- **Europapokal am Donnerstag** (Europa-Pokal ab 1999, Kontinental-Liga, Europa-Trophäe): Der Verein spielt am folgenden Wochenende **sonntags**. Liegt ein Freitags-, Sonntags- oder Montagsspiel zu dicht an einem Pokal- oder Europapokalspiel, rückt es innerhalb des Wochenendes. Das prüft der Spielausschuss rund zwölf Tage im Voraus – nur für Vereine, die noch im Wettbewerb sind. Du bekommst eine Nachricht „Spielverlegung“.

## Spielabsagen und Nachholspiele
- Am **Vortag** wird der Platz begangen. Schnee, gefrorener Boden, dichter Nebel oder Dauerregen können ein Ligaspiel absagen. Das Wetter ist dasselbe, das die Vorschau „Nächstes Spiel“ zeigt.
- Wie oft das passiert, hängt von der **Rasenheizung** ab: In den 70ern hatten nur wenige Stadien eine – im Winter fallen dann jede Saison mehrere Spiele aus (im Schnitt rund acht in der 1. Liga). In den 80ern und 90ern wird es seltener, heute ist eine Absage die Ausnahme (Rasenheizung ist Lizenzauflage). Nebel bleibt ein Risiko, wird mit besseren Flutlichtanlagen aber seltener.
- Das **Nachholspiel** liegt unter der Woche (Mittwoch bzw. ab 1986 Dienstag/Mittwoch), mit zwei Ruhetagen zu allen anderen Spielen beider Vereine, **nicht in der Winterpause** und **spätestens vor den letzten zwei Spieltagen**. Findet sich kein Termin mehr, wird gespielt (Schneeräumung, Ausweichstadion). Ein Spiel wird höchstens zweimal abgesagt.
- Kalender, Spielplan (Aufstellung › Spielplan) und Vorschau „Nächstes Spiel“ zeigen „Nachholspiel“; die Tabelle zählt ein Nachholspiel erst, wenn es gespielt ist.

## Alte Spielstände
Laufende Saisons behalten ihre Termine. Der Spielausschuss repariert nur künftige Kollisionen (Spiele an Folgetagen) durch Verlegung innerhalb des Wochenendes; die neuen Regeln gelten vollständig ab dem nächsten Saisonwechsel. Liegt in einem alten Spielstand ein künftiges **Hallenturnier** in deiner Pflichtspielzeit (etwa vor einer Pokalrunde im Dezember), verlegt der Veranstalter es in deine Winterpause; gibt es keinen freien Tag, entfällt deine Teilnahme ohne Ärger. Beides kündigt eine kurze Nachricht an.`,
  },
  {
    id: 'match-times',
    category: 'calendar',
    title: 'Anstoßzeiten & Spieltage',
    keywords: ['anstoß', 'anstoßzeit', 'uhrzeit', 'spieltag', 'wochentag', 'freitag', 'samstag', 'sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', '15.30', '20.45', '21.00', '18.45', 'mez', 'ortszeit', 'flutlicht', 'editor', 'meisterliga', 'kontinental-liga', 'europa-trophäe', 'endspiel'],
    body: `Jeder Wettbewerb hat je Epoche feste **Spieltage** und **Anstoßzeiten** – historisch recherchiert, in der **Ortszeit** des Spielorts. Die Tage bauen den Kalender: Liga-Spieltage verteilen sich nach ihrem Anteil auf Freitag bis Montag, Pokalrunden und Europapokal-Spieltage liegen an den Tagen ihres Wettbewerbs, Nachholspiele an den Wochentagen der Liga. Die Uhrzeit siehst du in der Vorschau „Nächstes Spiel“ (ab 19 Uhr bzw. im Winter ab 17 Uhr ein Flutlichtspiel).

## 1. Liga Deutschland
| Saisons | Wochenende | Unter der Woche |
|---|---|---|
${LEAGUE_TIMES.ger[1].filter((e) => e.to >= 1975).map((e) => `| ${Math.max(e.from, 1975)}–${e.to >= 9999 ? 'heute' : e.to} | ${slotsDe(e.t.kickoffs)} | ${slotsDe(e.t.midweek)} |`).join('\n')}

Ein Wert wie „×5“ heißt: fünf von neun Spielen des Spieltags. Die anderen Länder haben eigene Zeiten – Samstag 15 Uhr in England, Sonntagnachmittag in Italien und Spanien, Samstagabend in Frankreich, Sonntag 14.30 Uhr in den Niederlanden; später Freitag bis Montag mit Abendspielen.

## Europapokal
| Wettbewerb | Saisons | Spieltage | Endspiel |
|---|---|---|---|
${(['ec', 'cwc', 'uefa'] as const).flatMap((c) => EURO_TIMES[c].filter((e) => e.to >= 1975).map((e) => `| ${c === 'ec' ? 'Landesmeister/Meisterliga' : c === 'cwc' ? 'Pokalsieger/Europa-Trophäe' : 'Europa-Pokal/Kontinental-Liga'} | ${Math.max(e.from, 1975)}–${e.to >= 9999 ? 'heute' : e.to} | ${e.t.hostTime ? `${slotsDe(e.t.kickoffs).replace(/ \d\d:\d\d/g, '')}, Abendzeit des Gastgebers` : `${slotsDe(e.t.kickoffs)} MEZ`} | ${e.t.final ? slotsDe([e.t.final]) : '–'} |`)).join('\n')}

- **Bis zu den zentralen Anstoßzeiten** spielte jeder Gastgeber zu seiner üblichen Abendzeit – im Spiel die Wochen-Anstoßzeit seiner Liga (z. B. Deutschland 20 Uhr, England 19.30 Uhr).
- **Zentrale Zeiten** gelten in MEZ: Ein Spiel in England um 20.45 Uhr MEZ beginnt dort um 19.45 Uhr Ortszeit, in Griechenland um 21.45 Uhr.
- Seit 2018 gibt es an jedem Spieltag **Frühspiele** (18.55, seit 2024 18.45 Uhr) und Spätspiele (21.00 Uhr). Die Meisterliga spielt dienstags und mittwochs, Kontinental-Liga und Europa-Trophäe donnerstags.

## Landespokal, Gipfelpokale, Länderspiele
- **Landespokal**: Runden unter der Woche (Deutschland mittwochs, ab 1986 dienstags/mittwochs, heute 18.00 und 20.45 Uhr), Endspiel samstags (seit 1997 um 20 Uhr). In England liegen die Pokalrunden am Samstag um 15 Uhr.
- **Gipfelpokale**, **Transatlantik-Pokale** (Tokio sonntags 12 Uhr Ortszeit 1980–2004), **Hallenfinale** und **Jugend** haben eigene Zeiten.
- **WM und EM**: typische Anstoßzeiten jedes Turniers in Ortszeit (z. B. WM 1974 16.00/19.30 Uhr, WM 1986 in Mexiko 12.00/16.00 Uhr, EM seit 2016 15/18/21 Uhr). **Länderspiele**: bis in die 90er mittwochs 20 Uhr oder samstags 15.30 Uhr, seit 2018 Donnerstag bis Dienstag 18.00/20.45 Uhr MEZ.

## Im Editor ändern
**Editor › Wettbewerbe** → Wettbewerb und Periode wählen → Box **Spieltage & Anstoßzeiten** → „Anpassen“. Je Zeile Tag, Anstoß und Anteil; Ligen haben zusätzlich „Unter der Woche“, Pokale und Europapokale ein Endspiel. „Zeiten in MEZ“ rechnet für Gastgeber in anderen Zeitzonen um. Was der Kalender liest, ist mit **Kalender & Vorschau** markiert; die Änderungen gelten ab dem nächsten Spielplan (Saisonwechsel bzw. neues Spiel). Quellen und Annahmen stehen in \`data/matchTimes/\`.`,
  },
  {
    id: 'training-camps',
    category: 'calendar',
    title: 'Trainingslager',
    keywords: ['trainingslager', 'camp', 'türkei', 'belek', 'katar', 'dubai', 'florida', 'spanien', 'asien', 'jetlag', 'sportschule', 'alpen', 'hotel', 'unterkunft', 'höhentraining', 'schwerpunkt', 'disziplin', 'sponsor', 'dünen', 'malente', 'hennef', 'planer', 'karte', 'reisegruppe', 'südafrika', 'bilanz', 'buchen', 'prüfliste', 'konflikt', 'kalender'],
    body: `## Wo und wann
Unter **Training › Trainingslager** buchst du je Saison ein **Sommerlager** (Vorbereitung bis kurz vor dem 1. Spieltag) und ein
**Winterlager** (in der Winterpause – deren Länge hängt von der Saison ab, siehe „Winterpause & Spielplan“). Die Ziele werden so
freigeschaltet, wie sie historisch aufkamen – und zunächst nur für Vereine, die es sich damals leisten konnten (Ansehen):

| Region | Ziele | ab |
|---|---|---|
| Sportschulen | Kaiserau, Hennef (Halle mit Kunstrasen seit 1965), Wedau, Grünberg, Barsinghausen, Malente (WM-Quartier 1974) | 1975 |
| Nord- und Ostsee | Norderney, Sylt (Sommer, Dünenläufe), Timmendorfer Strand (auch Winter) | 1975 |
| Mittelgebirge | Harz, Schwarzwald (u. a. Leistungszentrum am Feldberg, 1.350 m), Sauerland | 1975 |
| Alpen (Sommer) | Tegernsee 1975; Tirol, Zillertal, Salzburger Land, Kärnten 1977; Steiermark, Schweiz, Südtirol 1980 | 1975–1980 |
| Höhentraining | Engadin/Wallis (St. Moritz, Saas-Fee, ~1.800 m): 1980 ab Ansehen 65, ab 1992 für alle | 1980 |
| Süden (Winter) | Kanaren 1980, Andalusien 1982, Mallorca 1985, La Manga und Algarve 1990, Türkei 1992 (ab 1996 für alle), Malta und Zypern 1995 | 1980–1995 |
| Fernreisen | VAE 1984 (nur Ansehen ≥ 85), Florida 1992, Katar 2011, USA-Tour 2014, Asien-Reise und Südafrika (Kapstadt/Johannesburg, Winter) 2015; Corona-Pausen 2020–2022 | 1984– |

## Planen
Ist ein Fenster noch frei, zeigt die Seite oben links **Wohin im Winter?** bzw. **Wohin im Sommer?**: alle Ziele, die du für
dieses Fenster buchen darfst, als **Fotokarten** (Ort, Anreise, Gegner vor Ort und ein Preis **ab** der günstigsten Unterkunft
für sieben Tage im Sommer bzw. fünf im Winter). Ein Klick wählt ein Ziel, der Knopf rechts heißt dann **<Ziel> planen** und
öffnet den Planer mit diesem Ziel; ein Doppelklick auf die Karte öffnet ihn direkt. Rechts stehen beide Fenster der Saison als
Karten (vorbei, frei oder gebucht). Ist ein Lager schon gebucht, schaltet **Gebuchtes Lager zeigen** auf die Buchung um. Hat
dein Verein noch nie ein Lager gemacht, erklärt die Seite unten, was ein Lager bringt. Jedes gebuchte Fenster hat weiter
seinen eigenen Knopf auf seiner Karte; der große Knopf rechts plant das nächste freie Fenster. Im Planer selbst wechselst du nicht zwischen Sommer und Winter. Er führt
in vier Schritten (Reiter oben); rechts zeigen **Wirkungsbalken** (wie in der Taktik) bei jeder Wahl, was das Lager bringt: Fitness,
Taktik & Form, Teamgeist, Erholung, Verletzungsrisiko und Kosten im Verhältnis zur Kasse. Jeder Balken zeigt eine **Spanne**
(heller Bereich) und den Erwartungswert (Strich): Fitness und Form schwanken mit dem Wetter (bei Ausfallrisiko r zwischen
1 − 0,6·r und 1 + 0,3·r der Erwartung), der Teamgeist mit dem Zufall in der Reisegruppe, die Verletzten zeigen die Zahl, die in
8 von 10 Lagern nicht überschritten bzw. erreicht wird. Erholung und Kosten stehen vorher fest.
**Bereit zum Buchen:** Rechts steht eine Prüfliste (Zeitraum, Ziel, Unterkunft, Programm, Reisegruppe, Kasse). Offene Punkte
sind orange markiert – ebenso der Reiter, in dem noch etwas fehlt, und der Fuß neben **Trainingslager buchen** nennt den ersten
offenen Punkt mit einem Knopf, der direkt zum passenden Schritt springt. Ein Klick auf eine Zeile der Prüfliste springt ebenfalls
dorthin. Erst wenn alles erledigt ist, lässt sich buchen (häufigster Grund: noch **kein Ziel auf der Karte gewählt**).
1. **Zeitraum:** Kalender mit zwei Monaten; mit den Pfeilen blätterst du vom heutigen Monat bis einen Monat nach dem Fenster.
   Jeder Tag zeigt deine Termine in eigener Farbe – **Liga** (rot), **Pokal** (gold), **Europapokal** (blau), **Länderspiele** (lila),
   **Hallenturnier** (türkis), **Testspiel** (grau); kleine Quadrate oben rechts sind sonstige Termine (Auslosung, Transferfenster …).
   Der Lagerzeitraum liegt als **grünes Band** darüber. Pflichtspiele und zugesagte Hallenturniere lassen sich nicht einschließen –
   fallen sie in den Zeitraum, ist der Tag als **Konflikt** schraffiert. Länderspiele (Nationalspieler fehlen), Testspiele und offene
   Hallen-Einladungen (werden abgesagt) sind erlaubt, aber als Hinweis markiert. Unter dem Kalender stehen Konflikte, Hinweise und
   das **nächste Pflichtspiel nach der Rückkehr** mit den Erholungstagen. Die erste Woche (Vorlauf) ist gesperrt; kurzfristige Tage
   (unter 21 Tagen, +20 %) sind unten markiert. Dauer 5–14 Tage über **−/+**. Fährst du mit der Maus über einen Tag, siehst du das
   Lager ab diesem Tag als Vorschau; ein **Klick auf den Anreisetag** springt direkt zu den Zielen.
2. **Ziel & Unterkunft:** Karte mit Umschalter **Deutschland & Alpen, Europa & Mittelmeer, Afrika, Asien & Naher Osten,
   Amerika, Welt**. Gezeigt werden nur die Ziele, die für dieses Fenster und Jahr **in Frage kommen** (buchbar); gesperrte
   (Ansehen, Jahr, Corona) blendest du mit **gesperrte zeigen** gedimmt ein. Über jedem Punkt zeigen **Sonne**
   und **Schneeflocke**, ob der Ort im Sommer, im Winter oder in beiden Fenstern gebucht werden kann. Überfahren zeigt eine
   Kurzinfo (Ort, Jahreszeiten, Klima im Monat), ein Klick **Vor- und Nachteile** (Klima im gewählten Monat, Reise und Jetlag,
   Anlage, Höhe, Ablenkung, Sponsor- und Image-Folgen, andere Vereine vor Ort) und die Unterkünfte mit Gesamtpreis.
3. **Trainingsprogramm:** links die Karte **Trainingsschwerpunkt** mit der **Punkteverteilung** (siehe unten), den
   **Taktik-Inhalten** und den Testspielen; rechts der Ort groß im Bild – mit aufgeklebter **Länderkarte** (Markierung, Heimatort
   als Quadrat), einer **Skizze der Anlage** (Plätze, Halle, Kunstrasen, Unterkunft, Laufstrecke), **Entfernung (Luftlinie)** von
   deiner Stadt und der **voraussichtlichen Tageshöchsttemperatur** im Monat (Klimatabelle, nur Anzeige).
4. **Reisegruppe:** wer mitfährt; beide Listen (Profis und Jugend) lassen sich über die Spaltenköpfe sortieren. Verletzte bleiben zunächst zur Reha daheim (mit viel Regeneration lohnt es, sie
   mitzunehmen). Bis zu **6 Spieler aus B- und A-Jugend** können mit – sie lernen im Training mit den Profis besonders viel
   (Entwicklung ×1,3, hohe Moral-Chance). **Gesunde Profis, die daheim bleiben, sind zu 40 % enttäuscht** (Moral −1).
   Die Kosten richten sich nach der Größe der Reisegruppe (Spieler plus rund neun Betreuer); mindestens 11 Spieler.

## Unterkunft und Anlage
Jedes Ziel bietet mehrere **Unterkünfte** – von der Sportschule mit Mehrbettzimmern und der Pension über Mittelklasse- und
Sporthotels bis zum Luxus-Resort. Manche kommen erst später dazu (z. B. Belek-Resorts ab 1996, Haus Schleiden in Hennef ab 2006).
Die Vergleichstabelle zeigt:
- **Komfort** (1–4): Zufriedenheit +2 ± 1,5 je Stufe, etwas mehr Moral. In der **einfachsten Stufe murren ältere Stars** (ab 28 Jahren) bei großen Vereinen.
- **Anlage:** Zahl der Plätze (ein Platz bremst Taktik-Arbeit), Rasenzustand, **Halle** und **Kunstrasen** – im Winter fangen sie Frost und Schnee ab.
- **Kraftraum** (vor 1985 nur Hantelraum), **Regeneration** (Sauna → Physio/Bäder → ab 1998 Eisbad, ab 2012 Kältekammer), **Küche** (Ernährungsplan wirkt erst ab den 2000ern voll).
- **Ruhe und Ablenkung:** Strand, Nachtleben, Kasino und Luxus verführen die weniger Professionellen zu **Disziplinverstößen** (Professionalität −3, Form −2). Abgeschiedenheit (Gasthof im Talschluss, Malente) **stärkt** dagegen die Disziplin.
- **Laufstrecken:** Dünen, Strand, Wald, Berg geben bei Kondition zusätzliche Fitness (Dünen etwas verletzungsanfälliger).
- **Höhe:** ab 1.000 m ein Teil, ab 1.500 m fast die Hälfte der Konditionswirkung **verzögert** – sie kommt rund **12 Tage nach der Rückkehr**; die Höhe zehrt an der Frische.

Das **Wetter** kommt aus einer Klimatabelle je Monat: Januar in Mitteleuropa und im Gebirge mit großem Ausfallrisiko und
gefrorenen Plätzen, Mittelmeer und Kanaren mild, die Golfstaaten im Winter ideal. **Rummel** (Zaungäste, Presse, Berater) kostet
etwas Trainingszeit; heimatnahe Lager bringen dafür Fan-Stimmung.

## Trainingsschwerpunkt: Punkteverteilung
Du verteilst **21 Punkte** auf sieben Bereiche (0–8 je Bereich); gebucht werden kann erst, wenn alle Punkte verteilt sind.
**3 Punkte je Bereich = Ausgewogen.** Jeder Punkt über bzw. unter 3 verschiebt die Faktoren der Lager-Rechnung (Abweichung
d = (Punkte − 3) / 21, also −0,14 … +0,24):

| Bereich | Wirkung je Punkt mehr |
|---|---|
| Kondition | Fitness (×1,3·d), Verletzungen (×0,9·d), Frische −26·d, Moral etwas weniger; Laufstrecken wirken ab 3 Punkten |
| Technik & Spielformen | Entwicklungspunkte (×1,8·d), etwas Form |
| Taktik | Form (×1,2·d), etwas Entwicklung; die Punkte **bezahlen die Taktik-Inhalte** |
| Disziplin & Kopf | weniger Disziplinverstöße (×−2,2·d), mehr Professionalität bei Abgeschiedenheit (×3·d) |
| Mannschaftsgeist | Moral-Chance (×3,6·d), Zufriedenheit +12·d, etwas weniger Fitness, Kosten etwas höher |
| Regeneration | Verletzungen (×−2,2·d), Frische +50·d, mitreisende Verletzte heilen schneller (Anteil 3·d der Lagertage), weniger Fitness, Kosten etwas höher |
| Jugendintegration | Spieler bis 21: Entwicklung bis ×2,8; ab 6 Punkten mehr Testspiel-Minuten und Moral für die Jungen |

Die **Vorlagen** (Ausgewogen, Kondition, Taktik, Mannschaftsgeist, Regeneration, Jugendintegration) setzen eine passende
Verteilung; sie treffen ungefähr die früheren festen Schwerpunkte (Tabelle unten). Die Wirkungsbalken rechts folgen jeder Änderung.

**Taktik-Inhalte** (Kosten in Klammern, zusammen höchstens so viel wie auf Taktik liegt): Abwehrverhalten (2), Pressing (3),
Abseitsfalle (2), Konterspiel (2), Spielaufbau (2), Kurzpassspiel (1), Lange Bälle (1), Flanken (2), Ecken (1), Freistöße (1),
Elfmeter (1), Torwartspiel (2, nur Torhüter). Jeder Inhalt trainiert seine Attribute (z. B. Ecken: Eckbälle, Kopfball): Bei der
Rückkehr bekommt jeder gesunde Mitreisende mit der Chance 0,45 × Tage/9 × Altersfaktor (bis 20: 1,5 · ab 31: 0,4) × Luft nach oben (0,35 + Abstand zum Potenzial/15, höchstens 1) × Wetterglück
(höchstens 60 %) **+1 auf eines dieser Attribute**; Spieler ohne Luft zum Potenzial lernen nichts mehr. Zusätzlich bekommen
diese Attribute bei den nächsten Aufwertungen Vorrang. Die Bilanz nennt je Inhalt, wie viele Spieler sich verbessert haben.

**Die Inhalte lenken die Lager-Entwicklung, sie kommen nicht obendrauf:** Jedes +1 verbraucht Entwicklungspunkte, die der
Spieler im Lager gesammelt hat (0,8 Punkte je Punkt Stärke, mindestens 0,024 je +1 – auch Standards wie Ecken kosten etwas).
Sind seine Lager-Punkte aufgebraucht oder läge er danach über seinem Potenzial, bleibt es beim Vorrang für die nächsten
Aufwertungen. Der Rest der Lager-Punkte zählt wie gewohnt in der nächsten Bewertungsrunde (Ursache „Trainingslager“).

**Wie viel bringt ein Lager?** Die Entwicklungspunkte des Lagers folgen dem Alter wie das Wochentraining (bis 21 voll,
22–24 ×0,6, 25–27 ×0,4, 28–30 ×0,3, ab 31 ×0,25) und der Nähe zum Potenzial (die letzten Punkte sind die schwersten).
Langzeit-Messung (30 Saisons, Lager im Sommer und Winter mit vollem Taktik-Programm): Ein Lager bringt je Lagertag etwa
so viel wie gutes Wochentraining über dieselben Tage (bis 21 ≈ 1,2×, 22–27 ≈ 0,9–1,3×) – spürbar, aber kein Ersatz für
eine gute Trainingswoche. Routiniers halten mit einem Lager ihren Abbau nicht auf.

Feste Schwerpunkte (KI-Vereine und Lager aus älteren Spielständen):

| Schwerpunkt | Wirkung |
|---|---|
| Ausgewogen | üblicher Mix |
| Kondition | Fitness ×1,35, Entwicklung ×0,75, Verletzungen ×1,3, müde Beine (Frische −8) |
| Taktik | Entwicklung ×1,5, Form ×1,25, Fitness ×0,8 |
| Mannschaftsgeist | Moral-Chance ×2, Zufriedenheit +3, Fitness ×0,75 |
| Regeneration | Verletzungen ×0,45, Frische +12, mitreisende Verletzte werden schneller fit, Fitness ×0,55 |
| Jugendintegration | Spieler bis 21: Entwicklung ×2,4, mehr Testspiel-Minuten und Moral |

## Buchung
- Mindestens **7 Tage im Voraus**; unter 21 Tagen kostet es **20 % Aufschlag**. Storno bringt **50 %** zurück.
- Kosten = (Reise + Tagessatz der Unterkunft × Tage × Schwerpunkt-Faktor) × Tross-Faktor (Ansehen) × Wirtschaftsindex – auf dem
  Zielniveau (Verein der 1. Liga 1975 ≈ 4,5 Mio. DM Umsatz): Sportschule eine Woche ≈ 9.000–12.000 DM (1975), Luxushotel am See ≈ das Dreifache.
- Das Lager darf nicht mit Pflichtspielen oder **zugesagten Hallenturnieren** kollidieren; offene Hallen-Einladungen im Zeitraum werden abgesagt.
- **Sponsor-Klausel:** Schreibt ein Sponsorvertrag ein Pflicht-Trainingslager vor (z. B. im Herkunftsland des Sponsors), gilt sie
  nur für ihr Fenster (Sommer oder Winter). Das Pflichtziel ist dann auch ohne das sonst nötige Ansehen buchbar und steht vorn.
  Du kannst trotzdem selbst ein anderes Ziel planen – dann kostet es nach dem Fenster **25 % des Jahreswerts** Vertragsstrafe
  (Planer und Seite nennen den Betrag). KI-Vereine halten sich an die Pflicht.
- **Fenster wählen:** In der Box **Planen** wählst du per Klick Sommervorbereitung oder Winterpause (gewählt = Navy); die
  Fotokarten zeigen die Ziele dieses Fensters, gesperrte (Ansehen, Jahr, Corona) gedimmt mit Grund dahinter.

## Wirkung (bei Rückkehr)
- **Kondition:** Fitness ≈ Tage × 1,6 (Sommer) bzw. 1,3 (Winter) × Platzqualität × Schwerpunkt × Ausstattung, minus Wetterausfälle. Die Vorschau zeigt die Spanne je nach Wetter.
- **Taktik/Technik:** Entwicklungspunkte; Chance auf bessere **Moral** (Mannschaftsgefüge), Zufriedenheit.
- **Risiken:** Verletzungen (schlechte Plätze, harte Umfänge, Testspiele), **Reisestrapazen** (Bus/Bahn: Stunden × 0,8/0,5; Flug: Flugstunden × 1,6 + Zeitzonen × 3; Form −Zeitzonen × 0,7), Disziplin.
- **Testspiele:** Erlös und Spielpraxis, stärkere Gegner bringen mehr Form, aber mehr Verletzungsrisiko; Asien-/USA-Reisen bringen viel Geld und Bekanntheit, aber wenig Training.
- **Kritik:** Katar (ab 2014, verstärkt ab 2020), Golf- und Marketingreisen kosten Fan-Stimmung.

## Bilanz und Archiv
Am letzten Lagertag erscheint eine kurze **animierte Bilanz** (überspringbar): Gesamterfolg 0–100 (Wetterglück, Fitness-Zuwachs,
Entwicklung, Stimmung, minus Verletzte und Disziplinverstöße), Vorher/Nachher von Fitness, Form, Frische und **Teamgeist**
(mittlere Moral des Kaders), Kosten und Erlöse sowie die Spieler, die **am meisten profitiert** haben, und die **Sorgenkinder**
(Verletzte, Verstöße, enttäuschte Daheimgebliebene). Unter **Vergangene Lager** bleibt die gemessene Wirkung jedes Lagers
abrufbar; ein Höhentraining wird nachgetragen, sobald es greift.

## KI-Vereine
Alle Vereine fahren: Ziel nach Größe und Epoche (Kanaren in den 80ern, Belek-Boom 1998–2016, Rückkehr nach Spanien ab 2017),
Unterkunft nach Kasse und Ansehen, Schwerpunkt nach Trainerstil (Konter → Kondition, Offensiv → Taktik, Jugend-Philosophie →
Jugendintegration). Sie zahlen über ihre Finanzen und bekommen rund ein Drittel der Wirkung.`,
  },
  {
    id: 'indoor-football',
    category: 'calendar',
    title: 'Hallenfußball & Hallenfinale',
    keywords: ['halle', 'hallenturnier', 'masters', 'hallenpokal', 'budenzauber', 'bande', 'westfalenhalle', 'olympiahalle', 'winterpause', 'platzierungspunkte', 'hallenruf', 'hallenspezialist', 'hallenkönige', 'hallentraining', 'gäste', 'ausland', 'wien', 'genf', 'paris', 'schweiz', 'five-a-side', 'six-a-side', 'historisch', 'halb historisch', 'durchgängig', 'comeback', 'rückkehr'],
    body: `## Geschichte im Spiel
- **1976–1987:** Einladungsturniere mit Vereinen der 1. Liga (Dortmund, Berlin, Stuttgart, München, Frankfurt) – ohne Endrunde.
- **1988–2001: Hallenpokal.** Qualifikationsturniere (1988: 18, bis 1997: 16, ab 1998: 4), Wertung nach **Durchschnittspunkten je Spiel**
  (ein einziges Turnier kann reichen), die **8 Besten** spielen das **Hallenfinale** (Frankfurter Festhalle, Westfalenhalle Dortmund, Olympiahalle München – Ort wie in der Wirklichkeit).
- **Termine:** Hallenturniere gibt es erst, wenn die 1. Liga – und für den einzelnen Verein auch Pokal und Europapokal – in der Winterpause ist: frühestens zwei Tage nach dem letzten Pflichtspiel eines Teilnehmers, spätestens drei Tage vor seinem ersten danach (Artikel „Winterpause & Spielplan“). Wer im Dezember noch Europapokal spielt, wird erst danach eingeladen bzw. ersetzt. Heiligabend, 1. Weihnachtstag, Silvester und Neujahr sind hallenfrei. Die Tour-Turniere laufen bis kurz vor dem
  **Hallenfinale**, das wie historisch **Mitte Januar** stattfindet (Wochenende um den 13.1.); ohne Hallenfinale enden die Turniere Ende Januar – der Februar der langen Pausen gehört dem Trainingslager.
- **2002–2004:** nur noch wenige Regionalturniere. **Danach findet in Deutschland nichts mehr statt** (Chronik: „Hallenfinale abgeschafft“).

## Wahl beim Spielstart: Historisch, Halb historisch, Durchgängig
Im Assistenten „Neues Spiel“ (Schritt **Letzte Einstellungen**, Box Spielwelt) legst du fest, wie lange es Hallenturniere in Deutschland gibt. Die Wahl gehört zum Spielstand und gilt bis zum Ende.
- **Historisch** (Standard): wie oben – ab 2005 keine Hallenturniere mit Profis mehr.
- **Halb historisch:** bis 2004 wie in echt. Danach kann der Hallenfußball **zurückkehren** – ein Sportsender braucht Winterprogramm, Fans wünschen sich den Budenzauber zurück, Veranstalter bieten Turniere für Nachwuchs und Rotation an. Frühestens drei Winter nach dem Aus wird jedes Jahr Anfang November neu entschieden; die Chance ist klein (etwa 5–14 % je Winter) und es braucht eine Winterpause, in der neben der Vorbereitung Platz ist. Ein Comeback beginnt mit **zwei Hallen-Cups**. Die **Nachfrage** steigt mit gut besetzten Turnieren und deinen Zusagen und sinkt mit ausgefallenen Turnieren, Absagen und der Gewöhnung. Ist sie hoch genug, kehrt im nächsten Winter das **Hallenfinale** zurück (vier Qualifikationsturniere wie ab 1998); lässt sie nach, gibt es wieder nur Hallen-Cups, und fällt sie zu tief, **schläft das Comeback ein** – ein neuer Anlauf ist später möglich. Jede Wende steht in den Nachrichten.
- **Durchgängig:** Ab 1988 bleibt der Hallenpokal mit Qualifikationsturnieren und Hallenfinale **jeden Winter** im Kalender. Das Geld der Endrunde wächst nach 2001 mit der Wirtschaft.

**Volle Kalender ab 2005** (Halb historisch und Durchgängig): Die Winterpause ist kurz, deshalb gelten für jeden Teilnehmer strengere Regeln als früher:
- nur in einer Winterpause von mindestens **14 Tagen**;
- nie in den **letzten 8 Tagen vor dem ersten Pflichtspiel** danach – das ist die Vorbereitung auf die Rückrunde;
- nicht während eines **Wintertrainingslagers** (deines oder eines KI-Vereins; KI-Lager weichen umgekehrt den Hallentagen aus);
- nicht rund um Spiele des **Klub-Weltturniers** oder anderer interkontinentaler Wettbewerbe (drei Tage Reise davor und danach);
- nicht während eines **Turniers der Nationalmannschaften im Winter** und der Woche davor (WM 2022, WM 2034);
- das Hallenfinale nur, wenn es wirklich frei liegt – sonst fällt es in diesem Winter aus.
Die meisten Vereine schicken **Nachwuchs und Rotationsspieler**, Spitzenvereine fast nie die Stammelf; jeder Verein spielt höchstens ein Hallen-Cup bzw. zwei Qualifikationsturniere. Das Hallentraining (Baustein „Halle“) bleibt verfügbar, solange es Turniere gibt. Die Turniere im Ausland folgen immer ihrer Geschichte.

## Gäste aus dem Ausland
Wie in der Wirklichkeit spielen in den deutschen Turnieren immer wieder **ausländische Profivereine als Gäste** mit – die Veranstalter füllten damit Hallen und Fernsehzeit, die Teilnahme der Vereine aus der 1. Liga war bis 1997 freiwillig, und viele Nachbarländer hatten selbst Winterpause. Belegt sind etwa Gäste aus Prag, Ostrau, Moskau, Tiflis, St. Petersburg, Brøndby, Malmö, Norrköping, Chorzów und Istanbul. Im Spiel kommen die Gäste aus der **1. Liga der Länder mit Winterpause** (Tschechoslowakei/Tschechien, Dänemark, Sowjetunion/Russland, Schweden, Polen, Türkei, Österreich, Schweiz, Niederlande, Ungarn, Jugoslawien …), auch aus dem **Ostblock vor 1989** – Gastspiele waren erlaubt. Ihre Hallenstärke ist die Stärke des Vereins in der Hintergrund-Welt, der Hallenkader (Namen im Textmodus, Klick auf den Teilnehmer) kommt aus dem Weltpool. In Tabellen, Spielplan und Show steht eine **Flagge** vor ihnen.
- **Einladungsturniere 1976–1987:** etwa jedes zweite Turnier hat einen Gast.
- **Verbandsqualifikation 1988–1997:** etwa jedes dritte Turnier. Für das **Hallenfinale können sich Gäste nicht qualifizieren** – sie stehen grau unter der Hallenfinal-Wertung.
- **Ab der Reform 1997/98** werden die Profivereine den Turnieren zugeteilt, **ausländische Teams gibt es nicht mehr**; auch die Regionalturniere 2002–2004 bleiben unter sich.

## Hallenturniere im Ausland
Auch in den Nachbarländern gab es große Hallenturniere. Sie laufen jeden Winter mit (Jahre wie in der Wirklichkeit, Namen verfremdet):

| Turnier | Ort | Im Spiel | Teilnehmer |
|---|---|---|---|
| Wiener Hallenturnier | Stadthalle, Wien | 1976–2009 (ohne 2006, 2008) | Wiener Vereine + Gäste (München, Ungarn, ČSSR …); ab 1999 Vorrunde des österreichischen Hallencups, nur Österreicher |
| Grazer Hallen-Cup | Eishalle Liebenau, Graz | 1999–2005 | Grazer und österreichische Vereine (Annahme) |
| Genfer Hallen-Cup | Patinoire des Vernets, Genf | 1982–1993, 1998–2003, 2006–2009 | Genfer Spitzenverein + Schweizer, Franzosen, Gäste aus Europa – Oberhaus-Klubs gewannen mehrfach; ab 2006 nur Westschweizer |
| Pariser Hallenturnier | Bercy, Paris | 1984–1991 (zwei Abende) | Pariser Spitzenverein, Franzosen, Oberhaus-Klubs, Gäste aus Europa |
| Schweizer Hallenmeisterschaft | Vorrunden St. Gallen, Zürich, Lausanne · Finale Basel | 1997–1999 | Vereine der höchsten Schweizer Liga; jeder spielt zwei Vorrunden, die **8 Besten nach Platzierungspunkten** spielen das Finale |
| Londoner Five-a-Side | Arena im Londoner Nordwesten, London | 1976–1987 (November) | englische Ligavereine, gelegentlich Schotten |
| Englisches Six-a-side-Turnier | Birmingham, ab 1987 Manchester | 1983–1992 (Dezember) | Vereine der englischen 1. Liga |

Gespielt wird wie bei den deutschen Turnieren (sechs bzw. acht Teams, zwei Gruppen, Halbfinale, Finale). Südamerikanische Gäste (Paris, Genf) gibt es im Spiel nicht – ihre Plätze gehen an europäische Vereine.
- **Einladung deines Vereins:** Als Spitzenverein (Ansehen ab etwa 70) kommt höchstens eine Einladung ins Ausland je Winter – nur zu Turnieren, die damals deutsche Gäste hatten, und nur, wenn der Termin in deine Winterpause passt. Zusage/Absage, Hallenkader am Turniertag, Antrittsgeld (international etwas höher) und Show wie gewohnt.
- **Anderes Heimatland:** Spielst du in Österreich, der Schweiz, Frankreich oder England, gelten die Turniere deines Landes als **Heimturniere** – als Verein der 1. Liga wirst du eingeladen (der Verein aus der Gastgeberstadt immer, in der Schweiz zu zwei Vorrunden). Die deutschen Turniere und das Hallenfinale laufen dann nicht.
- **Statistik:** Unter **Wettbewerbe › Halle** stehen die Turniere des Winters mit Flagge des Gastgeberlandes in der Liste; die Box **Hallenfinal-Siegerliste** schaltet über die Auswahl rechts oben auf **Turniere im Ausland** um – Turnier wählen, Sieger und Zweiter je Winter und dein Platz.

## Modus
Sechs Teams je Turnier (zwei Dreiergruppen, Halbfinale, Spiel um Platz 3, Finale); Hallenfinale mit zwei Vierergruppen über zwei Tage.
Fünf Feldspieler plus Torwart, Rundumbande, Gruppenspiele 12 Minuten, K.-o.-Spiele 2 × 10 Minuten, Neunmeterschießen bei Remis,
Zwei-Minuten-Strafen. Die Hallenstärke zählt Technik, Ballannahme, Antritt und Beweglichkeit stärker als Kopfball und Härte; Außenseiter gewinnen öfter als draußen.

## Hallenfinal-Wertung
Unter **Wettbewerbe › Halle** zeigt die Box **Hallenfinal-Wertung** alle Teams mit ihren Punkten aus den Qualifikationsturnieren: Turniere, Spiele, Punkte, Tore und der **Schnitt (Ø Punkte je Spiel)**, nach dem wie in der Wirklichkeit sortiert wird (dann Tordifferenz je Spiel, dann Tore). Eine Linie trennt die **8 Hallenfinal-Plätze**; startberechtigt sind nur Vereine der beiden oberen Ligen (Gäste aus dem Ausland und Amateure stehen grau darunter). Steht das Feld, siehst du **dabei**, **Nachrücker**, **verzichtet** (Spitzenvereine sagen manchmal ab) und **verhindert** (Pflichtspiel an den Hallenfinal-Tagen); nach dem Hallenfinale die Endplatzierung. Vor dem ersten Turnier stehen alle gemeldeten Teams bei 0. In Wintern ohne Hallenfinale (vor 1988, 2002–2004) zählt die **Hallen-Wertung** nach Turniersiegen, dann Punkten. Über die kleine Auswahl rechts oben siehst du die Endwertung früherer Winter.

**Option Platzierungspunkte** (Einstellungen › Spielablauf › Qualifikation Hallenfinale): Statt des historischen Schnitts bekommt jeder Verein je Qualifikationsturnier Punkte für seine Endplatzierung – **Sieger 10, Zweiter 7, Dritter 5, Vierter 4**, Fünfter 3, Sechster 2, dahinter 1. Die Punkte werden addiert; bei Gleichstand entscheidet der Schnitt. Damit lohnt es sich, viele Turniere zu spielen und weit zu kommen; ein einziges starkes Turnier reicht meist nicht mehr. Die Wahl gilt für die Tabelle **und** für die Auswahl des Hallenfinal-Feldes; über der Tabelle steht, welche Wertung gerade gilt (Spalte **PP** = Platzierungspunkte). Archivierte Winter behalten die Wertung, mit der sie gespielt wurden. Standard bleibt der Schnitt wie in der Wirklichkeit.

## Hallenruf & Hallenkönige
Jeder Spieler, der mit einem Erstliga- oder Zweitligakader in der Halle steht, sammelt über die Winter einen **Hallenruf**: **+1 je Hallentor, +3 je Turniersieg, +5 zusätzlich je Hallenfinal-Sieg**. Die Torschützen deiner Spiele im Textmodus zählen wie gespielt; alle übrigen Tore werden nach Torgefahr in der Halle (Hallenwert, Schuss, Dribbling) auf die Feldspieler verteilt – auch bei den Turnieren, die im Hintergrund laufen. Wer zu den rund **15 besten aktiven Hallenspielern** gehört und selbst für die Halle taugt (**Hallenwert höchstens 2 unter der Stärke draußen**, Torhüter immer), gilt als **Hallenspezialist** – ein technisch schwacher Verteidiger wird es also nicht allein über die Turniersiege seiner Mannschaft – die Schwelle hängt also von der Epoche ab: In den frühen Wintern bis 1987 (wenige Turniere, kein Hallenfinale) reicht ein Ruf von etwa 6 bis 30, in der Hallenfinal-Zeit 1988–2001 braucht es meist 35 bis 60, ohne Hallenfinale ab 2002 wieder etwas weniger. Nach dem letzten Hallenwinter 2004 bleibt die Schwelle stehen, die Spezialisten werden nach und nach weniger. Die aktuelle Schwelle steht in der Fußnote der Hallenkönige. Hallenspezialisten tragen ein kleines Etikett in der Hallenkader-Auswahl, im Hallenkader der Gegner und im Spielerprofil (Karriere › Auszeichnungen, dort auch Tore, Turniere und Siege). Unter **Wettbewerbe › Halle** schaltest du die Box **Hallenfinal-Siegerliste** auf **Hallenkönige** um: die ewige Bestenliste mit Toren, Turnieren, Siegen, Hallenfinal-Siegen und Ruf (Klick auf Tore/Siege/Ruf sortiert). Spieler im Ruhestand bleiben grau in der Liste. Ältere Spielstände beginnen mit einer leeren Liste.

## Hallentraining
Von 1976 bis 2004 gibt es im Trainingsplan (Reiter **Technik**) den Baustein **Hallentraining** (mittel, Belastung 3): Fünf gegen fünf mit Bande fördert leicht **Technik, Ballannahme, Dribbling, Beweglichkeit und Antritt** – die Werte, die in der Halle zählen, aber schwächer als die Technikschulung. Volle Wirkung nur **November bis Januar**; außerhalb davon wirkt er nur halb. Dazu **Hallenform**: Jede Einheit in den 14 Tagen vor einem Hallenturnier gibt deinem Verein **+0,5 Hallenstärke, höchstens +2** (≈ 5 % mehr Torerwartung, etwa so viel wie die Stammfünf durchspielen zu lassen). Die Startseite der Hallen-Show zeigt den Bonus neben der Hallenstärke. Nach 2004 ersetzt der Trainerstab den Baustein durch die Technikschulung. KI-Vereine trainieren nicht gezielt für die Halle.

## Deine Entscheidung
Einladungen kommen Anfang November als Nachricht und stehen unter **Wettbewerbe › Halle**: **Zusage** oder **Absage**. Wer mitfährt, legst du erst am Turniertag auf der Startseite der Hallen-Show fest (ein Torwart, fünf bis sieben Feldspieler; Vorlagen Stammkräfte/Gemischt/Nachwuchs). Ist die Hallen-Show ausgeschaltet oder triffst du keine Wahl, stellt der Trainer eine gemischte Auswahl auf.
- **Vorteile:** Antrittsgeld und Prämien (Hallenfinale nominal: 1988 Sieger 40.000 DM, ab 1989 120.000 DM; Startgeld 1994 50.000, 1996 200.000, ab 1997 350.000 DM),
  Fan-Stimmung (Heimturnier), Spielpraxis und Entwicklungspunkte für Reservisten/Junge, Moral bei Turniersieg, Hallenfinal-Titel in der Vereinshistorie (+Marke, +Ansehen).
- **Nachteile:** Verletzungen durch Hallenboden und Bande (≈ 1,6 % je Spieler und Turniertag), Frische −9 und Fitness −2 je Tag, kürzere Pause,
  Konflikt mit dem Trainingslager. **Absage:** Fan-Stimmung −1 (Heimturnier −2,5, Hallenfinale −1,5) und Verärgerung – wer oft absagt, wird seltener eingeladen.

## Das Turnier spielen (Hallen-Show)
Am Turniertag deines Vereins hält die Zeit an und das Turnier öffnet sich als eigenes Fenster in der Halle
(Einstellung **Hallenturniere**: als Show spielen oder im Hintergrund wie bisher).
- **Startseite:** Format, Spielzeiten, Teilnehmer nach Hallenstärke (Klick auf einen Teilnehmer zeigt seinen **Hallenkader** – Torwart, erster Block, Wechselspieler mit Hallenwert – und als Etikett die **Kaderwahl** des Trainers: Stammkräfte, Gemischt oder Nachwuchs/Reservisten; Pfeil zurück zur Liste), Gruppen, Spielplan und dein Hallenkader. Den stellst du hier selbst zusammen: ein Torwart und fünf bis sieben Feldspieler, Klick auf eine Zeile nimmt den Spieler dazu oder heraus (Vorlagen Stammkräfte/Gemischt/Nachwuchs). Die Tabelle zeigt, was in der Halle mehr zählt als draußen: den **Hallenwert** (knapp die Hälfte Stärke, gut die Hälfte Technik, Ballannahme, Ballkontrolle, Dribbling, Wendigkeit, Antritt und Schuss) und diese Einzelwerte, dazu die Frische. Die Hallenstärke deiner Auswahl steht darüber und gilt sofort; die besten fünf Feldspieler bilden den ersten Block.
- **Spiel für Spiel:** Fremde Spiele laufen als Ergebnisse durch, die Gruppentabellen rechnen live mit. Vor jedem eigenen Spiel triffst du eine kleine Entscheidung:
  - **Ausrichtung** – defensiv (weniger Tore auf beiden Seiten), ausgewogen oder offensiv (mehr Tore auf beiden Seiten; gut, wenn du aufholen musst).
  - **Einsatz** – fliegend wechseln oder die **Stammfünf durchspielen** lassen (etwas stärker, aber die fünf werden müder: Frische −2 je Spiel, höheres Verletzungsrisiko).
  - **Schlussminute** (ab 1988) – liegst du mit ein, zwei Toren hinten, nimmst du den Torwart raus: mehr eigene Chancen, aber der Gegner trifft leichter ins leere Tor.
- **Kurzer Textmodus oder Ergebnis:** Der Textmodus zeigt rund 8–15 Szenen (Tore, Bande, Pfosten, Paraden, Zeitstrafen, Halbzeit im K.-o., Neunmeterschießen Schuss für Schuss),
  Tempo wählbar, „Nächste Szene“ per Klick oder Leertaste, „Zum Abpfiff“ springt ans Ende. Die Torerwartung ist dieselbe wie im Hintergrund – nur in Minuten zerlegt.
- **Alles simulieren** spielt jederzeit den Rest durch (eigene Spiele mit der zuletzt gewählten Entscheidung).
- **Siegerehrung:** Pokal, Endstand, deine Einnahmen, Fan-Stimmung, Frische der Hallenspieler und Verletzungen. Das Ergebnis steht danach unter **Wettbewerbe › Halle** und zählt für die Tour.
Schließt du das Spiel mitten im Turnier, öffnet es sich beim Laden wieder; ist der Turniertag vorbei, wird es im Hintergrund nachgeholt.

## KI-Vereine
Alle Vereine spielen mit: Teilnahme nach Größe, Epoche und Trainer (offensive und Jugend-Trainer lieber). Spitzenvereine schonen ab Mitte der 90er ihre Stars
und verzichten öfter auf das Hallenfinale – wie 1988, als zehn qualifizierte Vereine der 1. Liga absagten.`,
  },
  // ---------------------------------------------------------------------------
  // Verband-POKAL
  // ---------------------------------------------------------------------------
  {
    id: 'cup-overview',
    category: 'cup',
    title: 'Landespokal — Überblick & Format',
    keywords: ['pokal', 'dfb', 'ko', 'knockout', 'runde', 'finale', 'amateure', 'turnierbaum', 'bracket'],
    body: `## Landespokal
Parallel zur 1. Liga läuft der **Landespokal** als reiner **K.-o.-Wettbewerb**. Er hat eine eigene Seite (Wettbewerbe › Nationale Pokale) mit Trophäe, Turnierbaum (deine Spiele eingefärbt) und Bestenlisten.

## Teilnehmerfeld — bis zu 64 Mannschaften
Das Feld folgt dem **Pokal deines Landes** in seiner Epoche (siehe *Landespokale der Welt*):
- **Alle Vereine der beteiligten Ligen** (Deutschland: 1. und 2. Liga; England: die vier Profiligen) – die 1. Liga ist immer ganz dabei.
- **Amateure** im Anteil des echten Wettbewerbs: erzeugte Amateurvereine, Vereine tieferer Ligen und des Vereins-Pools. Deutschland 1975: 128 echte Teilnehmer, davon über die Hälfte Amateure; ab 1982/83: 18 + 20 Profis und 26 Amateure.
- Höchstens **64 Vereine**; ohne Gesetzte eine Zweierpotenz (keine Freilose).
- **Gesetzte** (z. B. Italien ab 2007/08: die besten acht) steigen erst später ein – davor spielen die übrigen Vorrunden.
- Spiele, an denen ein Verein ohne vollen Kader beteiligt ist (2. Liga, Amateure aus dem Pool), laufen im **Schnellmodell** aus der Vereinsstärke. Triffst du selbst auf so einen Verein, spielt er mit seinem echten Kader als Gast.

## Runden bis zum Titel
Die Zahl der Runden ergibt sich aus dem Feld: 64 Vereine = sechs Runden (1. und 2. Hauptrunde, Achtelfinale, Viertelfinale, Halbfinale, Finale), 32 = fünf. Das Preisgeld halbiert sich vom Finale rückwärts je Runde.

## Spielmodus je Begegnung
- **Ein Spiel entscheidet** (in Deutschland; Länder mit Hin- und Rückspiel siehe *Landespokale der Welt*). Der **zuerst gezogene Verein hat Heimrecht** – ab 1982/83 spielt ein **Amateurverein gegen Profis immer zu Hause** (siehe *Pokalauslosung*).
- Steht es nach **90 Minuten** unentschieden, folgt die **Verlängerung** (2 × 15 Minuten).
- **Bis 1990/91: Wiederholungsspiel.** Steht es auch nach 120 Minuten unentschieden, wird das Spiel **mit getauschtem Heimrecht wiederholt** (eine Woche später, über die Feiertage schon nach drei Tagen). Erst wenn auch die Wiederholung nach Verlängerung unentschieden endet, entscheidet das Elfmeterschießen. Das **Endspiel** wurde zuletzt **1977** wiederholt (Köln Rot – Berlin Blau 1:1 n. V., 1:0) – im Spiel bis 1976/77, danach Elfmeterschießen im Finale.
- **Ab 1991/92:** nach der Verlängerung direkt **Elfmeterschießen** (Best-of-5, danach „Sudden Death").
- In der Anzeige stehen **n. V.** bzw. **i. E.** hinter dem Ergebnis; Wiederholungen mit dem Ergebnis des ersten Spiels („Wdh., zuvor 1:1 n. V.“). Im Kalender steht der Wiederholungstermin nur, wenn dein Verein ein Wiederholungsspiel hat.
- Quelle: Landespokal-Regeln („replayed with the home field right reversed“, Abschaffung der Wiederholungen 1991).

## Auslosung
- **Jede Runde wird an einem eigenen Termin ausgelost** (die 1. Hauptrunde im Sommer, die Folgerunden am Wochenende nach der Vorrunde) — es gibt keinen festen Turnierpfad. Termine, Regeln und die Ziehungs-Show: *Pokalauslosung*.
- Alle Auslosungen leiten ihren Zufall aus einem **festen Pokal-Seed** ab. Derselbe Spielstart erzeugt reproduzierbar denselben Wettbewerb.`,
  },
  {
    id: 'cup-countries',
    category: 'cup',
    title: 'Landespokale der Welt — Modus je Land und Epoche',
    keywords: ['pokal', 'landespokal', 'ligapokal', 'hin- und rückspiel', 'wiederholungsspiel', 'freilos', 'gesetzt', 'finale', 'ausland', 'modus'],
    body: `## Jedes Land hat seinen eigenen Pokal
Landespokale unterscheiden sich von Land zu Land und von Jahrzehnt zu Jahrzehnt. Im Spiel hat jedes Land einen **eigenen Pokal mit landestypischem Namen** (erfunden, z. B. *Albion Cup*, *Coppa Nazionale*, *Copa Nacional*, *Coupe Nationale*) und spielt ihn **im Modus seiner Zeit**:
- **Teilnehmerfeld:** welche Profi-Ebenen mitspielen und ob Amateure dabei sind. Sehr große Pokale (England, Frankreich) spielen im Spiel die **letzten Runden mit höchstens 64 Vereinen**; die Rundennummern zählen die echten Vorrunden mit.
- **Gesetzte Vereine** steigen später ein, z. B. die besten acht Italiens im Achtelfinale (ab 2007/08), die Vereine der beiden obersten Ligen Englands erst in der Runde der letzten 64.
- **Hin- und Rückspiel:** Spanien bis 2018/19 in allen Runden außer dem Finale, Italien bis 2006/07 sogar im Finale, Österreich mit Final-Hin- und -Rückspiel bis 1988/89, Belgien und Portugal (ab 2010/11) im Halbfinale. Bei Gleichstand zählen die Auswärtstore, dann Verlängerung und Elfmeterschießen.
- **Wiederholungsspiele:** England wiederholt bis 1990/91 so lange, bis ein Sieger feststeht (im Spiel höchstens zweimal), danach ein Wiederholungsspiel; ab 2024/25 keine mehr. Deutschland bis 1990/91 (Finale bis 1976/77), Portugal bis 2001/02, Irland bis 2006/07.
- **Finalort:** fest in Berlin (ab 1984/85), London, Paris, Lissabon, Rom (ab 2007/08), Rotterdam (ab 1988/89), Brüssel, Glasgow … oder wechselnd auf neutralem Platz.
- **Nicht überall gab es einen Pokal:** Brasilien erst ab 1989, Argentinien ab 2011/12, Kolumbien ab 2008, Uruguay ab 2022 – solange es keinen gibt, wird keiner ausgespielt.

## Pokal der Liga
Einige Länder haben zusätzlich einen **Pokal nur für die Ligavereine**: England (*Floodlight Cup*, alle 92 Ligavereine, Halbfinale Hin/Rück), Schottland, Frankreich (1994/95–2019/20), Portugal (ab 2007/08), Spanien (1982–1986), Japan und Südkorea. Er wird im Hintergrund ausgespielt und steht unter Wettbewerbe › Nationale Pokale (Länderwahl) und im Ligensystem des Länderprofils; einen Europapokal-Platz vergibt er im Spiel nicht.

## Wo sehe ich das?
- **Wettbewerbe › Nationale Pokale**, Land wählen: alle Runden mit Hin- und Rückspielen bzw. Wiederholungen, Modus und Teilnehmerzahl.
- **Länderprofil › Ligensystem**: Spalte mit den Pokalen des Landes, ihrem Modus und dem letzten Sieger.
- **Editor › Wettbewerbe › Pokale**: Landespokal und Pokal der Liga je Land mit Name, Austragung und Wiederholungsregeln je Periode.

## Dein Heimatland
Dein eigener Landespokal spielt im **Modus deines Landes**: Name, Teilnehmerfeld (Ebenen, Amateure, höchstens 64 Vereine), Gesetzte mit spätem Einstieg, **Hin- und Rückspiele** (Hinspiel ohne Entscheidung, im Rückspiel zählt der Gesamtstand – bis 2020/21 mit Auswärtstoren, dann Verlängerung und Elfmeterschießen) und Wiederholungsspiele. Ein laufender Pokal aus einem älteren Spielstand wird im alten Modus zu Ende gespielt, ab der nächsten Saison gilt der neue.

## Kontinentale Pokalsieger-Wettbewerbe
Außerhalb Europas startet in den Pokalsieger-Wettbewerben jetzt der **echte Pokalsieger** des Landes; hatte das Land keinen Pokal, rückt wie bisher einer der nächsten der Tabelle nach.`,
  },
  {
    id: 'cup-draw',
    category: 'cup',
    title: 'Pokalauslosung — Termine, Regeln & Ziehungs-Show',
    keywords: ['auslosung', 'ziehung', 'losfee', 'lostopf', 'heimrecht', 'amateure', 'setzliste', 'länderschutz', 'zürich', 'genf', 'nyon', 'monaco', 'sportstudio', 'wiederholung', 'turnierbaum', 'auswärtstore', 'wiederholungsspiel', 'regeln'],
    body: `## Wann wird gelost?
Die Paarungen entstehen erst **am Tag der Auslosung** – vorher steht im Pokalbaum „Auslosung am …“, im Kalender ist der Termin eingetragen. Die Spieltermine selbst ändern sich dadurch nicht.

| Wettbewerb | Epoche | 1. Runde | Folgerunden |
|---|---|---|---|
| Landespokal | bis 2016/17 | Samstag Mitte Juli, Fernsehstudio | Samstag nach der Vorrunde |
| Landespokal | ab 2017/18 | erster Sonntag der Saison, Fußballmuseum Dortmund (historisch schon im Juni) | Sonntag nach der Vorrunde |
| Europapokal | bis 1989/90 | Anfang Juli, Zürich | Freitag nach der Vorrunde |
| Europapokal | 1990–1997 | Mitte Juli, Genf | Genf, ab 1995 Nyon |
| Europapokal | ab 1998 | Ende August, Monaco (zum Gipfelpokal) | Nyon |

Liegt zwischen zwei Europapokal-Runden die Winterpause, wird Mitte Dezember gelost. Das **Finale** wird nicht gelost: Die Halbfinalsieger stehen fest.

## Regeln der Ziehung
- **Landespokal bis 1981/82:** ein Lostopf, der zuerst gezogene Verein hat Heimrecht.
- **Landespokal ab 1982/83:** In der 1. Hauptrunde gibt es **zwei Töpfe** (Amateure, Profis); jede Paarung beginnt mit einer Amateurkugel. In allen Runden bis zum Halbfinale hat ein **Amateurverein gegen Profis Heimrecht** – auch wenn die Profikugel zuerst kam.
- **Europapokal (K.-o.-Runden):** In der ersten Runde sind die stärkeren Vereine **gesetzt** und treffen auf Ungesetzte; je Paarung entscheidet das Los, aus welchem Topf die erste Kugel kommt – der zuerst gezogene Verein hat im Hinspiel Heimrecht. **Länderschutz** in der ersten Runde (im Europa-Pokal bis 2003 auch in der zweiten): Passt die gezogene Kugel nicht, geht sie zurück in den Topf. Nach einer Gruppen- oder Ligaphase sind die **besser Platzierten gesetzt**, spielen zuerst auswärts und haben das Rückspiel daheim; Duelle aus derselben Gruppe oder demselben Land sind ausgeschlossen.
- **Gruppenauslosung:** Lostöpfe nach Stärke (in der zweiten Gruppenphase 1999–2003: Gruppensieger und Gruppenzweite), aus jedem Topf ein Verein je Gruppe, keine zwei Vereine eines Landes in einer Gruppe. Die Kugel geht in die erste Gruppe, in die sie passen darf. **Ligaphase** (ab 2024/25): Töpfe nach Stärke, jeder Verein bekommt zwei Gegner aus jedem Topf (Europa-Trophäe: einen), keine Gegner aus dem eigenen Land.

## Wie wird gespielt? (Regeln dieser Runde)
Vor jeder Ziehung zeigt der Startbildschirm die Regeln der Runde – genau so, wie das Spiel sie austrägt, und das ist das historische Vorbild der Saison (*Europapokal — Formate je Epoche*):
- **Hin- und Rückspiel** im Europapokal mit Gesamtergebnis, **Auswärtstorregel** bis 2020/21 (auch in der Verlängerung), Verlängerung und Elfmeterschießen erst im Rückspiel; Endspiele als ein Spiel (das Europa-Pokal-Finale bis 1996/97 mit Rückspiel).
- **Gruppenphase/Ligaphase** mit Punkten je Sieg, Wertung bei Punktgleichheit und wohin welcher Platz führt (auch der Wechsel in einen anderen Wettbewerb).
- **Landespokal:** ein Spiel, bis 1990/91 mit Wiederholungsspiel (Endspiel bis 1976/77), danach Verlängerung und Elfmeterschießen.
- Dazu Lostöpfe, Heimrecht, Setzliste und Länderschutz der Runde. In der ersten Runde nennt der Bildschirm das Format der Saison; Qualifikationsrunden werden im Spiel nicht ausgespielt.
- Spielstände aus älteren Versionen spielen den **laufenden** Wettbewerb noch im alten Modus (ein Spiel je Runde) zu Ende – der Startbildschirm sagt das dann so.

## Die Ziehungs-Show
Am Auslosungstag hält die Zeit an und die Show öffnet im Vollbild mit dem **Startbildschirm** (Wettbewerb, Runde, Termin, Ort, Regeln). Die Ziehung beginnt erst mit **Auslosung beginnen** unten rechts (oder Leertaste/Enter); **Sofort anzeigen** daneben (Esc) springt gleich zur Übersicht. Auf dem Startbildschirm stehen die Vereine groß, die Regeln der Runde kompakt darunter. Die Show sieht aus wie eine **Gala**: Scheinwerfer, Lichtwände, in der Mitte eine Karte mit Pokal und Titel. Oben steht der **Lostopf** als Raster aller Teilnehmer (bei mehreren Töpfen je Topf eine Reihe). Wird ein Verein gezogen, verschwindet er aus dem Raster – sein Feld bleibt leer, nichts verrutscht – und taucht unten in der **Paarungsliste „Heim – Gast“** auf; die neue Zeile leuchtet kurz auf. Darunter ordnet das Kommentarband ein („Ein Kracher!“, „Der Amateurverein hat Heimrecht“); der Knopf unten rechts holt die nächste Kugel, nach der Ziehung heißt er **Weiter** und schließt die Show. Ort und Sendung (Fernsehstudio der 70er, TV-Studio, Fußballmuseum, Verbandssaal, Gala in Monaco) stehen oben links. Am Ende steht **dein Los**: Gegner, Termin, Heim/Auswärts und der Stärkevergleich; ein Klick aufs Wappen öffnet das Vereinsprofil.
- **Tempo** langsam/normal/schnell (etwas ruhiger als früher: eine Ziehung dauert rund 30 % länger), **Pause** (Leertaste), **Bis zu meiner Ziehung**, **Sofort anzeigen** (Esc; Esc in der Zusammenfassung schließt).
- **Nach der Ziehung** oben drei Reiter: **Dein Los** (bzw. das Topspiel, wenn dein Verein nicht dabei ist), **Alle Paarungen** (Gastgeber des Hinspiels links, Land bzw. Amateur/Profi, Stärke, dein Verein hervorgehoben) und **Turnierbaum** (bisherige K.-o.-Runden mit Hin- und Rückspiel klein und Gesamtstand fett, n. V./i. E./Auswärtstore, die neue Runde, spätere Runden noch offen). Weil jede Runde neu gelost wird, ordnet der Baum die gespielten Begegnungen nachträglich so, dass die Sieger zu ihrer nächsten Paarung führen; er beginnt mit der ersten Runde nach Gruppen-, Ligaphase oder Zwischenrunde.
- **Gruppenauslosung:** Die Kugeln füllen unten die Gruppen (feste Plätze); am Ende **Deine Gruppe** (bzw. **Deine Gegner** in der Ligaphase) und **Alle Gruppen** (bzw. **Alle Töpfe**).
- Wer reduzierte Bewegung im System eingestellt hat, sieht die Ziehung ohne rollende Kugeln.
- **Einstellungen › Fenster & Shows › Pokalauslosung:** *Immer* (Standard), *Mit eigenem Verein* oder *Nur Nachricht*; darunter das Tempo der Ziehung. Eine Nachricht mit allen Paarungen kommt in jedem Fall.
- **Wiederholung:** In *Wettbewerbe › Nationale Pokale › Landespokal* und im Reiter des Europapokals unter *International* steht an jeder gelosten Runde der Knopf **Auslosung**. Auf dem Startbildschirm führt **Sofort anzeigen** zu Paarungen und Turnierbaum, ohne die Ziehung erneut abzuspielen.
- Spielstände aus früheren Versionen: Die laufende Saison wird wie bisher direkt nach der Vorrunde gelost; die Show gibt es ab der nächsten Saison.`,
  },
  {
    id: 'cup-flow',
    category: 'cup',
    title: 'Pokal — Ablauf, Termine & dein Spiel',
    keywords: ['pokal', 'termin', 'englische woche', 'mittwoch', 'textmodus', 'simulieren', 'kalender', 'nachricht'],
    body: `## Termine (englische Wochen)
- Die Pokalrunden liegen **unter der Woche** und sind **kollisionsfrei zu den Liga-Spieltagen** geplant.
- Fällt ein Wunschtermin auf einen Ligaspieltag (oder zu dicht an die Vorrunde), wird er **tageweise verschoben**, bis er frei ist.
- Jede Runde erzeugt ein eigenes **Kalender-Ereignis**; an deinem Pokalspiel hält das Spiel automatisch an.

## Dein Pokalspiel
- Steht dein Verein in einer Runde, öffnet sich dein Spiel im **Textmodus** (wie in der Liga) — mit Tempo-Wahl, **Pause** und **„Spiel simulieren"** (Überspringen).
- Verlängerung und Elfmeterschießen werden **im Textticker mitverfolgt**.
- Über den Turnierbaum kannst du jede bereits gespielte Begegnung als **Spielbericht** erneut öffnen.

## CPU-Begegnungen
- Alle anderen Begegnungen einer Runde werden **automatisch simuliert** (mit der Aufstellungs-KI).
- Ergebnisse und Weiterkommen erhältst du als **Nachricht** in der Kategorie **Pokal**; die Auslosung der nächsten Runde folgt am Auslosungstag (Nachricht und – je nach Einstellung – Ziehungs-Show).

## Preisgeld & Einnahmen
- **Rundenabhängiges Preisgeld** (pro gewonnener Begegnung, in DM von 1975, später × Wirtschaftsskala):

| Runde | Prämie |
|---|---|
| 1. Hauptrunde | 7.500 DM |
| Achtelfinale | 15.000 DM |
| Viertelfinale | 30.000 DM |
| Halbfinale | 60.000 DM |
| Finale | 120.000 DM |

- Zusätzlich verbucht der **Ausrichter** (Heimrecht) die **Heimspiel-Einnahmen** aus Eintritt, Fanartikeln und TV-Geldern (etwas höher als in der Liga).

## Persistenz
- Der Pokal ist Teil des Spielstands. **Ältere Spielstände** ohne Pokal werden beim Laden **automatisch nachgerüstet** (das Teilnehmerfeld und die Runden werden ab dem aktuellen Datum neu angelegt), ohne den Spielstand zu beschädigen.`,
  },
  // ---------------------------------------------------------------------------
  // EUROPAPOKAL
  // ---------------------------------------------------------------------------
  {
    id: 'euro-overview',
    category: 'euro',
    title: 'Europapokal — Die Wettbewerbe',
    keywords: ['europapokal', 'europa', 'landesmeister', 'meisterliga', 'pokalsieger', 'uefa', 'europa-liga', 'konferenz-liga', 'ec', 'cwc', 'international', 'europacup'],
    body: `## Drei Wettbewerbe, die sich wandeln
Parallel zur Liga und zum Landespokal laufen die europäischen Wettbewerbe der jeweiligen Zeit (Seite **Wettbewerbe › International**, je Wettbewerb der gewählten Saison ein Reiter mit dem Namen der Epoche, danach Europäischer Gipfelpokal, Welt und Fünfjahreswertung; Wettbewerbe, die es in der Saison nicht gibt, fehlen):

| Fach | bis | danach |
|---|---|---|
| Pokal der Landesmeister | 1991/92 | **Meisterliga** (ab 1992/93, Gruppenphase schon ab 1991/92, Ligaphase ab 2024/25) |
| Pokal der Pokalsieger | 1998/99 | ruht bis 2020/21, ab 2021/22 **Europa-Trophäe** |
| Europa-Pokal | 2008/09 | **Kontinental-Liga** (ab 2009/10) |

Formate, Feldgrößen und Weiterleitungen je Saison: *Europapokal — Formate je Epoche*.

## Ausländische Teilnehmer
- In der **ersten Saison** stammen die ausländischen Klubs aus dem Datensatz (\`src/data/europe.ts\`), angelehnt an die Spitzenvereine des Jahres 1975, mit erfundenen Namen in Landessprache (z. B. Madrid Blanco, Liverpool Albion, Torino Bianconera – siehe *Vereinsnamen in Landessprache*).
- **Ab der zweiten Saison** qualifizieren sich die Auslandsvereine sportlich über ihre eigenen Ligen (siehe **Europa im Hintergrund**) – mit so vielen Vereinen, wie das Format der Saison braucht (bis zu 48 im Europa-Pokal).
- Ihre **Stärke** liegt auf der Skala ~55–82. Sie werden als leichte Einträge geführt; einen vollen Kader bekommen sie, sobald sie deinem Verein zugelost werden.

## Erste Saison 1975/76 — feste historische Starter
- **Landesmeister-Pokal:** Mönchengladbach (Meister 1974/75)
- **Pokalsieger-Pokal:** Frankfurt Rot (Landespokalsieger 1974/75)
- **Europa-Pokal:** Berlin Blau, Offenbach, Duisburg (Ligaplätze 2–4)

Ab 1976/77 werden die deutschen Teilnehmer aus dem Spielstand ermittelt (siehe **Qualifikation**).`,
  },
  {
    id: 'euro-formats',
    category: 'euro',
    title: 'Europapokal — Formate je Epoche',
    keywords: ['format', 'gruppenphase', 'ligaphase', 'hinspiel', 'rückspiel', 'auswärtstore', 'auswärtstorregel', 'zwischenrunde', 'play-offs', 'sechzehntelfinale', 'gruppendritte', 'meisterliga', 'konferenz-liga', 'europa-liga'],
    body: `## Hin- und Rückspiel
- Alle K.-o.-Runden mit **Hin- und Rückspiel**; das **Gesamtergebnis** entscheidet. Das Rückspiel hat der Gegner des Hinspiels daheim.
- **Auswärtstorregel bis 2020/21:** Bei gleichem Gesamtergebnis kommt weiter, wer mehr Tore auswärts erzielt hat – auch Tore in der Verlängerung des Rückspiels zählen. Seit 2021/22 abgeschafft (Beschluss des Europaverbands vom 24.06.2021).
- **Verlängerung und Elfmeterschießen nur im Rückspiel**, das Hinspiel endet nach 90 Minuten.
- **Endspiele** als ein Spiel (Landesmeister/Meisterliga, Pokalsieger, Europa-Trophäe); das **Europa-Pokal-Finale bis 1996/97 mit Hin- und Rückspiel**, ab 1997/98 ein Spiel.
- Im Textmodus steht beim Rückspiel unter dem Spielstand **Hinspiel, Gesamtstand** und wer gerade (auch durch Auswärtstore) vorn liegt.

## Formate im Spiel
| Saison | Meisterliga / Landesmeister | Europa-Pokal / Kontinental-Liga | Pokalsieger / Europa-Trophäe |
|---|---|---|---|
| 1975/76–1990/91 | 16 Teams, K.-o. ab Achtelfinale | 32 Teams, K.-o., Finale Hin/Rück (bis 1996/97) | 16 Teams, K.-o. |
| 1991/92–1992/93 | 2. Runde (16), zwei Vierergruppen, Gruppensieger ins Finale | wie oben | wie oben |
| 1993/94 | 2. Runde, zwei Vierergruppen, Halbfinale als ein Spiel beim Gruppensieger | wie oben | wie oben |
| 1994/95–1996/97 | vier Vierergruppen, die ersten zwei ins Viertelfinale | wie oben | wie oben |
| 1997/98–1998/99 | sechs Vierergruppen, Sieger + zwei beste Zweite ins Viertelfinale | Finale ein Spiel | letzte Saison 1998/99 |
| 1999/00–2002/03 | zwei Gruppenphasen (8 und 4 Gruppen), Dritte → 3. Runde Europa-Pokal | 48 Teams ab 2. Runde, 3. Runde mit 8 Gruppendritten | – |
| 2003/04 | acht Gruppen, Achtelfinale, Dritte → 3. Runde Europa-Pokal | wie oben (3. Runde im Februar) | – |
| 2004/05–2008/09 | acht Gruppen, Achtelfinale, Dritte → Sechzehntelfinale | acht Fünfergruppen (4 Spiele), Platz 1–3 + 8 Dritte → Sechzehntelfinale | – |
| 2009/10–2020/21 | wie oben | zwölf Vierergruppen, Platz 1–2 + 8 Dritte → Sechzehntelfinale | – |
| 2021/22–2023/24 | acht Gruppen, Dritte → Zwischenrunde Kontinental-Liga | acht Gruppen: Sieger → Achtelfinale, Zweite → Zwischenrunde gegen Dritte der Meisterliga, Dritte → Europa-Trophäe | acht Gruppen: Sieger → Achtelfinale, Zweite → Zwischenrunde gegen Dritte der Kontinental-Liga |
| ab 2024/25 | Ligaphase 36 Teams, 8 Spiele; 1–8 Achtelfinale, 9–24 Play-offs | Ligaphase 36 Teams, 8 Spiele | Ligaphase 36 Teams, 6 Spiele |

Nach 2026 bleibt das letzte Format bestehen.

## Gruppen und Ligaphase
- **Punkte:** Sieg 2 Punkte bis 1994/95, danach 3. Unentschieden 1 Punkt.
- **Wertung bei Punktgleichheit:** bis 1998/99 Tordifferenz, Tore, Auswärtstore; 1999/00–2023/24 zuerst der **direkte Vergleich** (Punkte, Tordifferenz, Tore, Auswärtstore), dann Tordifferenz und Tore; in der Ligaphase Tordifferenz, Tore, Auswärtstore, Siege, Auswärtssiege. Zuletzt entscheidet im Spiel die Stärke (statt Koeffizient/Los).
- Spieltage liegen im Kalender (meist Mittwoch, Kontinental-Liga und Europa-Trophäe donnerstags), kollisionsfrei zu Liga und Landespokal.
- In *Wettbewerbe › International* zeigt die Ansicht **Gruppen** bzw. **Ligaphase** alle Tabellen: grün = weiter, gedämpft grün = Zwischenrunde/Play-offs, grau = Wechsel in einen anderen Wettbewerb. Unter **Runden** stehen die Spiele je Spieltag.

## Vereinfachungen
- Qualifikations- und frühe Runden werden nicht ausgespielt; das Feld beginnt mit der Runde der Tabelle (z. B. Landesmeister bis 1990/91 im Achtelfinale).
- Startplätze nach dem Rang Deutschlands in der Fünfjahreswertung des Spiels, nicht nach der echten Liste des Europaverbands jedes Jahres; kein Extraplatz für den Titelverteidiger.
- Quellen und Details: \`src/data/euroFormats.ts\`.`,
  },
  {
    id: 'euro-qualification',
    category: 'euro',
    title: 'Europapokal — Qualifikation & Startplätze',
    keywords: ['qualifikation', 'meister', 'vizemeister', 'pokalsieger', 'finalist', 'kaskade', 'startplätze', 'rang', 'koeffizient'],
    body: `## Deutsche Startplätze (ab 1976/77)
Wie viele deutsche Vereine starten, hängt vom **Rang Deutschlands** in der Fünfjahreswertung des Spiels ab (siehe *Europa im Hintergrund*):

| Saison | Meisterliga | Europa-Pokal / Kontinental-Liga (inkl. Pokalsieger ab 1999) | Pokalsieger / Europa-Trophäe |
|---|---|---|---|
| bis 1996/97 | 1 (Meister) | Rang 1–3: 4, Rang 4–8: 3, sonst 2 | 1 (Pokalsieger) |
| 1997/98–1998/99 | Rang 1–8: 2 | wie oben | 1 |
| 1999/00–2017/18 | Rang 1–3: 4, Rang 4–6: 3, sonst 2 | Rang 1–6: 3 | – |
| ab 2018/19 | Rang 1–4: 4 | 2 (ab 2021/22) | 1 (ab 2021/22) |

- **Meisterliga:** die ersten Plätze der 1. Liga.
- **Pokalsieger-Pokal (bis 1998/99):** der Landespokalsieger; ist er schon in der Meisterliga, der Pokalfinalist, sonst der nächste Ligaplatz. Ab 1999/00 spielt der Pokalsieger im Europa-Pokal bzw. in der Kontinental-Liga.
- **Europa-Pokal / Kontinental-Liga, Europa-Trophäe:** die nächsten Ligaplätze. Kein Verein ist doppelt qualifiziert; die Plätze kaskadieren nach unten.

## Wechsel zwischen den Wettbewerben
Gruppendritte der Meisterliga spielen 1999/00–2023/24 im Europa-Pokal bzw. in der Kontinental-Liga weiter, Gruppendritte der Kontinental-Liga 2021/22–2023/24 in der Europa-Trophäe (Tabelle in *Formate je Epoche*). Ab 2024/25 gibt es keinen Wechsel mehr.`,
  },
  {
    id: 'euro-simulation',
    category: 'euro',
    title: 'Europapokal — Simulation, Bestenlisten, Einnahmen & Prämien',
    keywords: ['simulation', 'kader', 'stärke', 'preisgeld', 'prämie', 'startgeld', 'tabelle', 'zone', 'matchengine', 'bestenliste', 'torschützen', 'belastung'],
    body: `## Wie gespielt wird
- **Spiele deines Vereins** (Hin- und Rückspiel, Gruppenspiele) laufen über die **volle Match-Engine** mit Textmodus. Ausländische Gegner bekommen beim Zulosen einmalig einen vollen Kader passend zu ihrer Stärke.
- **Alle anderen Europapokalspiele** laufen im Hintergrund: Tore nach Stärke mit Heimvorteil (früher größer als heute), dazu **Torschützen, Vorlagen, Karten, Einsätze und Zu-null-Spiele**. Deutsche Vereine nehmen ihre echten Spieler, Auslandsvereine einen festen Kurzkader von 16 Spielern, der sich über die Jahre erneuert.
- Deshalb zählen die **Bestenlisten** je Wettbewerb **alle Spiele** – auch Gruppenspiele und Spiele ohne deutsche Beteiligung. Statistik je Wettbewerb getrennt (wer als Gruppendritter wechselt, hat zwei Einträge).

## Einnahmen & Prämien
- **Jedes Heimspiel** bringt Einnahmen (Eintritt je Platzkategorie, Fanartikel, Catering, TV) – im K.-o.-Modus also zwei Spiele je Runde, in der Gruppe drei Heimspiele. Das gilt für alle deutschen Vereine.
- **Startgeld** zu Saisonbeginn (stark steigend mit Meisterliga und Ligaphase, siehe Finanzen).
- **Prämie je gewonnener K.-o.-Runde** (DM von 1975 × Wirtschaftsskala; Finale 120.000, Halbfinale 60.000, Viertelfinale 30.000, Achtelfinale 15.000, davor 10.000 bzw. 8.000 – in den anderen Wettbewerben 80 %; ab 1992 in der Meisterliga bis zum Fünffachen).
- **Prämie je Sieg/Unentschieden in Gruppe und Ligaphase** nach den Verteilungen des Verbands: Meisterliga 2005/06 321.000/161.000 €, 2009/10 800.000/400.000 €, 2016/17 1,5 Mio./500.000 €, 2024/25 2,1 Mio./700.000 €; Kontinental-Liga 2010/11 140.000/70.000 €, 2018/19 570.000/190.000 €, ab 2024/25 450.000/150.000 €; Europa-Trophäe 400.000/133.000 €. Davor im Spiel zurückgerechnet (Annahme).

## Belastung
Jedes Europapokalspiel kostet Frische und bewegt die Form – bei dir wie bei den KI-Vereinen. Mit Hin- und Rückspiel und sechs bis acht Gruppenspielen kommen deutlich mehr englische Wochen zusammen als früher.

## Nachrichten
- **Auslosung, Hinspiel, Rückspiel, Gruppenspiel und Gruppen-Abschluss** melden sich nur, wenn dein Verein beteiligt ist; europäische Titelträger erscheinen als Chronik-Notiz.

## Europapokal-Plätze in der Tabelle
Die Tabelle der 1. Liga markiert die Plätze, die in den Europapokal führen: oben der Meister für den Landesmeister-Pokal bzw. die Meisterliga, darunter die weiteren Startplätze. Wie viele es sind, hängt von der Fünfjahreswertung deines Landes ab (siehe *Qualifikation & Startplätze*). Der **Pokalsieger-Pokal** hängt am **Landespokal**, nicht an der Ligatabelle — dafür gibt es keine eigene Tabellenzone.

## Alte Spielstände
Ein laufender Europapokal aus einer älteren Version spielt bis Saisonende im alten Modus (ein Spiel je Runde); ab der nächsten Saison gilt das historische Format.`,
  },
  {
    id: 'euro-world',
    category: 'euro',
    title: 'Europa im Hintergrund — Auslandsligen & Koeffizienten',
    keywords: ['europa', 'ausland', 'ligen', 'koeffizient', 'fünfjahreswertung', 'meister', 'pokalsieger', 'teilung', 'sperre', 'welt'],
    body: `## Alle großen Ligen Europas laufen mit
Alle Länder Europas mit je **1. und 2. Liga** laufen mit. Jeder Auslandsverein ist nur ein schlanker Eintrag (Name, Stadt, Land, Stärke, Farben) – erst wenn dein Verein gegen ihn spielt, entsteht ein voller Kader. Eine komplette Europa-Saison kostet nur Millisekunden, damit das Spiel auch nach Jahrzehnten flüssig bleibt.

## Spieltag für Spieltag
- Jede Auslandsliga spielt **Hin- und Rückrunde, jeder gegen jeden**, an festen Spieltagen von Mitte August bis Ende Mai (sonntags; lange Ligen zusätzlich mittwochs).
- Jedes Spiel wird einzeln entschieden: Tore nach **Vereinsstärke mit Heimvorteil** und Zufall. Die Tabelle zählt nach der **Punkteregel des Landes** (2 oder 3 Punkte je Sieg), dann Tordifferenz und Tore.
- Der **Heimvorteil** folgt dem Land und dem Jahrzehnt (echte Erstligaspiele seit 1970): In Spanien und Frankreich gewannen die Gastgeber in den Siebzigern fast 60 % ihrer Spiele, heute sind es überall rund 40–45 %.
- Vereinfacht gegenüber deiner Liga: keine Kader, keine Spielereignisse – deshalb keine Torschützen oder Karten, aber volle Tabellen (gesamt, heim, auswärts, Form), Stand nach jedem Spieltag und alle Begegnungen unter **Wettbewerbe › Liga**.
- Die Endtabelle entscheidet über **Meister, Europapokal-Starter, Auf- und Abstieg**.
- **Auf- und Abstieg:** 3 Vereine je Richtung (2 in kleinen Ligen).
- **Landespokal** jedes Landes: K.-o.-Turnier, Außenseiter gewinnen manchmal.

## Wie sich Vereine entwickeln
- Jeder Verein hat eine **Größe** (Stadt, Tradition, Wirtschaftskraft). Sie zieht seine Stärke langfristig an und wächst mit Titeln und Europapokal-Erfolgen – kehrt aber langsam zur natürlichen Größe zurück. Auch die natürliche Größe verschiebt sich über Jahrzehnte ein wenig (Aufschwung einer Stadt, Investoren, Niedergang), damit Dynastien kommen und gehen.
- Ein **Generationen-Zyklus** sorgt für goldene und magere Jahre: Auch große Vereine erleben Durststrecken, kleine Vereine haben ihre Glanzzeit.
- Das **Niveau der Länder** verschiebt sich über die Jahrzehnte (z. B. wird England ab den 1990ern stärker, Osteuropa schwächer).

## Koeffizienten (Fünfjahreswertung)
- Jede Europapokal-Saison bringt Punkte: 1 für die Teilnahme, 2 je gewonnener K.-o.-Runde, 1 je Sieg und 0,5 je Unentschieden in Gruppe/Ligaphase, 2 Bonus für den Titel. Der Landeswert ist der Schnitt der Starter eines Landes, summiert über die **letzten fünf Saisons**.
- Danach richten sich die Startplätze (Tabelle in *Qualifikation & Startplätze*): Meister der bestplatzierten Länder, ab 1997/98 auch Zweite und Dritte der Spitzenländer in der Meisterliga, Pokalsieger im Pokalsieger-Pokal (ab 1999/00 im Europa-Pokal), dazu die nächsten Plätze nach Rang. Wie viele Auslandsvereine starten, richtet sich nach dem Format der Saison.
- Auch für **Deutschland** wird der Koeffizient mitgeführt.

## Geschichte
- **Sperre englischer Vereine** 1985/86 bis 1989/90.
- **Staatenteilungen:** 1992 zerfallen die Sowjetunion (Russland, Ukraine) und Jugoslawien (Serbien, Kroatien), 1993 die Tschechoslowakei (Tschechien, Slowakei). Vereine wechseln anhand ihrer Stadt in die neuen Ligen, fehlende Plätze füllen neue Vereine auf.
- Alle Vereinsnamen sind erfunden (Stadt, ggf. mit Farbe).`,
  },
  // ---------------------------------------------------------------------------
  // CHRONIK & EPOCHEN
  // ---------------------------------------------------------------------------
  {
    id: 'chronicle-overview',
    category: 'chronicle',
    title: 'Chronik & Epochen — Überblick',
    keywords: ['chronik', 'epoche', 'timeline', 'meilenstein', 'geschichte', 'regel', '1975', 'zeitleiste'],
    body: `## Was ist die Chronik?
Das Spiel beginnt im gewählten Startjahr und lässt den Fußball deines Heimatlandes über die Jahrzehnte
historisch mitwachsen. Alle großen Regel-, Wettbewerbs-, Rechts-, Technik- und Wirtschafts-**Meilensteine** sind in
einer zentralen **Chronik** hinterlegt – als großes Fenster über den Menüpunkt **„Fußball-Chronik“**
im Menü Wettbewerbe.

Die vollständige Zeitleiste ist **auch hier im Wiki** ein eigenes Kapitel: **„Chronik der Epochen – Historische
Zeitleiste"** (Jahrzehnte, Markierung **Heute**, erreichte/aktuelle/bevorstehende Meilensteine). Die **Wiki-Suche**
durchsucht dabei auch alle Meilensteine (z. B. „Bosman“, „1995“, „Halle“) und zeigt in der Zeitleiste nur die
Treffer; unter jedem Meilenstein führen **„Im Wiki:“**-Verweise zu den Artikeln über die Spielmechanik dahinter
(z. B. Bosman-Urteil → Verträge, Meisterliga → Europapokal). Aus dem Kapitel öffnest du das große Fenster, aus dem
Fenster mit **„Im Wiki mit Verweisen lesen“** wieder das Kapitel.

## Wie Meilensteine ausgelöst werden
Jeder Meilenstein ist einer **Auslöse-Saison** zugeordnet. Sobald diese Saison beginnt (Button **„▶ Neue Saison"**),
- erscheint eine **Meilenstein-Nachricht** im Postfach (Kategorie *Meilenstein*),
- und – falls hinterlegt – wird ein **Spiel-Effekt** angewendet (z. B. Umstellung des Punktesystems, Freischalten eines Features).

In der Chronik siehst du alle Ereignisse chronologisch: **erreichte** (), das **aktuelle** und **bevorstehende**
Meilensteine – jeweils mit Jahr, Saison, Kategorie und Beschreibung.

## Welche Meilensteine du siehst
Die Chronik ist **international**: Spielregeln, Reglement des Welt- und Europaverbands und Technik gelten überall.
**Nationale Ereignisse** (z. B. Privatfernsehen 1988, Hallenpokal, 50+1) erscheinen nur, wenn dein Heimatland
passt. Die **3-Punkte-Regel** kommt in jedem Land in seinem eigenen Jahr (England 1981/82, die meisten Länder
1995/96). Einträge mit dem Zusatz **„fiktive Zukunft“** gibt es nur, wenn beim Spielstart **Zukünftige
Regeländerungen** an ist (siehe „Zukünftige Regeländerungen“).

## Regeln mit Wirkung im Spiel (Auswahl)
| Saison | Meilenstein | Wirkung |
|---|---|---|
| **1979/80** | Sperre nach Gelben Karten | nach jeder fünften Gelben in der Liga ein Spiel Pause |
| **1990/91** | Notbremse heißt Rot | klare Torchance verhindert = Platzverweis |
| **1991/92** | Gelb-Rote Karte | zweite Verwarnung = Platzverweis und Sperre |
| **1991/92** | 3+2-Regel im Europapokal | Ausländer auf dem Spielberichtsbogen begrenzt |
| **1992/93** | Rückpassregel | Torwart darf Rückpass nicht mehr aufnehmen |
| **1995/96** | 3-Punkte-Regel, drei Wechsel, Bosman-Urteil | Tabelle, Bank mit sieben Plätzen, ablösefreie Wechsel |
| **2006/07** | Lokal ausgebildete Spieler | Kaderliste 25, Pflichtplätze für Eigengewächse |
| **2011/12** | Finanzielles Fairplay | Verlustgrenze über drei Saisons, sonst Transfersperre |
| **2016/17** | Regelreform | Notbremse im Strafraum meist nur Gelb |
| **2017/18** | Video-Assistent | Überprüfungen, längere Nachspielzeit |
| **2020/21** | Fünf Wechsel | in drei Unterbrechungen, neun Plätze auf der Bank |
| **2022/23** | Neue Leihregeln | Höchstzahl ver- und ausgeliehener Profis |
| **2023/24** | Nachspielzeit genau erfasst | rund zwei Minuten mehr Nachspielzeit je Spiel |
| **2023/24** | Kaderkostenquote im Europapokal | 90 %, 2024/25 80 %, ab 2025/26 70 % des Umsatzes |

## Neue Saison starten
Am Saisonende wird aus dem **„Weiter"-Button** oben rechts ein **„▶ Neue Saison"-Button**. Ein Klick erzeugt Spielplan,
Tabelle, Kalender und Landespokal der Folgesaison neu, zählt das Saison-Label hoch und löst die fälligen Chronik-Meilensteine
aus. Kader, Finanzen und Jugendakademien bleiben erhalten (der Nachwuchs rückt am 1. Juli automatisch nach).

## Für Entwickler: erweiterbar
Die Chronik liegt als zentrale, leicht erweiterbare Datenstruktur in \`src/data/timeline.ts\` (Array \`TIMELINE\`). Ein neuer
Meilenstein ist einfach ein weiterer Eintrag mit \`season\`, \`type\`, \`title\`, \`description\` und optionalem \`effect\`
(\`pointSystem\`, \`attendanceBoost\`, \`rules\` für Regeländerungen mit Wirkung), \`countries\` für nationale
Ereignisse und \`fictional\` für die erfundene Zukunft. \`ruleChangesAt(jahr)\` liefert die gültigen Regeländerungen
(Match-Engine \`eraRules\`, Lizenz \`checkLicense\`).`,
  },
  {
    id: 'chronicle-future-rules',
    category: 'chronicle',
    title: 'Zukünftige Regeländerungen',
    keywords: ['zukunft', 'fiktiv', 'regeln', 'zeitstrafe', 'blaue karte', 'einkick', 'challenge', 'kaderkostenquote', 'gehaltsquote', 'kopfverletzung'],
    body: `## Die Option beim Spielstart
Im letzten Schritt „Feinschliff“ wählst du, ob es **Zukünftige Regeländerungen** gibt (Standard: an). Die Wahl gilt
für das ganze Spiel. Bis zur Saison 2026/27 folgt die Chronik der echten Geschichte. Danach erfindet das Spiel
plausible Änderungen – sie stehen als **„fiktive Zukunft“** in der Chronik und wirken wirklich.

| Saison | Regel | Wirkung |
|---|---|---|
| **2027/28** | Trainer-Challenge | zwei Videobeweise je Trainer, längere Nachspielzeit |
| **2028/29** | Kopfverletzungs-Wechsel wird Pflicht | Gehirnerschütterung = raus, der Wechsel zählt nicht |
| **2029/30** | Blaue Karte: Zeitstrafe | etwa jede fünfte Verwarnung = zehn Minuten Unterzahl (Torhüter ausgenommen) |
| **2030/31** | Streit um eine geschlossene Europaliga | erweiterte Meisterliga |
| **2033/34** | Einkick statt Einwurf | etwas mehr Tore |
| **2034/35** | Kaderkostenquote für alle Profivereine | 70 % des Umsatzes für jeden Verein der Liga, statt Verlustgrenze |
| **2038/39** | Klimaauflagen für Stadien | – |
| **2042/43** | Weltweite Streaming-Rechte | – |

Mehr als **fünf Wechsel** gibt es nie – auch Kopfverletzungs-Wechsel zählen zu dieser Obergrenze.

## Ausgeschaltet
Ohne Zukunftsregeln bleibt es dauerhaft bei den Regeln der Saison 2026/27: fünf Wechsel, Kaderkostenquote nur im
Europapokal. Fiktive Ereignisse erscheinen weder als Nachricht noch im Briefing oder in der Chronik.`,
  },
  {
    id: 'chronicle-three-point',
    category: 'chronicle',
    title: 'Punktesystem & die 3-Punkte-Regel (1995/96)',
    keywords: ['punkte', '3-punkte', 'drei punkte', 'tabelle', '1995', 'punktesystem', 'sieg'],
    body: `## 2 Punkte bis 1994/95, 3 Punkte ab 1995/96
Das Punktesystem ist **historisch automatisch** und **nicht mehr manuell wählbar**. Zum Spielstart 1975/76 gilt die
klassische **2-Punkte-Regel** (Sieg 2, Remis 1) – und sie bleibt bis einschließlich Saison **1994/95** aktiv.

Mit Beginn der Saison **1995/96** stellt die Chronik automatisch auf die **3-Punkte-Regel** um: **3 Punkte** pro Sieg,
weiterhin **1** für ein Remis. Andere Heimatländer stellen in ihrem eigenen Jahr um (z. B. England 1981/82); die Chronik
zeigt den Wechsel dann in diesem Jahr.

## Reale Auswirkung auf die Tabelle
Die Umstellung ist **kein reiner Text**: Beim Auslösen des Meilensteins wird das aktive Punktesystem gesetzt **und die
Tabelle sofort neu berechnet** (\`calculateTable\`). Ab diesem Zeitpunkt werden alle Siege in der Tabellenrechnung mit
3 Punkten gewertet, was Offensivfußball belohnt und die Platzierungen spürbar verändern kann.`,
  },
  {
    id: 'chronicle-economy',
    category: 'chronicle',
    title: 'Steigende Finanzbasis & Währungen',
    keywords: ['wirtschaft', 'finanzbasis', 'economyscale', 'dm', 'euro', 'währung', '1995583', 'inflation', 'sponsoring'],
    body: `## Warum steigt das Geld über die Jahre?
Der Profifußball ist 1975 finanziell winzig gegenüber heute. Damit die Finanzen glaubhaft mitwachsen, führt das Spiel
einen **Wirtschafts-Index** (economyScale) über eine **Makro-Erlöskurve** (\`src/engine/economy.ts\`).

- **Stützwerte:** historische Größenordnungen der 1. Liga-Gesamterlöse (1975 → 2030) bilden Ankerpunkte.
- **Zwischen den Ankern:** **geometrische Interpolation** \`R(y) = R0 · (R1/R0)^((y−y0)/(y1−y0))\` — gleichmäßiges prozentuales Wachstum.
- **Nach 2030 (Projektion):** jährliche Fortschreibung mit ~**+3,7 %** Basiswachstum, gedämpft durch eine
  **Sättigung** \`d_sat = 0,035 · R/(R + 12 Mrd €)\` und überlagert von deterministischen **±3 %-Schocks** je Jahr.

Aus der Kurve ergibt sich der Skalierungsfaktor: **1975 ≈ 1×**, **2001 ≈ 17×**, **2010 ≈ 29×**, **2030 ≈ 130×**.

## Worauf wirkt der Index?
Vereinseinnahmen **und** Fixkosten skalieren gemeinsam mit \`economyScale(Jahr)\`, damit das gesamte Finanz-Niveau
mitwächst, ohne die Vereine unrealistisch reich werden zu lassen:
- Heimspiel: Ticket-, Fanartikel-, TV-Erlöse und Leistungsprämie
- Monatsabschluss: Sponsoring, Platzierungsbonus, Gehälter, Stab, Stadionunterhalt, Trainingsbetrieb, sonstige Kosten

Das Niveau 1975 ist recherchiert (Verein der 1. Liga ≈ 4,5 Mio. DM Umsatz). Mit dem Index ergibt sich für einen mittleren Verein der 1. Liga etwa
1985 ≈ 11 Mio. DM, 1995 ≈ 30–35 Mio. DM, 2005 ≈ 45 Mio. €, 2015 ≈ 90 Mio. € und 2024 ≈ 220 Mio. €.

## Währungen der Länder
Interne Beträge bleiben **nominal in DM**; die Anzeige rechnet in die Währung des Heimatlands am jeweiligen Tag um (Stichtage der Euro-Einführungen, Währungsreformen und Streichungen von Nullen, Kurse als Jahresmittel). In Deutschland heißt das: bis 2001 D-Mark, ab 2002 Euro zu 1,95583\u2060 DM. Für die Euro-Länder gilt einheitlich der Tag der Bargeld-Einführung; nach der Auflösung von Tschechoslowakei, Sowjetunion und Jugoslawien folgt die Währung dem Staat, in dem dein Verein liegt. Feste Texte (Berater, Briefing, Chronik, Wiki-Beispiele) werden ebenfalls umgerechnet. Daten und Quellen: docs/research/currencies.md.`,
  },
  {
    id: 'scouting-software',
    category: 'squad',
    title: 'Scouting-Software & Abos',
    keywords: ['software', 'abo', 'abonnement', 'datenbank', 'cd-rom', 'videokassette', 'karteikarte', 'videoplattform', 'datenanalyse', 'kündigen', 'neuauflage', 'scouting', 'region'],
    body: `## Kaufen oder abonnieren
Unter **Transfermarkt › Scouting › Software & Abos** kaufst du Wissen über Spieler, ohne einen Scout loszuschicken. Was es gibt, hängt von der Zeit ab:
- **ab 1975 – Karteikarten** eines Sportverlags: nur das Heimatland, keine Jugend.
- **ab 1983 – Videokassetten-Archive** mit den Erstligaspielen einer Region; Osteuropa fehlt.
- **ab 1993 – Datenbanken auf CD-ROM**, ab 1998 die Profi-Ausgabe mit Spielszenen und Jugendauswahlen.
- **ab 2005 – Online-Datenbanken im Abo**, ab 2009 **Videoplattformen** bis zur vierten Liga und in der Jugend, ab 2015 **Daten- und Leistungsanalyse** der ersten beiden Ligen.

**Gekaufte Datenträger** gelten für eine Region (Heimatland, West-, Süd-, Nord- oder Osteuropa) und zeigen den Stand ihres Kaufjahres. Jedes Jahr verlieren sie spürbar an Wert (CD-ROM rund 20 %); mit einer **Neuauflage** bist du wieder aktuell. **Abos** decken alle Regionen ab, sind immer aktuell und werden mit der Laufzeit genauer (nach zwei Jahren volle Wirkung) – und je länger es die Technik schon gibt, desto besser. Abos kosten monatlich und sind zum Monatsende **kündbar**.

## Wirkung
Software schließt einen Teil der Lücke bis „genau bekannt“ – bei Spielern der abgedeckten Regionen und Ligaebenen, bei Jugendlichen nur, wenn das Produkt sie erfasst. Mehrere Produkte ergänzen sich, zusammen höchstens 60 %. Die Spannen für Stärke, Potenzial und Wert werden enger. Ein eigener Scout bleibt genauer als jede Datenbank.

## Preise
Die Preise folgen den Verbraucherpreisen, nicht dem Fußballgeld: Karteikarten rund 2.400 DM (1975), Videoarchiv rund 9.500 DM je Region (1985), CD-ROM rund 18.600 DM (1995), Online-Datenbank rund 800 € im Monat (2005), Videoplattform rund 1.800 € und Datenanalyse rund 4.000 € im Monat (2015). Heutige Scouting-Plattformen kosten Profivereine grob 15.000–25.000 € im Jahr, Datenanbieter 30.000–80.000 €.

## Andere Vereine
Große Vereine nutzen ab den 1990ern ebenfalls Datenbanken und Camps; im Spiel bekommen sie dafür etwas mehr ausländische Talente (siehe Jugendcamps).`,
  },
  {
    id: 'world-youth',
    category: 'squad',
    title: 'Jugend anderer Vereine',
    keywords: ['jugend', 'u19', 'u17', 'talent', 'sichtung', 'scouten', 'ausland', 'minderjährig', 'fifa', 'abwerben', 'nachwuchs'],
    body: `## Jugendmannschaften überall
Jeder Verein hat eine Jugend – auch die Vereine im Ausland und die deutschen Vereine ohne vollen Kader. Sie spielen mit einer **U19 (A-Jugend)** und einer **U17 (B-Jugend)**: in ersten Ligen etwa 12 + 10 Spieler, in zweiten Ligen 10 + 8, darunter nur eine U19. Jeden **1. Juli** kommt ein neuer Jahrgang dazu. Wie gut er ist, hängt von der Stärke und dem Ruf des Vereins ab, von der Ausbildungstradition des Landes und der Epoche (etwa die Niederlande seit den 1970ern, Frankreich ab 1988, Spanien und Belgien ab den 2000ern) und davon, ob der Verein für seine Akademie bekannt ist.

## Älter werden, aufrücken, gehen
Jugendspieler entwickeln sich jedes Jahr. Mit **19** rücken die Besten in den Profikader auf, die übrigen verlassen den Verein. Die größten Talente spielen schon früher bei den Profis. Die großen Vereine eines Landes werben die größten Talente kleinerer Vereine ab.

## Auf- und Abstieg
Die Jugend bleibt, wenn ein Verein in deine Liga aufsteigt oder sie verlässt: Aus der U19/U17 werden dieselben Jugendspieler mit vollem Profil (Name, Gesicht, Jahrgang, Position, Stärke, Potenzial), jüngere Jahrgänge kommen dazu. Steigt ein Verein ab, laufen seine Jugendspieler als U19/U17 weiter, die Jüngeren rücken mit 15 nach. Berichte, Beobachtungslisten und laufende Scouting-Aufträge ziehen mit.

## Scouten
Im **Vereinsprofil › Jugend** siehst du alle Jugendspieler – über die meisten weißt du kaum etwas. Ein Scout schafft Klarheit: einzeln über „Scouten“ oder über **„Jugend scouten“** für die ganze Jugend (auch unter **Transfermarkt › Scouting › Jugend-Sichtung**). Du wählst die **Dauer** (1, 2, 4, 6 oder 8 Wochen, Kosten je Dauer stehen darunter). Die **Prognose** daneben zeigt, wie viele Jugendspieler der Scout in dieser Zeit sieht und wie genau du sie danach kennst – und sie trifft genau ein:
- Ein Scout sieht im Inland etwa **7 Spieler je Woche**, im Ausland 5 (internationaler Scout 6); hinter dem Eisernen Vorhang vor 1990 und in fernen Regionen (Sprache) etwas weniger. Gute Scouts sind schneller, Analysten helfen. Im Ausland geht eine halbe Woche für die Reise ab.
- Zuerst schaut er sich die Spieler an, über die du noch keinen guten Bericht hast.
- Je mehr Zeit je Spieler bleibt, desto genauer der Bericht; Länderwissen aus früheren Auslandsreisen hilft.
Der Scout belegt so lange einen Scouting-Platz und kann nicht ins Ausland. Bei der Rückkehr bekommst du eine Nachricht, sie steht auch im Kalender.

## Verpflichten
Gescoutete Jugendspieler fragst du über „Anfragen“ an. **Große Talente gibt ein Verein ungern ab:** Oft lehnt er ab (in einer späteren Saison vielleicht nicht mehr), sonst verlangt er ein Vielfaches des Marktwerts und will an einem Weiterverkauf beteiligt werden. Einen Vertrag unterschreibt niemand vor 16. Ab der Saison **2001/02** gilt der Schutz Minderjähriger des Weltverbands: Wechsel über Landesgrenzen erst mit 18, innerhalb von EU/EWR ab 16.`,
  },
  {
    id: 'scouting-abroad',
    category: 'squad',
    title: 'Scouts im Ausland',
    keywords: ['ausland', 'scout', 'reise', 'länderwissen', 'talente', 'funde', 'scouting', 'mitarbeiter', 'ostblock'],
    body: `## Reise planen
Unter **Transfermarkt › Scouting › Scouts im Ausland** schickst du einen **Scouting-Mitarbeiter** (Scout, Chefscout, internationaler Scout, Nachwuchskoordinator) für **4, 8 oder 12 Wochen** in ein Land. Er belegt so lange einen Scouting-Platz wie ein Einzelauftrag. Das Reisegeld je Woche folgt den Verbraucherpreisen; Reisen hinter den Eisernen Vorhang sind vor 1990 teurer, ferne Länder ebenfalls, ein internationaler Scout reist günstiger.

## Länderwissen
Während der Reise wächst das **Länderwissen**, nach der Rückkehr gilt es voll: 0,10 plus 0,03 je Woche plus etwas für gute Scouts, höchstens 0,45. Es schließt diesen Teil der Lücke bis „genau bekannt“ – bei Profis **und Jugendlichen** des Landes. Danach verblasst es um 0,15 im Jahr. Holst du einen Scout früher zurück, bleibt das bis dahin Gesehene.

## Funde
Bei der Rückkehr liegen **Berichte** über die drei größten Jugendtalente des Landes und zwei unterschätzte junge Profis vor (Nachricht, Transfermarkt › Scouting, Spielerpool „Gescoutet“). Die Einzelaufträge für einzelne Spieler gibt es weiterhin.`,
  },
  {
    id: 'youth-camps',
    category: 'youth',
    title: 'Jugendcamps im Ausland',
    keywords: ['jugendcamp', 'camp', 'akademie', 'partnerschule', 'ausland', 'ghana', 'brasilien', 'fifa', 'minderjährige', 'talente', 'partnerverein', 'übernehmen', 'spanne'],
    body: `## Standorte
Unter **Jugend › Jugendcamps** baust du Nachwuchs-Standorte in anderen Ländern – höchstens drei. Die ersten gehen ab 1990 (Brasilien, Türkei), Westafrika ab Mitte der 1990er, Japan, die USA und Südkorea später. Jedes Land hat eigene Kosten und eine eigene Talentdichte.

Die **Weltkarte** zeigt alle Standorte in der flächentreuen Projektion Equal Earth: Afrika und Südamerika in echter Größe, Europa nicht aufgebläht. Ziehen verschiebt die Karte, das Mausrad oder **+**/**−** zoomen, **Zurücksetzen** holt die Ausgangsansicht zurück. Dieselbe Karte zeigt in der Vorschau „Nächstes Spiel“ den Ausschnitt um beide Orte, wenn du im Ausland spielst.

## Stufen
- **Partnerschule** (ab 1990): Kooperation mit einer örtlichen Fußballschule, 1 Talent im Jahr, 4 Monate Aufbau.
- **Eigenes Camp** (ab 1995): Platz, Internat, eigene Trainer, 2 Talente mit etwas mehr Potenzial, 8 Monate.
- **Akademie** (ab 2000): 3 Talente mit deutlich mehr Potenzial, ein Jahr Bauzeit.
Der Bau zählt aufs Jugendbudget, der Betrieb kostet ab der Fertigstellung monatlich. Ein Ausbau kostet die Differenz zur nächsten Stufe. Schließt du ein Camp, sind Geld und Talente weg.

## Talente
Jeden **1. Juli** kommen neue Talente mit 14 bis 16 Jahren ins Camp – mit Namen, Gesicht und Nationalität des Landes. Sie spielen beim Partnerverein, bis sie wechseln dürfen:
- bis 2000/01 ab **16 Jahren**,
- seit 2001/02 schützt der Weltverband Minderjährige: internationale Wechsel erst ab **18** (Ausnahme: innerhalb der EU ab 16, z. B. Polen ab 2004, Kroatien ab 2013).
Dann holst du sie mit **Übernehmen** in deine Jugend. Mit 20 verlassen sie das Camp. In der Spielermeldung zählen sie als Ausländer.

Die Box **Talente in den Camps** ist eine Spielertabelle wie der Transfermarkt: Spaltenköpfe sortieren, ein Klick wählt einen Spieler (Pfeiltasten wechseln), ein Doppelklick oder der Rechtsklick öffnet sein Profil. Mit Strg oder Umschalt markierst du mehrere und übernimmst sie auf einmal.

## Ein Glücksspiel
Was die Trainer vor Ort sehen, bleibt eine Einschätzung, bis das Talent bei dir ist. Die **Stärke** steht als Spanne von etwa ±3 bis ±5 Punkten da, und der wahre Wert liegt nicht unbedingt in der Mitte. Die **einzelnen Fähigkeiten** sind noch ungenauer, verdeckte Werte wie Ausdauer oder Entscheidungen am meisten. Erst nach der Übernahme siehst du die genauen Zahlen.

## Andere Vereine
Große Vereine (hohes Ansehen) haben ab 1995 mit wachsender Wahrscheinlichkeit eigene Camps oder Daten-Abos: Sie bekommen gelegentlich ein zusätzliches ausländisches Talent im Jahr.`,
  },
];

/** Freitext-Filter über Titel, Body und Keywords. */
export function searchWiki(query: string): WikiArticle[] {
  const q = query.trim().toLowerCase();
  if (!q) return WIKI_ARTICLES;
  return WIKI_ARTICLES.filter((a) => {
    const hay = `${a.title} ${a.body} ${(a.keywords ?? []).join(' ')}`.toLowerCase();
    return hay.includes(q);
  });
}
