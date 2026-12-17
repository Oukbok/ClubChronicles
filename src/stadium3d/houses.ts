// Häuser der Nachbarschaft im 3D-Stadion (Wunsch Pascal 12/2026: Häuser dürfen detaillierter aussehen):
// Wohnhaus mit Satteldach, einzelnen Fenstern, Tür mit Vordach, Schornstein, Gaube, Garage, Auto,
// Gartenzaun und Hecke; Wohnblock mit Fensterachsen, Balkonen und Treppenhaus; Schuppen und Lauben.
// Fest je Standort (hash). Ohne DOM.
import { Acc, V } from './acc';
import type { Frame } from './layout';
import type { FxName, Mat } from './palette';
import { hash, tree } from './plants';
import { parkedCar } from './cars';
import { available } from './props';
import { SKINS, skinned } from './facadeHouses';
import { garden } from './gardens';

/**
 * Häuser je Epoche (Wunsch Pascal 14.12.2026): fertige Modelle statt der gerechneten Häuser, wenn sie geladen sind.
 * Jede Parzelle hat ein festes Jahr, in dem dort neu gebaut wird – davor steht ein Altbau oder ein Haus der
 * Siebziger, danach das Haus seiner Zeit (Bungalow, Reihenhaus, Würfelhaus). So wandelt sich das Viertel über
 * die Jahrzehnte, ohne dass je alles gleich aussieht. `turn` dreht die Vorderseite des Modells zur Straße,
 * `wide` = Breite an der Straße in Metern.
 */
export const HOUSE_MODELS: Record<string, { turn: number; wide: number }> = {
  houseOld: { turn: 0, wide: 12 }, house70: { turn: Math.PI / 2, wide: 10 }, bungalow80: { turn: 0, wide: 12 }, terrace90: { turn: 0, wide: 15 }, cube10: { turn: -Math.PI / 2, wide: 11 },
  block60: { turn: 0, wide: 26 }, flats20: { turn: 0, wide: 14 },
};
export function houseStyle(k: number, year: number, built?: number): string {
  // Neubaugebiet (die Stadt hat das Grundstück erst bebaut, engine/landCity.ts): alle Häuser aus dem Baujahr
  if (built != null) return built < 1989 ? 'bungalow80' : built < 2004 ? 'terrace90' : 'cube10';
  const renew = 1979 + Math.floor(hash(k + 41) * 58);
  if (year < renew) return hash(k + 42) < 0.25 ? 'houseOld' : 'house70';
  return renew < 1989 ? 'bungalow80' : renew < 2004 ? 'terrace90' : 'cube10';
}
/** Modell aufstellen: Mitte (u, v) im Rahmen, Vorderseite in Richtung −dir·n (zur Straße). */
function model(acc: Acc, f: Frame, name: string, u: number, v: number, dir: number, scale = 1) {
  const [x, y] = world(f, u, v);
  acc.props.push({ model: name, x, y, rot: Math.atan2(-f.nx * dir, -f.ny * dir) + HOUSE_MODELS[name].turn, scale });
}

/** Varianten je Haustyp (Wunsch Pascal 14.12.2026: mehr Vielfalt): fest je Parzelle gewählt. */
const HOUSE_SKINS: FxName[] = ['house70', 'brick60', 'yellow50', 'cream50', 'wood70', 'wood75'];
const OLD_SKINS: FxName[] = ['old1900', 'town1890', 'town1910', 'town1905', 'townBrick', 'townBand'];
const BLOCK_SKINS: FxName[] = ['block60', 'block50', 'block55', 'panel70', 'panel75'];
const pick = (list: FxName[], k: number): FxName => list[Math.floor(hash(k) * list.length)];

const WALLS: Mat[] = ['plaster', 'house', 'brick', 'plaster', 'house'];
const ROOFS: Mat[] = ['tile', 'slate', 'tile'];
const world = (f: Frame, u: number, v: number): [number, number] => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u];
const P = (f: Frame, u: number, v: number, z: number): V => { const [x, y] = world(f, u, v); return [x, y, z]; };

