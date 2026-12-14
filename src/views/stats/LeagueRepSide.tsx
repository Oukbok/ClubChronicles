// =============================================================================
// Ligaansehen › rechte Spalte, Variante 01 „Steckbrief oben“ (Wahl Pascal 14.12.2026, ersetzt 02 „Reiter in der Box“):
// oben die angeklickte Liga (Kennzahlen, ein Satz zur Lage, Verlauf seit 1975, „Was das Ansehen bewegt“ mit den
// Punkten je Saison), darunter die eigene Box „Geld im Weltfußball“. Daten game/leagueRepInfo.ts.
// Feste Größe: die Boxen wachsen nie, der Inhalt scrollt intern.
// =============================================================================
import { Fragment, useMemo } from 'react';
import type { Game } from '../../game/state';
import { DashBox, Empty } from '../../ui/DashPage';
import { ClubLink } from '../../components/club/ClubLink';
import { LinkedText } from '../../ui/LinkedText';
import { investorRows, MONEY_LABEL, type LeagueRepRow } from '../../game/leagueRepTable';
import { leagueRepInfo2, seasonShort, type RepDriver, type RepInfo } from '../../game/leagueRepInfo';
import { STATUS_LABEL } from '../../data/tierStatus';
import { seasonStartYear } from '../../data/timeline';

const signed = (v: number | null, digits = 0) => (v == null ? '–' : Math.abs(v) < (digits ? 0.05 : 0.5) ? '±0' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(digits).replace('.', ',')}`);
const tone = (v: number | null, eps = 0.05) => (v == null || Math.abs(v) < eps ? '' : v > 0 ? 'up' : 'down');

function Kv({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return <div className="lrs-kv"><span>{label}</span><b>{value}</b><small>{sub ?? ''}</small></div>;
}

/** Verlauf seit 1975: gewählte Liga (Lila) und dein Land (gestrichelt). */
function Chart({ info, name, homeName }: { info: RepInfo; name: string; homeName: string }) {
  const W = 700, H = 185, L = 40, R = 14, T = 10, B = 24;
  const all = [...info.curve, ...(info.homeCurve ?? [])].map((p) => p[1]);
  const lo = Math.max(0, Math.floor((Math.min(...all) - 4) / 10) * 10), hi = Math.min(100, Math.ceil((Math.max(...all) + 4) / 10) * 10);
  const y0 = info.curve[0][0], y1 = info.curve[info.curve.length - 1][0];
  const X = (y: number) => L + ((y - y0) / Math.max(1, y1 - y0)) * (W - L - R);
  const Y = (v: number) => T + (1 - (v - lo) / Math.max(1, hi - lo)) * (H - T - B);
  const path = (pts: [number, number][]) => pts.map(([y, v], i) => `${i ? 'L' : 'M'}${X(y).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const ticks: number[] = []; for (let v = lo; v <= hi; v += hi - lo > 40 ? 20 : 10) ticks.push(v);
  const yt = [y0, ...[1990, 2005, 2020].filter((y) => y > y0 + 6 && y < y1 - 6), y1];
  const last = info.curve[info.curve.length - 1];
  const peak = info.curve.reduce((b, p) => (p[1] > b[1] ? p : b), info.curve[0]);
  const showPeak = peak[0] < y1 - 2 && peak[1] - last[1] >= 2;
  return (
    <div className="lrs-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Verlauf des Ansehens">
        {ticks.map((v) => <Fragment key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} className="lrs-grid" /><text x={L - 8} y={Y(v) + 4} textAnchor="end">{v}</text></Fragment>)}
        {yt.map((y) => <text key={y} x={X(y)} y={H - 6} textAnchor="middle">{y}</text>)}
        {info.homeCurve && <path d={path(info.homeCurve)} className="lrs-home" />}
        {showPeak && <><line x1={X(peak[0])} x2={X(peak[0])} y1={T} y2={H - B} className="lrs-mark" /><text x={X(peak[0]) + 6} y={T + 12} className="lrs-mark-t">{`Höchstwert ${Math.round(peak[1])}`}</text></>}
        <path d={path(info.curve)} className="lrs-line" />
        <circle cx={X(last[0])} cy={Y(last[1])} r={5} className="lrs-dot" />
      </svg>
      <div className="lrs-legend"><span><i className="lrs-lg-line" /><span translate="no">{name}</span></span>{info.homeCurve && <span><i className="lrs-lg-home" /><span>{`${homeName} (dein Land)`}</span></span>}</div>
    </div>
  );
}

