// Ausführliche Texte zu den Karten „Neu im Spiel“ der Briefing-Seite (siehe ./index.ts):
// Änderungen im Spiel, Unterschiede zu heute („Anders als heute“ / „Vorbei: …“) und
// Epochen-Tipps („Typisch für die Zeit“). Schlüssel = Kartentitel; Familien wie
// Trainingslager-Ziele, Ausbaustufen oder Währungen über CARD_PATTERNS.
import type { BodyPara } from './index';

export const CARD_TEXTS: Record<string, BodyPara[]> = {
  // --- Wettbewerbe der Nationalteams: neue Turniere und Moduswechsel -------------
  'Neu: Junioren-Weltmeisterschaft': [
    'Bisher trafen sich die besten Nachwuchsspieler der Welt nur bei Einladungsturnieren. Nun richtet der Weltverband eine eigene Weltmeisterschaft für Spieler unter 20 Jahren aus. Die erste Ausgabe 1977 in Tunesien gewinnt die Sowjetunion.',
    ['Eine Bühne für die Stars von morgen', 'Das Turnier wird schnell zum Schaufenster für Scouts. Schon zwei Jahre später glänzt in Japan ein junger argentinischer Spielmacher, der wenig später die Fußballwelt verzaubert. Wer einen Spieler früh entdeckt, bekommt ihn günstiger.'],
    'Für dich als Manager heißt das: Deine jungen Spieler können für ihr Land nominiert werden, ohne dir bei den Ligaspielen zu fehlen. Starke Auftritte bei einem Jugendturnier steigern ihr Ansehen und ihren Marktwert.',
  ],
  'Neu: U21-Europameisterschaft': [
    'Aus einem Wettbewerb für Spieler unter 23 Jahren wird die U21-Europameisterschaft. Acht Mannschaften erreichen die Endrunde, gespielt wird vom Viertelfinale an mit Hin- und Rückspielen. Den ersten Titel 1978 holt Jugoslawien.',
    ['Die letzte Stufe vor der Nationalelf', 'Für viele Talente ist die U21 das Sprungbrett in die A-Nationalmannschaft. Trainer der großen Nationalteams schauen genau hin, wer sich hier durchsetzt.'],
    'Junge Spieler aus deinem Kader sammeln dort internationale Erfahrung. Ein guter Auftritt kann einen Ergänzungsspieler zum gefragten Mann machen – auch bei der Konkurrenz.',
  ],
  'Goldpokal der Weltmeister': [
    'Zum 50. Jahrestag der ersten Weltmeisterschaft lädt Uruguay zum Jahreswechsel 1980/81 alle bisherigen Weltmeister nach Montevideo ein. Weil England absagt, springen die Niederlande als zweifacher Vizeweltmeister ein. Gespielt wird in zwei Dreiergruppen, die Sieger bestreiten das Finale.',
    ['Ein Turnier mitten in der Saison', 'Für die europäischen Teilnehmer fällt das Turnier in die Winterpause. Die Gastgeber gewinnen im Finale gegen Brasilien und feiern den Titel wie eine kleine Weltmeisterschaft. Danach gerät das Turnier rasch in Vergessenheit.'],
  ],
  'Weltmeisterschaft mit 24 Mannschaften': [
    'Ab der WM 1982 in Spanien spielen 24 statt 16 Mannschaften. Afrika und Asien bekommen mehr Startplätze, das Turnier wird größer und länger. Nach sechs Vorrundengruppen folgt eine Zwischenrunde mit vier Dreiergruppen, deren Sieger das Halbfinale erreichen.',
    ['Kleine Länder, große Überraschungen', 'Mehr Teilnehmer bedeuten mehr Außenseiter. Schon im ersten Spiel des neuen Formats sorgt Algerien mit einem Sieg gegen die Bundesrepublik für eine der größten Überraschungen der WM-Geschichte.'],
    'Für deine Nationalspieler bedeutet das mehr Spiele im Sommer und eine kürzere Pause vor der neuen Saison.',
  ],
  'Europameisterschaft mit Halbfinale': [
    'Bei der EM 1984 in Frankreich spielen die beiden Ersten jeder Vierergruppe über Kreuz im Halbfinale. Das Spiel um Platz drei entfällt. Das Turnier wird dadurch spannender, weil der Weg ins Finale über ein K.-o.-Spiel führt.',
    ['Ein Gastgeber in Bestform', 'Frankreich nutzt den Heimvorteil und gewinnt mit einem überragenden Spielmacher, der in fünf Spielen neun Tore erzielt, den Titel. Für die Bundesrepublik endet das Turnier schon in der Vorrunde.'],
  ],
  'Englische Vereine gesperrt': [
    'Nach der Katastrophe im Brüsseler Heysel-Stadion im Mai 1985 schließt der Europaverband alle englischen Vereine aus den europäischen Wettbewerben aus. Die Sperre dauert fünf Jahre, für den beteiligten Verein ein Jahr länger.',
    ['Freie Bahn für andere', 'Englands Vereine hatten den Landesmeister-Pokal in den Jahren davor beinahe nach Belieben gewonnen. Ohne sie öffnet sich der Weg für Klubs aus anderen Ländern. Erst 1990/91 kehren die Engländer zurück – und gewinnen gleich wieder einen Titel.'],
    'Für dich heißt das: In den Europapokalen fehlen einige der stärksten Gegner. Wer sich qualifiziert, hat bessere Chancen auf einen langen Lauf.',
  ],
  'Weltmeisterschaft mit Achtelfinale': [
    'Ab der WM 1986 in Mexiko gibt es keine Zwischenrunde mehr. Nach der Vorrunde mit sechs Vierergruppen folgt das Achtelfinale: die beiden Ersten jeder Gruppe und die vier besten Dritten. Von da an gilt das K.-o.-System bis zum Finale.',
    ['Dritte haben noch eine Chance', 'Weil auch Gruppendritte weiterkommen können, reichen manchmal drei Punkte. Die letzten Gruppenspiele werden zeitgleich angepfiffen – eine Lehre aus Gijón 1982. Das Turnier wird übersichtlicher, die K.-o.-Spiele dramatischer.'],
  ],
  'Neu: U17-Weltmeisterschaft': [
    'Der Weltverband erweitert seine Nachwuchsturniere: 1985 spielen in China erstmals 16 Auswahlteams unter 17 Jahren um den Titel. Nigeria gewinnt und macht auf die Talente Afrikas aufmerksam.',
    ['Früh entdeckt', 'Für Scouts aus Europa ist das Turnier eine Fundgrube. Wer hier glänzt, bekommt oft schon mit 17 die ersten Angebote. Aber nicht jedes Wunderkind hält, was es verspricht.'],
  ],
  'Olympisches Turnier nur noch für Spieler unter 23': [
    'Lange durften bei Olympischen Spielen nur Amateure antreten. Davon profitierten die Länder des Ostblocks, deren Spieler offiziell Amateure waren, tatsächlich aber wie Profis trainierten – die DDR gewann 1976 in Montreal Gold. Ab Barcelona 1992 schicken alle Länder Auswahlteams unter 23 Jahren.',
    ['Ein Jugendturnier mit Gold', 'Olympia wird damit zu einem Turnier für junge Talente. Ab 1996 dürfen jeder Mannschaft drei ältere Spieler angehören. Für viele Spieler ist eine olympische Medaille ein besonderer Moment – für die Vereine eher eine Belastung in der Vorbereitung.'],
  ],
  'Neu: Turnier der Kontinentalmeister': [
    'Seit 1992 treffen sich die Meister der Kontinente zu einem eigenen Turnier. Die ersten Ausgaben finden in Saudi-Arabien statt, später übernimmt der Weltverband das Turnier und vergibt es meist an das Gastgeberland der nächsten WM – als Generalprobe.',
    ['Ein Testlauf mit Wert', 'Für die großen Nationen ist das Turnier oft eine Gelegenheit, junge Spieler zu testen. Für kleinere Kontinentalmeister ist es ein seltener Auftritt auf großer Bühne. Für die Vereine bedeutet es: noch ein Sommer, in dem Nationalspieler nicht ganz ausgeruht zurückkommen.'],
  ],
  'Vorbei: Turnier der Kontinentalmeister': [
    'Das Turnier der Kontinentalmeister findet 2017 in Russland zum letzten Mal statt. Deutschland gewinnt es mit einer jungen Mannschaft, aus der viele später Stammspieler werden. Danach streicht der Weltverband das Turnier aus dem Kalender.',
    ['Mehr Pause im Sommer', 'Für die Vereine ist das eine gute Nachricht: Nationalspieler haben im Jahr vor der WM endlich wieder eine richtige Sommerpause. Stattdessen wird über ein größeres Weltturnier der Vereinsmannschaften nachgedacht.'],
  ],
  'EM mit 16 Mannschaften und Golden Goal': [
    'Die EM 1996 in England ist die erste mit 16 Mannschaften. Vier Vierergruppen, danach Viertelfinale, Halbfinale und Finale. Neu ist auch die Regel für die Verlängerung: Wer zuerst trifft, gewinnt sofort – das Golden Goal.',
    ['Sudden Death', 'Die Regel soll Mut belohnen und Elfmeterschießen vermeiden. Tatsächlich spielen viele Teams in der Verlängerung noch vorsichtiger, weil ein Gegentor das sofortige Aus bedeutet. Im Finale entscheidet trotzdem ein Golden Goal – für Deutschland.'],
  ],
  'Neu: Südostasienmeisterschaft': [
    'Die Länder Südostasiens spielen ab 1996 ein eigenes Turnier aus. Die erste Ausgabe findet in Singapur statt, Thailand gewinnt. Das Turnier wird zum Höhepunkt des Fußballjahres in der Region.',
    ['Leidenschaft in vollen Stadien', 'In Vietnam, Indonesien oder Malaysia füllen die Spiele riesige Stadien. Für europäische Vereine wird die Region als Markt interessant – und als Quelle für Talente, die noch unentdeckt sind.'],
    ['Ein Markt im Aufbruch', 'Fernsehrechte und Sponsoren machen das Turnier zu einem Geschäft. Für Spieler aus der Region ist es oft die beste Gelegenheit, sich für Vereine in Japan, Korea oder Europa zu empfehlen.'],
  ],
  'Junioren-Weltmeisterschaft mit 24 Mannschaften': [
    'Ab 1997 wächst die Junioren-WM auf 24 Teams. Sechs Vierergruppen, danach Achtelfinale – nach dem Vorbild der großen WM. Mehr Länder aus Afrika, Asien und Amerika bekommen ihre Chance.',
    'Für die Talente in deinem Kader bedeutet das mehr Spiele auf großer Bühne. Für Scouts wird das Turnier noch wichtiger.',
    ['Schaufenster für Talente', 'Bei jedem Turnier entdecken Scouts Spieler, die wenige Jahre später in Europas großen Ligen spielen. Wer früh zugreift, bekommt sie günstig – und riskiert, dass nicht jedes Talent hält, was es verspricht.'],
  ],
  'Weltmeisterschaft mit 32 Mannschaften': [
    'Ab der WM 1998 in Frankreich spielen 32 Mannschaften in acht Vierergruppen. Die beiden Ersten erreichen das Achtelfinale, gespielt wird nach einem festen Turnierbaum: Der Gruppenerste trifft auf den Zweiten einer anderen Gruppe. Dritte scheiden aus.',
    ['Golden Goal auf der großen Bühne', 'Auch bei der WM entscheidet in der Verlängerung nun das Golden Goal. Frankreich gewinnt das Turnier im eigenen Land mit einem 3:0 gegen Brasilien. Das Format mit 32 Teams bleibt bis 2022 bestehen.'],
  ],
  'Silver Goal statt Golden Goal': [
    'Das Golden Goal hat nicht überzeugt: Statt mutiger spielen viele Teams in der Verlängerung noch vorsichtiger. Bei der EM 2004 gilt deshalb das Silver Goal: Führt eine Mannschaft nach der ersten Hälfte der Verlängerung, ist das Spiel vorbei.',
    ['Ein kurzes Kapitel', 'Bei der EM in Portugal zieht Griechenland durch ein Silver Goal ins Finale ein – und wird überraschend Europameister. Danach wird auch das Silver Goal abgeschafft.'],
  ],
  'Neu: Ostasienmeisterschaft': [
    'Japan, Südkorea, China und ein vierter Teilnehmer aus der Region spielen ab 2003 einen eigenen Titel aus. Jeder spielt gegen jeden, der Tabellenerste ist Ostasienmeister.',
    'Das Turnier stärkt den Fußball in einer Region, die wirtschaftlich immer wichtiger wird. Für europäische Vereine wächst das Interesse an Spielern aus Japan und Südkorea.',
  ],
  'Titelverteidiger muss in die Qualifikation': [
    'Bisher war der Weltmeister für die nächste WM gesetzt. Ab der WM 2006 gilt das nicht mehr: Nur der Gastgeber ist automatisch dabei, der Titelverteidiger muss sich wie alle anderen qualifizieren.',
    'Für die großen Nationen bedeutet das mehr Pflichtspiele in den Länderspielfenstern – und für die Vereine, dass ihre Nationalspieler häufiger unterwegs sind.',
  ],
  'Golfpokal mit Gruppen und Halbfinale': [
    'Der Golfpokal der arabischen Staaten am Persischen Golf hat eine lange Tradition und ist in der Region heiß begehrt. Ab Ende 2004 spielen die acht Teilnehmer nicht mehr jeder gegen jeden, sondern in zwei Vierergruppen, danach folgen Halbfinale und Finale.',
    'Das kürzere Turnier passt besser in den Kalender. Die Spiele sind leidenschaftlich, die Stadien voll – und die Region investiert immer mehr Geld in den Fußball.',
  ],
  'Wieder volle Verlängerung': [
    'Golden Goal und Silver Goal sind Geschichte. Ab 2005 wird bei Gleichstand nach 90 Minuten wieder zweimal 15 Minuten verlängert, egal wer trifft. Steht es danach immer noch unentschieden, entscheidet das Elfmeterschießen.',
    'Die Rückkehr zur alten Regel gibt beiden Teams die Chance, auf einen Rückstand zu reagieren. Die Verlängerung wird wieder zu einem echten Spielabschnitt.',
    ['Mehr Wechsel in der Verlängerung', 'Später kommt sogar ein zusätzlicher Wechsel für die Verlängerung dazu. Wer seine Bank klug einsetzt, hat in den letzten 30 Minuten einen Vorteil.'],
  ],
  'Fußballsommer: Weltmeisterschaft im eigenen Land': [
    'Vom 9. Juni bis 9. Juli 2006 ist Deutschland Gastgeber der Weltmeisterschaft. Zwölf Stadien, Fanfeste in allen Städten und eine Mannschaft, die mit offensivem Fußball begeistert. Das Land präsentiert sich weltoffen und fröhlich.',
    ['Ein Schub für die Liga', 'Nach dem Turnier steigt die Nachfrage nach Eintrittskarten in der ganzen Liga. Familien, Frauen und Kinder entdecken den Stadionbesuch für sich. Die modernisierten Arenen bieten Komfort, den es früher nicht gab.'],
    'Im Spiel steigt die Zuschauernachfrage in allen Ligen spürbar. Wenn du jetzt in dein Stadion investierst, profitierst du von der Begeisterung.',
  ],
  'U17-Weltmeisterschaft mit 24 Mannschaften': [
    'Ab 2007 spielen 24 Mannschaften um den U17-Titel. Sechs Gruppen, danach Achtelfinale. Afrikanische Teams prägen das Turnier, Nigeria und Ghana gehören regelmäßig zu den Favoriten.',
    'Für die Scouts der Vereine bedeutet das mehr Spiele und mehr Talente – aber auch mehr Konkurrenz um die besten.',
    ['Talente aus aller Welt', 'Viele spätere Stars machen hier zum ersten Mal auf sich aufmerksam. Für die Vereine ist das Turnier ein Pflichttermin – auch wenn Spieler unter 18 nur unter strengen Regeln ins Ausland wechseln dürfen.'],
  ],
  'Europameisterschaft mit 24 Mannschaften': [
    'Ab der EM 2016 in Frankreich spielen 24 statt 16 Mannschaften. Nach sechs Vierergruppen erreichen die beiden Ersten und die vier besten Dritten das Achtelfinale.',
    ['Mehr Platz für Kleine', 'Länder wie Island, Wales oder Albanien schaffen erstmals den Sprung zu einer Endrunde. Island wirft England aus dem Turnier, Wales erreicht das Halbfinale. Kritiker bemängeln eine zu lange Vorrunde mit vielen vorsichtigen Spielen.'],
  ],
  'Afrika- und Asienmeisterschaft mit 24 Teams': [
    'Die Kontinentalmeisterschaften Afrikas und Asiens wachsen 2019 auf 24 Teams, nach dem Vorbild der EM. Sechs Gruppen, danach Achtelfinale. Die Afrikameisterschaft zieht zudem vom Januar in den Sommer.',
    ['Weniger Ausfälle im Winter', 'Für europäische Vereine ist der Wechsel eine Erleichterung: Afrikanische Spieler fehlen nicht mehr mitten in der Saison. Doch die Terminfrage bleibt umstritten, spätere Ausgaben wandern wieder in den Winter.'],
  ],
  'Nationenliga in Nord- und Mittelamerika': [
    'Nach dem europäischen Vorbild startet 2019 auch in Nord- und Mittelamerika eine Nationenliga. Drei Leistungsstufen mit Auf- und Abstieg, die vier Gruppensieger der höchsten Liga spielen ein Endturnier.',
    'Für kleine Länder der Karibik bedeutet das mehr Pflichtspiele gegen gleich starke Gegner. Für die großen Nationen ist es ein Weg, die Länderspielfenster mit Wettbewerb zu füllen.',
  ],
  'Europameisterschaft quer durch Europa': [
    'Zum 60. Geburtstag der EM gibt es kein Gastgeberland: Gespielt wird in elf Städten von Glasgow bis Baku. Wegen der Pandemie wird das Turnier um ein Jahr verschoben und findet im Sommer 2021 statt.',
    ['Lange Reisen, wenig Publikum', 'Die Mannschaften reisen quer durch den Kontinent, in vielen Stadien sind nur wenige Zuschauer erlaubt. Italien gewinnt das Finale in London im Elfmeterschießen. Das Experiment wird nicht wiederholt.'],
  ],
  'U21-Europameisterschaft mit 16 Mannschaften': [
    'Die U21-EM wächst auf 16 Teams. Vier Vierergruppen, danach Viertelfinale, Halbfinale und Finale. 2021 gewinnt Deutschland in Ljubljana den Titel.',
    'Für junge Spieler deines Kaders bedeutet das mehr Turniererfahrung – und für dich die Gefahr, dass ein starker Auftritt Begehrlichkeiten bei anderen Vereinen weckt.',
  ],
  'Weltmeisterschaft mit 48 Mannschaften': [
    'Die WM 2026 ist die erste mit 48 Mannschaften und wird in drei Ländern ausgetragen: den USA, Kanada und Mexiko. Zwölf Vierergruppen, danach ein Sechzehntelfinale für die beiden Ersten und die acht besten Dritten. Insgesamt werden 104 Spiele gespielt.',
    ['Ein Riesenturnier', 'Für die Spieler bedeutet das bis zu acht Spiele und lange Reisen über einen ganzen Kontinent. Kleinere Länder haben bessere Chancen auf eine Teilnahme. Kritiker warnen vor zu vielen ungleichen Spielen in der Vorrunde.'],
    'Für deine Nationalspieler heißt das: längeres Turnier, kürzere Pause, spätere Rückkehr zur Vorbereitung.',
  ],
  'U17-Weltmeisterschaft jedes Jahr mit 48 Mannschaften': [
    'Ab 2025 findet die U17-WM jedes Jahr statt, mit 48 Teams. Die ersten Ausgaben werden fest in Katar ausgetragen. Gespielt wird in zwölf Vierergruppen, danach folgt ein Sechzehntelfinale.',
    'Für Talente bedeutet das mehr Gelegenheiten, sich zu zeigen. Für Vereine und Scouts wird das Turnier zur jährlichen Pflichtveranstaltung.',
    ['Viele Turniere, viele Daten', 'Mit einem Turnier pro Jahr wächst die Menge an Videos und Daten über junge Spieler. Scouts sehen ganze Jahrgänge, bevor sie zum ersten Mal einen Profivertrag unterschreiben.'],
  ],
  'Streit um eine geschlossene Europaliga': [
    'Spielwelt-Ausblick: Mehrere europäische Großvereine drohen mit einer eigenen Liga ohne Auf- und Abstieg. Sie wollen mehr Spiele gegeneinander und einen größeren Anteil an den Einnahmen.',
    ['Ein Kompromiss mit Folgen', 'Die Verbände geben nach: Die Meisterliga wird erweitert, die stärksten Nationen bekommen feste Startplätze. Für Vereine aus kleineren Ligen wird es schwerer, sich zu qualifizieren. Die Kluft wächst weiter.'],
  ],
  'Hallenturniere im Winter': [
    'In der Winterpause rollt der Ball in der Halle. Veranstalter laden Profimannschaften zu Turnieren mit kurzen Spielzeiten, Bande und kleinem Feld ein. Das Publikum liebt das schnelle Spiel.',
    ['Einladungen annehmen?', 'Für dich als Manager ist das eine Abwägung: Antrittsgelder und Prämien bringen Geld, gute Auftritte steigern das Ansehen. Auf der anderen Seite steht das Verletzungsrisiko auf hartem Hallenboden. Viele Trainer schicken Ergänzungsspieler.'],
  ],
  'Hallenfinale': [
    'Aus den vielen einzelnen Hallenturnieren wird ein offizieller Wettbewerb: Über die Turniere einer Hallentour qualifizieren sich acht Teams für eine Endrunde im Januar. Der Sieger bekommt Pokal und Prämie, das Fernsehen überträgt.',
    'Für deinen Verein ist das Hallenfinale eine zusätzliche Bühne in der Winterpause. Wer es ernst nimmt, braucht einen breiten Kader – und Glück, dass sich niemand verletzt.',
  ],
  'Vorbei: Hallenfinale': [
    'Nach der Endrunde im Januar 2001 ist Schluss: Der Fußballbund stellt den Hallenpokal ein. Die Winterpause ist kürzer geworden, die Topvereine sagen immer öfter ab, das Fernsehen verliert das Interesse.',
    'Einzelne regionale Hallenturniere laufen noch einige Jahre weiter. Der große Budenzauber mit den Profis aber gehört der Vergangenheit an.',
  ],
  'Hallenfinale abgeschafft': [
    'Nach 14 Jahren ist Schluss mit dem Hallenpokal. Die Endrunde im Januar 2001 in Dortmund ist die letzte, der Sieger kommt ausgerechnet aus der 2. Liga. Danach stellt der Fußballbund den Wettbewerb ein.',
    ['Warum die Halle verschwindet', 'Die Winterpause ist kürzer geworden, die Vereine fürchten Verletzungen ihrer teuren Profis. Topklubs schicken nur noch Nachwuchs, das Fernsehen verliert das Interesse. Trainingslager im Süden ersetzen den Budenzauber.'],
  ],
  'Hallenfinale eingestellt': [
    'Das Hallenfinale gibt es nicht mehr. Im Winter laufen nur noch einzelne regionale Hallenturniere, zu denen die Profivereine meist ihre zweite Garnitur schicken.',
    'Für dich bedeutet das: Die Winterpause gehört der Erholung und dem Trainingslager. Wer noch Einladungen annimmt, tut es wegen des Antrittsgelds.',
  ],
  'Keine Profi-Hallenturniere mehr': [
    'Die letzten Hallenturniere mit Profimannschaften verschwinden aus dem Kalender. Die Vereine konzentrieren sich in der Winterpause auf Trainingslager im Süden, wo bei milden Temperaturen auf Rasen trainiert werden kann.',
    'Der Hallenfußball lebt nur noch bei Amateuren, in der Jugend und bei Traditionsturnieren mit ehemaligen Profis weiter.',
  ],
  // --- Liga, Geld, Regeln -------------------------------------------------------
  'Professionalisierung der Vereinsstäbe': [
    'Anfang der Achtziger wächst der Stab rund um die Mannschaft. Co-Trainer, Masseure, Physiotherapeuten und hauptamtliche Geschäftsführer werden in der 1. Liga zur Regel. Die Werbeflächen im Stadion werden professionell vermarktet.',
    ['Neue Fachkräfte im Spiel', 'Unter Mitarbeiter kannst du nun weitere Stellen besetzen. Ein guter Co-Trainer entlastet den Cheftrainer, ein Physiotherapeut verkürzt Ausfallzeiten. Jede neue Stelle kostet Gehalt – wähle mit Bedacht, was deinem Verein am meisten bringt.'],
  ],
  'Winterlager in der Ferne: Türkei und Florida': [
    'Im Januar 1992 bricht die 1. Liga zu neuen Ufern auf: Gelsenkirchen fährt als erster Verein an die türkische Riviera, Leverkusen fliegt nach Florida. Bis dahin ging es im Winter auf die Kanaren, nach Spanien – oder auf gefrorene Plätze in der Heimat.',
    ['Sonne und Rasen im Januar', 'Die neuen Ziele bieten gute Plätze und Hotels zu günstigen Preisen. Bald fahren viele Vereine in die Türkei, die zur beliebtesten Winterdestination wird. Florida bleibt ein teures Ziel für wenige.'],
  ],
  'Deutsche Wiedervereinigung im Fußball': [
    'Mit der Saison 1991/92 wird der Fußball der früheren DDR in die gesamtdeutsche Pyramide eingegliedert. Die besten Oberligisten steigen in die 1. und 2. Liga auf, die übrigen verteilen sich auf die neue Oberliga Nordost und die darunterliegenden Spielklassen.',
    ['Eine Liga mit 20 Vereinen', 'Damit Platz ist, spielt die 1. Liga für eine Saison mit 20 Vereinen und 38 Spieltagen. Die 2. Liga wird in zwei Staffeln geteilt. In den folgenden Jahren wird alles wieder auf die üblichen Größen zurückgeführt.'],
    'Für dich heißt das: Neue Gegner, neue Spieler auf dem Markt – und Vereine im Osten, die dringend Geld brauchen und Talente günstig abgeben.',
  ],
  'Bosman-Urteil': [
    'Am 15. Dezember 1995 kippt der Europäische Gerichtshof zwei Grundpfeiler des Transfersystems: Ablösen nach Vertragsende innerhalb der EU sind unzulässig, Ausländerbeschränkungen für EU-Bürger ebenfalls.',
    ['Was sich für dich ändert', 'Läuft der Vertrag eines Spielers aus, kann er ablösefrei gehen. Verlängere wichtige Spieler rechtzeitig oder verkaufe sie, solange sie noch Geld bringen. Umgekehrt kannst du gute Spieler ohne Ablöse verpflichten – sie verlangen dafür aber ein hohes Handgeld und gutes Gehalt.'],
  ],
  'Nachwuchsleistungszentren': [
    'Nach dem WM-Aus 1998 rückt die Ausbildung in den Fokus. Vereine beginnen, ihre Jugendabteilungen in professionelle Leistungszentren umzubauen: hauptamtliche Trainer, mehrere Plätze, Internat, Schulkooperation, medizinische Betreuung.',
    ['Investition in die Zukunft', 'Auf dem Vereinsgelände kannst du nun ein Leistungszentrum bauen. Es kostet viel Geld, lässt aber deine Jugendspieler schneller wachsen. In wenigen Jahren wird es für Profivereine ohnehin Pflicht.'],
  ],
  'Europapokal nur mit Sitzplätzen': [
    'Nach den Katastrophen der Achtziger verlangt der Europaverband für seine Wettbewerbe Stadien mit Sitzplätzen. Stehränge müssen bei Europapokal-Heimspielen mit Klappsitzen ausgestattet werden und fassen dann nur noch etwa die Hälfte.',
    ['Weniger Plätze, mehr Kosten', 'Für Vereine mit großen Stehtribünen bedeutet ein Europapokalspiel weniger Zuschauer als in der Liga. Einige Stadien bauen umklappbare Kombiplätze ein, die je nach Wettbewerb Steh- oder Sitzplatz sind.'],
  ],
  'Regionalliga nur noch zweigleisig': [
    'Zur Saison 2000/01 wird die Regionalliga von vier auf zwei Staffeln verkleinert: Nord und Süd mit je 18 Vereinen. Die Saison davor dient als Qualifikation, wer zu weit hinten landet, rutscht in die Oberliga.',
    ['Weniger Plätze, mehr Qualität', 'Die Liga wird stärker, aber auch teurer: Die Reisen werden länger, die Anforderungen höher. Viele Vereine aus der dritten Ebene können nicht mithalten und verschwinden in den Amateurligen.'],
  ],
  'Krise des TV-Marktes': [
    'Die Insolvenz eines großen Rechtehändlers im Frühjahr 2002 erschüttert die Liga. Das Fernsehgeld, mit dem die Vereine geplant hatten, fließt nur noch teilweise.',
    ['Sparen ist angesagt', 'Für zwei Spielzeiten sinken die Fernseheinnahmen spürbar. Plane vorsichtig: Hohe Gehälter, die mit erwartetem TV-Geld begründet wurden, können jetzt zur Last werden. Wer Rücklagen hat, kann die Krise nutzen und günstig Spieler holen.'],
    ['Die Lehre aus der Krise', 'Nach der Pleite verteilt die Liga ihre Rechte auf mehrere Partner und achtet auf Sicherheiten. Viele Vereine lernen, das Fernsehgeld nicht vollständig vorab zu verplanen. Die Lizenzprüfer schauen genauer hin, wie solide ein Etat gerechnet ist.'],
  ],
  'Erste ganze Saison in Euro': [
    'Die D-Mark ist Geschichte. Gehälter, Ablösen, Eintrittspreise und Prämien laufen nun vollständig in Euro. Ein Euro entspricht 1,95583 D-Mark.',
    'Die Zahlen sehen auf einmal halb so groß aus. Viele Fans und Funktionäre rechnen noch jahrelang im Kopf um. Für dich ändert sich nur die Anzeige – die Werte bleiben gleich.',
    ['Ein gemeinsamer Markt', 'Mit der gemeinsamen Währung lassen sich Gehälter und Ablösen in den Euroländern direkt vergleichen. Spieler und Berater wissen sofort, wo mehr gezahlt wird.'],
  ],
  'Sportwissenschaft & Medienabteilungen': [
    'Athletiktrainer, Sportwissenschaftler und Leistungsdiagnostiker ziehen in die Vereine ein. Gleichzeitig werden Medien- und Marketingabteilungen professionell aufgestellt.',
    ['Neue Rollen im Stab', 'Unter Mitarbeiter stehen dir neue Fachkräfte zur Verfügung, auf dem Vereinsgelände kannst du ein Leistungszentrum bauen. Das Marketing gewinnt an Gewicht: Eine starke Marke bringt mehr Sponsoren und Fanartikel-Umsatz.'],
  ],
  'Tabakwerbung verboten': [
    'Nach einer Richtlinie der Europäischen Union ist Tabakwerbung in Zeitungen, im Internet und bei grenzüberschreitenden Veranstaltungen verboten. Auch auf Banden und Trikots verschwinden die Zigarettenmarken.',
    'Für Vereine, die bisher mit Tabakfirmen zusammengearbeitet haben, fällt ein Partner weg. Unter Sponsoring musst du neue Partner aus anderen Branchen finden.',
    ['Neue Branchen rücken nach', 'Statt Zigarettenmarken werben bald Versicherungen, Mobilfunkanbieter und Energieversorger. Die Lücke wird schnell geschlossen, oft zu höheren Preisen.'],
  ],
  'LED-Banden': [
    'Die starren Werbebanden werden durch LED-Banden ersetzt, auf denen wechselnde Motive laufen. So können mehrere Sponsoren dieselbe Fläche nutzen, Werbung kann während des Spiels gewechselt werden.',
    'Für dich heißt das: Die Bandenwerbung ist deutlich mehr wert. Unter Sponsoring kannst du höhere Preise verlangen.',
  ],
  'Sponsoren vom Golf': [
    'Fluggesellschaften, Staatsfonds und Tourismusbehörden aus Katar und den Vereinigten Arabischen Emiraten suchen Partnerschaften mit europäischen Vereinen. Sie zahlen viel Geld, verlangen aber oft ein Trainingslager in ihrem Land.',
    ['Geld mit Nebenwirkungen', 'Menschenrechtsorganisationen und Fans kritisieren solche Verträge. Für dich als Manager ist es eine Abwägung zwischen Einnahmen und Ansehen bei den eigenen Anhängern.'],
    ['Langfristige Verträge', 'Die Partner vom Golf schließen oft lange Verträge ab und zahlen zuverlässig. Dafür erwarten sie Sichtbarkeit, Reisen und Auftritte – und manchmal Zurückhaltung bei kritischen Themen.'],
  ],
  'Neue Werbefläche: Trainingsanzug & Kollektion': [
    'Auch die Trainingskleidung wird zur Werbefläche. Ein eigener Sponsor auf Trainingsanzügen und Aufwärmshirts ist bei jedem Training, jeder Pressekonferenz und jedem Aufwärmen zu sehen.',
    'Unter Sponsoring kannst du diese Fläche nun verkaufen. Je bekannter dein Verein, desto mehr zahlen die Partner.',
  ],
  'Neue Werbefläche: Ärmelsponsor': [
    'Bisher trugen alle Vereine der 1. Liga den Partner des Ligaverbands auf dem Ärmel. Ab 2017/18 dürfen die Vereine den Ärmel selbst vermarkten.',
    'Unter Sponsoring kannst du einen eigenen Ärmelsponsor suchen. Die Fläche ist kleiner als die Brust, aber im Fernsehen gut zu sehen.',
    ['Ein Platz mit Wert', 'Gerade bei Nahaufnahmen im Fernsehen ist der Ärmel gut zu sehen. Große Vereine erzielen hier bald Millionenbeträge pro Saison.'],
  ],
  'Neue Werbefläche: Krypto- & NFT-Partner': [
    'Kryptobörsen und Anbieter von digitalen Sammelobjekten drängen 2021 in den Fußball. Sie zahlen hohe Summen für Partnerschaften und bieten Fan-Token an, mit denen Anhänger über Kleinigkeiten abstimmen können.',
    ['Eine Blase?', 'Kritiker warnen vor einem spekulativen Markt. Im November 2022 bricht eine der größten Kryptobörsen zusammen, viele Partnerschaften enden abrupt. Wer langfristig plant, sollte vorsichtig sein.'],
  ],
  'Vorbei: Krypto- & NFT-Partner': [
    'Nach dem Zusammenbruch des Kryptomarkts verschwinden die Partner aus dem Fußball. Laufende Verträge enden, neue Angebote kommen nicht mehr.',
    'Die Episode zeigt, wie schnell ein Sponsorenmarkt entstehen und wieder verschwinden kann. Ersetze die Einnahmen durch Partner aus stabileren Branchen.',
    ['Lehren aus der Blase', 'Vereine, die sich zu sehr auf diese Einnahmen verlassen hatten, mussten ihre Etats kürzen. Die Erfahrung zeigt: Ein Sponsor ist nur so sicher wie sein Geschäftsmodell.'],
  ],
  'Geisterspiele': [
    'Im März 2020 stoppt die Pandemie den Spielbetrieb. Als es weitergeht, bleiben die Ränge leer. Bis ins Frühjahr 2022 dürfen nur zeitweise und begrenzt Zuschauer in die Stadien.',
    ['Einnahmen brechen weg', 'Ticketverkauf, Catering und Hospitality fallen fast vollständig aus. Fernsehgeld und Sponsoren werden zur wichtigsten Einnahme. Plane mit deutlich weniger Geld und halte die Gehälter im Blick – Vereine mit Rücklagen kommen besser durch.'],
  ],
  'Digitalisierung & Social Media': [
    'Soziale Netzwerke, eigene Apps und internationale Vermarktung prägen den modernen Profifußball. Vereine stellen Social-Media-Redaktionen und Datenwissenschaftler ein.',
    'Unter Mitarbeiter stehen dir neue Fachkräfte zur Verfügung. Eine starke Präsenz im Netz steigert die Reichweite deines Vereins und damit den Wert für Sponsoren.',
  ],
  'Gerechnet wird in D-Mark': [
    'Im Spiel erscheinen alle Preise, Gehälter und Ablösen in der Währung deines Landes und ihrer Zeit. Die D-Mark ist eine der stabilsten Währungen der Welt, die Inflation ist aber spürbar: Was 1975 eine Million kostet, wird später deutlich teurer.',
    'Beträge in Preisschildern rechnet das Spiel in die Kaufkraft des jeweiligen Jahres um. So bleiben Vergleiche über Jahrzehnte fair.',
  ],
  'Gerechnet wird in Euro': [
    'Mit dem Euro wechselt die Währung im Spiel. Alle Beträge erscheinen nun in Euro, umgerechnet zum festen Kurs. Für deine Kasse ändert sich nichts.',
    'Die Zahlen wirken plötzlich kleiner. Lass dich davon nicht täuschen: Die Kaufkraft deines Etats bleibt gleich.',
    ['Ein Kurs für immer', 'Der Umrechnungskurs ist unwiderruflich festgelegt. Rückblickend wirken Ablösen und Gehälter aus der D-Mark-Zeit noch kleiner – und die Summen der neuen Zeit noch größer.'],
  ],
  'Werbeflächen 1975: Brust, Ausrüster, Banden, Regionalpartner': [
    'Trikotwerbung ist seit 1973 erlaubt – ein Verein aus Niedersachsen hatte damals als Erster ein Firmenlogo auf die Brust genommen. Inzwischen tragen viele Vereine der 1. Liga Werbung, die Summen sind aber noch überschaubar.',
    ['Was du verkaufen kannst', 'Unter Sponsoring liegen Angebote für die Brust, den Ausrüster, die Banden und regionale Partner. Prüfe sie genau: Laufzeit, Prämien und Klauseln für Auf- und Abstieg entscheiden über den Wert.'],
  ],
  // --- Akademie ----------------------------------------------------------------
  'Jugendhaus (Internat)': [
    'Ende der Achtziger beginnen Vereine, eigene Jugendhäuser zu bauen. Talente aus anderen Regionen wohnen dort mit Erziehern, gehen zur Schule und trainieren täglich.',
    'In der Akademie kannst du nun ein Internat bauen. Es bringt Talente von außerhalb zu deinem Verein – und Eltern vertrauen dir ihre Kinder eher an.',
    ['Verantwortung für junge Menschen', 'Ein Internat ist mehr als ein Schlafplatz: Erzieher achten auf Schule, Ernährung und Heimweh. Vereine, die sich gut kümmern, gewinnen das Vertrauen der Eltern – und die besten Talente der Region.'],
  ],
  'Scouting-Netz international': [
    'Nach dem Bosman-Urteil ist der Markt für junge Spieler europaweit offen. Vereine bauen Netzwerke von Sichtern und Partnervereinen im Ausland auf, um Talente früh zu entdecken.',
    'In der Akademie kannst du nun ein internationales Scouting-Netz einrichten. Du findest mehr Talente – auch solche, um die andere noch nicht werben.',
    ['Konkurrenz um Talente', 'Auch große ausländische Vereine schicken ihre Scouts in die Nachbarländer. Wer ein gutes Netz hat, ist schneller – und bekommt Talente, bevor die Ablösen steigen.'],
  ],
  'Nachwuchs-Campus': [
    'Moderne Nachwuchszentren vereinen Plätze, Kabinen, Kraftraum, Reha und Schule an einem Ort. Die Wege sind kurz, die Trainingszeit wächst.',
    'In der Akademie kannst du einen Campus bauen. Er bringt mehr Trainingszeit und mehr Talente je Jahrgang.',
  ],
  'Ausbilder-Team (NLZ-Standard)': [
    'Mit der Pflicht zum Leistungszentrum kommen auch Anforderungen an das Personal: Fußballlehrer, Torwart-, Athletik- und Individualtrainer arbeiten nach einer gemeinsamen Spielidee.',
    'In der Akademie kannst du ein solches Team zusammenstellen. Es wirkt langsam, aber über Jahre: Deine Talente werden besser ausgebildet.',
  ],
  'Eliteschule des Fußballs': [
    'Ab 2006 verleiht der Fußballbund den Titel „Eliteschule des Fußballs“ an Schulen, die mit Leistungszentren zusammenarbeiten. Training wird in den Stundenplan integriert, Schule und Sport werden abgestimmt.',
    'In der Akademie kannst du nun eine Partnerschaft mit einer Eliteschule eingehen. Talente trainieren mehr, und Eltern sehen die Schulbildung gesichert.',
  ],
  'Athletik- und Analyse-Team': [
    'Auch im Nachwuchs halten Datenanalyse und Belastungssteuerung Einzug. GPS-Westen, Videoanalyse und individuelle Trainingspläne gehören in guten Leistungszentren zum Alltag.',
    'In der Akademie kannst du ein solches Team einrichten. Es bringt kleine, aber stetige Vorteile in der Entwicklung deiner Talente.',
  ],
  'Sportpsychologie': [
    'Druck, Rückschläge und Heimweh – junge Spieler müssen mit vielem umgehen. Sportpsychologen helfen ihnen, mental stark zu werden und Krisen zu überstehen.',
    'In der Akademie kannst du nun einen Psychologen einstellen. Er verbessert die Entwicklung deiner Talente und senkt das Risiko, dass sie an Druck zerbrechen.',
  ],
  // --- Unterschiede zu heute -------------------------------------------------------
  'Keine Gelbsperren': [
    'In den ersten Jahren nach Einführung der Karten zählte jede Verwarnung nur für das eine Spiel. Erst ab 1979/80 werden gesammelte Gelbe Karten in der 1. Liga mit einer Sperre bestraft.',
    'Heute ist ein Spieler nach der fünften Gelben Karte gesperrt. Planung und Rotation müssen das berücksichtigen.',
    ['Taktische Karten', 'Mit der Sperre beginnt das Rechnen: Spieler mit vier Verwarnungen halten sich zurück, Trainer schonen sie vor wichtigen Spielen. Manche lassen sich die fünfte Karte bewusst im richtigen Moment geben – ein Spiel im Spiel, das bis heute bleibt.'],
  ],
  'Kein Privatfernsehen': [
    'Bis 1984 gibt es in der Bundesrepublik nur die öffentlich-rechtlichen Programme. Fußball läuft in der Samstags-Sportsendung und im Sportmagazin des Zweiten, live nur bei Länderspielen und Europapokal-Höhepunkten.',
    'Mit dem Privatfernsehen beginnt der Wettbewerb um die Fußballrechte. Heute bieten Dutzende Sender und Streamingdienste um die Bilder.',
  ],
  'Kein Gipfelpokal': [
    'Ein Spiel zwischen Meister und Pokalsieger zum Saisonauftakt gibt es in der Bundesrepublik zunächst nicht. Ab 1987 wird es als Gipfelpokal eingeführt.',
    'Heute eröffnet der Gipfelpokal jede Saison – ein erster Titel und eine erste Standortbestimmung.',
    ['Ein Spiel mit Wert', 'Für die Vereine bringt das Duell zum Saisonstart eine zusätzliche Einnahme und einen frühen Titel. Für die Trainer ist es ein ernsthafter Test, ob die Neuzugänge schon eingespielt sind.'],
  ],
  'Fernsehgeld ist Nebensache': [
    'Bis 1988 zahlen die öffentlich-rechtlichen Sender der ganzen Liga nur wenige Millionen DM pro Saison. Das meiste Geld kommt von den Zuschauern im Stadion.',
    'Heute liegen die Medienerlöse der 1. Liga bei über einer Milliarde Euro pro Saison – das Fernsehen ist die größte Einnahmequelle.',
    ['Was das bedeutet', 'Solange das Fernsehen wenig zahlt, hängt das Budget an den Zuschauern. Ein volles Stadion ist wichtiger als jede Übertragung. Mit dem Privatfernsehen kehrt sich dieses Verhältnis innerhalb weniger Jahre um.'],
  ],
  'Nummern 1 bis 11': [
    'Rückennummern werden je Spiel nach Position vergeben: Die 1 trägt der Torwart, die 9 der Mittelstürmer. Namen stehen nicht auf dem Trikot.',
    'Heute hat jeder Spieler eine feste Nummer für die ganze Saison, darüber steht sein Name. Rückennummern sind zu einem Teil der Vermarktung geworden.',
    ['Ein Stück Tradition', 'Mit den festen Nummern verschwindet ein vertrautes Bild: Die 5 war der Libero, die 10 der Spielmacher. Dafür verkaufen sich Trikots mit Namen und Nummer der Lieblingsspieler bald millionenfach.'],
  ],
  'Größere 2. Liga': [
    'Die eingleisige 2. Liga hat 20 Vereine, nach der Einheit kurzzeitig sogar 24. Die Saison ist lang, englische Wochen sind häufig.',
    'Seit 1994/95 spielen 18 Vereine in der 2. Liga – so viele wie in der 1. Liga.',
    ['Eine lange Saison', 'Mit 20 oder mehr Vereinen bedeutet die 2. Liga bis zu 46 Spieltage. Die Kader werden stark belastet, Reisen und Kosten sind hoch. Die Verkleinerung auf 18 Vereine bringt mehr Ruhe in den Kalender.'],
  ],
  'Auftaktpokal': [
    'Vor der Saison spielen die besten Vereine der 1. Liga in einem kleinen Turnier den Auftaktpokal aus. Für die Teilnehmer ist es eine willkommene Generalprobe und eine Einnahmequelle.',
    'Später wird der Auftaktpokal wieder durch den Gipfelpokal zwischen Meister und Pokalsieger ersetzt.',
  ],
  'Vorbei: Auftaktpokal': [
    'Der Auftaktpokal ist Geschichte. Nach einer Pause wird wieder der Gipfelpokal zwischen Meister und Pokalsieger ausgetragen.',
    'Für die Vereine fällt ein Turnier in der Vorbereitung weg – und damit eine Gelegenheit, neue Spieler zu testen.',
  ],
  'Landesmeister-Pokal nur für Meister': [
    'In Europas wichtigstem Wettbewerb spielen nur die Landesmeister und der Titelverteidiger. Wer Zweiter wird, muss mit dem Europa-Pokal vorliebnehmen.',
    'Heute spielen aus der 1. Liga vier, manchmal fünf Vereine in der Meisterliga. Ein Platz unter den ersten vier ist für viele Vereine wichtiger als der Pokal.',
  ],
  'Pokal der Pokalsieger': [
    'Die nationalen Pokalsieger spielen einen eigenen Europapokal aus, den Pokal der Pokalsieger. Er ist neben dem Landesmeister-Pokal und dem Europa-Pokal einer von drei europäischen Wettbewerben.',
    'Heute gibt es den Pokal der Pokalsieger nicht mehr; die Pokalsieger spielen in der Kontinental-Liga.',
    ['Ein Wettbewerb mit Geschichte', 'Deutsche Vereine gewinnen den Pokal der Pokalsieger mehrfach, darunter Hamburg Blau 1977. Mit dem Ende des Wettbewerbs verliert der nationale Pokal etwas von seinem europäischen Glanz.'],
  ],
  'Sommerpokal im Sommer': [
    'Über den Sommerpokal können sich Vereine, die knapp die Europapokalplätze verpasst haben, im Sommer für den Europa-Pokal qualifizieren. Viele Vereine nehmen ihn ungern an, weil er die Vorbereitung stört.',
    'Heute gibt es den Sommerpokal nicht mehr. Die Europa-Trophäe ist der dritte europäische Wettbewerb.',
    ['Ein ungeliebter Wettbewerb', 'Viele Trainer sehen den Sommerpokal als Störung der Vorbereitung, manche Vereine verzichten ganz. Für kleinere Klubs ist er dagegen eine seltene Chance auf internationale Spiele.'],
  ],
  'Keine Torlinientechnik': [
    'Ob der Ball hinter der Linie war, entscheidet das Auge von Schiedsrichter und Linienrichter. Fehlentscheidungen gehören dazu – manche gehen in die Geschichte ein.',
    'Seit 2015/16 meldet die Torlinientechnik der 1. Liga ein Tor in unter einer Sekunde.',
    ['Berühmte Streitfälle', 'Das umstrittene Tor im WM-Finale 1966 oder das Phantomtor von 2013 – manche Fehlentscheidungen werden über Jahrzehnte diskutiert. Mit der Technik verschwinden diese Debatten aus der 1. Liga.'],
  ],
  'Kleine EM-Endrunde': [
    'Zur EM-Endrunde reisen nur 4 (1976), 8 (1980–1992) oder 16 Teams (1996–2012). Die Qualifikation ist schwer, viele gute Mannschaften bleiben draußen.',
    'Heute hat die EM-Endrunde 24 Teilnehmer, auch kleinere Länder haben eine Chance.',
    ['Mehr Spiele, mehr Belastung', 'Mit jeder Erweiterung wird das Turnier länger und die Pause für die Nationalspieler kürzer. Für die Vereine bedeutet das spätere Rückkehrer und müdere Leistungsträger zum Saisonstart.'],
  ],
  'Kein Videobeweis': [
    'Was der Schiedsrichter sieht, gilt. Fehlentscheidungen werden in der Sportsendung am Samstag diskutiert, nicht korrigiert.',
    'Seit 2017/18 prüft der Video-Assistent Tore, Elfmeter, Rote Karten und Verwechslungen.',
    ['Fehler gehören dazu', 'Ohne Video-Assistenten werden Fehlentscheidungen am Montag in der Zeitung diskutiert, korrigiert werden sie nie. Manche Abstiege und Meisterschaften hängen an einem einzigen falschen Pfiff.'],
  ],
  'Keine Karten für Trainer': [
    'Trainer, die sich am Spielfeldrand danebenbenehmen, werden ermahnt oder auf die Tribüne geschickt. Gelbe oder Rote Karten gibt es für sie nicht.',
    'Seit 2019/20 sehen auch Trainer Gelb und Rot. Mehrere Gelbe Karten führen zu einer Sperre.',
    ['Mehr Disziplin an der Linie', 'Die Karten für Trainer sollen die Coachingzonen beruhigen. Wer sich immer wieder beschwert, riskiert eine Sperre und muss das nächste Spiel von der Tribüne verfolgen.'],
  ],
  'Auswärtstorregel': [
    'Bei Gleichstand nach Hin- und Rückspiel kommt weiter, wer auswärts mehr Tore erzielt hat. Die Regel prägt die Taktik: Ein Auswärtstor ist Gold wert, zu Hause spielt man vorsichtig.',
    'Seit 2021/22 zählen Auswärtstore nicht mehr doppelt, bei Gleichstand folgt die Verlängerung.',
    ['Warum sie fällt', 'Die Regel wurde 1965 eingeführt, als Auswärtsspiele viel schwerer waren als heute. Weil der Heimvorteil im modernen Fußball kleiner geworden ist, schafft der Europaverband sie 2021 ab.'],
  ],
  'Kleinere Weltmeisterschaft': [
    'An der WM-Endrunde nehmen 16 (1978), 24 (1982–1994) oder 32 Teams (1998–2022) teil.',
    'Die WM 2026 spielt mit 48 Mannschaften – so viele wie nie zuvor.',
    ['Das Turnier wächst', 'Mit jeder Erweiterung bekommen mehr Kontinente mehr Startplätze. Afrika, Asien und Nord- und Mittelamerika profitieren am meisten. Die Qualität der Vorrunde wird dafür unterschiedlicher.'],
  ],
  // --- Epochen-Tipps -------------------------------------------------------------
  'Libero hinter der Abwehr': [
    'Der Libero ist der freie Mann hinter den Manndeckern. Er räumt hinten ab, wenn ein Gegner durchbricht, und schaltet sich ins Angriffsspiel ein, wenn sich eine Lücke bietet. Der Münchner Kapitän der frühen Siebziger hat die Rolle weltberühmt gemacht.',
    ['Wen du aufstellst', 'Setze deinen spielstärksten Verteidiger auf diese Position. Er braucht Übersicht, Passgenauigkeit und Zweikampfstärke. Ein guter Libero ist das Herz deiner Abwehr – und oft auch der Beginn deiner Angriffe.'],
  ],
  'Der Eintritt zahlt die Gehälter': [
    'In den Siebzigern kommt der Großteil der Einnahmen aus dem Kartenverkauf. Fernsehgeld ist ein Taschengeld, Sponsoren zahlen noch wenig. Ein volles Stadion entscheidet über das Budget.',
    ['Was du tun kannst', 'Achte auf vernünftige Eintrittspreise, sportlichen Erfolg und gute Stimmung. Jeder zusätzliche Zuschauer bringt direkt Geld in die Kasse. Ein Derby oder ein Spitzenspiel kann die Einnahmen einer ganzen Hinrunde ausmachen.'],
  ],
  'Kondition entscheidet': [
    'Anfang der Achtziger wird der Fußball athletischer. Mannschaften laufen mehr, Zweikämpfe werden härter. Ein österreichischer Trainer bringt in Hamburg das Pressing in die 1. Liga – und gewinnt damit Titel.',
    ['Was du tun kannst', 'Leg in der Vorbereitung Wert auf Ausdauer. Ein Trainingslager im Sommer zahlt sich bis in den Herbst aus. Achte auf die Frische deiner Spieler – müde Beine verlieren Zweikämpfe.'],
    ['Vorbereitung als Grundlage', 'Was im Sommer versäumt wird, lässt sich in der Saison kaum aufholen. Mannschaften mit guter Grundlagenausdauer halten das Tempo bis in die Schlussminuten.'],
  ],
  'Die Zuschauer bleiben weg': [
    'Mitte der Achtziger sinkt der Zuschauerschnitt der 1. Liga auf unter 20.000. Gewalt in den Kurven, alte Stadien und vorsichtiger Fußball schrecken Familien ab.',
    ['Was du tun kannst', 'Kümmere dich um Stimmung und Sicherheit. Ein Ordnungsdienst, ein Fanprojekt und ein ansprechendes Umfeld können helfen. Erfolg auf dem Platz bleibt das beste Mittel gegen leere Ränge.'],
    ['Familien zurückholen', 'Familienblöcke, Kinderpreise und ein sicheres Umfeld helfen, neue Zuschauer zu gewinnen. Wer jetzt investiert, profitiert, wenn die Begeisterung zurückkehrt.'],
  ],
  'Der Stab wächst': [
    'Co-Trainer, Masseur und Scout werden in den Profivereinen zur Regel. Der Trainer ist nicht mehr allein für alles zuständig.',
    ['Was du tun kannst', 'Besetze die wichtigsten Stellen mit guten Leuten. Ein starker Co-Trainer verbessert das Training, ein guter Physiotherapeut verkürzt Verletzungen, ein Scout findet Talente. Jede Stelle kostet Geld – wähle die, die dir am meisten bringen.'],
  ],
  'Fernsehgeld wird ernst': [
    'Mit dem Privatfernsehen steigen ab 1988 die Rechtekosten sprunghaft. Die 1. Liga wird zur Show, das Fernsehgeld zu einer festen Größe im Etat.',
    ['Was du tun kannst', 'Plane die Fernseheinnahmen ein, aber verlass dich nicht allein darauf. Sie wachsen Jahr für Jahr – und können auch einbrechen, wenn ein Sender in Schwierigkeiten gerät.'],
  ],
  'Hallenfinale im Winter': [
    'Die Hallentour mit Endrunde füllt die Winterpause. Die Profis spielen mit, das Fernsehen überträgt, die Hallen sind voll.',
    ['Was du tun kannst', 'Hallenturniere bringen Antrittsgeld und Ansehen. Aber sie bergen ein Verletzungsrisiko für deine Stammkräfte. Schick lieber junge Spieler, wenn dir die Rückrunde wichtiger ist.'],
  ],
  'Der Torwart muss mitspielen': [
    'Seit 1992 darf der Torwart einen absichtlichen Rückpass mit dem Fuß nicht mehr in die Hand nehmen. Torhüter müssen kicken können.',
    ['Was du tun kannst', 'Ein Torwart mit sicherem Fuß wird wertvoller. Achte bei Neuverpflichtungen nicht nur auf Reflexe, sondern auch auf das Spiel mit dem Ball. Zeitspiel über den Keeper ist vorbei.'],
    ['Ein neuer Typ Torhüter', 'Bald gibt es Torhüter, die fast wie ein elfter Feldspieler mitspielen und das Aufbauspiel eröffnen. In den Neunzigern ist das noch die Ausnahme, viele Keeper dreschen den Ball einfach weit nach vorn. Wer früh einen mitspielenden Torwart hat, verschafft seiner Mannschaft einen Vorteil.'],
  ],
  'Die Meisterliga lockt': [
    'Aus dem Landesmeister-Pokal wird eine Liga mit Gruppenphase und deutlich höheren Prämien. Die Teilnahme wird zur Goldgrube.',
    ['Was du tun kannst', 'Die Meisterschaft ist jetzt auch finanziell ein Sprung. Wer regelmäßig in der Meisterliga spielt, kann sich bessere Spieler leisten. Der Abstand zu den anderen Wettbewerben wächst.'],
    ['Eine neue Rangordnung', 'Mit der Gruppenphase wird die Meisterliga zum Maßstab für Europas Spitze. Wer sich mehrere Jahre hintereinander qualifiziert, baut einen finanziellen Vorsprung auf, den die Konkurrenz in der eigenen Liga kaum aufholen kann. Ein Platz an der Spitze wird damit wertvoller als je zuvor.'],
  ],
  'Auslaufende Verträge = ablösefrei': [
    'Seit dem Bosman-Urteil darf ein Spieler nach Vertragsende ohne Ablöse wechseln. Für Vereine, die von Transfererlösen leben, ist das eine große Herausforderung.',
    ['Was du tun kannst', 'Verlängere wichtige Spieler mindestens ein Jahr vor Ablauf. Oder verkaufe sie, solange sie noch Geld bringen. Und halte selbst Ausschau nach guten Spielern mit auslaufendem Vertrag.'],
  ],
  'Siege zählen dreifach': [
    'Ein Sieg bringt jetzt drei Punkte, ein Remis weiter nur einen. Die Rechnung hat sich geändert.',
    ['Was du tun kannst', 'Mut wird belohnt. In engen Spielen lohnt es sich, auf Sieg zu spielen, statt den Punkt zu verwalten. Eine offensive Taktik kann sich auszahlen – auch auswärts.'],
  ],
  'Das Stadion als Geldquelle': [
    'Rund um die WM 2006 entstehen moderne Arenen mit Logen und Business-Seats. Ein Zuschauer bringt heute ein Vielfaches dessen, was er früher brachte.',
    ['Was du tun kannst', 'Investiere in Logen, Sitzplätze und Hospitality. Verkaufe die Namensrechte an deinem Stadion. Eine moderne Arena ist eine der wichtigsten Einnahmequellen.'],
  ],
  'Finanzielles Fairplay': [
    'Der Europaverband prüft, ob Vereine nicht mehr ausgeben, als sie einnehmen. Wer dauerhaft Verluste macht, riskiert Auflagen und im schlimmsten Fall den Ausschluss aus dem Europapokal.',
    ['Was du tun kannst', 'Halte deine Bilanz ausgeglichen. Investitionen in Stadion und Jugend zählen nicht gegen dich. Wer im Europapokal spielen will, muss seine Finanzen im Griff haben.'],
  ],
  'Gegenpressing': [
    'Ballverlust heißt sofort angreifen: Dortmund und später viele andere Vereine spielen mit extremer Laufintensität. Der Gegner soll keine Zeit haben, einen Angriff aufzubauen.',
    ['Was du tun kannst', 'Hohes Pressing braucht frische, laufstarke Spieler. Rotiere und achte auf die Belastung – sonst gehen deiner Mannschaft in der Schlussphase die Kräfte aus.'],
    ['Ein Konzept setzt sich durch', 'Die Idee ist nicht neu, doch selten wurde sie so konsequent umgesetzt. Bald übernehmen Vereine in ganz Europa das Prinzip, und deutsche Trainer werden im Ausland gefragt. Gute Fitness und eine klare Abstimmung im Team sind die Voraussetzung.'],
  ],
  'Scouting mit Daten': [
    'Videoanalyse und Leistungsdaten ergänzen den Blick des Scouts. Spieler aus aller Welt lassen sich am Bildschirm vorab sichten.',
    ['Was du tun kannst', 'Beobachte Spieler länger, bevor du kaufst. Die Einschätzung wird mit der Zeit genauer. Gute Scouts und ein gutes Netzwerk sind Gold wert.'],
    ['Der Blick bleibt wichtig', 'Zahlen zeigen, was ein Spieler tut, aber nicht immer, warum. Charakter, Mentalität und Anpassungsfähigkeit erkennt ein erfahrener Scout im Stadion besser als jede Statistik. Die besten Vereine verbinden beides.'],
  ],
  'Fünf Auswechslungen': [
    'Seit 2020 darf jede Mannschaft fünfmal wechseln. Die Bank wird zur zweiten Elf.',
    ['Was du tun kannst', 'Kadertiefe ist so wichtig wie nie. Ein breiter Kader mit guten Ergänzungsspielern kann Spiele in der Schlussphase entscheiden.'],
    ['Neue Rollen', 'Spezialisten für die Schlussphase, flexible Allrounder und junge Spieler bekommen mehr Einsatzminuten. Wer seine Bank gut besetzt, kann ein Spiel in der letzten halben Stunde drehen.'],
  ],
  'Der Verein als Marke': [
    'Soziale Medien und Auslandsreisen machen Vereine weltweit bekannt. Die Marke wird zu einem wichtigen Wert.',
    ['Was du tun kannst', 'Investiere in Marketing und internationale Vermarktung. Eine starke Marke steigert Sponsoring und Fanartikel-Umsatz.'],
    ['Mehr als nur Fußball', 'Musik, Mode, Videospiele: Vereine arbeiten mit Partnern aus anderen Branchen zusammen, um neue Zielgruppen zu erreichen. Eine starke Marke bindet Fans auch in schlechten sportlichen Zeiten.'],
  ],
  'Die weltweite Bühne': [
    'Spielwelt-Ausblick: Streaming-Dienste und Auslandsmärkte verteilen das Mediengeld neu. Die bekanntesten Vereine verdienen am meisten.',
    ['Was du tun kannst', 'Marke und Ansehen bestimmen deine Einnahmen stärker denn je. Erfolg über Jahre zahlt sich aus.'],
    ['Fans in aller Welt', 'Viele Anhänger eines Vereins waren noch nie im Stadion. Sie verfolgen die Spiele im Netz und kaufen Trikots online. Für die Vereine werden diese Fans immer wichtiger.'],
    ['Gewinner und Verlierer', 'Vereine mit großen Namen und Stars ziehen das Interesse in Übersee auf sich. Kleinere Vereine aus derselben Liga bekommen davon nur wenig ab. Wer international wachsen will, braucht Erfolg im Europapokal und eine klare Geschichte, die sich erzählen lässt.'],
  ],
  'Kadertiefe gewinnt': [
    'Der Terminkalender bleibt voll, die Belastung hoch. Liga, Pokal, Europapokal und Länderspiele lassen kaum Pausen.',
    ['Was du tun kannst', 'Ein breiter, ausgeglichener Kader trägt dich durch die Saison. Rotiere klug und halte deine Leistungsträger frisch.'],
    ['Verletzungen vorbeugen', 'Die Belastung steigt, und mit ihr das Verletzungsrisiko. Ein gutes medizinisches Team und eine kluge Belastungssteuerung sind so wichtig wie neue Spieler.'],
    ['Rotation mit Plan', 'Rotation heißt nicht, wahllos zu wechseln. Feste Gruppen von Spielern, die sich verstehen, und klare Rollen helfen, auch mit wechselnder Aufstellung stabil zu bleiben. Junge Spieler aus der eigenen Akademie können dabei wertvolle Minuten sammeln.'],
  ],
  'Gehälter unter Aufsicht': [
    'Spielwelt-Ausblick: Lizenzauflagen begrenzen den Anteil der Gehälter am Umsatz. Wer zu viel zahlt, riskiert Strafen.',
    ['Was du tun kannst', 'Achte auf das Verhältnis von Gehältern zu Einnahmen. Investitionen in Infrastruktur und Nachwuchs können sich mehr lohnen als ein weiterer teurer Star.'],
    ['Planung über Jahre', 'Lange Verträge mit hohen Gehältern binden den Verein über Jahre. Wer bei Neuverpflichtungen mit Leistungsprämien statt festen Summen arbeitet, bleibt flexibler.'],
    ['Die Folgen für den Markt', 'Wenn die Gehälter gedeckelt sind, werden Ablösen und Prämien wichtiger. Vereine mit hohen Einnahmen behalten ihren Vorteil, doch wer mit wenig Geld klug wirtschaftet, kann den Abstand verringern.'],
  ],
  // --- Regeländerungen der Chronik (data/timeline.ts) ohne eigenen Saisontext ------------------
  'Einheitliche Wechselfenster': [
    'Bis dahin konnten Vereine in vielen Ländern fast das ganze Jahr über Spieler kaufen und verkaufen. Die Europäische Kommission sah darin, zusammen mit den hohen Ablösen für Spieler ohne Vertrag, einen Verstoß gegen die Freizügigkeit der Arbeitnehmer. Der Kompromiss: feste Fenster, dafür bleibt das Transfersystem im Kern bestehen.',
    'Für dich heißt das: Planung wird wichtiger. Wer im Sommer den Kader nicht vollständig hat, muss bis zum Winter warten. Und wer eigene Talente ausbildet, verdient mit, wenn sie später für viel Geld weiterziehen.',
  ],
  'Freistoßspray': [
    'Erfunden wurde der Schaum in Südamerika, wo ihn die Schiedsrichter schon einige Jahre benutzten. Er besteht vor allem aus Wasser und Treibgas und verschwindet nach etwa einer Minute spurlos. Mit dem Spray endet ein altes Ärgernis: die Mauer, die Schritt für Schritt nach vorn schleicht.',
    'Im Spiel bekommen deine Freistoßschützen damit etwas bessere Chancen. Ein Spezialist für ruhende Bälle ist von nun an noch ein wenig mehr wert.',
  ],
  'Regelreform: keine Dreifachbestrafung mehr': [
    'Jahrelang wurde ein Foul im Strafraum dreifach bestraft: Elfmeter, Platzverweis und Sperre. Viele hielten das für überzogen, weil ein ehrlicher Zweikampf ein Spiel praktisch entschied. Nun unterscheidet die Regel: Wer den Ball spielen wollte, sieht Gelb, wer hält, zieht oder gar nicht zum Ball geht, weiterhin Rot.',
    'Für deine Verteidiger heißt das: weniger Platzverweise und weniger Sperren nach Strafraumszenen. Der Anstoß nach hinten wirkt klein, verändert aber den Spielbeginn – kein Stürmer muss mehr allein im Mittelkreis stehen.',
  ],
  'Kopfverletzungs-Wechsel wird Pflicht': [
    'Über Jahre stieg das Wissen über die Spätfolgen von Kopfverletzungen. Ärzte warnten davor, benommene Spieler weiterspielen zu lassen, nur weil das Wechselkontingent erschöpft war. Nach mehreren Testjahren mit zusätzlichen Wechseln wird der Schutz der Spieler zur Pflicht.',
    'Im Spiel verlierst du nach einem Zusammenprall keinen deiner regulären Wechsel mehr. Ein breiter Kader zahlt sich trotzdem aus, denn der verletzte Spieler fehlt meist auch in den folgenden Partien.',
  ],
  'Blaue Karte: Zeitstrafe': [
    'Im Handball und im Eishockey sind Zeitstrafen seit Jahrzehnten üblich, im Fußball galten sie lange als Fremdkörper. Den Ausschlag geben die Erfahrungen aus dem Amateurbereich: Seit es dort zehn Minuten Pause für Meckern gibt, reden die Spieler deutlich weniger auf den Schiedsrichter ein.',
    'Für dich als Trainer wird Disziplin wichtiger: Zehn Minuten in Unterzahl können ein enges Spiel kippen. Hitzköpfe im Kader sind ein größeres Risiko als früher, ruhige Führungsspieler mehr wert.',
  ],
  'Einkick statt Einwurf': [
    'Der Einwurf ist eine der ältesten Regeln des Spiels und galt lange als unantastbar. In den Jugendligen zeigte sich aber, dass der Einkick das Spiel schneller macht und weniger Unterbrechungen bringt. Nach einigen Testjahren übernehmen die Regelhüter die Neuerung für alle.',
    'Mannschaften mit guten Flankengebern und kopfballstarken Stürmern profitieren am meisten. Ein Spieler mit präzisem Schuss aus dem Halbfeld wird für dich wertvoller.',
  ],
};

