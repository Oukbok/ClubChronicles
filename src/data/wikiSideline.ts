// =============================================================================
// Wiki-Artikel „Seitenlinie im Textmodus“ (Wunsch Pascal: Regeln der Zurufe,
// Halbzeitansprache, Einzelgespräche und Aufwärmen mit Wirkung in Prozent).
// Die Zahlen der Zurufe kommen direkt aus engine/match/shouts.ts; die übrigen
// stehen so in engine/match/sim.ts (`teamTalk`) und engine/match/sideline.ts.
// =============================================================================
import type { WikiArticle } from './wiki';
import {
  SHOUT_LATE_MINUTE, SHOUT_LIST, SHOUT_MINUTES, SHOUT_MIN_POWER, SHOUT_REPEAT_MALUS, SHOUT_REPEAT_WINDOW, SHOUTS_PER_HALF, shoutFxText,
} from '../engine/match/shouts';

const pct = (v: number) => `${Math.round(v * 100)} %`;

const LOCK: Record<string, string> = { zeit: ' Nur bei Führung.', kopfhoch: ' Nur bei Rückstand.', allesvorn: ` Nur bei Rückstand, ab der ${SHOUT_LATE_MINUTE}. Minute.` };
const shoutLines = SHOUT_LIST.map(([id, label]) => `- **${label}** – ${shoutFxText(id, ',')}.${LOCK[id] ?? ''}`).join('\n');

