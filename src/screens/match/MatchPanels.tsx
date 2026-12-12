// =============================================================================
// Seitenteile des Textmodus: Statistik (zeitgemäß) und Taktik (Ausrichtung; Zurufe in board/Sideline.tsx).
// Aufstellung: board/LineupBoard.tsx, Druckphasen: Zeitleiste in board/Stage.tsx.
// =============================================================================
import { useMemo, type CSSProperties } from 'react';
import type { MatchSim } from '../../engine/match/sim';
import { stageColors } from './board/teamColors';
import type { TeamState } from '../../engine/match/state';
import { MENTALITY_LABEL, type Mentality, type Side } from '../../engine/match/types';

import { decSep } from '../../i18n';
// -----------------------------------------------------------------------------
// Statistik (nur, was es in der jeweiligen Zeit schon gab)
// -----------------------------------------------------------------------------

function liveKm(sim: MatchSim, t: TeamState): number {
  const kmPerMin = sim.year < 1985 ? 0.088 : sim.year < 2000 ? 0.1 : sim.year < 2012 ? 0.112 : 0.118;
  const now = sim.minute;
  let km = 0;
  for (const m of t.players) {
    if (!m.started && m.minuteIn === 0 && !m.onPitch) continue;
    const mins = Math.max(0, (m.minuteOut ?? now) - m.minuteIn);
    const a = m.p.attributes;
    const work = m.group === 'GK' ? 0.5 : 0.82 + (a.workRate / 100) * 0.22 + (a.stamina / 100) * 0.1;
    km += mins * kmPerMin * work;
  }
  return km;
}

/** `seq`: Stand nach diesem Ereignis (Textmodus: zuletzt fertig erzählte Zeile), ohne = aktueller Stand. */
export function StatsPanel({ sim, seq }: { sim: MatchSim; seq?: number }) {
  // Balken in den Vereinsfarben (Wunsch Pascal 7.12.2026), ohne Werte auf beiden Seiten grau.
  const colors = useMemo(() => stageColors(sim.home.club, sim.away.club, 'light'), [sim.home.club, sim.away.club]);
  // Zählwerte (Schüsse, Ecken, Fouls, Karten …) so weit, wie der Ticker sie erzählt hat; Ballbesitz/Pässe laufen mit.
  const snap = seq == null ? null : sim.statsAt(seq);
  const H = snap ? { ...sim.home.stats, ...snap.home } : sim.home.stats;
  const A = snap ? { ...sim.away.stats, ...snap.away } : sim.away.stats;
  const av = sim.era.stats;
  const goals = snap ? snap.goals : sim.score();
  const possT = H.possession + A.possession || 1;
  const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
  const rows: [string, number | string, number | string, number, number][] = [];
  const add = (label: string, h: number, a: number, fmt: (v: number) => string = (v) => String(Math.round(v))) =>
    rows.push([label, fmt(h), fmt(a), h, a]);
  add('Tore', goals[0], goals[1]);
  if (av.xg) add('xGoals', H.xg, A.xg, (v) => v.toFixed(2).replace('.', decSep()));
  if (av.possession) add('Ballbesitz', pct(H.possession, possT), pct(A.possession, possT), (v) => `${v} %`);
  add('Torschüsse', H.shots, A.shots);
  if (av.shotsOnTarget) add('Aufs Tor', H.shotsOnTarget, A.shotsOnTarget);
  if (av.bigChances) add('Großchancen', H.bigChances, A.bigChances);
  if (av.passes) {
    add('Pässe', H.passes, A.passes);
    add('Passquote', pct(H.passesOk, H.passes), pct(A.passesOk, A.passes), (v) => `${v} %`);
  }
  if (av.duels) add('Zweikämpfe gewonnen', pct(H.duelsWon, H.duels), pct(A.duelsWon, A.duels), (v) => `${v} %`);
  if (av.duels) add('Luftduelle gewonnen', pct(H.aerialsWon ?? 0, H.aerials ?? 0), pct(A.aerialsWon ?? 0, A.aerials ?? 0), (v) => `${v} %`);
  if (av.passes) add('Flanken', H.crosses ?? 0, A.crosses ?? 0);
  if (av.distance) add('Laufleistung', liveKm(sim, sim.home), liveKm(sim, sim.away), (v) => `${v.toFixed(1).replace('.', decSep())} km`);
  add('Ecken', H.corners, A.corners);
  add('Fouls', H.fouls, A.fouls);
  add('Abseits', H.offsides, A.offsides);
  add('Gelbe Karten', H.yellow, A.yellow);
  if (H.red || A.red) add('Rote Karten', H.red, A.red);
  if (H.saves || A.saves) add('Paraden', H.saves, A.saves);
  return (
    <div className="ms-stats" style={{ '--st-h': colors[0], '--st-a': colors[1] } as CSSProperties}>
      {rows.map(([label, hs, as, h, a]) => {
        const tot = h + a;
        return (
          <div key={label} className="ms-stat">
            <div className="ms-stat-v"><b>{hs}</b><span>{label}</span><b>{as}</b></div>
            <div className="ms-stat-bar">
              {tot > 0 ? <>
                {h > 0 && <span className="h" style={{ width: `${(h / tot) * 100}%` }} />}
                {a > 0 && <span className="a" style={{ width: `${(a / tot) * 100}%` }} />}
              </> : <span className="z" />}
            </div>
          </div>
        );
      })}
      {sim.year < 1992 && <div className="ms-note">Ballbesitz und weitere Werte werden in dieser Zeit noch nicht erfasst.</div>}
    </div>
  );
}

// -----------------------------------------------------------------------------
// Taktik (Ausrichtung; die Zurufe stehen in der Box „Seitenlinie“, board/Sideline.tsx)
// -----------------------------------------------------------------------------

export function TacticsPanel({ sim, side, act }: { sim: MatchSim; side: Side; act: (fn: () => unknown) => unknown }) {
  const t = sim.team(side);
  const closed = sim.finished || sim.phase === 'shootout';
  return (
    <div className="ms-tactics">
      <div className="ms-sec">Ausrichtung</div>
      <div className="ms-ment">
        {([-2, -1, 0, 1, 2] as Mentality[]).map((m) => (
          <button key={m} className={`ms-chip ${t.mentality === m ? 'on' : ''}`} disabled={closed}
            onClick={() => act(() => sim.setMentality(side, m))}>{MENTALITY_LABEL[m]}</button>
        ))}
      </div>
      <div className="ms-note">Zurufe gibst du in der Box „Seitenlinie“ rechts daneben.</div>
    </div>
  );
}
