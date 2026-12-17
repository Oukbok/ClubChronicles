// =============================================================================
// STADION IN 3D – GEWERBE (Wunsch Pascal 17.12.2026: „Gewerbe muss deutlich
// schöner designt werden“). Ein Gewerbegrundstück ist ein geordneter Betrieb
// statt einer Asphaltfläche mit Kisten: zur Straße ein grüner Saum mit Bäumen
// und Hecke, davor Verwaltung mit Vorplatz und Besucherparkplatz, dahinter die
// Halle mit gegliederter Fassade, seitlich der Lieferhof mit Rampen und
// Aufliegern, hinten Lager und eine Baumreihe. Drei Bauarten je Baujahr:
//   brick  – Backstein-Shedhalle (Sägezahndach mit Glas), Schornstein, Putzbüro
//   steel  – Stahlhalle mit Trapezblech, Farbband, Lichtbändern auf dem Dach
//   modern – Logistikhalle in Anthrazit, Glaskopf, Solardach, Gründach
// Fest je Grundstück (hash). Keine Schriftzüge, keine echten Firmen.
// =============================================================================
import { Acc, V } from './acc';
import type { Frame } from './layout';
import type { Mat } from './palette';
import { blob, hash, tree } from './plants';
import { parkedCar } from './cars';

export interface TradeLot { f: Frame; w: number; d: number; k: number; /** Baujahr eines Neubaus (engine/landCity.ts, eigenes Mietobjekt): Bauart danach statt nach Zufall. */ built?: number }
type Style = 'brick' | 'steel' | 'modern';
/** Hausfarbe des Betriebs (Farbband, Schild, Auflieger). */
const ACCENT: Mat[] = ['adBlue', 'adRed', 'carGreen', 'carNavy', 'adYellow', 'carOrange'];
const BOXES: Mat[] = ['adRed', 'adBlue', 'carGreen', 'clad', 'carOrange', 'carNavy', 'carBrown'];

/** Bauart aus dem Spieljahr: Gebäude sind im Mittel älter als das Jahr (bis 28 Jahre), je Grundstück fest. */
export function tradeStyle(k: number, year: number, fresh?: number): Style {
  const built = fresh ?? year - hash(k + 41) * 28;
  return built < 1968 ? 'brick' : built < 2003 ? 'steel' : 'modern';
}