/** Satteldach, First entlang u. */
export function gable(acc: Acc, m: Mat, wall: Mat, f: Frame, u0: number, u1: number, v0: number, v1: number, z: number, h: number, o = 0.4) {
  const a = Math.min(v0, v1), b = Math.max(v0, v1), vm = (a + b) / 2;
  acc.quad(m, P(f, u0 - o, a - o, z - 0.15), P(f, u1 + o, a - o, z - 0.15), P(f, u1 + o, vm, z + h), P(f, u0 - o, vm, z + h));
  acc.quad(m, P(f, u0 - o, b + o, z - 0.15), P(f, u1 + o, b + o, z - 0.15), P(f, u1 + o, vm, z + h), P(f, u0 - o, vm, z + h));
  acc.tri(wall, P(f, u0, a, z), P(f, u0, b, z), P(f, u0, vm, z + h));
  acc.tri(wall, P(f, u1, a, z), P(f, u1, b, z), P(f, u1, vm, z + h));
}
/** Einzelnes Fenster in der Wand bei v (Blick aus Richtung `dir`): Rahmen, Glas, Fensterbank. */
function win(acc: Acc, f: Frame, u: number, v: number, dir: number, z: number, w = 1.1, h = 1.25) {
  const a = Math.min(v, v - dir * 0.07), b = Math.max(v, v - dir * 0.07);
  acc.box('curb', f, u - w / 2 - 0.09, u + w / 2 + 0.09, a, b, z - 0.09, z + h + 0.09);
  const c = Math.min(v - dir * 0.07, v - dir * 0.1), e = Math.max(v - dir * 0.07, v - dir * 0.1);
  acc.box('glass', f, u - w / 2, u + w / 2, c, e, z, z + h);
}
/** Kleines Auto, Front in −v; `van` = Lieferwagen. */
export function carAt(acc: Acc, f: Frame, u: number, v: number, k: number, van: boolean) {
  if (!van) { parkedCar(acc, f, u, v, k); return; }
  const m: Mat = (['car', 'dark', 'adRed', 'adBlue', 'plaster'] as Mat[])[Math.floor(hash(k + 0.7) * 5)];
  acc.box('dark', f, u - 0.85, u + 0.85, v - 2, v + 2, 0.08, 0.4);
  acc.box(m, f, u - 0.9, u + 0.9, v - 2.1, v + 2.1, 0.35, van ? 2.1 : 0.95);
  if (!van) { acc.box('glass', f, u - 0.8, u + 0.8, v - 0.9, v + 1.2, 0.95, 1.45); acc.box(m, f, u - 0.78, u + 0.78, v - 0.7, v + 1, 1.45, 1.5); }
}
/** Schuppen oder Laube mit kleinem Satteldach, Mitte (u, v), halbe Breite/Tiefe. */
export function shed(acc: Acc, f: Frame, u: number, v: number, hw: number, hd: number, wall: Mat, roof: Mat, k: number) {
  const h = 2.1 + hash(k + 0.3) * 0.4;
  acc.box(wall, f, u - hw, u + hw, v - hd, v + hd, 0, h);
  gable(acc, roof, wall, f, u - hw, u + hw, v - hd, v + hd, h, 0.9, 0.25);
  acc.box('dark', f, u - 0.45, u + 0.45, v - hd - 0.04, v - hd, 0, 1.9);
}

/**
 * Wohnhaus auf einer Parzelle: `u`/`w` = linke Kante und Breite, `v` = Straßenkante,
 * `dir` = +1 (Parzelle liegt in +v) oder −1, `depth` = Tiefe der Parzelle.
 */
