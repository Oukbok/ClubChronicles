// =============================================================================
// Wiki-Artikel „Deine Fähigkeiten“ (game/managerSkills/, Privat › Fähigkeiten).
// =============================================================================
import type { WikiArticle } from './wiki';

export const MANAGER_SKILLS_WIKI: WikiArticle = {
  id: 'manager-skills',
  category: 'core',
  title: 'Deine Fähigkeiten als Manager',
  keywords: ['fähigkeiten', 'fähigkeitspunkte', 'punkte', 'level', 'erfahrung', 'xp', 'meilenstein', 'meilensteine', 'erfolge', 'bronze', 'silber', 'gold', 'platin', 'angriffstraining', 'abwehrtraining', 'athletik', 'taktik', 'menschenführung', 'jugendarbeit', 'verhandlung', 'marketing', 'startpunkte', 'stufe 10', 'fenster'],
  body: `## Acht Fähigkeiten, Stufe 1 bis 10
Unter **Privat › Fähigkeiten** siehst du, was du als Manager kannst. Jede Fähigkeit hat zehn Kästchen, von dunkelrot (Stufe 1) bis dunkelgrün (Stufe 10). **Stufe 4 ist neutral.** Darunter schadet eine Fähigkeit etwas, darüber hilft sie, und jede höhere Stufe bringt mehr als die davor.

| Bereich | Fähigkeit | Wirkt auf | Stufe 1 | Stufe 10 |
| --- | --- | --- | --- | --- |
| Training | Angriffstraining | Trainingsfortschritt bei Technik, Passen, Abschluss, Standards | −6 % | +15 % |
| Training | Abwehrtraining | Trainingsfortschritt bei Zweikampf, Stellungsspiel, Kopfball | −6 % | +15 % |
| Training | Athletik | Trainingsfortschritt bei Ausdauer, Tempo, Kraft; Verletzungen im Training | −6 %, mehr Verletzungen | +15 %, −12 % Verletzungen |
| Mannschaft | Taktik | Tempo, mit dem die Mannschaft eine Taktik verinnerlicht | −24 % | +60 % |
| Mannschaft | Menschenführung | Erfolg in Spielergesprächen, Moral nach Niederlagen | −6 Pp., mehr Frust | +15 Pp., −35 % Moralverlust |
| Mannschaft | Jugendarbeit | Potenzial jedes neuen Jahrgangs der Jugendakademie | −2 | +5 |
| Geschäft | Verhandlung | Ablöse, wenn du kaufst (Verkäufe nicht betroffen), Gehaltsforderungen in Vertragsgesprächen | teurer | −12 % Ablöse, −8 % Gehalt |
| Geschäft | Marketing | Einnahmen aus Sponsoren, Werbung, Fanartikeln, Vermarktung | −6 % | +15 % |

Marketing wirkt vor 1990 nur halb so stark, weil Werbung damals wenig Geld brachte. Verhandlung wirkt ab 1996 stärker (ablösefreie Wechsel, Berater). Keine Fähigkeit wirkt direkt auf die Spielstärke im Spiel.

## Startpunkte
Beim Spielstart beginnt jede Fähigkeit auf Stufe 1. Im Schritt **Fähigkeiten** (gleich nach dem Charakter) wählst du die Schwierigkeit und verteilst deine Fähigkeitspunkte selbst: **Leicht 26, Normal 20, Schwer 14**, dazu die Punkte aus deinem **Werdegang**:

| Werdegang | Fähigkeitspunkte | Wo sie gelten |
|---|---|---|
| Trainer-Legende | +20 | frei |
| Ex-Profi | +15 | frei |
| Taktik-Fuchs | +10 | frei |
| Jugendtrainer | +5 | frei |
| Newcomer | 0 | dafür 25 % mehr Erfahrung aus Spielen |
| Quereinsteiger | −5 | Abzug von den Startpunkten |

Zum Start verteilst du frei bis Stufe 10. Was du nicht verteilst, bleibt auf dem Konto. Der Werdegang ändert deinen Ruf nicht: Der Ruf entsteht im Spiel (Artikel Managerkarriere).

## Neue Punkte
- **Erfahrung:** Jeder Sieg bringt Erfahrung, je nach Wettbewerb. 1. Liga 10, 2. Liga 6, darunter 3; Landespokal 6 bis 25 (Finale); Europapokal 15 bis 40 (Pokal der Landesmeister). Ein Remis bringt ein Drittel, ein Sieg gegen einen klar stärkeren Gegner das Doppelte. Ist der Balken voll, gibt es einen **freien Punkt bis Stufe 6**, den du selbst setzt. Jeder weitere Balken ist etwas länger.
- **Meilensteine:** Wie Erfolge. Jeder gibt einmal einen Punkt mit Rang: **Bronze** bis Stufe 6, **Silber** bis 7, **Gold** bis 9, **Platin** bis 10. Jeden Punkt setzt du frei auf eine Fähigkeit deiner Wahl. **Im Spiel gibt es Stufe 10 nur mit Platin**, also nur für große internationale Titel. Titel bringen zusätzlich Erfahrung.

Vergebene Punkte bleiben, umverteilen geht nicht.

## Fenster beim Punktgewinn
Sobald du einen neuen Punkt bekommst, öffnet sich das Fenster **Neuer Fähigkeitspunkt**. Links steht, wofür du ihn bekommen hast (Meilenstein mit Rang oder Erfahrung aus Spielen) und wo er gilt. Rechts verteilst du ihn gleich. Was du nicht setzt, wartet unter Privat › Fähigkeiten.

## Alles auf Stufe 10?
Für alle acht Fähigkeiten auf 10 brauchst du acht Platin-, sechzehn Gold- und acht Silberpunkte. Das schafft nur eine Ausnahmekarriere über Jahrzehnte: mehrere Europapokalsiege, Meisterserien, ein interkontinentaler Vereinstitel und viele Jahre beim Verein. Einige der dafür nötigen Meilensteine sind verborgen, bis du sie erreichst. Die meisten Laufbahnen enden mit einigen Fähigkeiten auf 7 bis 9.

## Wer die Arbeit macht, zählt
Gibst du Vertragsverlängerungen an deinen Stab ab (**Aufgaben an Mitarbeiter übertragen**), verhandelt er mit seinem eigenen Können, deine Verhandlung wirkt dann nicht.
`,
};
