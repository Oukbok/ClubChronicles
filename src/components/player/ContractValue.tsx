// Vertrag, erste Ansicht (Wahl Pascal 13.12.2026, Mockup Runde 2 „Marktwert und Kosten“):
// links der Marktwert über die Jahre (aus der Stärke je Monat und dem Alter, engine/clubEconomy.ts
// `marketValueFor`) und gestrichelt die erzielbare Ablöse bis zum Vertragsende (Restlaufzeit-Wirkung
// `contractFeeFactor`, nach dem Bosman-Urteil am Ende null), rechts was der Spieler bis zum
// Vertragsende noch kostet (Gehalt, geschätzte Prämien, Treueprämie) und die Haltung zur Verlängerung.
// Alle Beträge in heutigem Geld (1975-Basis × economyScale, ui/format.ts).
import { useEffect, useRef, useState } from 'react';
import type { Player } from '../../types';
import type { Game } from '../../game/state';
import { marketValueFor } from '../../engine/clubEconomy';
import { contractFeeFactor } from '../../engine/transferMarket';
import { bosmanActive } from '../../engine/contractTalks';
import { currencyAt, economyScale } from '../../engine/economy';
import { PLAYER_DRAW_BONUS, PLAYER_WIN_BONUS } from '../../engine/finances';
import { fmtPrice } from '../../ui/format';
import { smoothPath, type Pt } from '../../ui/smoothPath';
import { LevelBoxes } from '../../ui/StepBoxes';
import { openContractScreen } from '../../screens/contract/contractOpen';
import { decSep } from '../../i18n';
import { ovSeries } from './DevChart';
import type { Negotiation } from './ContractTab';
import { Sec } from './TabStage';
import { utcDate } from './shared';

const DAY = 86_400_000;
const ts = (d: string) => Date.parse(d.slice(0, 10) + 'T00:00:00Z');
const monthsBetween = (a: string, b: string) => Math.max(0, (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7)));
const MOOD_LV: Record<string, number> = { gern: 5, offen: 4, 'zögerlich': 2, ablehnend: 1 };

/** Marktwert (1975-Basis) zu einem Datum: Stärke damals, Alter damals, Wertkurve des Jahres. */
function valueAt(p: Player, d: string, ov: number, year = Number(d.slice(0, 4))): number {
  const age = p.dateOfBirth ? Math.floor((ts(d) - ts(p.dateOfBirth)) / (365.25 * DAY)) : p.age;
  return marketValueFor({ ...p, overall: ov, age } as Player, year);
}

