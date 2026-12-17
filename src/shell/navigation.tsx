import type { IconName } from '../components/Icon';

export type Screen = 'dashboard' | 'table' | 'fixtures' | 'squad' | 'lineup' | 'training' | 'transfers' | 'finances' | 'youth' | 'facilities' | 'cup' | 'chronicle' | 'wiki' | 'staff' | 'marketing' | 'calendar'
  // Kategorie-Dashboards (Übersichtsseiten je Hauptkategorie)
  // (Kader/Transfers/Wettbewerbe/Jugend/Privat ohne eigene Übersicht, Wunsch Pascal: Klick öffnet direkt die erste Unterseite)
  | 'cat-spieltag' | 'cat-verein'
  // Neue Einzelseiten
  | 'tactics' | 'stadium' | 'vertraege' | 'meldung' | 'reserve' | 'beobachtung' | 'spielerpool' | 'scouting' | 'verhandlungen' | 'leihen' | 'sponsoring' | 'fans' | 'trikots' | 'international' | 'nationalteams' | 'weltmeisterschaft' | 'europameisterschaft' | 'kontinentalturniere' | 'weitereturniere' | 'supercup' | 'vorstand' | 'ruhmeshalle' | 'akademie'
  // Winter: Hallenfußball + Trainingslager
  | 'halle' | 'trainingslager'
  // Saison-Briefing (Archiv)
  | 'briefing'
  // Kabine (Kader › Kabine)
  | 'kabine'
  // Training (Kategorie) + Jugend (Kategorie)
  | 'cat-training' | 'trainerteam' | 'jugendwettbewerbe' | 'jugendcamps'
  // Die Besten der Saison (Wettbewerbe › Auszeichnungen)
  | 'auszeichnungen'
  // Fanartikel (Finanzen › Fanartikel)
  | 'fanartikel'
  // Kartenverkauf (Verein › Kartenverkauf)
  | 'kartenverkauf'
  // Saisonbudget (Finanzen › Budget)
  | 'budget'
  // Bilanz über die Jahre + Kredite & Kapital (Finanzen › Bilanz / Kredite)
  | 'bilanz' | 'kredite'
  // Früher Wettbewerbe › Ligensystem; nur noch Sprungziel → Wettbewerbe › Liga (useScreenHistory.ts).
  // Das Ligensystem steht im Länderprofil (Wunsch Pascal 12/2026).
  | 'ligensystem'
  // Managerkarriere (Privat › Karriere)
  | 'karriere'
  // Privatleben (Privat): Familie, Freizeit, Vermögen (keine eigene Übersicht mehr: Privat öffnet Karriere)
  | 'familie' | 'freizeit' | 'vermoegen'
  // Manager-Fähigkeiten (Privat › Fähigkeiten, game/managerSkills/)
  | 'faehigkeiten'
  // Nationaltrainer (Ansicht Nationalteam): Übersicht/Aufgebot/Spiele & Turniere (views/national/)
  | 'nationalteam';

// =============================================================================
// MENÜ-STRUKTUR (zweistufige Top-Navigation)
// =============================================================================
// Reihe 1 = 10 Hauptkategorien (Klick öffnet `dash`, shell/HeaderBar.tsx), Reihe 2 = Bereichskopf
// (shell/AreaHead.tsx): Name des Bereichs, Unterseiten als Reiter, Kennzahlen, Datum. Alle Symbole im Set-C-Stil.
export interface SubItem { screen: Screen; label: string; icon: IconName; /** früher: lange Beschriftung im festen Platz enger gesetzt; die Reiter des Bereichskopfs sind so breit wie ihr Text */ tight?: boolean }

export interface MainCat { key: string; label: string; icon: IconName; dash: Screen; subs: SubItem[] }

