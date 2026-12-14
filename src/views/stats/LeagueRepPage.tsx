// =============================================================================
// Wettbewerbe › Ligensystem › Ligaansehen (Wunsch Pascal 11/2026): Ansehen aller höchsten Ligen
// der Welt (Europa + Übersee + Heimatland) mit Veränderung zur Vorsaison und über fünf Saisons,
// Kaufkraft als Stufe; daneben die aktiven Investoren. Daten game/leagueRepTable.ts.
// =============================================================================
import { LinkedText } from '../../ui/LinkedText';
import { ClubLink } from '../../components/club/ClubLink';
import { Fragment, useMemo, useState } from 'react';
import Seg from '../../ui/Seg';
import { STATUS_LABEL } from '../../data/tierStatus';
import { CountryFlag, CountryName } from '../../components/competition/CountryFlag';
import { leagueRepRows, investorRows, MONEY_LABEL, type LeagueRepRow } from '../../game/leagueRepTable';
import type { Game } from '../../game/state';
import { DashBox, DashPage, Empty } from '../../ui/DashPage';
import { LevelBoxes } from '../../ui/StepBoxes';

function Delta({ v, title }: { v: number | null; title: string }) {
  if (v == null) return <span className="lrp-d" title={title}>–</span>;
  const cls = Math.abs(v) < 0.5 ? '' : v > 0 ? 'up' : 'down';
  const txt = Math.abs(v) < 0.5 ? '±0' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(0)}`;
  return <span className={`lrp-d ${cls}`} title={title}>{txt}</span>;
}

function Row({ r, i }: { r: LeagueRepRow; i: number }) {
  return (
    <div className={`lrp-row${r.own ? ' mine' : ''}${r.tier > 1 ? ' lower' : ''}`} data-key={r.key}>
      <span className="lrp-pos">{i + 1}</span>
      <span className="lrp-league">
        <CountryFlag country={r.country} height={14} />
        <span className="lrp-names"><b>{r.league}</b><small><CountryName country={r.country}>{r.land}</CountryName>{r.home ? ' · Heimatland' : r.overseas ? ' · Übersee' : ''}{r.tier > 1 ? ` · ${STATUS_LABEL[r.status]}` : ''}</small></span>
      </span>
      <span className="lrp-rep" title={`Ansehen ${r.rep.toFixed(1)} von 100`}>
        <span className="lrp-bar"><i style={{ width: `${Math.max(2, Math.min(100, r.rep))}%` }} /></span>
        <b>{r.rep.toFixed(0)}</b>
      </span>
      <Delta v={r.d1} title="Veränderung zur Vorsaison" />
      <Delta v={r.d5} title="Trend: Veränderung über fünf Saisons" />
      <span className={`lrp-money m${r.money}`} title="Kaufkraft der Vereine (Ablösen, Gehälter) im Weltvergleich">
        <LevelBoxes className="lrp-steps" level={r.money} size="s" label={MONEY_LABEL[r.money]} />
        <small>{MONEY_LABEL[r.money]}</small>
      </span>
    </div>
  );
}

/** Größe des Geldschubs in Worten (Kaufkraft-Faktor des Investors). */
const sizeText = (m: number) => (m >= 1.8 ? 'sehr viel frisches Geld' : m >= 1.3 ? 'viel frisches Geld' : m > 1.02 ? 'etwas frisches Geld' : 'kaum frisches Geld (fremdfinanziert)');

export function LeagueRepPage({ g }: { g: Game }) {
  const today = g.calendar.currentDate;
  const all = useMemo(() => leagueRepRows(g), [g, g.season, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const [scope, setScope] = useState<'all' | 'top'>('all');
  const rows = scope === 'top' ? all.filter((r) => r.tier === 1) : all;
  const inv = useMemo(() => investorRows(g), [g, g.season]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <DashPage>
      <DashBox title="Ansehen der Ligen" info="ligaansehen" span={2} rows={2} flush className="lrp-box" right={<span className="lrp-right"><Seg<'all' | 'top'> size="s" value={scope} onChange={setScope} aria-label="Ebenen"
        options={[{ v: 'all', label: 'Alle Ebenen' }, { v: 'top', label: 'Nur 1. Ligen' }]} /><span className="lrp-count">{rows.length} Ligen</span></span>}>
        {rows.length ? <div className="lrp-wrap">
          <div className="lrp-row lrp-head">
            <span className="lrp-pos">#</span>
            <span className="lrp-league">Liga</span>
            <span className="lrp-rep">Ansehen</span>
            <span className="lrp-d" title="Veränderung zur Vorsaison">Vorjahr</span>
            <span className="lrp-d" title="Trend: Veränderung über fünf Saisons">5 Jahre</span>
            <span className="lrp-money">Kaufkraft</span>
          </div>
          <div className="lrp-list">{rows.map((r, i) => <Row key={r.key} r={r} i={i} />)}</div>
        </div> : <Empty icon="stats">Keine Ligen in diesem Spielstand.</Empty>}
      </DashBox>
      <DashBox title="Geld im Weltfußball" info="investorenWelt" rows={2} className="lrp-inv" right={inv.length ? `${inv.length} Eigentümer` : undefined}>
        {inv.length ? <ul className="lrp-invlist">
          {inv.map((x) => (
            <li key={x.id}>
              <b>{x.clubIds.map((id, k) => <Fragment key={id}>{k ? ', ' : ''}<ClubLink id={id}>{x.clubs[k]}</ClubLink></Fragment>)}</b>
              <span>{x.clubIds.length === 1 && x.label.endsWith(x.clubs[0]) ? <>{x.label.slice(0, -x.clubs[0].length)}<ClubLink id={x.clubIds[0]}>{x.clubs[0]}</ClubLink></> : <span data-nolink><LinkedText g={g} text={x.label} /></span>}</span>
              <small>seit {x.since} · {sizeText(x.mult)}</small>
            </li>
          ))}
        </ul> : <Empty icon="finance">Zurzeit kein Verein mit großem Investor.</Empty>}
        <p className="lrp-note">Investoren und reiche Ligen zahlen höhere Gehälter und Ablösen – Stars wechseln eher dorthin. Jeder Verein hat nur Platz für so viele Spitzenkräfte, wie sein Geld trägt.</p>
      </DashBox>
    </DashPage>
  );
}
