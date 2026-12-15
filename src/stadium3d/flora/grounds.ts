// =============================================================================
// STADION IN 3D – GRÜN RUND UMS STADION (Wunsch Pascal 15.12.2026: „passende
// Vegetation im Stadion und Umfeld, qualitativ hochwertig“). Gestaltet den
// Grünring zwischen Vorplatz und Grundstücksgrenze und die Pflanzflächen auf
// dem Vorplatz wie bei echten Stadien – je Epoche und Klima:
//   • Allee am Rand des Vorplatzes: eine Baumart, gleicher Abstand, gleiches
//     Alter (in den Siebzigern oft Pappeln, am Mittelmeer Platanen/Palmen).
//   • Im Grünring Baumgruppen aus zwei bis vier Parkbäumen mit Strauchsäumen,
//     in den großen Ecken kleine Haine; ab 1985 eine Hecke innen am Zaun.
//   • Auf dem Vorplatz bis 1989 Rasenbeete mit Hecke, 1990–2009 Hochbeete
//     mit Einfassung und Sträuchern, ab 2010 Baumraster mit Baumscheiben und
//     Rundbänken, ab 2020 dazu Staudeninseln mit Gräsern (Regengarten).
// Fest je Lage (hash): jedes Öffnen zeigt dasselbe Bild. Ohne DOM.
// =============================================================================
import type { Acc } from '../acc';
import type { Dim, Frame } from '../layout';
import { blob, hash, tree } from '../plants';
import { floraContext } from './instances';
import { avenueTree, pickTree, type Climate } from './species';

/** Punkt (x, y) mit Abstand m frei? (venues.ts: nicht auf einem Platz, nicht auf der Zufahrt) */
export type Free = (x: number, y: number, m: number) => boolean;

/** Punkte entlang eines abgerundeten Rechtecks (halbe Breite hx, halbe Höhe hy, Eckradius rr) im Abstand `step`. */
export function roundRect(hx: number, hy: number, rr: number, step: number, shift = 0): { x: number; y: number; nx: number; ny: number }[] {
  const sx = hx - rr, sy = hy - rr, arc = (Math.PI / 2) * rr, total = 4 * arc + 4 * sx + 4 * sy;
  const out: { x: number; y: number; nx: number; ny: number }[] = [];
  // Abschnitte gegen den Uhrzeigersinn ab der Mitte der Südseite (y = −hy)
  const segs: [number, (t: number) => [number, number, number, number]][] = [
    [sx, (t) => [t, -hy, 0, -1]],
    [arc, (t) => { const a = -Math.PI / 2 + t / rr; return [sx + Math.cos(a) * rr, -sy + Math.sin(a) * rr, Math.cos(a), Math.sin(a)]; }],
    [2 * sy, (t) => [hx, -sy + t, 1, 0]],
    [arc, (t) => { const a = t / rr; return [sx + Math.cos(a) * rr, sy + Math.sin(a) * rr, Math.cos(a), Math.sin(a)]; }],
    [2 * sx, (t) => [sx - t, hy, 0, 1]],
    [arc, (t) => { const a = Math.PI / 2 + t / rr; return [-sx + Math.cos(a) * rr, sy + Math.sin(a) * rr, Math.cos(a), Math.sin(a)]; }],
    [2 * sy, (t) => [-hx, sy - t, -1, 0]],
    [arc, (t) => { const a = Math.PI + t / rr; return [-sx + Math.cos(a) * rr, -sy + Math.sin(a) * rr, Math.cos(a), Math.sin(a)]; }],
    [sx, (t) => [-sx + t, -hy, 0, -1]],
  ];
  for (let s = shift; s < total - 0.01; s += step) {
    let d = s;
    for (const [len, at] of segs) { if (d <= len) { const [x, y, nx, ny] = at(d); out.push({ x, y, nx, ny }); break; } d -= len; }
  }
  return out;
}

