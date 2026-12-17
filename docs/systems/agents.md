# Spielerberater

Wunsch Pascal 12/2026: Berater sind eigene Personen mit Charakter, Provision und Einfluss; ihr Einfluss wächst über die Epochen (1975 kaum, nach Bosman mächtig, ab 2010 Superberater). Passt zum Kern „Zeitreise mit Regelwandel“ und bringt Spannung in Verträge.

## Dateien
- `src/data/agents.ts` – Arten (`anwalt`, `manager`, `berater`, `agentur`, `super`) mit Charakter-Spannen und Provisions-Faktor, Zielgröße des Pools je Jahr `agentTargets`, Epochen-Einfluss `agentEraPower`, Agenturnamen (frei erfunden), Wörter für Charakter/Verhältnis.
- `src/game/agents.ts` – Pool `g.agents` (`AgentWorld`, optional im Spielstand), Zuordnung, Wirkung, Verhältnis.
- `src/game/agentOffers.ts` – Angebote über das Newscenter, Heilen zerrütteter Verhältnisse. `src/game/agentTalk.ts` – „Berater wechseln“ im Spielergespräch. `src/components/player/AgentLine.tsx` – Zeile im Profil + Hover-Text.
- Test `npm run test:agents` (`tests/agents-test.ts`).
- Wiki-Artikel `agents` („Spielerberater“, Kategorie Kader), Querverweis in `transfers-wishes`.

## Pool
- `ensureAgents(g)` legt den Pool beim ersten Zugriff an und zieht ihn einmal je Kalenderjahr nach (`stepYear`): Verhältnis kühlt ab (× 0,85), Netzwerk schwankt leicht, Rente ab 68 bzw. 3 % Zufall, Überhang einer Art geht schneller (30 %). Danach Aufstiege (Agentur → Superberater ab Netzwerk 70, Berater → Agentur ab 50, Manager → Berater ab 1994) und Auffüllen auf `agentTargets`. Fester Zufall aus Jahr und Zähler (kein `Math.random`), gleicher Start = gleicher Pool.
- Größe: 1975 8, 1997 45, 2020 59 aktive Berater; Rentner bleiben 10 Jahre in der Liste.
- Keine Migration nötig: alte Spielstände bekommen den Pool beim ersten Zugriff.

## Wer vertritt wen?
- Ob ein Spieler einen Berater hat, bleibt `hasAgent` (engine/playerWishes.ts: 1975 rund 6 % der Profis, 1997 rund 75 %, später fast alle).
- `agentFor(g, p)`: fest gespeichert in `clients` (eigene Spieler automatisch, fremde mit `bindAgent` beim Beginn eines Gesprächs), sonst deterministisch aus der Spieler-ID gewichtet nach Art und Stärke (`tierWeight`: Superberater nur ab Stärke 80, vor allem ab 84; Agenturen bevorzugt ab 72). Zwischenspeicher je Poolstand.

## Wirkung (`agentTerms`)
- Forderung: Verlängerung `1,10 + Gier·0,10 + Zufall·0,02 + Einfluss·0,03`, Wechsel `1,12 + Gier·0,12 + Zufall·0,03 + Einfluss·0,04` (Mittel wie die frühere Pauschale), × `(1 − Verhältnis/1500)`.
- Provision: Epochen-Satz `agentShare` × Art (Anwalt 0,8 … Superberater 1,6) × `(0,8 + Gier/250)` × `(1 − Verhältnis/500)`.
- Geduld: `Verhältnis/10 − (Druck − 50)/8` Punkte (Verlängerung auf die Startgeduld, Transfer 60–100).
- Bluff mit angeblichen Interessenten (Verlängerung): `0,08 + Druck/300 + (100 − Seriosität)/350 + Geldgier/500`.
- Eingebunden in `game/playerWishesGame.ts` `wishesFor` (→ `wageDemand(…, ag)`, gilt auch für KI-Käufer ohne Verhältnis), `game/contractTalk.ts` `renewCtx`/`openRenewal`, `game/transferTalks.ts` `startTalk`, KI-Handgelder in `game/signingFees.ts` unverändert pauschal.
- Absage: `agentBlocks` = Verhältnis ≤ −60 und Einfluss ≥ 0,7 → `game/transferRefusal.ts` sagt sofort ab, erster Grund nennt den Berater, Fenster „Berater … am Telefon“.

