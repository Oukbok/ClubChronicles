// =============================================================================
// STADION IN 3D – AUTOS AUF DER RINGSTRASSE (Wunsch Pascal 17.12.2026: „der Rest
// ist ok, wie du es vorschlägst“ – Vorschlag: Autos fahren auf der Ringstraße).
// Je Fahrspur eine Runde um das Gelände, Rechtsverkehr wie Bus und Bahn
// (transit.ts): auf der Südseite fährt die innere Spur in +u. Autos fahren
// gleichmäßig und halten nie; damit sie nie durch eine Straßenbahn, einen Bus
// oder Fußgänger auf dem Überweg fahren, wird ihr Takt vorab geprüft: Bahnen,
// Busse und Fußgänger laufen alle im selben Umlauf (Dauer P oder ein Vielfaches),
// die Autos in P/m. Für jedes Auto wird eine Phase gesucht, in der es über den
// ganzen Umlauf hinweg nie einem anderen Darsteller zu nahe kommt; findet sich
// keine, fährt dieses Auto nicht. Ohne DOM.
// =============================================================================
import type { Acc, Actor, P } from './acc';
import { oneWay, routeOf } from './actors';
import { hash } from './plants';

type Route = ReturnType<typeof routeOf>;
/** Punkt mit Halbmesser (Welt x, y, r). */
export type Pt = [number, number, number];

/** Punkt bei der Weglänge d (auf den Weg begrenzt). */
export function pointAt(r: Route, d: number): P {
  const x = Math.max(0, Math.min(r.len, d));
  let i = 1; while (i < r.at.length - 1 && r.at[i] < x) i++;
  const p0 = r.pts[i - 1], p1 = r.pts[i], seg = r.at[i] - r.at[i - 1] || 1, k = (x - r.at[i - 1]) / seg;
  return [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k];
}

/** Länge und halbe Breite der Fahrzeuge (tramModel.ts, busModel.ts, cars.ts). */
const SIZE: Partial<Record<Actor['kind'], [number, number]>> = { tram: [28.4, 1.4], bus: [12.2, 1.4], car: [4.6, 1.0] };

/** Fahrzeugpunkte zur Zeit t: Kette aus Kreisen entlang des Wegs. */
function vehiclePts(a: Actor, r: Route, t: number, out: Pt[]) {
  const [L, w] = SIZE[a.kind]!, d = oneWay((t * a.speed) / r.len + a.phase, a.stop, a.pause ?? 0.1) * r.len;
  const n = Math.ceil(L / 2.4);
  for (let i = 0; i <= n; i++) { const p = pointAt(r, d - L / 2 + (L * i) / n); out.push([p[0], p[1], w]); }
}

/** Fußgänger mit Zeitfenster (people.ts `ride`): Punkt zur Zeit t oder nichts. */
function riderPt(a: Actor, r: Route, t: number): Pt | null {
  const rd = a.ride!, c = t * rd.rate + rd.phase, x = c - Math.floor(c), w = (x - rd.from) / (rd.to - rd.from);
  if (w <= 0 || w >= 1) return null;
  const p = pointAt(r, w * r.len);
  return [p[0], p[1], 0.9];
}

/** Ringstraße: Grenze des Grundstücks (halbe Länge hx, halbe Breite hy), Abstand `ring`, Breite `road`. */
export interface Ring { hx: number; hy: number; ring: number; road: number }
/** Liegt der Punkt auf der Fahrbahn der Ringstraße (mit Rand)? */
export function onRing(R: Ring, x: number, y: number, pad = 0.3) {
  const dx = Math.abs(x) - R.hx, dy = Math.abs(y) - R.hy, m = Math.max(dx, dy);
  return m > R.ring - pad && m < R.ring + R.road + pad;
}

/**
 * Zeitplan aller Darsteller, die der Ringstraße nahekommen: je Zeitschritt die Punkte über die Dauer `H`.
 * Fahrzeuge zählen, wenn sie an diesem Zeitpunkt in der Nähe der Fahrbahn sind; Fußgänger nur auf der Fahrbahn.
 */
export function schedule(actors: Actor[], R: Ring, H: number, dt: number): Pt[][] {
  const steps = Math.ceil(H / dt), out: Pt[][] = [];
  const near = (x: number, y: number) => onRing(R, x, y, 6);
  const movers = actors.filter((a) => (a.kind === 'tram' || a.kind === 'bus' || a.kind === 'car') && a.oneWay).map((a) => ({ a, r: routeOf(a) }));
  const riders = actors.filter((a) => a.kind === 'person' && a.ride).map((a) => ({ a, r: routeOf(a) }))
    .filter(({ r }) => { for (let d = 0; d <= r.len; d += 1) { const p = pointAt(r, d); if (onRing(R, p[0], p[1])) return true; } return false; });
  const buf: Pt[] = [];
  for (let s = 0; s < steps; s++) {
    const t = s * dt, pts: Pt[] = [];
    for (const { a, r } of movers) { buf.length = 0; vehiclePts(a, r, t, buf); if (buf.some((p) => near(p[0], p[1]))) pts.push(...buf); }
    for (const { a, r } of riders) { const p = riderPt(a, r, t); if (p && onRing(R, p[0], p[1])) pts.push(p); }
    out.push(pts);
  }
  return out;
}

