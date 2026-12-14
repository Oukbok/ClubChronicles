// =============================================================================
// Ligaansehen › rechte Box „Reiter in der Box“ (Wahl Pascal 14.12.2026, Mockup 02): Infos zur angeklickten Liga
// (Kennzahlen, Verlauf mit dem Heimatland, „Was das Ansehen bewegt“ mit Saison je Punkt, Topvereine),
// Vergleich mit dem Heimatland und „Geld im Weltfußball“ als dritter Reiter. Daten game/leagueRepInfo.ts.
// Feste Größe: die Box wächst nie, der Inhalt eines Reiters scrollt intern.
// =============================================================================
import { Fragment, useMemo, useState } from 'react';
import type { Game } from '../../game/state';
import { DashBox, Empty } from '../../ui/DashPage';
import Seg from '../../ui/Seg';
import ClubCrest from '../../components/ClubCrest';
import { ClubLink } from '../../components/club/ClubLink';
import { PlayerLink } from '../../components/playerMenu/PlayerLink';
import { LinkedText } from '../../ui/LinkedText';
import { clubView } from '../../game/clubProfile';
import { seasonStartYear } from '../../data/timeline';
import { investorRows, MONEY_LABEL, type LeagueRepRow } from '../../game/leagueRepTable';
import { leagueRepInfo2, seasonShort, type RepDriver, type RepInfo } from '../../game/leagueRepInfo';
import { STATUS_LABEL } from '../../data/tierStatus';

type Tab = 'land' | 'cmp' | 'money';

const signed = (v: number | null, digits = 0) => (v == null ? '–' : Math.abs(v) < (digits ? 0.05 : 0.5) ? '±0' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(digits).replace('.', ',')}`);
const tone = (v: number | null, eps = 0.05) => (v == null || Math.abs(v) < eps ? '' : v > 0 ? 'up' : 'down');

function Kv({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return <div className="lrs-kv"><span>{label}</span><b>{value}</b><small>{sub ?? ''}</small></div>;
}

/** Verlauf seit 1975: gewählte Liga (Lila) und dein Land (gestrichelt). */
function Chart({ info, name, homeName }: { info: RepInfo; name: string; homeName: string }) {
  const W = 700, H = 190, L = 40, R = 14, T = 10, B = 24;
  const all = [...info.curve, ...(info.homeCurve ?? [])].map((p) => p[1]);
  const lo = Math.max(0, Math.floor((Math.min(...all) - 4) / 10) * 10), hi = Math.min(100, Math.ceil((Math.max(...all) + 4) / 10) * 10);
  const y0 = info.curve[0][0], y1 = info.curve[info.curve.length - 1][0];
  const X = (y: number) => L + ((y - y0) / Math.max(1, y1 - y0)) * (W - L - R);
  const Y = (v: number) => T + (1 - (v - lo) / Math.max(1, hi - lo)) * (H - T - B);
  const path = (pts: [number, number][]) => pts.map(([y, v], i) => `${i ? 'L' : 'M'}${X(y).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const ticks: number[] = []; for (let v = lo; v <= hi; v += hi - lo > 40 ? 20 : 10) ticks.push(v);
  const yt = [y0, ...[1990, 2005, 2020].filter((y) => y > y0 + 6 && y < y1 - 6), y1];
  const last = info.curve[info.curve.length - 1];
  return (
    <div className="lrs-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Verlauf des Ansehens">
        {ticks.map((v) => <Fragment key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} className="lrs-grid" /><text x={L - 8} y={Y(v) + 4} textAnchor="end">{v}</text></Fragment>)}
        {yt.map((y) => <text key={y} x={X(y)} y={H - 6} textAnchor="middle">{y}</text>)}
        {info.homeCurve && <path d={path(info.homeCurve)} className="lrs-home" />}
        <path d={path(info.curve)} className="lrs-line" />
        <circle cx={X(last[0])} cy={Y(last[1])} r={5} className="lrs-dot" />
      </svg>
      <div className="lrs-legend"><span><i className="lrs-lg-line" /><span translate="no">{name}</span></span>{info.homeCurve && <span><i className="lrs-lg-home" /><span>{`${homeName} (dein Land)`}</span></span>}</div>
    </div>
  );
}

