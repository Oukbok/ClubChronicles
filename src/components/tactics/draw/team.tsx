// =============================================================================
// Taktik-Seite, weiße Einzeichnungen: Anweisungen der Mannschaft (Wunsch Pascal:
// „universal, unter jeder möglichen Aufstellung“). Die Zeichen hängen deshalb nur
// an den Anweisungen – drei Angriffsbahnen, Aufbau, Flanken; Pressing-Linie,
// Abwehrlinie, Abseitsfalle, Raumfelder. Nur Manndeckung und der Gegenspieler im
// Fokus zeigen auf Spieler (ohne sie gäbe es dort nichts zu zeigen).
// Maße aus der abgestimmten Vorlage (Feld 578 × 714), umgerechnet auf das Feld.
// =============================================================================
import type { ReactNode } from 'react';
import { OppDot, Stroke, type Lbl } from './bits';
import { type Box, type Pt, type Size, exitPoint, grow, hits, labelWidth, place, r1, unit, xy } from './geo';

/** Schriftgröße der Beschriftungen in Feld-Pixeln (CSS `.tax-lbl`). */
export const LBL = 17.6;
export const lblBox = (text: string, x: number, y: number, align: 'start' | 'middle' | 'end' = 'middle'): Box => {
  const w = labelWidth(text, LBL), h = LBL + 6;
  return { x: align === 'start' ? x : align === 'end' ? x - w : x - w / 2, y: y - h / 2, w, h };
};

export interface TeamDraw { shapes: ReactNode[]; labels: Lbl[] }
export interface BallState { buildup: number; tempo: number; width: number; cross: number }
export interface DefState { pressing: number; line: number; trap: boolean; zone: boolean }
export interface MarkSpot { id: string; c: Pt; card: Box }
export interface FocusSpot { name: string; mode: string; at: Pt; marker: Pt | null }

const BUILD_TXT = ['kurz', 'gemischt', 'lang'];
const CROSS_TXT = ['flach', 'gemischt', 'hoch'];
const WIDTH_TXT = ['Mitte', 'eher Mitte', 'ausgewogen', 'eher Flügel', 'Flügel'];
const TEMPO_TXT = ['sehr ruhig', 'ruhig', 'normal', 'schnell', 'sehr schnell'];

/** Punkt auf der quadratischen Kurve a–c–b bei t. */
const qAt = (a: Pt, c: Pt, b: Pt, t: number): Pt => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y });

/**
 * Beschriftung direkt an der Linie (Wunsch Pascal 12/2026, Mockup „Ruhige Linien“): die Schrift läuft auf dem
 * Pfad `pid` und sitzt an der ersten Stelle, an der keine Karte liegt (Kandidaten = Anteile der Pfadlänge).
 */
function onPath(k: string, pid: string, text: string, at: (t: number) => Pt, ts: number[], cards: readonly Box[], s: Size, u: number): ReactNode {
  const half = labelWidth(text, PTXT) / 2;
  let best = ts[0], bestHits = Infinity;
  for (const t of ts) {
    const pts = [at(t), at(Math.max(0, t - 0.08)), at(Math.min(1, t + 0.08))];
    const n = pts.reduce((m, p) => m + cards.filter((c) => hits(c, { x: p.x - half / 3, y: p.y - 22 * u, w: (2 * half) / 3, h: 24 * u })).length + (p.x < half / 2 || p.x > s.w - half / 2 ? 1 : 0), 0);
    if (n < bestHits) { bestHits = n; best = t; }
    if (n === 0) break;
  }
  return (
    <text key={k} className="tax-ptxt" dy={r1(-7 * u)}>
      <textPath href={`#${pid}`} startOffset={`${Math.round(best * 100)}%`} textAnchor="middle">{text}</textPath>
    </text>
  );
}
/** Schriftgröße der Beschriftungen am Pfad (CSS `.tax-ptxt`). */
export const PTXT = 16;

/**
 * Mit Ball (Grundansicht „Ruhige Linien“, Wahl Pascal 12/2026): dünne, durchgezogene Linien mit kleinen Spitzen,
 * Beschriftung am Weg statt Legende. Breite = Klammern an beiden Seiten (je enger, desto weiter innen),
 * Tempo = Pfeil in der Mitte mit Tempostrichen, Aufbau = Weg aus dem Torraum, Flanken = Bogen in den Strafraum.
 */
