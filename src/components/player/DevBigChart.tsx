// Großer Entwicklungsgraph (Wahl Pascal 13.12.2026, Mockup Runde 2 „Entwicklung 01“): Stärke und
// ausgewählte Werte als weiche Linien, Fläche unter der Stärke, Werte am rechten Ende beschriftet,
// gestrichelte Linien an den größten Sprüngen (Ursachen aus devEvents.ts), Hover-Kärtchen in Navy.
// Rechts die Werte als Navy-Knöpfe (bis zu fünf gleichzeitig), darunter der Zeitraum.
// Daten wie im bisherigen Diagramm (DevChart.tsx `ovSeries`/`attrSeries`): Stärke je Monat/Bewertung,
// Fähigkeiten monatlich (eigener Kader) bzw. je Bewertungsrunde.
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import type { Player } from '../../types';
import type { Game } from '../../game/state';
import { attrLabel } from '../../data/attrNames';
import { smoothPath, type Pt } from '../../ui/smoothPath';
import { effectiveRange, inRange, rangeDisabled, RANGES, spanYears, useChartRange, type ChartRange } from '../../ui/RangeSeg';
import { attrSeries, ovSeries } from './DevChart';
import { awaySpans, devEvents, unknownAway } from './devEvents';
import { keyAttributes, utcDate, type AttrKey } from './shared';
import { Sec } from './TabStage';

const RANGE_LABEL: Record<ChartRange, string> = { '1': '1 J.', '3': '3 J.', '5': '5 J.', '10': '10 J.', max: 'alles' };
const OPACITY = [1, 0.62, 0.45, 0.32, 0.22];
const MAX_ON = 5;
const MONTH = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];

interface Line { k: string; label: string; pts: { d: string; t: number; v: number }[] }

/**
 * Weiche Kurve statt Treppe: Monatspunkte ändern sich in ganzen Schritten. Je Abschnitt gleichen Werts
 * bleibt nur seine Mitte (dazu Anfang und Ende), die Linie läuft dann sanft von Stufe zu Stufe.
 */
function soften(l: Line): Line {
  const p = l.pts;
  if (p.length < 3) return l;
  const out: Line['pts'] = [p[0]];
  let i = 0;
  while (i < p.length) {
    let j = i;
    while (j + 1 < p.length && p[j + 1].v === p[i].v) j++;
    const t = (p[i].t + p[j].t) / 2;
    if (i > 0 && j < p.length - 1) out.push({ d: p[i].d, t, v: p[i].v });
    i = j + 1;
  }
  out.push(p[p.length - 1]);
  return { ...l, pts: out };
}

/** Letzter Wert einer Linie bis zum Zeitpunkt t (sonst der erste). */
function valAt(l: Line, t: number): number | undefined {
  let v: number | undefined;
  for (const x of l.pts) { if (x.t <= t) v = x.v; else break; }
  return v ?? l.pts[0]?.v;
}