export function house(acc: Acc, f: Frame, u: number, w: number, v: number, dir: number, depth: number, k: number, year?: number, built?: number) {
  const at = (dv: number) => v + dir * dv;
  const span = (d0: number, d1: number): [number, number] => [Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1))];
  // Vorgartenhecke oder Lattenzaun, Gartentor bleibt frei
  const c = u + w / 2 + (hash(k + 6) - 0.5) * 2;
  const [h0, h1] = span(0.3, 0.9);
  if (hash(k + 1) < 0.55) { acc.box('hedge', f, u + 0.5, c - 1, h0, h1, 0, 1 + hash(k + 2) * 0.4); acc.box('hedge', f, c + 1, u + w - 0.5, h0, h1, 0, 1 + hash(k + 2) * 0.4); }
  else for (let x = u + 0.6; x < u + w - 0.6; x += 0.45) if (Math.abs(x - c) > 1) acc.box('curb', f, x, x + 0.16, h0 + 0.2, h0 + 0.26, 0.1, 1.0);
  const hw = 4.2 + hash(k + 5) * 1.6, fl = hash(k + 7) < 0.55 ? 2 : 1, h = fl * 2.8 + 0.3;
  const d0 = 5 + hash(k + 8) * 3, d1 = d0 + 7.5 + hash(k + 9) * 2;
  const [v0, v1] = span(d0, d1);
  const wall = WALLS[Math.floor(hash(k + 10) * WALLS.length)], roof = ROOFS[Math.floor(hash(k + 11) * ROOFS.length)], rh = 2.4 + hash(k + 12) * 1.2;
  // Wunsch Pascal 15.12.2026: das gekaufte Würfelhaus-Modell (unsaubere Kanten, verschmierte Textur) entfällt,
  // das moderne Haus wird gerechnet (cube()); ebenso die Reihenhauszeile statt des unscharfen Modells (row()).
  const style = year != null ? houseStyle(k, year, built) : '', isCube = style === 'cube10', isRow = style === 'terrace90', ready = !!style && !isCube && !isRow && available.has(style);
  // Altbau und Haus der Siebziger: gerechnete Form mit Fassadenbild (facadeHouses.ts)
  const skin = style === 'houseOld' ? pick(OLD_SKINS, k + 43) : style === 'house70' ? pick(HOUSE_SKINS, k + 43) : '';
  if (skin) skinned(acc, f, skin, c, at(d0), dir, d1 - d0, Math.min(1, (w - 3) / SKINS[skin].wide), k);
  else if (isCube) cube();
  else if (isRow) row();
  else if (ready) model(acc, f, style, c, at((d0 + d1) / 2), dir, Math.min(1.08, (w - 3.5) / HOUSE_MODELS[style].wide));
  else body();
  /** Modernes Haus: zwei Kuben, Obergeschoss vorn auskragend, Flachdach mit Attika, große Fenster in dunklen
   *  Rahmen, Holzfeld am Eingang, bodentiefe Glasfront zum Garten. */
  function cube() {
    const ww = Math.min(hw, (w - 4.5) / 2), h1 = 3.1, h2 = 6.1, kr = 0.8, up: Mat = hash(k + 31) < 0.5 ? 'plaster' : 'fascia', low: Mat = hash(k + 32) < 0.6 ? 'dark' : 'plaster';
    const pane = (u0: number, u1: number, dv: number, d: number, z0: number, z1: number) => { // Fenster in der Wand bei dv, Blick aus Richtung d
      const [a, b] = span(dv - d * 0.06, dv), [g0, g1] = span(dv - d * 0.08, dv - d * 0.03);
      acc.box('roofDark', f, u0 - 0.09, u1 + 0.09, a, b, z0 - 0.09, z1 + 0.09); acc.box('glass', f, u0, u1, g0, g1, z0, z1);
    };
    const side = (uu: number, du: number, dv: number, z0: number, z1: number) => { const a = du < 0 ? uu - 0.06 : uu, b = du < 0 ? uu : uu + 0.06, g0 = du < 0 ? uu - 0.08 : uu + 0.03, g1 = du < 0 ? uu - 0.03 : uu + 0.08, [p, q] = span(dv - 0.8, dv + 0.8), [r, t] = span(dv - 0.7, dv + 0.7);
      acc.box('roofDark', f, a, b, p, q, z0 - 0.09, z1 + 0.09); acc.box('glass', f, g0, g1, r, t, z0, z1); };
    const [b0, b1] = span(d0, d1), [o0, o1] = span(d0 - kr, d1);
    acc.box('concrete', f, c - ww - 0.05, c + ww + 0.05, b0 - 0.05, b1 + 0.05, 0, 0.25);
    acc.box(low, f, c - ww, c + ww, b0, b1, 0.25, h1); // Erdgeschoss
    acc.box(up, f, c - ww, c + ww, o0, o1, h1, h2); // Obergeschoss, kragt zur Straße aus
    acc.box('roofDark', f, c - ww - 0.02, c + ww + 0.02, o0 - 0.02, o1 + 0.02, h1 - 0.12, h1); // Deckenkante
    acc.box(up, f, c - ww - 0.05, c + ww + 0.05, o0 - 0.05, o1 + 0.05, h2, h2 + 0.45); // Attika
    const [r0, r1] = span(d0 - kr + 0.3, d1 - 0.3); acc.box('roofDark', f, c - ww + 0.3, c + ww - 0.3, r0, r1, h2 + 0.3, h2 + 0.35);
    // Straßenseite: Eingang mit Holzfeld links, großes Fenster rechts, oben Fensterband
    const e = c - ww + 1.6;
    { const [a, b] = span(d0 - 0.05, d0); acc.box('clad', f, e - 1.3, e + 1.3, a, b, 0.25, h1 - 0.12); }
    { const [a, b] = span(d0 - 0.09, d0 - 0.05); acc.box('roofDark', f, e - 0.55, e + 0.55, a, b, 0.25, 2.45); }
    pane(c + 0.2, c + ww - 0.7, d0, 1, 0.7, 2.6);
    pane(c - ww + 0.9, c - ww + 2.6, d0 - kr, 1, h1 + 0.6, h2 - 0.6);
    pane(c - 0.2, c + ww - 0.9, d0 - kr, 1, h1 + 1.1, h2 - 0.6);
    // Gartenseite: Glasfront unten, zwei Fenster oben
    pane(c - ww + 0.8, c + ww - 0.8, d1, -1, 0.3, 2.7);
    for (const q of [-0.5, 0.5]) pane(c + q * ww - 0.8, c + q * ww + 0.8, d1, -1, h1 + 0.8, h2 - 0.6);
    // Seiten: je Geschoss ein schmales Fenster
    for (const [uu, du] of [[c - ww, -1], [c + ww, 1]] as const) { side(uu, du, (d0 + d1) / 2, 0.9, 2.5); side(uu, du, (d0 + d1) / 2, h1 + 0.8, h2 - 0.7); }
    // Weg zur Tür
    { const [a, b] = span(0.3, d0 - 0.05); acc.box('paved', f, e - 0.6, e + 0.6, a, b, 0.05, 0.09); }
  }
  /** Reihenhauszeile der Neunziger: drei Häuser unter einem Satteldach, Putz je Haus etwas anders, Eingänge mit
   *  Vordach, Fenster in hellen Rahmen, Gauben im Dach. */
  function row() {
    const ww = Math.min(hw + 1.6, (w - 1.6) / 2), n = 3, uw = (2 * ww) / n, h = 5.9, rh = 3.2, rf = ROOFS[Math.floor(hash(k + 33) * 2)];
    const tones: Mat[] = (['plaster', 'house', 'plaster', 'house'] as Mat[]).slice(Math.floor(hash(k + 34) * 2));
    acc.box('concrete', f, c - ww - 0.1, c + ww + 0.1, v0 - 0.1, v1 + 0.1, 0, 0.35);
    for (let i = 0; i < n; i++) {
      const a = c - ww + i * uw, m = a + uw / 2;
      acc.box(tones[i % 2], f, a, a + uw, v0, v1, 0.35, h);
      if (i) acc.box('concrete', f, a - 0.08, a + 0.08, v0 - 0.05, v1 + 0.05, 0.35, h); // Trennfuge
      const [t0, t1] = span(d0 - 0.08, d0), [s0, s1] = span(d0 - 1.1, d0);
      acc.box('dark', f, m - 1.2, m - 0.2, t0, t1, 0.35, 2.4);
      acc.box(rf, f, m - 1.5, m + 0.1, s0, s1, 2.6, 2.72);
      win(acc, f, m + 1, at(d0), dir, 1.15, 1.1, 1.25);
      for (const q of [-0.9, 0.9]) win(acc, f, m + q, at(d0), dir, 3.95, 0.95, 1.2);
      win(acc, f, m - 0.6, at(d1), -dir, 0.6, 1.9, 1.95); win(acc, f, m + 1.1, at(d1), -dir, 1.15, 0.8, 1.25);
      for (const q of [-0.9, 0.9]) win(acc, f, m + q, at(d1), -dir, 3.95, 0.95, 1.2);
      // Gaube zur Straße
      const [g0, g1] = span(d0 + 0.7, d0 + 2.5);
      acc.box(tones[i % 2], f, m - 0.9, m + 0.9, g0, g1, h, h + 1.35); acc.box(rf, f, m - 1.05, m + 1.05, g0 - 0.12, g1 + 0.12, h + 1.35, h + 1.47);
      win(acc, f, m, at(d0 + 0.7), dir, h + 0.2, 1.1, 0.9);
      const [p0, p1] = span(0.3, d0 - 1.1); acc.box('paved', f, m - 1.2, m - 0.2, p0, p1, 0.05, 0.09);
    }
    gable(acc, rf, tones[0], f, c - ww, c + ww, v0, v1, h, rh);
    for (const i of [0, 2]) { const x = c - ww + (i + 0.5) * uw + 1, vm = (v0 + v1) / 2; acc.box('brick', f, x, x + 0.5, vm - 0.25, vm + 0.25, h + rh * 0.6, h + rh + 0.5); }
  }
  function body() {
  acc.box('concrete', f, c - hw - 0.1, c + hw + 0.1, v0 - 0.1, v1 + 0.1, 0, 0.35); // Sockel
  acc.box(wall, f, c - hw, c + hw, v0, v1, 0.35, h);
  gable(acc, roof, wall, f, c - hw, c + hw, v0, v1, h, rh);
  // Fenster einzeln: Straßen- und Gartenseite, je Geschoss
  const front = at(d0), rear = at(d1), n = hw > 5 ? 3 : 2;
  for (let s = 0; s < fl; s++) for (let i = 0; i < n; i++) {
    const x = c - hw + ((i + 0.5) / n) * 2 * hw, z = 1.15 + s * 2.8;
    if (!(s === 0 && i === Math.floor(n / 2) && n === 3)) win(acc, f, x + (n === 2 && s === 0 ? (i ? 0.6 : -0.6) : 0), front, dir, z);
    win(acc, f, x, rear, -dir, z);
  }
  // Haustür mit Vordach und Stufe, Weg zum Tor
  const [t0, t1] = span(d0 - 0.08, d0);
  acc.box('dark', f, c - 0.5, c + 0.5, t0, t1, 0.35, 2.4);
  const [s0, s1] = span(d0 - 1.1, d0);
  acc.box('concrete', f, c - 0.9, c + 0.9, s0, s1, 0, 0.35);
  acc.box(roof, f, c - 1, c + 1, s0, s1, 2.55, 2.67);
  // Schornstein, manchmal Gaube
  const vm = (v0 + v1) / 2;
  acc.box('brick', f, c + hw * 0.45, c + hw * 0.45 + 0.6, vm - 0.3 + dir * 1.2, vm + 0.3 + dir * 1.2, h + rh * 0.5, h + rh + 0.7);
  if (hash(k + 18) < 0.4 && fl === 1) {
    const [g0, g1] = span(d0 + 0.6, d0 + 2.6);
    acc.box(wall, f, c - 1.1, c + 1.1, g0, g1, h, h + 1.5); acc.box(roof, f, c - 1.3, c + 1.3, g0 - 0.15, g1 + 0.15, h + 1.5, h + 1.62);
    win(acc, f, c, at(d0 + 0.6), dir, h + 0.25, 1.2, 1);
  }
  }
  // Garage mit Einfahrt und Auto, sonst Baum; Terrasse und Schuppen im Garten
  // tatsächliche halbe Hausbreite (Häuser mit Fassadenbild sind so breit wie ihr Bild)
  const bw = isCube ? Math.min(hw, (w - 4.5) / 2) : isRow ? Math.min(hw + 1.6, (w - 1.6) / 2) : skin ? (SKINS[skin].wide * Math.min(1, (w - 3) / SKINS[skin].wide)) / 2 : hw;
  const garage = (!ready || !!skin || isCube) && hash(k + 17) < 0.42 && c + bw + 4 < u + w;
  if (garage) { const hw = bw;
    const [g0, g1] = span(d0 + 1, d0 + 6.5);
    acc.box('plaster', f, c + hw + 0.4, c + hw + 3.6, g0, g1, 0, 2.4); acc.box('roofDark', f, c + hw + 0.2, c + hw + 3.8, g0 - 0.2, g1 + 0.2, 2.4, 2.55);
    const [q0, q1] = span(d0 + 0.94, d0 + 1); acc.box('clad', f, c + hw + 0.8, c + hw + 3.2, q0, q1, 0, 2.05);
    const [e0, e1] = span(0.3, d0 + 1); acc.box('asphalt', f, c + hw + 0.7, c + hw + 3.3, e0, e1, 0.05, 0.08);
    if (hash(k + 19) < 0.6) carAt(acc, f, c + hw + 2, at(d0 - 2.2), k, false);
  }
  const hasShed = hash(k + 21) < 0.45 && depth > d1 + 7;
  if (hasShed) shed(acc, f, u + 2.9, at(depth - 2.6), 1.5, 1.3, 'trunk', 'roofDark', k + 22);
  // Garten: Weg, Beete, Terrasse, Sträucher, Grenze zum Nachbarn (gardens.ts)
  garden(acc, f, { u, w, depth, c, hw: bw, d0, d1, garage, k }, at, hasShed ? [u + 2.9, depth - 4.3] : null);
}