## Verhältnis zu dir (−100 … +100, `noteAgent`)
- **Gebündelt je Manager** (Projektregel 12/2026, Vorbereitung Mehrspieler): `AgentWorld.desks[managerKey(g)]` = `AgentDesk` mit `rel`, `log` (je Berater die letzten 12 Ereignisse), `deals`, `offers` (laufendes Fenster), `switched`/`boost` (Beraterwechsel). Zugriff nur über `deskOf`/`relOf`/`dealsWith`; `managerKey` liefert heute `m0`. Teil-1-Stände mit `Agent.rel`/`log` zieht `migrateAgentDesk` (in `ensureAgents`, idempotent) um.
- Einigung bei Verlängerung/Wechsel: +6 mit voller Provision, sonst +3; zählt als Deal (`noteDeal`).
- Gescheiterte Gespräche: −5 (Beleidigung −9), beim Wechsel −4/−8.
- Zufallsereignis „Berater fordert mehr Geld“ (engine/randomEvents.ts, Absender mit Namen/Agentur aus `game/eventsGame.ts`): erhöhen +8, Transferliste +2, ablehnen −6.
- Abkühlen je Jahr × 0,85; zerrüttet heilt zusätzlich +2 je Monat bis 0 (`game/agentOffers.ts`, damit Superberater den Spielspaß nicht dauerhaft verderben – Wunsch Pascal).

## Angebote (`game/agentOffers.ts`, täglich aus `game/day.ts`)
- Ab 1988, geprüft montags und donnerstags. Zeiten `offerPhase`: Fenster (Juli, August, Januar), früh (Juni, ab 10.12., nur Einfluss ≥ 0,55), ab 1996 Februar–Mai Hinweise auf Klienten mit Vertragsende ≤ 6 Monate.
- Chance je Prüftag `offerChance` = 0,09 × Epoche (0,5/0,85/1) × (1 + 0,15 je Deal, höchstens 6) × 0,75^Angebote im Fenster. Gemessen Sommer 2005: 2 Angebote.
- Kandidaten: fremder Spieler eines deutschen Vereins, ≤ 32, mit Berater (Verhältnis > −40), Stärke ≥ schwächster Stammspieler seines Bereichs + 2, Ablöse ≤ 110 % Transferbudget (außer ablösefrei), Gehalt passt in den Rahmen; dann `wishesFor`: Reiz ≥ 52, keine Absage. Gewicht Einfluss × (1 + 0,6 je Deal) × Verhältnis × Abstand zum Stammspieler. Kein Spieler zweimal je Fenster.
- Nachricht im Newscenter (`agent_offer`, Frist 7 Tage, Standard „Kein Interesse“), Zusage → `startTalk` (+10 Geduld, Verhältnis +2).
- Nicht im Sim-Autopiloten (`simAutoManage`).

## Berater wechseln (`game/agentTalk.ts`)
- Thema im Spielergespräch (`views/squad/talk/PlayerTalkModal.tsx`, nach den Rollenthemen), nur eigener Spieler mit Berater und Anlass (Gier ≥ 60, Verhältnis ≤ −20 oder gescheiterte/gesperrte Verlängerung), einmal je 365 Tage.
- Chance `switchChance` = 0,12 + (Gier − 45)/110 + (Professionalität − 50)/220 + (Loyalität − 50)/250 − (Geldgier − 50)/220 + (100 − Seriosität)/400 + (Glaubwürdigkeit − 60)/400 − Einfluss · 0,18, begrenzt 5–85 %.
- Erfolg: neuer Berater (seriös, gutes Verhältnis zu dir, kein Superberater), alter −12, neuer +6, Sperre und gescheitertes Gespräch gelöscht, Bonus 120 Tage (`agentBoost` → `renewCtx`: Forderung × 0,96, Geduld +15). Misserfolg: Vertragszufriedenheit −5, alter Berater −8. Zählt als Einzelgespräch.

## Anzeige
- Spielerprofil › Vertragsstatus: Zeile „Berater“ (`components/player/AgentLine.tsx`, Hover `agentTipText`: Art, Agentur, Charakterwörter, Einfluss, Verhältnis, gemeinsame Abschlüsse; Text `PROFILE_TIP.berater`). Wunsch Pascal: dezent, Eigenschaften beim Hovern, keine eigene Seite.
- Verhandlungstisch (`screens/contract/ContractPlayer.tsx`): Zeile unter Position/Alter mit Art und Namen, gleicher Hover; Sprecher mit Namen (`agentLabelOf` → Slots `{agent}`/`{Agent}` in `data/contractTalkLines.ts`), Kräfteverhältnis zeigt Charakter und Verhältnis; Transfergespräch nennt Berater und Verhältnis im Verlauf.


## Aus CLAUDE.md übernommen (17.12.2026)
Diese Zeilen standen bis 17.12.2026 in CLAUDE.md und gelten weiter.

- Spielerberater: Personen mit Charakter/Provision/Verhältnis zu dir (je Manager gebündelt), Pool je Epoche bis zu Superberatern, Angebote im Newscenter, Beraterwechsel im Spielergespräch (`game/agents.ts`, `agentOffers.ts`, `agentTalk.ts`) → `docs/systems/agents.md`