// `dash` = Ziel beim Klick auf die Hauptkategorie und ist immer der ERSTE Unterpunkt; dadurch
// ist er automatisch aktiv (Header navigiert auf `dash`, der Bereichskopf `shell/AreaHead.tsx` markiert `screen === s.screen`).
// Kategorie-Übersichten gibt es nur noch für Training und Verein; Kader, Jugend, Transfermarkt,
// Finanzen (→ Konto), Statistiken und Privat führen direkt auf eine Unterseite (Wunsch Pascal).
// Ausnahme: Privat zeigt auf Karriere (erster Unterpunkt).
export const MENU_STRUCTURE: MainCat[] = [
  { key: 'zentrale', label: 'Zentrale', icon: 'zentrale', dash: 'dashboard', subs: [
    { screen: 'dashboard', label: 'Zentrale', icon: 'zentrale' },
    { screen: 'calendar', label: 'Kalender', icon: 'kalender' },
    { screen: 'briefing', label: 'Briefing', icon: 'briefing' },
  ] },
  // Aufstellung (Wunsch Pascal, früher „Spieltag“): der Gegner als eigener Unterpunkt nach Taktik.
  { key: 'aufstellung', label: 'Aufstellung', icon: 'lineup', dash: 'lineup', subs: [
    { screen: 'lineup', label: 'Aufstellung', icon: 'lineup' },
    { screen: 'tactics', label: 'Taktik', icon: 'tactics' },
    { screen: 'cat-spieltag', label: 'Gegner', icon: 'watchlist' },
    { screen: 'fixtures', label: 'Spielplan', icon: 'schedule' },
  ] },
  { key: 'kader', label: 'Kader', icon: 'squad', dash: 'squad', subs: [
    { screen: 'squad', label: 'Kader', icon: 'squad' },
    { screen: 'kabine', label: 'Kabine', icon: 'squad' },
    { screen: 'vertraege', label: 'Verträge', icon: 'contracts' },
    { screen: 'meldung', label: 'Spielermeldung', icon: 'contracts' },
  ] },
  { key: 'training', label: 'Training', icon: 'training', dash: 'cat-training', subs: [
    { screen: 'cat-training', label: 'Training', icon: 'training' },
    { screen: 'training', label: 'Trainingsplan', icon: 'training' },
    { screen: 'trainingslager', label: 'Trainingslager', icon: 'weather' },
    { screen: 'trainerteam', label: 'Trainerteam', icon: 'whistle' },
  ] },
  { key: 'jugend', label: 'Jugend', icon: 'youth', dash: 'youth', subs: [
    { screen: 'youth', label: 'Jugend', icon: 'youth' },
    { screen: 'akademie', label: 'Akademie', icon: 'facilities' },
    { screen: 'reserve', label: '2. Mannschaft', icon: 'squad' },
    { screen: 'jugendwettbewerbe', label: 'Jugendwettbewerbe', icon: 'trophy' },
    { screen: 'jugendcamps', label: 'Jugendcamps', icon: 'international' },
  ] },
  { key: 'transfers', label: 'Transfermarkt', icon: 'transfers', dash: 'transfers', subs: [
    { screen: 'transfers', label: 'Transfermarkt', icon: 'transfers' },
    { screen: 'spielerpool', label: 'Spielerpool', icon: 'international' },
    { screen: 'beobachtung', label: 'Beobachtung', icon: 'watchlist' },
    { screen: 'scouting', label: 'Scouting', icon: 'trVideo' },
    { screen: 'verhandlungen', label: 'Verhandlungen', icon: 'negotiations' },
    { screen: 'leihen', label: 'Leihen', icon: 'swap' },
  ] },
  // Wunsch Pascal: Finanzen öffnet direkt das Konto (Kontostand, Saison, Buchungen, feste Posten); die frühere
  // Übersicht entfällt (Lizenz & Schulden → Kredite). Bilanz = Einnahmen/Ausgaben über die Jahre, Kredite & Kapital.
  { key: 'finanzen', label: 'Finanzen', icon: 'finances', dash: 'finances', subs: [
    { screen: 'finances', label: 'Konto', icon: 'finances' },
    { screen: 'bilanz', label: 'Bilanz', icon: 'stats' },
    { screen: 'kredite', label: 'Kredite', icon: 'contracts' },
    { screen: 'budget', label: 'Budget', icon: 'dashFinanzen' },
    { screen: 'sponsoring', label: 'Sponsoring', icon: 'sponsoring' },
    { screen: 'fanartikel', label: 'Fanartikel', icon: 'merch' },
    { screen: 'marketing', label: 'Marketing', icon: 'marketing' },
  ] },
  { key: 'verein', label: 'Verein', icon: 'stadium', dash: 'cat-verein', subs: [
    { screen: 'cat-verein', label: 'Verein', icon: 'stadium' },
    { screen: 'staff', label: 'Mitarbeiter', icon: 'staff' },
    // Stadion und Vereinsgelände sind eine Seite (Wunsch Pascal 13.12.2026); der Bildschirm 'facilities' leitet dorthin (ScreenRouter)
    { screen: 'stadium', label: 'Stadion & Gelände', icon: 'stadium' },
    { screen: 'kartenverkauf', label: 'Kartenverkauf', icon: 'ticket' },
    { screen: 'fans', label: 'Fans', icon: 'fans' },
    { screen: 'trikots', label: 'Trikots', icon: 'shirt' },
    { screen: 'ruhmeshalle', label: 'Erfolge', icon: 'trophy' },
  ] },
  // Wettbewerbe (Wunsch Pascal 12/2026, früher „Statistiken“; Schlüssel bleibt 'statistiken').
  { key: 'statistiken', label: 'Wettbewerbe', icon: 'stats', dash: 'table', subs: [
    { screen: 'table', label: 'Liga', icon: 'stats' },
    // Nationale Pokale (Wunsch Pascal): drittes Menü Landespokal | Gipfelpokal; 'supercup' ist nur
    // noch Sprungziel (→ Reiter Gipfelpokal, shell/useScreenHistory.ts).
    { screen: 'cup', label: 'Nationale Pokale', icon: 'trophy', tight: true },
    { screen: 'international', label: 'International', icon: 'international' },
    { screen: 'nationalteams', label: 'Nationalteams', icon: 'international' },
    { screen: 'weltmeisterschaft', label: 'WM', icon: 'trophy' },
    { screen: 'europameisterschaft', label: 'EM', icon: 'trophy' },
    { screen: 'kontinentalturniere', label: 'Kontinentalturniere', icon: 'trophy' },
    { screen: 'weitereturniere', label: 'Weitere Turniere', icon: 'trophy' },
    { screen: 'halle', label: 'Halle', icon: 'trophy' },
    { screen: 'auszeichnungen', label: 'Auszeichnungen', icon: 'trophy' },
    // Öffnet das Chronik-Fenster (useScreenHistory); früher Link in der Fußleiste.
    { screen: 'chronicle', label: 'Fußball-Chronik', icon: 'chronicle' },
  ] },
  // Privatleben (Wunsch Pascal #47): dein Leben neben dem Verein, Karriere, Familie über Generationen.
  // Privat öffnet direkt Karriere; die frühere Übersicht steckt im Karriere-Reiter „Lebenslauf“.
  { key: 'privat', label: 'Privat', icon: 'home', dash: 'karriere', subs: [
    { screen: 'karriere', label: 'Karriere', icon: 'whistle' },
    { screen: 'faehigkeiten', label: 'Fähigkeiten', icon: 'stats' },
    { screen: 'familie', label: 'Familie', icon: 'fans' },
    { screen: 'freizeit', label: 'Freizeit', icon: 'music' },
    { screen: 'vermoegen', label: 'Vermögen', icon: 'finances' },
  ] },
];

