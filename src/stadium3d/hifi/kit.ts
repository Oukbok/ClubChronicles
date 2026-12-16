// =============================================================================
// STADION IN FOTOQUALITÄT – BAUKASTEN DER STADIONTYPEN (Wunsch Pascal 16.12.2026:
// „für jede Epoche in der gleichen Qualität neue Stadien“). Bauteile im
// Querschnitt eines Blocks (d = Abstand nach außen ab Vorderkante, z = Höhe,
// t = 0–1 entlang des Blocks), gesammelt über Acc wie alle Tribünen: Profile
// aus Stahl, Fachwerke, Trapezblech mit echten Rippen, Glasfassaden mit
// Pfosten, Wandplatten mit Fugen, Geländer, Rinnen. In der einfachen
// Grafikstufe entfallen Rippen und kleine Teile (`hi`).
// =============================================================================
import type { BlockId } from '../../types';
import { Acc, Edge, P, V } from '../acc';
import { Dim, Frame, frameOf, lengthOf, pointAt } from '../layout';
import type { Mat } from '../palette';
import { framesOf } from '../styleParts';

export const rect = (d0: number, z0: number, d1: number, z1: number): P[] => [[d0, z0], [d1, z0], [d1, z1], [d0, z1]];
const loop = (p: P[], m: Mat): Edge[] => p.map((a, i) => ({ a, b: p[(i + 1) % p.length], m }));