/** Neubau ab 2016: heller Putz, dunkler Sockel, raumhohe Fenster in dunklen Rahmen, Loggien mit Glasbrüstung,
 *  zurückgesetztes Dachgeschoss, Eingang mit Vordach. Front zur Straße bei v0. */
function modernBlock(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number, floors: number, k: number) {
  const fh = 3, h = floors * fh + 0.6, wall: Mat = hash(k + 53) < 0.5 ? 'plaster' : 'fascia';
  acc.box('dark', f, u0, u1, v0, v1, 0, 0.9); // Sockel
  acc.box(wall, f, u0, u1, v0, v1, 0.9, h);
  acc.box('fascia', f, u0 - 0.15, u1 + 0.15, v0 - 0.15, v1 + 0.15, h, h + 0.5); // Attika
  acc.box('roofDark', f, u0 + 0.2, u1 - 0.2, v0 + 0.2, v1 - 0.2, h + 0.3, h + 0.35);
  // zurückgesetztes Dachgeschoss mit Glasfront und Dachterrasse
  const su0 = u0 + (u1 - u0) * 0.18, su1 = u1 - (u1 - u0) * 0.18, sv0 = v0 + 2.6, sv1 = v1 - 1.2;
  acc.box(wall, f, su0, su1, sv0, sv1, h + 0.35, h + 3.2); acc.box('fascia', f, su0 - 0.3, su1 + 0.3, sv0 - 0.5, sv1 + 0.3, h + 3.2, h + 3.5);
  for (let x = su0 + 0.6; x < su1 - 1.6; x += 2.4) { acc.box('dark', f, x - 0.06, x + 1.66, sv0 - 0.06, sv0, h + 0.4, h + 2.9); acc.box('glass', f, x, x + 1.6, sv0 - 0.09, sv0 - 0.03, h + 0.45, h + 2.85); }
  acc.box('glassClear', f, u0 + 0.2, u1 - 0.2, v0 + 0.1, v0 + 0.16, h + 0.5, h + 1.5);
  // Fensterachsen: vorn mit Loggien im Wechsel, hinten und an den Seiten einfache Fenster
  const n = Math.max(3, Math.round((u1 - u0) / 3.2)), aw = (u1 - u0) / n, mid = Math.floor(n / 2);
  for (let s = 0; s < floors; s++) for (let i = 0; i < n; i++) {
    const x = u0 + (i + 0.5) * aw, z = 0.9 + s * fh + 0.35, loggia = s > 0 && i !== mid && (i + s) % 2 === 0;
    for (const [v, dv] of [[v0, -1], [v1, 1]] as const) {
      if (dv === -1 && i === mid) continue;
      const ww = loggia && dv === -1 ? aw - 0.6 : Math.min(1.6, aw - 0.9), wz = loggia && dv === -1 ? 2.3 : 1.9;
      const a = dv < 0 ? v - 0.04 : v, b = dv < 0 ? v : v + 0.04, c = dv < 0 ? v - 0.06 : v + 0.02, e = dv < 0 ? v - 0.02 : v + 0.06;
      acc.box('dark', f, x - ww / 2 - 0.08, x + ww / 2 + 0.08, a, b, z - 0.08, z + wz + 0.08);
      acc.box('glass', f, x - ww / 2, x + ww / 2, c, e, z, z + wz);
    }
    if (loggia) { // Balkonplatte mit Glasbrüstung
      acc.box('fascia', f, x - aw / 2 + 0.15, x + aw / 2 - 0.15, v0 - 1.5, v0, z - 0.35, z - 0.15);
      acc.box('glassClear', f, x - aw / 2 + 0.2, x + aw / 2 - 0.2, v0 - 1.5, v0 - 1.42, z - 0.15, z + 0.85);
      acc.box('steel', f, x - aw / 2 + 0.2, x + aw / 2 - 0.2, v0 - 1.52, v0 - 1.4, z + 0.85, z + 0.92);
    }
  }
  for (const [u, du] of [[u0, -1], [u1, 1]] as const) for (let s = 0; s < floors; s++) for (let j = 0; j < 2; j++) {
    const v = v0 + (v1 - v0) * (0.3 + j * 0.4), z = 0.9 + s * fh + 0.5, a = du < 0 ? u - 0.05 : u, b = du < 0 ? u : u + 0.05;
    acc.box('dark', f, a, b, v - 0.8, v + 0.8, z - 0.08, z + 1.68); acc.box('glass', f, du < 0 ? u - 0.07 : u + 0.02, du < 0 ? u - 0.02 : u + 0.07, v - 0.7, v + 0.7, z, z + 1.6);
  }
  // Treppenhaus mit Glasband und Eingang, Vordach
  const sx = u0 + (mid + 0.5) * aw;
  acc.box('dark', f, sx - 1.0, sx + 1.0, v0 - 0.06, v0, 1.2, h - 0.5); acc.box('glass', f, sx - 0.9, sx + 0.9, v0 - 0.09, v0 - 0.04, 3.2, h - 0.6);
  acc.box('glass', f, sx - 0.9, sx + 0.9, v0 - 0.09, v0 - 0.03, 0.1, 2.4); acc.box('dark', f, sx - 0.05, sx + 0.05, v0 - 0.1, v0 - 0.03, 0.1, 2.4);
  acc.box('fascia', f, sx - 1.8, sx + 1.8, v0 - 1.8, v0, 2.7, 2.9);
  acc.box('paved', f, sx - 1.2, sx + 1.2, v0 - 6, v0, 0.04, 0.08);
}