// Ansicht Nationalteam (Wunsch Pascal, Umschalter in der Kopfleiste, shell/viewMode.ts): nur
// Bereiche, die für die Nationalmannschaft zählen. Zentrale zeigt dann die Nationalteam-Widgets.
export const NATIONAL_MENU: MainCat[] = [
  { key: 'nt-zentrale', label: 'Zentrale', icon: 'zentrale', dash: 'dashboard', subs: [
    { screen: 'dashboard', label: 'Zentrale', icon: 'zentrale' },
    { screen: 'calendar', label: 'Kalender', icon: 'kalender' },
  ] },
  { key: 'nt-team', label: 'Nationalteam', icon: 'international', dash: 'nationalteam', subs: [
    { screen: 'nationalteam', label: 'Nationalteam', icon: 'international' },
  ] },
  { key: 'nt-scout', label: 'Beobachten', icon: 'watchlist', dash: 'spielerpool', subs: [
    { screen: 'spielerpool', label: 'Spielerpool', icon: 'international' },
    { screen: 'scouting', label: 'Scouting', icon: 'trVideo' },
  ] },
  { key: 'nt-stats', label: 'Wettbewerbe', icon: 'stats', dash: 'nationalteams', subs: [
    { screen: 'nationalteams', label: 'Nationalteams', icon: 'international' },
    { screen: 'weltmeisterschaft', label: 'WM', icon: 'trophy' },
    { screen: 'europameisterschaft', label: 'EM', icon: 'trophy' },
    { screen: 'kontinentalturniere', label: 'Kontinentalturniere', icon: 'trophy' },
    { screen: 'weitereturniere', label: 'Weitere Turniere', icon: 'trophy' },
    { screen: 'table', label: 'Liga', icon: 'stats' },
    { screen: 'international', label: 'International', icon: 'international' },
    { screen: 'auszeichnungen', label: 'Auszeichnungen', icon: 'trophy' },
    { screen: 'chronicle', label: 'Fußball-Chronik', icon: 'chronicle' },
  ] },
  { key: 'nt-privat', label: 'Privat', icon: 'home', dash: 'karriere', subs: [
    { screen: 'karriere', label: 'Karriere', icon: 'whistle' },
  ] },
];
/** Menü der Ansicht. */
export const menuFor = (view: 'club' | 'national'): MainCat[] => (view === 'national' ? NATIONAL_MENU : MENU_STRUCTURE);
/** Seiten, die in beiden Ansichten passen (kein Umschalten beim Aufruf). */
export const NEUTRAL_SCREENS: Screen[] = ['wiki', 'chronicle'];
/** Seiten der Ansicht. */
export const screensOf = (menu: MainCat[]): Set<Screen> => new Set(menu.flatMap((c) => [c.dash, ...c.subs.map((s) => s.screen)]));