/** Erste Phase aus `phis`, in der `mover(t, φ)` über den ganzen Plan keinem Punkt näher als die Summe der Halbmesser + `gap` kommt. */
export function freePhase(plan: Pt[][], dt: number, phis: number[], mover: (t: number, phi: number) => Pt[], gap = 0.4): number | null {
  for (const phi of phis) {
    let ok = true;
    for (let s = 0; s < plan.length && ok; s++) {
      const obs = plan[s]; if (!obs.length) continue;
      for (const m of mover(s * dt, phi)) {
        for (const o of obs) { const dx = o[0] - m[0], dy = o[1] - m[1], rr = o[2] + m[2] + gap; if (dx * dx + dy * dy < rr * rr) { ok = false; break; } }
        if (!ok) break;
      }
    }
    if (ok) return phi;
  }
  return null;
}

/** Ecken eines geschlossenen Rechtecks abrunden; Anfang und Ende in der Mitte der Südseite. */
function loop(corners: P[], r: number): P[] {
  const out: P[] = [];
  const pts = [[(corners[corners.length - 1][0] + corners[0][0]) / 2, (corners[corners.length - 1][1] + corners[0][1]) / 2] as P, ...corners];
  out.push(pts[0]);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], c = i + 1 < pts.length ? pts[i + 1] : pts[0];
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), rr = Math.min(r, l1 / 2, l2 / 2);
    const p0: P = [b[0] + ((a[0] - b[0]) / l1) * rr, b[1] + ((a[1] - b[1]) / l1) * rr], p2: P = [b[0] + ((c[0] - b[0]) / l2) * rr, b[1] + ((c[1] - b[1]) / l2) * rr];
    for (let k = 0; k <= 6; k++) { const t = k / 6, s = 1 - t; out.push([s * s * p0[0] + 2 * s * t * b[0] + t * t * p2[0], s * s * p0[1] + 2 * s * t * b[1] + t * t * p2[1]]); }
  }
  out.push(pts[0]);
  return out;
}

/**
 * Autos auf beiden Spuren der Ringstraße. `era` 0–3 (Form und Lack wie die geparkten Autos), `busy` = Spieltag.
 * Bahnen, Busse und Fußgänger müssen schon in `acc.actors` stehen.
 */
export function ringTraffic(acc: Acc, R: Ring, era: number, busy = false) {
  const { hx, hy, ring, road } = R;
  // Umlauf der Linie (transit.ts gleicht beide Richtungen an); ohne Linie ein eigener Takt
  const line = acc.actors.filter((a) => (a.kind === 'tram' || a.kind === 'bus') && a.oneWay && a.via?.length);
  const riders = acc.actors.filter((a) => a.kind === 'person' && a.ride);
  const lanes = [ring + 2.2, ring + road - 2.2];
  // innere Spur: auf der Südseite (y = +hy) in +u = −x, also gegen den Uhrzeiger von oben gesehen; äußere Spur umgekehrt
  const inner = (d: number): P[] => [[-(hx + d), hy + d], [-(hx + d), -(hy + d)], [hx + d, -(hy + d)], [hx + d, hy + d]];
  const routes = lanes.map((d, i) => { const c = inner(d); const w = loop(i ? [...c].reverse() : c, 6 + i * 3.6); return { w, r: routeOf({ a: w[0], b: w[w.length - 1], via: w.slice(1, -1) }) }; });
  const P = line.length ? routeOf(line[0]).len / line[0].speed : routes[0].r.len / 9;
  // Autos fahren 8–12 m/s: m Runden je Umlauf
  const m = Math.max(1, Math.round(routes[0].r.len / (P * 10)));
  const Pc = P / m;
  // Prüfdauer: der längste Umlauf eines Fußgängers auf der Fahrbahn (ein Vielfaches von P), sonst P
  const H = Math.max(P, ...riders.map((a) => 1 / a.ride!.rate).filter((T) => Math.abs(T / P - Math.round(T / P)) < 1e-3 && T < 8 * P));
  const dt = 0.25, plan = schedule(acc.actors, R, H, dt);
  const per = busy ? 4 : 3, gap = 16;
  routes.forEach(({ w, r }, lane) => {
    const speed = r.len / Pc, taken: number[] = [];
    for (let i = 0; i < per; i++) {
      const start = (i + hash(lane * 7.1 + i)) / per;
      const phis: number[] = [];
      for (let k = 0; k < 240; k++) {
        const phi = (start + k / 240) % 1;
        if (taken.every((q) => { const d = Math.abs(phi - q) % 1; return Math.min(d, 1 - d) * r.len > gap; })) phis.push(phi);
      }
      const phi = freePhase(plan, dt, phis, (t, ph) => {
        const d = (((t * speed) / r.len + ph) % 1) * r.len;
        return [-1.6, 0, 1.6].map((o) => { const p = pointAt(r, d + o); return [p[0], p[1], 1.0] as Pt; });
      });
      if (phi == null) continue;
      taken.push(phi);
      const k = 4000 + lane * 31 + i * 7.7;
      acc.actors.push({ kind: 'car', a: w[0], b: w[w.length - 1], via: w.slice(1, -1), speed, phase: phi, tint: 'car', oneWay: true, car: [k, era] });
    }
  });
}