/** Familien von Karten, deren Titel je Jahr wechseln (erster Treffer gewinnt; geprüft wird „Titel Kartentext“). */
export const CARD_PATTERNS: [RegExp, BodyPara[]][] = [
  // --- Trainingslager-Ziele ------------------------------------------------------
  [/^Nicht buchbar/, [
    'Reisebeschränkungen wegen der Pandemie machen Fernreisen unmöglich oder unberechenbar. Viele Vereine bleiben im Winter zu Hause oder weichen auf Ziele in Europa aus.',
    'Unter Trainingslager sind die betroffenen Ziele in dieser Saison gesperrt. Plane die Vorbereitung mit Alternativen in der Nähe.',
  ]],
  [/^Wieder buchbar/, [
    'Die Reisebeschränkungen sind aufgehoben, die Vereine fliegen wieder in die Ferne. Die Trainingsbedingungen im Süden und die Kontakte zu Sponsoren locken wie vor der Pandemie.',
    'Unter Trainingslager stehen die Ziele wieder zur Auswahl. Prüfe, ob sich die lange Reise für deinen Kader lohnt.',
  ]],
  [/Trainingslager-Ziele buchbar/, [
    'Ein Trainingslager ist mehr als eine Reise: Es schweißt die Mannschaft zusammen, bringt neue Spieler in die Gruppe und legt die Grundlage für die Saison. Je nach Epoche stehen andere Ziele offen.',
    ['Wohin mit der Mannschaft?', 'In den Siebzigern geht es in Sportschulen, an die Nord- und Ostsee, in Mittelgebirge und Alpen. Der Süden kommt mit den Jahren dazu, Fernreisen erst viel später. Wähle Ziel, Unterkunft und Schwerpunkt passend zu Kader und Kasse.'],
  ]],
  [/Nord- und Ostsee|Norderney|Sylt/, [
    'Ein Klassiker der Siebziger: Läufe am Strand, Sand in den Schuhen und frische Seeluft. Die Inseln bieten Ruhe und wenig Ablenkung.',
    'An der Küste liegt der Schwerpunkt auf Kondition. Die Plätze sind nicht immer die besten, dafür ist die Reise kurz und günstig.',
  ]],
  [/Tegernsee/, [
    'Bayerische Seen, Berge und gute Hotels: Der Tegernsee ist ein beliebtes Ziel für die Sommervorbereitung. Die Plätze sind gepflegt, die Wege kurz.',
    'Ein Ziel für Vereine, die ohne lange Reise in Ruhe arbeiten wollen.',
  ]],
  [/Alpen|Tirol|Zillertal|Salzburger|Kärnten|Steiermark|Südtirol/, [
    'Die Alpen sind das klassische Ziel für die Sommervorbereitung. Höhenluft, kühle Temperaturen und gute Hotels bieten ideale Bedingungen. Viele Orte haben sich auf Fußballmannschaften spezialisiert.',
    'Hier kannst du Kondition und Teamgeist zugleich stärken. Testspiele gegen örtliche Vereine locken Urlauber und bringen kleine Einnahmen.',
    'Viele Gemeinden werben aktiv um Profimannschaften, weil ein bekannter Verein Urlauber anzieht. Fans reisen hinterher und verbinden Urlaub mit Trainingsbesuch.',
  ]],
  [/Höhentraining|Engadin|Saas-Fee|St\. Moritz/, [
    'Trainieren in der Höhe regt die Bildung roter Blutkörperchen an und verbessert die Ausdauer. Im Engadin und im Wallis finden Mannschaften gute Plätze auf über 1.800 Metern.',
    'Höhentraining wirkt am besten in der Sommervorbereitung. Es ist teuer, bringt aber spürbar mehr Kondition für die ersten Monate der Saison.',
  ]],
  [/Kanarische|Gran Canaria|Teneriffa/, [
    'Im Winter herrschen auf den Kanaren angenehme Temperaturen. Die Inseln werden zu einem der ersten Ziele für Wintertrainingslager im Süden.',
    'Wer im Januar auf Rasen statt auf gefrorenen Plätzen trainieren will, ist hier richtig. Die Reise kostet mehr, bringt aber eine bessere Vorbereitung auf die Rückrunde.',
  ]],
  [/Andalusien|Marbella|Jerez/, [
    'Die Costa del Sol bietet milde Winter, gute Hotels und gepflegte Plätze. Andalusien wird in den Achtzigern zu einem beliebten Ziel.',
    'Gegner für Testspiele aus ganz Europa trainieren in der Nähe – eine gute Gelegenheit für Vergleiche.',
    'Die Anreise ist kurz, die Sonne zuverlässig, und am Abend bleibt Zeit für einen Spaziergang am Meer. Die Spieler kommen erholt und mit guter Stimmung zurück, was in der Rückrunde den Unterschied machen kann.',
  ]],
  [/Mallorca|Palma/, [
    'Die Baleareninsel ist nicht nur bei Urlaubern beliebt. Im Winter finden Fußballmannschaften ruhige Hotels und gute Plätze.',
    'Die Reise ist kurz, die Kosten moderat. Ein solides Ziel für die Wintervorbereitung.',
    'Im Inselinneren liegen ruhige Fincas und Sportanlagen abseits des Trubels. Testspiele gegen spanische Vereine aus den unteren Ligen lassen sich leicht organisieren.',
  ]],
  [/Emirate|Dubai|Abu Dhabi/, [
    'Die Vereinigten Arabischen Emirate bieten im Winter Sonne, perfekte Plätze und Luxushotels. Zunächst können sich nur die größten Vereine die Reise leisten.',
    'Mit den Jahren sinken die Hürden, und immer mehr Vereine fliegen an den Golf. Kontakte zu Sponsoren aus der Region sind ein Nebeneffekt.',
    'Die Hitze bleibt im Winter mild, die Tage sind lang. Wer früh bucht, bekommt die besten Plätze – im Januar trainieren hier oft mehrere Vereine aus ganz Europa gleichzeitig.',
  ]],
  [/La Manga|Algarve/, [
    'Südspanien und die Algarve in Portugal werden in den späten Achtzigern zu beliebten Wintertrainingszielen. Große Sportanlagen mit mehreren Plätzen bieten ideale Bedingungen.',
    'Viele Vereine aus Nordeuropa trainieren hier gleichzeitig. Testspiele gegen ungewohnte Gegner sind leicht zu organisieren.',
    'Golfplätze, Hotels und Fußballplätze liegen dicht beieinander. Das Wetter ist im Januar mild, aber nicht immer zuverlässig – ein kühler Regentag gehört dazu.',
  ]],
  [/Malta|Zypern/, [
    'Malta und Zypern bieten im Winter mildes Klima und günstige Preise. Die Inseln werden Mitte der Neunziger zu einer Alternative zu Spanien.',
    'Die Plätze sind ordentlich, die Ablenkung gering. Ein Ziel für Vereine, die auf ihr Geld achten müssen.',
  ]],
  [/Türk|Belek|Antalya/, [
    'Die türkische Riviera wird zum beliebtesten Wintertrainingsziel. Große Hotelanlagen bauen eigene Fußballplätze, die Preise sind günstig.',
    'Hier trainieren im Januar dutzende Vereine aus ganz Europa. Testspiele sind leicht zu finden, die Bedingungen gut.',
  ]],
  [/Florida|Orlando|Bradenton/, [
    'Florida lockt mit Sonne, Sportanlagen auf höchstem Niveau und dem amerikanischen Markt. Die Reise ist lang und teuer.',
    'Für große Vereine verbindet das Trainingslager Vorbereitung und Vermarktung. Für kleinere ist es oft zu kostspielig.',
    'Die Sportanlagen sind erstklassig, die Hotels komfortabel. Mit wachsendem Ansehen wird das Ziel auch für mittelgroße Vereine erreichbar.',
  ]],
  [/Katar|Doha/, [
    'Die Sportakademie in Doha bietet perfekte Plätze, modernste Medizin und angenehmes Wetter im Winter. Spitzenvereine nutzen sie seit 2011.',
    'Die Reisen sind umstritten, weil Menschenrechtsorganisationen die Lage im Land kritisieren. Sponsoren aus der Region sehen sie gern.',
  ]],
  [/Südafrika|USA-Sommertour|Kapstadt|New York/, [
    'Fernreisen werden zum Teil der Vermarktung: Große Vereine fliegen im Sommer nach Amerika oder im Winter nach Südafrika, spielen vor neuen Fans und treffen Sponsoren.',
    'Die Reisen bringen Geld und Aufmerksamkeit, aber auch Jetlag und lange Flüge. Wäge ab, was deiner Mannschaft wichtiger ist.',
    'Nur große Vereine mit hohem Ansehen werden eingeladen. Wer die Reise macht, kann mit Antrittsgeld, neuen Sponsoren und Fans in Übersee rechnen.',
  ]],
  [/Asien|China|Japan|Singapur/, [
    'Asien ist der Wachstumsmarkt des Fußballs. Sommertouren nach China, Japan oder Singapur bringen Millionen Fans und hohe Einnahmen.',
    'Zeitverschiebung und schwüle Hitze machen die Reise zur Belastung. Für die größten Vereine überwiegen die Vorteile.',
    'Wer die Reise macht, sollte Erholung und Belastung genau planen. Die ersten Saisonspiele nach einer Asienreise sind für viele Mannschaften ein Härtetest.',
  ]],
  // --- Lizenzauflagen und Ausbaustufen des Vereinsgeländes -----------------------------
  // --- Vereinsviertel (eigene Grundstücke, data/groundsCatalog.ts Kategorie „viertel“) -----------
  [/Busparkplatz|Busterminal/, [
    'Seit den späten Siebzigern reisen immer mehr Anhänger in gecharterten Bussen zu den Auswärtsspielen. Wo die Busse halten, gibt es oft Streit: In engen Wohnstraßen parken Dutzende Reisebusse, Gästefans laufen quer durch das Viertel zum Stadion.',
    'Ein eigener Busparkplatz mit kurzem, abgetrenntem Weg zum Gästeblock entspannt die Lage. Die Polizei hat es leichter, die Nachbarn beschweren sich weniger, und die Gästefans kommen lieber wieder. Später entstehen Terminals mit Schleusen, in denen Ordner die Anreisenden schon beim Aussteigen in Empfang nehmen.',
  ]],
  [/Bolzplatz|Soccer-Court/, [
    'Auf dem Bolzplatz hinter dem Stadion haben viele Profis angefangen: ohne Trainer, ohne Schiedsrichter, mit Jacken als Torpfosten. Wenn der Verein so einen Platz für die Kinder aus dem Viertel baut und pflegt, ist das mehr als eine nette Geste.',
    'Aus dem Sandplatz wird mit den Jahren ein Kunstrasen mit Flutlicht, später ein eingezäunter Soccer-Court mit Streetball-Korb. Die Nachbarschaft dankt es dem Verein mit Zuneigung, und mancher Jugendtrainer entdeckt dort ein Talent, das sonst nie zu einem Probetraining gekommen wäre.',
  ]],
  [/Vereinshotel/, [
    'Ab den Neunzigern denken Vereine über das Stadion hinaus. Ein eigenes Hotel direkt am Gelände bringt Übernachtungsgäste an Spieltagen, Tagungen unter der Woche und Gästemannschaften, die nicht mehr in die Stadt ausweichen müssen.',
    'Das Hotel trägt die Farben des Vereins und bringt das ganze Jahr Einnahmen. Mit einem Tagungsbereich kommen Firmen dazu, die ihre Feiern gern mit einer Stadionführung verbinden. Ein Selbstläufer ist es aber nicht: Zimmer, Personal und Küche kosten auch dann Geld, wenn die Mannschaft schlecht spielt.',
  ]],
  [/Geschäftshaus|Bürohaus/, [
    'Grundstücke am Stadion sind wertvoll. Statt sie brachliegen zu lassen, bauen Vereine Geschäftshäuser und vermieten Läden, Praxen und Büros. Die Miete kommt jeden Monat, ganz gleich, ob die Mannschaft gewinnt oder verliert.',
    'Später ziehen Sponsoren selbst ein: Eine Partneretage im Bürohaus macht aus dem Geldgeber einen Nachbarn. Das stärkt die Bindung und macht Verlängerungen leichter. Wie jedes Mietshaus rechnet sich ein Geschäftshaus aber erst über viele Jahre.',
  ]],
  [/Veranstaltungshalle|Mehrzweckhalle/, [
    'Ein Stadion steht die meiste Zeit leer. Eine Halle daneben füllt die Woche: Konzerte, Messen, Basketball und Handball, im Winter Hallenturniere. Ab dem Jahr 2000 bauen immer mehr Vereine solche Mehrzweckhallen auf ihr Gelände.',
    'Die Halle bringt Einnahmen an spielfreien Tagen und macht den Namen des Vereins auch bei Menschen bekannt, die nie ins Stadion gehen. Laut ist sie allerdings: Nachbarn, die schon das Stadion ertragen, freuen sich nicht über Konzerte bis in die Nacht.',
  ]],
  [/Solarpark|Solarfeld/, [
    'Mit dem Gesetz zur Förderung erneuerbarer Energien lohnt sich Strom vom eigenen Dach und vom eigenen Feld. Vereine bedecken Brachflächen und Parkplätze mit Solarmodulen und verkaufen den Strom, den das Stadion nicht selbst braucht.',
    'Ein Solarpark ist leise, braucht kaum Personal und bringt Jahr für Jahr ein verlässliches Zubrot. Mit einem Speicher läuft das Flutlicht am Abend mit dem Strom vom Nachmittag. Die Fans und die Stadt sehen gern, dass der Verein mit der Zeit geht.',
  ]],
  [/Mobilitätsstation/, [
    'In den Zwanzigerjahren kommen die Fans nicht mehr nur mit Auto, Bus und Bahn. Leihräder, Elektroroller und Ladesäulen für Elektroautos brauchen ihren Platz. Eine Mobilitätsstation bündelt alles an einer Stelle zwischen Haltestelle und Stadion.',
    'Wer bequem und ohne Stau anreist, kommt öfter. Die Station verkürzt die Wege nach dem Abpfiff, entlastet die Straßen im Viertel und passt zu einem Verein, der auf seinen Ruf in der Stadt achtet.',
  ]],
  [/^Lizenz:/, [
    'Die Lizenzierungsordnung schreibt Mindeststandards für Stadien vor. Wer sie nicht erfüllt, zahlt jede Saison eine Geldstrafe – und riskiert im schlimmsten Fall die Lizenz.',
    'Prüfe unter Vereinsgelände, ob deine Anlagen den Anforderungen entsprechen. Eine rechtzeitige Investition ist meist günstiger als die Strafe.',
  ]],
  [/Ordnungsdienst/, [
    'Sicherheit im Stadion ist eine Aufgabe, die mit den Jahren wächst. Aus freiwilligen Helfern werden professionelle Ordner, später Sicherheitsfirmen mit Videoüberwachung und Einlasskontrollen.',
    'Ein besserer Ordnungsdienst senkt Ausschreitungen und Strafen. Zu strenge Kontrollen können aber die eigene Kurve verärgern – finde das richtige Maß.',
    ['Sicherheit wird Pflicht', 'Nach Heysel und anderen Katastrophen werden die Anforderungen an Ordnungsdienste in ganz Europa verschärft. Ein professioneller Dienst schützt Zuschauer und bewahrt den Verein vor Strafen.'],
  ]],
  [/Fanprojekt/, [
    'Sozialarbeiter begleiten die Fanszene, organisieren Fahrten und vermitteln bei Konflikten. Die ersten Fanprojekte entstehen Anfang der Achtziger, später werden sie von Stadt, Land und Fußballbund mitfinanziert.',
    'Ein Fanprojekt wirkt nicht sofort, sondern nach etwa einem Jahr. Es senkt das Risiko von Ausschreitungen und verbessert die Beziehung zu den Fans.',
  ]],
  [/Presse|Medienzentrum|TV-Compound/, [
    'Je größer das Interesse der Medien, desto wichtiger wird eine gute Infrastruktur für Journalisten. Pressezentren, Übertragungsplätze für Fernsehwagen und später ganze Medienzentren entstehen.',
    'Eine bessere Ausstattung für Presse und Fernsehen stärkt die Marke deines Vereins.',
    'Gute Arbeitsbedingungen für Journalisten sorgen für mehr und bessere Berichte. Sponsoren schätzen Vereine, die oft und positiv in den Medien vorkommen.',
  ]],
  [/Flutlicht/, [
    'Abendspiele und Fernsehübertragungen brauchen gutes Licht. Mit jeder Generation der Technik steigen die Anforderungen: von einfachen Masten über fernsehtaugliches Licht bis zu LED-Anlagen.',
    'Helleres Flutlicht lockt mehr Zuschauer zu Abendspielen und ist oft Voraussetzung für Fernsehübertragungen und die Lizenz.',
    'Ohne ausreichendes Licht verweigern Sender und Verbände die Übertragung oder die Lizenz. Moderne LED-Anlagen sparen dazu Strom und lassen sich für Lichtshows nutzen.',
  ]],
  [/Vereinsheim/, [
    'Das Vereinsheim ist der Treffpunkt für Mitglieder, Fans und Sponsoren. Moderne Clubrestaurants und Eventräume bringen Einnahmen auch an spielfreien Tagen.',
    'Ein gutes Vereinsheim verbessert die Stimmung bei den Fans und bringt Geld in die Kasse.',
  ]],
  [/Megastore/, [
    'Aus dem kleinen Fanshop am Stadion wird ein großer Laden – erst als Filiale in der Innenstadt, später als Erlebnis-Megastore. Trikots, Schals und Andenken verkaufen sich das ganze Jahr.',
    'Der Umsatz hängt an der Marke deines Vereins und an der Konjunktur. In schlechten Zeiten leidet auch der Fanartikelverkauf.',
  ]],
  [/ÖPNV|Kombiticket|Stadion-Bahnhof/, [
    'Eine gute Anbindung an Bus und Bahn bringt mehr Fans ins Stadion. Kombitickets, bei denen die Eintrittskarte als Fahrschein gilt, werden in den Neunzigern eingeführt, später bekommen manche Stadien eigene Bahnhöfe.',
    'Eine bessere Anbindung erhöht die Zuschauerzahlen, vor allem bei Abendspielen und für Fans aus dem Umland.',
  ]],
  [/Parkpl|Parkhaus/, [
    'Viele Fans kommen mit dem Auto. Große Parkplätze und Parkhäuser mit Leitsystem verhindern Chaos auf den Straßen.',
    'Mehr Parkplätze bedeuten bequemere Anreise und mehr Zuschauer.',
  ]],
  [/Hospitality/, [
    'Logen und Business-Seats sind in modernen Arenen eine der wichtigsten Einnahmequellen. Unternehmen buchen Plätze für Kunden und Mitarbeiter.',
    'Premium-Hospitality bringt zahlungskräftige Gäste und stärkt die Marke deines Vereins.',
    ['Kunden statt Fans?', 'Manche Fans sehen die Logen kritisch, weil sie das Stadion zu einem Geschäftsort machen. Für die Vereine sind die Einnahmen aber zu wichtig, um darauf zu verzichten.'],
  ]],
  [/Stadionführung/, [
    'Fans wollen hinter die Kulissen schauen: in die Kabinen, durch den Spielertunnel, auf die Pressebank. Stadionführungen werden zum beliebten Ausflug.',
    'Sie bringen Einnahmen auch ohne Spiel und stärken die Bindung an den Verein.',
  ]],
  [/Fanräume|Fanhaus|Choreo/, [
    'Ultragruppen brauchen Platz, um ihre Choreografien vorzubereiten. Vereine stellen Fanhäuser und Lagerräume zur Verfügung.',
    'Wer mit seinen Fans zusammenarbeitet, bekommt bessere Stimmung und weniger Ärger.',
  ]],
  [/Onlineshop|Versand/, [
    'Fanartikel werden zunehmend im Internet verkauft – erst national, dann weltweit. Ein guter Onlineshop erreicht Fans, die nie ins Stadion kommen.',
    'Er bringt Einnahmen das ganze Jahr und stärkt die Marke international.',
  ]],
  [/Fan-Zone|Public Viewing/, [
    'Nach dem Vorbild der WM 2006 entstehen Fan-Zonen vor den Stadien: Großbildleinwände, Bühnen, Imbissstände. Wer keine Karte hat, feiert trotzdem mit.',
    'Eine Fan-Zone bringt mehr Umsatz am Spieltag und verbessert die Stimmung.',
  ]],
  [/Museum/, [
    'Vereine erzählen ihre Geschichte in eigenen Museen: Pokale, Trikots, Fotos und Filme. Moderne Erlebnismuseen sind interaktiv und ziehen auch Nicht-Fans an.',
    'Ein Museum bringt Einnahmen, stärkt die Marke und verbessert die Stimmung bei den Fans.',
  ]],
  // --- Währungen anderer Länder ----------------------------------------------------
  [/^Gerechnet wird in/, [
    'Im Spiel erscheinen alle Preise, Gehälter und Ablösen in der Währung deines Landes und ihrer Zeit, mit den Wechselkursen des jeweiligen Jahres.',
    'Ändert sich die Währung, rechnet das Spiel alle Beträge um. Für deine Kasse ändert sich nichts – nur die Zahlen sehen anders aus.',
  ]],
];