export default function DevBigChart({ p, g, view }: { p: Player; g?: Game; view: string }) {
  const today = g?.calendar.currentDate ?? new Date().toISOString().slice(0, 10);
  const keys = useMemo(() => {
    const k = keyAttributes(p.naturalPosition).slice(0, 7);
    const v = view.startsWith('attr:') ? view.slice(5) as AttrKey : null;
    return v && !k.includes(v) ? [...k, v] : k;
  }, [p.naturalPosition, view]);
  // Zu Beginn: Stärke und die drei wichtigen Werte, die sich in den letzten Jahren am meisten bewegt haben.
  const [on, setOn] = useState<string[]>(() => {
    const v = view.startsWith('attr:') ? view.slice(5) : null;
    const moved = (k: AttrKey) => { const s = attrSeries(p, g, [k], today); const old = s.find((x) => x.d >= `${Number(today.slice(0, 4)) - 5}${today.slice(4, 10)}`) ?? s[0]; return Math.abs((s[s.length - 1]?.v.a ?? 0) - (old?.v.a ?? 0)); };
    const ranked = keys.filter((k) => k !== v).map((k) => [k, moved(k)] as const).sort((a, b) => b[1] - a[1]).map(([k]) => k);
    return ['ov', ...(v ? [v] : []), ...ranked.slice(0, v ? 2 : 3)];
  });
  // Klick auf eine Fähigkeit links im Profil: Wert dazunehmen.
  useEffect(() => {
    const v = view.startsWith('attr:') ? view.slice(5) : null;
    if (v) setOn((o) => (o.includes(v) ? o : ['ov', v, ...o.filter((x) => x !== 'ov')].slice(0, MAX_ON)));
  }, [view]);
  const [pick, setRange] = useChartRange('spieler-gross', '5');
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 230 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // offsetWidth/-Height = ungestreckte Maße (die Seite wird für 4K skaliert): Schrift bleibt unverzerrt.
    const ro = new ResizeObserver(() => setSize({ w: Math.max(200, el.offsetWidth), h: Math.max(120, el.offsetHeight) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const all = useMemo(() => {
    const out: Record<string, Line> = {};
    out.ov = { k: 'ov', label: 'Stärke', pts: ovSeries(p, today).map((x) => ({ d: x.d, t: x.t, v: x.v.ov! })) };
    for (const k of keys) out[k] = { k, label: attrLabel(k), pts: attrSeries(p, g, [k], today).map((x) => ({ d: x.d, t: x.t, v: x.v.a! })) };
    return out;
  }, [p, g, today, keys]);

  const span = spanYears(all.ov.pts[0]?.d, today);
  const range = effectiveRange(pick, span);
  const cut = (l: Line): Line => {
    if (range === 'max') return l;
    const inside = inRange(l.pts, (x) => x.d, today, range);
    const before = l.pts.filter((x) => !inside.includes(x)).pop();
    return { ...l, pts: before ? [before, ...inside] : inside };
  };
  const lines = on.map((k) => all[k]).filter(Boolean).map(cut).map(soften).filter((l) => l.pts.length > 1 || (l.k === 'ov' && l.pts.length > 0));
  const ov = lines.find((l) => l.k === 'ov');

  const W = size.w, H = size.h, L = 30, R = 124, T = 18, B = 22;
  const tAll = lines.flatMap((l) => l.pts.map((x) => x.t));
  const tToday = Date.parse(today.slice(0, 10) + 'T00:00:00Z');
  const t0 = range === 'max' ? Math.min(...tAll) : tToday - (Number(range) * 365.25 * 86_400_000);
  const t1 = tToday;
  const vals = lines.flatMap((l) => l.pts.filter((x) => x.t >= t0).map((x) => x.v));
  const vlo = vals.length ? Math.min(...vals) : 0, vhi = vals.length ? Math.max(...vals) : 100;
  const step = [2, 4, 5, 10, 20, 25].find((st) => Math.ceil((vhi + 1) / st) - Math.floor((vlo - 1) / st) <= 5) ?? 25;
  const lo = Math.max(0, Math.floor((vlo - 1) / step) * step), hi = Math.min(100, Math.ceil((vhi + 1) / step) * step);
  const x = (t: number) => L + ((Math.max(t0, t) - t0) * (W - L - R)) / Math.max(1, t1 - t0);
  const y = (v: number) => T + (1 - (v - lo) / Math.max(1, hi - lo)) * (H - T - B);
  const grid: number[] = []; for (let v = lo; v <= hi; v += step) grid.push(v);
  const pathOf = (l: Line) => smoothPath(l.pts.map((q) => [x(q.t), y(q.v)] as Pt));

  // Ereignisse an den größten Sprüngen der Stärke (höchstens vier, mit Ursache).
  const away = awaySpans(p, g, today.slice(0, 10));
  const ovIn = ov ? ov.pts.filter((q) => q.t >= t0) : [];
  const evs = ov ? devEvents(ovIn.map((q) => ({ d: q.d, t: q.t, val: q.v })), { p, g, today, away }, { max: 4, xOf: x, gap: 90 }).events.filter((e) => !unknownAway(e, away)) : [];

  // Endbeschriftungen ohne Überlappung (mind. 14 px Abstand).
  const ends = lines.map((l) => ({ l, v: l.pts[l.pts.length - 1].v, y: y(l.pts[l.pts.length - 1].v) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;
  const overflow = ends.length ? ends[ends.length - 1].y - (H - B) : 0;
  if (overflow > 0) for (const e of ends) e.y -= overflow;

  const ticks: { t: number; s: string }[] = [];
  const yrs = (t1 - t0) / (365.25 * 86_400_000);
  const y0 = new Date(t0).getUTCFullYear(), y1 = new Date(t1).getUTCFullYear();
  const every = yrs > 12 ? 4 : yrs > 6 ? 2 : 1;
  for (let yy = y0; yy <= y1; yy++) {
    const t = Date.UTC(yy, 6, 1);
    if (t > t0 && t < t1 - 120 * 86_400_000 && (yy - y0) % every === 0) ticks.push({ t, s: yrs <= 1.5 ? `Juli ${yy}` : `Sommer ${String(yy % 100).padStart(2, '0')}` });
  }
  if (yrs <= 1.5) for (let m = 0; m < 12; m += 3) { const t = Date.UTC(y1, m, 1); if (t > t0 && t < t1 - 40 * 86_400_000 && m !== 6) ticks.push({ t, s: `${MONTH[m]} ${String(y1 % 100).padStart(2, '0')}` }); }

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!ov) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let best = -1, bd = Infinity;
    ovIn.forEach((q, i) => { const d = Math.abs(x(q.t) - px); if (d < bd) { bd = d; best = i; } });
    setHover(best >= 0 ? best : null);
  };
  const hp = hover != null ? ovIn[hover] : null;
  const toggle = (k: string) => {
    if (k === 'ov') return;
    // Voll: der am längsten gewählte Wert (nach der Stärke) weicht.
    setOn((o) => (o.includes(k) ? o.filter((z) => z !== k) : o.length >= MAX_ON ? ['ov', ...o.slice(2), k] : [...o, k]));
    setHover(null);
  };
  const current = (k: string) => (k === 'ov' ? Math.round(p.overall) : Math.round(p.attributes[k as AttrKey]));

  return (
    <>
      <div className="ptb-chart" ref={box}>
        {!ov || ov.pts.length < 2 ? (
          <div className="ptb-note" style={{ paddingTop: 30 }}>Noch kein Verlauf. Für deinen Kader hält das Spiel jeden Monat alle Fähigkeiten fest, bei anderen Spielern stammen die Werte aus den Bewertungsrunden.</div>
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label="Spielerentwicklung">
            {grid.map((v) => <g key={v}><line x1={L} x2={W - R + 8} y1={y(v)} y2={y(v)} className="grid" /><text x={L - 8} y={y(v) + 4} className="axis" textAnchor="end">{v}</text></g>)}
            {evs.map((ev, i) => {
              const ex = x(ovIn[ev.i].t);
              const c = ev.causes[0];
              const lbl = c ? (c.title.length > 22 ? c.title.slice(0, 21) + '…' : c.title) : '';
              return <g key={i}><line x1={ex} x2={ex} y1={4} y2={H - B} className="evl" /><text x={ex + 4} y={12} className="evt">{lbl} {ev.delta > 0 ? `+${ev.delta}` : ev.delta}</text></g>;
            })}
            {ov && <path d={`${pathOf(ov)} L${x(ov.pts[ov.pts.length - 1].t)},${H - B} L${x(ov.pts[0].t)},${H - B} Z`} className="area" />}
            {[...lines].reverse().map((l) => {
              const op = l.k === 'ov' ? 1 : OPACITY[Math.min(OPACITY.length - 1, lines.indexOf(l))];
              return <path key={l.k} d={pathOf(l)} className="ln" strokeOpacity={op} strokeWidth={l.k === 'ov' ? 3.5 : 2} />;
            })}
            {ends.map((e) => {
              const last = e.l.pts[e.l.pts.length - 1];
              const op = e.l.k === 'ov' ? 1 : OPACITY[Math.min(OPACITY.length - 1, lines.indexOf(e.l))];
              return (
                <g key={e.l.k}>
                  <circle cx={x(last.t)} cy={y(last.v)} r={e.l.k === 'ov' ? 5 : 3.5} className="dot" strokeOpacity={Math.max(op, 0.5)} />
                  <text x={x(last.t) + 10} y={e.y + 4} className={`lbl${e.l.k === 'ov' ? ' main' : ''}`}>{e.l.label} {e.v}</text>
                </g>
              );
            })}
            {ticks.map((tk) => <text key={tk.t} x={x(tk.t)} y={H - 4} className="axis" textAnchor="middle">{tk.s}</text>)}
            <text x={x(t1)} y={H - 4} className="axis" textAnchor="middle">heute</text>
            {hp && <><line x1={x(hp.t)} x2={x(hp.t)} y1={y(hp.v)} y2={H - B} className="cur" /><circle cx={x(hp.t)} cy={y(hp.v)} r={5} fill="var(--navy-mark)" /></>}
          </svg>
        )}
        {hp && (
          <div className="ptb-tip" style={{ left: `${Math.min(Math.max((x(hp.t) / W) * 100, 12), 78)}%`, top: `${Math.min(((y(hp.v) + 14) / H) * 100, 55)}%` }}>
            <b>{hp.d === today.slice(0, 10) ? 'Heute' : utcDate(hp.d)}</b>
            {lines.map((l) => <div key={l.k}><span>{l.label}</span><em>{valAt(l, hp.t) ?? '–'}</em></div>)}
          </div>
        )}
      </div>
      <div className="ptb-col">
        <Sec t="Werte" r={`${on.length}/${MAX_ON}`} />
        <div className="ptb-vals">
          {['ov', ...keys].map((k) => (
            <button key={k} type="button" className={`ptb-val${on.includes(k) ? ' on' : ''}`} onClick={() => toggle(k)}
              title={k === 'ov' ? 'Die Stärke bleibt immer im Bild' : on.includes(k) ? 'Aus dem Diagramm nehmen' : 'Ins Diagramm nehmen'}>
              <span>{k === 'ov' ? 'Stärke' : attrLabel(k as AttrKey)}</span><b>{current(k)}</b>
            </button>
          ))}
        </div>
        <span className="ptb-seg" style={{ marginTop: 'auto' }}>
          {RANGES.map((r) => <button key={r} type="button" className={range === r ? 'on' : ''} disabled={rangeDisabled(r, span)} onClick={() => { setRange(r); setHover(null); }}>{RANGE_LABEL[r]}</button>)}
        </span>
      </div>
    </>
  );
}