function useSize(def: { w: number; h: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(def);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: Math.max(200, el.offsetWidth), h: Math.max(100, el.offsetHeight) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

export function MarketValueChart({ p, g }: { p: Player; g?: Game }) {
  const today = (g?.calendar.currentDate ?? new Date().toISOString()).slice(0, 10);
  const year = Number(today.slice(0, 4));
  const end = p.contract.expiryDate?.slice(0, 10) || today;
  const ov = ovSeries(p, today);
  const ovAt = (d: string) => (ov.filter((x) => x.d <= d).pop() ?? ov[0])?.v.ov ?? Math.round(p.overall);
  // Rückblick: jeden Sommer (höchstens sechs Jahre), dazu heute.
  const first = ov[0]?.d ?? today;
  const past: { d: string; v: number }[] = [];
  for (let y = Math.max(year - 6, Number(first.slice(0, 4))); y <= year; y++) {
    const d = `${y}-07-01`;
    if (d >= first && d < today) past.push({ d, v: valueAt(p, d, ovAt(d)) });
  }
  const now = p.contract.transferValue;
  past.push({ d: today, v: now });
  // Ausblick bis Vertragsende: Wert mit dem Alter, mal Wirkung der Restlaufzeit (relativ zu heute).
  const bos = bosmanActive(end);
  const f0 = contractFeeFactor(monthsBetween(today, end), bosmanActive(today)) || 1;
  // Ausblick: Wertkurve von heute (nur das Alter ändert sich), Stufen der Restlaufzeit als gerade Abschnitte.
  const base = valueAt(p, today, Math.round(p.overall), year);
  const fv = (d: string) => (base > 0 ? (valueAt(p, d, Math.round(p.overall), year) / base) * now : now) * contractFeeFactor(monthsBetween(d, end), bos) / f0;
  const fut: { d: string; v: number }[] = [{ d: today, v: now }];
  for (let t = ts(today) + 30 * DAY; t < ts(end); t += 30 * DAY) { const d = new Date(t).toISOString().slice(0, 10); fut.push({ d, v: fv(d) }); }
  if (end > today) fut.push({ d: end, v: fv(end) });
  const cur = currencyAt(year);
  const k = economyScale(year) * cur.perDM;
  const big = Math.max(...past.map((x) => x.v), ...fut.map((x) => x.v)) * k;
  const div = big >= 2e6 ? 1e6 : 1e3;
  const unit = `${div === 1e6 ? 'Mio.' : 'Tsd.'} ${cur.unit}`;
  const nom = (v: number) => (v * k) / div;
  const top = nom(Math.max(...past.map((x) => x.v), ...fut.map((x) => x.v)));
  const step = [0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((s) => top / s <= 4) ?? 1000;
  const hi = Math.ceil((top * 1.08) / step) * step;
  const [ref, size] = useSize({ w: 560, h: 180 });
  const W = size.w, H = size.h, L = 34, R = 14, T = 22, B = 20;
  const t0 = ts(past[0].d), t1 = Math.max(ts(end), ts(today) + 30 * DAY);
  const x = (d: string) => L + ((ts(d) - t0) * (W - L - R)) / Math.max(1, t1 - t0);
  const y = (v: number) => T + (1 - nom(v) / hi) * (H - T - B);
  const grid: number[] = []; for (let v = 0; v <= hi + 1e-9; v += step) grid.push(v);
  const pp = past.map((q) => [x(q.d), y(q.v)] as Pt);
  const fp = fut.map((q) => [x(q.d), y(q.v)] as Pt);
  const yrs: number[] = []; for (let yy = Number(past[0].d.slice(0, 4)); yy <= Number(end.slice(0, 4)); yy++) yrs.push(yy);
  const fmtNum = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', decSep()));
  return (
    <div className="ptb-col">
      <Sec t="Marktwert" r={`${unit} · gestrichelt = erzielbare Ablöse ohne Verlängerung`} />
      <div className="ptb-chart" ref={ref} style={{ flex: 1 }}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Marktwert und erzielbare Ablöse">
          {grid.map((v) => <g key={v}><line x1={L} x2={W - R} y1={T + (1 - v / hi) * (H - T - B)} y2={T + (1 - v / hi) * (H - T - B)} className="grid" /><text x={L - 6} y={T + (1 - v / hi) * (H - T - B) + 4} className="axis" textAnchor="end">{fmtNum(v)}</text></g>)}
          {pp.length > 1 && <path d={`${smoothPath(pp)} L${pp[pp.length - 1][0]},${H - B} L${pp[0][0]},${H - B} Z`} className="area" />}
          {pp.length > 1 && <path d={smoothPath(pp)} className="ln" strokeWidth={3} />}
          {fp.length > 1 && <path d={`M${fp.map((q) => `${q[0]},${q[1]}`).join(' L')}`} className="ln" strokeWidth={2} strokeDasharray="5 4" />}
          <circle cx={x(today)} cy={y(now)} r={5} fill="var(--navy-mark)" />
          <text x={x(today) - 10} y={y(now) - 10} className="lbl main" textAnchor="end">{fmtPrice(now)}</text>
          {end > today && <>
            <line x1={x(end)} x2={x(end)} y1={6} y2={H - B} className="end" />
            <text x={x(end) - 5} y={14} className="lbl main" textAnchor="end">Vertragsende</text>
          </>}
          {yrs.map((yy) => { const d = `${yy}-07-01`; if (ts(d) < t0 || ts(d) > t1) return null; return <text key={yy} x={x(d)} y={H - 4} className="axis" textAnchor="middle">{String(yy % 100).padStart(2, '0')}</text>; })}
        </svg>
      </div>
      <div className="ptb-note">{bos ? 'Ohne Verlängerung sinkt die Ablöse, die du für ihn bekommst, je näher das Vertragsende rückt – danach geht er ablösefrei.' : 'Ohne Verlängerung sinkt die Ablöse, je näher das Vertragsende rückt.'}</div>
    </div>
  );
}

/** Was der Spieler bis zum Vertragsende noch kostet (eigener Kader). */
export function ContractCosts({ p, g, negotiation }: { p: Player; g?: Game; negotiation?: Negotiation }) {
  const today = (g?.calendar.currentDate ?? new Date().toISOString()).slice(0, 10);
  const end = p.contract.expiryDate?.slice(0, 10) || today;
  const weeks = Math.max(0, (ts(end) - ts(today)) / (7 * DAY));
  const months = Math.round(weeks / 4.345);
  const k = p.contract;
  const wage = k.weeklyWage * weeks;
  // Prämien geschätzt: Sieg- und Remisprämie nach Mannschaftsregel (rund 38 Pflichtspiele im Jahr, 45 % Siege,
  // 25 % Remis), Einsatz-/Torprämien nach seiner bisherigen Quote.
  const yrs = weeks / 52;
  const apps = p.seasonStats.appearances, goals = p.seasonStats.goals;
  const share = apps > 0 ? 0.8 : 0.3; // Anteil der Spiele, in denen er dabei ist
  const bonus = !p.isYouth ? yrs * 38 * share * (0.45 * PLAYER_WIN_BONUS + 0.25 * PLAYER_DRAW_BONUS) * k.weeklyWage
    + (k.appearanceBonus ? k.appearanceBonus * yrs * 34 * share : 0) + (k.goalBonus ? k.goalBonus * yrs * Math.max(goals, 0) * 1.5 : 0) : 0;
  const rows: { l: string; s: string; v: number }[] = [
    { l: 'Gehalt', s: `${months} Monate`, v: wage },
    { l: 'Prämien', s: 'geschätzt', v: bonus },
  ];
  if (k.loyaltyBonus) rows.push({ l: 'Treueprämie', s: 'zum Vertragsende', v: k.loyaltyBonus });
  const total = rows.reduce((a, r) => a + r.v, 0);
  const maxV = Math.max(1, ...rows.map((r) => r.v));
  const dem = negotiation?.demand(p);
  const running = p.contract.talks?.neg?.status === 'open';
  return (
    <div className="ptb-col">
      <Sec t="Was er noch kostet" r={`bis ${utcDate(end)}`} />
      <div className="ptb-bars">
        {rows.map((r) => (
          <div key={r.l} className="ptb-barrow">
            <span>{r.l} <small>· {r.s}</small></span>
            <i style={{ width: `${Math.max(1, (r.v / maxV) * 100)}%` }} />
            <b>{fmtPrice(r.v)}</b>
          </div>
        ))}
      </div>
      <div className="ptb-total"><b>Zusammen</b><b>{fmtPrice(total)}</b></div>
      {dem && (
        <div className="ptb-row-btns">
          {(dem.open || running) && <button type="button" className="ptb-btn pri" onClick={() => openContractScreen({ kind: 'renew', pid: p.id })}>{running ? 'Verhandlung fortsetzen' : 'Zum Verhandlungstisch'}</button>}
          <span className="ptb-dim" style={{ fontSize: 12.5, display: 'inline-flex', gap: 6, alignItems: 'center' }}>Haltung: <LevelBoxes level={MOOD_LV[dem.mood] ?? 3} size="s" /> {dem.mood}</span>
        </div>
      )}
      {dem && <div className="ptb-note">{dem.open || running ? dem.reason : dem.blockedText}</div>}
    </div>
  );
}