const GREENS = ['hedge', 'treeDark', 'treeLight', 'tree'] as const;
/** Blühende Sträucher je Klima (Hex): Rhododendron/Hortensie, Oleander/Bougainvillea, Hibiskus. */
const BLOOM: Record<Climate, string[]> = {
  temperate: ['#c25a7a', '#e8e4ec', '#b6a0d4'], boreal: ['#e8e4ec', '#c25a7a'],
  mediterranean: ['#d8789a', '#c23a6a', '#f2efe6'], arid: ['#c23a6a', '#e6a23a'],
  subtropical: ['#c23a6a', '#e07a3a', '#b04ac0'], tropical: ['#d8323a', '#e07a3a', '#c23a6a'],
};
/** Ziergräser und Stauden der Regengärten (Hex): Strohgelb, Silbergrün, Lavendel. */
const GRASS = ['#b9b072', '#a3b48a', '#8f84b8', '#c9b97a'];

function shrubRing(acc: Acc, x: number, y: number, n: number, rad: number, k: number, climate: Climate, year: number) {
  for (let i = 0; i < n; i++) {
    const a = hash(k + i * 3.3) * Math.PI * 2, d = rad * (0.4 + hash(k + i * 5.1) * 0.7), r = 0.8 + hash(k + i * 7.7) * 0.9;
    const bl = BLOOM[climate], flower = year >= 1980 && hash(k + i * 9.1) < 0.3;
    blob(acc, flower ? 'hedge' : GREENS[Math.floor(hash(k + i * 2.2) * GREENS.length)], [x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.7], r, r * 0.8, k + i * 11);
    if (flower) blob(acc, 'tree', [x + Math.cos(a) * d, y + Math.sin(a) * d, r * 1.25], r * 0.65, r * 0.35, k + i * 13), recolorLast(acc, bl[Math.floor(hash(k + i) * bl.length)]);
  }
}
/** Färbt den zuletzt gemerkten Strauch um (Blüte obenauf). */
function recolorLast(acc: Acc, hex: string) { const p = acc.plants[acc.plants.length - 1]; if (p && p.kind === 'bush') p.color = hex; }

/**
 * Pflanzt den Grünring und die Vorplatzbeete. `plaza` = Abstand des Vorplatzrands vom Spielfeld, `fence` = Abstand
 * der Grundstücksgrenze (fehlt = keine Grenze, Vorschau). `free` hält Plätze und Zufahrten frei.
 */