/** Wohnblock: Flachdach mit Attika, Fensterachsen, Balkone zur Straße, Treppenhaus mit Glasband, Eingang. */
export function tower(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number, floors: number, k: number, year?: number, built?: number) {
  // Wunsch Pascal 15.12.2026: das gekaufte Neubau-Modell (schiefe Linien, verschmierte Textur) entfällt;
  // Neubauten ab 2016 werden sauber gerechnet (modernBlock), ebenso jeder Block, den die Stadt ab 1995 neu gebaut hat.
  if ((built != null && built >= 1995) || (year != null && year >= 2016 && hash(k + 51) < 0.5)) { modernBlock(acc, f, u0, u1, v0, v1, Math.min(floors + 1, 6), k); return; }
  const style = year != null ? 'block60' : '';
  if (style === 'block60') { const skin = pick(BLOCK_SKINS, k + 52); skinned(acc, f, skin, (u0 + u1) / 2, v0, 1, v1 - v0, Math.max(0.7, Math.min(1.15, (u1 - u0) / SKINS[skin].wide)), k); return; }
  if (style && available.has(style)) { model(acc, f, style, (u0 + u1) / 2, (v0 + v1) / 2, 1, 1); return; }
  const wall = WALLS[Math.floor(hash(k + 4) * 3)], h = floors * 2.8 + 0.6;
  acc.box('concrete', f, u0 - 0.1, u1 + 0.1, v0 - 0.1, v1 + 0.1, 0, 0.5);
  acc.box(wall, f, u0, u1, v0, v1, 0.5, h);
  acc.box('roofDark', f, u0 - 0.3, u1 + 0.3, v0 - 0.3, v1 + 0.3, h, h + 0.3);
  acc.box('concrete', f, u0 + 2, u0 + 4.5, v0 + 3, v0 + 6, h + 0.3, h + 2.2); // Aufzugskopf
  const n = Math.max(3, Math.round((u1 - u0) / 3.4)), st = Math.floor(n / 2);
  for (let s = 0; s < floors; s++) for (let i = 0; i < n; i++) {
    const x = u0 + ((i + 0.5) / n) * (u1 - u0), z = 1.3 + s * 2.8;
    win(acc, f, x, v1, -1, z, 1.3, 1.3);
    if (i === st) continue;
    win(acc, f, x, v0, 1, z, 1.3, 1.3);
    if (i % 2 === (k | 0) % 2 && s > 0) { acc.box('concrete', f, x - 1.3, x + 1.3, v0 - 1.2, v0, z - 0.55, z - 0.42); acc.box(hash(k + i) < 0.5 ? 'clad' : 'awning', f, x - 1.3, x + 1.3, v0 - 1.25, v0 - 1.18, z - 0.42, z + 0.5); }
  }
  const sx = u0 + ((st + 0.5) / n) * (u1 - u0);
  acc.box('glass', f, sx - 0.9, sx + 0.9, v0 - 0.06, v0, 2.6, h - 0.6);
  acc.box('dark', f, sx - 0.8, sx + 0.8, v0 - 0.08, v0, 0.5, 2.5);
  acc.box('concrete', f, sx - 1.6, sx + 1.6, v0 - 1.6, v0, 2.55, 2.7);
}