/** „Was das Ansehen bewegt“: je Ursache die Punkte der letzten fünf Saisons (wann sie kamen) und die Summe. */
function Drivers({ list }: { list: RepDriver[] }) {
  const ys = list[0]?.seasons.map((s) => s.y) ?? [];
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
    </div>
  );
}

function Clubs({ g, info, year }: { g: Game; info: RepInfo; year: number }) {
  if (!info.clubs.length) return <Empty icon="club">Keine Vereine in dieser Liga.</Empty>;
  return (
    <div className="lrs-clubs">
      {info.clubs.map((c, i) => {
        const v = clubView(g, c.id, year);
        return (
          <div key={c.id} className="lrs-club">
            <span className="lrs-club-n">{i + 1}</span>
            <ClubCrest club={v as never} size={26} />
            <span className="lrs-club-name"><ClubLink id={c.id}><b>{v.name}</b></ClubLink><small>{c.titles != null ? `${c.titles} Meistertitel` : v.city}</small></span>
            <span className="lrs-club-star">{c.star ? <><PlayerLink id={c.star.id}>{c.star.name}</PlayerLink> <b>{c.star.ovr}</b></> : '–'}</span>
            <b className="lrs-club-s">{c.strength}</b>
          </div>
        );
      })}
    </div>
  );
}

function Money({ g }: { g: Game }) {
  const inv = useMemo(() => investorRows(g), [g, g.season]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!inv.length) return <Empty icon="finance">Zurzeit kein Verein mit großem Investor.</Empty>;
  return (
    <>
      <ul className="lrp-invlist">
        {inv.map((x) => (
          <li key={x.id}>
            <b>{x.clubIds.map((id, k) => <Fragment key={id}>{k ? ', ' : ''}<ClubLink id={id}>{x.clubs[k]}</ClubLink></Fragment>)}</b>
            <span><span data-nolink><LinkedText g={g} text={x.label} /></span></span>
            <small>seit {x.since} · {x.mult >= 1.8 ? 'sehr viel frisches Geld' : x.mult >= 1.3 ? 'viel frisches Geld' : x.mult > 1.02 ? 'etwas frisches Geld' : 'kaum frisches Geld (fremdfinanziert)'}</small>
          </li>
        ))}
      </ul>
      <p className="lrp-note">Investoren und reiche Ligen zahlen höhere Gehälter und Ablösen – Stars wechseln eher dorthin. Jeder Verein hat nur Platz für so viele Spitzenkräfte, wie sein Geld trägt.</p>
    </>
  );
}

function Compare({ rows, row, home, info, homeInfo }: { rows: LeagueRepRow[]; row: LeagueRepRow; home: LeagueRepRow; info: RepInfo; homeInfo: RepInfo }) {
  const rank = (r: LeagueRepRow) => rows.indexOf(r) + 1;
  const best = (i: RepInfo) => i.clubs[0]?.strength ?? null;
  const lines: [string, string, string][] = [
    ['Ansehen', row.rep.toFixed(0), home.rep.toFixed(0)],
    ['Platz', `${rank(row)}.`, `${rank(home)}.`],
    ['Vorjahr', signed(row.d1), signed(home.d1)],
    ['5 Jahre', signed(row.d5), signed(home.d5)],
    ['Fünfjahreswertung', info.coefRank ? `${info.coefRank}. (${String(info.coefTotal).replace('.', ',')})` : '–', homeInfo.coefRank ? `${homeInfo.coefRank}. (${String(homeInfo.coefTotal).replace('.', ',')})` : '–'],
    ['Kaufkraft', MONEY_LABEL[row.money], MONEY_LABEL[home.money]],
    ['Stärkster Verein', String(best(info) ?? '–'), String(best(homeInfo) ?? '–')],
  ];
  return (
    <div className="lrs-cmp">
      <div className="lrs-cmp-row lrs-cmp-head"><span /><span translate="no">{row.league} · {row.land}</span><span translate="no">{home.league} · {home.land}</span></div>
      {lines.map(([l, a, b]) => <div key={l} className="lrs-cmp-row"><span>{l}</span><b>{a}</b><b>{b}</b></div>)}
    </div>
  );
}