export function plantGrounds(acc: Acc, dim: Dim, plaza: number, fence: number | null, free: Free, year = 2000) {
  const fc = floraContext(), climate = fc.climate, seed = fc.seed;
  const hx = dim.fx + plaza, hy = dim.fy + plaza, rr = dim.r + plaza;
  // 1) Allee: 5 m außerhalb des Vorplatzes, alle 11 m, eine Art – die Bäume wurden zusammen gepflanzt
  const av = avenueTree(climate, year, hash(seed + 3)), age = Math.min(1.25, 0.75 + (year - 1975) * 0.008);
  for (const p of roundRect(hx + 5, hy + 5, rr + 5, av === 'poplar' ? 8 : 11, 5)) {
    if (!free(p.x, p.y, 3)) continue;
    tree(acc, p.x, p.y, age * (0.95 + hash(p.x * 0.3 + p.y) * 0.1), { id: av });
  }
  // 2) Baumgruppen mit Strauchsaum im Grünring (bis zur Hecke am Zaun)
  const ring = fence != null ? Math.max(8, fence - plaza - 4) : 18;
  let k = seed * 13;
  for (const p of roundRect(hx + 13, hy + 13, rr + 13, 31, 14)) {
    k += 7.3;
    if (hash(k) < 0.22) continue; // Lichtung
    const x = p.x + p.nx * (hash(k + 1) - 0.5) * Math.min(6, ring * 0.4), y = p.y + p.ny * (hash(k + 1) - 0.5) * Math.min(6, ring * 0.4);
    if (!free(x, y, 5)) continue;
    const n = 1 + Math.floor(hash(k + 2) * 3);
    for (let i = 0; i < n; i++) {
      const a = hash(k + 3 + i) * Math.PI * 2, d = i ? 3.5 + hash(k + 5 + i) * 3 : 0, tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d;
      if (free(tx, ty, 4)) tree(acc, tx, ty, 0.85 + hash(k + 7 + i) * 0.55, { id: pickTree(climate, 'park', hash(k + 9 + i)) });
    }
    if (year >= 1978) shrubRing(acc, x + p.nx * 3, y + p.ny * 3, 3 + Math.floor(hash(k + 11) * 4), 5, k + 13, climate, year);
  }
  // 3) Haine in den großen Ecken zwischen rundem Vorplatz und eckiger Grenze
  if (fence != null) {
    const ex = dim.fx + fence, ey = dim.fy + fence;
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      for (let i = 0; i < 14; i++) {
        const kk = seed + sx * 31 + sy * 17 + i * 4.7;
        const x = sx * (ex - 6 - hash(kk) * 34), y = sy * (ey - 6 - hash(kk + 1) * 34);
        // nur außerhalb des Allee-Rings (Abstand zur Ecke des Vorplatzes)
        const cx = sx * (dim.fx - dim.r), cy = sy * (dim.fy - dim.r);
        if (Math.hypot(x - cx, y - cy) < rr + 16 || !free(x, y, 4)) continue;
        tree(acc, x, y, 0.9 + hash(kk + 2) * 0.6, { id: pickTree(climate, 'park', hash(kk + 3)) });
        if (i % 3 === 0 && year >= 1978) shrubRing(acc, x, y, 3, 4.5, kk + 5, climate, year);
      }
    }
    // 4) Hecke innen am Zaun (ab 1985), Lücken an den Toren
    if (year >= 1985) {
      const sides: [Frame, number][] = [[{ x: 0, y: ey, nx: 0, ny: 1 }, ex], [{ x: 0, y: -ey, nx: 0, ny: -1 }, ex], [{ x: -ex, y: 0, nx: -1, ny: 0 }, ey], [{ x: ex, y: 0, nx: 1, ny: 0 }, ey]];
      for (const [f, half] of sides) for (const [u0, u1] of [[-half + 1, -12], [12, half - 1]]) {
        // nicht durch Plätze (Parkplatz, Haltestelle) hindurch: in Stücken prüfen
        for (let u = u0; u < u1; u += 2.5) {
          const e = Math.min(u1, u + 2.5), um = (u + e) / 2, x = f.x - f.ny * um + f.nx * -1.6, y = f.y + f.nx * um + f.ny * -1.6;
          if (free(x, y, 1.5)) acc.box('hedge', f, u, e, -2.2, -1, 0, 1.3 + (year >= 2000 ? 0.3 : 0));
        }
      }
    }
  }
}

