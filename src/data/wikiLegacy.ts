// =============================================================================
// Wiki-Artikel zu den Systemen über Jahrzehnte (Wunsch Pascal 12/2026):
// Spielerfamilien (game/families.ts). Zahlen direkt aus dem Code.
// =============================================================================
import type { WikiArticle } from './wiki';
import { LEGEND_APPS, LEGEND_APPS_STAR, LEGACY_REP_MAX, MIN_HANDOVER_AGE } from './legacyRules';

export const FAMILIES_WIKI: WikiArticle = {
  id: 'player-families',
  category: 'youth',
  title: 'Spielerfamilien: Söhne von Vereinslegenden',
  keywords: ['familie', 'sohn', 'vater', 'legende', 'vereinslegende', 'jugend', 'name', 'erbe', 'generation'],
  body: `Wer lange für deinen Verein gespielt hat, kann Jahre nach dem Karriereende wieder auftauchen – als Vater eines Jugendspielers.

## Wer ist eine Vereinslegende?
- Beim Karriereende mindestens **${LEGEND_APPS} Pflichtspiele** für deinen Verein, oder **${LEGEND_APPS_STAR}** Pflichtspiele bei einer Spitzenstärke von mindestens 80.
- Gezählt werden alle Spielzeiten bei deinem Verein, auch wenn er zuletzt woanders gespielt hat.

## Kommt ein Sohn?
- Beim Abschied steht fest, ob es einen fußballverrückten Sohn gibt: etwa **4 von 10** Legenden haben einen, mit 300 Spielen oder Weltklasse etwas mehr. Die Abschiedsnachricht verrät es.
- Der Sohn kommt zum **1. Juli** mit **7 Jahren** in deine Jugend (spätestens mit 15), meist Jahre nach dem Abschied des Vaters.
- Er trägt den Nachnamen und spielt meist die Position des Vaters (sonst eine benachbarte), hat ähnliche Größe, denselben Fuß und einen ähnlichen Charakter. Heimatliebe und Treue zum Verein sind oft noch etwas stärker.
- Das Talent erbt er nur ein wenig: Die Spitzenstärke des Vaters schiebt das Potenzial leicht nach oben, ein Versprechen ist das nicht.
- Mit **15** schickt dir der Jugendleiter eine Einschätzung. Im Profil zeigt ein Haus-Zeichen hinter dem Namen, wessen Sohn er ist.`,
};

export const MUSEUM_WIKI: WikiArticle = {
  id: 'club-museum',
  category: 'chronicle',
  title: 'Museum: Erinnerungsstücke des Vereins',
  keywords: ['museum', 'vereinsmuseum', 'erinnerungsstück', 'vitrine', 'meisterball', 'trikot', 'wimpel', 'schal', 'legende', 'sammlung'],
  body: `Unter **Verein › Erfolge › Museum** sammelt dein Verein seit dem Spielstart Erinnerungsstücke.

## Woher die Stücke kommen
- **Meisterball** (Wert 5), **Endspielball** des Landespokals (3), **Finaltrikot** aus dem Europapokal (4–5), **Nachbildung** von Welt- und Kontinentalpokalen (4–5), **Wimpel** von Gipfelpokalen (2), Jugend- und Hallentiteln (1).
- **Aufstiegsschal** (2) nach jedem Aufstieg.
- **Ehrenplakette** (2), wenn ein Spieler deines Vereins Spieler der Saison wird.
- **Spielball des Rekordsiegs** (2): ein Sieg mit mindestens fünf Toren Unterschied, höher als alle bisherigen.
- **Eintrittskarte** vom ersten Europapokalspiel (2).
- **Trikot einer Vereinslegende** beim Abschied (2, mit 300 Pflichtspielen 3, mit Weltklasse 4) – Legende heißt mindestens ${LEGEND_APPS} Pflichtspiele für deinen Verein.

## Was die Sammlung bringt
- Das Gebäude **Vereinsmuseum** baust du im Vereinsgelände (ab 2004). Jeder Wertpunkt steigert seine Einnahmen und seine Wirkung auf die Marke; mit **200 Wertpunkten** verdoppeln sie sich.
- Vorher lagern die Stücke im Archiv. Wer früh sammelt, eröffnet das Museum mit voller Vitrine.
- Links unten stehen deine Legenden und ob ein Sohn kommt (siehe **Spielerfamilien**).`,
};

export const GENERATIONS_WIKI: WikiArticle = {
  id: 'generations',
  category: 'core',
  title: 'Generationswechsel und Vermächtnis',
  keywords: ['generationswechsel', 'vermächtnis', 'nachfolger', 'nachfolge', 'übergabe', 'co-trainer', 'legende', 'ruhestand', 'erbe', 'generation'],
  body: `Unter **Privat › Karriere › Vermächtnis** übergibst du deinen Verein an die nächste Generation und spielst mit dem Nachfolger weiter.

## Wer übernehmen kann
- **Dein Kind** (nur mit Privatleben) ab 18 – wie bisher, siehe **Privatleben und Generationen**.
- **Dein Co-Trainer** (bis 65 Jahre), sobald du ${MIN_HANDOVER_AGE} bist. Er verlässt dafür das Trainerteam.
- **Eine Vereinslegende** zwischen 35 und 62 Jahren, sobald du ${MIN_HANDOVER_AGE} bist. Legende heißt mindestens ${LEGEND_APPS} Pflichtspiele für deinen Verein.
- **Jemand von außen**, den der Vorstand aussucht, sobald du 70 bist.
- Ohne Privatleben fragt der Vorstand mit 68 und mit 78 nach deinen Plänen. Du wechselst dann nur Name, Alter und Werdegang des Managers.

## Der Vermächtnis-Wert
- Er zählt nur die laufende Amtszeit: jede Saison im Amt **3 Punkte** und jeder Wertpunkt eines Erinnerungsstücks im Museum **5 Punkte**.
- Bei der Übergabe wird die Amtszeit mit ihrem Wert in die Liste der Generationen eingetragen.
- Der Nachfolger erbt daraus Ansehen: je 60 Punkte +1, höchstens **+${LEGACY_REP_MAX}**.`,
};
