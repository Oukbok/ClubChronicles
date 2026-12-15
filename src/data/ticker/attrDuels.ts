// =============================================================================
// Textbausteine je entscheidendem Attribut (Wunsch Pascal: der Kommentar erzählt,
// WARUM sich ein Spieler durchsetzt). Die Engine merkt sich am Ereignis `why`
// (Duell davor) bzw. `fin` (Abschluss), siehe engine/match/traits.ts `why…`.
// Schlüssel:  fail_<Art>_<why>   Ballverlust ({p} verliert, {d} gewinnt)
//             b_<Aufbau>_<why>   Aufbau einer Chance ({p} Schütze, {d} Gegenspieler, {a} Vorbereiter)
//             o_<Ausgang>_<fin>  Ausgang des Abschlusses ({k} Torwart)
// Fehlt ein Schlüssel, nimmt der Kommentar wie bisher den allgemeinen Baustein.
// Slots und Bedingungen wie in grammar.ts (@Jahr, ?Flag).
// =============================================================================
import type { Grammar } from './grammar';

export const ATTR_DUELS: Grammar = {
  // --- Laufduelle ---------------------------------------------------------------
  b_steilpass_pace: [
    '{a} spielt steil – {p} zieht den Turbo an und lässt {d} einfach stehen!', '{p} ist auf und davon, {d} sieht nur noch die Rückennummer!',
    'Steilpass {a}, und {p} ist mit zwei Schritten an {d} vorbei – was für ein Antritt!', '{p} startet in den Pass von {a}, {d} hat im Laufduell keine Chance.',
  ],
  b_steilpass_line: [
    '{a} spielt hinter die hoch stehende Abwehr – {p} sprintet {d} davon!', 'Die Kette steht hoch, {a} sieht den Raum, {p} ist schneller als {d}!',
    'Ein Ball in den Rücken der Abwehr, {p} läuft {d} auf dreißig Metern weg!', '@-1991 {a} hebt den Ball über die aufgerückte Abwehr, {p} enteilt {d}.',
  ],
  b_konter_pace: [
    'Konter! {p} rennt {d} davon – gegen dieses Tempo ist kein Kraut gewachsen!', '{a} schickt {p}, und der ist schneller als {d} – Gegenstoß!',
    '{p} nimmt Fahrt auf, {d} kommt nicht hinterher!', 'Blitzkonter: {p} lässt {d} auf dem Weg zum Tor stehen.',
  ],
  b_konter_line: [
    'Die Abwehr ist weit aufgerückt – {a} spielt sofort steil, {p} läuft {d} davon!', 'Konter in den freien Raum hinter der Kette, {p} gewinnt das Wettrennen gegen {d}!',
  ],
  b_konter_kicking: [
    'Schneller Abschlag von {a} – der Ball fliegt bis an den Strafraum, {p} ist frei durch!', '{a} schaltet blitzschnell um, weiter Abwurf auf {p} – Konter!',
    'Was für ein Abschlag von {a}! Der Ball landet genau bei {p}, die Abwehr ist überrascht.',
  ],
  // Laufwege (Spielerwerte 2.0): der Start im richtigen Moment.
  b_steilpass_offball: [
    '{p} startet genau im richtigen Moment – {a} findet ihn, {d} hat den Lauf nicht gesehen!',
    '{p} löst sich im Rücken von {d}, und {a} spielt den Ball perfekt in den Lauf.',
    'Was für ein Laufweg von {p}! {d} schaut dem Ball hinterher, {a} hat ihn gesehen.',
    '{p} wartet, wartet – und startet. {a} spielt steil, {d} ist überrascht.',
    'Ein diagonaler Lauf von {p} zwischen die Verteidiger, {a} bedient ihn, {d} kommt zu spät.',
    '{p} täuscht den kurzen Weg an und geht in die Tiefe – {d} fällt darauf herein, {a} spielt den Pass.',
    '{a} hebt den Kopf, {p} ist schon unterwegs – {d} hat ihn aus den Augen verloren.',
    '{p} schleicht sich in den toten Winkel von {d}, und {a} schickt ihn auf die Reise.',
    'Timing wie aus dem Lehrbuch: {p} läuft los, als {a} den Ball spielt – {d} ist geschlagen.',
    '{p} lauert an der Schulter von {d}, ein Schritt im richtigen Moment, und {a} hat die Lücke gefunden.',
  ],
  b_konter_offball: [
    'Konter! {p} hat den Raum gerochen und ist schon unterwegs, als {a} den Ball erobert.',
    '{a} schaltet um, {p} startet sofort in die Tiefe – {d} hat den Lauf nicht kommen sehen!',
    'Gegenstoß: {p} sucht sich clever den Weg hinter {d}, {a} spielt ihn an.',
    '{p} läuft nicht dem Ball nach, sondern in den freien Raum – {a} sieht ihn, {d} nicht.',
    '@2005- Schneller Umschaltmoment, {p} ist der Erste, der losläuft. {d} bleibt stehen.',
    '@-2004 Schnell nach vorn, {p} ist der Erste, der losläuft. {d} bleibt stehen.',
    '{p} zieht den Sprint im genau richtigen Moment an – {a} bedient ihn, {d} hinterher.',
    'Kluger Laufweg von {p} auf die freie Seite, {a} findet ihn – {d} ist ausgespielt.',
    'Konter über {a}, und {p} hat den Weg schon gewählt, bevor {d} überhaupt reagiert.',
    '{p} löst sich aus dem Gewühl und startet in den leeren Raum – {a} schickt ihn.',
    'Der Ball ist kaum gewonnen, da ist {p} schon an {d} vorbei – {a} spielt ihn sofort an.',
  ],
  b_steilpass_tired: ['{a} spielt steil, {p} läuft dem müden {d} davon.', '{d} hat nichts mehr in den Beinen – {p} ist vorbei.'],
  b_konter_tired: ['Konter! {d} ist platt, {p} hat freie Bahn.'],
  fail_race_pace: [
    '{d} ist einfach schneller als {p} und klärt.', 'Laufduell {p} gegen {d} – der Verteidiger hat den längeren Atem und das höhere Tempo.',
    '{d} holt {p} mit einem Sprint ein.', '{p} glaubt sich schon frei, doch {d} ist mit langen Schritten zur Stelle.',
  ],
  fail_race_pos: [
    '{d} steht goldrichtig und läuft {p} den Ball ab.', '{d} hat die Situation früh erkannt – {p} kommt nicht durch.',
    'Gutes Stellungsspiel von {d}: Er muss gar nicht sprinten, um {p} zu stoppen.',
  ],
  fail_race_tired: ['{p} fehlt die Energie, {d} läuft ihn mühelos ab.', 'Der Sprint von {p} verpufft – er ist sichtlich müde.'],

  // --- Dribbling / Zweikampf am Boden -------------------------------------------
  b_dribbling_drib: ['{p} tanzt {d} aus!', 'Feine Ballführung von {p}, {d} greift ins Leere.', '{p} mit einem Haken – {d} ist überspielt.'],
  b_dribbling_pace: ['{p} geht mit Tempo an {d} vorbei.', '{p} legt sich den Ball vor und ist weg – {d} ist zu langsam.', 'Tempodribbling von {p}, {d} kann nur hinterherschauen.'],
  b_dribbling_agil: ['{p} dreht sich blitzschnell um {d} herum.', 'Wendig wie ein Wiesel: {p} lässt {d} stehen.'],
  b_dribbling_flair: ['Ein Trick von {p} – {d} fällt darauf herein!', '{p} probiert etwas Verrücktes, und es klappt gegen {d}.', 'Hackentrick von {p}, {d} ist verladen!'],
  b_dribbling_balance: ['{d} rempelt, aber {p} bleibt auf den Beinen.', '{p} lässt sich von {d} nicht vom Ball trennen.'],
  b_dribbling_strength: ['{p} schüttelt {d} mit Körpereinsatz ab.', '{p} schirmt den Ball gegen {d} ab und setzt sich durch.'],
  b_dribbling_tired: ['{d} kommt nicht mehr hinterher – {p} nutzt die müden Beine aus.'],
  b_kurzpass_drib: ['{a} legt ab, {p} dribbelt an {d} vorbei.'], b_kurzpass_pace: ['{a} spielt auf {p}, der mit Tempo an {d} vorbeizieht.'],
  b_kurzpass_agil: ['{p} nimmt den Ball von {a} an, dreht sich um {d} – frei!'], b_kurzpass_flair: ['{a} auf {p}, eine Körpertäuschung, und {d} ist weg.'],
  b_kurzpass_balance: ['{p} behauptet den Ball gegen {d} und kommt zum Abschluss.'], b_kurzpass_strength: ['{p} setzt sich nach dem Zuspiel von {a} robust gegen {d} durch.'],
  b_kurzpass_tired: ['{d} ist stehend k. o., {p} nimmt das Zuspiel von {a} und zieht ab.'],
  b_kurzpass_vision: [
    'Was für ein Pass von {a}! Er sieht die Lücke, die sonst niemand sieht – {p} ist frei!', '{a} mit dem tödlichen Pass in die Schnittstelle auf {p}.',
    'Geniale Idee von {a}: Der Ball geht durch drei Reihen auf {p}.',
  ],
  b_kurzpass_teamwork: ['Schöne Kombination, jeder Laufweg passt – {a} findet {p}.', 'Doppelpass {a} – {p}, die Abwehr ist ausgespielt.'],
  b_kurzpass_touch: ['{p} nimmt das Zuspiel von {a} mit dem ersten Kontakt perfekt mit – vorbei an {d}!', 'Traumhafte Ballannahme von {p}, {d} ist sofort zu spät.'],
  fail_tackle_tackle: ['Saubere Grätsche von {d} – {p} ist den Ball los.', '{d} spitzelt {p} den Ball mit perfektem Timing vom Fuß.', 'Lehrbuch-Tackling von {d} gegen {p}.'],
  fail_tackle_strength: ['{d} drückt {p} mit dem Körper vom Ball.', '{p} prallt an {d} ab wie an einer Wand.'],
  fail_tackle_pace: ['{d} ist schneller wieder in Position und stoppt {p}.'],
  fail_tackle_pos: ['{d} läuft den Weg zu, {p} rennt sich fest.', '{d} stellt {p} clever – kein Durchkommen.'],
  fail_tackle_marking: ['{d} klebt an {p}, keine Chance, den Ball anzunehmen.', '@-1991 Manndecker {d} lässt {p} auch hier keinen Zentimeter.'],
  fail_tackle_tired: ['{p} fehlt die Spritzigkeit, {d} nimmt ihm den Ball ab.', 'Müde Beine bei {p} – {d} gewinnt den Zweikampf mühelos.'],
  fail_tackle_slide: ['{d} fliegt mit der Grätsche heran und erwischt den Ball vor {p}!', 'Volles Risiko: {d} geht in die Grätsche – und spielt sauber den Ball gegen {p}.'],
  fail_tackle_shoulder: ['Schulter an Schulter – {d} schiebt {p} einfach vom Ball.', '{d} geht mit Körpereinsatz in den Zweikampf, {p} kommt ins Straucheln.'],
  fail_tackle_jockey: ['{d} geht nicht ins Risiko, läuft geduldig mit – und {p} verliert am Ende den Ball.', '{d} stellt {p}, drängt ihn nach außen und nimmt ihm dann den Ball ab.'],
  b_beat_engage: ['{d} geht ungestüm drauf – {p} lässt ihn ins Leere laufen!', 'Zu früh in den Zweikampf: {d} ist ausgespielt, {p} hat freie Bahn.'],
  b_beat_jockey: ['{d} läuft nur nebenher, {p} zieht trotzdem nach innen.', '{d} stellt {p} nur, statt anzugreifen – der nutzt den Platz.'],

  // --- Luftduelle -----------------------------------------------------------------
  b_flanke_header: ['Flanke {a}, {p} hat das bessere Timing als {d}.', '{a} flankt, {p} köpft mit Wucht über {d} hinweg.'],
  b_flanke_jump: ['{a} flankt, {p} schraubt sich hoch – höher als {d}!', '{p} steht förmlich in der Luft, {d} springt vergeblich.'],
  b_flanke_strength: ['{a} flankt, {p} setzt sich im Gerangel gegen {d} durch.'],
  b_flanke_height: ['Flanke {a} – der lange {p} überragt {d} um einen Kopf.'],
  b_ecke_header: ['Ecke {a}, {p} hat das Timing und köpft vor {d}.', 'Eckball von {a}, {p} ist mit dem Kopf zuerst da.'],
  b_ecke_jump: ['Ecke {a}, {p} steigt am höchsten!', '{p} springt in die Ecke von {a} – {d} kommt nicht mit hoch.'],
  b_ecke_strength: ['Ecke {a}, {p} drückt sich gegen {d} durch.'],
  b_ecke_height: ['Ecke {a}, Kopfball des langen {p}.'],
  fail_aerial_header: ['{d} gewinnt das Kopfballduell gegen {p} mit perfektem Timing.', '{d} ist mit der Stirn zuerst am Ball.'],
  fail_aerial_jump: ['{d} steigt höher als {p} und köpft weg.', 'Sprungkraft pur: {d} räumt in der Luft gegen {p} ab.'],
  fail_aerial_strength: ['{d} setzt sich im Luftkampf mit Körpereinsatz gegen {p} durch.'],
  fail_aerial_height: ['Gegen den langen {d} hat {p} in der Luft keine Chance.'],
  fail_aerial_marking: ['{d} lässt {p} keinen Meter Platz zum Anlaufen und klärt.', '{d} hat {p} genau im Blick – geklärt.'],
  fail_aerial_tired: ['{p} kommt nicht mehr hoch – {d} klärt.'],
  fail_claim_comm: ['{d} ruft laut „Leo!“ und pflückt den Ball sicher herunter.', '{d} dirigiert die Abwehr und ist dann selbst zur Stelle.'],

  // --- Pässe ----------------------------------------------------------------------
  fail_intercept_antic: [
    '{d} ahnt den Pass von {p} und geht dazwischen.', '{d} liest das Spiel – Pass von {p} abgefangen.',
    'Gute Antizipation von {d}: Der Ball von {p} kommt nie an.', '{d} steht genau im Passweg von {p}.',
  ],
  fail_intercept_tired: ['Der Pass von {p} ist zu lasch – die Energie schwindet. {d} fängt ihn ab.'],

  // --- Abschluss -----------------------------------------------------------------------
  b_abpraller_handling: ['{k} kann den Ball nicht festhalten – {p} ist zur Stelle!', '{k} lässt nach vorne abprallen, {p} setzt nach!'],
  o_goal_cool: [
    'Eiskalt! {p} bleibt ganz ruhig, wartet, bis {k} liegt, und schiebt ein – {score}!', 'Keine Spur von Nervosität: {p} verwandelt souverän zum {score}!',
    'Mit der Ruhe eines Routiniers lupft {p} den Ball über {k} – {score}!',
  ],
  o_goal_power: ['Ein Hammer von {p}! {k} sieht den Ball nur noch einschlagen – {score}!', 'Mit voller Wucht – der Schuss von {p} ist unhaltbar! {score}!'],
  o_saved_reflex: ['Glanzparade! {k} reißt reflexartig die Hand hoch.', '{k} mit einem Wahnsinnsreflex!', 'Was für eine Reaktion von {k}!'],
  // Ablaufen (Spielerwerte 2.0): der Torwart kommt heraus.
  o_saved_rushout: [
    '{k} liest den Steilpass, kommt weit heraus und ist vor {p} am Ball!',
    '{k} stürmt aus seinem Tor und macht den Winkel zu – {p} trifft nur den Torwart.',
    'Mutig! {k} rennt {p} entgegen und wirft sich in den Schuss.',
    '{k} spielt mit, ist schon an der Strafraumgrenze und klärt vor {p}.',
    'Blitzschnell ist {k} draußen – {p} hat keinen Platz mehr für den Abschluss.',
    '{k} ahnt, was kommt, verlässt die Linie im richtigen Moment und nimmt {p} den Ball vom Fuß.',
    '{p} ist frei – aber {k} ist schon da. Was für ein Ausflug des Torwarts!',
    '@-2001 {k} kommt heraus wie ein Libero und räumt vor {p} ab.',
    '@2002- {k} kommt heraus wie ein elfter Feldspieler und räumt vor {p} ab.',
    'Früh raus, breit gemacht: {k} gewinnt das Duell mit {p}.',
    '{p} will den Ball vorlegen, doch {k} ist schneller aus dem Tor – gehalten!',
  ],
  o_saved_k1v1: ['{k} kommt raus, macht sich breit – und hält gegen {p}!', 'Eins gegen eins – {k} bleibt lange stehen und gewinnt das Duell mit {p}.'],
  o_wide_nerves: ['{p} verliert die Nerven – der Ball geht weit vorbei!', 'Allein vor dem Tor zittert {p} – daneben!'],
  o_over_nerves: ['{p} hat zu viel Zeit zum Nachdenken – und jagt den Ball über das Tor.', 'Die Nerven! {p} verzieht kläglich.'],
  o_saved_nerves: ['{p} schiebt zaghaft – {k} hat keine Mühe.'],
  o_blocked_nerves: ['{p} zögert zu lange, ein Verteidiger blockt.'],
};