/** Pflanzfläche auf dem Vorplatz im Rahmen f bei u (Breite 2w), je Epoche. Gibt false zurück, wenn kein Platz ist. */
export function plazaBed(acc: Acc, f: Frame, u: number, w: number, k: number, free: Free, year = 2000) {
  const fc = floraContext(), climate = fc.climate;
  const P = (du: number, dv: number): [number, number] => [f.x - f.ny * (u + du) + f.nx * dv, f.y + f.nx * (u + du) + f.ny * dv];
  for (let du = -w - 0.3; du <= w + 0.3; du += 1) for (const dv of [-3.3, 0, 3.3]) { const [x, y] = P(du, dv); if (!free(x, y, 3)) return false; }
  if (year < 1990) {
    // Rasenbeet mit Kantenstein, niedrige Hecke, ein bis zwei Bäume, Rosen in den Siebzigern/Achtzigern
    acc.box('curb', f, u - w - 0.3, u + w + 0.3, -3.3, 3.3, 0, 0.22);
    acc.box('lawn', f, u - w, u + w, -3, 3, 0.2, 0.26);
    if (hash(k * 3.1) < 0.6) acc.box('hedge', f, u - w + 0.6, u + w - 0.6, -2.6, -1.8, 0.2, 1.1);
    for (const du of w > 8 ? [-w * 0.5, w * 0.5] : [0]) { const [x, y] = P(du, 0.8); tree(acc, x, y, 0.6 + hash(k + du) * 0.3, { id: pickTree(climate, 'park', hash(k + du * 3)) }); }
    for (let i = 0; i < 4; i++) { const [x, y] = P(-w + 1.2 + i * ((2 * w - 2.4) / 3), 2.2); blob(acc, 'flowerRed', [x, y, 0.55], 0.45, 0.35, k + i); recolorLast(acc, ['#b8323a', '#e0a0b0', '#f0e8e0'][Math.floor(hash(k + i) * 3)]); }
    return true;
  }
  if (year < 2010) {
    // Hochbeet: Betoneinfassung 50 cm, Sträucher und ein Baum
    acc.box('concrete', f, u - w - 0.3, u + w + 0.3, -3.3, 3.3, 0, 0.5);
    acc.box('earth', f, u - w, u + w, -3, 3, 0.5, 0.56);
    const [x, y] = P(0, 0); tree(acc, x, y, 0.65, { id: pickTree(climate, 'park', hash(k + 1)), z: 0.5 });
    for (let i = 0; i < 6; i++) { const [bx, by] = P(-w + 1 + hash(k + i) * (2 * w - 2), (hash(k + i * 2) - 0.5) * 4); blob(acc, GREENS[i % 4], [bx, by, 1.1], 0.8 + hash(k + i * 3) * 0.4, 0.6, k + i * 5); }
    return true;
  }
  // ab 2010: Baumraster mit Baumscheiben (Gitterrost) und Rundbank um jeden Baum
  for (const du of w > 7 ? [-w * 0.55, 0, w * 0.55] : [-w * 0.4, w * 0.4]) {
    const [x, y] = P(du, 0);
    acc.box('dark', f, u + du - 1.3, u + du + 1.3, -1.3, 1.3, 0, 0.04);
    acc.box('steel', f, u + du - 1.35, u + du + 1.35, -1.35, -1.25, 0, 0.06); acc.box('steel', f, u + du - 1.35, u + du + 1.35, 1.25, 1.35, 0, 0.06);
    // Rundbank (achteckig) aus Holz
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, cu = u + du + Math.cos(a) * 1.9, cv = Math.sin(a) * 1.9; acc.box('bench', f, cu - 0.55, cu + 0.55, cv - 0.3, cv + 0.3, 0.42, 0.48); acc.box('steel', f, cu - 0.05, cu + 0.05, cv - 0.05, cv + 0.05, 0, 0.42); }
    tree(acc, x, y, 0.75 + hash(k + du) * 0.15, { id: avenueTree(climate, year, hash(fc.seed + 3)) });
  }
  if (year >= 2020) {
    // Staudeninsel mit Gräsern daneben (Regengarten): flache Mulde mit Kantenstein
    const du = w > 7 ? w * 0.28 : 0, dv = 3.6;
    acc.box('curb', f, u + du - 2.6, u + du + 2.6, dv - 1.3, dv + 1.3, 0, 0.12);
    acc.box('earth', f, u + du - 2.45, u + du + 2.45, dv - 1.15, dv + 1.15, 0.1, 0.13);
    for (let i = 0; i < 9; i++) { const [x, y] = P(du - 2 + (i % 5) * 1, dv - 0.6 + Math.floor(i / 5) * 1.1 + (hash(k + i) - 0.5) * 0.3); blob(acc, 'treeLight', [x, y, 0.45], 0.55, 0.5, k + i * 7); recolorLast(acc, GRASS[Math.floor(hash(k + i * 3) * GRASS.length)]); }
  }
  return true;
}
