// =============================================================================
// Wiki-Artikel „Deine Fähigkeiten“ (game/managerSkills/, Privat › Fähigkeiten).
// =============================================================================
import type { WikiArticle } from './wiki';

export const MANAGER_SKILLS_WIKI: WikiArticle = {
  id: 'manager-skills',
  category: 'core',
  title: 'Deine Fähigkeiten als Manager',
  keywords: ['fähigkeiten', 'fähigkeitspunkte', 'punkte', 'level', 'erfahrung', 'xp', 'meilenstein', 'meilensteine', 'erfolge', 'bronze', 'silber', 'gold', 'angriffstraining', 'abwehrtraining', 'athletik', 'taktik', 'menschenführung', 'jugendarbeit', 'verhandlung', 'marketing', 'startpunkte', 'stufe 10', 'fenster', 'einsetzen', 'einsatz', 'übrige punkte', 'sponsorenabend', 'verfall', 'veraltet', 'auffrischen', 'saisonbilanz'],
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
- **Erfahrung:** Jeder Sieg bringt Erfahrung, je nach Wettbewerb. 1. Liga 10, 2. Liga 6, darunter 3; Landespokal 6 bis 25 (Finale); Europapokal 15 bis 40 (Pokal der Landesmeister). Ein Remis bringt ein Drittel, ein Sieg gegen einen klar stärkeren Gegner das Doppelte. Ist der Balken voll, gibt es einen **freien Punkt bis Stufe 6**, den du selbst setzt. Die ersten Balken werden länger, ab dem dritten Punkt bleibt der Balken gleich lang (700 Erfahrung).
- **Meilensteine:** Wie Erfolge. Jeder gibt einmal einen Punkt mit Rang: **Bronze** bis Stufe 6, **Silber** bis 7, **Gold** bis 10. Jeden Punkt setzt du frei auf eine Fähigkeit deiner Wahl. **Stufe 10 kostet zwei Goldpunkte**, Gold gibt es für große Erfolge und internationale Titel. Titel bringen zusätzlich Erfahrung. Im Spiel erscheinen die Punkte als **Münzen** (Bronze, Silber, Gold); ein voller Erfahrungsbalken gibt einen Bronzepunkt. An jeder Fähigkeit steht, welche Münzen die nächste Stufe kostet; eine gestrichelte Münze heißt „irgendein Punkt“. Beispiel: Stufe 8 kostet eine Goldmünze und eine beliebige.
- **Stufe setzen:** An jeder Fähigkeit stehen die Kosten der nächsten Stufe als graue Münzfelder. Ziehe die passenden Münzen aus dem Konto hinein (oder klicke erst die Münze, dann das Feld). Sind alle Felder belegt, wird der Knopf **Level** frei und die Stufe steigt. Eine gelegte Münze geht per Klick zurück ins Konto.

- **Saisonbilanz:** Jede Saison bringt Punkte nach deiner Leistung. Saisonziel erreicht: zwei Bronzepunkte. Im Europapokal gespielt: ein Bronzepunkt. Ziel klar übertroffen (drei Plätze besser oder Meister, obwohl nicht gefordert): ein Silberpunkt. Platz 2 oder 3 in der 1. Liga: ein Silberpunkt. Pokalsieg und Aufstieg: je ein Silberpunkt. Meisterschaft und Europapokalsieg: je ein Gold- und ein Silberpunkt. Das ist die Quelle, die nie versiegt, Meilensteine gibt es nur einmal.

Vergebene Punkte bleiben, umverteilen geht nicht.

## Wissen veraltet
Der Fußball entwickelt sich weiter: neue Trainingslehren, neue Taktiken, ein anderer Umgang mit Spielern. Was 1975 modern war, ist 1985 Standard und 1995 überholt. Deshalb **veraltet jede Fähigkeit über Stufe 4** mit jeder Saison ein Stück. Hohe Stufen veralten schneller als niedrige:

| Stufe | Verliert eine Stufe etwa alle |
|---|---|
| 5 | sieben Spielzeiten |
| 6 | fünf Spielzeiten |
| 7 | vier Spielzeiten |
| 8 | dreieinhalb Spielzeiten |
| 9 | drei Spielzeiten |
| 10 | zwei Spielzeiten |

Auf **Leicht** veraltet alles ein Viertel langsamer, auf **Schwer** ein Viertel schneller. Stufe 4 und darunter veraltet nie, das Grundwissen bleibt. Gesunken wird zum **Saisonwechsel**, höchstens eine Stufe je Fähigkeit und Saison. An jeder Fähigkeit steht, wann es so weit ist.

**Auffrischen:** Eine verlorene Stufe holst du mit **einem beliebigen Punkt** zurück, auch mit Bronze, bis zu der höchsten Stufe, die du schon einmal hattest. Was du einmal konntest, lernst du schnell wieder. Erst darüber gelten wieder die normalen Kosten.

Wer gut arbeitet, hält so seine Fähigkeiten hoch und hat noch Punkte für die Einsätze übrig: Ein Spitzenmanager mit Titeln hält im Schnitt etwa Stufe 8 bis 9 und hat dazu zwei bis drei Münzen je Saison für die Einsätze. Wer seine Ziele nur manchmal erreicht, pendelt sich um Stufe 6 ein, wer sie dauerhaft verfehlt, fällt Richtung Stufe 4 und 5 zurück.

## Höhere Stufen kosten mehr
Bis Stufe 6 kostet jede Stufe einen Punkt, **ab Stufe 7 zwei Punkte**. Einer der beiden muss so weit reichen (zum Beispiel Gold für Stufe 9), der andere darf jeden Rang haben, auch Bronze. Nur für **Stufe 10 müssen beide Gold sein**. Von Stufe 1 auf 10 braucht eine Fähigkeit 13 Punkte.

## Punkte einsetzen
Punkte, die du nicht in eine Fähigkeit steckst, kannst du für einen einmaligen kleinen Vorteil einsetzen. Jede Aktion hat **zwei Münzfelder**: Ziehe zwei Münzen aus dem Konto **Verfügbare Punkte** hinein (oder klicke erst die Münze, dann das Feld) und drücke **Einsetzen**. Eine gelegte Münze geht per Klick zurück. Jede Aktion geht einmal je Saison.

**Die Kombination bestimmt die Stärke:** Bronze zählt 1, Silber 2, Gold 3. Zwei Silbermünzen geben die Grundwirkung, zwei Bronzemünzen die Hälfte, zwei Goldmünzen das Anderthalbfache. Angezeigt wird immer die Wirkung der gerade gelegten Münzen, leer ±0.

| Aktion | Grundwirkung (2 × Silber) |
|---|---|
| Mannschaft einschwören | +5 Moral für den ganzen Kader |
| Vorstand überzeugen | +5 Vorstandsvertrauen |
| Fans mitnehmen | +4 Fanstimmung |
| Sponsorenabend | einmalige Einnahme, je nach Ansehen des Vereins |

Du findest die Einsätze unter Privat › Fähigkeiten und im Fenster **Neuer Fähigkeitspunkt**.

## Fenster beim Punktgewinn
Sobald du einen neuen Punkt bekommst, öffnet sich das Fenster **Neuer Fähigkeitspunkt**. Links steht, wofür du ihn bekommen hast (Meilenstein mit Rang, Saisonbilanz oder Erfahrung aus Spielen) und wo er gilt. Rechts verteilst du ihn gleich. Was du nicht setzt, wartet unter Privat › Fähigkeiten.

## Alles auf Stufe 10?
Für alle acht Fähigkeiten auf 10 brauchst du 104 Punkte, darunter 32 Goldpunkte. Das schafft nur eine Ausnahmekarriere über Jahrzehnte: mehrere Europapokalsiege, Meisterserien, ein interkontinentaler Vereinstitel und viele Jahre beim Verein. Einige der dafür nötigen Meilensteine sind verborgen, bis du sie erreichst. Weil Wissen veraltet, bleibt auch eine große Karriere nur mit laufenden Erfolgen oben. Die meisten erfolgreichen Laufbahnen halten ihre Fähigkeiten zwischen 7 und 9.

## Wer die Arbeit macht, zählt
Gibst du Vertragsverlängerungen an deinen Stab ab (**Aufgaben an Mitarbeiter übertragen**), verhandelt er mit seinem eigenen Können, deine Verhandlung wirkt dann nicht.
`,
};