/** „Was das Ansehen bewegt“: je Ursache die Punkte der letzten fünf Saisons (wann sie kamen) und die Summe. */
function Drivers({ list: all }: { list: RepDriver[] }) {
  const ys = all[0]?.seasons.map((s) => s.y) ?? [];
  // Wunsch Pascal 14.12.2026: Ursachen ohne Punkte (z. B. Titelserie ohne Serie) weglassen
  const list = all.filter((d) => d.seasons.some((s) => Math.abs(s.v) >= 0.05));
  return (
    <div className="lrs-drv">
      <div className="lrs-drv-row lrs-drv-head"><span /> {ys.map((y) => <span key={y}>{seasonShort(y)}</span>)}<span>Summe</span></div>
      {list.map((d) => (
        <div key={d.id} className="lrs-drv-row">
          <span className="lrs-drv-name"><b>{d.label}</b><small>{d.sub}</small></span>
          {d.seasons.map((s) => <span key={s.y} className={`lrs-drv-v ${tone(s.v)}`}>{Math.abs(s.v) < 0.05 ? '·' : signed(s.v, 1)}</span>)}
          <b className={`lrs-drv-sum ${tone(d.total)}`}>{signed(d.total, 1)}</b>
        </div>
      ))}
      {!list.length && <div className="lrs-drv-row lrs-drv-none"><span>Keine Veränderung in den letzten fünf Saisons.</span></div>}
      {/* Wunsch Pascal 14.12.2026: immer fünf Zeilen, damit beim Wechsel der Liga nichts springt */}
      {Array.from({ length: Math.max(0, 5 - Math.max(1, list.length)) }, (_, i) => <div key={`pad${i}`} className="lrs-drv-row lrs-drv-pad" aria-hidden="true" />)}
    </div>
  );
}

function Money({ g }: { g: Game }) {
  const inv = useMemo(() => investorRows(g), [g, g.season]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <DashBox title="Geld im Weltfußball" info="investorenWelt" rows={1} className="lrp-inv" right={inv.length ? `${inv.length} Eigentümer` : undefined}>
      {!inv.length ? <Empty icon="finance">Zurzeit kein Verein mit großem Investor.</Empty> : null}
      {inv.length ? <ul className="lrp-invlist">
        {inv.map((x) => (
          <li key={x.id}>
            <b>{x.clubIds.map((id, k) => <Fragment key={id}>{k ? ', ' : ''}<ClubLink id={id}>{x.clubs[k]}</ClubLink></Fragment>)}</b>
            <span><span data-nolink><LinkedText g={g} text={x.label} /></span></span>
            <small>seit {x.since} · {x.mult >= 1.8 ? 'sehr viel frisches Geld' : x.mult >= 1.3 ? 'viel frisches Geld' : x.mult > 1.02 ? 'etwas frisches Geld' : 'kaum frisches Geld (fremdfinanziert)'}</small>
          </li>
        ))}
      </ul> : null}
      <p className="lrp-note">Investoren und reiche Ligen zahlen höhere Gehälter und Ablösen – Stars wechseln eher dorthin. Jeder Verein hat nur Platz für so viele Spitzenkräfte, wie sein Geld trägt.</p>
    </DashBox>
  );
}

