// =============================================================================
// Taktik-Seite, rechte Spalte, Box „Übersicht“ (Wahl Pascal 13.12.2026: Mockup 05 „Wirkung Plus/Minus“):
//   • Wirkung je Drittel: was die Taktik bringt (grün) und riskiert (rot), Kästchen −2 … +2 wie im
//     Fenster je Anweisung, darunter klein die Wahlen, die sie auslösen (tacticInfo.ts `thirdEffects`)
//   • Eingespielt / Energieverlust / Müde ab mit Kästchen und Kraftkurve über 90 Minuten (Ø Elf und der
//     zuerst Müde, engine/lineupFacts.ts `curve`)
//   • Nächster Gegner mit Wappen, Gegenspieler im Fokus, Kapitän und Standards mit Gesicht
// =============================================================================
import type { ReactNode } from 'react';
import type { Club, Player, Tactics } from '../../types';
import type { LineupFacts } from '../../engine/lineupFacts';
import { TIRED_LINE } from '../../engine/lineupFacts';
import { getFormation } from '../../data/formations';
import { TAKER_KINDS, takerOrder } from '../../engine/setPieceOrder';
import { tacticLimits } from '../../engine/tacticEra';
import { LevelBoxes, SignBoxes } from '../../ui/StepBoxes';
import { fmtDateShort } from '../../ui/format';
import ClubCrest from '../ClubCrest';
import FaceThumb from '../FaceThumb';
import { instrLabel } from './instructions';
import { t as tt, tr } from '../../i18n';
import { THIRD_LABEL, energyWord, thirdEffects } from './tacticInfo';

export interface OppInfo { name: string; home: boolean; t: Tactics | null; club?: Club | null; date?: string; comp?: string }

const ENERGY_TONE = { Gering: [1, 4], Mittel: [2, 3], Hoch: [3, 2], 'Sehr hoch': [4, 1] } as const;
const THIRD_IDX = { att: 0, mid: 1, def: 2 } as const;

/** Kleines Feld, ein Drittel gefüllt (0 = vorn). */
function ThirdMark({ k }: { k: 0 | 1 | 2 }) {
  return (
    <svg className="tov-tm" viewBox="0 0 20 30" width="20" height="30" aria-hidden="true">
      <rect x="1.5" y={1.5 + 9 * k} width="17" height="9" className="on" />
      <rect x="1.5" y="1.5" width="17" height="27" rx="1.5" className="ln" />
    </svg>
  );
}