export const SIDELINE_WIKI: WikiArticle = {
  id: 'match-sideline',
  category: 'match',
  title: 'Seitenlinie: Zurufe, Ansprache, Gespräche, Aufwärmen',
  keywords: ['zuruf', 'zurufe', 'seitenlinie', 'kontingent', 'wiederholung', 'kapitän', 'halbzeitansprache', 'kabinenansprache', 'mannschaftsteil', 'ansprache', 'kabinenpredigt', 'einzelgespräch', 'spielergespräch', 'aufwärmen', 'textmodus'],
  body: `**Zurufe** gibt es nur im **Textmodus** und nur für deine Mannschaft; KI-Trainer rufen nicht. Die **Halbzeitansprache** und kurze **Einzelgespräche** in der Pause hält dagegen auch jeder KI-Trainer – in jedem Spiel, auch wenn du nur simulierst (siehe unten).

## Zurufe: Kontingent und Dauer
- Je Halbzeit hast du **${SHOUTS_PER_HALF} Zurufe** (eine Verlängerung zählt als eine Halbzeit). Nicht genutzte verfallen.
- Ein Zuruf wirkt **${SHOUT_MINUTES} Spielminuten** (Nachspielzeit zählt nicht mit). Es gibt keine Pause: Ein neuer Zuruf **ersetzt** den laufenden sofort.
- Die Box **Seitenlinie** oben rechts zeigt alle Zurufe. Das Feld rechts je Zeile: **blau** = wählbar, **grün** = aktiv (mit Restminuten), **rot** = gesperrt (keine Zurufe mehr oder die Lage passt nicht), **rosa** = wählbar, aber schwächer (Wiederholung). Fährst du mit der Maus über eine Zeile, erklärt die Box Vor- und Nachteile in Worten. Auf der **Zeitleiste** markiert ein grünes Band die Spanne jedes Zurufs.
- Auch in der Halbzeitpause darfst du rufen; der Zuruf zählt dann zur zweiten Hälfte und wirkt ab ihrem Beginn.
- Kluger Einsatz bringt im Schnitt etwa **1–2 Punkte je Saison**. Wer immer dasselbe ruft oder wahllos ruft, verliert eher Punkte: Druck, Pressing und „Alles nach vorn!“ kosten viel Kraft und öffnen Räume für Konter, harte Zweikämpfe bringen Karten.

## Wirkung der Zurufe (bei normaler Stärke)
Die Prozente verändern die Mannschaftswerte, mit denen die Engine jede Szene rechnet.
${shoutLines}

## Wie stark ein Zuruf ankommt
- **Kapitän:** Seine Führungsqualität verstärkt oder dämpft jeden Zuruf – Führung 50 = normale Stärke, 25 = −10 %, 75 = +10 %, 100 = +20 %. Steht kein Kapitän auf dem Platz, zählt Führung 55.
- **Tagesform der Mannschaft:** Jeder Zuruf schwankt zufällig um ±15 %. Kommt er stärker an als normal, meldet der Ticker „Das kommt an!“.
- **Wiederholung:** War derselbe Zuruf schon unter deinen letzten **${SHOUT_REPEAT_WINDOW}** Zurufen, wirkt er je Wiederholung **${pct(SHOUT_REPEAT_MALUS)} schwächer** (einmal wiederholt −35 %, zweimal −70 %), nie aber unter **${pct(SHOUT_MIN_POWER)}** der normalen Stärke. Das rosa Feld zeigt den Abschlag schon vor dem Klick („Wirkung 65 %“), ab der zweiten Wiederholung nicken die Spieler im Ticker nur noch müde. Wechselst du ab, wirkt jeder Zuruf wieder voll.
- Der Spielstand und dein Ansehen spielen für Zurufe keine Rolle.

## Halbzeitansprache (Kabinenansprache)
Ist „Zur Halbzeit anhalten“ an, führt die Pause erst durch **Aufstellung & Taktik**, dann in die **Kabinenansprache**. Nach „Ansprache halten“ zeigt dieselbe Seite, **wie es ankommt**. Auf der Kabinenansprache wählst du links die **ganze Mannschaft** oder klickst ein Band auf dem Feld (**Abwehr, Mittelfeld, Angriff**), in der Mitte einzelne Spieler; rechts drückst du die passende Botschaft. Nochmal drücken nimmt sie zurück, ohne Auswahl sagst du nichts. „Deine Ansprache“ fasst alles zusammen, der Co-Trainer gibt Hinweise zur Lage.

**An alle** – wirkt die ganze zweite Hälfte (und eine Verlängerung) auf **Angriff, Abwehr und Spielkontrolle**, dazu ein Zufall von ±1 %:
- **Mut machen:** bei Rückstand +2,8 %, bei Unentschieden +1 %, bei Führung −0,5 %.
- **Ruhig analysieren:** immer +1,2 %.
- **Kabinenpredigt:** bei Rückstand +3,5 %, bei Unentschieden +1 %, bei Führung −2 %; dazu bekommt jeder Spieler 2 Punkte Energie zurück.
- **Loben:** bei Führung +2 %, bei Unentschieden +1 %, bei Rückstand −1,5 %.
- **Druck rausnehmen:** in engen Spielen (höchstens ein Tor Unterschied) oder heißer Phase +1,6 %, sonst +0,2 %.

**An einen Mannschaftsteil** – dieselben vier Botschaften wie im Einzelgespräch (unten), aber jeder Spieler des Teils bekommt nur **60 %** der Wirkung. Wer zusätzlich einzeln angesprochen wird, hört nur auf sein eigenes Wort. Der Torwart gehört zu keinem Teil.

**Der gegnerische Trainer spricht auch:** Jeder KI-Trainer hält in der Pause seine eigene Ansprache mit denselben Wirkungen – auch für deine Elf, wenn du ein Spiel nur simulierst. Wie gut er die Lage trifft, hängt an seiner **Führung**: Ein schwacher Trainer greift bei der Kabinenansprache in bis zu 40 % der Fälle daneben, ein Spitzentrainer selten (≈ 8 %). Gute Trainer nehmen sich zusätzlich bis zu drei Spieler einzeln vor (schwache fordern, starke loben, Verwarnte beruhigen) und reden einem klar schwachen Mannschaftsteil ins Gewissen. Eine gute Ansprache ist also kein Vorsprung mehr, sondern Pflicht.

**So kommt es an:** In der Mitte steht je Spieler, was er gehört hat, und seine Körpersprache; auf dem Feld zeigt ein Punkt an jeder Karte dasselbe (grün = zieht mit, grau = abwartend, rot = verstimmt). Rechts stehen die Stimmung in der Kabine (Aufbruch, Zustimmung, Abwartend, Gemischt, Unruhe) und was der Kapitän tut. Zahlen gibt es dort bewusst nicht – die Wirkung zeigt sich auf dem Platz.

## Einzelgespräche
Einmal je Halbzeit und Spieler (in der Pause auf der Kabinenansprache, sonst im Reiter „Spielergespräche“); die Wirkung trifft seine **Tagesleistung** (Zufall ±0,3 %). Die Note ist die Live-Note (0–10, höher = besser):
- **Loben:** Note ab 5,8 +1,5 %, ab 4,2 +0,5 %, schlechter −0,5 %.
- **Mehr fordern:** Note bis 4,2 +1,6 % plus bis zu +1 % nach Laufbereitschaft; Note ab 6,6 kränkt ihn (−1 %); dazwischen +0,3 %.
- **Beruhigen:** verwarnte oder nervenschwache Spieler (Nervenstärke unter 50) und alle in einer heißen Phase +1,2 %, sonst +0,2 %.
- **Mut machen:** Note bis 4,6 oder Nervenstärke unter 45 +1,3 %; Note ab 6,4 −0,2 %; sonst +0,2 %.

## Aufwärmen
Ersatzspieler machen sich vor jeder Einwechslung von selbst warm; der Ticker meldet es. Du musst nichts tun, und es hat keine Wirkung auf Energie oder Leistung. Mit „Automatischen Auswechslungen“ schickt der Co-Trainer einen Ersatz schon ein paar Minuten vorher an die Linie.`,
};