/** Ein Satz zur Lage (Mockup 01): Trend, Platz gegenüber dem Vorjahr, Grund und Nachbarn in der Tabelle. */
function Situation({ rows, row, info }: { rows: LeagueRepRow[]; row: LeagueRepRow; info: RepInfo }) {
  const rank = rows.indexOf(row) + 1;
  const prevOf = (r: LeagueRepRow) => r.rep - (r.d1 ?? 0);
  const prevRank = 1 + rows.filter((r) => r !== row && prevOf(r) > prevOf(row)).length;
  const s1 = rank < prevRank ? `Die Liga steigt auf Platz ${rank}.` : rank > prevRank ? `Die Liga fällt auf Platz ${rank}.` : `Die Liga hält Platz ${rank}.`;
  const head = rank < prevRank || (rank === prevRank && info.trend === 'up') ? 'Im Aufwind.' : rank > prevRank || info.trend === 'down' ? 'Auf dem Rückzug.' : 'Stabil.';
  const top = rows.find((r) => r.country === row.country && r.tier === 1);
  const s2 = row.tier > 1
    ? `Sie erbt ${Math.round((row.rep / Math.max(1, top?.rep ?? row.rep)) * 100)} % vom Ansehen der 1. Liga (${STATUS_LABEL[row.status]}).`
    : info.coefRank ? `Die Vereine stehen auf Platz ${info.coefRank} der Fünfjahreswertung.`
    : row.overseas ? 'Die Liga spielt nicht im Europapokal, ihr Ansehen folgt der Geschichte und dem Geld im Land.'
    : 'Die Vereine sammeln kaum Punkte im Europapokal.';
  const nm = (r: LeagueRepRow) => (r.tier === 1 ? r.land : `${r.land} ${r.tier}. Ebene`);
  const i = rank - 1;
  const ahead = rows.slice(Math.max(0, i - 2), i);
  const behind = rows.slice(i + 1, i + 3);
  const s3 = ahead.length === 2 ? `Davor liegen ${nm(ahead[0])} (${ahead[0].rep.toFixed(0)}) und ${nm(ahead[1])} (${ahead[1].rep.toFixed(0)}).`
    : ahead.length === 1 ? `Davor liegt ${nm(ahead[0])} (${ahead[0].rep.toFixed(0)}).`
    : behind.length === 2 ? `Dahinter folgen ${nm(behind[0])} (${behind[0].rep.toFixed(0)}) und ${nm(behind[1])} (${behind[1].rep.toFixed(0)}).`
    : '';
  return <p className="lrs-why"><b>{head}</b> <span>{s1}</span> <span>{s2}</span> {s3 ? <span>{s3}</span> : null}</p>;
}

export function LeagueRepSide({ g, rows, row }: { g: Game; rows: LeagueRepRow[]; row: LeagueRepRow | undefined }) {
  const year = seasonStartYear(g.season);
  const home = rows.find((r) => r.home && r.tier === 1);
  const info = useMemo(() => (row ? leagueRepInfo2(g, row) : null), [g, row, g.season]); // eslint-disable-line react-hooks/exhaustive-deps
  const place = row ? rows.indexOf(row) + 1 : 0;
  const title = row ? `${row.league} · ${row.land}` : 'Liga';
  const at = (y: number) => info?.curve.find((p) => p[0] === y)?.[1];
  const v1 = at(year - 1), v5 = at(year - 5);
  return (
    <>
      <DashBox title={<span translate="no">{title}</span>} info="ligaansehenLand" rows={1} className="lrp-inv lrs-box" right={row ? `Platz ${place}` : undefined}>
        <div className="lrs-body">
          {!row || !info ? <Empty icon="stats">Keine Liga gewählt.</Empty> : <>
            <div className="lrs-band">
              <Kv label="Ansehen" value={row.rep.toFixed(0)} sub={`Platz ${place} von ${rows.length}`} />
              <Kv label="Vorjahr" value={signed(row.d1)} sub={v1 != null ? `${year - 1}: ${Math.round(v1)}` : ''} />
              <Kv label="5 Jahre" value={signed(row.d5)} sub={v5 != null ? `${year - 5}: ${Math.round(v5)}` : ''} />
              <Kv label="Kaufkraft" value={MONEY_LABEL[row.money]} sub={`${row.money} von 5`} />
            </div>
            <Situation rows={rows} row={row} info={info} />
            <div className="lrs-sec"><span>Verlauf seit 1975</span><small>Ansehen</small></div>
            <Chart info={info} name={row.land} homeName={home?.land ?? ''} />
            <div className="lrs-sec"><span>Was das Ansehen bewegt</span><small>Punkte je Saison</small></div>
            <Drivers list={info.drivers} />
          </>}
        </div>
      </DashBox>
      <Money g={g} />
    </>
  );
}