export function buildTrade(acc: Acc, lot: TradeLot, year = 1990) {
  const { f, w, d, k } = lot;
  const s = hash(k + 3) < 0.5 ? 1 : -1; // Spiegelung: Lieferhof links oder rechts
  const style = tradeStyle(k, year, lot.built), accent = ACCENT[Math.floor(hash(k + 7) * ACCENT.length)];
  const carEra = year < 1983 ? 0 : year < 2001 ? 1 : year < 2015 ? 2 : 3;
  const UV = (x: number, v: number): [number, number] => { const u = s * x; return [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u]; };
  const P = (x: number, v: number, z: number): V => { const [a, b] = UV(x, v); return [a, b, z]; };
  const B = (m: Mat, x0: number, x1: number, v0: number, v1: number, z0: number, z1: number) => { const a = s * x0, b = s * x1; acc.box(m, f, Math.min(a, b), Math.max(a, b), v0, v1, z0, z1); };
  const cyl = (m: Mat, x: number, v: number, r0: number, r1: number, z0: number, z1: number, n = 12) => {
    const [cx, cy] = UV(x, v);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
      acc.quad(m, [cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, z0], [cx + Math.cos(b) * r0, cy + Math.sin(b) * r0, z0], [cx + Math.cos(b) * r1, cy + Math.sin(b) * r1, z1], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, z1]);
      acc.tri(m, [cx, cy, z1], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, z1], [cx + Math.cos(b) * r1, cy + Math.sin(b) * r1, z1]);
    }
  };
  const plant = (x: number, v: number, sc: number) => { const [a, b] = UV(x, v); tree(acc, a, b, sc, { place: 'park' }); };
  const bush = (x: number, v: number, r: number, seed: number) => { const [a, b] = UV(x, v); blob(acc, seed % 3 ? 'hedge' : 'treeLight', [a, b, r * 0.5], r, r * 0.65, seed); };

  // ---- Aufteilung ----------------------------------------------------------------------------------------------
  const yardW = Math.max(17, Math.min(31, w * 0.55));
  const x0 = -w + 7, x1 = w - 3 - yardW; // Halle von x0 bis x1, dahinter der Lieferhof bis zum Zaun
  const vh0 = Math.min(31, d * 0.28), vh1 = d - Math.max(15, d * 0.14);
  const H = style === 'brick' ? 7.5 + hash(k + 1) * 2 : style === 'steel' ? 8.5 + hash(k + 1) * 2.5 : 11 + hash(k + 1) * 2.5;
  const hallW = x1 - x0;
  const ox1 = x0 + Math.min(32, Math.max(18, hallW * 0.4)); // Verwaltung vorn links an der Halle
  const ov0 = vh0 - 13;
  const gate0 = x1 + 1.5, gate1 = x1 + 12.5;

  // ---- Boden ---------------------------------------------------------------------------------------------------
  B('lawn', -w, w, 0, d, 0, 0.04);
  B('asphalt', x1, w - 1.2, 0, d - 4.5, 0.04, 0.075); // Lieferhof mit Zufahrt
  B('asphalt', x0 - 2.5, x1, vh1 + 0.5, d - 4.5, 0.04, 0.075); // Lager hinter der Halle
  B('paved', x0 - 2.5, x1, vh0 - 3, vh0, 0.04, 0.08); // Gehweg vor der Halle
  for (let x = x1 + 4; x < w - 3; x += 9) B('mark', x, x + 0.18, 7, d - 10, 0.075, 0.085); // Fahrspuren im Hof
  B('mark', gate0, gate1, 2.2, 2.5, 0.075, 0.085); // Haltelinie am Tor

  // ---- Saum zur Straße: Bäume, Hecke, Weg zur Verwaltung -------------------------------------------------------
  const door = (x0 + ox1) / 2;
  for (let x = -w + 4, i = 0; x < x1 - 1; x += 11, i++) if (Math.abs(x - door) > 4) plant(x, 2.3, style === 'brick' ? 0.75 : 0.85 + hash(k + i) * 0.15);
  for (const [a, b] of [[-w + 1, door - 2.2], [door + 2.2, x1 - 0.5]] as [number, number][]) if (b > a) B('hedge', a, b, 4.2, 5.1, 0, style === 'modern' ? 1.1 : 0.9);
  B('paved', door - 1.6, door + 1.6, 0, ov0, 0.04, 0.085);

  // ---- Verwaltung ----------------------------------------------------------------------------------------------
  office(ox1);

  // ---- Besucherparkplatz zwischen Verwaltung und Hof -----------------------------------------------------------
  parking(ox1 + 2.5, x1, 5.6, vh0 - 3.5);

  // ---- Halle (breite Grundstücke: zwei Hallen mit Gasse) -------------------------------------------------------
  if (hallW > 78) { const m = x0 + hallW * (0.52 + hash(k + 9) * 0.1); hall(x0, m - 4, H, 0); hall(m + 4, x1, H - 1.5 - hash(k + 10) * 1.5, 1); B('asphalt', m - 4, m + 4, vh0, vh1 + 0.5, 0.04, 0.075); }
  else hall(x0, x1, H, 0);
  docks(x1);

  // ---- Lager hinten, Pförtner, Zaun, Baumreihe ------------------------------------------------------------------
  storage();
  gatehouse();
  fence();
  for (let x = -w + 5, i = 0; x < w - 3; x += 10, i++) plant(x + (hash(k + 60 + i) - 0.5) * 3, d - 2.2, 0.8 + hash(k + 70 + i) * 0.4);
  for (let v = vh0 + 4, i = 0; v < d - 8; v += 12, i++) plant(-w + 3.2, v, 0.7 + hash(k + 80 + i) * 0.3);
  // Leben: ein Lastwagen pendelt zwischen Straße und Rampe, ein Mitarbeiter geht vom Parkplatz ins Büro
  if (hash(k + 90) < 0.6) acc.actors.push({ kind: 'truck', a: UV((gate0 + gate1) / 2, -3), b: UV((gate0 + gate1) / 2 + 3, vh0 + 6), speed: 3, phase: hash(k + 91), tint: 'car', pause: 0.35 });
  if (hash(k + 92) < 0.5) acc.actors.push({ kind: 'person', a: UV(ox1 + 6, 9), b: UV(door, ov0 - 0.5), speed: 1.2, phase: hash(k + 93), tint: 'dark', pause: 0.4 });

  // ================================================================================================================
  function office(xe: number) {
    const fl = style === 'steel' ? 2 : 3, fh = 3.4, oh = fl * fh + 0.6, v0 = ov0, v1 = vh0 + 0.3;
    if (style === 'brick') {
      // Putzbau mit Lochfenstern, Gesims und Vordach über dem Eingang
      B('plaster', x0, xe, v0, v1, 0, oh);
      B('concrete', x0 - 0.2, xe + 0.2, v0 - 0.2, v1, 0, 0.7);
      B('concrete', x0 - 0.35, xe + 0.35, v0 - 0.35, v1, oh - 0.1, oh + 0.35);
      for (let i = 0; i < fl; i++) for (let x = x0 + 1.6; x < xe - 1.6; x += 2.6) {
        if (i === 0 && Math.abs(x + 0.7 - door) < 1.8) continue;
        const z = 1.2 + i * fh; B('glass', x, x + 1.4, v0 - 0.06, v0, z, z + 1.7); B('concrete', x - 0.1, x + 1.5, v0 - 0.18, v0, z - 0.14, z);
      }
      B('dark', door - 1.1, door + 1.1, v0 - 0.06, v0, 0, 2.5);
      B('concrete', door - 2, door + 2, v0 - 1.8, v0, 2.9, 3.1);
      B('concrete', door - 2.2, door + 2.2, v0 - 2, v0, 0, 0.3);
      return;
    }
    if (style === 'steel') {
      // zwei Geschosse mit durchgehenden Fensterbändern, Brüstungen in Blech, Flachdach mit Attika
      B('concrete', x0, xe, v0, v1, 0, 0.6);
      for (let i = 0; i < fl; i++) { const z = 0.6 + i * fh; B('clad', x0, xe, v0, v1, z, z + 1.1); B('glass', x0 + 0.05, xe - 0.05, v0 + 0.05, v1, z + 1.1, z + fh - 0.25); B('clad', x0, xe, v0, v1, z + fh - 0.25, z + fh); }
      for (let x = x0 + 1.5; x < xe - 0.5; x += 1.5) B('dark', x - 0.05, x + 0.05, v0 - 0.04, v0 + 0.05, 1.7, oh - 0.6);
      for (const [p, q, r, t] of [[x0 - 0.05, xe + 0.05, v0 - 0.05, v0 + 0.25], [x0 - 0.05, x0 + 0.25, v0, v1], [xe - 0.25, xe + 0.05, v0, v1]]) B(accent, p, q, r, t, oh - 0.6, oh);
      B('roofDark', x0 + 0.25, xe - 0.25, v0 + 0.25, v1, oh - 0.35, oh - 0.3);
      B('steel', door - 2.5, door + 2.5, v0 - 2.5, v0, 3, 3.25); for (const x of [door - 2.3, door + 2.3]) B('steel', x - 0.08, x + 0.08, v0 - 2.4, v0 - 2.25, 0, 3);
      B('glassClear', door - 1.4, door + 1.4, v0 - 0.08, v0, 0, 2.6);
      return;
    }
    // modern: Glaskopf mit Pfosten, auskragendes Obergeschoss, Gründach, Lamellen in der Hausfarbe
    B('glass', x0, xe, v0, v1, 0, oh);
    for (let x = x0 + 1.5; x < xe - 0.5; x += 1.5) B('steel', x - 0.04, x + 0.04, v0 - 0.08, v0, 0, oh);
    for (let i = 1; i <= fl; i++) B('shell', x0 - 0.1, xe + 0.1, v0 - 0.12, v1, i * fh - 0.15, i * fh + 0.25);
    B('shell', x0 - 0.3, xe + 0.3, v0 - 2.2, v1, oh - 0.2, oh + 0.4); // Dachplatte kragt über den Eingang
    B('roofGreen', x0 + 0.2, xe - 0.2, v0 - 2, v1, oh + 0.4, oh + 0.55);
    for (let x = xe - 6; x < xe - 0.6; x += 0.8) B(accent, x - 0.12, x + 0.12, v0 - 0.7, v0 - 0.5, fh, oh - 0.2);
    B('glassClear', door - 1.6, door + 1.6, v0 - 0.12, v0 - 0.04, 0, 2.8);
    // Fahnen und ein Firmenstein in der Hausfarbe (ohne Schrift), Fahrradunterstand
    for (let i = 0; i < 3; i++) { const x = x0 + 2 + i * 2.2; B('steel', x - 0.06, x + 0.06, 6.5, 6.62, 0, 9); B(i === 1 ? 'adWhite' : accent, x + 0.06, x + 1.5, 6.52, 6.6, 6.4, 8.8); }
    B('concrete', door + 3, door + 6.2, 2.6, 3.4, 0, 0.3); B(accent, door + 3.2, door + 6, 2.8, 3.2, 0.3, 2.6);
    B('steel', xe - 8, xe - 1, v0 - 5.5, v0 - 3.5, 2.2, 2.32); for (const x of [xe - 7.8, xe - 1.2]) B('steel', x - 0.05, x + 0.05, v0 - 4.6, v0 - 4.5, 0, 2.2);
    for (const [i, x] of [-6, -4.5, -3].entries()) bush(xe + x, v0 - 7, 0.9, k + i * 7);
  }

  function parking(a: number, b: number, v0: number, v1: number) {
    if (b - a < 8) return;
    const rows = v1 - v0 >= 16 ? 2 : 1, bay = 2.6, depth = 5;
    B('asphalt', a, b, v0, v1, 0.04, 0.075);
    const fill = carEra === 0 ? 0.4 : 0.6;
    for (let r = 0; r < rows; r++) {
      const c0 = r === 0 ? v0 + 0.3 : v1 - depth;
      let i = 0;
      for (let x = a + 0.5; x + bay < b - 0.3; x += bay, i++) {
        if (r === 0 && i % 6 === 5) { B('lawn', x + 0.1, x + bay - 0.1, c0, c0 + depth, 0.04, 0.2); B('curb', x, x + bay, c0, c0 + 0.15, 0.04, 0.22); plant(x + bay / 2, c0 + depth / 2, 0.6); continue; }
        B('mark', x - 0.06, x + 0.06, c0, c0 + depth, 0.075, 0.085);
        if (hash(k + r * 100 + i * 3.1) < fill) parkedCar(acc, f, s * (x + bay / 2), c0 + depth / 2, k + r * 100 + i * 7.7, carEra);
      }
    }
    // Leuchten am Parkplatz
    for (let x = a + 6; x < b - 3; x += 18) { const v = (v0 + v1) / 2; B('steel', x - 0.08, x + 0.08, v - 0.08, v + 0.08, 0, 7); B('steel', x - 0.06, x + 0.06, v - 0.06, v + 1.3, 6.9, 7); B('lamp', x - 0.22, x + 0.22, v + 0.9, v + 1.4, 6.8, 6.9); }
  }

  function hall(a: number, b: number, h: number, idx: number) {
    const v0 = vh0, v1 = vh1, front = (x: number) => x < ox1 + 0.5 && x > x0 - 0.5; // vor der Verwaltung keine Fenster
    if (style === 'brick') {
      B('brick', a, b, v0, v1, 0, h);
      B('concrete', a - 0.15, b + 0.15, v0 - 0.15, v1 + 0.15, 0, 0.8);
      B('concrete', a - 0.3, b + 0.3, v0 - 0.3, v1 + 0.3, h - 0.45, h);
      // Lisenen und hohe Sprossenfenster an Front und Rückseite, an der Seite zum Rasen
      for (let x = a; x <= b + 0.01; x += (b - a) / Math.max(1, Math.round((b - a) / 6))) for (const v of [v0, v1]) B('brick', x - 0.4, x + 0.4, v - (v === v0 ? 0.3 : 0), v + (v === v1 ? 0.3 : 0), 0.8, h - 0.45);
      const bay = (b - a) / Math.max(1, Math.round((b - a) / 6));
      for (let x = a + bay / 2; x < b; x += bay) for (const v of [v0, v1]) {
        if (v === v0 && front(x)) continue;
        const o = v === v0 ? -1 : 1, g0 = v + o * 0.06, gv0 = Math.min(v, g0), gv1 = Math.max(v, g0);
        B('glass', x - 2, x + 2, gv0, gv1, 2, h - 1.6);
        for (const z of [3.8, 5.6]) if (z < h - 1.8) B('steel', x - 2, x + 2, gv0 - 0.03, gv1 + 0.03, z, z + 0.08);
        for (const dx of [-0.7, 0.7]) B('steel', x + dx - 0.04, x + dx + 0.04, gv0 - 0.03, gv1 + 0.03, 2, h - 1.6);
        B('concrete', x - 2.2, x + 2.2, Math.min(v, v + o * 0.2), Math.max(v, v + o * 0.2), h - 1.6, h - 1.25);
      }
      // Giebelseiten: Lisenen und Fenster; zur Rampe hin nur ein hohes Band über dem Vordach
      const sb = (v1 - v0) / Math.max(1, Math.round((v1 - v0) / 6));
      for (const [x, o] of [[a, -1], [b, 1]] as [number, number][]) {
        const ramp = x === x1, lo = ramp ? 5.3 : 2, xa = Math.min(x, x + o * 0.06), xb = Math.max(x, x + o * 0.06);
        for (let v = v0; v <= v1 + 0.01; v += sb) B('brick', Math.min(x, x + o * 0.3), Math.max(x, x + o * 0.3), v - 0.4, v + 0.4, 0.8, h - 0.45);
        for (let v = v0 + sb / 2; v < v1; v += sb) {
          if (h - 1.6 - lo < 1.2) continue;
          B('glass', xa, xb, v - 2, v + 2, lo, h - 1.6);
          for (const dv of [-0.7, 0.7]) B('steel', xa - 0.03, xb + 0.03, v + dv - 0.04, v + dv + 0.04, lo, h - 1.6);
          B('concrete', Math.min(x, x + o * 0.2), Math.max(x, x + o * 0.2), v - 2.2, v + 2.2, h - 1.6, h - 1.25);
        }
      }
      // Sägezahndach: steile Glasseite nach vorn, flache Dachseite nach hinten
      const n = Math.max(2, Math.round((v1 - v0) / 8)), T = (v1 - v0) / n, r = 2.8;
      for (let i = 0; i < n; i++) {
        const va = v0 + i * T, vb = va + T;
        acc.quad('roof', P(a - 0.3, va, h + r), P(b + 0.3, va, h + r), P(b + 0.3, vb + 0.2, h - 0.08), P(a - 0.3, vb + 0.2, h - 0.08));
        acc.quad('glassClear', P(a, va, h), P(b, va, h), P(b, va, h + r), P(a, va, h + r));
        for (let x = a + 2.5; x < b - 0.5; x += 2.5) acc.quad('steel', P(x - 0.06, va - 0.03, h), P(x + 0.06, va - 0.03, h), P(x + 0.06, va - 0.03, h + r), P(x - 0.06, va - 0.03, h + r));
        for (const x of [a, b]) acc.tri('brick', P(x, va, h), P(x, va, h + r), P(x, vb, h));
      }
      if (idx === 0) { // Schornstein aus Ziegel mit Betonringen
        const cx = a + 3, cv = v1 - 4, top = h + 16 + hash(k + 11) * 8;
        B('brick', cx - 2, cx + 2, cv - 2, cv + 2, 0, 3);
        cyl('brick', cx, cv, 1.5, 0.95, 3, top);
        for (const t of [0.45, 0.8]) { const z = 3 + (top - 3) * t, rr = 1.5 - 0.55 * t + 0.1; cyl('concrete', cx, cv, rr, rr, z, z + 0.4); }
        cyl('dark', cx, cv, 0.85, 0.85, top - 0.02, top + 0.01);
      }
      return;
    }
    if (style === 'steel') {
      B('concrete', a, b, v0, v1, 0, 1.2);
      B('clad', a, b, v0, v1, 1.2, h - 1.3);
      B(accent, a - 0.06, b + 0.06, v0 - 0.06, v1 + 0.06, h - 1.3, h);
      // Lichtband unter dem Farbband an der Front und Rückseite
      for (const v of [v0, v1]) { const o = v === v0 ? -1 : 1; B('glass', a + 1, b - 1, Math.min(v, v + o * 0.08), Math.max(v, v + o * 0.08), h - 3, h - 1.9); }
      for (let x = a + 6; x < b - 3; x += 6) for (const v of [v0, v1]) { const o = v === v0 ? -1 : 1; if (v === v0 && front(x)) continue; B('steel', x - 0.12, x + 0.12, Math.min(v, v + o * 0.12), Math.max(v, v + o * 0.12), 1.2, h - 1.3); }
      // flaches Satteldach (First entlang v) mit zwei Lichtbändern
      const c = (a + b) / 2, hw = (b - a) / 2, rise = Math.min(2.2, hw * 0.09);
      for (const [p, q] of [[a - 0.4, c], [b + 0.4, c]] as [number, number][]) acc.quad('roof', P(p, v0 - 0.4, h), P(p, v1 + 0.4, h), P(q, v1 + 0.4, h + rise), P(q, v0 - 0.4, h + rise));
      for (const v of [v0, v1]) acc.tri('clad', P(a, v, h), P(b, v, h), P(c, v, h + rise));
      for (const t of [-0.5, 0.5]) { const x = c + t * hw, z = h + rise * (1 - Math.abs(t)); B('glassClear', x - 0.9, x + 0.9, v0 + 4, v1 - 4, z - 0.05, z + 0.35); B('steel', x - 1, x + 1, v0 + 3.9, v0 + 4, z - 0.05, z + 0.4); }
      // Lüfter auf dem Dach
      for (let i = 0; i < 3; i++) { const x = c + (hash(k + 20 + i) - 0.5) * hw * 0.5, v = v0 + 8 + hash(k + 23 + i) * (v1 - v0 - 16), z = h + rise * (1 - Math.abs(x - c) / hw); cyl('steel', x, v, 0.5, 0.5, z - 0.1, z + 1.2, 8); cyl('dark', x, v, 0.65, 0.65, z + 1.2, z + 1.4, 8); }
      return;
    }
    // modern: Sockel, Anthrazit-Blech, Lichtband, Ecke in der Hausfarbe, Flachdach mit Attika und Solarfeld
    B('concrete', a, b, v0, v1, 0, 0.6);
    B('cladDark', a, b, v0, v1, 0.6, 5.2);
    B('clad', a, b, v0, v1, 5.2, h);
    B('cladDark', a - 0.06, b + 0.06, v0 - 0.06, v1 + 0.06, 5.1, 5.3);
    for (const v of [v0, v1]) { const o = v === v0 ? -1 : 1; B('glass', a + 2, b - 2, Math.min(v, v + o * 0.08), Math.max(v, v + o * 0.08), h - 2.8, h - 1.6); }
    B('glass', a - 0.08, a, v0 + 2, v1 - 2, h - 2.8, h - 1.6);
    if (idx === 0) B(accent, b - 4, b + 0.08, v0 - 0.08, v0 + 4, 0.6, h + 0.9);
    for (const [p, q, r, t] of [[a - 0.05, b + 0.05, v0 - 0.05, v0 + 0.3], [a - 0.05, b + 0.05, v1 - 0.3, v1 + 0.05], [a - 0.05, a + 0.3, v0, v1], [b - 0.3, b + 0.05, v0, v1]]) B('cladDark', p, q, r, t, h, h + 0.9); // Attika
    B('roof', a + 0.3, b - 0.3, v0 + 0.3, v1 - 0.3, h + 0.05, h + 0.1);
    if (hash(k + 12) < 0.75) {
      // Solarfeld: Reihen leicht geneigt, Wartungsgassen dazwischen
      for (let v = v0 + 3; v + 2.2 < v1 - 2; v += 4.4) for (let x = a + 2; x < b - 3; x += 14) {
        const xe = Math.min(b - 2, x + 12.5);
        acc.quad('solar', P(x, v, h + 0.35), P(xe, v, h + 0.35), P(xe, v + 2.1, h + 0.95), P(x, v + 2.1, h + 0.95));
        B('steel', x, xe, v + 2, v + 2.1, h + 0.1, h + 0.95);
        for (let m = x + 1.04; m < xe - 0.3; m += 1.04) acc.quad('steel', P(m - 0.02, v, h + 0.37), P(m + 0.02, v, h + 0.37), P(m + 0.02, v + 2.1, h + 0.97), P(m - 0.02, v + 2.1, h + 0.97));
      }
    } else for (let v = v0 + 6; v < v1 - 4; v += 9) for (let x = a + 5; x < b - 4; x += 10) { B('concrete', x - 1, x + 1, v - 1, v + 1, h + 0.1, h + 0.45); B('glassClear', x - 0.8, x + 0.8, v - 0.8, v + 0.8, h + 0.45, h + 0.75); }
    for (let i = 0; i < 2; i++) { const x = a + 6 + hash(k + 30 + i) * (b - a - 12), v = v1 - 5 - i * 4; B('clad', x - 2, x + 2, v - 1.2, v + 1.2, h + 0.1, h + 1.8); cyl('dark', x - 1, v, 0.5, 0.5, h + 1.8, h + 1.9, 8); cyl('dark', x + 1, v, 0.5, 0.5, h + 1.8, h + 1.9, 8); }
  }

  /** Rampen zum Hof an der Hallenseite: Tore mit Torabdichtung, Vordächer, angedockte Auflieger. */
  function docks(xw: number) {
    const v0 = vh0 + 7, v1 = vh1 - 5, big = yardW >= 22;
    if (style === 'brick') {
      // Laderampe aus Beton mit Schiebetoren und Vordach
      B('concrete', xw, xw + 3, v0 - 1, v1 + 1, 0, 1.1);
      B('steel', xw, xw + 3.6, v0 - 1, v1 + 1, 4.6, 4.75);
      for (let v = v0 + 3; v < v1; v += 12) for (const dv of [-0.05, 3]) B('steel', xw + 3.4, xw + 3.5, v + dv - 0.05, v + dv + 0.05, 1.1, 4.6);
      for (let v = v0 + 2, i = 0; v < v1 - 3; v += 9, i++) { B('dark', xw, xw + 0.06, v, v + 3.6, 1.1, 4.3); B('steel', xw + 0.06, xw + 0.14, v + (i % 2 ? 2.4 : -1.6), v + (i % 2 ? 6 : 2), 1.1, 4.3); }
      for (let v = v0 + 4, i = 0; v < v1 - 4 && big; v += 18, i++) if (hash(k + 40 + i) < 0.6) truck(xw + 3, v, i, hash(k + 45 + i) < 0.5, 7.5);
      return;
    }
    const step = 4.6;
    for (let v = v0, i = 0; v + 3.4 < v1 && i < 12; v += step, i++) {
      const c = v + 1.7;
      B('dark', xw, xw + 0.06, c - 1.5, c + 1.5, 1.1, 4.1);
      B('tyre', xw, xw + 0.55, c - 1.85, c - 1.5, 1.0, 4.4); B('tyre', xw, xw + 0.55, c + 1.5, c + 1.85, 1.0, 4.4); B('tyre', xw, xw + 0.55, c - 1.85, c + 1.85, 4.1, 4.45);
      B('concrete', xw, xw + 0.5, c - 1.4, c + 1.4, 0, 1.1);
      B('dark', xw + 0.5, xw + 0.6, c - 1.2, c - 0.9, 0.5, 1.0); B('dark', xw + 0.5, xw + 0.6, c + 0.9, c + 1.2, 0.5, 1.0); // Puffer
      if (style === 'steel') B('steel', xw, xw + 1.6, c - 2.1, c + 2.1, 4.8, 4.95);
      else B('lamp', xw + 0.15, xw + 0.3, c - 0.2, c + 0.2, 4.6, 4.75);
      if (big && hash(k + 40 + i) < 0.55) truck(xw + 0.6, c, i, hash(k + 45 + i) < 0.35, 13.6);
    }
    if (style === 'modern') B('cladDark', xw, xw + 0.3, v0 - 1, v1 + 1, 4.9, 5.4);
  }

  /** Auflieger (Länge `len`) rückwärts an der Rampe bei x, Mitte v; mit Zugmaschine, wenn `cab`. */
  function truck(x: number, c: number, i: number, cab: boolean, len: number) {
    const box = ([accent, 'adWhite', 'clad', 'adWhite', 'carNavy'] as Mat[])[Math.floor(hash(k + 50 + i) * 5)], hw = 1.25, xe = x + len;
    B('dark', x + 0.2, xe, c - 1.1, c + 1.1, 0.55, 1.2);
    B(box, x + 0.1, xe, c - hw, c + hw, 1.2, len > 10 ? 4.0 : 3.4);
    if (box !== 'adWhite' && box !== 'clad') B('adWhite', x + 0.1, xe, c - hw - 0.02, c + hw + 0.02, 1.2, 1.4);
    B('tyre', x + 1.2, x + (len > 10 ? 4.8 : 3), c - 1.25, c + 1.25, 0, 1.0);
    B('steel', xe - 3.2, xe - 3, c - 0.9, c + 0.9, 0, 0.6); // Stützbeine
    if (!cab) return;
    const cm = (carEra === 0 ? ['carOrange', 'carWhite', 'carBlue'] : ['carWhite', 'carBlack', 'carRed', 'carBlue'])[i % (carEra === 0 ? 3 : 4)] as Mat;
    B('dark', xe - 1.5, xe + 4.4, c - 1.05, c + 1.05, 0.45, 1.15);
    B(cm, xe + 2.1, xe + 4.4, c - 1.25, c + 1.25, 1.1, 3.8);
    B('glass', xe + 4.4, xe + 4.45, c - 1.1, c + 1.1, 2.3, 3.4);
    B('tyre', xe + 0.2, xe + 1.4, c - 1.2, c + 1.2, 0, 1.0); B('tyre', xe + 3.3, xe + 4.2, c - 1.2, c + 1.2, 0, 1.0);
  }

  function storage() {
    const v0 = vh1 + 3, v1 = d - 7;
    if (v1 - v0 < 4) return;
    // Container in Stapeln, Paletten, je nach Bauart Silo oder Schüttgut
    let x = x0 + 1;
    for (let i = 0; x + 6.1 < x1 - 2 && i < 6; i++) {
      if (hash(k + 100 + i) < 0.35) { x += 7; continue; }
      const hi = hash(k + 110 + i) < 0.4 ? 2 : 1;
      for (let j = 0; j < hi; j++) for (let r = 0; r < (v1 - v0 > 6 ? 2 : 1); r++) {
        const m = BOXES[Math.floor(hash(k + 120 + i * 3 + j + r * 7) * BOXES.length)], vv = v0 + r * 2.6;
        B(m, x, x + 6.06, vv, vv + 2.44, j * 2.6, j * 2.6 + 2.59);
        B('dark', x + 0.05, x + 0.15, vv - 0.02, vv + 2.46, j * 2.6 + 0.1, j * 2.6 + 2.5);
      }
      x += 7;
    }
    for (let i = 0; i < 4; i++) { const px = x1 - 3 - i * 1.6, pv = v0 + 0.8; const n = 1 + Math.floor(hash(k + 130 + i) * 3); for (let j = 0; j < n; j++) { B('trunk', px - 0.6, px + 0.6, pv - 0.4, pv + 0.4, j * 0.9, j * 0.9 + 0.15); B(j % 2 ? 'clad' : 'plaster', px - 0.55, px + 0.55, pv - 0.38, pv + 0.38, j * 0.9 + 0.15, j * 0.9 + 0.85); } }
    if (style === 'brick') { // Silo und Schüttgut
      const cx = x1 - 6, cv = v1 - 1.5;
      cyl('concrete', cx, cv - 2, 2.4, 2.4, 3, 13); cyl('concrete', cx, cv - 2, 2.4, 0.4, 13, 14.6);
      for (const dx of [-1.6, 1.6]) for (const dv of [-1.6, 1.6]) B('steel', cx + dx - 0.12, cx + dx + 0.12, cv - 2 + dv - 0.12, cv - 2 + dv + 0.12, 0, 3.2);
      for (let i = 0; i < 2; i++) { const [a, b] = UV(x0 + 6 + i * 7, v1 - 1); blob(acc, i ? 'earth' : 'dark', [a, b, 0.5], 3.2, 1.7, k + 140 + i); }
    } else if (style === 'steel') { // Tank in einer Wanne
      B('concrete', x1 - 12, x1 - 2, v1 - 4.5, v1, 0, 0.9);
      cyl('clad', x1 - 7, v1 - 2.2, 1.8, 1.8, 0.9, 7, 14);
    }
  }

  function gatehouse() {
    const gx = (gate0 + gate1) / 2;
    // Schranke und Torpfosten
    for (const x of [gate0, gate1]) B(style === 'brick' ? 'brick' : 'steel', x - 0.25, x + 0.25, 4.3, 4.8, 0, 2.4);
    B('dark', gate0 + 0.3, gate0 + 0.7, 6, 6.4, 0, 1.1);
    B('adWhite', gate0 + 0.5, gx + 3, 6.1, 6.3, 1, 1.12); B('adRed', gx - 2, gx - 0.8, 6.08, 6.32, 1, 1.13); B('adRed', gx + 0.8, gx + 2, 6.08, 6.32, 1, 1.13);
    if (style === 'modern') { B('steel', gate1 - 1.5, gate1 - 1.2, 3, 3.3, 0, 1.3); return; }
    // Pförtnerhaus neben der Einfahrt
    const h = 2.9, m: Mat = style === 'brick' ? 'brick' : 'plaster';
    B(m, gate1 + 1, gate1 + 5, 5.5, 9, 0, h);
    B('glass', gate1 + 0.94, gate1 + 1, 6, 8.5, 1, 2.2);
    B('roofDark', gate1 + 0.6, gate1 + 5.4, 5.1, 9.4, h, h + 0.25);
  }

  function fence() {
    const h = 2;
    const run = (xa: number, va: number, xb: number, vb: number) => {
      const len = Math.hypot(xb - xa, vb - va), n = Math.max(1, Math.round(len / 2.5));
      for (const z of [0.12, h * 0.5, h - 0.05]) acc.beam('steel', P(xa, va, z), P(xb, vb, z), 0.05);
      for (let i = 0; i <= n; i++) { const t = i / n; B('steel', xa + (xb - xa) * t - 0.05, xa + (xb - xa) * t + 0.05, va + (vb - va) * t - 0.05, va + (vb - va) * t + 0.05, 0, h); }
    };
    run(-w + 0.6, 6, -w + 0.6, d - 0.6);
    run(-w + 0.6, d - 0.6, w - 0.6, d - 0.6);
    run(w - 0.6, 4.5, w - 0.6, d - 0.6);
    run(gate1 + 6, 4.5, w - 0.6, 4.5);
    run(x1 - 0.5, 4.5, gate0 - 0.3, 4.5);
    run(-w + 0.6, 6, x0 - 2.5, 6);
  }
}
