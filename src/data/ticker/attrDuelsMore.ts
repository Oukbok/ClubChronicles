// =============================================================================
// Weitere Varianten zu attrDuels.ts (Wunsch Pascal 12/2026: je Szene mindestens
// zehn realistische Varianten). Angehängt in narrator.ts über `withMore`.
// Slots wie dort: fail_* {p} verliert, {d} gewinnt · b_* {p} Schütze, {a} Vorbereiter,
// {d} Gegenspieler · o_* {p} Schütze, {k} Torwart, {score}.
// =============================================================================
import type { Grammar } from './grammar';

export const ATTR_DUELS_MORE: Grammar = {
  // --- Laufduelle ---------------------------------------------------------------
  b_steilpass_pace: [
    '{a} spielt in den Lauf, {p} explodiert förmlich – {d} ist chancenlos.', 'Ein Sprint, ein Ball, ein freier Weg: {p} lässt {d} hinter sich.',
    '{p} ist schneller am Ball als {d}, obwohl der den kürzeren Weg hat.', '{a} schickt {p}, und der zieht an {d} vorbei, als stünde der still.',
    'Antritt {p} – {d} schaut nur noch hinterher.', '{p} gewinnt das Rennen gegen {d} um zwei Meter.',
  ],
  b_steilpass_line: [
    'Die Abwehr von {o} steht zu hoch – {a} bestraft das, {p} ist durch.', '{a} schlägt den Ball in den leeren Raum hinter der Kette, {p} gewinnt den Sprint.',
    '{p} startet aus dem toten Winkel, {d} muss sich erst umdrehen.', 'Zwischen Abwehr und Torwart ist viel Platz – {p} nutzt ihn.',
    'Eine aufgerückte Abwehr, ein Pass von {a}, und {p} läuft {d} davon.', '{d} rückt heraus, {a} spielt genau in den Rücken – {p} ist weg.',
  ],
  b_konter_pace: [
    '{p} nimmt den Ball in der eigenen Hälfte und rennt allen davon.', 'Konter in vollem Tempo, {d} kommt nicht mit.', '{p} zieht an, {d} gibt nach zwanzig Metern auf.',
    '{a} legt den Ball vor, {p} sprintet {d} davon.', 'Gegenstoß, und {p} hat die schnellsten Beine auf dem Platz.', '{p} legt sich den Ball weit vor – {d} sieht ihn nicht mehr.',
  ],
  b_konter_line: [
    '{o} hat alle Mann vorn – jetzt läuft {p} allein auf das Tor zu.', 'Nur noch {d} ist hinten, und den lässt {p} im Sprint stehen.',
    'Die Abwehrkette von {o} steht an der Mittellinie – {a} spielt steil, {p} ist durch!', '{a} erobert den Ball, ein Pass über die aufgerückte Abwehr, {p} rennt.',
    'Konter in den Rücken der Abwehr: {p} gewinnt das Laufduell mit {d}.', 'Weit aufgerückt steht {o} – {p} bestraft das mit einem Sprint an {d} vorbei.',
    'Der Raum hinter der Kette ist riesig, {p} läuft hinein, {d} hinterher.', '{o} wird ausgekontert: {a} auf {p}, und der ist weg.',
  ],
  b_konter_kicking: [
    '{a} fängt den Ball und wirft ihn sofort weit ab – {p} läuft schon.', 'Langer Abschlag von {a} über alle hinweg, {p} nimmt ihn mit.',
    '{a} wartet nicht lange: Abwurf auf {p}, der Konter läuft.', 'Ein Abschlag wie ein Pass – {a} findet {p} an der Mittellinie.',
    '{a} schlägt den Ball präzise nach vorn, {o} ist nicht sortiert.', 'Der Torwart als Vorbereiter: {a} schickt {p} mit einem langen Ball.',
    '{a} rollt den Ball schnell raus, {p} treibt ihn sofort nach vorn.',
  ],
  b_steilpass_tired: [
    '{d} ist ausgepumpt, {p} läuft locker an ihm vorbei.', 'Ein Pass in die Tiefe – {d} hat keine Luft mehr für den Sprint.', '{a} sieht, dass {d} müde ist, und spielt steil auf {p}.',
    '{p} hat noch Reserven, {d} nicht mehr.', 'Die Beine von {d} sind schwer, {p} zieht davon.', '{d} kann nicht mehr mitlaufen – {p} ist frei.',
    'Das Laufduell ist ungleich: Der frische {p} gegen den müden {d}.', '{a} bedient {p}, {d} trabt nur noch hinterher.',
  ],
  b_konter_tired: [
    'Gegenstoß! {d} kommt mit letzter Kraft nicht mehr zurück.', '{p} rennt los, {d} steht mit den Händen in den Hüften.', 'Die Kräfte bei {o} schwinden – {p} kontert.',
    '{d} ist stehend k. o., {p} hat freie Bahn.', 'Konter, und {d} kann nicht mehr mitsprinten.', '{a} spielt auf {p}, der müde {d} bleibt zurück.',
    'Müde Beine bei {o} – {p} nutzt das eiskalt.', '{p} sprintet noch, {d} geht nur noch.', 'Ein Konter gegen eine erschöpfte Abwehr – {p} ist durch.',
  ],
  fail_race_pace: [
    '{d} ist einen Tick schneller und spitzelt den Ball weg.', '{p} startet gut, doch {d} hat den besseren Antritt.', '{d} zieht im Sprint an {p} vorbei und klärt.',
    'Kein Durchkommen: {d} hat mehr Tempo als {p}.', '{d} macht die Meter gut und läuft {p} ab.', '{p} wird von {d} eingeholt und ist den Ball los.',
  ],
  fail_race_pos: [
    '{d} hat den Weg abgeschnitten, bevor {p} ihn gehen kann.', '{d} steht schon dort, wo {p} hinwill.', 'Kluges Verteidigen: {d} läuft nicht, er steht richtig.',
    '{d} erkennt den Laufweg von {p} früh und ist zuerst am Ball.', '{p} startet, aber {d} hat die Situation längst gelesen.', '{d} sichert hinten ab – {p} läuft ins Leere.',
    'Ruhig und abgeklärt nimmt {d} {p} den Ball ab.',
  ],
  fail_race_tired: [
    '{p} will noch einmal antreten, aber die Beine machen nicht mehr mit.', '{d} läuft {p} locker ab – dem fehlt die Kraft.', '{p} kommt nicht mehr an den Ball, er ist zu müde.',
    'Ein müder Sprint von {p}, {d} ist eher da.', 'Der Tank von {p} ist leer – {d} hat den Ball.', '{p} gibt das Laufduell nach wenigen Metern verloren.',
    '{p} kann das Tempo nicht mehr gehen, {d} klärt.', 'Man sieht {p} die Müdigkeit an – {d} gewinnt das Laufduell spielend.',
  ],

  // --- Dribbling / Zweikampf am Boden -------------------------------------------
  b_dribbling_drib: [
    '{p} führt den Ball eng am Fuß und lässt {d} aussteigen.', '{p} schlängelt sich an {d} vorbei.', 'Ein Dribbling wie auf Schienen – {d} ist geschlagen.',
    '{p} lässt den Ball tanzen, {d} weiß nicht, wohin.', 'Ballkontrolle vom Feinsten: {p} lässt {d} stehen.', '{p} legt den Ball an {d} vorbei und holt ihn sich wieder.',
    '{p} dribbelt mit kleinen Schritten an {d} vorbei.',
  ],
  b_dribbling_pace: [
    '{p} tippt den Ball an {d} vorbei und sprintet hinterher.', 'Mit einem Antritt ist {p} an {d} vorbei.', '{p} nimmt Tempo auf, {d} kann nicht folgen.',
    '{d} stellt sich in den Weg, doch {p} ist schon vorbei.', 'Zu schnell für {d}: {p} zieht davon.', '{p} rennt einfach an {d} vorbei.',
    '{p} beschleunigt aus dem Stand – {d} hat keine Chance.',
  ],
  b_dribbling_agil: [
    '{p} ändert blitzschnell die Richtung, {d} rutscht weg.', 'Ein Haken nach links, einer nach rechts – {d} liegt am Boden.', '{p} dreht sich auf engstem Raum frei.',
    '{p} ist zu wendig für {d}.', 'Mit einer schnellen Drehung lässt {p} {d} ins Leere laufen.', '{d} geht in den Zweikampf, {p} weicht geschmeidig aus.',
    'Ein Richtungswechsel, und {d} ist überlaufen.', '{p} windet sich zwischen {d} und der Seitenlinie hindurch.',
  ],
  b_dribbling_flair: [
    'Übersteiger, noch ein Übersteiger – {d} ist verladen.', '{p} mit einem Beinschuss gegen {d}! Das Publikum jubelt.', 'Ein Zaubertrick von {p}, {d} steht da wie bestellt und nicht abgeholt.',
    '{p} mit der Hacke an {d} vorbei – frech!', '{p} lupft sich den Ball über {d} hinweg.', 'Eine Drehung um die eigene Achse, {d} ist ausgespielt.',
    '{p} macht etwas, womit {d} niemals rechnet.',
  ],
  b_dribbling_balance: [
    '{d} zieht am Trikot, doch {p} bleibt stehen und geht weiter.', '{p} stolpert fast, fängt sich und ist an {d} vorbei.', '{d} versucht es mit Körpereinsatz, {p} wankt, fällt aber nicht.',
    '{p} lässt sich nicht umwerfen und zieht an {d} vorbei.', 'Standfest: {p} hält dem Rempler von {d} stand.', '{p} bleibt auf den Beinen, wo andere längst lägen.',
    '{d} hängt an {p}, aber der behält das Gleichgewicht.', 'Ein Stoß von {d}, {p} fängt sich mit einem Ausfallschritt.',
  ],
  b_dribbling_strength: [
    '{p} schiebt {d} mit der Schulter weg.', '{p} lehnt sich gegen {d} und setzt sich durch.', 'Mit Kraft und Ball am Fuß: {p} walzt an {d} vorbei.',
    '{d} geht dagegen, aber {p} ist stärker.', '{p} hält {d} mit dem Arm auf Abstand und läuft weiter.', 'Körperlich überlegen: {p} lässt {d} keine Chance.',
    '{p} geht durch den Zweikampf mit {d} wie durch eine offene Tür.', '{p} drückt {d} beiseite und ist vorbei.',
  ],
  b_dribbling_tired: [
    '{d} ist zu müde, um noch dagegenzuhalten – {p} ist vorbei.', '{p} nutzt die schweren Beine von {d}.', '{d} kommt nicht mehr hinterher, {p} zieht vorbei.',
    'Gegen den müden {d} hat {p} leichtes Spiel.', '{d} kann nicht mehr mitgehen – {p} dribbelt einfach durch.', '{p} hat mehr Frische als {d} und setzt sich durch.',
    'Ein Dribbling gegen einen erschöpften Gegner – {p} ist durch.', '{d} schaut {p} nur noch nach.', 'Die Müdigkeit ist {d} anzusehen, {p} nutzt sie.',
  ],
  b_kurzpass_drib: [
    'Zuspiel {a}, und {p} nimmt {d} im Dribbling mit.', '{p} bekommt den Ball von {a} und tanzt an {d} vorbei.', '{a} legt kurz ab, {p} geht ins Dribbling und gewinnt es.',
    'Kurzer Pass auf {p}, ein Dribbling, {d} ist weg.', '{p} nimmt den Ball von {a} mit und umkurvt {d}.', '{a} bedient {p}, der sich mit dem Ball am Fuß an {d} vorbeischiebt.',
    '{p} lässt sich anspielen und dribbelt gleich an {d} vorbei.', 'Ein Pass von {a}, ein Haken von {p}, und {d} ist geschlagen.', '{p} macht aus dem Zuspiel von {a} ein Solo.',
  ],
  b_kurzpass_pace: [
    '{a} spielt kurz, {p} startet durch und lässt {d} stehen.', 'Doppelpass mit {a}, und {p} ist mit Tempo an {d} vorbei.', '{p} nimmt den Ball von {a} im Lauf mit – {d} ist zu langsam.',
    'Kurzes Zuspiel, langer Sprint: {p} zieht {d} davon.', '{a} legt in den Lauf von {p}, der {d} einfach abhängt.', '{p} bekommt den Ball und gibt Gas, {d} bleibt zurück.',
    'Nach dem Pass von {a} ist {p} schneller als {d}.', '{a} auf {p}, und der zieht mit einem Antritt an {d} vorbei.', 'Mit Tempo nach dem Zuspiel: {p} lässt {d} hinter sich.',
  ],
  b_kurzpass_agil: [
    '{a} spielt {p} an, der sich mit einer schnellen Drehung von {d} löst.', '{p} nimmt den Ball von {a} an und dreht {d} aus.', 'Kurz auf {p}, ein schneller Haken, {d} ist ausgespielt.',
    '{p} dreht sich mit dem Ball von {a} weg von {d}.', 'Wendig: {p} nimmt das Zuspiel von {a} und ist sofort an {d} vorbei.', '{a} bedient {p}, der auf engem Raum an {d} vorbeischlüpft.',
    '{p} lässt {d} mit einer Drehung nach dem Pass von {a} ins Leere laufen.', 'Ein Pass von {a}, eine Drehung von {p} – {d} sieht nur noch den Rücken.', '{p} entwischt {d} nach dem Zuspiel mit einer schnellen Körperdrehung.',
  ],
  b_kurzpass_flair: [
    '{a} spielt auf {p}, der den Ball mit der Hacke an {d} vorbeilegt.', '{p} lässt den Pass von {a} durch die Beine laufen – {d} ist verladen.', '{a} auf {p}, ein Übersteiger, {d} geht ins Leere.',
    'Ein frecher Trick von {p} nach dem Zuspiel von {a} – {d} ist weg.', '{p} nimmt den Ball von {a} mit einer Finte an, {d} ist düpiert.', '{p} spielt mit {d} Katz und Maus.',
    '{a} legt ab, {p} lupft den Ball über {d}.', 'Mit einer Täuschung nach dem Pass von {a} lässt {p} {d} stehen.', 'Der Ball von {a}, ein Kunststück von {p} – {d} ist ausgespielt.',
  ],
  b_kurzpass_balance: [
    '{p} wird nach dem Zuspiel von {a} von {d} attackiert, bleibt aber am Ball.', '{p} stemmt sich gegen {d} und behauptet den Ball von {a}.', '{d} stößt {p}, doch der hält den Ball und das Gleichgewicht.',
    '{a} spielt {p} an, der trotz des Drucks von {d} auf den Beinen bleibt.', '{p} lässt sich von {d} nicht umwerfen und hat den Ball.', 'Standhaft: {p} behauptet das Zuspiel von {a} gegen {d}.',
    '{d} drückt im Rücken, {p} schirmt den Ball ab und dreht sich.', '{p} fängt den Rempler von {d} ab und spielt weiter.', 'Trotz Kontakt mit {d} bleibt {p} am Ball.',
  ],
  b_kurzpass_strength: [
    '{p} nimmt den Ball von {a} mit dem Rücken zu {d} an und dreht sich mit Kraft weg.', '{a} spielt auf {p}, der {d} mit dem Körper abschirmt.', '{p} setzt sich nach dem Zuspiel mit Wucht gegen {d} durch.',
    '{d} rempelt, {p} rempelt zurück – und hat den Ball.', '{p} behauptet das Zuspiel von {a} gegen {d}, der kein Durchkommen findet.', '{a} auf {p}, und der ist für {d} zu robust.',
    'Mit der Schulter voran: {p} schiebt {d} nach dem Pass von {a} weg.', '{p} hält {d} mit dem Körper auf Abstand und dreht auf.', 'Körperlich stärker als {d}: {p} nimmt das Zuspiel mit.',
  ],
  b_kurzpass_tired: [
    '{a} spielt auf {p}, und {d} kann nicht mehr nachsetzen.', '{d} ist zu müde, um den Pass von {a} zu verteidigen.', '{p} nimmt das Zuspiel an, {d} kommt nicht mehr ran.',
    '{a} kombiniert mit {p} – {d} ist zu langsam geworden.', 'Gegen den müden {d} hat {p} nach dem Pass von {a} alle Zeit.', '{d} trabt nur noch hinterher, {p} hat den Ball von {a}.',
    'Die Kräfte von {d} lassen nach, {a} und {p} nutzen das.', '{p} bekommt den Ball, {d} schafft den Weg nicht mehr.', '{a} spielt {p} frei, {d} hat keine Luft mehr.',
  ],
  b_kurzpass_vision: [
    '{a} spielt einen Pass, den außer ihm niemand gesehen hat – {p} ist durch.', '{a} hebt kurz den Kopf und findet {p} mit einem Zuckerpass.', 'Übersicht pur: {a} schickt {p} durch die Lücke.',
    '{a} spielt nicht den naheliegenden Pass, sondern den genialen auf {p}.', 'Ein Pass, der drei Gegner überspielt – {a} auf {p}.', '{a} sieht den Lauf von {p} lange, bevor ihn {d} bemerkt.',
    'Mit einem Blick erfasst {a} die Lage – Pass auf {p}, frei!',
  ],
  b_kurzpass_teamwork: [
    'Wie einstudiert: {a} spielt, {p} läuft, die Abwehr steht falsch.', 'Ein Doppelpass, ein Laufweg, ein Pass – {p} ist frei.', 'Die Mannschaft spielt sich nach vorn, am Ende hat {p} den Ball.',
    'Jeder weiß, wo der andere hinläuft – {a} auf {p}.', 'Blindes Verständnis zwischen {a} und {p}.', 'Drei Stationen, kein Gegner am Ball – {p} ist durch.',
    '{a} lässt prallen, {p} nimmt den Ball auf – Teamwork.', 'Die Kombination läuft wie am Schnürchen, {p} steht frei.',
  ],
  b_kurzpass_touch: [
    '{p} nimmt den Ball mit der Innenseite mit und ist an {d} vorbei.', 'Ein Kontakt, und {p} ist frei – {d} schaut hinterher.', '{p} lässt den Pass von {a} abtropfen und ist weg.',
    'Ballannahme und Drehung in einer Bewegung – {d} ist geschlagen.', '{p} stoppt den Ball weich, {d} kommt zu spät.', 'Der erste Kontakt von {p} ist schon der halbe Weg zum Tor.',
    '{p} legt sich den Pass von {a} mit dem ersten Kontakt an {d} vorbei.', 'Wie mit einem Magneten: {p} nimmt den Ball von {a} an, {d} ist ausgespielt.',
  ],
  fail_tackle_tackle: [
    '{d} grätscht und trifft nur den Ball – {p} ist ihn los.', 'Ein Tackling mit Timing: {d} stoppt {p}.', '{d} spitzelt {p} den Ball im letzten Moment weg.',
    '{d} geht sauber in den Zweikampf und gewinnt ihn.', '{p} will vorbei, doch {d} ist mit dem Fuß dazwischen.', 'Glänzend verteidigt von {d} gegen {p}.',
    '{d} wartet ab und schlägt dann zu – Ball gewonnen.',
  ],
  fail_tackle_strength: [
    '{d} ist zu stark für {p} und erobert den Ball.', '{p} wird von {d} einfach weggeschoben.', 'Körperlich hat {p} gegen {d} keine Chance.',
    '{d} stellt den Körper rein, {p} kommt nicht vorbei.', '{d} drückt {p} von der Seite weg und hat den Ball.', 'Zweikampf mit Körpereinsatz – {d} bleibt Sieger.',
    '{p} versucht es mit Gewalt, aber {d} hält dagegen.', '{d} rammt die Schulter rein, {p} verliert den Ball.',
  ],
  fail_tackle_pace: [
    '{p} will vorbei, aber {d} ist schneller im Rückwärtslaufen.', '{d} holt {p} mit einem Sprint ein und stoppt ihn.', '{p} legt sich den Ball vor, {d} ist schneller dran.',
    '{d} hat den schnelleren Antritt und nimmt {p} den Ball ab.', 'Kein Vorbeikommen: {d} ist schneller wieder vor {p}.', '{d} läuft {p} den Weg ab, bevor der Haken sitzt.',
    'Mit Tempo zurück: {d} stoppt {p}.', '{p} ist schnell, {d} ist schneller.', '{d} sprintet mit und spitzelt den Ball weg.',
  ],
  fail_tackle_pos: [
    '{d} steht genau richtig und nimmt {p} den Ball ab.', '{d} lenkt {p} an die Seitenlinie und erobert den Ball.', '{p} läuft {d} direkt in die Arme.',
    '{d} wartet, stellt den Weg zu, und {p} ist den Ball los.', 'Kluges Stellungsspiel: {d} muss nicht einmal grätschen.', '{d} drängt {p} ab, bis dem der Platz ausgeht.',
    '{p} findet keinen Weg an {d} vorbei.', '{d} ist schon da, wo {p} hinwill.',
  ],
  fail_tackle_marking: [
    '{d} lässt {p} keinen Meter Platz.', '{d} ist {p} so dicht auf den Fersen, dass er den Ball nicht kontrollieren kann.', '{d} hat {p} fest im Griff.',
    'Enge Deckung von {d} – {p} verliert den Ball.', '{d} weicht nicht von der Seite von {p}.', '{p} dreht sich und hat {d} sofort am Bein.',
    '@-1991 {d} deckt {p} Mann gegen Mann, kein Durchkommen.', '{p} kommt nicht zur Entfaltung, {d} ist immer da.',
  ],
  fail_tackle_tired: [
    '{p} ist zu langsam geworden, {d} schnappt sich den Ball.', 'Die Kräfte von {p} schwinden, {d} hat leichtes Spiel.', '{p} verliert den Ball, ihm fehlt die Kraft.',
    '{d} nutzt aus, dass {p} müde ist.', '{p} kann den Ball nicht mehr behaupten – {d} ist frischer.', 'Ein müder Zweikampf von {p}, {d} gewinnt ihn.',
    '{p} will noch einmal antreten, doch {d} ist dazwischen.', '{p} schleppt sich zum Ball, {d} ist zuerst dran.',
  ],

  // --- Luftduelle -----------------------------------------------------------------
  b_flanke_header: [
    '{a} flankt, {p} trifft den Ball genau mit der Stirn.', 'Flanke {a}, {p} läuft ein und nickt den Ball Richtung Tor.', '{p} hat das Kopfballspiel einfach drauf – {d} kommt zu spät.',
    'Hereingabe von {a}, {p} nimmt sie mit dem Kopf, {d} ist nur zweiter Sieger.', '{p} trifft die Flanke von {a} genau richtig, {d} hat das Nachsehen.', 'Präzise Flanke von {a}, präziser Kopfball von {p}.',
    '{p} stellt sich clever vor {d} und köpft die Flanke von {a}.', 'Die Flanke von {a} kommt, {p} steht genau richtig.',
  ],
  b_flanke_jump: [
    '{p} springt aus dem Stand höher als alle anderen.', 'Flanke {a}, {p} hängt in der Luft, {d} landet schon.', '{p} schraubt sich in die Flanke von {a}, {d} kommt nicht hin.',
    'Was für ein Sprung von {p}! Die Flanke von {a} ist seine.', '{p} steigt über {d} hinweg.', 'Flanke {a}, und {p} steigt am höchsten.',
    '{p} geht hoch wie ein Basketballer.', 'Sprungkraft pur von {p}, {d} ist chancenlos.',
  ],
  b_flanke_strength: [
    '{p} drückt {d} im Luftkampf weg und kommt an die Flanke.', 'Rempeln im Strafraum, {p} behauptet sich gegen {d}.', 'Flanke {a}, {p} hält {d} mit dem Körper auf Abstand.',
    '{p} setzt den Körper ein und erreicht die Hereingabe vor {d}.', 'Im Getümmel ist {p} der Stärkste.', '{d} hängt an {p}, aber der kommt trotzdem an die Flanke von {a}.',
    'Mit robustem Einsatz gewinnt {p} das Luftduell.', '{p} lässt sich von {d} nicht wegschieben und köpft.', '{a} flankt, {p} wuchtet sich gegen {d} durch.',
  ],
  b_flanke_height: [
    'Die Flanke von {a} ist für {d} zu hoch – nicht aber für {p}.', '{p} nutzt seine Größe gegen {d}.', '{a} flankt auf den Kopf des langen {p}.',
    '{p} überragt alle im Strafraum und kommt an die Flanke.', 'Für den großen {p} ist die Flanke von {a} genau richtig.', '{d} reicht {p} nur bis zur Schulter.',
    'Langer Ball auf den langen Mann: {p} köpft vor {d}.', '{a} sucht den Größten im Strafraum – {p}.', 'Ein Kopf größer als {d}: {p} ist an der Flanke.',
  ],
  b_ecke_header: [
    'Ecke von {a}, {p} läuft ein und köpft.', '{p} köpft die Ecke von {a} aufs Tor.', 'Die Ecke von {a} kommt, {p} trifft sie mit der Stirn.',
    'Gutes Timing von {p} bei der Ecke von {a}.', '{p} löst sich von {d} und köpft die Ecke.', 'Eckball {a}, Kopfball {p}.',
    '{p} verlängert die Ecke von {a} Richtung Tor.', '{p} steht am ersten Pfosten und köpft die Ecke.',
  ],
  b_ecke_jump: [
    'Ecke {a}, {p} springt hoch über {d}.', '{p} geht bei der Ecke von {a} am höchsten.', 'Die Ecke von {a} – {p} schraubt sich hoch.',
    '{p} hat den besten Sprung im Strafraum.', 'Bei der Ecke von {a} hängt {p} förmlich in der Luft.', '{d} springt, aber {p} springt höher.',
    'Ecke, {p} steigt über alle hinweg.', '{p} geht hoch und erwischt die Ecke von {a}.',
  ],
  b_ecke_strength: [
    'Gerangel bei der Ecke – {p} setzt sich gegen {d} durch.', '{p} schiebt {d} weg und erreicht die Ecke von {a}.', 'Die Ecke von {a} kommt, {p} ist im Zweikampf mit {d} stärker.',
    '{p} lässt sich bei der Ecke nicht abdrängen.', '{p} wühlt sich bei der Ecke nach vorn.', 'Mit Kraft an den Ball: {p} bei der Ecke von {a}.',
    '{d} hält, {p} reißt sich los und köpft.', 'Körper gegen Körper bei der Ecke – {p} gewinnt.', 'Ecke {a}, und {p} boxt sich gegen {d} durch.',
  ],
  b_ecke_height: [
    'Die Ecke von {a} geht genau auf den großen {p}.', '{p} nutzt seine Größe bei der Ecke von {a}.', 'Ecke, und der lange {p} ist da.',
    '{a} zielt auf den Größten – {p} kommt ran.', 'Bei der Ecke von {a} hat {p} einfach die Länge.', '{p} überragt {d} bei der Ecke.',
    'Ecke {a} – {p} streckt sich und erreicht den Ball.', 'Für {d} unerreichbar, für {p} genau richtig.', 'Der Turm im Strafraum: {p} nach der Ecke von {a}.',
  ],
  fail_aerial_header: [
    '{d} köpft den Ball vor {p} weg.', 'Kopfballduell: {d} ist besser im Timing als {p}.', '{d} klärt per Kopf, {p} kommt zu spät.',
    '{d} trifft den Ball sauber mit dem Kopf, {p} geht leer aus.', '{d} köpft weit aus dem Strafraum.', 'Kopfball {d}, {p} hat das Nachsehen.',
    '{d} steht richtig und köpft vor {p}.', '{d} ist im Luftkampf einfach zu gut für {p}.',
  ],
  fail_aerial_jump: [
    '{d} springt höher als {p} und klärt.', '{d} steigt hoch und köpft den Ball weg.', '{p} springt, {d} springt höher.',
    'Gegen die Sprungkraft von {d} hat {p} keine Chance.', '{d} ist in der Luft vor {p} am Ball.', '{d} hängt in der Luft und köpft weg.',
    '{d} geht hoch wie eine Feder, {p} bleibt unten.', '{d} gewinnt das Kopfballduell mit einem gewaltigen Sprung.',
  ],
  fail_aerial_strength: [
    '{d} drückt {p} im Luftkampf weg.', '{d} setzt den Körper ein, {p} kommt nicht an den Ball.', 'Im Gerangel hat {d} die Oberhand gegen {p}.',
    '{d} lässt sich von {p} nicht wegschieben und klärt.', '{p} wird von {d} aus dem Sprung gedrängt.', '{d} gewinnt das Luftduell mit Körpereinsatz.',
    '{d} schiebt {p} beiseite und köpft weg.', 'Robust verteidigt: {d} gegen {p}.', '{d} ist zu stark für {p} in der Luft.',
  ],
  fail_aerial_height: [
    '{d} ist einfach größer als {p} und klärt.', 'Der lange {d} kommt vor {p} an den Ball.', '{p} reicht nicht an den Ball, {d} schon.',
    '{d} nutzt seine Größe und köpft weg.', 'Gegen den Turm {d} hat {p} keine Chance.', 'Die Flanke ist zu hoch für {p}, {d} klärt.',
    '{d} überragt {p} und köpft den Ball heraus.', 'Größe zählt: {d} gewinnt das Kopfballduell.', '{d} streckt sich und ist vor {p} da.',
  ],
  fail_aerial_marking: [
    '{d} bleibt an {p} dran und klärt den Ball.', '{p} kann sich nicht von {d} lösen.', '{d} deckt {p} eng und köpft vor ihm.',
    '{d} lässt {p} nicht hochspringen.', '{p} findet keinen Platz, {d} ist immer da.', 'Gute Zuordnung: {d} hat {p} sicher.',
    '{d} steht direkt vor {p} und klärt.', '{d} nimmt {p} den Anlauf und den Ball.',
  ],
  fail_aerial_tired: [
    '{p} springt nicht mehr richtig hoch – {d} klärt.', 'Müde Beine bei {p}, {d} ist in der Luft vorn.', '{p} hat keine Kraft mehr für den Sprung.',
    '{d} gewinnt das Kopfballduell gegen den müden {p}.', '{p} kommt zu spät hoch, die Kräfte fehlen.', 'Die Müdigkeit kostet {p} das Luftduell.',
    '{p} springt halbherzig, {d} köpft weg.', '{d} ist frischer und gewinnt den Luftkampf.', '{p} bleibt am Boden, {d} klärt.',
  ],
  fail_claim_comm: [
    '{d} ruft „Ich hab ihn!“ und fängt den Ball sicher.', '{d} organisiert die Abwehr und pflückt die Flanke herunter.', 'Ein lauter Ruf von {d}, und die Hereingabe ist seine.',
    '{d} schickt seine Verteidiger weg und greift sich den Ball.', '{d} hat den Strafraum im Griff – Flanke abgefangen.', 'Klare Ansage von {d}, der dann selbst zupackt.',
    '{d} dirigiert die Abwehr und fängt den Ball vor {p}.', '{d} kommt heraus, alle machen Platz – sicher gefangen.',
  ],

  // --- Pässe ----------------------------------------------------------------------
  fail_intercept_antic: [
    '{d} riecht den Pass von {p} und fängt ihn ab.', 'Spielgespür: {d} weiß, wohin {p} passen will.', '{d} ist einen Schritt voraus und fängt den Ball von {p} ab.',
    '{d} geht in den Passweg und nimmt {p} den Ball weg.', '{d} hat den Pass von {p} kommen sehen.', '{p} spielt ab, {d} ist schon da.',
  ],
  fail_intercept_tired: [
    'Der Pass von {p} kommt viel zu langsam – {d} ist dazwischen.', '{p} spielt müde ab, {d} fängt den Ball ab.', 'Die Konzentration lässt nach: {p} spielt {d} in die Füße.',
    '{p} hat keine Kraft mehr für den scharfen Pass – abgefangen.', '{d} fängt den kraftlosen Pass von {p} ab.', 'Ein müder Querpass von {p}, {d} ist da.',
    '{p} kann nicht mehr genau spielen, {d} profitiert.', 'Der Pass von {p} verhungert, {d} hat ihn.', '{p} spielt ungenau, die Kräfte fehlen – {d} fängt ab.',
  ],

  // --- Abschluss -----------------------------------------------------------------------
  b_abpraller_handling: [
    '{k} lässt den Ball fallen – {p} ist da!', 'Der Ball rutscht {k} durch die Hände, {p} lauert.', '{k} faustet den Ball nur kurz weg, {p} nimmt ihn auf.',
    '{k} kann den Schuss nicht festhalten, der Ball springt zu {p}.', 'Ein Fehler von {k}: Der Ball prallt ab, {p} setzt nach.', '{k} klatscht den Ball nach vorn ab – {p} reagiert.',
    'Der Ball springt {k} von der Brust, {p} ist zur Stelle.', '{k} hat den Ball, dann wieder nicht – {p} schnappt ihn sich.',
  ],
  o_goal_cool: [
    '{p} lässt {k} aussteigen und schiebt ein – {score}!', 'Ganz ruhig: {p} legt den Ball an {k} vorbei. {score}.', '{p} wartet, bis {k} fällt, dann ist er drin. {score}!',
    'Abgeklärt vollendet {p} zum {score}.', '{p} schiebt den Ball lässig ins Eck. {score}.', 'Nervenstark: {p} bleibt cool vor {k}. {score}!',
    '{p} lupft den Ball über den herauseilenden {k}. {score}!',
  ],
  o_goal_power: [
    '{p} drischt den Ball ins Netz! {score}!', 'Eine Granate von {p}! {k} reagiert gar nicht erst. {score}!', 'Der Ball schlägt mit Wucht unter der Latte ein – {score}!',
    '{p} hämmert den Ball unhaltbar ins Tor. {score}!', 'Volley, mit voller Kraft – Tor durch {p}! {score}!', '{k} hat die Hand dran, aber der Schuss ist zu hart. {score}!',
    'Was für eine Wucht! {p} trifft zum {score}.', '{p} zieht ab, und das Netz bauscht sich. {score}!',
  ],
  o_saved_reflex: [
    '{k} reißt das Bein hoch und wehrt ab!', 'Instinktiv pariert {k}!', 'Aus kurzer Distanz – {k} ist trotzdem dran!',
    '?ecke {k} lenkt den Ball mit den Fingerspitzen über die Latte!', 'Ein Reflex, der Weltklasse ist – {k} hält!', '{k} hechtet und hält!', 'Unglaublich, wie {k} da noch hinkommt!',
  ],
  o_saved_k1v1: [
    '{k} macht sich ganz breit, {p} schießt ihn an.', '{k} wirft sich {p} vor die Füße und hat den Ball.', '{p} gegen {k} – und {k} gewinnt!',
    '{k} wartet bis zuletzt, {p} schießt ihn an.', '{k} kommt heraus und nimmt {p} den Winkel.', '{k} pariert im Eins-gegen-eins gegen {p}.',
    'Duell Mann gegen Mann: {k} bleibt Sieger gegen {p}.', '{p} will {k} umkurven, doch {k} ist dazwischen.',
  ],
  o_wide_nerves: [
    '{p} wird nervös und schießt daneben.', 'Der Druck ist zu groß – {p} verzieht.', '{p} zielt zu genau und trifft das Tor nicht.',
    '{p} hat zu viel Zeit – und schießt vorbei.', 'Die Nerven spielen {p} einen Streich – daneben.', '{p} zögert, schießt dann überhastet vorbei.',
    '{p} versagen die Nerven. Der Ball geht am Tor vorbei.', '{p} verkrampft im entscheidenden Moment.',
  ],
  o_over_nerves: [
    '{p} lehnt sich zurück – der Ball fliegt drüber.', 'Zu hektisch: {p} jagt den Ball über das Tor.', '{p} will zu viel und schießt drüber.',
    'Die Nerven flattern, der Ball fliegt über die Latte.', '{p} hat den Ball auf dem Fuß – und setzt ihn in den Himmel.', '{p} trifft den Ball nicht sauber, drüber.',
    'Der Druck ist zu groß: {p} schießt weit drüber.', '{p} bekommt den Schuss nicht runter.',
  ],
  o_saved_nerves: [
    '{p} schießt {k} genau in die Arme.', 'Zu zaghaft von {p} – {k} hält locker.', '{p} schießt halbherzig, {k} fängt.',
    '{p} zögert zu lange, {k} ist da.', 'Ohne Überzeugung: {p} trifft nur {k}.', '{p} schiebt den Ball direkt auf {k}.',
    'Die Nerven bei {p} – der Schuss ist leichte Beute für {k}.', '{p} traut sich nicht, {k} hält.', '{p} schießt viel zu schwach, {k} hat keine Mühe.',
  ],
  o_blocked_nerves: [
    '{p} wartet zu lange – der Schuss wird geblockt.', '{p} legt sich den Ball zu oft zurecht, ein Bein ist dazwischen.', 'Zu zögerlich: {p} wird geblockt.',
    '{p} sucht die perfekte Lücke und findet sie nicht – geblockt.', '{p} zögert, die Abwehr ist wieder da.', 'Die Unsicherheit von {p} nutzt die Abwehr – geblockt.',
    '{p} zieht zu spät ab, ein Verteidiger wirft sich dazwischen.', 'Zu viel nachgedacht: Der Schuss von {p} bleibt hängen.', '{p} schießt erst im zweiten Anlauf und wird geblockt.',
  ],
  // --- Abwehrhaltung (Engine P4, defAct) ---------------------------------------
  fail_tackle_slide: [
    'Grätsche von {d} – der Ball ist weg, {p} landet auf dem Rasen.',
    '{d} rutscht heran und spitzelt {p} den Ball weg.',
    'Was für eine Grätsche! {d} holt sich den Ball gegen {p}.',
    '{d} wirft sich in den Weg und trifft nur den Ball – {p} ist gestoppt.',
    'Mit langem Bein grätscht {d} {p} den Ball vom Fuß.',
    'Alles oder nichts – {d} grätscht, und es ist alles: Ball weg bei {p}.',
    '{d} kommt von der Seite angerauscht und grätscht {p} sauber ab.',
    'Rettende Grätsche von {d} – {p} hatte schon zum Sprint angesetzt.',
  ],
  fail_tackle_shoulder: [
    '{d} stellt den Körper rein, {p} verliert das Gleichgewicht und den Ball.',
    'Kein Durchkommen: {d} rempelt {p} fair vom Ball.',
    '{d} ist einfach der Kräftigere und schiebt {p} zur Seite.',
    'Körper gegen Körper – {d} gewinnt das Duell mit {p}.',
    '{d} lehnt sich gegen {p} und schirmt den Ball ab, bis der aufgibt.',
    'Ein kurzer Rempler von {d}, und {p} steht ohne Ball da.',
    '{d} geht mit voller Wucht rein – fair, aber {p} fliegt fast vom Platz.',
    'Schulterschluss mit Wirkung: {d} drängt {p} ab und holt den Ball.',
  ],
  fail_tackle_jockey: [
    '{d} läuft rückwärts mit, wartet auf den Fehler – und {p} macht ihn.',
    'Geduld zahlt sich aus: {d} bleibt stehen, {p} legt sich den Ball zu weit vor.',
    '{d} lässt sich nicht locken, begleitet {p} bis zur Linie und gewinnt den Ball.',
    '{p} sucht die Lücke, doch {d} steht immer richtig.',
    '{d} hält Abstand, nimmt {p} den Weg nach innen und stochert dann den Ball weg.',
    'Kein Risiko bei {d}: Er läuft mit, bis {p} keinen Platz mehr hat.',
    '{d} bleibt auf den Beinen, und {p} rennt sich an ihm fest.',
    'Clever verteidigt: {d} lässt {p} kommen und nimmt ihm im richtigen Moment den Ball ab.',
  ],
  b_beat_engage: [
    '{d} grätscht ins Leere, {p} ist auf und davon.',
    '{d} beißt an, {p} zieht den Ball im letzten Moment weg.',
    'Ein Haken, und {d} liegt am Boden – {p} ist durch.',
    '{d} will den Ball unbedingt, {p} spitzelt ihn an ihm vorbei.',
    'Übermotiviert: {d} geht drauf, {p} nutzt den Schwung und ist vorbei.',
    '{d} springt in den Zweikampf, {p} tunnelt ihn eiskalt.',
    'Zu ungestüm von {d}: {p} lässt ihn stehen und hat Platz.',
    '{d} geht zu früh drauf, und schon ist {p} an ihm vorbei.',
  ],
  b_beat_jockey: [
    '{d} weicht zurück und zurück – {p} hat genug Zeit zum Zielen.',
    'Niemand greift an: {d} begleitet {p} nur bis an den Strafraum.',
    '{d} hält Abstand – vielleicht zu viel, {p} findet die Lücke.',
    '{p} täuscht an, {d} bleibt passiv – Platz für den Abschluss.',
    '{d} läuft brav nebenher, doch {p} zieht einfach ab.',
    '{d} wartet zu lange, {p} schafft sich mit einem Schritt den Raum.',
    'Kein Zweikampf, kein Druck: {p} kann sich in Ruhe den Ball zurechtlegen.',
    '{d} stellt sich nur in den Weg, {p} geht einfach daran vorbei.',
  ],
};