export function LeagueRepSide({ g, rows, row }: { g: Game; rows: LeagueRepRow[]; row: LeagueRepRow | undefined }) {
  const [tab, setTab] = useState<Tab>('land');
  const year = seasonStartYear(g.season);
  const home = rows.find((r) => r.home && r.tier === 1);
  const info = useMemo(() => (row ? leagueRepInfo2(g, row) : null), [g, row, g.season]); // eslint-disable-line react-hooks/exhaustive-deps
  const homeInfo = useMemo(() => (home ? leagueRepInfo2(g, home) : null), [g, home, g.season]); // eslint-disable-line react-hooks/exhaustive-deps
  const place = row ? rows.indexOf(row) + 1 : 0;
  const title = row ? `${row.league} · ${row.land}` : 'Liga';
  return (
    <DashBox title={<span translate="no">{title}</span>} info="ligaansehenLand" rows={2} className="lrp-inv lrs-box" right={row ? `Platz ${place} von ${rows.length}` : undefined}>
      <div className="lrs-top">
        <Seg<Tab> size="s" value={tab} onChange={setTab} aria-label="Ansicht"
          options={[{ v: 'land', label: row?.land ?? 'Land' }, { v: 'cmp', label: 'Vergleich' }, { v: 'money', label: 'Geld im Weltfußball' }]} />
        <span className="lrs-hint">Zeile anklicken = Liga wechseln</span>
      </div>
      <div className="lrs-body">
        {!row || !info ? <Empty icon="stats">Keine Liga gewählt.</Empty>
          : tab === 'money' ? <Money g={g} />
          : tab === 'cmp' ? (home && homeInfo ? <>
            <Compare rows={rows} row={row} home={home} info={info} homeInfo={homeInfo} />
            <div className="lrs-sec"><span>Verlauf seit 1975</span></div>
            <Chart info={info} name={row.land} homeName={home.land} />
          </> : null)
          : <>
            <div className="lrs-band">
              <Kv label="Ansehen" value={row.rep.toFixed(0)} sub={`Platz ${place} von ${rows.length}`} />
              <Kv label="Vorjahr" value={signed(row.d1)} />
              <Kv label="5 Jahre" value={signed(row.d5)} />
              {row.tier === 1
                ? <Kv label="Wertung" value={info.coefRank ? `${info.coefRank}.` : '–'} sub={info.coefTotal != null ? `${String(info.coefTotal).replace('.', ',')} Punkte` : row.overseas ? 'nicht in Europa' : ''} />
                : <Kv label="Status" value={STATUS_LABEL[row.status]} sub={`${row.tier}. Ebene`} />}
              <Kv label="Kaufkraft" value={MONEY_LABEL[row.money]} sub={`${row.money} von 5`} />
            </div>
            <div className="lrs-sec"><span>Verlauf seit 1975</span></div>
            <Chart info={info} name={row.land} homeName={home?.land ?? ''} />
            <div className="lrs-sec"><span>Was das Ansehen bewegt</span><small>Punkte je Saison</small></div>
            <Drivers list={info.drivers} />
            <div className="lrs-sec"><span>Topvereine</span><small>Bester Spieler · Stärke</small></div>
            <Clubs g={g} info={info} year={year} />
          </>}
      </div>
    </DashBox>
  );
}
