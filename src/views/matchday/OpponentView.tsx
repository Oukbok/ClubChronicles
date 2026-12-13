// =============================================================================
// AUFSTELLUNG › GEGNER (Wunsch Pascal; früher Kategorie „Spieltag“): alles über
// den nächsten Gegner in Liga, Pokal, Europapokal oder Supercup.
// Aufbau nach Wahl Pascal 13.12.2026 (opponent-page-mockups/03 „Foto-Kopf“):
// oben ein Stadionbild über die ganze Breite (Wappen, Termin, Platz/Stärke/Tore/
// direkter Vergleich, Form), darunter drei Boxen – Kräftevergleich + direkter Vergleich |
// Grundordnung auf einem liegenden Feld (Grün und Marker wie die eigene Taktik) + Spielweise
// in Kästchen | gefährlichste Spieler mit Gesicht + Ausfälle.
// Platz/Tore/Form kommen aus dem Vereinsprofil (game/clubProfile.ts), also aus der Liga des
// Gegners – auch bei Europapokal-Gegnern aus dem Ausland.
// Bausteine in opponent/parts.tsx, CSS `.opx-*` in 28-opponent.css. Daten: game/opponentView.ts.
// =============================================================================
import { shownPlayer } from '../../game/knowledge';
import { getFormation } from '../../data/formations';
import { COMP_DE } from '../office/career/parts';
import type { Game } from '../../game/state';
import type { Screen } from '../../shell/navigation';
import { absences, h2hSummary, nextOpponent, oppName, oppStrength, unitCompare } from '../../game/opponentView';
import { buildClubProfile } from '../../game/clubProfile';
import { coachOfClub } from '../../game/worldCoaches';
import { DashBox, DashPage, Empty } from '../../ui/DashPage';
import { fmtDateShort } from '../../ui/format';
import { LevelBoxes } from '../../ui/StepBoxes';
import { resolveLineup } from '../../engine/match/team';
import { seasonYearOf } from '../../engine/match/era';
import { yearOf } from '../../engine/economy';
import { extrasOf } from '../../engine/stadiumExtras';
import { stadiumKindOf, stadiumPhoto } from '../../data/prematchImages';
import { squadOf } from '../shared';
import { DangerFace, OppPitch, OppStage, UnitBars, type PitchDot } from './opponent/parts';
import { useMemo, type ReactNode } from 'react';
import { TAC_STYLE_DE } from '../categoryDashboards';
import { bestEleven } from '../../game/knownMoney';
import { EstAvg } from '../../components/EstValue';

/** Mentalität als Stufe 1–5 (Konter … Sehr offensiv, wie die Taktikseite). */
const STYLE_LV: Record<string, number> = { counter: 1, defensive: 2, balanced: 3, attacking: 4, veryAttacking: 5 };
const LV_DE = ['', 'Sehr niedrig', 'Niedrig', 'Mittel', 'Hoch', 'Sehr hoch'];
const lv = (v: number | undefined) => Math.max(1, Math.min(5, Math.ceil((v ?? 50) / 20)));