export function teamBall(id: string, s: Size, st: BallState, cards: readonly Box[] = []): TeamDraw {
  const u = unit(s), X = (v: number) => (v * s.w) / 578, Y = (v: number) => (v * s.h) / 714;
  const W = s.w, mid = W / 2;
  const shapes: ReactNode[] = [];
  const labels: Lbl[] = [];
  const w = 1.9 * u;
  // Breite: Klammern
  const wi = Math.max(0, Math.min(4, st.width));
  const bx = X(10) + ((4 - wi) / 4) * (W * 0.27 - X(10));
  const y1 = Y(205), y2 = Y(440), tick = 11 * u;
  const wText = `Breite ${WIDTH_TXT[wi]}`;
  for (const d of [1, -1]) {
    const x = d > 0 ? bx : W - bx;
    shapes.push(<Stroke key={`wb${d}`} id={id} w={1.5 * u} d={`M${r1(x + d * tick)} ${r1(y1)}H${r1(x)}V${r1(y2)}H${r1(x + d * tick)}`} />);
    const tx = wi >= 2 ? x + d * 20 * u : x - d * 10 * u;
    shapes.push(<text key={`wt${d}`} className="tax-ptxt" textAnchor="middle" transform={`translate(${r1(tx)} ${r1((y1 + y2) / 2)}) rotate(-90)`} dy={r1(5 * u)}>{wText}</text>);
  }
  // Tempo: Pfeil in der Mitte, Tempostriche ab „schnell“
  const ti = Math.max(0, Math.min(4, st.tempo));
  const tb = Y(400), tt = tb - Y(70 + ti * 22);
  shapes.push(<Stroke key="tp" id={id} w={w} tip d={`M${r1(mid)} ${r1(tb)}V${r1(tt)}`} />);
  for (let i = 0; i < Math.max(0, ti - 2); i++) for (const d of [-1, 1]) {
    const x = mid + d * (8 + i * 7) * u;
    shapes.push(<Stroke key={`ts${i}${d}`} id={id} w={1.2 * u} casing={false} d={`M${r1(x)} ${r1(tb - 14 * u)}V${r1(tt + 30 * u + i * 12 * u)}`} />);
  }
  const tText = `Tempo ${TEMPO_TXT[ti]}`;
  labels.push({ key: 'tempo', text: tText, cands: [lblBox(tText, mid + 22 * u, (tb + tt) / 2, 'start'), lblBox(tText, mid - 22 * u, (tb + tt) / 2, 'end'), lblBox(tText, mid + 22 * u, tt + 20 * u, 'start'), lblBox(tText, mid - 22 * u, tt + 20 * u, 'end'), lblBox(tText, mid, tb + 20 * u), lblBox(tText, mid, tt - 22 * u)] });
  // Flanken: ein Weg je Seite in den Strafraum (flach = gerade, hoch = hoher Bogen); rechts rückwärts gezeichnet,
  // damit die Schrift lesbar bleibt
  if (wi > 0) {
    const ci = Math.max(0, Math.min(2, st.cross));
    const from = (d: number): Pt => ({ x: d > 0 ? X(36) : W - X(36), y: Y(168) });
    const to = (d: number): Pt => ({ x: mid - d * X(62), y: Y(72) });
    const ctl = (d: number): Pt => { const a = from(d), b = to(d); const lift = [0, 0.55, 1][ci]; return { x: (a.x + b.x) / 2 - d * X(30) * lift, y: Math.min(a.y, b.y) - Y(70) * lift + (1 - lift) * ((a.y + b.y) / 2 - Math.min(a.y, b.y)) }; };
    const cText = `Flanke ${CROSS_TXT[ci]}`;
    for (const d of [1, -1]) {
      const a = d > 0 ? from(d) : to(d), b = d > 0 ? to(d) : from(d), c = ctl(d), pid = `${id}-cr${d > 0 ? 'l' : 'r'}`;
      shapes.push(<Stroke key={`cr${d}`} id={id} pid={pid} w={w} tip={d > 0 ? true : undefined} tipStart={d < 0} d={`M${xy(a)}Q${xy(c)} ${xy(b)}`} />);
      shapes.push(onPath(`crt${d}`, pid, cText, (t) => qAt(a, c, b, t), [0.5, 0.4, 0.6, 0.3, 0.7], cards, s, u));
    }
  }
  // Aufbau: kurz = zwei kurze Wege aus dem Torraum, lang = Bogen auf den rechten Flügel
  const bi = Math.max(0, Math.min(2, st.buildup));
  const bText = `Aufbau ${BUILD_TXT[bi]}`;
  if (bi <= 1) for (const d of [-1, 1]) shapes.push(<Stroke key={`bs${d}`} id={id} w={w} tip d={`M${r1(mid + d * X(52))} ${r1(Y(640))}L${r1(mid + d * X(140))} ${r1(Y(600))}`} />);
  if (bi >= 1) {
    const a = { x: mid + X(50), y: Y(655) }, c = { x: W - X(18), y: Y(520) }, b = { x: W - X(72), y: Y(262) }, pid = `${id}-bl`;
    shapes.push(<Stroke key="bl" id={id} pid={pid} w={w} tip d={`M${xy(a)}Q${xy(c)} ${xy(b)}`} />);
    shapes.push(onPath('blt', pid, bText, (t) => qAt(a, c, b, t), [0.55, 0.7, 0.4, 0.8, 0.3], cards, s, u));
  } else labels.push({ key: 'buildup', text: bText, cands: [lblBox(bText, mid - X(150), Y(628)), lblBox(bText, mid + X(150), Y(628)), lblBox(bText, mid - X(150), Y(668)), lblBox(bText, mid + X(150), Y(668)), lblBox(bText, mid, Y(700))] });
  return { shapes, labels };
}