/** Kraftkurve: Ø Feldspieler und der zuerst Müde (ab der Minute rot), Zone unter der Müdigkeitsgrenze. */
function EnergyCurve({ facts, tiredName }: { facts: LineupFacts; tiredName: string | null }) {
  const field = facts.lines.filter((l) => !l.gk && l.curve.length > 1);
  if (!field.length) return null;
  const w = 488, h = 110, L = 30, R = 6, Tp = 8, B = 20, PW = w - L - R, PH = h - Tp - B;
  const n = field[0].curve.length;
  const avg = Array.from({ length: n }, (_, i) => field.reduce((a, l) => a + (l.curve[i] ?? 0), 0) / field.length);
  const first = facts.firstTired ? field.find((l) => l.id === facts.firstTired!.playerId) : undefined;
  const lo = Math.max(0, Math.min(40, Math.floor((Math.min(...avg, ...(first?.curve ?? [])) - 5) / 10) * 10));
  const X = (i: number) => L + (PW * i) / (n - 1), Y = (e: number) => Tp + (PH * (100 - e)) / (100 - lo);
  const path = (c: number[], a = 0, b = c.length - 1) => c.slice(a, b + 1).map((e, j) => `${j ? 'L' : 'M'}${X(a + j).toFixed(1)} ${Y(e).toFixed(1)}`).join('');
  const ti = first?.tiredAt != null ? first.tiredAt / 5 : null;
  const grid = [100, 80, 60, 40].filter((e) => e > lo);
  return (
    <div className="tov-ec" title={first && tiredName ? `Energie der Elf über 90 Minuten (Durchschnitt der Feldspieler). Gestrichelt: ${tiredName}, wird als Erster müde.` : 'Energie der Elf über 90 Minuten (Durchschnitt der Feldspieler)'}>
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} preserveAspectRatio="none" role="img" aria-label="Kraft über 90 Minuten">
      {grid.map((e) => <g key={e}><line x1={L} x2={L + PW} y1={Y(e)} y2={Y(e)} className="grid" /><text x={L - 5} y={Y(e) + 4} className="ax" textAnchor="end">{e}</text></g>)}
      {[0, 15, 30, 45, 60, 75, 90].map((m) => <text key={m} x={Math.min(X(m / 5), w - 12)} y={h - 4} className="ax" textAnchor="middle">{m}'</text>)}
      <rect x={L} y={Y(TIRED_LINE)} width={PW} height={Math.max(0, Y(lo) - Y(TIRED_LINE))} className="tz" />
      <text x={L + 6} y={Y(lo) - 5} className="lab neg">müde</text>
      <line x1={X(9)} x2={X(9)} y1={Tp} y2={Tp + PH} className="ht" />
      <text x={X(9) + 4} y={Tp + 10} className="lab">Halbzeit</text>
      <path d={`${path(avg)}L${X(n - 1)} ${Y(lo)}L${X(0)} ${Y(lo)}Z`} className="area" />
      <path d={path(avg)} className="team" />
      {first && ti != null && <>
        <path d={path(first.curve, 0, ti)} className="p" />
        <path d={path(first.curve, ti)} className="p p-neg" />
        <circle cx={X(ti)} cy={Y(first.curve[ti])} r="4" className="mark" />
        {tiredName && <text x={X(ti) - 7} y={Y(first.curve[ti]) + 4} className="lab strong" textAnchor="end">{tiredName} {first.tiredAt}'</text>}
      </>}
    </svg>
    </div>
  );
}

export function TacticOverview({ t, year, players, facts, cohesion, tiredName, opp, focus }: {
  t: Tactics; year: number; players: Record<string, Player>; facts: LineupFacts; cohesion: number | null; tiredName: string | null;
  opp: OppInfo | null;
  /** Gegenspieler im Fokus (tactics/FocusPicker.tsx). */
  focus: ReactNode;
}) {
  const lim = tacticLimits(t, year);
  const fx = thirdEffects(t, year, (k) => k !== 'cpress' || lim.counterPress);
  const none = facts.n === 0;
  const takers = TAKER_KINDS.filter((x) => x.kind !== 'cornerR' && x.kind !== 'fkCross');
  const ew = none ? null : energyWord(facts.energyLoss);
  const when = opp?.date ? `${fmtDateShort(opp.date).wd}, ${fmtDateShort(opp.date).dmy}` : '';
  return (
    <section className="card tax-box tov" aria-label="Übersicht">
      <div className="tov-scroll sb-keep">
        <div className="tov-h tov-hrow"><span>Wirkung deiner Taktik</span>
          <span className="tov-legend"><i className="pos" />hilft dir<i className="neg" />Risiko</span></div>
        {(['att', 'mid', 'def'] as const).map((z) => (
          <div key={z} className="tov-third" data-third={z}>
            <div className="tov-t"><ThirdMark k={THIRD_IDX[z]} />{THIRD_LABEL[z]}</div>
            {fx[z].length ? fx[z].map((e) => (
              <div key={e.label} className="tov-fx" title={tt(e.v > 0 ? '{0}: hilft dir – durch {1}' : '{0}: Risiko – durch {1}', tr(e.label), e.why.map(tr).join(', '))}>
                <b>{e.label}</b><span>{e.why.map(tr).join(', ')}</span><SignBoxes value={e.v} size="s" />
              </div>
            )) : <p className="twz-note tov-none">Alles ausgewogen, keine besondere Wirkung.</p>}
            {/* Platz für immer drei Zeilen halten: sonst springen die Drittel darunter beim Umstellen der Taktik. */}
            {Array.from({ length: 3 - Math.max(1, fx[z].length) }, (_, i) => <div key={'pad' + i} className="tov-fx tov-pad" aria-hidden="true"><b>&nbsp;</b><span /></div>)}
          </div>
        ))}
        <div className="tov-kpis">
          <div><span>Eingespielt</span><b>{cohesion == null ? '–' : `${Math.round(cohesion)} %`}</b>
            <LevelBoxes level={cohesion == null ? null : Math.round(cohesion / 10)} of={10} tone="plain" size="xs" /></div>
          <div data-kpi="energy" title={none ? undefined : 'Wie viel Kraft die Elf in 90 Minuten verliert – aus Einsatz, Pressing, Tempo, Gegenpressing, Rollen und Einzelanweisungen.'}>
            <span>Energieverlust</span><b>{ew ?? '–'}</b>
            {ew && <span className="stepbox sb-s tov-eb" data-tone={ENERGY_TONE[ew][1]} role="img" aria-label={ew}>
              {[0, 1, 2, 3].map((i) => <i key={i} className={i < ENERGY_TONE[ew][0] ? 'on' : undefined} />)}</span>}
          </div>
          <div title={facts.firstTired && tiredName ? `${tiredName} wird voraussichtlich als Erster müde.` : undefined}>
            <span>Müde ab</span><b>{none ? '–' : facts.firstTired ? `${facts.firstTired.minute}. Min.` : 'Keiner'}</b>
            {facts.firstTired && tiredName && <em>{tiredName}</em>}
          </div>
        </div>
        {!none && <EnergyCurve facts={facts} tiredName={tiredName} />}
        <div className="tov-h">Nächster Gegner</div>
        {opp ? (
          <div className="tov-opp">
            {opp.club && <ClubCrest club={opp.club} size={30} />}
            <div><b>{opp.name}</b><span>{[opp.home ? 'Heimspiel' : 'Auswärts', opp.comp, when].filter(Boolean).join(' · ')}</span></div>
          </div>
        ) : null}
        {opp?.t ? (
          <div className="twz-kv tov-kv">
            <span>Spielweise</span><b>{instrLabel('style', opp.t, year)}, {instrLabel('tempo', opp.t, year).toLowerCase()}</b>
            <span>Formation</span><b>{getFormation(opp.t.formation).label}</b>
            <span>Pressing</span><b>{instrLabel('pressing', opp.t, year)}</b>
          </div>
        ) : <p className="twz-note">{opp ? 'Keine Angaben zur Spielweise.' : 'Kein Spiel angesetzt.'}</p>}
        <div className="tov-focus">{focus}</div>
        <div className="tov-h">Kapitän und Standards</div>
        <div className="tov-takers">
          {takers.map((x) => {
            const p = players[takerOrder(t, x.kind)[0] ?? ''];
            return (
              <div key={x.kind}>
                <FaceThumb p={p} size={42} />
                <b>{p ? p.lastName : '–'}</b>
                <span>{x.kind === 'fkDirect' ? 'Freistöße' : x.kind === 'cornerL' ? 'Ecken' : x.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