export function OpponentView({ g }: { g: Game; onGoto: (s: Screen) => void; onWatch: (id: string) => void }) {
  const me = g.managedClubId;
  const myClub = g.clubs[me];
  const nx = nextOpponent(g);
  const oppId = nx?.opp ?? null;
  const opp = oppId ? g.clubs[oppId] : undefined;
  const oppCoach = oppId ? coachOfClub(g, oppId) : undefined; // auch Vereine ohne vollen Kader (game/worldCoaches.ts)
  const full = !!opp && opp.playerIds.length > 0;
  const name = oppId ? oppName(g, oppId) : '';
  const today = g.calendar.currentDate;
  // Vereinsprofil: Platz/Tore/Form aus der Liga des Gegners (auch Ausland, Sim-Vereine).
  const prof = useMemo(() => { try { return oppId ? buildClubProfile(g, oppId) : null; } catch { return null; } }, [oppId, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const oppSquad = oppId ? squadOf(g, oppId).map((p) => shownPlayer(g, p)) : []; // Schätzung (game/knowledge.ts)
  const mySquad = squadOf(g);
  const h2h = oppId ? h2hSummary(g, oppId) : null;
  const units = oppId ? unitCompare(g, oppId) : null;
  const out = oppId ? absences(g, oppId) : [];
  const t = opp?.tactics;
  const year = seasonYearOf(today);
  // Gefährlichste Spieler = stärkste Feldspieler (ein Torwart ist kein „gefährlicher“ Gegenspieler).
  const danger = [...oppSquad].filter((p) => p.naturalPosition !== 'TW').sort((a, b) => b.overall - a.overall).slice(0, 3);
  const dangerIds = new Set(danger.map((p) => p.id));
  // Grundordnung des Gegners: voraussichtliche Elf auf den Slots seiner Formation
  const dots = useMemo<PitchDot[]>(() => {
    if (!opp || !full) return [];
    try {
      const lu = resolveLineup(opp, g.players, false, 0, { year });
      const slots = lu.slots ?? getFormation(lu.formation).slots;
      return lu.xi.map((x) => {
        const s = slots.find((sl) => sl.id === x.slot);
        return { id: x.p.id, x: s ? 6 + s.x * 0.88 : 50, y: s ? 4 + s.y * 0.92 : 60, pos: x.pos, name: x.p.lastName || x.p.fullName, hl: dangerIds.has(x.p.id) };
      });
    } catch { return []; }
  }, [oppId, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const hurt = new Map(out.map((o) => [o.p.id, o.why]));
  const homeClub = nx ? g.clubs[nx.home ? me : nx.opp] : undefined;
  const venue = nx ? (nx.home ? myClub.stadium.name : opp?.stadium.name ?? '') : '';
  const mYear = nx ? yearOf(nx.date) : year;
  const photo = stadiumPhoto(stadiumKindOf(homeClub?.stadium.capacity ?? 0, homeClub ? extrasOf(homeClub, mYear).track : false, mYear), mYear);

  const figs: { label: string; value: ReactNode; sub?: ReactNode }[] = [];
  if (oppId) {
    if (prof?.tablePosition) figs.push({ label: 'Platz', value: `${prof.tablePosition}.`, sub: prof.divisionLabel });
    figs.push({
      label: 'Ø Stärke Elf',
      value: full ? <EstAvg e={bestEleven(g, oppSquad)} color={false} /> : oppStrength(g, oppId),
      sub: <>du {bestEleven(g, mySquad).avg}</>,
    });
    if (prof?.goals && prof.played) figs.push({ label: 'Tore', value: prof.goals, sub: `${prof.played} ${prof.played === 1 ? 'Spiel' : 'Spiele'}` });
    if (h2h && h2h.w + h2h.d + h2h.l > 0) figs.push({ label: 'Direkter Vergleich', value: `${h2h.w}-${h2h.d}-${h2h.l}`, sub: 'S-U-N aus deiner Sicht' });
  }
  const notFull = <Empty icon="watchlist">{name}: keine Kaderdaten – geschätzte Stärke {oppId ? oppStrength(g, oppId) : '–'}.</Empty>;
  const none = <Empty icon="schedule">Kein Gegner angesetzt.</Empty>;
  const playRows: [string, number, string][] = t ? [
    ['Ausrichtung', STYLE_LV[t.style] ?? 3, TAC_STYLE_DE[t.style] ?? t.style],
    ['Tempo', lv(t.tempo), LV_DE[lv(t.tempo)]],
    ['Pressing', lv(t.pressing), LV_DE[lv(t.pressing)]],
    ['Abwehrlinie', lv(t.defensiveLine), LV_DE[lv(t.defensiveLine)]],
  ] : [];

  return (
    <DashPage rows={2} className="opx-page">
      <DashBox title="Nächstes Spiel" bare span={3} className="pk-box opx-head">
        <OppStage g={g} nx={nx} photo={photo} venue={venue} figs={figs} form={oppId ? prof?.form : undefined} />
      </DashBox>

      <DashBox title="Kräftevergleich" info="mannschaftsteile" right={units ? `Ø ${bestEleven(g, mySquad).avg} : ${full ? bestEleven(g, oppSquad).avg : oppStrength(g, oppId!)}` : undefined} className="opx-ana">
        {oppId ? full && units ? (
          <>
            <UnitBars units={units} me={myClub.name} opp={name} />
            <div className="dsec">Direkter Vergleich</div>
            {h2h && h2h.last.length > 0 ? (
              <div className="opx-rows">
                {h2h.last.map((x, i) => (
                  <div key={i} className="opx-row">
                    <span className="opx-dim">{fmtDateShort(x[1]).dmy}</span>
                    <span>{COMP_DE[x[2]] ?? x[2]}</span>
                    <b className={x[4] > x[5] ? 'w' : x[4] < x[5] ? 'l' : ''}>{x[4]}:{x[5]}</b>
                  </div>
                ))}
              </div>
            ) : <div className="dnote">Erstes Pflichtspiel gegeneinander.</div>}
          </>
        ) : notFull : none}
      </DashBox>

      <DashBox title={t ? `Grundordnung · ${getFormation(t.formation).label}` : 'Grundordnung'} info="mentalitaet" right={oppCoach ? `Trainer ${oppCoach.name}` : undefined} className="opx-plays">
        {t ? (
          <>
            {dots.length > 0 && <div className="opx-pitchwrap"><OppPitch dots={dots} /></div>}
            <div className="opx-rows opx-style">
              {playRows.map(([k, v, txt]) => (
                <div key={k} className="opx-row">
                  <span>{k}</span>
                  <LevelBoxes level={v} of={5} tone="plain" />
                  <b>{txt}</b>
                </div>
              ))}
            </div>
          </>
        ) : oppId ? notFull : none}
      </DashBox>

      <DashBox title="Gefährlichste Spieler" right="Stärke" className="opx-danger-box">
        {oppId ? full ? (
          <>
            <div className="opx-dfaces">{danger.map((p) => <DangerFace key={p.id} club={opp!} p={p} hurt={hurt.get(p.id)} />)}</div>
            <div className="dsec">Fehlen</div>
            {out.length ? (
              <div className="opx-rows">
                {out.slice(0, 4).map((o) => (
                  <div key={o.p.id} className="opx-row opx-out">
                    <span translate="no">{o.p.fullName} · {o.p.naturalPosition}</span>
                    <span className="opx-hurt">{o.why}</span>
                  </div>
                ))}
              </div>
            ) : <div className="dnote">Alle Spieler stehen zur Verfügung.</div>}
          </>
        ) : notFull : none}
      </DashBox>
    </DashPage>
  );
}