const PRESS_Y = [470, 400, 330, 235, 150];
const PRESS_TXT = ['abwartend', 'tief', 'ab Mittellinie', 'hoch', 'ganz vorn'];
const LINE_TXT = ['sehr tief', 'tief', 'normal', 'hoch', 'sehr hoch'];
const LINE_Y = [610, 570, 530, 490, 450];

/**
 * Gegen den Ball: Pressing-Linie mit Zone, Abwehrlinie, Abseitsfalle, Deckung, Gegenspieler im Fokus.
 * `markTone(slot)`: zeigt dieser Spieler auf einen Gegenspieler-Punkt? (`t` Manndeckung der Mannschaft,
 * `p` Einzelanweisung des gewählten Spielers, null = nein).
 */
export function teamDef(id: string, s: Size, st: DefState, marks: readonly MarkSpot[], cards: readonly Box[], focus: FocusSpot | null, markTone: (slot: string) => 't' | 'p' | null): TeamDraw {
  const u = unit(s), X = (v: number) => (v * s.w) / 578, Y = (v: number) => (v * s.h) / 714;
  const W = s.w;
  const yl = Y(LINE_Y[st.line] ?? LINE_Y[2]);
  const yp = Math.min(Y(PRESS_Y[st.pressing] ?? PRESS_Y[2]), yl - Y(80));
  const shapes: ReactNode[] = [];
  const labels: Lbl[] = [];
  /**
   * Lagen für eine Beschriftung an einer Linie: zuerst knapp an der Linie (bevorzugte Seite, dann Zwischenlagen –
   * zwischen den Karten ist fast immer Platz), danach schrittweise weiter weg (`dys` in Vorlagen-Pixeln).
   */
  const sweep = (text: string, y0: number, dys: number[], order: ('start' | 'middle' | 'end')[]): Box[] => {
    const out: Box[] = [];
    const ks = order[0] === 'end' ? [0.74, 0.62, 0.38, 0.26, 0.86, 0.14, 0.5] : [0.26, 0.38, 0.62, 0.74, 0.14, 0.86, 0.5];
    for (const dy of dys) {
      const y = y0 + dy * u;
      for (const a of order) out.push(lblBox(text, a === 'start' ? X(14) : a === 'end' ? W - X(14) : W / 2, y, a));
      for (const k of ks) out.push(lblBox(text, W * k, y));
    }
    return out;
  };
  // Block (Wahl Pascal 12/2026, Mockup „Block gegen den Ball“): Pressinglinie durchgezogen, Abwehrlinie gestrichelt,
  // dazwischen der Block als helle Fläche, am Rand der Abstand in Metern
  const bx0 = X(58), bx1 = W - X(58);
  shapes.push(<rect key="blk" className="tax-zone" x={r1(bx0)} y={r1(yp)} width={r1(bx1 - bx0)} height={r1(yl - yp)} rx={r1(5 * u)} strokeWidth={r1(1.2 * u)} />);
  shapes.push(<Stroke key="pl" id={id} w={2.2 * u} d={`M0 ${r1(yp)}L${r1(W)} ${r1(yp)}`} />);
  const pt = `Pressing ${PRESS_TXT[st.pressing] ?? 'Mittelfeld'}`;
  labels.push({ key: 'press', text: pt, cands: sweep(pt, yp, [-13, 14, -36, 37, -59, 60], ['end', 'start', 'middle']) });
  shapes.push(<Stroke key="dl" id={id} w={2.4 * u} dash={`${r1(12 * u)} ${r1(7 * u)}`} d={`M0 ${r1(yl)}L${r1(W)} ${r1(yl)}`} />);
  const lt = `Abwehrlinie ${LINE_TXT[st.line] ?? 'normal'}${st.trap ? ' · Abseitsfalle' : ''}`;
  labels.push({ key: 'line', text: lt, cands: sweep(lt, yl, [14, 37, -13, -36, 60], ['end', 'middle', 'start']) });
  const mx = X(30);
  shapes.push(<Stroke key="dist" id={id} w={1.5 * u} tip="s" tipStart d={`M${r1(mx)} ${r1(yp + 7 * u)}V${r1(yl - 7 * u)}`} />);
  const meters = `${Math.round(((yl - yp) / s.h) * 105)} m`;
  labels.push({ key: 'dist', text: meters, cands: [0.5, 0.3, 0.7, 0.15, 0.85].flatMap((k) => [lblBox(meters, mx + 10 * u, yp + (yl - yp) * k, 'start'), lblBox(meters, mx + X(150), yp + (yl - yp) * k)]) });
  if (st.zone) labels.push({ key: 'mark', text: 'Raumdeckung', cands: [...sweep('Raumdeckung', yp, [37, 60], ['end', 'middle']), ...sweep('Raumdeckung', yl, [-36, -59], ['end', 'middle'])] });
  // Keine Gegenspieler-Punkte an den Manndeckern (Wunsch Pascal 13.12.2026: „ergeben keinen Sinn, verwirren nur“);
  // die Deckungsart steht als Beschriftung im Feld.
  void marks; void markTone;
  if (!st.zone) labels.push({ key: 'mark', text: 'Manndeckung', cands: [...sweep('Manndeckung', yp, [14, 37, 60, 83], ['end', 'middle', 'start']), ...sweep('Manndeckung', yl, [-13, -36], ['end', 'middle'])] });
  if (focus) {
    const c = focus.at, r = 13 * u;
    if (focus.marker) shapes.push(<Stroke key="fl" id={id} w={2.4 * u} d={`M${xy(focus.marker)}L${xy(c)}`} />);
    shapes.push(
      <g key="fx">
        <circle cx={r1(c.x)} cy={r1(c.y)} r={r1(r)} className="tax-dot t big" strokeWidth={r1(2.4 * u)} />
        <path className="tax-ln t" strokeWidth={r1(2.4 * u)} d={`M${r1(c.x - 19 * u)} ${r1(c.y)}h${r1(12 * u)}M${r1(c.x + 7 * u)} ${r1(c.y)}h${r1(12 * u)}M${r1(c.x)} ${r1(c.y - 19 * u)}v${r1(12 * u)}M${r1(c.x)} ${r1(c.y + 7 * u)}v${r1(12 * u)}`} />
      </g>,
    );
    const ringOf = (text: string): Box[] => {
      const ring: Box[] = [];
      for (const dy of [32, -32, 54, -54, 0, 78, -78, 102, -102]) for (const dx of [0, 70, -70, 140, -140]) {
        if (dy === 0) { if (dx > 0) ring.push(lblBox(text, c.x + 24 * u, c.y, 'start')); else if (dx < 0) ring.push(lblBox(text, c.x - 24 * u, c.y, 'end')); continue; }
        ring.push(lblBox(text, c.x + dx * u, c.y + dy * u));
      }
      return ring;
    };
    const text = `${focus.name} · ${focus.mode}`;
    // zuerst platzieren: der Name gehört unmittelbar an das Fadenkreuz
    labels.unshift({ key: 'focus', text, cands: ringOf(text), short: { text: focus.name, cands: ringOf(focus.name) } });
  }
  return { shapes, labels };
}

/** Freie Stelle für den Gegenspieler-Punkt eines Manndeckers: schräg vor ihm, sonst seitlich. */
export function markDot(s: Size, m: MarkSpot, blocked: readonly Box[], u: number): Pt {
  const { card } = m;
  const dx = card.w / 2 + 12 * u, up = card.y - 4 * u, r = 9 * u;
  const inward = m.c.x <= s.w / 2 ? 1 : -1;
  const cands: Pt[] = [
    { x: m.c.x + inward * dx, y: up }, { x: m.c.x - inward * dx, y: up },
    { x: m.c.x + inward * (dx + 10 * u), y: card.y + card.h * 0.35 }, { x: m.c.x - inward * (dx + 10 * u), y: card.y + card.h * 0.35 },
    { x: m.c.x + inward * dx * 0.5, y: card.y - 16 * u }, { x: m.c.x - inward * dx * 0.5, y: card.y - 16 * u },
  ];
  const i = place(s, cands.map((c) => ({ x: c.x - r, y: c.y - r, w: 2 * r, h: 2 * r })), blocked);
  return cands[i];
}
