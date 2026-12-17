// =============================================================================
// Erklärtexte für die i-Hilfen (<InfoTip k="…" />, src/ui/InfoTip.tsx)
// =============================================================================
// Ein Eintrag = Titel + 1–3 Sätze, deutsch, „du“. `wiki` verweist auf einen
// Artikel in data/wiki.ts (Knopf „Mehr im Wiki“). Neue Begriffe hier ergänzen,
// nicht in den Seiten. Zahlen nur nennen, wenn sie im Code so feststehen.
// =============================================================================
import { CHARACTER_INFO } from './characterWords';

export interface InfoText {
  title: string;
  text: string;
  /** Artikel-ID in data/wiki.ts */
  wiki?: string;
}

export const INFO_TEXTS = {
  // ---------------------------------------------------------------- Spielplan
  wettbewerbeSaison: {
    title: 'Wettbewerbe dieser Saison',
    text: 'Alle Wettbewerbe, in denen dein Verein in dieser Saison spielt: Liga, Landespokal, Europapokal und Gipfelpokal – mit Trophäe, erreichter Runde, letztem Ergebnis und nächstem Gegner. Die Punkte zeigen die Runden: gefüllt = überstanden, umrandet = aktuelle Runde, rot = hier ausgeschieden.',
    wiki: 'match-calendar',
  },
  spielplan: {
    title: 'Spielplan & Termine',
    text: 'Kein Verein spielt an zwei Tagen hintereinander – zwischen zwei Pflichtspielen liegen mindestens zwei Tage. Pokal und Europapokal haben eigene Wochen; Wetter kann Spiele absagen (früher oft, heute selten), das Nachholspiel liegt dann unter der Woche, spätestens vor den letzten zwei Spieltagen.',
    wiki: 'match-calendar',
  },
  // ---------------------------------------------------------------- Weltdaten (Assistent)
  startjahr: {
    title: 'Startjahr',
    text: 'Die Welt entsteht so, wie sie in dieser Saison war: Ligen, Europapokal-Teilnehmer, Regeln und Preise der Epoche. Ansehen und Kaderstärke richten sich nach der Vorsaison – wie die Startsaison ausgeht, ist offen.',
    wiki: 'world-start',
  },
  ngLigensystem: {
    title: 'Ligensystem',
    text: 'Helle Kästen sind Ligen, in denen du im nächsten Schritt einen Verein wählen kannst. Graue Kästen sind der Unterbau: Sie laufen im Hintergrund mit und liefern Auf- und Absteiger, dort beginnen kannst du nicht.',
    wiki: 'league-system',
  },
  ngStarspieler: {
    title: 'Starspieler',
    text: 'Spieler nach dem Vorbild großer Namen der Fußballgeschichte: je nach Startjahr schon Profis bei starken Vereinen oder später Talente in ihren Heimatländern. Sie sind nirgends markiert – du musst sie selbst entdecken, etwa über Scouting. Du wählst, wie viele der vorgefertigten Starspieler dabei sind (alle, die meisten, manche oder keine); wer fehlt, wird durch einen erfundenen Star gleicher Stärke ersetzt.',
    wiki: 'world-start',
  },
  ngKaderstaerke: {
    title: 'Kaderstärke',
    text: 'Platz des Vereins in der Liga, wenn man nur die Stärke der Spieler vergleicht. Eine Schätzung – die genauen Kader entstehen erst beim Start.',
    wiki: 'world-start',
  },
  simtiefe: {
    title: 'Ligen der Welt',
    text: 'Deine Liga läuft mit vollen Kadern, Minute für Minute. Alle anderen Länder spielen ihre 1. und 2. Liga Spieltag für Spieltag: Hin- und Rückrunde, Ergebnis je Spiel aus Vereinsstärke und Heimvorteil, Tabelle nach der Punkteregel des Landes, Auf- und Abstieg, Europapokal-Plätze nach der Fünfjahreswertung. Tabellen, Spieltage und Begegnungen findest du unter Wettbewerbe › Liga. Eine Wahl der Simulationstiefe je Land gibt es nicht mehr – jede Liga wird gleich gründlich gespielt.',
    wiki: 'world-start',
  },
  ligenDerWelt: {
    title: 'Ligen der Welt',
    text: 'Stand der höchsten Liga jedes anderen Landes. Spieltag = gespielte von allen Spieltagen der Saison, Tabellenführer = aktueller Erster. „2. Liga n Staffeln“ heißt: die zweite Liga des Landes spielt in mehreren Staffeln, jede als eigene Liga. Ligaruf (0–100) ± Vorsaison zeigt, wie stark die Liga gerade ist – je höher, desto stärker die Vereine und desto mehr Europapokal-Plätze. Ein Klick auf eine Zeile öffnet Tabelle und Begegnungen unter Wettbewerbe › Liga.',
    wiki: 'league-reputation',
  },
  ligenstruktur: {
    title: 'Ligensystem',
    text: 'Die Pyramide zeigt die Ligen des Landes in dieser Saison bis zur 4. Ebene, mit den historischen Namen, Staffeln und Mannschaftszahlen. Jeder Kasten zeigt die Trophäe der Liga (Meisterschale, Meisterteller der Staffel, DDR-Meisterpokal) und Auf- und Abstieg: „3 Auf“ = direkte Aufsteiger, „Aufstiegsrunde“ = die Meister spielen weniger Plätze aus, „+1 bester Zweiter“ = der stärkste Zweite steigt mit auf, „3 Ab“ = Absteiger, „Relegation“/„Play-offs“ = Entscheidungsspiele um einen Platz nach den Regeln des Landes und der Saison. Gestrichelte Kästen sind nur Struktur und werden nicht simuliert. Ein Klick auf einen Kasten zeigt links die Vereine. Rechts stehen die Pokale des Landes mit Sieger und der Platz in der Fünfjahreswertung. Oben rechts blätterst du durch die Zeiträume, in denen die Struktur gleich war. Ligen, die es nicht mehr gibt, tragen den Stempel „Archiviert“.',
    wiki: 'league-system',
  },
  fuenfjahreswertung: {
    title: 'Fünfjahreswertung',
    text: 'Die Länderwertung des Europapokals: Je Saison bekommt ein Land den Durchschnitt der Punkte seiner Starter – wie beim historischen Vorbild: 2 je Sieg, 1 je Remis, dazu Bonuspunkte für erreichte Runden und Gruppenphasen nach den Regeln der Epoche. Beim Spielstart stehen die echten Werte der fünf Vorsaisons. Die Summe der letzten fünf Saisons ergibt den Rang, der Rang die Startplätze der nächsten Saison in jedem Wettbewerb. Für dein Land stehen sie damit fest; die anderen Länder werden beim Saisonwechsel mit der laufenden Saison neu gereiht. Die ganze Tabelle (Wettbewerbe › International › Fünfjahreswertung) zählt die laufende Saison live mit; ein Klick auf Saisonpunkte zeigt die Punkte je Verein.',
    wiki: 'league-system',
  },
  laenderprofil: {
    title: 'Länderprofil',
    text: 'Ein Klick auf eine Flagge öffnet das Profil des Landes: Ligaruf und Startplätze im Europapokal, Nationalmannschaft mit Länderspielen und Aufgebot, Tabellen und Ligensystem. Was das Spiel für ein Land oder eine Zeit nicht kennt, steht als „keine Daten“ da.',
    wiki: 'country-profile',
  },
  laenderprofilSpieler: {
    title: 'Beste Spieler des Landes',
    text: 'Alle Spieler dieser Nationalität in der Spielwelt – volle Kader und Weltspieler –, nach Stärke. Spieler zerfallener Staaten zählen für den Nachfolger.',
    wiki: 'country-profile',
  },
  zukunftsregeln: {
    title: 'Zukünftige Regeländerungen',
    text: 'Die Chronik reicht bis heute mit echten Regeln. Danach erfindet das Spiel plausible Änderungen, die wirklich wirken: Trainer-Challenge (längere Nachspielzeit), Kopfverletzungs-Wechsel ohne Kontingent, Zeitstrafe mit der Blauen Karte, Einkick statt Einwurf und die Kaderkostenquote für alle Profivereine. Ausgeschaltet bleibt es bei den Regeln der Saison 2026/27; fiktive Ereignisse erscheinen weder in Nachrichten noch in der Chronik. Die Wahl gilt für das ganze Spiel.',
    wiki: 'chronicle-future-rules',
  },
  entwicklung: {
    title: 'Was folgt der Geschichte?',
    text: 'Ligen und Vereine: Auch die Großklubs werden je nach Realismus zur echten Geschichte gezogen (Ruf, Marke, Geld aus dem Umfeld) – dein Verein nie. Nur die Ligen: Die Stärke der Länder folgt der Geschichte, jeder Verein ist frei. Die Lenkung der Vereine gibt es nur mit Heimatland Deutschland.',
    wiki: 'ai-history-mode',
  },
  ligaruf: {
    title: 'Ligaruf & Entwicklung der Ligen',
    text: 'Jedes Land im Hintergrund hat einen Ligaruf von 0 bis 100. 4 Punkte Ruf sind 1 Punkt Stärke für alle Vereine des Landes – das wirkt auf Europapokal-Erfolge, Fünfjahreswertung und Startplätze. Realismus Historisch: Am Saisonende wird mindestens ein Viertel der Abweichung zum echten Ruf abgebaut. Lebendige Geschichte: höchstens 2 Punkte Korrektur je Saison für alle Länder. Frei: nur die Europapokal-Ergebnisse zählen. Dein Heimatland bleibt außen vor.',
    wiki: 'league-reputation',
  },
  rufLaender: {
    title: 'Ruf der Länder',
    text: 'Alle Länder der Welt mit eigener Liga, sortiert nach dem Ligaruf ihrer höchsten Liga (0–100, derselbe Wert wie oben im Länderprofil). Dazu die Veränderung zur Vorsaison und über fünf Saisons, der Platz in der Fünfjahreswertung (nur Europa) und die Nationalmannschaft mit Stärke und Platz in der Weltrangliste. Oben rechts filterst du nach Kontinent, die Spaltenköpfe sortieren. Ein Klick auf ein Land öffnet sein Länderprofil.',
    wiki: 'league-reputation',
  },
  ligaansehen: {
    title: 'Ansehen der Ligen',
    text: 'Alle Ligen der Welt nach Ansehen (0–100; die beste Liga einer Zeit steht bei rund 90 – bis 100 kommt nur, wer mehrere Jahre hintereinander fast alle Europapokale gewinnt): Europa, die großen Ligen in Übersee (Brasilien, Argentinien, Mexiko, USA, Japan, China, Saudi-Arabien), dein Heimatland und darunter die 2. bis 4. Ligen, die das Spiel führt. Eine untere Liga erbt einen Anteil am Ansehen der Liga darüber: mehr in reichen Ländern, weniger bei Halbprofis und Amateuren – so steht die deutsche 2. Liga weit vor vielen ersten Ligen. „Vorjahr“ und „5 Jahre“ zeigen, wie sich das Ansehen verändert hat. Die Kaufkraft sagt, wie viel Ablöse und Gehalt die Vereine im Weltvergleich zahlen können – sie entscheidet mit, wohin die Stars wechseln. Übersee-Ligen werden erst mit ihrer Zeit wichtig: die nordamerikanische Liga 1975–1984 und wieder ab 1996, Japan ab 1993, China mit dem Geldschub ab 2015, Saudi-Arabien ab 2023.',
    wiki: 'world-investors',
  },
  ligaansehenLand: {
    title: 'Die gewählte Liga',
    text: 'Klick links auf eine Liga, um sie hier zu sehen: Ansehen, Veränderung und Kaufkraft, ein Satz zur Lage, der Verlauf seit 1975 neben deinem Land und darunter, was das Ansehen bewegt – je Ursache die Punkte der letzten fünf Saisons, also wann sie dazukamen oder verloren gingen.',
    wiki: 'league-reputation',
  },
  investorenWelt: {
    title: 'Investoren im Weltfußball',
    text: 'Viele Vereine haben einen Eigentümer von außen – heute vor allem in England (drei von vier Vereinen), dann Italien und Frankreich; in Deutschland wegen 50+1 nur wenige. Je nach Art bringt er kaum (fremdfinanzierter Kauf), etwas (Finanzinvestor, Mehrvereins-Gruppe), viel (Mäzen, Unternehmer) oder sehr viel frisches Geld (Staatsfonds) – damit zahlt der Verein höhere Gehälter und Ablösen, und Stars wechseln eher dorthin. Historisch: jede Übernahme wie in echt; Standard: überwiegend wie in echt; Frei: Investoren suchen sich den gerade attraktivsten Verein der Welt – auch in deiner Liga, nie deinen Verein. Ab 2026 kommen jedes Jahr neue Übernahmen dazu.',
    wiki: 'world-investors',
  },
  // ---------------------------------------------------------------- Spieler-Zustand
  frische: {
    title: 'Frische',
    text: 'Wie ausgeruht ein Spieler gerade ist (0–100). Ein Spiel kostet je nach Einsatzzeit und Müdigkeit bis zu 45 Punkte; jeden Tag kommen etwa 40 % der Lücke zu 100 zurück (bei 50 rund +20, bei 80 rund +8, die letzten Punkte langsam) – an Regenerations- und freien Tagen mehr, bei hartem Training weniger. Wer müde anreist, beginnt das Spiel mit weniger Energie und verletzt sich leichter. Batterie dunkelgrün = voll erholt, rot = erschöpft.',
    wiki: 'condition-frische',
  },
  fitness: {
    title: 'Fitness',
    text: 'Grundkondition – baut sich über Training langsam auf und sinkt durch Einsätze. Geht leicht in die Tagesstärke ein (Fitness 0 = rund 10 % weniger). Hantel dunkelgrün = topfit, rot = kaum belastbar.',
    wiki: 'condition-fitness',
  },
  form: {
    title: 'Form',
    text: 'Form zeigt, wie gut ein Spieler im System zurechtkommt (0–100, 50 = Durchschnitt). Gute Noten, Siege und sinnvolles Training heben sie; sie wirkt leicht auf die Leistung (bis ±2,5 %). Daumen in kräftigem Grün = Topform, blasses Grau-Grün = Formtief.',
    wiki: 'condition-form',
  },
  moral: {
    title: 'Moral',
    text: 'Wie zufrieden der Spieler gerade ist – in fünf Stufen, als Smiley von rot (sehr unzufrieden) bis dunkelgrün (sehr glücklich). Moral wirkt leicht auf Leistung und Entwicklung und beeinflusst Vertragsgespräche.',
    wiki: 'condition-form',
  },
  kraft: {
    title: 'Energie im Spiel',
    text: 'Verbleibende Energie während der Partie (Batterie). Sie sinkt mit jeder Minute – je nach Ausdauer, Laufarbeit, Taktik und Wetter; wer nicht ausgeruht ist (Frische), beginnt schon mit weniger. Nach 90 Minuten bleiben Feldspielern meist 45–62, dem Torwart etwa 84–85. Bis 80 spielt ein Spieler voll, darunter immer schlechter: bei 60 etwa −5 % je Duell, bei 50 −8 %, bei 40 −12 %; das Verletzungsrisiko steigt ab 70 (bei 50 ×1,35, bei 40 ×1,6). Ab der 60. Minute hilft ein frischer Einwechselspieler.',
    wiki: 'match-engine',
  },
  charakterwerte: {
    title: 'Charakter und Einstellung',
    text: 'Professionalität, Ehrgeiz, Anpassungsfähigkeit, Konstanz und Nervenstärke – fünf Stufen von „sehr niedrig“ bis „sehr hoch“. Bei deinen Spielern kennt das Trainerteam sie genau. Bei fremden Spielern hängt es von der Kenntnis ab (wie im Transfermarkt): wenig = unbekannt, mittel = grobe Einschätzung über zwei Stufen, genau bekannt = genau.',
    wiki: 'player-hidden-values',
  },
  konstanz: {
    title: 'Konstanz',
    text: CHARACTER_INFO.consistency,
    wiki: 'player-hidden-values',
  },
  mentor: {
    title: 'Mentor und Charakter-Entwicklung',
    text: 'Junge Spieler bis 21 schauen sich vom Mentor seinen Charakter ab – im Guten wie im Schlechten: Ein Vorzeigeprofi macht sie professioneller, ein Lebemann eher nicht. Je jünger der Spieler, desto stärker die Prägung; ab 22 ist der Charakter gefestigt. Verwandte Position und ein Mentor mit dem Merkmal „Mentor“ verstärken die Wirkung. Ein guter Jugendtrainer hebt die Professionalität der Jugend langsam an, aber nur bis zu einem gewissen Maß. Sichtbar wird die Veränderung in der nächsten Bewertungsrunde.',
    wiki: 'player-traits',
  },
  trainingsfleiss: {
    title: 'Professionalität',
    text: CHARACTER_INFO.professionalism,
    wiki: 'player-hidden-values',
  },
  nervenstaerke: {
    title: 'Nervenstärke',
    text: CHARACTER_INFO.bigMatchTemperament,
    wiki: 'player-hidden-values',
  },
  ehrgeiz: {
    title: 'Ehrgeiz',
    text: CHARACTER_INFO.ambition,
    wiki: 'player-hidden-values',
  },
  anpassung: {
    title: 'Anpassungsfähigkeit',
    text: CHARACTER_INFO.adaptability,
    wiki: 'player-hidden-values',
  },

  // ---------------------------------------------------------------- Spieler-Bewertung
  staerke: {
    title: 'Stärke',
    text: 'Gesamtwert des Spielers auf seiner Stammposition (0–100), berechnet aus den für diese Position wichtigen Attributen. Auf fremden Positionen ist er schwächer. Bei fremden Spielern siehst du eine Schätzung deines Stabs als Spanne (z. B. 62–70): Der wahre Wert liegt immer darin, aber nicht unbedingt in der Mitte; je besser du den Spieler kennst, desto enger. Sichtbare Fähigkeiten (Abschluss, Tempo, Kopfball …) kennt man früher genau als Ausdauer, Konzentration oder Entscheidungen.',
    wiki: 'squad-attributes',
  },
  potenzial: {
    title: 'Potenzial (Scout-Sterne)',
    text: 'Einschätzung, wie gut der Spieler einmal werden kann – als Spanne in Sternen (bis 5). Fremde Spieler schätzen deine Scouts (Scouting-Stab, Datenzentrum), ältere sind leichter einzuschätzen; danebenliegen können sie trotzdem. Wie eng die Spanne ist, hängt von der Kenntnis ab – überall dieselbe Spanne wie im Transfermarkt. Deinen Kader beim Spielstart und jeden Neuzugang kennst du genau. Eigengewächse lernt dein Trainerteam mit den Jahren kennen: Jede volle Saison im Verein (Jahre in deiner Jugend zählen mit) macht die Spanne schmaler, nach drei Saisons ist das Potenzial genau bekannt.',
    wiki: 'youth-potential',
  },
  eignung: {
    title: 'Eignung',
    text: 'Wie gut der Spieler auf genau diese Position passt (0–100). Auf der Stammposition entspricht sie der Stärke, auf Nebenpositionen etwas weniger, auf fremden deutlich weniger.',
    wiki: 'suitability',
  },
  vertrautheit: {
    title: 'Vertraute Positionen',
    text: 'Wie viele Spieler der Startelf auf ihrer Stamm- oder Nebenposition stehen. Spieler auf ungewohnten Positionen spielen unter ihrer Stärke und machen mehr Fehler.',
    wiki: 'position-weights',
  },
  marktwert: {
    title: 'Marktwert',
    text: 'Grobe Schätzung, was der Spieler auf dem Transfermarkt bringt – aus Stärke, Alter, Potenzial und Vertragslaufzeit. Die tatsächliche Forderung des Vereins kann deutlich darüber oder darunter liegen. Bei fremden Spielern siehst du eine Spanne deines Stabs – bei Spielern deiner Liga und internationalen Stars (fast) genau.',
    wiki: 'transfers-market',
  },
  erfahrung: {
    title: 'Erfahrung',
    text: 'Wächst mit jedem Pflichtspiel und sinkt nie. Wichtige Wettbewerbe zählen mehr (Europapokal, Relegation, Transatlantik-Pokal, Länderspiele, WM/EM), dazu Titel. Wer in vielen verschiedenen Wettbewerben gespielt hat, lernt aus jedem Spiel etwas mehr; der erste Einsatz in einem neuen Wettbewerb gibt einen Schub. Je erfahrener, desto langsamer geht es weiter: Stammspieler kommen etwa mit 30–33 auf 90, Nationalspieler mit Europapokal früher. Erfahrene Spieler schwanken weniger und bleiben in engen Spielen ruhiger.',
    wiki: 'match-engine',
  },
  zufriedenheit: {
    title: 'Zufriedenheit',
    text: 'Wie wohl sich der Spieler mit Vertrag, Einsatzzeit und Verein fühlt (0–100). Unter etwa 45 denkt er an einen Wechsel, lässt sich leichter abwerben und stört den Kabinenfrieden.',
    wiki: 'squad-contracts',
  },
  persoenlichkeit: {
    title: 'Persönlichkeit',
    text: 'Verdeckte Charakterzüge wie Ehrgeiz, Treue, Geldgier oder Heimatverbundenheit. Sie bestimmen, was ein Spieler sich wünscht und wohin er wechseln möchte – deine Scouts erkennen sie nur nach und nach.',
    wiki: 'transfers-wishes',
  },
  karrierephase: {
    title: 'Karrierephase',
    text: 'Junge Spieler wollen Einsatzzeit und Entwicklung, Spieler im besten Alter Titel oder Geld, ältere eher Sicherheit und Heimatnähe. Die Phase verschiebt, welche Wünsche zählen.',
    wiki: 'transfers-wishes',
  },
  teamstimmung: {
    title: 'Teamstimmung',
    text: 'Stimmung der ganzen Mannschaft (0–100) aus den letzten Ergebnissen, dem Saisonziel, der Laune der Führungsspieler, Zusammenhalt und deinen Maßnahmen. Sie fließt in die Moral jedes Spielers und wirkt direkt im Spiel: Bei guter Stimmung performt die Mannschaft etwas besser, bei sehr guter spürbar besser. Normale Stimmung – auch nach ein paar Niederlagen – ändert nichts; erst in einer echten Krise bringt die Mannschaft weniger Leistung. Genaue Werte im Wiki.',
    wiki: 'condition-kabine',
  },
  teamchemie: {
    title: 'Teamchemie',
    text: 'Stimmung der Mannschaft als Ganzes: überwiegend aus der Moral, zum kleineren Teil aus der Form aller Spieler. Eine gute Chemie hilft in engen Spielen.',
    wiki: 'condition-form',
  },

  // ---------------------------------------------------------------- Training
  trainingsplan: {
    title: 'Wochen-Trainingsplan',
    text: 'Bis zu drei Einheiten pro Tag. Hohe Intensität bringt mehr Fortschritt, kostet aber Fitness und Frische; Regeneration baut sie wieder auf. Vor Spieltagen lieber leicht trainieren.',
    wiki: 'training-planner',
  },
  wochenwirkung: {
    title: 'Trainingsinfo',
    text: 'Zustand deines Kaders (Durchschnitt) und was die angezeigte Woche bringt: Fitness je Trainingstag, Verletzungsrisiko, Entwicklungstempo und die Schwerpunkte je Bereich. Die Balken lenken, welche Attribute bei den nächsten Bewertungen wachsen. Hallentraining (1976–2004) wirkt von November bis Januar voll und gibt Hallenform fürs nächste Turnier (+0,5 Hallenstärke je Einheit der letzten 14 Tage, höchstens +2), sonst nur halb.',
    wiki: 'training-planner',
  },
  trainingIntensitaet: {
    title: 'Intensität',
    text: 'Wie hart die Woche ist – gemessen an der Fitness-Bilanz je Trainingstag (Grund-Erholung 10 minus Belastung). Ab „Sehr hart“ sinkt die Fitness, Verletzungen werden wahrscheinlicher und Überlastung bremst die Entwicklung.',
    wiki: 'training-fitness',
  },
  trainingBelastung: {
    title: 'Belastung je Tag',
    text: 'Summe der Belastung aller Einheiten eines Tages. Auslaufen und freie Felder belasten nicht, der Spieltag zählt voll. Mehrere harte Tage hintereinander oder ein harter Tag direkt vor dem Spiel kosten Frische.',
    wiki: 'training-fitness',
  },
  trainingBedienung: {
    title: 'Bedienung',
    text: 'Feld anklicken: rechts erscheint die Einheit mit ihrer Wirkung. „Tauschen“ bzw. „Baustein wählen“ zeigt die Bausteine, ein Klick setzt einen ins Feld. Felder untereinander ziehen tauscht sie, Doppel- oder Rechtsklick leert ein Feld.',
    wiki: 'training-planner',
  },
  trainingSchwerpunkt: {
    title: 'Schwerpunkt',
    text: 'Ein Wert, auf den der Spieler im Training besonders achtet. Er steigt deutlich schneller, die übrigen Werte zusammen um genau so viel langsamer – insgesamt lernt der Spieler nicht mehr, nur gezielter. Am Deckel eines Werts bringt der Schwerpunkt nichts mehr.',
    wiki: 'training-planner',
  },
  trainingsgruppen: {
    title: 'Trainingsgruppen',
    text: 'Der Wochenplan gilt für alle; die fünf Gruppen (Torhüter, Abwehr, Mittelfeld, Angriff, Reha) bestimmen, wie jeder Mannschaftsteil ihn umsetzt. Leitung: je besser der Trainer im Fach, desto mehr Lernreiz; ohne eigenen Trainer leitet der Cheftrainer nebenbei. Mehr als 8 Spieler je Trainer senken den Lernreiz. Härte verschiebt Lernreiz, Belastung und Verletzungsrisiko; der Schwerpunkt lässt einen Bereich schneller steigen, die übrigen langsamer.',
    wiki: 'training-planner',
  },
  langfristig: {
    title: 'Saisonverlauf',
    text: 'Jede kommende Woche bis Saisonende mit den echten Spielterminen und dem Plan, der dann gilt. Wähle eine Woche und eine Vorlage: Ab diesem Montag lädt der Trainerstab die Vorlage in deinen Wochenplan.',
    wiki: 'training-planner',
  },
  schwerpunkte: {
    title: 'Schwerpunkte der Woche',
    text: 'Welche Attribute dein Plan diese Woche besonders fördert. Training füllt verdeckte Fortschrittswerte – sichtbar wird ein Punkt erst nach einiger Zeit.',
    wiki: 'training-planner',
  },
  belastung: {
    title: 'Belastung',
    text: 'Durchschnittliche Frische und Fitness deines Kaders. Liegt die Frische dauerhaft niedrig, steigen Verletzungsrisiko und Leistungsabfall – dann Regeneration einplanen.',
    wiki: 'training-fitness',
  },
  philosophie: {
    title: 'Trainingsphilosophie',
    text: 'Grundausrichtung je Saisonabschnitt, z. B. mehr Kondition in der Vorbereitung oder Spielfrische in der Rückrunde. Schwerpunkte bringen Vorteile, haben aber auch Nebenwirkungen.',
    wiki: 'training-philosophy',
  },
  jugendProfitraining: {
    title: 'Jugendspieler im Profitraining',
    text: 'Jugendspieler ab 15 trainieren mit den Profis mit, spielen aber weiter in ihrer Jugendmannschaft und sind bei den Profis nicht spielberechtigt (dafür „Verfügbar machen“ ab 17, ab 2020/21 ab 16). Alle Mittrainierenden entwickeln sich gleich viel schneller. Je mehr Jugendspieler (mit abgestellten) dabei sind, desto größer der Abzug am Training der Profis: erst Keiner, ab dem vierten Minimal, bis Deutlich; höchstens 8 zugleich.',
    wiki: 'youth-call-up',
  },
  foerderspieler: {
    title: 'Förderspieler',
    text: 'Bis zu drei Spieler, um die sich das Trainerteam besonders kümmert: Sie entwickeln sich etwa ein Viertel schneller, der Rest des Kaders bekommt etwas weniger Aufmerksamkeit.',
    wiki: 'training-philosophy',
  },
  trainingslager: {
    title: 'Trainingslager',
    text: 'Ein paar Tage abseits des Alltags im Sommer oder Winter. Je nach Ziel, Unterkunft und Schwerpunkt bringt es Fitness, Zusammenhalt oder Taktik – Reise und hartes Programm kosten aber Frische und Geld.',
    wiki: 'training-camps',
  },
  campPoints: {
    title: 'Punkteverteilung im Trainingslager',
    text: 'Du verteilst 21 Punkte auf sieben Bereiche (höchstens 8 je Bereich). Drei je Bereich entsprechen dem ausgewogenen Lager; mehr Punkte verstärken die Wirkung des Bereichs, weniger schwächen sie. Die Punkte auf Taktik bezahlen die Taktik-Inhalte.',
    wiki: 'training-camps',
  },
  hoehentraining: {
    title: 'Höhentraining',
    text: 'Training in der Höhe wirkt verzögert: Erst einige Tage nach der Rückkehr steigt die Fitness spürbar. Direkt danach sind die Spieler eher müde.',
    wiki: 'training-camps',
  },
  sponsorpflicht: {
    title: 'Sponsor-Pflichtreise',
    text: 'Manche Sponsoren verlangen im Vertrag ein Trainingslager oder eine Reise in ihr Land. Lässt du sie aus, sinkt das Ansehen beim Partner und es kann Geld kosten.',
    wiki: 'training-camps',
  },
  halle: {
    title: 'Hallenfußball',
    text: 'Von 1976 bis 2004 gab es im Winter Hallenturniere. Eine Zusage bringt Antrittsgeld, Prämien und – in der eigenen Stadt – etwas Fan-Stimmung, kostet aber deutlich Frische und birgt Verletzungsrisiko.',
    wiki: 'indoor-football',
  },
  ironman: {
    title: 'Ironman',
    text: 'Ein einziger Spielstand, den das Spiel selbst speichert: nach dem Start, jeden Montag, vor dem Anpfiff im Textmodus, nach jedem eigenen Spiel, am Saisonende und beim Verlassen. Laden im laufenden Spiel gibt es nicht. Wer ein laufendes Spiel verlässt, findet es beim nächsten Laden zu Ende simuliert vor. Die Wahl gilt für die ganze Partie.',
    wiki: 'ironman',
  },
  hallenModus: {
    title: 'Hallenturniere',
    text: 'Historisch: Hallenturniere wie in echt – Einladungsturniere ab 1976, ein Hallenfinale von 1988 bis 2001, danach laufen sie aus; ab 2005 keine mehr. Halb historisch: genauso, doch später kann der Hallenfußball zurückkehren – erst mit einzelnen Hallen-Cups, bei voller Halle wieder mit Hallenfinale, bei Absagen schläft er wieder ein. Durchgängig: Das Hallenfinale bleibt jeden Winter. Ab 2005 passen sich die Turniere den vollen Kalendern an: nur in einer ausreichend langen Winterpause, nie in der Vorbereitung vor dem Rückrundenstart, nie im Wintertrainingslager, beim Klub-Weltturnier oder während eines Turniers der Nationalmannschaften – und die meisten Vereine schicken Nachwuchs und Rotationsspieler. Gilt für die Turniere in Deutschland; Turniere im Ausland folgen ihrer Geschichte.',
    wiki: 'indoor-football',
  },
  hallenWertung: {
    title: 'Hallenfinal-Wertung',
    text: 'Historisch zählt der Schnitt aller Spiele der Qualifikationsturniere (Ø Punkte je Spiel, dann Tordifferenz je Spiel, dann Tore) – ein starkes Turnier kann reichen. In den Einstellungen kannst du stattdessen Platzierungspunkte je Turnier wählen (Sieger 10, Zweiter 7, Dritter 5, Vierter 4, dahinter 3/2/1; Gleichstand nach Schnitt). Die besten 8 Vereine der beiden oberen Ligen fahren zum Hallenfinale; wer verzichtet oder noch ein Pflichtspiel hat, macht Platz für Nachrücker. Ohne Hallenfinale (vor 1988, nach 2001) zählen Turniersiege, dann Punkte.',
    wiki: 'indoor-football',
  },
  hallenAusland: {
    title: 'Hallenturniere im Ausland',
    text: 'Auch in Nachbarländern gab es große Hallenturniere: in Wien (Stadthalle, bis 2009), Genf (ab 1982), Paris (1984–1991), die Schweizer Hallenmeisterschaft (1997–1999, Vorrunden und Finale der Besten), in Graz und die englischen Five- und Six-a-side-Turniere in London und Birmingham/Manchester. Gespielt wird wie bei den deutschen Turnieren; dein Verein kann eingeladen werden, wenn es in seine Winterpause passt. Turniere im eigenen Heimatland gelten als Heimturniere. Hier stehen die Sieger je Winter.',
    wiki: 'indoor-football',
  },
  hallenkoenige: {
    title: 'Hallenkönige',
    text: 'Ewige Bestenliste der Hallenspieler. Der Hallenruf wächst mit jedem Hallentor (+1), jedem Turniersieg (+3) und jedem Hallenfinal-Sieg (+5 zusätzlich). Hallenspezialist sind die rund 15 besten aktiven Hallenspieler – die Schwelle hängt von der Epoche ab (früh niedriger, in der Hallenfinal-Zeit höher) und steht unter der Liste. Das Etikett steht in der Hallenkader-Auswahl und im Spielerprofil.',
    wiki: 'indoor-football',
  },
  ligaLand: {
    title: 'Land wählen',
    text: 'Schalte durch die Ligen anderer Länder; die Wettbewerbswahl zeigt alle Ligen des Landes nach Ebene, ganz unten den Unterbau ohne Spielbetrieb. Alle Auslandsligen (1. und 2. Liga) werden Spieltag für Spieltag gespielt: laufende Tabelle, Heim/Auswärts/Form, Stand nach jedem Spieltag und alle Begegnungen – auch für die letzten zehn Saisons. Das Ergebnis entsteht aus Vereinsstärke und Heimvorteil. Torschützen, Vorlagen, Karten und Weiße Weste kommen aus dem Spielerpool, der Landespokal wird Runde für Runde ausgespielt. Saisons vor Spielbeginn kommen aus den Weltdaten.',
    wiki: 'world-start',
  },
  hallenMasters: {
    title: 'Hallenfinale',
    text: 'Das Finalturnier der Hallensaison (1988–2001) für die besten Mannschaften der Tour. Ein Sieg bringt eine Prämie, für die Liga zählt er nicht.',
    wiki: 'indoor-football',
  },

  // ---------------------------------------------------------------- Taktik
  taktiktafel: {
    title: 'Zeichensprache der Taktik',
    text: 'Weiß zeigt die Anweisungen der Mannschaft, Orange den gewählten Spieler, Grün seine Harmonie mit den Nachbarn (Rot = Reibung). Durchgezogener Pfeil = Laufweg, gestrichelt = Pass, Wellenlinie = Dribbling, Doppelpfeil = Fernschuss. Die Mannschaftslinien tragen ihre Beschriftung direkt am Weg. Gegen den Ball: Pressinglinie, Abwehrlinie und der Block dazwischen mit seiner Tiefe in Metern. Der Co-Trainer markiert bis zu drei Stellen: grün = passt, rot = Risiko.',
    wiki: 'tactic-options',
  },
  taktikSpielraum: {
    title: 'Grundidee und Spielraum',
    text: 'Deine Taktik entsteht mit „Neue Taktik erstellen“ (oder durch Laden). Sie ist danach die Grundidee: Mentalität und Einsatz stellst du je Spiel frei ein, jede andere Anweisung darf eine Stufe davon abweichen. Auf den Kacheln zeigen die Pfeile, wohin du noch verstellen darfst; ein Schloss heißt fest (Deckung, Abseitsfalle, Gegenpressing). Für einen großen Umbau startest du eine neue Taktikerstellung. Formation, Rollen und Einzelanweisungen bleiben frei.',
    wiki: 'tactic-options',
  },
  anweisungen: {
    title: 'Anweisungen',
    text: 'Jede Anweisung ist eine Zeile mit Wahl-Boxen, die dunkle Box ist gewählt. Fahr mit der Maus über eine Box: Du siehst, was sie bringt und kostet. Eine blasse Box lässt die Zeit oder deine Formation noch nicht zu – der Grund steht in der Einblendung.',
    wiki: 'tactic-options',
  },
  harmonie: {
    title: 'Harmonie',
    text: 'Wie gut zwei Nachbarn in der Aufstellung zusammenpassen: Blind, Gut, Okay, Fremd oder Reibung. Meist sind es Okay oder Fremd. Gut und Blind gibt es nach vielen Spielen nebeneinander, wenn die beiden sich auch persönlich verstehen – oder sofort, wenn zwei selten von Anfang an einen Draht zueinander haben. Gute Harmonie stärkt beide Spieler um bis zu 3 %, Reibung schwächt sie.',
    wiki: 'harmony',
  },
  harmonieReibung: {
    title: 'Reibung',
    text: 'Zwischen den beiden gibt es Streit oder sie können nicht miteinander. Nebeneinander aufgestellt spielen beide schwächer und es kommen weniger Pässe an. Ein Streit legt sich nach einigen Monaten, ein Teamevent oder ein beruhigendes Gespräch hilft früher.',
    wiki: 'harmony',
  },
  eingespieltheit: {
    title: 'Eingespieltheit',
    text: 'Wie gut die Mannschaft beherrscht, was du verlangst: Formation (40 %), Anweisungen (40 %) und Stammelf (20 %, aus den letzten drei Spielen). Jede Umstellung kostet zunächst – Spiele und Taktik-Einheiten im Training üben sie ein. Ab 80 hilft sie, darunter spielt die Elf schwächer und macht mehr Fehler.',
    wiki: 'tactic-cohesion',
  },
  spielerrollen: {
    title: 'Rollen',
    text: 'Eine Rolle legt fest, wie ein Spieler seine Position spielt: wer die Pässe schlägt, wer mit nach vorn geht, wer absichert. Das „i“ an jeder Rolle erklärt sie. Manche Rollen bringen Einzelanweisungen als Vorgabe mit.',
    wiki: 'tactic-roles',
  },
  mentalitaet: {
    title: 'Mentalität',
    text: 'Grundhaltung deiner Elf. Offensiv bringt mehr Angriffe, öffnet aber Räume; defensiv steht sicherer, schafft weniger Chancen; Konter lauert auf Ballgewinne und schnelle Wege nach vorn; sehr offensiv wirft fast alle nach vorn, hinten wird es offen.',
    wiki: 'tactics',
  },
  abseitsfalle: {
    title: 'Abseitsfalle',
    text: 'Die Abwehr rückt gemeinsam heraus, um Gegner ins Abseits zu stellen. Klappt es, ist der Angriff vorbei – verpasst einer den Moment, steht ein Stürmer allein vor dem Tor.',
    wiki: 'tactic-options',
  },
  taktikFormation: {
    title: 'Formation',
    text: 'Die Formation wählst und änderst du nur unter Aufstellung › Aufstellung – auch im Spiel über den Wechsel-Bildschirm. Die Taktik-Seite zeigt sie, lässt sie aber unberührt, auch beim Laden einer gespeicherten Taktik.',
    wiki: 'tactics',
  },
  formation: {
    title: 'Formation',
    text: 'Grundordnung auf dem Platz. Libero-Systeme prägen die 70er und 80er, die Viererkette setzt sich in den 90ern durch. Die Formation legt fest, welche Positionen du besetzen musst.',
    wiki: 'tactics',
  },
  standards: {
    title: 'Kapitän & Standards',
    text: 'Die Führungsstärke des Kapitäns verstärkt deine Zurufe im Textmodus. Die Schützen führen Elfmeter, Freistöße und Ecken aus – gute Schützen machen aus Standards echte Chancen.',
    wiki: 'set-pieces',
  },
  festEinrasten: {
    title: 'Fest einrasten',
    text: 'An: Spieler springen auf feste Positionen des Rasters. Aus: Du kannst sie frei verschieben – etwa einen Flügelspieler etwas weiter innen. Die Position bestimmt, welche Eignung zählt.',
    wiki: 'position-weights',
  },

  auszeichnungen: {
    title: 'Vereinsauszeichnungen',
    text: 'Besondere Leistungen über eine Saison oder mehrere Jahre bringen dauerhafte Boni in Bronze, Silber oder Gold. Jede Stufe gilt 5 Jahre und verlängert sich, wenn du die Hürde erneut schaffst. Fahre über eine Medaille, um Voraussetzung und Wirkung zu sehen.',
    wiki: 'club-honours',
  },
  museum: {
    title: 'Museum',
    text: 'Titel, Aufstiege, Rekordsiege, das erste Europapokalspiel und die Trikots deiner Vereinslegenden bringen Erinnerungsstücke. Jedes hat einen Wert von 1 bis 5. Steht das Vereinsmuseum im Vereinsgelände, steigert die Sammlung seine Einnahmen und seine Wirkung auf die Marke.',
    wiki: 'club-museum',
  },

  // ---------------------------------------------------------------- Finanzen
  kontostand: {
    title: 'Kontostand',
    text: 'Geld auf dem Vereinskonto, nominal in der Währung deines Landes und ihrer Zeit. Ein negativer Kontostand ist möglich, kostet aber Zinsen und gefährdet die Lizenz. Den Zeitraum des Verlaufs wählst du oben rechts (1 J. bis Max).',
    wiki: 'finance-forecast',
  },
  saldoMonat: {
    title: 'Saldo pro Monat',
    text: 'Feste Einnahmen minus feste Ausgaben eines Monats – ohne Spieltagserlöse, Prämien und Transfers. Ist er negativ, müssen die Heimspiele die Lücke schließen.',
    wiki: 'finance-forecast',
  },
  prognose: {
    title: 'Prognose Saisonende',
    text: 'Hochrechnung des Kontostands zum 30. Juni aus festen Posten und den erwarteten Heimspielen. Transfers, Pokalrunden und Prämien kommen noch dazu.',
    wiki: 'finance-forecast',
  },
  transferbudget: {
    title: 'Transferbudget',
    text: 'Was der Vorstand dir für Ablösen freigibt. Es hängt vom Kontostand und vom Vertrauen ab: Unter 40 kürzt der Vorstand, unter 20 halbiert er es.',
    wiki: 'finance-overview',
  },
  gehaltsbudget: {
    title: 'Gehaltsbudget',
    text: 'Obergrenze für die Spielergehälter pro Woche. Der Gehaltsspielraum ist, was bis dahin noch frei ist – neue Verträge müssen hineinpassen.',
    wiki: 'finance-contracts',
  },
  gehaltsquote: {
    title: 'Gehaltsquote',
    text: 'Anteil der Spielergehälter am Umsatz. Bis etwa 50 % gilt als gesund, über 70 % wird es eng – dann fressen die Gehälter alles, was Spieltag, TV und Sponsoren bringen.',
    wiki: 'finance-expenses',
  },
  einnahmen: {
    title: 'Einnahmen',
    text: 'Stadion und Catering kommen je Heimspiel, TV-Geld, Sponsoring und Werbung monatlich, Prämien nach Erfolg. Welche Quelle am wichtigsten ist, ändert sich mit den Jahrzehnten stark.',
    wiki: 'finance-income',
  },
  ausgaben: {
    title: 'Ausgaben',
    text: 'Gehälter sind fast immer der größte Posten, dazu Betreuerstab, Unterhalt von Stadion und Gebäuden, Nachwuchs sowie Betrieb und Vermarktung.',
    wiki: 'finance-expenses',
  },
  tvGeld: {
    title: 'TV- & Mediengelder',
    text: 'Anteil am Fernsehvertrag der Liga, verteilt nach festen Sockeln und Tabellenplatz. In den 70ern ein Taschengeld, ab den 90ern mit dem Privatfernsehen die wichtigste Einnahme.',
    wiki: 'finance-income',
  },
  vermarktung: {
    title: 'Vermarktung & Hospitality',
    text: 'Lizenzen, Events und Kooperationen neben dem Sponsoring. 1975 praktisch null, ab den 90ern ein Hauptpfeiler – große Marken verdienen hier überproportional.',
    wiki: 'finance-income',
  },
  betrieb: {
    title: 'Betrieb & Vermarktung',
    text: 'Wareneinsatz der Fanartikel, Betreuung der Sponsoren sowie Geschäftsstelle, Beratung und Reisen. Wächst mit dem Umsatz – wer mehr vermarktet, braucht auch mehr Apparat.',
    wiki: 'finance-expenses',
  },
  fixposten: {
    title: 'Monatliche Fixposten',
    text: 'Alles, was jeden Monat sicher gebucht wird – unabhängig von Spielen. Daran siehst du, wie viel die Heimspiele mindestens einbringen müssen.',
    wiki: 'finance-expenses',
  },
  ffp: {
    title: 'Finanzielles Fairplay',
    text: 'Ab 2011: Die Verluste der letzten drei Spielzeiten dürfen höchstens 5 % des Umsatzes betragen. Beim ersten Verstoß gibt es eine Verwarnung, beim zweiten eine Transfersperre.',
    wiki: 'finance-epochs',
  },
  lizenz: {
    title: 'Lizenz & Schulden',
    text: 'Schulden über 60 % des Jahresumsatzes kosten 3 Punkte, über 90 % 6, über 120 % 9; wer über 150 % bleibt, steigt zwangsweise ab. Stadion- und Investitionskredite zählen nur zu einem Viertel, Betriebsmittel-, Transferkredite und Fan-Anleihen voll.',
    wiki: 'club-business',
  },
  kredite: {
    title: 'Kredite',
    text: 'Kredite beantragst du unter Finanzen › Kredite (ein Antrag, Gutschrift aufs Konto, ins Transferbudget oder für Investitionen) sowie direkt für Stadionausbauten. Ratenkredite zahlen jeden Monat Zins und Tilgung, endfällige nur Zinsen und am Ende die Restschuld. Zinsen sind Ausgaben, die Tilgung nicht – sie mindert nur das Konto. Ablösen kostet je nach Zweck bis zu 2 % Gebühr; eine Fan-Anleihe läuft bis zum Ende.',
    wiki: 'finance-credit',
  },
  bonitaet: {
    title: 'Bonität',
    text: 'Die Hausbank bewertet den Verein mit 0–100 Punkten (A sehr gut bis E nicht kreditwürdig): Schulden gegen Umsatz, Rücklagen, Ergebnisse der letzten drei Jahre, Kapitaldienst laufender Kredite, Gehaltsquote, Ansehen, Punktabzug. Von der Note hängen Zinsaufschlag (A 0,5 bis D 4,5 Prozentpunkte), Höchstsumme und längste Laufzeit ab (C bis 15, D bis 3 Jahre, nur aufs Konto).',
    wiki: 'finance-credit',
  },
  kreditAntrag: {
    title: 'Kredit beantragen',
    text: 'Ein Antrag: Betrag, Laufzeit in Jahren, Raten oder endfällig (bis 10 Jahre) und die Gutschrift. Zins = Bauzins der Epoche (1975 rund 8,5 %, 1981 über 10 %, um 2016 unter 3 %, ab 2023 wieder um 5 %) plus Aufschlag für Bonität und Laufzeit. Ohne Sicherheit gibt die Bank 8–12 Jahre (je Epoche), für Investitionen mit Gegenwert 20–30 Jahre und mehr Geld. Gutschrift Transferbudget füllt zusätzlich das Transferbudget, Investitionen das Infrastruktur-Budget. Alle Raten zusammen müssen tragbar bleiben (10 %, mit Sicherheit 15 % des Jahresumsatzes).',
    wiki: 'finance-credit',
  },
  spendenaufruf: {
    title: 'Fans um Geld bitten',
    text: 'Ein Spendenaufruf gelingt selten – außer der Verein steckt sichtbar in der Klemme (Konto im Minus). Dann helfen treue Fans mit Rettungs-Trikots, Benefizspiel und Spendenkonto. Jeder Aufruf kostet etwas Ansehen, ohne Not deutlich mehr. Einmal je Saison. Ab 2011 gibt es die Fan-Anleihe: Fans leihen dem Verein Geld für 5–7 Jahre zu einem Zins über Bankniveau.',
    wiki: 'finance-credit',
  },
  boersengang: {
    title: 'Börsengang',
    text: 'Nur für große Vereine der 1. Liga mit ausgegliederter Kapitalgesellschaft und erst ab der passenden Epoche des Landes (Deutschland ab 1998 – der erste und einzige Börsengang eines Vereins der 1. Liga war 2000; England ab 1983). Der Streubesitz zählt zu den Fremdanteilen (in Deutschland 50+1: höchstens 49 %). Danach gehen Dividenden an die Aktionäre, der Kurs folgt Umsatz und Ergebnis.',
    wiki: 'finance-credit',
  },
  bilanz: {
    title: 'Bilanz über die Jahre',
    text: 'Ergebnis jeder Saison: Einnahmen minus Ausgaben, ohne Kreditauszahlung und Tilgung (sie bewegen das Konto, zählen aber nicht zum Ergebnis). Blau Gewinn, rot Verlust. Zwölf Saisons passen in die Breite, ältere über die Pfeile. Klick auf eine Säule zeigt die Saison auf der ganzen Seite. Beträge in der Währung ihrer Zeit.',
    wiki: 'finance-credit',
  },
  bilanzKennzahlen: {
    title: 'Kennzahlen',
    text: 'Dieselben fünf Saisons wie die Grafik links (sie folgen dem Scrollen). Ergebnis mit Vortrag: grau die aufgelaufenen Ergebnisse der Vorjahre, grün der Gewinn, rot der Verlust der Saison. Kontostand am Saisonende. Kredite: offene Restschuld am Saisonende. Gehaltsquote: Gehälter von Spielern und Stab im Verhältnis zum Umsatz ohne Transfers, gestrichelt die Grenze von 70 %. Oben rechts in jeder Kachel der Wert der gewählten Saison.',
    wiki: 'finance-credit',
  },
  bilanzSaison: {
    title: 'Woher das Geld kommt',
    text: 'Die fünf größten Einnahmen der gewählten Saison mit Betrag und Anteil an allen Einnahmen (ohne Kreditauszahlung).',
    wiki: 'finance-credit',
  },
  bilanzJahre: {
    title: 'Wohin es geht',
    text: 'Alle Ausgaben der gewählten Saison als Balken, darunter Kreditauszahlung/Tilgung und für die letzten zehn abgeschlossenen Spielzeiten: Summe der Ergebnisse, durchschnittliche Einnahmen, Anteil der Spielergehälter und beste/schwächste Saison der letzten zehn abgeschlossenen Spielzeiten.',
    wiki: 'finance-credit',
  },
  rechtsform: {
    title: 'Rechtsform & Investor',
    text: 'Ab 1998 darf der Profibereich in eine Kapitalgesellschaft ausgegliedert werden. Danach kannst du Anteile an einen Investor oder an Sponsoren verkaufen: sofort Geld, dafür Dividende und Mitsprache. Wegen 50+1 bleibt die Mehrheit beim Verein. Anteile lassen sich mit Aufschlag zurückkaufen; liegen alle wieder beim Verein, ist die Rückführung in den e. V. möglich.',
    wiki: 'club-business',
  },
  nationalteams: {
    title: 'Nationalmannschaften',
    text: 'Alle Nationen spielen in den Länderspielfenstern und bei WM/EM. Aufgebote entstehen aus den Spielern der Spielwelt; abgestellte Spieler fehlen dir in dieser Zeit und kommen weniger frisch zurück. Länderspiele und ein starkes Turnier steigern den Marktwert.',
    wiki: 'national-teams',
  },
  weltrangliste: {
    title: 'Weltrangliste',
    text: 'Elo-Punkte wie bei der bekannten Elo-Weltrangliste: Start mit historischen Werten, danach zählt nur, was im Spiel gespielt wird. Ein Sieg bringt umso mehr, je stärker der Gegner, je wichtiger das Spiel (WM-Endrunde 60, EM-Endrunde 50, Qualifikation/Nationenliga 40, Freundschaftsspiel 20) und je höher er ausfällt; der Gastgeber hat 100 Punkte Heimvorteil. Neue Ausgabe am Monatsersten, ± = Plätze seit der Ausgabe davor.',
    wiki: 'world-ranking',
  },
  relegation: {
    title: 'Relegation & Play-offs',
    text: 'Gelb markierte Plätze spielen nach dem letzten Spieltag um einen Platz in der oberen Liga – nach den Regeln des Landes und der Saison (z. B. 16. gegen 3. der 2. Liga, Hin- und Rückspiel). Die Zahl der Auf- und Absteiger bleibt gleich; die Spiele entscheiden, wer den umkämpften Platz bekommt. Paarungen und Ergebnisse stehen unter der Tabelle.',
    wiki: 'league-relegation',
  },
  abstiegAmtszeit: {
    title: 'Abstieg aus der untersten Liga',
    text: 'Spielt dein Verein in der untersten Liga des Landes und beendet die Saison auf einem Abstiegsplatz (in der Tabelle rot), steigt er in den Amateurbereich ab und der Vorstand trennt sich von dir. Teammanager: Das Spiel ist zu Ende, du siehst deine Karrierebilanz. Karriere: Du wirst entlassen und wählst unter Angeboten, die zu deinem Ansehen passen; gibt es keines, endet auch dort das Spiel.',
    wiki: 'relegation-end',
  },
  nationaltrainer: {
    title: 'Zusätzlich Nationaltrainer',
    text: 'Neben deinem Verein betreust du eine Nationalmannschaft: Vor jedem Länderspielfenster und vor WM/EM nominierst du das Aufgebot, der Verband setzt dir je Turnier ein Ziel. Umschalten zwischen Verein und Nationalteam: Klick auf Wappen bzw. Flagge oben in der Kopfleiste.',
    wiki: 'national-coach',
  },
  ntEntlassung: {
    title: 'Entlassung als Nationaltrainer',
    text: 'An: Verfehlst du Ziele und sinkt das Vertrauen des Verbandes unter 20, endet deine Amtszeit, und ohne Erfolg verlängert er deinen Vertrag nicht. Aus: Der Verband hält immer an dir fest und bietet dir nach jedem Turnier eine Verlängerung an. Zurücktreten kannst du in beiden Fällen.',
    wiki: 'national-coach',
  },
  ntZiel: {
    title: 'Ziel des Verbandes',
    text: 'Je Turnier aus deinem Stärke-Rang unter den Nationen, die mitspielen dürfen: Rang r heißt, der Verband erwartet ungefähr Platz 2r+1 – vom achtbaren Auftreten über die Qualifikation bis zum Titel.',
    wiki: 'national-coach',
  },
  ntVertrauen: {
    title: 'Vertrauen des Verbandes',
    text: 'Start 60. Jedes Länderspiel gegen die Erwartung bewegt es ein wenig, Qualifikation und Turnier gegen das Ziel viel. Unter 20 entlässt dich der Verband (falls die Entlassung eingeschaltet ist).',
    wiki: 'national-coach',
  },
  ntAufgebot: {
    title: 'Aufgebot nominieren',
    text: 'Drei Tage vor jedem Länderspielfenster und vor dem Turnier kommt der Termin: Die Zeit hält an, bis du dein Aufgebot bestätigst. Der Co-Trainer schlägt die Besten vor – lässt du alles so, nominiert er wie bisher. Bessere Spieler daheim zu lassen, sorgt für Gerede.',
    wiki: 'national-coach',
  },
  ntFormation: {
    title: 'Formation und Startelf',
    text: 'Automatisch spielt die beste Elf des Aufgebots. Wählst du eine Formation, stellt der Co-Trainer die Besten je Mannschaftsteil auf; jeder Spieler außerhalb seines Mannschaftsteils kostet 0,5 Stärke. Eigene Startelf: Haken in der Spalte „Elf“.',
    wiki: 'national-coach',
  },
  privatleben: {
    title: 'Privatleben',
    text: 'Dein Leben neben dem Verein: Energie, Laune, Gesundheit und Kontakte, Familie und Vermögen. Es wirkt auf den Verein – erschöpft trainierst und redest du schlechter, Kontakte bringen Sponsorengeld und Vertrauen des Vorstands, Kinder können Spieler oder dein Nachfolger werden.',
    wiki: 'private-life',
  },
  privatwirkung: {
    title: 'Wirkung auf den Verein',
    text: 'Trainingslehre (bis +4 %) und Energie (unter 30: −3 %) verändern die Lernwirkung aller Trainingsbausteine. Menschenführung, Energie und Laune verschieben die Erfolgsaussicht in Spielergesprächen. Jeden Monat können Kontakte Geld, Vertrauen oder Ansehen bringen.',
    wiki: 'private-life',
  },
  mgrSkills: {
    title: 'Deine Fähigkeiten',
    text: 'Acht Fähigkeiten in drei Bereichen, Stufe 1 bis 10. Stufe 4 ist neutral, darunter schadet eine Fähigkeit, darüber hilft sie, und jede höhere Stufe bringt mehr als die davor. Gestrichelte Kästchen zeigen, wie weit deine freien Punkte reichen.',
    wiki: 'manager-skills',
  },
  mgrPoints: {
    title: 'Punkte und Erfahrung',
    text: 'Siege bringen Erfahrung, je nach Wettbewerb: in der 1. Liga mehr als weiter unten, im Europapokal am meisten, gegen klar stärkere Gegner das Doppelte. Ist der Balken voll, gibt es einen Bronzepunkt (bis Stufe 6). Jede Saison bringt außerdem Punkte nach deiner Bilanz: Bronze für das erreichte Saisonziel und Spiele im Europapokal, Silber für ein klar übertroffenes Ziel, einen Spitzenplatz, Pokalsieg oder Aufstieg, Gold für Meisterschaft und Europapokalsieg. Meilensteine geben Punkte mit Rang: Bronze bis Stufe 6, Silber bis 7, Gold bis 10. Ab Stufe 7 kostet jede Stufe zwei Punkte; einer davon muss so weit reichen, der andere darf jeden Rang haben. Stufe 10 kostet zwei Goldpunkte.',
    wiki: 'manager-skills',
  },
  mgrDecay: {
    title: 'Wissen veraltet',
    text: 'Der Fußball entwickelt sich weiter: neue Trainingslehren, neue Taktiken, ein anderer Umgang mit Spielern. Deshalb veraltet jede Fähigkeit über Stufe 4 mit jeder Saison ein Stück, hohe Stufen schneller als niedrige. Ist es so weit, sinkt sie zum Saisonwechsel um eine Stufe. Eine verlorene Stufe frischst du mit einem beliebigen Punkt wieder auf, bis zu deiner bisher höchsten Stufe. Neue Punkte bringt jede Saison: Saisonziel erreicht oder klar übertroffen, Spitzenplatz, Europapokal, Titel und Aufstieg, dazu Erfahrung aus Siegen.',
    wiki: 'manager-skills',
  },
  mgrUses: {
    title: 'Punkte einsetzen',
    text: 'Punkte, die du nicht in eine Fähigkeit steckst, setzt du hier für einen einmaligen kleinen Vorteil ein: Moral der Mannschaft, Vertrauen des Vorstands, Stimmung der Fans oder eine Einnahme. Ziehe zwei Münzen aus dem Konto in die Felder einer Aktion. Je stärker die Münzen, desto größer die Wirkung. Jede Aktion geht einmal je Saison.',
    wiki: 'manager-skills',
  },
  mgrMilestones: {
    title: 'Meilensteine',
    text: 'Jeder Meilenstein gibt einmal einen Fähigkeitspunkt, den du frei auf eine Fähigkeit deiner Wahl setzt. Sein Rang bestimmt, bis zu welcher Stufe er reicht. Gold gibt es für große Erfolge und internationale Titel.',
    wiki: 'manager-skills',
  },
  privatfamilie: {
    title: 'Partner und Familie',
    text: 'Die Beziehung wächst mit gemeinsamer Zeit und sinkt, wenn du nur im Büro bist. Unter 22 droht eine Krise. Mit Kinderwunsch und guter Beziehung kommt Nachwuchs. Eine Scheidung kostet die Hälfte des Vermögens.',
    wiki: 'private-life',
  },
  vermaechtnis: {
    title: 'Vermächtnis',
    text: 'Was deine Amtszeit hinterlässt: Saisons im Amt × 3 und Wert der Erinnerungsstücke im Vereinsmuseum × 5. Bei der Übergabe wird der Wert festgehalten; dein Nachfolger erbt je 60 Punkte +1 Ansehen (höchstens +8).',
    wiki: 'generations',
  },
  nachfolge: {
    title: 'Nachfolge',
    text: 'Ab 60 kannst du den Verein übergeben: an deinen Co-Trainer, an eine Vereinslegende im passenden Alter oder ab 70 an jemanden von außen. Mit Privatleben kann auch ein erwachsenes Kind übernehmen. Du spielst dann als Nachfolger weiter.',
    wiki: 'generations',
  },
  privatnachfolge: {
    title: 'Nachfolge',
    text: 'Ab 18 kann ein Kind den Verein übernehmen. Du spielst dann mit ihm oder ihr weiter: eigenes Privatleben, neue Familie, die nächste Generation. Eignung hängt von Führungsstärke, Studium und Bindung ab und bestimmt das Startansehen.',
    wiki: 'private-life',
  },
  privatwoche: {
    title: 'Wie planst du?',
    text: 'Automatisch plant der Alltag sich selbst, ein Wochenrhythmus gilt bis du ihn änderst, selbst geplant verteilst du die Abende frei. Eine Woche hat 7 Abende, jedes Pflichtspiel kostet einen; montags wird ausgewertet.',
    wiki: 'private-life',
  },
  privatbildung: {
    title: 'Hobby & Weiterbildung',
    text: 'Das Hobby bringt Erholung, manche auch Kontakte oder Fitness. Ein Lehrgang bringt am Ende direkt eine Stufe einer Manager-Fähigkeit (bis Stufe 6). Je höher die Stufe, desto länger und teurer; Weiterbildungs-Abende machen ihn schneller.',
    wiki: 'private-life',
  },
  privatvermoegen: {
    title: 'Privatvermögen',
    text: 'Gehalt minus Lebenshaltung, Wohnen, Auto, Hobby und Kinder. Sparbuch mit dem Zins der Zeit, Aktienfonds mit Boom und Crash wie an den echten Börsen. Beträge in der Währung der Zeit.',
    wiki: 'private-life',
  },
  direktervergleich: {
    title: 'Direkter Vergleich',
    text: 'Alle gespeicherten Pflichtspiele deines Vereins gegen diesen Gegner – Liga, Pokal und Europapokal, aus deiner Sicht (Siege-Remis-Niederlagen und Tore).',
    wiki: 'opponent',
  },
  mannschaftsteile: {
    title: 'Mannschaftsteile im Vergleich',
    text: 'Durchschnittliche Stärke der Besten je Mannschaftsteil: Torwart 1, Abwehr 4, Mittelfeld 4, Angriff 2 – unabhängig von der Aufstellung. Grün = du bist dort stärker, Rot = der Gegner.',
    wiki: 'opponent',
  },
  faehigkeitSterne: {
    title: 'Stärke & Potenzial',
    text: 'Die Stärke steht als Zahl da, sobald du einen Spieler einigermaßen kennst (etwa ab 60 % Kenntnis – sie ist das Erste, was dein Stab genau weiß, die Einzelwerte folgen später), sonst als Spanne von–bis – je mehr du über ihn weißt (Kenntnisse), desto enger. Sterne zeigen nur das Potenzial: gelbe sind sicher, weiße zeigen, wie weit die Einschätzung deiner Scouts noch reichen kann. Fahr über die Sterne, um die genaue Spanne zu sehen.',
    wiki: 'transfer-pool',
  },
  empfehlung: {
    title: 'Empfehlung',
    text: 'Einschätzung deines Stabs, was der Spieler deinem Kader bringt – verglichen mit deinen Spielern im selben Mannschaftsteil: 1 = Leistungsträger, 2 = Stammspieler bzw. Perspektive, 3 = Ergänzung, 4 = keine Verstärkung. Ohne genug Kenntnisse braucht es erst Scouting.',
    wiki: 'transfer-pool',
  },
  teambonus: {
    title: 'Teambonus (Führungsspieler)',
    text: 'Sehr seltene Spieler mit überragender Führungsstärke und Erfahrung reißen ihren Mannschaftsteil mit: Bronze +0,5 %, Silber +1 %, Gold +2 % auf den Teil, in dem sie spielen (Abwehr, Mittelfeld oder Angriff), solange sie auf dem Platz stehen – je Teil höchstens +3 %. Erkennbar am Wappenschild hinter dem Namen (1/2/3 Winkel). Verliehen wird das nur in der Auf- und Abwertungsrunde; maßgeblich ist die höchste jemals erreichte Stärke: Wer 10 % davon verloren hat, kann den Bonus wieder verlieren, ab 15 % sehr wahrscheinlich.',
    wiki: 'team-boost',
  },
  weltpokal: {
    title: 'Transatlantik-Pokal & Klub-Weltturnier',
    text: 'Gewinnst du den Pokal der Landesmeister bzw. die Meisterliga, spielst du in der nächsten Saison gegen die besten Vereine der anderen Kontinente: bis 2004 im Transatlantik-Pokal gegen den Sieger Südamerikas (bis 1979 Hin- und Rückspiel, danach ein Spiel in Tokio), ab 2005 beim Klub-Weltturnier im Dezember, ab 2024 im Kontinentalsieger-Pokal (du steigst im Finale ein) und alle vier Jahre ab 2025 beim großen Klub-Weltturnier mit 32 Teams im Juli. Die anderen Kontinente laufen im Hintergrund: Ihre Ligen spielen Spieltag für Spieltag, die Kontinentalpokale nehmen die Meister und Platzierten aus diesen Tabellen und laufen im Modus ihrer Epoche (Gruppen, K.-o.) – ausgerechnet nach Stärke, ohne Kader.',
    wiki: 'world-club-cups',
  },
  supercup: {
    title: 'Gipfelpokal & Auftaktpokal',
    text: 'Vor dem Ligastart spielen Meister und Pokalsieger der Vorsaison um den Gipfelpokal – je nach Land und Zeit in einem Spiel, mit Hin- und Rückspiel oder als kleines Turnier (Auftaktpokal 1997–2007 mit sechs Mannschaften). Wer das Double holte, trifft auf den Pokalfinalisten bzw. den Vizemeister. Es gibt Antrittsgeld und eine Siegprämie, der Titel zählt im Trophäenschrank.',
    wiki: 'supercup',
  },
  zweitemannschaft: {
    title: 'Zweite Mannschaft',
    text: 'Die Amateure bzw. die U23 spielen in der Ligapyramide mit – in der höchsten Amateurliga oder einer simulierten Staffel. Der Trainer stellt nach deinem Schwerpunkt auf; wer dort spielt, bekommt Spielpraxis (bis 23) und gewöhnt sich an trainierte Positionen. Anlegen und ausbauen in der Akademie.',
    wiki: 'reserve-teams',
  },
  reserveLiga: {
    title: 'Liga der zweiten Mannschaft',
    text: 'Zweite Mannschaften dürfen nie in die 2. Liga und nie in die Liga der ersten Mannschaft oder darüber: bis 1994 höchstens Amateur-Oberliga, dann Regionalliga, ab 2008 auch 3. Liga. Steigt die erste Mannschaft in ihre Liga ab, muss die zweite eine Liga tiefer (Zwangsabstieg). Grün = Aufstieg, rot = Abstieg. Die Amateurligen aller Regionen mit den übrigen zweiten Mannschaften stehen unter Wettbewerbe › Liga. Im Landespokal (bis 2007/08) spielt deine zweite Mannschaft mit ihrem Kader – wer dort spielt, ist im Pokal an die Amateure gebunden.',
    wiki: 'reserve-teams',
  },
  spielermeldung: {
    title: 'Spielermeldung & Ausländerregeln',
    text: 'Jede Epoche hat eigene Regeln: anfangs zwei Ausländer pro Spiel, ab 1992 drei, nach dem Bosman-Urteil sind Europäer frei, ab 2006 zählen einheimische und lokal ausgebildete Spieler. Die Grenze gilt für Startelf und Bank – auch für die KI.',
    wiki: 'squad-registration',
  },
  registrierung: {
    title: 'Registrierung',
    text: 'Vor der Saison und vor dem ersten Europapokalspiel meldest du deinen Kader – je Wettbewerb eine Zeile. Im Popup hakst du die Spieler an und siehst die Regeln der Epoche deines Landes (Ausländer, Homegrown, Kadergröße, Torhüter). Nicht Gemeldete dürfen nicht spielen. Meldest du bis zur Frist nicht, meldet das Trainerteam nach seinem Vorschlag. Nachmeldungen gibt es im Wechselfenster, eigene Nachwuchsspieler bis 21 jederzeit.',
    wiki: 'squad-registration',
  },
  arbeitserlaubnis: {
    title: 'Arbeitserlaubnis',
    text: 'In England und Schottland brauchen Spieler von außerhalb der Britischen Inseln eine Arbeitserlaubnis (bis 2020 nur ohne EU-Pass). Bis 1998 bekamen sie nur etablierte Nationalspieler, ab 1999 zählen 75 % der Pflichtländerspiele der letzten zwei Jahre und ein Land unter den Top 70, ab 2015 ein Anteil je nach Weltranglistenplatz, ab 2021 ein Punktesystem (15 Punkte) aus Länderspielen, Einsätzen und Liga des abgebenden Vereins. Knapp gescheiterte Spieler prüfte bis Sommer 2021 ein Panel, ab 2023 gibt es wenige ESC-Plätze je Verein. Wer schon im Land spielt, hat seine Erlaubnis. Niederlande/Belgien: Mindestgehalt.',
    wiki: 'squad-registration',
  },
  meldeliste: {
    title: 'Europapokal-Meldeliste',
    text: 'Ab 1999 meldest du höchstens 25 Spieler, ab 2006 mit Pflichtplätzen für lokal ausgebildete Spieler – fehlen sie, schrumpft die Liste. Ändern kannst du sie bis zum ersten Europapokalspiel, danach nur in der Winterpause (bis zu drei Nachmeldungen).',
    wiki: 'squad-registration',
  },
  ausgangslage: {
    title: 'Ausgangslage',
    text: 'So stand dein Verein am ersten Tag der Saison da. Die Werte werden beim Saisonwechsel festgehalten und ändern sich danach nicht mehr – so kannst du jede Saison mit ihrem Start vergleichen.',
    wiki: 'chronicle-briefing',
  },
  mehrheitseigner: {
    title: 'Mehrheitseigner',
    text: 'Ohne 50+1-Regel darf der Investor mehr als 50 % kaufen – dann bestimmt er mit. Je nach Art (Renditeinvestor, Mäzen, Spekulant) stellt er zu jeder Saison eine Forderung. Ist er unzufrieden, mischt er sich ein und kürzt die Transfermittel; zwei verfehlte Forderungen in Folge bedeuten ein Ultimatum, die dritte kostet Geld und bringt den Vorstand gegen dich auf. Ein zufriedener Mäzen schießt Kapital nach. Rückkauf unter 50 % beendet seinen Einfluss.',
    wiki: 'club-business',
  },
  aufsichtsrat: {
    title: 'Aufsichtsrat',
    text: 'Investor (ab 10 %) und jeder Sponsor mit Anteilen haben einen Sitz im Aufsichtsrat. Jeder Sitz verstärkt die monatliche Bewegung des Vorstandsvertrauens um 20 %: Läuft es gut, steigt es schneller, läuft es schlecht, fällt es schneller.',
    wiki: 'club-business',
  },
  partneranteile: {
    title: 'Sponsoren als Anteilseigner',
    text: 'Sponsoren der großen Flächen kaufen 5–10 % zu einem leicht höheren Preis als der Investor. Ihr Vertrag steigt um 8 %, läuft zwei Jahre länger und verlängert sich zuverlässig, ist aber nicht mehr kündbar. Sie bekommen ihren Gewinnanteil und reden im Aufsichtsrat mit.',
    wiki: 'club-business',
  },
  namensrechte: {
    title: 'Namensrechte',
    text: 'Ab etwa 2000 kannst du den Stadionnamen an einen Sponsor verkaufen. Das bringt über die Laufzeit jedes Jahr einen festen Betrag. Einzelne Tribünen benennst du nach Vereinslegenden (Ansehen bei den Fans) oder ab 2005 nach Sponsoren – Klick auf die Tribüne.',
    wiki: 'club-business',
  },

  // ---------------------------------------------------------------- Sponsoring & Marketing
  markenfaktor: {
    title: 'Marke',
    text: 'Wie bekannt und begehrt dein Verein als Werbepartner ist. Titel, Europapokal und Fernsehpräsenz lassen die Marke wachsen – und große Marken verdienen überproportional mehr. Enthalten ist die Strahlkraft: Jahrzehnte Erfolg bringen bis zu 50 % mehr Fans, Sponsoren und Trikotverkäufe.',
    wiki: 'marketing-overview',
  },
  reichweite: {
    title: 'Reichweite',
    text: 'Wie viele Menschen dein Verein erreicht – im Fernsehen, in der Region, im Land und international. Sponsoren zahlen nach Reichweite; ein Regionalpartner braucht andere Werte als ein Weltkonzern.',
    wiki: 'marketing-overview',
  },
  partnerPyramide: {
    title: 'Partner-Pyramide',
    text: 'Werbeflächen deines Vereins von der Trikotbrust bis zum Regionalpartner. Jede Fläche hat einen eigenen Vertrag mit Laufzeit; neue Flächen kommen mit den Jahrzehnten hinzu.',
    wiki: 'marketing-overview',
  },
  sponsorKlauseln: {
    title: 'Vertragsklauseln',
    text: 'Leistungsklauseln koppeln das Geld an deinen Tabellenplatz, eine Abstiegsklausel erlaubt dem Partner den Ausstieg, eine Verlängerungsoption sichert dir zu festen Konditionen eine weitere Laufzeit.',
    wiki: 'marketing-overview',
  },
  verhandeln: {
    title: 'Verhandeln',
    text: '„Unterschreiben“ nimmt ein Angebot so an, wie es ist. „Verhandeln“ öffnet den Verhandlungstisch: mehr Geld, andere Laufzeit, höhere Prämien, Klauseln streichen. Je stärker deine Marke und je mehr Interessenten, desto eher gibt der Partner nach – überreizt du, zieht er sein Angebot zurück.',
    wiki: 'marketing-overview',
  },
  // ---------------------------------------------------------------- Fanartikel (Finanzen › Fanartikel)
  merchSortiment: {
    title: 'Sortiment & Vorräte',
    text: 'Was dein Fanshop in dieser Epoche führt, mit Einkaufs- und Verkaufspreis, Bestand und Saisonverkäufen. Gewinn = Verkaufserlös minus Einkauf der Saison; „Vorrat“ sagt, wie viele Wochen der Bestand bei der jetzigen Nachfrage reicht.',
    wiki: 'merchandise',
  },
  merchArtikel: {
    title: 'Preis, Rabatt, Einkauf',
    text: 'Zum Richtpreis bringt dein Shop genau so viel wie früher die Pauschale. Teurer heißt deutlich weniger Käufer, Rabatt lockt mehr – vor allem für Ladenhüter. Größere Bestellungen bekommen Mengenrabatt, solange Platz im Lager ist.',
    wiki: 'merchandise',
  },
  merchLager: {
    title: 'Lager',
    text: 'Lagerplätze hängen an der Fanshop-Stufe und einem Megastore im Umfeld. Ein Schal braucht einen Platz, ein Ball zwei, Aufnäher kaum etwas. Ist das Lager leer, gehen Kunden ohne Ware nach Hause.',
    wiki: 'merchandise',
  },
  merchNachfrage: {
    title: 'Nachfrage',
    text: 'Gekauft wird vor allem am Spieltag: je mehr Zuschauer, je stärker Marke und Ruf, desto mehr. Stars und neue Spitzenspieler ziehen zusätzlich bei Trikots und Postern. Drei Viertel kaufen im Stadion, der Rest in der Woche danach.',
    wiki: 'merchandise',
  },
  merchMarke: {
    title: 'Marke & Reichweite',
    text: 'Bekanntheit deines Vereins im Verhältnis zu dem, was Ruf und Liga erwarten lassen. Sie wirkt auf Sponsoring und Fanartikel gleichermaßen.',
    wiki: 'merchandise',
  },
  merchLizenzen: {
    title: 'Lizenzen weltweit',
    text: 'Lizenzgeschäft und Versand an Fans im Ausland laufen über Sponsoring 2.0 und brauchen kein eigenes Lager. Nur international bekannte Vereine verdienen hier nennenswert.',
    wiki: 'merchandise',
  },
  merchStatistik: {
    title: 'Verkäufe je Artikel',
    text: 'Saisonzahlen je Artikel. „Nicht lieferbar“ zählt Kunden, die wegen leerer Regale nichts bekommen haben. Klick eine Zeile an, um ihre Entwicklung im Diagramm zu sehen.',
    wiki: 'merchandise',
  },
  merchUmsatz: {
    title: 'Umsatzentwicklung',
    text: 'Umsatz je Woche der laufenden Saison oder je Saison im Vergleich. Abgerechnet wird jeweils montags. Gewählter Artikel oder Spieler wird hier gezeigt.',
    wiki: 'merchandise',
  },
  merchTrikots: {
    title: 'Trikots und Poster je Spieler',
    text: 'Wer bei den Fans zieht: Stärke, Einsätze, Tore, Position, Kapitänsbinde, Eigengewächs und Neuzugang. Ab 1995/96 zählen beflockte Trikots, vorher Poster und Autogrammkarten.',
    wiki: 'merchandise',
  },
  werbekanaele: {
    title: 'Werbekanäle',
    text: 'Jeder Kanal zahlt auf bestimmte Werbeziele ein (unter dem Namen): Zuschauer, Mitglieder, Fanartikel oder die Marke. Die Kosten steigen mit jeder Stufe gleich, die Wirkung flacht ab – wenige Stufen in vielen Kanälen bringen mehr als ein Kanal am Anschlag.',
    wiki: 'marketing-overview',
  },
  werbewirkung: {
    title: 'Wirkung der Werbung',
    text: '„Jetzt“ ist die Wirkung, die schon angekommen ist, „Ziel“ die Wirkung deiner Regler nach rund einem halben Jahr. Zuschauer, Mitglieder und Fanartikel steigen in Prozent; die Marke in Punkten – sie hebt Sponsoring, Vermarktung und Fanartikel. Der Ertrag ist eine Schätzung aus deinen Erlösen. Die Zugkraft (Tabellenplatz gegen das Saisonziel, Form, Titel) verstärkt oder dämpft jede Kampagne – damit verschiebt sich auch der einträglichste Einsatz.',
    wiki: 'marketing-overview',
  },
  catering: {
    title: 'Catering-Betrieb',
    text: 'Jede Saison entscheidest du bis 31. Juli: Eigenbetrieb (Erlös je Besucher, hohe Fixkosten – eine starke Saison mit vollen Rängen bringt mehr) oder ein Jahresvertrag mit einem Caterer (feste Summe in Monatsraten). Die Angebote liegen mal über, mal unter dem erwarteten Eigenbetrieb.',
    wiki: 'finance-catering',
  },
  mitglieder: {
    title: 'Mitglieder',
    text: 'Zahlende Vereinsmitglieder. Ihre Beiträge sind eine sichere Einnahme; die Zahl wächst mit Erfolg, guter Stimmung und der Fankultur der Epoche.',
    wiki: 'environment-overview',
  },

  // ---------------------------------------------------------------- Verein & Umfeld
  vorstandVertrauen: {
    title: 'Vertrauen des Vorstands',
    text: 'Wie zufrieden der Vorstand mit dir als Manager ist (0–100) – nach Saisonziel, Ergebnissen und Finanzen. Unter 40 kürzt er die Transfermittel, unter 20 halbiert er sie, und er gibt danach dein nächstes Saisonbudget frei. Entlassen wirst du nie; läuft es schlecht, legt er dir einen Trainerwechsel nahe.',
    wiki: 'manager-career',
  },
  trainerAnsehen: {
    title: 'Dein Ansehen als Manager',
    text: 'Wie angesehen du in der Branche bist (0–100), im Hintergrund berechnet. Es steigt, wenn du Saisonziele übertriffst, Titel holst oder aufsteigst, und sinkt bei Misserfolg. Je höher es schon ist, desto langsamer wächst es. Ein hohes Ansehen hilft in Verhandlungen mit Spielern und Mitarbeitern, auf deine Fähigkeiten wirkt es nicht.',
    wiki: 'manager-career',
  },
  vereinsgroesse: {
    title: 'Größe des Vereins',
    text: 'Ruf des Vereins, bereinigt um die Liga (2. Liga −7). So lassen sich Vereine aus 1. und 2. Liga vergleichen.',
    wiki: 'manager-career',
  },
  jobangebote: {
    title: 'Jobangebote',
    text: 'Gibt es nicht: Du bleibst über alle Jahrzehnte Manager deines Vereins. Trainer stellst du selbst ein und entlässt sie, wenn nötig.',
    wiki: 'manager-career',
  },
  trainerGehalt: {
    title: 'Jahresgehalt',
    text: 'Dein Gehalt als Manager (Preisniveau 1975, angezeigt im Wert des Jahres). Es ist eine Kennzahl und wird nicht über die Vereinskasse gebucht.',
    wiki: 'manager-career',
  },
  trainerBilanz: {
    title: 'Bilanz und Punkte je Spiel',
    text: 'Siege, Remis und Niederlagen, dazu Punkte je Spiel nach 3-Punkte-Wertung (damit Epochen vergleichbar bleiben). Bei Trainern zählen die Ligaspiele der Amtszeit.',
    wiki: 'ai-coaches',
  },
  managerBilanz: {
    title: 'Deine Managerbilanz',
    text: 'Alle Pflichtspiele deines Vereins seit deinem Amtsantritt – Liga, Landespokal und Europapokal, auch die laufende Saison. Freundschafts- und Hallenspiele zählen nicht.',
    wiki: 'manager-career',
  },
  deineTrainer: {
    title: 'Deine Trainer',
    text: 'Alle Cheftrainer, die du eingestellt hast, mit Amtszeit, Ligabilanz und wie die Amtszeit endete. Der Cheftrainer ist dein Angestellter: Du stellst ihn unter Training › Trainerteam ein und entlässt ihn auch – auf Druck des Vorstands oder aus eigenem Entschluss.',
    wiki: 'manager-career',
  },
  karriereTransfers: {
    title: 'Transferbilanz deiner Amtszeit',
    text: 'Ablösesummen aller Käufe und Verkäufe seit deinem Amtsantritt. Beträge aus verschiedenen Jahrzehnten werden über das Preisniveau 1975 vergleichbar gemacht und im Geldwert des heutigen Jahres angezeigt.',
    wiki: 'manager-career',
  },
  eigengewaechse: {
    title: 'Eigengewächse',
    text: 'Spieler aus deiner eigenen Jugend, die unter dir mindestens ein Pflichtspiel für die Profis bestritten haben – mit ihren Einsätzen.',
    wiki: 'manager-career',
  },
  vorstandsdruck: {
    title: 'Druck auf den Trainer',
    text: 'Läuft es klar schlechter als das Saisonziel, legt dir der Vorstand nahe, den Cheftrainer zu entlassen. Gibst du ihm Rückendeckung, prüft der Vorstand einen Monat später nach: Bleibt die Wende aus, verlierst du deutlich Vertrauen.',
    wiki: 'manager-career',
  },
  saisonziel: {
    title: 'Saisonziel',
    text: 'Was der Vorstand von dir erwartet – abhängig von Stärke und Ruf des Vereins. Wer das Ziel übertrifft, gewinnt Vertrauen, wer es klar verfehlt, verliert es.',
    wiki: 'environment-overview',
  },
  ansehen: {
    title: 'Ansehen',
    text: 'Ruf des Vereins (0–100). Er wächst mit Titeln und Erfolgen und lockt bessere Spieler, Sponsoren, Zuschauer und Mitglieder an.',
    wiki: 'club-profile',
  },
  fanStimmung: {
    title: 'Fan-Stimmung',
    text: 'Laune der Anhänger (0–100). Siege, Derbysiege und ein erfülltes Leitbild heben sie, Niederlagen und unbeliebte Entscheidungen senken sie. Sie wirkt auf Zuschauerzahlen und Vorstand.',
    wiki: 'environment-overview',
  },
  rivalitaet: {
    title: 'Rivalitäten',
    text: 'Neben den Nachbarn aus der Region entstehen Rivalitäten aus der Geschichte: verlorene Finals, knappe Titelrennen, Idole, die zum Gegner wechseln, hohe Niederlagen. Ab der Stufe „Rivalität“ zählt das Spiel für die Fans wie ein Derby; ein Erzfeind ist für vereinstreue Spieler tabu. Ohne neuen Anlass kühlt jede Rivalität ab.',
    wiki: 'environment-rivals',
  },
  direkterVergleich: {
    title: 'Direkter Vergleich',
    text: 'Alle Pflichtspiele deines Vereins gegen diesen Gegner seit Spielbeginn: Liga, Landespokal und Europapokal.',
    wiki: 'environment-rivals',
  },
  fanszene: {
    title: 'Fanszene',
    text: 'Die Kurve besteht aus Gruppen, die mit der Epoche kommen und gehen: Fanclubs, Hooligans, Ultras, Familien und Online-Fans. Jede achtet auf andere Dinge. Ihre Laune fließt in die Fan-Stimmung und in das Risiko von Ausschreitungen.',
    wiki: 'environment-rivals',
  },
  publikumsliebling: {
    title: 'Publikumslieblinge',
    text: 'Spieler, die seit vielen Jahren im Verein sind und Besonderes geleistet haben: starke Leistungen, viele Tore, sehr viele Einsätze, Kapitänsamt oder ein großer Titel. Besonders treue werden zur Identifikationsfigur. Sie heben die Fan-Stimmung; ein Verkauf – erst recht an einen Rivalen – verärgert die Anhänger.',
    wiki: 'environment-rivals',
  },
  leitbild: {
    title: 'Leitbild',
    text: 'Wofür die Fans deinen Verein halten – etwa „Titel und Stars“ oder „Eigene Jugend“. Erfüllst du es, verzeihen sie mehr; verfehlst du es, kippt die Stimmung schneller.',
    wiki: 'environment-overview',
  },
  tradition: {
    title: 'Tradition',
    text: 'Wie stark der Verein in seiner Geschichte verwurzelt ist. Traditionsvereine haben treue Fans, reagieren aber empfindlich auf Investoren, Namensrechte und Kommerz.',
    wiki: 'environment-overview',
  },
  medienDruck: {
    title: 'Medien-Druck',
    text: 'Wie genau die Presse auf deinen Verein schaut. Hoher Druck verstärkt die Reaktion des Vorstands auf Serien – im Guten wie im Schlechten.',
    wiki: 'environment-overview',
  },
  auslastung: {
    title: 'Auslastung',
    text: 'Anteil der verkauften Plätze an der Kapazität. Sie hängt von Erfolg, Gegner, Wetter, Preisen und der Zuschauernachfrage der Epoche ab.',
    wiki: 'finance-elasticity',
  },
  anreise: {
    title: 'Anreise',
    text: 'Wie viele Zuschauer Parkplätze, Bus und Bahn sowie die Wege ums Stadion bewältigen – in Prozent der erwarteten Besucher. Unter 100 % droht Anreise-Chaos, das Stimmung und Einnahmen kostet.',
    wiki: 'facilities-surroundings',
  },
  sicherheit: {
    title: 'Sicherheit & Polizeigebühren',
    text: 'Risiko für Ausschreitungen je Heimspiel, bei Derbys höher. Zwischenfälle bringen Verbandsstrafen; je nach Epoche stellt die Polizei Einsätze in Rechnung. Ordnungsdienst und Fanprojekte senken das Risiko.',
    wiki: 'facilities-surroundings',
  },
  lizenzauflagen: {
    title: 'Lizenzauflagen',
    text: 'Der Verband verlangt je nach Epoche bestimmte Ausstattung, etwa Flutlicht oder Plätze für Presse und Fernsehen. Fehlt sie, drohen Auflagen bis hin zur verweigerten Lizenz.',
    wiki: 'facilities-surroundings',
  },
  flaeche: {
    title: 'Fläche',
    text: 'Jedes Gebäude belegt Parzellen (je etwa 1.000 m²). Ist alles voll, kaufst du ein Nachbargrundstück im Gelände dazu: Seine Größe kommt zu deiner Fläche. Brachland ist billig, bebautes Land deutlich teurer.',
    wiki: 'facilities-grounds',
  },
  grundstuecke: {
    title: 'Nachbargrundstücke',
    text: 'Rund um dein Gelände liegen Grundstücke, die du kaufen kannst – du siehst sie von Anfang an in der Zeichnung. Brachland kostet am wenigsten, Kleingärten das 1,4-Fache, Wohnhäuser das 2,4-Fache und Gewerbe das 3-Fache. Jeder Kauf macht die übrigen etwas teurer.',
    wiki: 'facilities-grounds',
  },
  bauland: {
    title: 'Bauen auf eigenem Grundstück',
    text: 'Auf ein gekauftes Grundstück passt genau ein Gebäude des Umfelds, dessen Fläche höchstens so groß ist wie das Grundstück. Es steht dann hier statt an seinem festen Platz. Die Grenze bleibt deine Gesamtfläche.',
    wiki: 'facilities-grounds',
  },
  einrichtungen: {
    title: 'Vereinsgelände',
    text: 'Stufen von Stadion, Trainingszentrum, Jugend, Medizin und Fanshop. Höhere Stufen verbessern Training, Erholung, Nachwuchs und Erlöse, kosten aber Bau und laufenden Unterhalt.',
    wiki: 'facilities-overview',
  },
  mitarbeiter: {
    title: 'Mitarbeiter',
    text: 'Mitarbeiter sind Personen wie Spieler: Jeder hat 13 Fähigkeiten (Stärke 1–99), lernt im Beruf dazu und lässt im Alter nach. Wie gut jemand auf eine Stelle passt, sagt seine Eignung – jede Person kommt für jede Stelle infrage. Neue Berufe kommen mit den Jahrzehnten hinzu.',
    wiki: 'staff-people',
  },
  trainerniveau: {
    title: 'Niveau des Trainerteams',
    text: 'Stärke deines Trainerteams auf der Skala der Spieler: 65 % Cheftrainer, 35 % Co-Trainer. Sein volles Potenzial erreicht ein Spieler nur, wenn das Niveau im Bereich seines Potenzials liegt (höchstens 5 Punkte darunter). Liegt es klar über seiner heutigen Stärke, lernt er schneller. Ohne Cheftrainer oder mit zu wenigen Co-Trainern leidet das Training deutlich.',
    wiki: 'staff-coaching',
  },
  arbeitsmarktStab: {
    title: 'Arbeitsmarkt',
    text: 'Ein Pool für alle Stellen: Wähle eine Stelle, und die Liste ordnet sich nach der Eignung dafür. Filtern kannst du nach einer Fähigkeit ab einem Mindestwert, nach Alter, Herkunft und Anstellung – vereinslos, angestellt (auch bei Sim-Vereinen und im Ausland) oder alle, dazu nach Verein. Angestellte kosten eine Ablöse an ihren Verein und kommen nur, wenn ihre Gründe für den Wechsel überwiegen.',
    wiki: 'staff-market',
  },
  staffAbloese: {
    title: 'Ablöse für Mitarbeiter',
    text: 'Geht an den bisherigen Verein: einige Monatsgehälter je nach Restlaufzeit, mehr für Schlüsselleute, starke Kräfte und Cheftrainer, mitten in der Saison (August bis April) gut ein Viertel mehr. Große Vereine lassen ihre Leute ungern zu Kleineren ziehen. Bis in die 80er waren solche Ablösen klein, heute sind sie üblich.',
    wiki: 'staff-market',
  },
  staffWechselwunsch: {
    title: 'Wechselwunsch',
    text: 'Was für oder gegen einen Wechsel zu dir spricht: Größe der Vereine, Gehalt, früherer Verein, die Chance auf eine höhere Stelle, sportliche Aussichten, Zufriedenheit, ein auslaufender Vertrag – dagegen Vereinstreue und ein gerade erst begonnener Vertrag. Überwiegen die Gründe dagegen oder gilt ein Abwerbeschutz, lehnt die Person Gespräche ab.',
    wiki: 'staff-market',
  },
  staffKiStab: {
    title: 'Stäbe der anderen Vereine',
    text: 'Auch die anderen Vereine stellen Mitarbeiter ein – je nach Ruf, Kasse und Epoche: Reiche holen Spitzenleute, kleine haben Lücken oder Mittelmaß, neue Berufe kommen zuerst bei den Großen an. Ihr Stab wirkt nach derselben Formel wie deiner: fehlende Leute bis −4 % Spielstärke, ein Spitzenstab bis +2 % (1975 halb so viel, ab 2010 voll).',
    wiki: 'staff-ai',
  },
  staffEignung: {
    title: 'Eignung je Stelle',
    text: 'Jede Stelle gewichtet andere Fähigkeiten: Beim Cheftrainer zählen Taktik und Führung, beim Scout die Spielerkenntnis, beim Arzt die Medizin. Die Eignung ist der gewichtete Wert (1–99). Dieselbe Person kann als Co-Trainer 82 und als Cheftrainer 74 sein – eigene Leute lassen sich versetzen, wenn die Stelle frei ist.',
    wiki: 'staff-people',
  },

  // ---------------------------------------------------------------- Textmodus
  zurufe: {
    title: 'Zurufe von der Seitenlinie',
    text: 'Je Halbzeit hast du drei Zurufe. Ein Zuruf wirkt 15 Minuten, ein neuer ersetzt den laufenden sofort. Das Feld rechts zeigt den Zustand: blau wählbar, grün aktiv, rot gesperrt, rosa wählbar, aber schwächer, weil du ihn gerade schon gerufen hast. Jeder Zuruf hat einen Preis, oft Kraft oder Konter gegen dich. Ein führungsstarker Kapitän verstärkt jeden Zuruf.',
    wiki: 'match-sideline',
  },
  textmodusOptionen: {
    title: 'Optionen im Textmodus',
    text: 'Automatische Auswechslungen: Dein Co-Trainer wärmt Ersatz auf und wechselt Erschöpfte und Verletzte selbst. Ohne ihn humpelt ein Verletzter weiter, bis du reagierst – das Spiel hält dann immer an. Die Anhalte-Optionen öffnen den Wechsel-Bildschirm zur Halbzeit, zur Schlussphase, bei Rückstand oder wenn bei dir ein Wechsel ansteht.',
    wiki: 'match',
  },
  mannschaftsstaerke: {
    title: 'Mannschaftsstärke',
    text: 'Durchschnitt der Tagesstärke deiner Elf auf ihren Positionen – mit Form, Moral, Frische und der Energie im Spiel. Fehlt ein Spieler (Platzverweis), zählt sein Platz mit null.',
    wiki: 'match',
  },
  schiedsrichter: {
    title: 'Schiedsrichter',
    text: 'Name und Einschätzung des Unparteiischen. Seine Linie und Stimmung werden aus Fouls und Karten dieses Spiels abgeleitet – er hat keinen eigenen Einfluss auf die Simulation, die Kartenhärte folgt der Epoche.',
    wiki: 'match',
  },

  // ---------------------------------------------------------------- Stadion
  stadionBloecke: {
    title: 'Stadion-Blöcke',
    text: 'Das Stadion besteht aus vier Tribünen und vier Ecken, zusammen 14 Blöcke. Jeder Rang hat vier feste Größen, die Blöcke einer Tribüne sind immer gleich hoch. Platzart, Dach und Logen wählst du je Block. Während eines Umbaus fehlen die Plätze.',
    wiki: 'stadium-blocks',
  },
  stadionAusbau: {
    title: 'Stadion planen',
    text: 'Der Planer führt in Schritten durch Umbau oder Neubau: Vorhaben, Tribünen, Ausstattung, Bauablauf, Prüfen. Du planst je Tribüne, das Modell zeigt sofort den Entwurf. Gebaut und bezahlt wird erst im letzten Schritt mit „Bauen“.',
    wiki: 'stadium-blocks',
  },
  stadionKomfortInnen: {
    title: 'Stadion-Komfort',
    text: 'Nur das Stadion selbst: Sitzqualität, Dach, Anzeigetafel, Nähe zum Feld (ohne Laufbahn) und Zustand – begrenzt durch das Baujahr. 100 ist ein heute gebautes, voll ausgestattetes Stadion. Der Stand der Technik steigt jedes Jahr: Ein Stadion veraltet deshalb und verliert mit der Zeit an Komfort, auch wenn es gut gepflegt ist. Jede Tribüne altert ab ihrem letzten Umbau für sich, das Stadion zeigt den Durchschnitt nach Plätzen. Dazu kommt das Umfeld (Verpflegung und Anreise).',
    wiki: 'stadium-blocks',
  },
  stadionAusstattung: {
    title: 'Ausstattung',
    text: 'Anzeigen in drei Typen, die du kombinieren kannst: Anzeigetafel, Videowand (auch als Videoring ums ganze Stadion) und über dem Spielfeld (Videowürfel oder Videoring am Dach, beide brauchen ein volles Dach). Im selben Typ tauscht die Wahl, je Typ bis zwei Orte. Banden (bessere Banden bringen mehr Bandenwerbung) und Laufbahn (Fans sitzen weiter weg). Gebaut wird mit dem übrigen Entwurf.',
    wiki: 'stadium-blocks',
  },
  fanTribuenen: {
    title: 'Gästeblock und Fankurve',
    text: 'Der Gästeblock nimmt sein Kontingent zuerst von der gewählten Tribüne – auf der Haupttribüne kostet das teure Plätze. Günstige Stehplätze in der Fankurve machen die aktive Szene zufrieden (bis +6 Stimmung je Monat), eine Kurve ohne Stehplätze verärgert sie. Wo Stehen verboten ist, zählen die günstigsten Sitzplätze mit halber Wirkung. Gilt sofort, ohne Bau.',
    wiki: 'stadium-blocks',
  },
  gelaendeGrundstueck: {
    title: 'Grundstücke der Nachbarschaft',
    text: 'Rund um dein Stadion liegen 28 Grundstücke. Kaufen kannst du nur Land, das an die Ringstraße oder an eigenes Land grenzt. Nach dem Kauf wird geräumt; erst danach zählt die Fläche zum bebaubaren Gelände. Wald bleibt stehen, bis du die Rodung beauftragst. Grundstücke, die nicht zum Verkauf stehen, kosten die Hälfte mehr. Jedes weitere Grundstück wird etwas teurer, ein großes Stadion und ein bekannter Verein treiben die Preise.',
    wiki: 'stadium-blocks',
  },
  gelaendeBauen: {
    title: 'Auf diesem Grundstück bauen',
    text: 'Jedes Gebäude steht ganz an einem Ort: auf dem Vorplatz des Stadions oder auf eigenen Grundstücken. Hier wählst du, was auf diesem Grundstück entstehen soll. Ein Gebäude, das schon auf dem Vorplatz steht, zieht mit dem nächsten Ausbau hierher und macht dort Platz. Wächst ein Gebäude über sein Grundstück hinaus, nutzt es freie Parzellen auf einem angrenzenden eigenen Grundstück. Trainingszentrum, Nachwuchs, Medizin und Reha stehen immer auf Grundstücken. Fährst du über ein Gebäude, steht es halb durchsichtig im Modell; ziehst du es mit gedrückter Maustaste auf ein anderes eigenes Grundstück, planst du es dort.',
    wiki: 'stadium-blocks',
  },
  gelaendeNachbarn: {
    title: 'Nachbarn helfen sich',
    text: 'Manche Gebäude helfen sich, wenn sie auf demselben oder auf angrenzenden eigenen Grundstücken stehen: das Hotel neben dem Trainingszentrum, die Halle neben einem Parkplatz, der Bolzplatz neben der Jugendakademie. Anlagen auf dem Vorplatz gelten als Nachbarn der ersten Reihe. Ein Gebäude am anderen Ort funktioniert genauso, es bekommt nur keinen Bonus. Unter „Hier bauen“ steht bei jedem Gebäude, welchen Bonus es hier auslösen würde; die drei besten Vorschläge tragen einen Stern.',
    wiki: 'club-quarter',
  },
  gelaendeMiete: {
    title: 'Miete aus Immobilien',
    text: 'Vermietete Häuser, Wohnblöcke und Gewerbehöfe bringen jeden Monat Miete. Sie steigt jedes Jahr mit den Verbraucherpreisen des Spiels, nicht mit den viel schneller wachsenden Fußballgeldern. Bis die Miete den Einsatz eingespielt hat, vergehen meist 10 bis 18 Jahre; danach ist sie Gewinn. Die Einnahmen stehen in der Bilanz unter „Mieteinnahmen“.',
    wiki: 'property-rent',
  },
  gelaendeMietbau: {
    title: 'Mietobjekt bauen',
    text: 'Auf einem leeren eigenen Grundstück kann der Verein Wohnhäuser, ein Mietshaus (ab 4 Parzellen) oder einen Gewerbehof bauen und vermieten. Das Gebäude belegt das ganze Grundstück; für eigene Einrichtungen steht es danach nicht mehr bereit, bis du es räumen lässt. Weil das Land schon dem Verein gehört, rentiert sich ein Neubau schneller als ein Kauf.',
    wiki: 'property-rent',
  },
  gelaendeMoeglich: {
    title: 'Was hier Platz hätte',
    text: 'Die Liste zeigt für jede Einrichtung, bis zu welcher Stufe sie allein auf die freien Parzellen dieses Grundstücks passt. Größere Stufen brauchen mehr Fläche; eine Einrichtung kann sich auch über mehrere benachbarte Grundstücke erstrecken. Gebaut wird weiter über die Einrichtung selbst, das Grundstück liefert nur die Fläche.',
    wiki: 'stadium-blocks',
  },
  stadionVeranstaltungen: {
    title: 'Veranstaltungswert',
    text: 'In der Sommer- und Winterpause fragen fremde Veranstalter nach deinem Stadion: Konzerte, Länderspiele, Endspiele, andere Sportarten, Feiern in den Logen. Wie viele kommen und wie viel sie zahlen, hängt vom Veranstaltungswert ab: Größe, Modernität, Dach, Logen, Anzeigetafel und Anreise. Die Anfragen kommen am 1. Mai und am 1. November.',
    wiki: 'stadium-events',
  },
  stadionSitzfarben: {
    title: 'Sitzfarben',
    text: 'Jede Tribüne kann eine eigene Sitzfarbe haben – Vereinsfarbe, Zweitfarbe oder eine feste Farbe. Das ist reine Optik: es kostet nichts und gilt sofort. VIP-Bereich und Logenplätze behalten ihre dunklen Polstersitze, damit man sie erkennt.',
    wiki: 'stadium-blocks',
  },
  stadionSchriftzug: {
    title: 'Schriftzug',
    text: 'Ein Schriftzug aus andersfarbigen Sitzen, von der Seitenlinie aus lesbar: auf der Haupt- oder Gegentribüne, im obersten Rang über die ganze Länge. Geht nur, wenn die Tribüne durchgehend Sitzplätze hat. Rein optisch, kostet nichts.',
    wiki: 'stadium-blocks',
  },
  stadionBauablauf: {
    title: 'Bauablauf',
    text: 'In Etappen: eine Seite nach der anderen, nur die laufende Etappe ist gesperrt – am längsten, 4 % teurer. Abriss & Ausweichstadion: alles auf einmal, Heimspiele in einem Ausweichstadion, das du aus mehreren Angeboten wählst (städtisches Stadion, Nachbarverein, Partnerverein – verschieden viele Plätze, verschiedene Miete je Monat, Fans murren) – am schnellsten, 8 % günstiger. Alles gleichzeitig: je Block die Hälfte gesperrt.',
    wiki: 'stadium-blocks',
  },
  stadionKomfortTribuene: {
    title: 'Komfort je Tribüne',
    text: 'Jede Tribüne altert für sich: Ihr Komfort ist durch das Jahr ihres letzten Umbaus begrenzt und sinkt, weil der Stand der Technik jedes Jahr steigt. Ein Umbau setzt das Baujahr dieser Tribüne neu. Der Komfort des Stadions ist der Durchschnitt aller Tribünen nach Plätzen.',
    wiki: 'stadium-blocks',
  },
  stadionKomfort: {
    title: 'Komfort und Anspruch',
    text: 'Der Komfort kommt aus dem Stadion (Sitzqualität, Dach, Anzeigetafel, Nähe zum Feld, Zustand) und dem Umfeld (Verpflegung und Anreise) – begrenzt durch das Baujahr jeder Tribüne. 100 ist ein heute gebautes, voll ausgestattetes Stadion; weil der Stand der Technik jedes Jahr steigt, veraltet ein Stadion und verliert mit der Zeit an Komfort. Die Fans erwarten jedes Jahr etwas mehr. Liegt der Komfort darunter, kommen bis zu 15 % weniger Zuschauer, liegt er darüber, bis zu 8 % mehr.',
    wiki: 'stadium-blocks',
  },
  stadionNeubau: {
    title: 'Stadion-Neubau',
    text: 'Ein Neubau ersetzt alle 14 Blöcke und setzt das Baujahr neu. Damit steigt die Komfort-Obergrenze auf den Stand der Technik, und es passen mehr Logen hinein. Während der Bauzeit spielst du im alten Stadion mit 60 % der Plätze.',
    wiki: 'stadium-blocks',
  },
  stadionBauweise: {
    title: 'Stil',
    text: 'Fünf Stillinien stehen zur Wahl: Backstein & Giebel, Sichtbeton, Stahl, Geschwungene Schale und Glaskasten. Ab 2022 kommen drei weitere dazu: Holzbau, Faltwerk sowie Raumfachwerk & Glas. Jede Linie sieht je Epoche anders aus und wird mit den Jahrzehnten aufwendiger. Du wählst die Linie frei; als Epoche gibt es die aktuelle und ältere nur, solange noch Teile aus dieser Zeit stehen. Der Stil ist nur Optik, Komfort und Plätze ändern sich nicht. Ein Wechsel des Stils kostet 25 DM je Platz (1975-Basis).',
    wiki: 'stadium-blocks',
  },
  stadionPlatzangebot: {
    title: 'Platzangebot',
    text: 'Eng bringt 10 % mehr Plätze in dieselben Reihen, kostet aber Komfort. Großzügig nimmt 10 % der Plätze und hebt den Komfort. Die Wahl gilt für alle Ränge des Blocks.',
    wiki: 'stadium-blocks',
  },
  platzarten: {
    title: 'Platzarten',
    text: 'Stehplätze sind billig und voller Stimmung, Sitzplätze bringen mehr je Besucher, Premium, Business und Logen viel Geld von wenigen. Jede Art hat ihre eigene Nachfrage.',
    wiki: 'stadium-blocks',
  },
  nachfrageGeschaetzt: {
    title: 'Nachfrage (geschätzt)',
    text: 'Wie viele Karten je Platzart voraussichtlich verkauft werden. Es ist eine Schätzung deiner Mitarbeiter – je besser die Verwaltung, desto genauer. Höhere Preise senken die Nachfrage.',
    wiki: 'finance-elasticity',
  },
  ticketpreis: {
    title: 'Ticketpreise',
    text: 'Höhere Preise bringen mehr je Karte, verkaufen aber weniger. Der beste Preis hängt von Epoche, Erfolg und Gegner ab; leere Ränge kosten zudem Stimmung.',
    wiki: 'finance-elasticity',
  },
  kartenverkauf: {
    title: 'Kartenverkauf',
    text: 'Hier legst du die Eintrittspreise je Tribüne fest und siehst für jedes Heimspiel, wie viele Karten voraussichtlich verkauft werden. Die Draufsicht zeigt die acht Tribünen – fahr darüber für Kapazität und Bauzustand.',
    wiki: 'tickets-sales',
  },
  tribuenen: {
    title: 'Tribünen',
    text: 'Die 14 Stadion-Blöcke sind zu acht Tribünen zusammengefasst: Haupt- und Gegentribüne (je 3 Blöcke), Hinter dem Tor 1 und 2 (je 2) und vier Ecken. Jede Tribüne kann je Platzart einen eigenen Preis haben.',
    wiki: 'tickets-sales',
  },
  tribuenenpreise: {
    title: 'Eintrittspreise je Tribüne',
    text: 'Günstigere Tribünen füllen sich zuerst, teure bleiben eher leer – die Nachfrage der Platzart richtet sich nach dem Mittel aller Tribünen. „Alle Tribünen“ setzt eine Platzart überall auf denselben Preis.',
    wiki: 'tickets-sales',
  },
  preiskategorie: {
    title: 'Preiskategorie je Spiel',
    text: 'Klick schaltet: automatisch → Normal → Top → Rabatt. Top- und Rabattpreise gelten für Steh-, Sitz-, Premium- und Gästeplätze; Business-Seats und Logen laufen über Saisonverträge.',
    wiki: 'tickets-sales',
  },
  prognoseSpanne: {
    title: 'Prognose als Spanne',
    text: 'Deine Mitarbeiter schätzen eine Spanne. Der tatsächliche Verkauf landet mal am unteren, mal am oberen Ende, mal dazwischen – und in etwa jedem zehnten Fall knapp daneben. Derby, Pokal, unklares Wetter und wenig Erfahrung machen sie breiter.',
    wiki: 'tickets-sales',
  },
  besonderePreise: {
    title: 'Besondere Preise',
    text: 'Topzuschlag und Rabatt in Prozent auf die Fanplätze. Automatisch: Zuschlag gegen die besten Mannschaften der Tabelle, Rabatt gegen Gegner aus tieferen Ligen (Pokal). Einzelne Spiele stellst du in der Spielliste ein.',
    wiki: 'tickets-sales',
  },
  fanbasis: {
    title: 'Fanbasis',
    text: 'Eingetragene Vereinsmitglieder. Sie wächst mit Erfolg und Stimmung und trägt den Zuspruch im Stadion.',
    wiki: 'tickets-sales',
  },
  ueberdacht: {
    title: 'Überdachung',
    text: 'Anteil der Plätze mit Dach. Bei Regen und Kälte kommen mehr Zuschauer auf überdachte Plätze; ab den 90ern erwarten sie es fast überall.',
    wiki: 'stadium-blocks',
  },

  // ---------------------------------------------------------------- Nachwuchs
  ausbildung: {
    title: 'Ausbildungsqualität',
    text: 'Wie gut deine Akademie Talente formt (0–100). Sie folgt dem Ausbau verzögert – etwa ein Fünftel des Wegs zum Ziel pro Jahr – und bestimmt Lernrate und Reife der Jugendspieler.',
    wiki: 'youth-invest',
  },
  jugendRuf: {
    title: 'Ruf der Akademie',
    text: 'Wie bekannt deine Nachwuchsarbeit ist. Er wächst langsam mit erfolgreichen eigenen Talenten und entscheidet, ob die besten Jugendlichen am 1. Juli zu dir kommen.',
    wiki: 'youth-invest',
  },
  akaAusbildung: {
    title: 'Ausbildung',
    text: 'Die aktuelle Ausbildungsqualität deiner Akademie (0–100). Sie bestimmt, wie schnell Talente lernen, wie reif sie mit 18/19 sind und wie viele Kinder jedes Jahr kommen. „Ziel“ ist der Wert, den dein heutiger Ausbau und Etat auf Dauer tragen.',
    wiki: 'youth-invest',
  },
  akaWeg: {
    title: 'Weg zum Ziel',
    text: 'Die Ausbildung steigt nicht sofort: Sie nähert sich dem Ziel um etwa ein Fünftel des Abstands pro Jahr. Der Balken zeigt, wie weit sie schon ist. Kürzungen am Etat oder Ausbau ziehen sie schneller nach unten.',
    wiki: 'youth-invest',
  },
  akaBambini: {
    title: 'Bambini je Jahrgang',
    text: 'So viele neue Kinder nimmt deine Akademie jedes Jahr am 1. Juli auf (1–4). Mehr Plätze, ein voller Etat und eine bessere Ausbildung erhöhen die Zahl – und damit die Chance auf ein Ausnahmetalent.',
    wiki: 'youth-invest',
  },
  akaLernrate: {
    title: 'Lernrate der Talente',
    text: 'Faktor auf die Entwicklung aller Jugendspieler im Training und in Spielen (etwa ×0,8 bei schwacher bis ×1,65 bei sehr guter Ausbildung). ×1,18 heißt: Deine Talente entwickeln sich 18 % schneller als mit dem Grundwert ×1,0.',
    wiki: 'youth-invest',
  },
  akaReife: {
    title: 'Reife mit 19 Jahren',
    text: 'Gut ausgebildete Talente sind am Ende der Jugend weiter: Ihre altersgerechte Höchststärke liegt um diesen Anteil höher. Sie können dadurch früher bei den Profis mithalten.',
    wiki: 'youth-invest',
  },
  akaZweite: {
    title: 'Zweite Mannschaft',
    text: 'Gibt Eigengewächsen bis 23, die bei den Profis (noch) nicht spielen, Spielpraxis. Ohne zweite Mannschaft stagnieren sie eher; je höher sie spielt, desto mehr bringt es.',
    wiki: 'youth-invest',
  },
  durchlaessigkeit: {
    title: 'Durchlässigkeit',
    text: 'Bekommen eigene Talente Einsatzzeit bei den Profis? Gemessen am Anteil junger Eigengewächse mit Spielpraxis. Hohe Durchlässigkeit macht den Verein für Talente attraktiver.',
    wiki: 'youth-invest',
  },
  nlz: {
    title: 'Leistungszentrum',
    text: 'Ab 2001 schreibt der Verband jedem Profiverein ein Nachwuchsleistungszentrum mit Mindestausstattung vor. Fehlt sie, gibt es Lizenzauflagen.',
    wiki: 'youth-invest',
  },
  talentWettbewerb: {
    title: 'Wettbewerb um Talente',
    text: 'Jedes Jahr am 1. Juli werben alle Vereine um die besten 12- bis 16-Jährigen. Wer die meiste Anziehung hat – Ruf, Ausbildung, Durchlässigkeit –, bekommt den Zuschlag.',
    wiki: 'youth-invest',
  },
  jugendEtat: {
    title: 'Jugendetat',
    text: 'Jährliches Budget für den laufenden Nachwuchsbetrieb. Weniger als empfohlen senkt die Ausbildungsqualität spürbar schneller, als mehr sie hebt.',
    wiki: 'youth-invest',
  },

  // ---------------------------------------------------------------- Verträge & Transfers
  bosman: {
    title: 'Bosman-Urteil',
    text: 'Seit dem Urteil von Ende 1995 dürfen Spieler nach Vertragsende ablösefrei wechseln. Läuft ein Vertrag aus, verlierst du den Spieler ohne Geld – rechtzeitig verlängern oder verkaufen.',
    wiki: 'squad-contracts',
  },
  ausstiegsklausel: {
    title: 'Ausstiegsklausel',
    text: 'Festgeschriebene Ablöse, zu der ein anderer Verein den Spieler ohne Verhandlung holen darf. Sie macht Verträge attraktiver für den Spieler, kann dich aber Stars kosten.',
    wiki: 'squad-contracts',
  },
  treuepraemie: {
    title: 'Treueprämie',
    text: 'Einmalzahlung, wenn der Spieler bis zum Vertragsende bleibt – fällig am 30. Juni. Sie hilft beim Abschluss, belastet aber später die Kasse.',
    wiki: 'transfers-wishes',
  },
  erfolgsklausel: {
    title: 'Erfolgsklausel',
    text: 'Mehr Gehalt (z. B. +10 oder +20 %), sobald ihr einen Europapokal-Platz erreicht. Ehrgeizige Spieler mögen sie, die Kasse trifft sie erst im Erfolgsfall.',
    wiki: 'transfers-wishes',
  },
  spielerKlauseln: {
    title: 'Vertragsklauseln',
    text: 'Sonderregeln im Vertrag: Ausstiegsklausel (feste Ablöse), Treueprämie (Bonus bei Vertragsende), Erfolgsklausel (mehr Gehalt bei Europapokal), Rückkaufoption für den abgebenden Verein. Sie erleichtern Abschlüsse, binden dich aber.',
    wiki: 'transfers-wishes',
  },
  wechselgefahr: {
    title: 'Wechselgefahr',
    text: 'Wie wahrscheinlich andere Vereine den Spieler weglocken. Sie steigt bei niedriger Zufriedenheit und wenn ein reizvollerer Verein in Frage kommt – ehrgeizige, wenig loyale Spieler sind besonders gefährdet.',
    wiki: 'transfers-wishes',
  },
  restlaufzeit: {
    title: 'Restlaufzeit',
    text: 'Monate bis Vertragsende. Unter 12 Monaten sinkt der Preis bei einem Verkauf, und der Spieler wird für andere Vereine interessant.',
    wiki: 'squad-contracts',
  },
  medizincheck: {
    title: 'Medizincheck',
    text: 'Nach der Einigung mit dem Verein untersucht dein Stab den Spieler. Was er findet, hängt von der Epoche und vom Fachwissen Medizin ab: 1975 schaut der Vereinsarzt kurz drauf, ab den 2000ern deckt die Kernspintomografie nicht ausgeheilte Verletzungen auf. Bei bedenklichem Befund kannst du die Ablöse einmal nachverhandeln.',
    wiki: 'medical-check',
  },
  gegnerbericht: {
    title: 'Gegnerbericht',
    text: 'Was dein Stab über den Gegner weiß. 1975 schreibt ein Beobachter von der Tribüne ein paar Zeilen, um 2000 schneidet der Videoanalyst Szenen zusammen, heute liefern Datenanalysten Zahlen zu Pressing, Ballbesitz und Torgefahr. Mehr Fachwissen Analyse heißt genauere Berichte. Wer die Empfehlungen in der Taktik umsetzt, bekommt einen kleinen Vorteil im Spiel; ein Haken zeigt, was schon passt.',
    wiki: 'opponent-report',
  },
  verkaeuferposition: {
    title: 'Verkäuferposition',
    text: 'Wie hart der abgebende Verein verhandelt. Lange Verträge, Leistungsträger und Rivalen als Käufer treiben den Preis; auslaufende Verträge, Geldsorgen und wechselwillige Spieler senken ihn.',
    wiki: 'transfers-market',
  },
  interesse: {
    title: 'Interesse des Spielers',
    text: 'Wie sehr dein Verein den Spieler reizt – Ruf, Einsatzchancen, Heimat, Rivalität, Europapokal. Unter 25 lehnt er ab, außer du bietest sehr viel Geld.',
    wiki: 'transfers-wishes',
  },
  berater: {
    title: 'Berater',
    text: 'Ab den 90ern verhandeln Berater für die Spieler mit und verlangen eine Provision. Sie treiben die Forderungen, wissen aber auch, wann ein Angebot gut ist.',
    wiki: 'transfers-wishes',
  },
  versprechen: {
    title: 'Versprechen',
    text: 'Zusagen wie Stammplatz oder Verstärkungen helfen beim Abschluss. Hältst du sie nicht, sinken Zufriedenheit und Kabinenfrieden, und der Spieler will wieder weg.',
    wiki: 'transfers-wishes',
  },
  leihe: {
    title: 'Kaufoption',
    text: 'Mit Kaufoption darfst du einen Leihspieler am Ende der Leihe zum vorher festgelegten Preis fest übernehmen – du musst aber nicht. Kaufoptionen gibt es ab 2000.',
    wiki: 'loans',
  },
  leihen: {
    title: 'Leihen',
    text: 'Ein Leihspieler bleibt beim Stammverein unter Vertrag und spielt für eine halbe Saison bis zwei Spielzeiten bei dir. Du zahlst Gehalt (ganz oder anteilig) und eventuell eine Leihgebühr. Leihen beginnen nur im Transferfenster; in den 70ern sind sie selten, ab den 2000ern Alltag.',
    wiki: 'loans',
  },
  leihLaufzeit: {
    title: 'Laufzeit der Leihe',
    text: 'Halbe Saison (Rückkehr im Winterfenster), bis Saisonende oder – bis 2021/22 – über zwei Spielzeiten. Seit 2022 erlaubt der Weltverband höchstens ein Jahr.',
    wiki: 'loans',
  },
  leihGehalt: {
    title: 'Gehaltsübernahme',
    text: 'Den Anteil des Gehalts, den du nicht trägst, erstattet dir der Stammverein jeden Monatsersten. Je mehr du übernimmst, desto lieber gibt er den Spieler her.',
    wiki: 'loans',
  },
  leihKaufpflicht: {
    title: 'Kaufpflicht',
    text: 'Ist die Bedingung am Saisonende erfüllt – unbedingt, 20 Pflichtspiele für den Leihverein oder dessen Klassenerhalt –, wechselt der Spieler automatisch fest zum vereinbarten Preis. Kaufpflichten gibt es ab 2010.',
    wiki: 'loans',
  },
  leihEinsatz: {
    title: 'Einsatzgarantie',
    text: 'Der Leihverein sagt eine Zahl an Pflichtspielen zu; fehlen sie am Leihende, zahlt er die Strafzahlung an den Stammverein. Talente, die beim Leihverein nicht Stammspieler wären, gibt kaum ein Verein ohne diese Zusage her (ab 2000).',
    wiki: 'loans',
  },
  leihRueckruf: {
    title: 'Rückrufklausel',
    text: 'Der Stammverein darf den Spieler im Januar zurückholen – die KI tut das, wenn er beim Leihverein kaum spielt. Für deine verliehenen Spieler gibt es dafür einen Knopf unter Transfermarkt › Leihen (ab 1995).',
    wiki: 'loans',
  },
  leihStammverein: {
    title: 'Einsatz gegen den Stammverein',
    text: 'In Deutschland dürfen Leihspieler gegen ihren Stammverein spielen – ausschließen lässt es sich nur per Absprache. In England verbietet es eine Ligaregel (im Spiel ab 1992/93). Gesperrte Leihspieler fehlen in diesen Spielen automatisch.',
    wiki: 'loans',
  },
  leihgrenze: {
    title: 'Grenzen für Leihspieler',
    text: 'Seit 2022 begrenzt der Weltverband die Zahl der ver- und ausgeliehenen Profis je Verein (8, ab 2023/24 7, ab 2024/25 6) und auf drei zwischen denselben Vereinen; Spieler bis 21 und Eigengewächse zählen nicht. National gilt im Spiel ab 2025/26 dieselbe Grenze von sechs.',
    wiki: 'loans',
  },
  leihangebote: {
    title: 'Leihangebote',
    text: 'Vereine, die einen deiner Spieler ausleihen wollen. Setzt du einen Spieler auf die Leihliste, melden sich im Transferfenster montags und donnerstags Vereine, bei denen er spielen würde. Du kannst annehmen, bessere Bedingungen fordern (dann springt der Verein manchmal ab) oder ablehnen.',
    wiki: 'loans',
  },
  kaderbedarf: {
    title: 'Kaderbedarf',
    text: 'Richtwert: 2 Torhüter, je 6 Abwehr- und Mittelfeldspieler, 4 Stürmer. Rot heißt, dort bist du zu dünn besetzt – Verletzungen und Sperren treffen dich dann hart.',
    wiki: 'squad-table',
  },
  stabSpielstaerke: {
    title: 'Stab und Spielstärke',
    text: 'Co-Trainer, Ärzte, Physios, Athletik- und Torwarttrainer, Analysten und die sportliche Leitung bringen einzeln wenig, zusammen aber spürbar Leistung auf den Platz. Ohne Stab verliert deine Mannschaft bis zu 4 % Spielstärke, ein Spitzenstab bringt bis zu 2 % (1975 jeweils die Hälfte, ab 2010 voll). Gezählt werden nur Stellen, die es in der Epoche schon gibt. Für die anderen Vereine gilt dieselbe Formel – der Rang zeigt, wo dein Stab in der Liga steht.',
    wiki: 'staff-effects',
  },
  spielerpool: {
    title: 'Spielerpool',
    text: 'Alle Spieler der Welt, auch Amateure, Auslandsligen und Jugendliche – aufgebaut wie eine Marktwert-Liste, sortiert nach Marktwert. Wen dein Stab nicht genau kennt, siehst du nur als geschätzte Spanne; das i vor dem Namen öffnet die Infokarte. Ein Scout macht die Werte genauer.',
    wiki: 'transfer-pool',
  },
  bekanntheit: {
    title: 'Bekanntheit',
    text: 'Wie gut dein Stab den Spieler kennt – eine Zahl für das ganze Spiel: Transfermarkt, Spielerpool, Profil, Infokarte, Vereinskader und Verhandlung zeigen dieselben Spannen. Spieler deiner Liga, Gegner aus häufigen Duellen und Stars kennst du gut, Amateure, Jugendliche und kleine Auslandsligen kaum. Fernsehen, Internet, Datenbanken, Scouts, Software, Scouts im Ausland, Scoutingberichte und laufende Gespräche machen dich klüger. Deine eigenen Spieler kennst du ganz.',
    wiki: 'transfer-pool',
  },
  verhandlungen: {
    title: 'Laufende Verhandlungen',
    text: 'Oben offene Angebote anderer Vereine für deine Spieler (annehmen, mehr fordern, ablehnen – bis zur Frist). Darunter deine Gespräche mit Vereinen und Spielern: Ohne neues Angebot schläft eines nach 30 Tagen ein (Spalte „Läuft aus“, rot = in der nächsten Woche). Klick öffnet die Verhandlung.',
    wiki: 'transfers-market',
  },
  festverpflichtet: {
    title: 'Fest verpflichtet',
    text: 'Spieler, mit denen alles unterschrieben ist, die aber erst später kommen: Einigungen außerhalb des Transferfensters wechseln, sobald es öffnet; Vorverträge gelten ab dem Tag nach Vertragsende. Darunter eigene Spieler mit Vorvertrag bei einem anderen Verein.',
    wiki: 'transfers-market',
  },
  leihspieler: {
    title: 'Leihspieler',
    text: 'Eigene Spieler, die du verliehen hast, und Spieler, die du ausgeliehen hast – mit Einsätzen, Minuten, Toren, Vorlagen und Durchschnittsnote der laufenden Saison. Die Leihe endet zum angegebenen Datum; mit Kaufoption kannst du den Spieler dann fest übernehmen. Alles Weitere unter Transfermarkt › Leihen.',
    wiki: 'loans',
  },
  scoutSoftware: {
    title: 'Scouting-Software & Abos',
    text: 'Datenträger (Karteikarten, Videokassetten, CD-ROM) kaufst du einmal je Region – sie zeigen den Stand ihres Kaufjahres und veralten jedes Jahr. Ab 2005 gibt es Online-Datenbanken, Videoplattformen und Datenanalyse im Abo: immer aktuell, mit der Laufzeit genauer, monatlich kündbar.',
    wiki: 'scouting-software',
  },
  scoutRegionen: {
    title: 'Wirkung je Region',
    text: 'Welchen Teil der Lücke bis „genau bekannt“ deine Software bei Spielern einer Region schließt – links für erste Ligen, rechts für Jugendspieler. Mehrere Produkte ergänzen sich, zusammen höchstens 60 %.',
    wiki: 'scouting-software',
  },
  scoutAusland: {
    title: 'Scouts im Ausland',
    text: 'Ein Scouting-Mitarbeiter reist 4, 8 oder 12 Wochen in ein Land und belegt so lange einen Scouting-Platz. Danach kennst du Profis und Jugendliche dort besser (Länderwissen) und hast Berichte über die größten Talente. Das Wissen verblasst um 15 Punkte im Jahr.',
    wiki: 'scouting-abroad',
  },
  jugendcamps: {
    title: 'Jugendcamps im Ausland',
    text: 'Ab den 1990ern kannst du in anderen Ländern Partnerschulen, Camps und Akademien bauen (höchstens drei). Jeden 1. Juli kommen dort je Stufe ein bis drei Talente mit Namen und Herkunft des Landes dazu. Bau zählt aufs Jugendbudget, der Betrieb kostet monatlich.',
    wiki: 'youth-camps',
  },
  fifaMinderjaehrige: {
    title: 'Schutz Minderjähriger',
    text: 'Seit der Saison 2001/02 dürfen Spieler erst mit 18 international wechseln (Ausnahme u. a. innerhalb der EU ab 16). Bis dahin spielen deine Camp-Talente beim Partnerverein vor Ort. Vorher war der Wechsel ab 16 üblich.',
    wiki: 'youth-camps',
  },
  campTalente: {
    title: 'Talente in den Camps',
    text: 'Alle Talente deiner Camps mit der Einschätzung der Trainer vor Ort: Stärke und Fähigkeiten nur als Spanne, genau erst nach der Übernahme. Doppelklick öffnet das Profil. Sobald sie alt genug sind, holst du sie mit „Übernehmen“ in deine Jugend; mit 20 suchen sie sich einen anderen Verein. Als Ausländer zählen sie bei der Spielermeldung mit.',
    wiki: 'youth-camps',
  },
  scouting: {
    title: 'Scouting',
    text: 'Ein Scout beobachtet einen Spieler über Tage bis Wochen und kostet Reisegeld. Du wählst, wie genau du ihn kennen willst (50 bis 100 %); so gut sind Stärke, Potenzial und Wert danach bekannt. Jeder Scouting-Mitarbeiter übernimmt einen weiteren Auftrag; sind alle unterwegs, wird vorgemerkt. Mit Strg/Umschalt oder den Häkchen wählst du mehrere Spieler und schickst einen Scout zu allen. Berichte veralten nach einigen Jahren.',
    wiki: 'transfer-pool',
  },
  clubJugend: {
    title: 'Jugend eines Vereins',
    text: 'Die Jugendspieler des Vereins (bei Vereinen ohne vollen Kader U19 und U17) mit Name, Alter und Position. Stärke und Potenzial fremder Jugendlicher kennst du meist nicht („?“). „Scouten“ schickt einen Scout zu einem Spieler, „Jugend scouten“ für Wochen zur ganzen Jugend. Gescoutete Talente kannst du anfragen – große Talente gibt ein Verein aber ungern ab.',
    wiki: 'world-youth',
  },
  scoutDauer: {
    title: 'Scouting-Ziel und Dauer',
    text: 'Du wählst in 10-%-Schritten, wie gut du einen Spieler nach dem Bericht kennen willst – mindestens 50 %, 100 % heißt genau. Die ersten Prozente gehen schnell, die letzten dauern am längsten: von 50 auf 60 % braucht ein Scout nur einen Bruchteil der Zeit von 90 auf 100 %. Was du schon über ihn weißt, zählt mit; gute Scouts und Analysten sind schneller, Auslandsreisen und Jugendspieler dauern länger. Mehrere Spieler übernimmt ein Scout nacheinander (ein Platz): Jeder weitere Spieler verlängert den Auftrag, Spieler desselben Vereins gehen schneller, die Reise zahlst du je Verein nur einmal. Die Prognose zeigt Dauer, Kosten und Ergebnis – das Ergebnis entspricht ihr. Vorhandenes Wissen geht nie verloren.',
    wiki: 'transfer-pool',
  },
  jugendSichtung: {
    title: 'Jugend scouten',
    text: 'Du wählst, wie lange ein Scout die Jugend eines Vereins beobachtet (1 bis 8 Wochen). Die Prognose zeigt, wie viele Spieler er in der Zeit sieht und wie genau – abhängig von seiner Qualität, der Zahl der Spieler, Inland/Ausland (Reise, Sprache) und dem, was du schon weißt. So lange belegt er einen Scouting-Platz und kann nicht ins Ausland. Das Ergebnis entspricht der Prognose.',
    wiki: 'world-youth',
  },
  beobachtung: {
    title: 'Beobachtungsliste',
    text: 'Deine eigene Liste von Spielern, die du im Blick behalten willst – „Beobachten“ in der Spielerinfo oder im Rechtsklick-Menü setzt sie in die Liste „Beobachtet“. Über „Verschieben …“ ordnest du sie anderen Listen zu oder beendest die Beobachtung; mit Strg/Umschalt markierst du mehrere auf einmal. Genauer kennst du einen Spieler erst, wenn du einen Scout schickst.',
    wiki: 'transfer-pool',
  },
  beobachtungslisten: {
    title: 'Deine Listen',
    text: 'Lege eigene Listen an (z. B. „Rechtsverteidiger“ oder „Für den Sommer“), benenne sie um oder lösche sie – höchstens 10 Listen mit je 60 Spielern. Jeder Spieler steht in genau einer Liste. „Beobachtet“ ist die Standardliste und bleibt immer.',
    wiki: 'transfer-pool',
  },
  charakter: {
    title: 'Charakter',
    text: 'Die Einschätzung deines Trainerteams aus den beiden stärksten Charakterzügen. Sie bestimmt mit, wie ein Spieler auf Lob, Kritik oder Druck reagiert.',
    wiki: 'condition-kabine',
  },
  gespraeche: {
    title: 'Spielergespräche',
    text: 'Du hast pro Woche (Montag bis Sonntag) Zeit für drei Einzelgespräche, mit demselben Spieler frühestens wieder nach 10 Tagen. Häufige Gespräche mit demselben Spieler nutzen sich ab.',
    wiki: 'condition-kabine',
  },
  promises_first: {
    title: 'Erstes Training',
    text: 'Beim ersten Training jeder Saison kannst du der Mannschaft bis zu fünf Versprechen geben. Jedes wird messbar geprüft – über die Saison und am Saisonende. Gehalten stärkt deine Glaubwürdigkeit, gebrochen kostet Moral und Vertrauen.',
    wiki: 'season-promises',
  },
  promises_reaction: {
    title: 'Reaktion der Spieler',
    text: 'Gezeigt sind die einflussreichsten Spieler. Wie sie reagieren, hängt von ihrer Persönlichkeit, ihrem Kaderstatus und deiner Glaubwürdigkeit ab: Ehrgeizige mögen große Ziele, glauben unrealistische aber nicht; Stammspieler mögen keine Rotation. Die Reaktion wirkt sofort auf ihre Moral.',
    wiki: 'season-promises',
  },
  promise_trust: {
    title: 'Glaubwürdigkeit',
    text: 'Wie sehr dir Spieler Versprechen glauben (Start 70). Gehaltene Versprechen erhöhen sie, gebrochene senken sie – beim ersten Training wie bei Transfers.',
    wiki: 'season-promises',
  },
  kabine_pyramide: {
    title: 'Kabinen-Pyramide',
    text: 'Oben die Führungsspieler, darunter Stützen und Mitläufer, unten wer außen vor ist – je Stufe links der Einflussreichste. Der Smiley zeigt die Moral, die Ziffer die Gruppe (Legende darunter), eine gestrichelte Linie einen Konflikt.',
    wiki: 'condition-kabine',
  },
  // ---------------------------------------------------------------- Transferbilanz & Suche
  transferbilanz: {
    title: 'Transfer des Fensters',
    text: 'Der teuerste Wechsel des Fensters (ohne Ablöse: der stärkste Neuzugang). Mit „Verein auswählen“ siehst du den wichtigsten Wechsel eines Vereins. Die Bilanz erscheint am Tag nach jedem Fensterschluss.',
    wiki: 'transfers-window',
  },
  geruechtekueche: {
    title: 'Gerüchteküche',
    text: 'Was zum Fensterschluss erzählt wird: gute Spieler der Liga mit auslaufendem Vertrag, auf der Transferliste oder unzufrieden – und welcher größere Verein angeblich interessiert ist. Nur Gerede, nicht bestätigt.',
    wiki: 'transfers-window',
  },
  spielersuche: {
    title: 'Spieler suchen',
    text: 'Durchsucht alle Spieler der Vereine mit vollem Kader nach deinen Vorgaben. Werte, die verdeckt sind (Potenzial), filterst du nur über die Einschätzung deiner Scouts. Suchen kannst du benennen und speichern.',
    wiki: 'transfers-search',
  },
  realistisch: {
    title: 'Nur realistische Transfers',
    text: 'Zeigt nur Spieler, die nach ihren Wünschen grundsätzlich zu deinem Verein wechseln würden (Reiz deines Vereins, keine Ausschlussgründe wie ein Erzrivale). Ob der abgebende Verein verkauft, ist damit nicht gesagt.',
    wiki: 'transfers-wishes',
  },
  // ---------------------------------------------------------------- Vorschau „Nächstes Spiel“
  prematch_staerke: {
    title: 'Mannschaftsstärke',
    text: 'Stärke der voraussichtlichen Startelf (0–100) – so, wie die Match-Engine sie aus Positionsstärke und Tagesform rechnet. Die kleine Zahl ist der Rang dieser Elf in deiner Liga. Der Balken darunter zeigt das Kräfteverhältnis.',
    wiki: 'match',
  },
  prematch_aufstellung: {
    title: 'Schnelle Aufstellung',
    text: 'Übernimm deine gespeicherte Aufstellung, lass den Co-Trainer nach Eignung die beste Elf und Bank aufstellen (Taktik bleibt) oder wechsle zur Aufstellung. Die Wahl gilt beim Anpfiff. Hast du Plätze leer gezogen, besetzt sie der Co-Trainer beim Anpfiff mit dem Passendsten.',
    wiki: 'match',
  },
  prematch_zuschauer: {
    title: 'Erwartete Zuschauer',
    text: 'Schätzung aus Nachfrage, Gegner, Derby, Monat und Wetter – dieselbe Rechnung wie am Spieltag, nur ohne Zufall. Am Spieltag schwankt die Zahl um einige Prozent.',
    wiki: 'match',
  },
  awards_wertung: {
    title: 'Die Besten der Saison',
    text: 'Gewertet werden nur Ligaspiele, mindestens die Hälfte der Spieltage. Punkte gibt es für den Notenschnitt, die Einsätze und den Tabellenplatz der Mannschaft, dazu je Position: Torwart und Abwehr für Spiele zu null und wenige Gegentore, Mittelfeld für Tore und Vorlagen, Sturm vor allem für Tore. Spieler der Saison ist, wer sich am deutlichsten von seiner Konkurrenz abhebt.',
    wiki: 'season-awards',
  },
  goldener_ball: {
    title: 'Kristallstern',
    text: 'Am 20. Dezember wählt die Jury den Fußballer des Jahres – bewertet wird das Kalenderjahr: Noten, Tore und Vorlagen, Titel und Klasse. Bis 1994 sind nur Europäer wählbar, ab 1995 alle Spieler europäischer Vereine, ab 2007 Spieler weltweit. Klick auf ein Jahr zeigt die Gala noch einmal.',
    wiki: 'season-awards',
  },
  goldener_schuh: {
    title: 'Torjägerstern',
    text: 'Bester Torjäger Europas über alle 1. Ligen, vergeben am Saisonende. Gezählt werden nur Ligatore. Ab der Saison 1996/97 zählen Tore in starken Ligen mehr: Rang 1–5 der Fünfjahreswertung Faktor 2, Rang 6–21 Faktor 1,5, sonst 1. Davor zählt die reine Torzahl.',
    wiki: 'season-awards',
  },
  trainer_des_jahres: {
    title: 'Trainer des Jahres',
    text: 'Die Sportredaktion wählt am Saisonende den Trainer deiner Liga, der am meisten aus seiner Mannschaft geholt hat: Endplatz gegen den erwarteten Platz (Kaderstärke und Saisonziel), dazu Meisterschaft, Pokal und Europapokal. Wer erst während der Saison übernommen hat, zählt anteilig.',
    wiki: 'season-awards',
  },
  elf_der_saison: {
    title: 'Elf der Saison',
    text: 'Die beste Mannschaft einer Liga in der typischen Formation der Zeit – bis 1995 mit Libero, danach 4-4-2, ab 2008 4-2-3-1. Es zählen dieselben Punkte wie bei den Besten der Saison; jeder Platz geht zuerst an einen Spieler genau dieser Position. In den Auslandsligen sind die Noten geschätzt.',
    wiki: 'season-awards',
  },
  positionstraining: {
    title: 'Positionstraining',
    text: 'Dein Trainerteam schult den Spieler zusätzlich auf einer zweiten Position – etwa +15 Vertrautheit je Saison, höchstens bis 85. Viel schneller lernt er durch Einsätze dort (eine Saison Stammplatz ≈ +40, verwandte Rollen etwas mehr); ab 80 geht es deutlich langsamer.',
    wiki: 'position-skill',
  },
  spielerentwicklung: {
    title: 'Spielerentwicklung',
    text: 'Jeden Sonntag hält das Spiel für deinen Kader Stärke, Form, Frische, Fitness und Moral fest (bis zu 52 Wochen), einmal im Monat zusätzlich alle Fähigkeiten (bis zu zehn Jahre). Die Stärke ist immer im Bild (Achse 0–100); dazu zeigt das Diagramm die Fähigkeit, die du links anklickst, oder oben eine Vorauswahl (Stärke & Zustand, nur Stärke, eine Kategorie als Schnitt oder eine einzelne Fähigkeit). Daneben der Zeitraum (1 J. bis Max). „Kaderschnitt“ zeigt gestrichelt den Mittelwert deines Kaders in derselben Woche. Beim Zeigen siehst du auch das Alter. Symbole auf der Linie markieren große Sprünge (ab 3 Punkten) – Zeigen oder Klick schlüsselt die Ursachen auf (Bewertung mit Gründen und Punkten, Verletzung, Wechsel, Trainingslager, Karrierephase), nur aus festgehaltenen Daten. Schraffiert: Zeit bei einem anderen Verein (nur grobe Werte). Die Stärke aller Spieler wird jeden Monat gespeichert (älter als zehn Jahre: ein Wert je Jahr); Fähigkeiten anderer Spieler stammen aus den Bewertungsrunden.',
    wiki: 'player-profile',
  },
  entwicklungFremd: {
    title: 'Anderer Verein',
    text: 'In dieser Zeit spielte er nicht bei dir. Dein Trainerteam hat ihn nicht selbst betreut: Das Spiel hält für ihn dann nur die Stärke einmal im Monat (älter als zehn Jahre: einmal im Jahr) und die Bewertungsrunden fest – ohne Wochenwerte (Form, Frische, Fitness, Moral), ohne monatliche Fähigkeiten und ohne Begründungen der Auf- und Abwertungen. Die gestrichelte Linie ist deshalb nur eine grobe Einordnung von außen, wie ihn auch Beobachter sehen. Genaue Werte und Gründe gibt es erst ab seinem Wechsel zu deinem Verein; kam er als Spieler aus dem Ausland, beginnt die Kurve oft erst mit dem Wechsel.',
    wiki: 'player-profile',
  },
  stationen: {
    title: 'Vereine',
    text: 'Vereine des Spielers, getrennt an jedem Wechsel; auch die erste Station zeigt, seit wann er dort spielte. Ablöse in der Währung des Wechseljahres; Spiele und Tore aus den Saisonbilanzen (die laufende Saison zählt mit).',
    wiki: 'player-profile',
  },
  erfolge: {
    title: 'Vereinspokale',
    text: 'Alle Titel deines Vereins nach Wettbewerb: Meisterschaften und Staffelsiege, Landespokal, Europapokale, Jugendtitel, Hallenfinale und Aufstiege – inklusive der Historie seit 1963/64. Klick auf einen Eintrag zeigt die Trophäe mit Endstand, Finale, Trainer und Torjäger der Saison, soweit gespeichert.',
    wiki: 'club-trophies',
  },
  budgetBerater: {
    title: 'Finanzberater',
    text: 'Kaufmännischer Leiter, Schatzmeister oder Geschäftsstelle – wer bei dir die Finanzen führt. Er ordnet jedes Jahr ein, woher das Geld in dieser Epoche kommt, was realistisch ist und wo die Risiken liegen.',
    wiki: 'finance-budget',
  },
  budgetPrognose: {
    title: 'Erwartete Einnahmen',
    text: 'Hochrechnung aus denselben Formeln wie die Buchungen: Monatseinnahmen, erwartete Zuschauer je Heimspiel, Pokal mit zwei Runden. Europapokal-Prämien über das Startgeld hinaus sind bewusst nicht eingeplant.',
    wiki: 'finance-budget',
  },
  budgetPosten: {
    title: 'Budgets',
    text: 'Gehälter sind die Grenze für neue Verträge (der Vorstand toleriert bis 110 %), das Transferbudget gilt für Ablösen und Handgelder, Infrastruktur und Jugend für bar bezahlte Bauvorhaben. Die Reserve ist, was am Saisonende übrig bleibt – der Vorstand verlangt ein Minimum.',
    wiki: 'finance-budget',
  },
  budgetReaktionen: {
    title: 'Reaktionen',
    text: 'So nehmen Vorstand, Fans und Sponsoren deine Aufteilung auf. Der Vorstand achtet auf Reserve und Personalquote, die Fans auf Ehrgeiz bei Transfers und Ausbau. Bestätigst du, ändern sich Vertrauen und Stimmung sofort ein wenig.',
    wiki: 'finance-budget',
  },
  // --- Vertragsverhandlung 2.0 (screens/contract/) ---
  v2_tisch: {
    title: 'Verhandlungstisch',
    text: 'Links steht seine Forderung, rechts dein Angebot. Er bewertet das ganze Paket: Was ihm wichtig ist (Punkte), zählt mehr. Zu schwache Angebote kosten Geduld – bei null bricht er ab und redet einige Wochen nicht mehr mit dir.',
    wiki: 'squad-contracts2',
  },
  v2_gehalt: {
    title: 'Grundgehalt',
    text: 'Festes Gehalt, auch wenn er nicht spielt. Es zählt gegen die Grenze deines Gehaltsbudgets (110 %) – Prämien und Einmalzahlungen nicht. Untergrenze: Unter etwa 70–90 % seines fairen Gehalts unterschreibt er nicht, egal wie viel Handgeld dazukommt (bei einer Verlängerung unter 31 keine Kürzung). Wer unbedingt zu euch will, nimmt deutlich weniger; wer mit Geld überzeugt werden muss, deutlich mehr.',
    wiki: 'squad-contracts2',
  },
  v2_laufzeit: {
    title: 'Laufzeit',
    text: 'Junge Ehrgeizige wollen kurz (um bald weiterzuziehen), Routiniers lang (Sicherheit). Außerhalb seiner Wunschspanne kostet jedes Jahr viel Zustimmung.',
    wiki: 'squad-contracts2',
  },
  v2_handgeld: {
    title: 'Handgeld',
    text: 'Einmalzahlung bei Unterschrift, bezahlt aus dem Transferbudget. Geschäftstüchtige und ältere Spieler schätzen sie oft mehr, als sie dich kostet – dann kannst du beim Gehalt sparen (aber nicht unter seine Untergrenze beim Grundgehalt). Höhe je Epoche: bei Wechseln einige Wochengehälter, nach Bosman ablösefrei ein Viertel- bis Dreivierteljahresgehalt.',
    wiki: 'squad-contracts2',
  },
  v2_praemien: {
    title: 'Leistungsprämien',
    text: 'Je Einsatz, Tor bzw. Spiel ohne Gegentor – gebucht nach jedem Spiel. Sie kosten nur, wenn er spielt und trifft; ehrgeizige Stammspieler mögen sie, Ergänzungsspieler weniger.',
    wiki: 'squad-contracts2',
  },
  v2_titel: {
    title: 'Titel- und Klassenerhalt-Prämie',
    text: 'Einmalig je Titel (Meisterschaft/Staffelsieg, Pokalsieg) bzw. wenn ihr die Klasse haltet. Er bewertet sie nach euren Chancen.',
    wiki: 'squad-contracts2',
  },
  v2_staffel: {
    title: 'Gehaltssteigerung',
    text: 'Gestaffeltes Gehalt: zu jedem Saisonstart steigt es um den vereinbarten Anteil. Günstig im ersten Jahr, teurer am Ende.',
    wiki: 'squad-contracts2',
  },
  v2_festablose: {
    title: 'Festgeschriebene Ablöse',
    text: 'Vor dem Bosman-Urteil (1995) kostet ein Spieler auch nach Vertragsende Ablöse. Ein niedriger, festgeschriebener Betrag macht ihn frei – das will er, für dich bedeutet es weniger Erlös.',
    wiki: 'squad-contracts2',
  },
  v2_option: {
    title: 'Verlängerungsoption',
    text: 'Vereinsoption (ab 1990): Du kannst den Vertrag in seiner letzten Saison einseitig um ein Jahr verlängern. Spieleroption (ab 2000): Er entscheidet am Vertragsende. Freiheitsliebende Spieler hassen Vereinsoptionen.',
    wiki: 'squad-contracts2',
  },
  v2_abstieg: {
    title: 'Abstiegsklausel',
    text: 'Steigt ihr ab, sinkt sein Gehalt zum Saisonstart um den vereinbarten Anteil. Familienmenschen und Ältere wollen das ungern.',
    wiki: 'squad-contracts2',
  },
  v2_zusagen: {
    title: 'Weitere Zusagen',
    text: 'Zusagen wie Kapitänsbinde, Wunschposition oder Verstärkungen werden am Saisonende geprüft (ab März: in der nächsten Saison). Die Spielzeit regelt der Kaderstatus. Gebrochene Zusagen kosten Glaubwürdigkeit und Kabinenfrieden.',
    wiki: 'squad-contracts2',
  },
  rolleVerhandlung: {
    title: 'Kaderstatus',
    text: 'Starspieler, Stammspieler, Rotations-, Einwechsel-, Perspektiv- oder Ersatzspieler: Er fordert den Kaderstatus, den seine Lage im Kader, seine Leistung und sein Charakter hergeben. Sind auf seiner Position Bessere da, akzeptiert er weniger Spielzeit. Ein höherer Kaderstatus spart Gehalt, ein niedrigerer kostet Aufschlag – unter seiner Untergrenze viel. Der vereinbarte Kaderstatus ist eine Zusage und wird über die Saison an den Einsatzminuten gemessen.',
    wiki: 'squad-roles',
  },
  rollen: {
    title: 'Kaderstatus und Zufriedenheit',
    text: 'Jeder Spieler hat einen Kaderstatus mit messbarer Erwartung: Anteil der möglichen Einsatzminuten (Starspieler 80 %, Stammspieler 62 %, Rotation 40 %, Joker 20 %, Talent 10 %, Ersatz 3 %; Bankrollen bis 1994/95 weniger, weil nur zweimal gewechselt wurde; Ersatzspieler meist außerhalb des Spieltagskaders erwarten wenig). Verletzt oder gesperrt verpasste Spiele zählen nicht, 85 % der Erwartung reichen (Ersatztorwart: keine Erwartung). Unzufrieden machen außerdem ein Kaderstatus unter seiner Lage im Kader (wenn er die Spielzeit des höheren Status nicht bekommt) und ein Gehalt klar unter dem, was der Kader für seine Stärke zahlt. Ohne Absprache teilt der Trainer den Kaderstatus nach seinem Plan zu (Startelf, erste Einwechselspieler, übrige). Die Zufriedenheit mit dem Kaderstatus wirkt auf Moral, Vertragszufriedenheit, Wechselwunsch und Verlängerung.',
    wiki: 'squad-roles',
  },
  rollenZusage: {
    title: 'Kaderstatus als Zusage',
    text: 'Ein in der Verhandlung oder im Gespräch vereinbarter höherer Kaderstatus ist eine Zusage: Am Saisonende (29.6.) zählt, ob er die Spielzeit bekam. Erfüllt: Glaubwürdigkeit +2, Moral +. Verfehlt: Glaubwürdigkeit −8, Zufriedenheit und Moral sinken stark, Ehrgeizige wollen weg. Ein vom Trainer zugeteilter oder im Gespräch festgelegter niedrigerer Status ist keine Zusage. Ändern kannst du den Kaderstatus im Spielergespräch („Kaderstatus ändern“: Status, dann Begründung).',
    wiki: 'squad-roles',
  },
  jugendFolgevertrag: {
    title: 'Folgevertrag nach der A-Jugend',
    text: 'Jugendverträge enden mit der A-Jugend (30. Juni). Wer keinen Folgevertrag – einen Profivertrag ab 1. Juli – hat, verlässt den Verein ablösefrei. Der Jugendleiter erinnert dich zu Saisonbeginn und zur Rückrunde. Ab der Rückrunde dürfen andere Vereine diesen Spielern Vorverträge anbieten; du kannst dann selbst einen Vertrag anbieten oder ihn gegen eine Ausbildungsentschädigung ziehen lassen.',
    wiki: 'youth-promotion-intake',
  },
  jugendvertrag: {
    title: 'Jugend- oder Profivertrag',
    text: 'Junge Spieler (bis 18) kannst du mit einem Jugendvertrag für deine eigene Jugendmannschaft holen – Ausbildungsgehalt, keine Prämien, Laufzeit bis zum Ende der A-Jugend – oder mit einem Profivertrag in den Profikader. Große Talente, die schon mithalten können, wollen Profi werden; schwächere freuen sich über Spielpraxis in der Jugend. Unter 16 ist kein Vertrag möglich.',
    wiki: 'squad-roles',
  },
  v2_geduld: {
    title: 'Geduld',
    text: 'Jede Ablehnung kostet Geduld – knapp daneben wenig, ein beleidigendes Angebot viel. Bei null oder nach sieben Runden bricht er ab, ist gekränkt und will erst nach einigen Wochen wieder reden.',
    wiki: 'squad-contracts2',
  },
  v2_position: {
    title: 'Verhandlungsposition',
    text: 'Die Leiste zeigt, wo beide Seiten stehen: dein Paket (rund) und die Forderung (Raute) auf derselben Skala, gemessen am Wert für dein Gegenüber. Dein Marker wandert beim Einstellen sofort mit. Die schraffierte Zone ist eine Schätzung deines Stabs, wo eine Einigung liegt – je besser dein Stab, desto genauer. Rechts siehst du, wie ihr euch von Runde zu Runde annähert.',
    wiki: 'negotiation-table',
  },
  v2_fest: {
    title: 'Nicht verhandelbar',
    text: 'Mit dem Schloss erklärst du einen Punkt für nicht verhandelbar: Dein Gegenüber lässt ihn im Gegenvorschlag stehen und sucht den Wert bei den übrigen Punkten. Jede Sperre kostet etwas Geduld – und steht sie gegen eine Bedingung der anderen Seite, kommt ihr nicht zusammen.',
    wiki: 'negotiation-table',
  },
  sponsorStimmung: {
    title: 'Stimmung der Sponsoren',
    text: 'Jeder Partner hat eine Stimmung von verärgert bis begeistert. Sie folgt dem Abschneiden gegen die Erwartung, der Stimmung im Umfeld, der Fernsehpräsenz, erfüllten oder verpassten Pflichtreisen, Fan-Kritik an umstrittenen Partnern und dem Ruf des Vereins bei Sponsoren. Begeisterte Partner bieten von sich aus eine vorzeitige Verlängerung an, verärgerte wollen weniger zahlen. Einmal je Saison und Partner darfst du selbst nach einer vorzeitigen Verlängerung fragen.',
    wiki: 'sponsor-events',
  },
  sponsorEreignisse: {
    title: 'Sponsor-Ereignisse',
    text: 'Partner und Konkurrenten melden sich im Lauf der Saison: vorzeitige Verlängerung, Abwerbeangebote (der Herausforderer zahlt mehr und übernimmt die Ablöse), Schieflage in Wirtschaftskrisen, Kürzungswünsche, Aufstockungen und Skandale. Annehmen ist sicher, Verhandeln bringt vielleicht mehr: Beim Abwerbeangebot sitzen beide Firmen am Tisch und können sich überbieten. Jede Entscheidung hat eine Frist, danach entscheidet der Partner selbst. Wie oft etwas passiert, hängt von der Epoche ab.',
    wiki: 'sponsor-events',
  },
  sponsorVerhandlung: {
    title: 'Verhandlung mit Sponsoren',
    text: 'Der Sponsor rechnet dein ganzes Paket in Kosten pro Jahr: Jahresbetrag, Laufzeit, Erfolgsprämien, gestrichene Klauseln und die Verlängerungsoption. Bis zu seiner verdeckten Obergrenze sagt er zu, darüber macht er einen Gegenvorschlag und verliert Geduld. Nach vier Runden ohne Einigung oder ohne Geduld zieht er sein Angebot zurück.',
    wiki: 'negotiation-table',
  },
  staffVerhandlung: {
    title: 'Verhandlung mit Mitarbeitern',
    text: 'Mitarbeiter bewerten das ganze Paket: Gehalt, Laufzeit, Handgeld, Erfolgsprämie, Abfindungsregel, Abwerbeschutz und Fortbildung. Wer ohne Stelle ist oder dem Verein verbunden, gibt eher nach; wer anderswo unter Vertrag steht, lässt sich bitten. Nach einem Abbruch ist die Person eine Zeit lang nicht mehr zu sprechen.',
    wiki: 'staff-market',
  },
  v2_kosten: {
    title: 'Kosten über die Laufzeit',
    text: 'Grundgehalt mit Staffelung, erwartete Prämien (nach Einsätzen, Toren und euren Chancen) und Einmalzahlungen – nominal in der Währung der Zeit.',
    wiki: 'squad-contracts2',
  },
} satisfies Record<string, InfoText>;

export type InfoKey = keyof typeof INFO_TEXTS;
