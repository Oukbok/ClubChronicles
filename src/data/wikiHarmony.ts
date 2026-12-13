// =============================================================================
// Wiki-Artikel „Harmonie“ (Wunsch Pascal: Verbindungen zwischen den Nachbarn der
// Aufstellung). Rechnung: engine/harmony.ts, engine/harmonyPersonal.ts,
// Nachbarn: engine/lineupLinks.ts, Ablauf: game/harmonyGame.ts.
// =============================================================================
import type { WikiArticle } from './wiki';

export const HARMONY_WIKI: WikiArticle = {
  id: 'harmony',
  category: 'tactics',
  title: 'Harmonie',
  keywords: ['harmonie', 'chemie', 'verbindung', 'nachbarn', 'blind', 'fremd', 'reibung', 'streit', 'freundschaft', 'sprache', 'mentor', 'zusammenspiel', 'außenbahn', 'seitenpartner'],
  body: `## Wer nebeneinander spielt, muss sich verstehen
Wählst du auf der Taktik-Seite (**Aufstellung › Taktik**) einen Spieler aus, siehst du seine **Verbindungen** als grüne Linien (rot bei Reibung) mit der Stufe auf der Linie; der Reiter **Harmonie** rechts nennt je Nachbar die Gründe und zeigt Zusammenspiel, Vergangenheit und Persönliches als Balken. Verbunden ist er mit den Spielern in seiner Nähe. Auf den Außenbahnen gehört immer der Partner derselben Seite dazu – der Außenverteidiger und sein Vordermann. Jede Verbindung hat eine Stufe:

| Stufe | Bedeutung | Wirkung auf beide Spieler |
| --- | --- | --- |
| **Blind** | Die beiden verstehen sich ohne hinzusehen. | +2,5 bis +3 % Stärke |
| **Gut** | Gut aufeinander abgestimmt. | +1 bis +2 % |
| **Okay** | Sie kommen miteinander zurecht. | kaum (höchstens ±0,4 %) |
| **Fremd** | Sie kennen die Laufwege des anderen noch nicht. | −0,5 bis −1 % |
| **Reibung** | Zwischen den beiden knirscht es. | −3 %, dazu mehr Fehlpässe untereinander |

Die Harmonie gilt immer für **ein Paar**. Sie ist etwas anderes als die *Eingespieltheit*, die misst, wie gut die ganze Mannschaft deine Taktik beherrscht.

**Gut** und **Blind** muss man sich verdienen. In einer normalen Elf sind die meisten Verbindungen **Okay**, Neuzugänge und Spieler, die selten zusammen auflaufen, sind **Fremd**. **Gut** gibt es erst nach rund einer Saison direkt nebeneinander – und nur, wenn die beiden sich menschlich nicht im Weg stehen. **Blind** verlangt mehrere Jahre Seite an Seite und eine echte persönliche Bindung, etwa Landsleute, Freunde oder Mentor und Schützling. Wer sich privat nicht grün ist, bleibt bei **Okay**, auch nach hundert gemeinsamen Spielen.

Manchmal klickt es aber sofort: Selten haben zwei Spieler vom ersten Training an einen **Draht** zueinander. Sie sind ohne gemeinsame Spiele gleich **Gut**, nebeneinander werden sie mit der Zeit **Blind**. Landsleute in der Fremde und echte Mannschaftsspieler finden öfter so zueinander, zwei Alphatiere oder Hitzköpfe nie. Nur eine fehlende gemeinsame Sprache bremst auch sie.

### Wer ist Nachbar?
Nachbarn sind die Spieler, zwischen denen kein Dritter steht – egal in welcher Formation und auch, wenn du Spieler frei auf dem Feld verschiebst. Der Torwart hängt an seinen Innenverteidigern bzw. am Libero, nie am Sturm. Jeder Feldspieler hat zwei bis sechs Nachbarn.

### Woraus die Harmonie entsteht
Drei Dinge zählen, das erste am meisten:

- **Zusammenspiel (gut die Hälfte).** Gemeinsame Minuten in Pflichtspielen für deinen Verein. Es zählen vor allem Spiele **direkt nebeneinander** – stehen die beiden weiter auseinander, zählt ein gemeinsames Spiel nur zu einem Drittel. Nach etwa 30 Spielen nebeneinander sind knapp zwei Drittel erreicht, nach rund 90 fast alles. Gemeinsames Training bringt wenig. Ein **Trainingslager** gibt einen kleinen Schub.
- **Gemeinsame Vergangenheit (ein Siebtel).** Jahre im selben Verein – auch bei **früheren Vereinen** –, dieselbe Jugend und gemeinsame Länderspiele. Holst du zwei Spieler, die sich von früher kennen, fangen sie nicht bei null an.
- **Persönliches (knapp ein Drittel).** Ob zwei Spieler als Menschen miteinander können:
  - **Sprache:** Landsleute verstehen sich sofort. Ein Neuzugang aus dem Ausland braucht etwa **zwei Jahre**, bis die Sprache sitzt – so lange leidet die Abstimmung mit allen, die seine Sprache nicht sprechen. Anpassungsfähige Spieler und verwandte Sprachen lernen schneller. Es zählt nur die Sprache, nichts sonst an der Herkunft.
  - **Mentor:** Ein Erfahrener ab 30 und ein Junger bis 22 auf verwandter Position passen gut zusammen, wenn der Ältere ein Vorbild ist.
  - **Charakter:** Zwei ruhige Typen oder zwei Mannschaftsspieler passen. Zwei Alphatiere, zwei Hitzköpfe oder Musterprofi und Lebemann reiben sich. Dazu kommt eine persönliche Note: Manche mögen sich einfach, andere nicht.
  - **Konkurrenz:** Zwei ehrgeizige Spieler, die um denselben Platz kämpfen, sind selten Freunde. Dasselbe gilt für den Kapitän und einen, der die Binde selbst will.
  - **Freundschaft und Streit** (siehe unten).

Zu jeder Verbindung nennt dir das Spiel die wichtigsten Gründe in ein bis drei Sätzen.

### Freundschaft und Streit
Selten passiert etwas zwischen zwei Spielern:

- **Freundschaft** entsteht bei Zimmerkollegen im Trainingslager, nach einer Meisterschaft oder an einem Mannschaftsabend. Sie hält über Jahre.
- **Streit** entsteht nach öffentlicher Kritik nach einer hohen Niederlage, aus Neid, wenn ein Neuzugang deutlich mehr verdient als der bisherige Spitzenverdiener, oder nach einer Rangelei im Training. Solange er schwelt, gilt für das Paar **Reibung** – egal wie lange die beiden schon zusammen spielen.

Ein Streit legt sich nach einigen Monaten von selbst. Ein **Teamevent** (Kader › Kabine) beendet ihn oft früher, ebenso ein beruhigendes **Einzelgespräch** mit einem der beiden. Ein Streit aus der Kabine zählt genauso. Über Streit und Freundschaft zwischen Stammspielern informiert dich der Co-Trainer – höchstens ein paar Mal je Saison.

### Wenn Spieler lange nicht zusammen spielen
Nach etwa fünf Monaten ohne gemeinsamen Einsatz lässt das Zusammenspiel langsam nach, um etwa ein Drittel je Jahr. Ein kleiner Rest aus den gemeinsamen Jahren bleibt immer.

### Wirkung im Spiel
Jede Verbindung gibt **beiden** Spielern einen kleinen Zuschlag oder Abzug auf ihre Stärke (Tabelle oben, innerhalb einer Stufe fließend). Für einen Spieler zählt der **Durchschnitt** seiner Verbindungen, höchstens ±3 %. Der Wert wirkt auf alles, was er im Spiel tut. Nach einer Auswechslung wird neu gerechnet. Das gilt für alle Vereine gleich.

### So förderst du die Harmonie
- **Lass Paare zusammen spielen** – am besten nebeneinander. Wer ständig rotiert, hat lauter fremde Nachbarn.
- Stelle einen Neuzugang neben Spieler, die seine **Sprache** sprechen oder ihn von früher kennen.
- Fahr ins **Trainingslager**: Der ganze Kader rückt zusammen.
- Stelle Spieler mit **Reibung** nicht nebeneinander, bis der Streit beigelegt ist – oder schlichte ihn.
- Achte auf die **Menschen**: Zwei, die sich nicht riechen können, werden auch nach vielen Spielen nebeneinander nicht mehr als **Okay**.
- Halte eine eingespielte Achse zusammen. Jeder Verkauf reißt mehrere Verbindungen auf einmal ab.`,
};
