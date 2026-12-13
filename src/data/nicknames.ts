// =============================================================================
// Spitznamen erzeugter Spieler (Wunsch Pascal 12/2026: „Manche Spieler haben Spitznamen,
// bevorzugt Brasilianer“). Ein Spitzname ersetzt im Spiel Vor- und Nachname (Listen,
// Ticker, Presse); das Profil zeigt zusätzlich den bürgerlichen Namen.
//
// Nur erfundene, landestypische Formen aus dem Vornamen: Verkleinerung („-inho“),
// Vergrößerung („-ão“), Kurzform („Duda“, „Quique“), Kurzform + Nachname, Vorname +
// Herkunftsregion („Paulo Baiano“), Vorname allein. Bekannte Spitznamen echter Spieler
// sperrt `BLOCKED_NICKS` (data/namePoolsBlocked.ts), geprüft in tests/nickname-test.ts
// gegen die Sperrliste echter Menschen (tests/realPeopleList.ts).
//
// Häufigkeit je Geburtsjahrgang (Recherche: Kader der brasilianischen Série A – in den
// 1970ern liefen rund drei von fünf Spielern unter einem Rufnamen, heute rund zwei von
// fünf; Portugal etwa jeder Achte, Spanien in den 1970ern selten, heute häufiger).
// Zieht keine Zufallszahlen aus dem Namensgenerator: gleiche Namen wie ohne Spitznamen.
// =============================================================================

/** Anteil der Spieler mit Spitzname je Herkunft: [Geburtsjahr, Anteil] als Stützpunkte. */
export const NICK_RATE: Record<string, [number, number][]> = {
  bra: [[1950, 0.62], [1975, 0.55], [2000, 0.42], [2020, 0.4]],
  por: [[1950, 0.14], [2000, 0.12], [2020, 0.13]],
  esp: [[1950, 0.05], [1980, 0.07], [2000, 0.1], [2020, 0.1]],
};

/** Gewichte der Formen je Herkunft. */
export type NickStyle = 'first' | 'dim' | 'aug' | 'short' | 'shortLast' | 'region' | 'junior' | 'look';
export const NICK_STYLES: Record<string, [NickStyle, number][]> = {
  bra: [['dim', 24], ['first', 20], ['short', 16], ['shortLast', 8], ['region', 9], ['aug', 9], ['junior', 7], ['look', 4]],
  por: [['short', 30], ['dim', 22], ['shortLast', 20], ['first', 18], ['aug', 4]],
  esp: [['short', 70], ['shortLast', 15], ['first', 15]],
};

/** Verkleinerungsformen, die nicht der Regel folgen (portugiesisch). */
export const DIM_PT: Record<string, string> = {
  João: 'Joãozito', Luís: 'Luisinho', Luis: 'Luisinho',
  Francisco: 'Chiquinho', Lucas: 'Luquinhas', Douglas: 'Douglinhas',
  Thiago: 'Thiaguinho', Tiago: 'Tiaguinho', Diego: 'Dieguinho', Vítor: 'Vitão', Victor: 'Vitão', Vitor: 'Vitão',
  Matheus: 'Matheuzinho', Mateus: 'Mateuzinho', Henrique: 'Henriquinho', Gabriel: 'Gabrielzinho',
  Manuel: 'Manelinho', Joaquim: 'Quinzinho', Nélson: 'Nelsinho', Nelson: 'Nelsinho', Wagner: 'Wagninho',
  Wellington: 'Welinton', Washington: 'Washingtinho', Anderson: 'Andersinho', Edson: 'Edinhão', Jair: 'Jairão',
};

/** Kurzformen (portugiesisch). Einsilbige stehen meist mit dem Nachnamen („Zé Ferreira“). */
export const SHORT_PT: Record<string, string[]> = {
  Eduardo: ['Dudé', 'Duda'], José: ['Zé'], Antônio: ['Tonho', 'Tonico'], António: ['Tó', 'Toni'], Francisco: ['Chico', 'Xico'],
  Alexandre: ['Xandão', 'Xande'], Leonardo: ['Léo'], Gabriel: ['Biel', 'Gabi'], Guilherme: ['Gui'], Ricardo: ['Rica', 'Cardo'],
  Roberto: ['Beto'], Alberto: ['Betão'], Rodrigo: ['Rodrigol', 'Digo'], Matheus: ['Teteu'], Henrique: ['Rique'],
  Daniel: ['Dani'], Vinícius: ['Vinição'], Felipe: ['Lipe'], Filipe: ['Lipe'], Fernando: ['Nando'], Rafael: ['Rafa'],
  Manuel: ['Manel', 'Nelo'], Joaquim: ['Quim', 'Quinzé'], Gonçalo: ['Gonça'], Américo: ['Mica'], Augusto: ['Guto'],
  Gustavo: ['Guto', 'Gugu'], Carlos: ['Caco', 'Carlão'], Marcelo: ['Celo'], Cláudio: ['Cadu'],
  Diogo: ['Dioguinho'], Raimundo: ['Mundinho'], Sebastião: ['Tião'], Mário: ['Marito'], Hélder: ['Heldinho'],
  Wellington: ['Tom'], Washington: ['Washi'], Jefferson: ['Jeff'], Emerson: ['Merson'], Anderson: ['Dinho'],
  Caio: ['Caio'], Bruno: ['Bruninho'], Pedro: ['Pedrão'], Paulo: ['Paulete'], Júlio: ['Julião'], Leandro: ['Lelê'],
};

/** Kurzformen (spanisch). */
export const SHORT_ES: Record<string, string[]> = {
  Francisco: ['Paco', 'Curro', 'Fran'], Ignacio: ['Nacho'], Jesús: ['Chus', 'Chuchi'], Enrique: ['Quique'],
  Joaquín: ['Quino'], Manuel: ['Manolo', 'Lolo'], Alejandro: ['Álex'], Santiago: ['Santi'], Javier: ['Javi'],
  Daniel: ['Dani'], Fernando: ['Nando'], Guillermo: ['Guille'], Antonio: ['Toni', 'Tono'], Rafael: ['Rafa'],
  José: ['Chema', 'Josete'], Juan: ['Juanín', 'Juanele'], Miguel: ['Miki', 'Miguelín'], Gonzalo: ['Gonzi'],
  Alberto: ['Berto'], Roberto: ['Robert'], Adrián: ['Adri'], Rubén: ['Rubi'], Andrés: ['Andy'], Raúl: ['Rulo'],
  Eduardo: ['Lalo'], Pablo: ['Pablete'], Luis: ['Luisito'], Carlos: ['Charly'], Ramón: ['Moncho'], Vicente: ['Tente'],
  Sergio: ['Checu'], Iker: ['Iki'], Diego: ['Dieguito'], Ángel: ['Gelo'], Marcos: ['Marquitos'], Óscar: ['Osqui'],
};

/** Herkunftsregionen für „Vorname + Region“ (Brasilien). */
export const REGIONS_BR = ['Baiano', 'Mineiro', 'Paulista', 'Carioca', 'Gaúcho', 'Paraense', 'Cearense', 'Potiguar', 'Goiano', 'Capixaba', 'Catarinense', 'Maranhão'];

/** Rufnamen nach dem Aussehen (Brasilien, nur für hellhäutige Gesichter üblich: „Polaco“, „Galego“). */
export const LOOK_BR: Record<string, string[]> = {
  mitteleuropa: ['Polaco', 'Galego', 'Alemãozinho'], nordeuropa: ['Galego', 'Sueco'], osteuropa: ['Polaco', 'Russo'],
  suedeuropa: ['Galego', 'Portuga'],
};