export class Kit {
  readonly hi: boolean;
  constructor(public acc: Acc, public dim: Dim, public id: BlockId) { this.hi = Acc.hifi; }
  f(t: number): Frame { return frameOf(this.dim, this.id, t); }
  at(t: number, d: number, z: number): V { return pointAt(this.f(t), d, z); }
  len(d = 0) { return lengthOf(this.dim, this.id, d); }
  /** Punkt mit Versatz u entlang des Blocks (Meter). */
  atu(t: number, u: number, d: number, z: number): V { const f = this.f(t); return [f.x + f.nx * d - f.ny * u, f.y + f.ny * d + f.nx * u, z]; }
  /** Querschnitt entlang des Blocks ziehen (mit Deckeln). */
  sweep(m: Mat, p: P[], t0 = 0, t1 = 1, cap = true) { this.acc.sweep(loop(p, m), framesOf(this.dim, this.id, t0, t1), cap ? { poly: p, m } : undefined); }
  /** Offene Linie entlang des Blocks ziehen (Haut ohne Dicke). */
  skin(m: Mat, p: P[], t0 = 0, t1 = 1) { this.acc.sweep(p.slice(0, -1).map((a, i) => ({ a, b: p[i + 1], m })), framesOf(this.dim, this.id, t0, t1)); }
  beam(m: Mat, a: V, b: V, w: number) { this.acc.beam(m, a, b, w); }
  /** Balken im Querschnitt an der Stelle t. */
  sec(m: Mat, t: number, a: P, b: P, w: number) { this.acc.beam(m, this.at(t, a[0], a[1]), this.at(t, b[0], b[1]), w); }
  /** Felder entlang des Blocks: etwa alle `step` Meter (gemessen in Tiefe d), mit beiden Enden. */
  bays(step: number, d: number, fn: (t: number, k: number, n: number) => void, ends = true) {
    const n = Math.max(1, Math.round(this.len(d) / step));
    for (let k = 0; k < n + (ends ? 1 : 0); k++) fn(ends ? k / n : (k + 0.5) / n, k, n);
  }
  /** Fachwerk im Querschnitt an der Stelle t: Ober- und Untergurt (je zwei Punkte), n Felder, Diagonalen im Wechsel. */
  truss(m: Mat, t: number, top: [P, P], bot: [P, P], n: number, wc: number, wd: number) {
    const lp = (q: [P, P], s: number): P => [q[0][0] + (q[1][0] - q[0][0]) * s, q[0][1] + (q[1][1] - q[0][1]) * s];
    this.sec(m, t, top[0], top[1], wc); this.sec(m, t, bot[0], bot[1], wc);
    for (let i = 0; i <= n; i++) {
      const s = i / n;
      this.sec(m, t, lp(top, s), lp(bot, s), wd);
      if (i < n) this.sec(m, t, i % 2 ? lp(top, s) : lp(bot, s), i % 2 ? lp(bot, (i + 1) / n) : lp(top, (i + 1) / n), wd);
    }
  }
  /** Fachwerk entlang des Blocks zwischen zwei Gurten in Tiefe d (Höhen z oben/unten), Felder etwa `panel` m. */
  trussAlong(m: Mat, d: number, zTop: number, zBot: number, panel: number, wc: number, wd: number, t0 = 0, t1 = 1, dBot = d) {
    const n = Math.max(2, Math.round((this.len(d) * (t1 - t0)) / panel));
    for (let i = 0; i < n; i++) {
      const a = t0 + ((t1 - t0) * i) / n, b = t0 + ((t1 - t0) * (i + 1)) / n;
      this.beam(m, this.at(a, d, zTop), this.at(b, d, zTop), wc); this.beam(m, this.at(a, dBot, zBot), this.at(b, dBot, zBot), wc);
      this.beam(m, this.at(a, dBot, zBot), this.at(a, d, zTop), wd);
      this.beam(m, i % 2 ? this.at(a, d, zTop) : this.at(a, dBot, zBot), i % 2 ? this.at(b, dBot, zBot) : this.at(b, d, zTop), wd);
    }
    this.beam(m, this.at(t1, dBot, zBot), this.at(t1, d, zTop), wd);
  }
  /**
   * Rippen auf einer Fläche, deren Querschnitt `path` ist (von vorn nach hinten): Trapezblech quer zum Block,
   * alle `pitch` Meter eine Rippe (Breite w, Höhe h). Nur hohe Grafikstufe.
   */
  ribs(m: Mat, path: P[], pitch = 0.3, w = 0.11, h = 0.045, t0 = 0, t1 = 1, up = 1) {
    if (!this.hi) return;
    const dm = path.reduce((s, p) => s + p[0], 0) / path.length, n = Math.max(1, Math.round((this.len(dm) * (t1 - t0)) / pitch));
    for (let i = 0; i < n; i++) {
      const t = t0 + ((t1 - t0) * (i + 0.5)) / n;
      for (let k = 0; k + 1 < path.length; k++) {
        const [a, b] = [path[k], path[k + 1]];
        // Normale des Abschnitts im Querschnitt (nach oben bzw. außen)
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nd = (-dz / l) * up, nz = (dx / l) * up;
        const p = (q: P, u: number, o: number) => this.atu(t, u, q[0] + nd * o, q[1] + nz * o);
        const a0 = p(a, -w / 2, 0), a1 = p(a, w / 2, 0), b0 = p(b, -w / 2, 0), b1 = p(b, w / 2, 0);
        const a2 = p(a, -w * 0.3, h), a3 = p(a, w * 0.3, h), b2 = p(b, -w * 0.3, h), b3 = p(b, w * 0.3, h);
        const q = this.acc.detail ?? this.acc;
        q.quad(m, a2, a3, b3, b2); q.quad(m, a0, a2, b2, b0); q.quad(m, a3, a1, b1, b3);
      }
    }
  }
  /** Senkrechte Rippen einer Blechwand außen in Tiefe d (Trapezblech stehend), z0–z1. */
  wallRibs(m: Mat, d: number, z0: number, z1: number, pitch = 0.3, t0 = 0, t1 = 1) {
    if (!this.hi) return;
    const n = Math.max(1, Math.round((this.len(d) * (t1 - t0)) / pitch));
    for (let i = 0; i < n; i++) {
      const t = t0 + ((t1 - t0) * (i + 0.5)) / n, w = 0.11, h = 0.045;
      const p = (u: number, o: number, z: number) => this.atu(t, u, d + o, z);
      const q = this.acc.detail ?? this.acc;
      q.quad(m, p(-w * 0.3, h, z0), p(-w * 0.3, h, z1), p(w * 0.3, h, z1), p(w * 0.3, h, z0));
      q.quad(m, p(-w / 2, 0, z0), p(-w / 2, 0, z1), p(-w * 0.3, h, z1), p(-w * 0.3, h, z0));
      q.quad(m, p(w * 0.3, h, z0), p(w * 0.3, h, z1), p(w / 2, 0, z1), p(w / 2, 0, z0));
    }
  }
  /** Glasfassade in Tiefe d: Scheibenband, Pfosten alle `mull` m, Riegel alle `tran` m Höhe. */
  glazing(d: number, z0: number, z1: number, mull = 1.5, tran = 3, t0 = 0, t1 = 1, frame: Mat = 'steel') {
    this.sweep('glass', rect(d, z0, d + 0.06, z1), t0, t1);
    const n = Math.max(1, Math.round((this.len(d) * (t1 - t0)) / mull));
    for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n; this.beam(frame, this.at(t, d + 0.1, z0), this.at(t, d + 0.1, z1), this.hi ? 0.08 : 0.1); }
    if (this.hi) for (let z = z0; z <= z1 + 0.01; z += tran) this.sweep(frame, rect(d + 0.05, z - 0.05, d + 0.15, z + 0.05), t0, t1, false);
  }
  /** Plattenfugen einer Wand außen in Tiefe d: senkrecht alle `w` m, waagerecht alle `h` m (nur hohe Stufe). */
  joints(d: number, z0: number, z1: number, w = 3, h = 0, t0 = 0, t1 = 1, m: Mat = 'soffit') {
    if (!this.hi) return;
    const n = Math.max(1, Math.round((this.len(d) * (t1 - t0)) / w));
    for (let i = 1; i < n; i++) { const t = t0 + ((t1 - t0) * i) / n; this.beam(m, this.at(t, d + 0.005, z0), this.at(t, d + 0.005, z1), 0.04); }
    if (h) for (let z = z0 + h; z < z1 - 0.1; z += h) this.sweep(m, rect(d - 0.01, z - 0.02, d + 0.02, z + 0.02), t0, t1, false);
  }
  /** Geländer an der Kante in Tiefe d, Höhe z: Handlauf, Knieleiste, Pfosten alle 1,5 m. */
  rail(d: number, z: number, t0 = 0, t1 = 1, h = 1.1, m: Mat = 'steel') {
    if (!this.hi) return;
    this.sweep(m, rect(d - 0.03, z + h - 0.03, d + 0.03, z + h + 0.03), t0, t1, false);
    this.sweep(m, rect(d - 0.015, z + h * 0.5 - 0.015, d + 0.015, z + h * 0.5 + 0.015), t0, t1, false);
    const n = Math.max(1, Math.round((this.len(d) * (t1 - t0)) / 1.5));
    for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n; this.beam(m, this.at(t, d, z), this.at(t, d, z + h), 0.05); }
  }
  /** Rundes Bauteil (Turm, Rohr, Säule) aus beliebigem Material zwischen a und b, Radius r. */
  cyl(m: Mat, a: V, b: V, r: number, n = 16, caps = true) {
    const dir: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...dir) || 1;
    const up: V = Math.abs(dir[2]) / len > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const cr = (p: V, q: V): V => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const nm = (p: V): V => { const l = Math.hypot(...p) || 1; return [(p[0] / l) * r, (p[1] / l) * r, (p[2] / l) * r]; };
    const s = nm(cr(dir, up)), t = nm(cr(dir, s));
    const ring = (o: V) => Array.from({ length: n }, (_, i) => { const c = Math.cos((i / n) * Math.PI * 2), q = Math.sin((i / n) * Math.PI * 2); return [o[0] + s[0] * c + t[0] * q, o[1] + s[1] * c + t[1] * q, o[2] + s[2] * c + t[2] * q] as V; });
    const ra = ring(a), rb = ring(b);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.acc.quad(m, ra[i], ra[j], rb[j], rb[i]); }
    if (caps) for (let i = 1; i + 1 < n; i++) { this.acc.tri(m, ra[0], ra[i + 1], ra[i]); this.acc.tri(m, rb[0], rb[i], rb[i + 1]); }
  }
  /**
   * Bogenreihe in einer Wand (Außenfläche in Tiefe d, Dicke th): Pfeiler, Bögen mit Laibung, Wand darüber bis zTop.
   * Felder etwa `bay` m, Öffnung `open` m breit, Kämpfer bei zs; hinter den Öffnungen eine dunkle Rückwand.
   */
  arcade(m: Mat, d: number, th: number, zs: number, zTop: number, bay = 5, open = 3.4, back: Mat = 'soffit', t0 = 0, t1 = 1) {
    const L = this.len(d) * (t1 - t0), n = Math.max(1, Math.round(L / bay)), r = Math.min(open / 2, (L / n) * 0.42), seg = this.hi ? 10 : 5;
    this.sweep(back, rect(d - th - 0.4, 0, d - th - 0.1, zTop), t0, t1);
    this.sweep(m, rect(d - th, zs + r, d, zTop), t0, t1);
    for (let i = 0; i < n; i++) {
      const a = t0 + ((t1 - t0) * i) / n, b = t0 + ((t1 - t0) * (i + 1)) / n, mid = (a + b) / 2, half = r / (L / (t1 - t0));
      // Pfeiler zwischen den Öffnungen
      this.sweep(m, rect(d - th, 0, d, zs + r), a, mid - half);
      this.sweep(m, rect(d - th, 0, d, zs + r), mid + half, b);
      // Bogenzwickel: Fläche zwischen Halbkreis und Kämpferlinie + r, außen und innen, dazu die Laibung
      for (let q = 0; q < seg; q++) {
        const p0 = Math.PI * (q / seg), p1 = Math.PI * ((q + 1) / seg);
        const u0 = -Math.cos(p0) * r, u1 = -Math.cos(p1) * r, z0 = zs + Math.sin(p0) * r, z1 = zs + Math.sin(p1) * r;
        for (const [dd, flip] of [[d, false], [d - th, true]] as [number, boolean][]) {
          const A = this.atu(mid, u0, dd, z0), B = this.atu(mid, u1, dd, z1), C = this.atu(mid, u1, dd, zs + r), D = this.atu(mid, u0, dd, zs + r);
          if (flip) this.acc.quad(m, A, D, C, B); else this.acc.quad(m, A, B, C, D);
        }
        this.acc.quad(m, this.atu(mid, u0, d, z0), this.atu(mid, u0, d - th, z0), this.atu(mid, u1, d - th, z1), this.atu(mid, u1, d, z1));
      }
    }
  }
  /** Dachrinne (offenes U) entlang der Kante in Tiefe d, Oberkante z; `out` = Seite nach außen (+1 hinten, -1 vorn). */
  gutter(d: number, z: number, out: 1 | -1, m: Mat = 'steel', t0 = 0, t1 = 1) {
    const w = 0.28 * out;
    this.skin(m, [[d, z], [d, z - 0.22], [d + w, z - 0.22], [d + w, z]], t0, t1);
  }
}
