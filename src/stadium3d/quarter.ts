// =============================================================================
// STADION IN 3D – VEREINSVIERTEL (Wunsch Pascal 17.12.2026, Konzept „Grundstücke
// außerhalb des Stadions bebauen“): Busparkplatz der Gästefans, Bolzplatz,
// Vereinshotel, Geschäftshaus, Veranstaltungshalle, Solarpark und
// Mobilitätsstation auf eigenen Grundstücken. Jeder Bau füllt seinen Streifen
// [u0, u1] × [0, d] des Grundstücks (u entlang der Straße, v von der Straße weg,
// Front bei v = 0), wächst mit der Stufe und sieht je Epoche anders aus (eraOf).
// Ohne DOM, fest je Lage.
// =============================================================================
import { Acc, V } from './acc';
import type { Frame } from './layout';
import type { Mat } from './palette';
import { hash, tree } from './plants';
import { parkedCar } from './cars';
import { Era, body, door, eraOf, flatRoof, lampPost, signBand, walls, win } from './clubBuildings';
import { goalFrame } from './campus';
import { gable } from './houses';

const W = (f: Frame, u: number, v: number): [number, number] => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u];
const P = (f: Frame, u: number, v: number, z: number): V => { const [x, y] = W(f, u, v); return [x, y, z]; };
const T = (acc: Acc, f: Frame, u: number, v: number, s: number, id?: 'fruit') => { const [x, y] = W(f, u, v); tree(acc, x, y, s, id ? { id } : undefined); };

/** Grünanlage im Rest des Streifens: geschwungener Weg aus Plattenstücken, Baumgruppen, Bänke, Hecke am Rand. */
function green(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number, k: number) {
  if (v1 - v0 < 10 || u1 - u0 < 8) return;
  acc.box('hedge', f, u0 + 0.5, u1 - 0.5, v1 - 1.6, v1 - 0.6, 0, 1.3);
  // Wiese mit Baumgruppen, ohne Weg ins Leere (Pascal: Wege müssen irgendwo hinführen).
  const trees = Math.round(((u1 - u0) * (v1 - v0)) / 170);
  for (let i = 0; i < trees; i++) {
    const g = Math.floor(i / 3), cu = u0 + 4 + hash(k + g * 5.3) * (u1 - u0 - 8), cv = v0 + 5 + hash(k + g * 7.1) * (v1 - v0 - 9);
    const u = cu + (hash(k + i * 2.9) - 0.5) * 7, v = cv + (hash(k + i * 1.7) - 0.5) * 7;
    if (u < u0 + 2 || u > u1 - 2 || v < v0 + 2.5 || v > v1 - 2.5) continue;
    T(acc, f, u, v, 0.55 + hash(k + i * 4.1) * 0.35);
  }
}

/** Zufahrt neben dem Haus (rechts von `uEdge`) von der Straße bis `vEnd`; false, wenn kein Platz ist. */
function driveway(acc: Acc, f: Frame, uEdge: number, u1: number, vEnd: number): boolean {
  const a = uEdge + 1.5, b = Math.min(u1 - 1.5, a + 5.5);
  if (b - a < 4) return false;
  acc.box('asphalt', f, a, b, 0, vEnd, 0.05, 0.1);
  return true;
}

/** Reisebus von vorn (−v) nach hinten, Länge 12 m. */
function coach(acc: Acc, f: Frame, u: number, v: number, k: number, e: Era) {
  const paint: Mat = (['carWhite', 'carBlue', 'carRed', 'carNavy', 'carGreen', 'carOrange'] as Mat[])[Math.floor(hash(k) * 6)];
  acc.box('dark', f, u - 1.15, u + 1.15, v - 5.8, v + 5.8, 0.25, 0.75);
  acc.box(paint, f, u - 1.25, u + 1.25, v - 6, v + 6, 0.7, 3.4);
  acc.box('glass', f, u - 1.27, u + 1.27, v - 5.2, v + 5.6, 2.0, 3.1);
  acc.box('glass', f, u - 1.1, u + 1.1, v - 6.03, v - 5.99, 1.3, 3.2);
  acc.box(e >= 2 ? 'carWhite' : paint, f, u - 1.26, u + 1.26, v - 6, v + 6, 1.35, 1.6);
  acc.box('roof', f, u - 1.1, u + 1.1, v - 5, v + 5, 3.4, 3.55);
  for (const vv of [v - 3.6, v + 2.8, v + 4.2]) for (const s of [-1, 1]) acc.box('tyre', f, u + s * 1.3 - 0.15, u + s * 1.3 + 0.15, vv - 0.5, vv + 0.5, 0, 1.0);
}

/** Lattenzaun oder Stahlgitter rund um [u0, u1] × [v0, v1], mit Lücke vorn an der Einfahrt. */
function fenceAround(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number, gap: [number, number] | null, m: Mat = 'steel', h = 1.8) {
  const run = (a: number, b: number, along: 'u' | 'v', at: number) => {
    if (b - a < 0.5) return;
    if (along === 'u') { acc.box(m, f, a, b, at - 0.02, at + 0.02, h - 0.06, h); acc.box('siteNet', f, a, b, at - 0.01, at + 0.01, 0.05, h); }
    else { acc.box(m, f, at - 0.02, at + 0.02, a, b, h - 0.06, h); acc.box('siteNet', f, at - 0.01, at + 0.01, a, b, 0.05, h); }
    const n = Math.max(1, Math.round((b - a) / 3));
    for (let i = 0; i <= n; i++) { const x = a + (i * (b - a)) / n; if (along === 'u') acc.box(m, f, x - 0.05, x + 0.05, at - 0.05, at + 0.05, 0, h + 0.05); else acc.box(m, f, at - 0.05, at + 0.05, x - 0.05, x + 0.05, 0, h + 0.05); }
  };
  if (gap) { run(u0, gap[0], 'u', v0); run(gap[1], u1, 'u', v0); } else run(u0, u1, 'u', v0);
  run(u0, u1, 'u', v1); run(v0, v1, 'v', u0); run(v0, v1, 'v', u1);
}

/** Reihe Stellplätze entlang u bei v (Autos quer), Markierungen, etwa die Hälfte belegt. */
function carRow(acc: Acc, f: Frame, u0: number, u1: number, v: number, k: number, e: Era, fill = 0.55) {
  for (let i = 0, u = u0 + 1.4; u < u1 - 1.2; i++, u += 2.6) {
    acc.box('mark', f, u - 1.33, u - 1.25, v - 2.4, v + 2.4, 0.1, 0.12);
    if (hash(i * 5.3 + k) < fill) parkedCar(acc, f, u, v, i * 3.7 + k, e);
  }
}

// ---------------------------------------------------------------- Busparkplatz der Gästefans
function busPark(acc: Acc, f: Frame, u0: number, u1: number, d: number, lv: number, e: Era, k: number) {
  const D = Math.min(d - 6, 70), um = (u0 + u1) / 2;
  acc.box('asphalt', f, u0 + 1, u1 - 1, 2, D, 0.05, 0.1);
  acc.box('curb', f, u0 + 0.8, u1 - 0.8, D, D + 0.3, 0, 0.2);
  // Busbuchten schräg, Busse hinein
  const bays = Math.max(2, Math.floor((u1 - u0 - 4) / 5.5));
  for (let i = 0; i < bays; i++) {
    const u = u0 + 3 + i * 5.5;
    for (const dv of [0, 0.1]) acc.box('mark', f, u - 0.06 + dv, u + 0.06 + dv, D - 17, D - 1, 0.1, 0.12);
    if (hash(k + i * 3.3) < 0.7) coach(acc, f, u + 2.75, D - 8.5, k + i, e);
  }
  // Wartehäuschen der Gästefans mit Dach, Bänken und Gitter zum Weg (Gästeschleuse ab Stufe 2)
  const sv = 12;
  acc.box('pad', f, u0 + 3, u1 - 3, sv - 2, sv + 4, 0.1, 0.18);
  const roofM: Mat = e >= 2 ? 'glassClear' : 'roof';
  for (const u of [u0 + 5, um, u1 - 5]) acc.box('steel', f, u - 0.1, u + 0.1, sv - 0.1, sv + 0.1, 0.18, 3.2);
  acc.box(roofM, f, u0 + 4, u1 - 4, sv - 1.6, sv + 1.6, 3.2, 3.35);
  acc.box('awning', f, u0 + 4, u1 - 4, sv - 1.65, sv - 1.6, 2.9, 3.35);
  for (let u = u0 + 6; u < u1 - 6; u += 4) acc.box('bench', f, u - 0.9, u + 0.9, sv + 0.5, sv + 0.9, 0.42, 0.48);
  if (lv >= 2) {
    // Schleuse: drei Gitterspuren zum Ausgang an der Straße, Kontrollhäuschen
    for (const du of [-3, -1, 1, 3]) acc.box('steel', f, um + du - 0.03, um + du + 0.03, 2, sv - 2, 0, 1.1);
    for (const du of [-2, 0, 2]) acc.box('steel', f, um + du - 0.05, um + du + 0.05, 2, 2.1, 0, 2.2);
    body(acc, f, u1 - 9, u1 - 3, 3, 8, 3, 'plaster'); flatRoof(acc, f, u1 - 9, u1 - 3, 3, 8, 3, 'fascia');
    win(acc, walls(f, u1 - 9, u1 - 3, 3, 8)[0][0], 3, 1.2, 3.2, 1.2, 'steel', 0, false);
    for (let u = u0 + 4; u < u1 - 2; u += 12) lampPost(acc, f, u, D - 18, e);
  }
  fenceAround(acc, f, u0 + 0.6, u1 - 0.6, 0.6, D + 1, [um - 4.5, um + 4.5]);
  green(acc, f, u0 + 1, u1 - 1, D + 4, d - 1, k);
}

// ---------------------------------------------------------------- Bolzplatz
function bolzplatz(acc: Acc, f: Frame, u0: number, u1: number, d: number, lv: number, e: Era, k: number) {
  const um = (u0 + u1) / 2, hw = Math.min(14, (u1 - u0) / 2 - 3), v0 = 8, L = Math.min(44, d - 30), art = lv >= 2;
  acc.box(art ? 'pitchB' : 'sand', f, um - hw - 1, um + hw + 1, v0 - 1, v0 + L + 1, 0.05, 0.1);
  if (art) acc.box('pitchA', f, um - hw, um + hw, v0, v0 + L, 0.1, 0.11);
  else for (let i = 0; i < 9; i++) { const u = um - hw + hash(k + i) * 2 * hw, v = v0 + hash(k + i + 9) * L; acc.box('lawn', f, u - 1.5, u + 1.5, v - 2, v + 2, 0.08, 0.11); }
  const line = (a: number, b: number, c: number, dd: number) => acc.box('mark', f, a, b, c, dd, 0.11, 0.13);
  line(um - hw, um + hw, v0, v0 + 0.12); line(um - hw, um + hw, v0 + L - 0.12, v0 + L); line(um - hw, um - hw + 0.12, v0, v0 + L); line(um + hw - 0.12, um + hw, v0, v0 + L); line(um - hw, um + hw, v0 + L / 2 - 0.06, v0 + L / 2 + 0.06);
  // Tore an den Stirnseiten (Rahmen quer gedreht): Torlinie entlang u
  const g: Frame = { x: W(f, um, v0)[0], y: W(f, um, v0)[1], nx: f.ny, ny: -f.nx };
  // im gedrehten Rahmen läuft u' in die Tiefe (v), v' quer (−u)
  goalFrame(acc, g, 0.3, -1, 0, 2.5, 2.2, 1.2, 0.1);
  goalFrame(acc, g, L - 0.3, 1, 0, 2.5, 2.2, 1.2, 0.1);
  // Ballfangzaun rundum, Bänke, Bäume
  fenceAround(acc, f, um - hw - 2, um + hw + 2, v0 - 2, v0 + L + 2, [um - 1.2, um + 1.2], 'steel', lv >= 2 ? 4 : 2.2);
  for (const v of [v0 + L * 0.3, v0 + L * 0.7]) acc.box('bench', f, um - hw - 3.2, um - hw - 2.6, v - 1, v + 1, 0.42, 0.48);
  if (lv >= 2) for (const [u, v] of [[um - hw - 2.5, v0 + 2], [um + hw + 2.5, v0 + 2], [um - hw - 2.5, v0 + L - 2], [um + hw + 2.5, v0 + L - 2]]) { acc.box('steel', f, u - 0.12, u + 0.12, v - 0.12, v + 0.12, 0, 10); acc.box('lamp', f, u - 0.7, u + 0.7, v - 0.25, v + 0.25, 10, 10.5); }
  // Stufe 3: Soccer-Court (Käfig mit Bande) und Streetball-Feld dahinter
  const vb = v0 + L + 6;
  if (lv >= 3 && vb + 18 < d - 2) {
    acc.box('pitchA', f, um - hw, um - 2, vb, vb + 15, 0.05, 0.1);
    for (const [a, b, c, dd] of [[um - hw, um - 2, vb, vb + 0.15], [um - hw, um - 2, vb + 14.85, vb + 15], [um - hw, um - hw + 0.15, vb, vb + 15], [um - 2.15, um - 2, vb, vb + 15]]) acc.box('cladClub', f, a, b, c, dd, 0, 1);
    fenceAround(acc, f, um - hw, um - 2, vb, vb + 15, null, 'steel', 3.5);
    acc.box('adBlue', f, um + 1, um + hw, vb, vb + 15, 0.05, 0.1);
    acc.box('steel', f, um + hw / 2 + 0.5 - 0.1, um + hw / 2 + 0.5 + 0.1, vb + 13.5, vb + 13.7, 0, 3.05);
    acc.box('adWhite', f, um + hw / 2 - 0.4, um + hw / 2 + 1.4, vb + 13.2, vb + 13.3, 2.9, 4);
  }
  for (let v = 8; v < v0 + L; v += 12) { T(acc, f, u0 + 2.2, v + hash(k + v) * 3, 0.6); T(acc, f, u1 - 2.2, v + hash(k + v + 1) * 3, 0.6); }
  green(acc, f, u0 + 1, u1 - 1, (lv >= 3 ? vb + 20 : v0 + L + 4), d - 1, k);
  void e;
}

// ---------------------------------------------------------------- Vereinshotel
function hotel(acc: Acc, f: Frame, u0: number, u1: number, d: number, lv: number, e: Era, k: number) {
  const um = (u0 + u1) / 2, hw = Math.min(30, (u1 - u0) / 2 - 4), v0 = 18, dep = 15, floors = e === 0 ? 4 : 5, fh = 3.2, h = floors * fh + 0.6;
  const wall: Mat = e === 0 ? 'brick' : e === 1 ? 'plaster' : e === 2 ? 'facade' : 'plaster';
  // Vorfahrt mit Wendeschleife, Rasen, Fahnen
  acc.box('paved', f, um - 12, um + 12, 2, v0, 0.05, 0.1);
  acc.box('lawn', f, um - 5, um + 5, 6, 12, 0.1, 0.2); T(acc, f, um, 9, 0.55);
  for (const [i, du] of [-9, -7, 7, 9].entries()) { acc.box('fascia', f, um + du - 0.05, um + du + 0.05, 3, 3.1, 0, 8); acc.box(i % 2 ? 'awning' : 'adWhite', f, um + du + 0.05, um + du + 1.5, 3, 3.04, 5.5, 7.8); }
  parkedCar(acc, f, um - 9, 13, k + 1, e); parkedCar(acc, f, um + 9.5, 14, k + 2, e);
  // Riegel: Erdgeschoss mit Glas, Zimmerfenster in Reihen, Dachgeschoss zurückgesetzt
  body(acc, f, um - hw, um + hw, v0, v0 + dep, h, wall);
  const [front] = walls(f, um - hw, um + hw, v0, v0 + dep)[0], [back] = walls(f, um - hw, um + hw, v0, v0 + dep)[2];
  for (let s = 1; s < floors; s++) for (let u = 1.8; u < 2 * hw - 1.2; u += 3.1) {
    win(acc, front, u, 0.45 + s * fh + 0.7, 1.5, 1.6, e >= 2 ? 'dark' : 'fascia', e === 0 ? 1 : 0);
    win(acc, back, u, 0.45 + s * fh + 0.7, 1.5, 1.6, e >= 2 ? 'dark' : 'fascia', 0, false);
    if (e >= 1 && s % 2 === 1) acc.box(e >= 2 ? 'glassClear' : 'steel', front, u - 0.9, u + 0.9, -1.1, 0, 0.45 + s * fh, 0.45 + s * fh + 0.12);
  }
  acc.box('glass', front, 3, 2 * hw - 3, -0.06, 0, 0.6, 3.4);
  for (let u = 3; u <= 2 * hw - 3; u += 3) acc.box('dark', front, u - 0.06, u + 0.06, -0.08, 0, 0.6, 3.4);
  door(acc, front, hw, 3, 2.7, 'dark');
  // Vordach über der Vorfahrt mit Schriftband
  acc.box('fascia', f, um - 6, um + 6, v0 - 7, v0, 3.6, 4.1);
  for (const du of [-5.6, 5.6]) acc.box('steel', f, um + du - 0.12, um + du + 0.12, v0 - 6.8, v0 - 6.5, 0, 3.6);
  signBand(acc, front, hw - 7, hw + 7, h - 1.6, h - 0.2, 0.3, true, 'HOTEL');
  flatRoof(acc, f, um - hw, um + hw, v0, v0 + dep, h, e === 0 ? 'fascia' : 'dark', 3, k);
  if (e >= 2) { acc.box('glass', f, um - hw + 4, um + hw - 4, v0 + 3, v0 + dep - 3, h + 0.25, h + 3); flatRoof(acc, f, um - hw + 3.6, um + hw - 3.6, v0 + 2.6, v0 + dep - 2.6, h + 3, 'dark'); }
  // Stufe 2: Tagungsflügel aus Glas nach hinten, Garten mit Terrasse
  const vb = v0 + dep;
  if (lv >= 2) {
    const tw = Math.min(16, hw);
    body(acc, f, um - hw, um - hw + tw, vb, vb + 18, 5, 'glass', 'concrete');
    for (let u = 0; u <= tw; u += 2.5) acc.box('dark', f, um - hw + u - 0.06, um - hw + u + 0.06, vb + 17.95, vb + 18.05, 0.45, 5);
    flatRoof(acc, f, um - hw, um - hw + tw, vb, vb + 18, 5, 'dark');
    acc.box('roofGreen', f, um - hw + 0.4, um - hw + tw - 0.4, vb + 0.4, vb + 17.6, 5.25, 5.35);
  }
  acc.box('deck', f, um, um + hw, vb, vb + 6, 0.05, 0.25);
  for (let u = um + 3; u < um + hw - 2; u += 5) { acc.box('steel', f, u - 0.04, u + 0.04, vb + 3 - 0.04, vb + 3 + 0.04, 0.25, 2.5); acc.box('adWhite', f, u - 1.3, u + 1.3, vb + 1.7, vb + 4.3, 2.4, 2.5); }
  // Gästeparkplatz und Garten hinten
  const vp = vb + 26;
  // Zufahrt seitlich am Haus vorbei von der Straße zum Parkplatz
  const lot = vp + 14 < d, drive = lot && driveway(acc, f, um + hw, u1, vp);
  if (lot) { acc.box('asphalt', f, u0 + 3, u1 - 3, vp, vp + 13, 0.05, 0.1); carRow(acc, f, u0 + 3, u1 - 3, vp + 3, k, e, 0.6); carRow(acc, f, u0 + 3, u1 - 3, vp + 10, k + 5, e, 0.5); }
  green(acc, f, u0 + 1, u1 - 1, Math.min(d - 2, vp + 16), d - 1, k);
  for (let v = 4; v < vb + 20; v += 9) for (const u of drive ? [u0 + 3] : [u0 + 3, u1 - 3]) T(acc, f, u, v, 0.65);
}

// ---------------------------------------------------------------- Geschäftshaus
function office(acc: Acc, f: Frame, u0: number, u1: number, d: number, lv: number, e: Era, k: number) {
  const um = (u0 + u1) / 2, hw = Math.min(26, (u1 - u0) / 2 - 5), v0 = 14, dep = 16, floors = lv >= 2 ? 7 : 5, fh = 3.5, h = floors * fh + 0.45;
  // Platz mit Baumscheiben und Bänken zur Straße
  acc.box('paved', f, u0 + 2, u1 - 2, 2, v0, 0.05, 0.1);
  for (let u = um - hw + 4; u < um + hw; u += 10) { acc.box('dark', f, u - 1.2, u + 1.2, 5, 7.4, 0.1, 0.4); T(acc, f, u, 6.2, 0.6); acc.box('bench', f, u + 2, u + 3.8, 5.8, 6.4, 0.42, 0.48); }
  // Sockel mit Läden und Markisen, darüber Büros
  const skin: Mat = e === 0 ? 'concrete' : e === 1 ? 'facade' : 'cladDark';
  body(acc, f, um - hw, um + hw, v0, v0 + dep, h, skin);
  const ws = walls(f, um - hw, um + hw, v0, v0 + dep), [front] = ws[0];
  const shops = Math.max(2, Math.floor((2 * hw) / 9));
  for (let i = 0; i < shops; i++) {
    const a = 0.8 + (i * (2 * hw - 1.6)) / shops, b = a + (2 * hw - 1.6) / shops - 0.6;
    acc.box('glass', front, a, b, -0.06, 0, 0.5, 3.6);
    door(acc, front, (a + b) / 2, 1.4, 2.5, 'dark');
    const m: Mat = (['awning', 'adRed', 'adBlue', 'cladClub', 'adYellow'] as Mat[])[Math.floor(hash(k + i) * 5)];
    acc.quad(m, P(front, a, 0, 3.9), P(front, b, 0, 3.9), P(front, b, -1.6, 3.3), P(front, a, -1.6, 3.3));
  }
  acc.box('fascia', front, 0, 2 * hw, -0.2, 0, 3.9, 4.3);
  for (let s = 1; s < floors; s++) {
    const z = 0.45 + s * fh;
    for (const [wf, len] of [ws[0], ws[2]]) {
      if (e >= 2) { acc.box('glass', wf, 0.4, len - 0.4, -0.05, 0, z + 0.5, z + fh - 0.4); for (let u = 0.4; u < len; u += 1.6) acc.box('steel', wf, u - 0.04, u + 0.04, -0.09, 0, z + 0.5, z + fh - 0.4); }
      else acc.box('glass', wf, 0.8, len - 0.8, -0.05, 0, z + 0.9, z + 2.4);
    }
    for (const [wf, len] of [ws[1], ws[3]]) acc.box('glass', wf, 1.5, len - 1.5, -0.05, 0, z + 0.9, z + 2.4);
  }
  flatRoof(acc, f, um - hw, um + hw, v0, v0 + dep, h, e >= 2 ? 'dark' : 'fascia', 4, k);
  signBand(acc, front, hw - 6, hw + 6, h - 1.5, h - 0.3, 0.3, true);
  // Tiefgarageneinfahrt und Parkplatz dahinter
  acc.box('dark', f, um + hw - 7, um + hw - 2, v0 + dep, v0 + dep + 8, -0.6, 0.1);
  acc.box('concrete', f, um + hw - 7.3, um + hw - 1.7, v0 + dep, v0 + dep + 8, 0.1, 1.0);
  const vp = v0 + dep + 12;
  if (vp + 14 < d) { driveway(acc, f, um + hw, u1, vp); acc.box('asphalt', f, u0 + 3, u1 - 3, vp, vp + 13, 0.05, 0.1); carRow(acc, f, u0 + 3, u1 - 3, vp + 3, k + 9, e, 0.7); carRow(acc, f, u0 + 3, u1 - 3, vp + 10, k + 13, e, 0.6); }
  green(acc, f, u0 + 1, u1 - 1, Math.min(d - 2, vp + 16), d - 1, k);
}

// ---------------------------------------------------------------- Veranstaltungshalle
function eventHall(acc: Acc, f: Frame, u0: number, u1: number, d: number, lv: number, e: Era, k: number) {
  const um = (u0 + u1) / 2, big = lv >= 2, hw = Math.min(big ? 40 : 30, (u1 - u0) / 2 - 6), v0 = 26, dep = big ? 62 : 48, h = big ? 22 : 15, vm = v0 + dep / 2;
  // Vorplatz mit Pflaster, Bäumen, Kassenhäuschen, Lampen
  acc.box('paved', f, u0 + 2, u1 - 2, 2, v0, 0.05, 0.1);
  for (let u = um - hw; u <= um + hw; u += 9) { T(acc, f, u, 5, 0.6); lampPost(acc, f, u + 4.5, 8, e); }
  // Hallenkörper: Sockel, gewölbtes Dach aus Segmenten, Stirnseiten
  const wall: Mat = e >= 2 ? 'cladDark' : 'clad';
  acc.box('concrete', f, um - hw, um + hw, v0, v0 + dep, 0, 1);
  acc.box(wall, f, um - hw, um + hw, v0, v0 + dep, 1, h * 0.55);
  const seg = 12, r = hw;
  for (let i = 0; i < seg; i++) {
    const a0 = Math.PI * (i / seg), a1 = Math.PI * ((i + 1) / seg);
    const ua = um - Math.cos(a0) * r, ub = um - Math.cos(a1) * r, za = h * 0.55 + Math.sin(a0) * h * 0.45, zb = h * 0.55 + Math.sin(a1) * h * 0.45;
    acc.quad(i % 3 === 1 && big ? 'membrane' : 'roof', P(f, ua, v0, za), P(f, ub, v0, zb), P(f, ub, v0 + dep, zb), P(f, ua, v0 + dep, za));
    for (const v of [v0, v0 + dep]) acc.quad(wall, P(f, ua, v, h * 0.55), P(f, ub, v, h * 0.55), P(f, ub, v, zb), P(f, ua, v, za));
  }
  // Fassadenrippen und Notausgänge an den Längsseiten
  for (let u = um - hw + 3; u < um + hw - 1; u += 3) for (const v of [v0 + dep + 0.02, v0 - 0.02]) acc.box('steel', f, u - 0.08, u + 0.08, v - 0.05, v + 0.05, 1, h * 0.55);
  for (const u of [um - hw * 0.6, um, um + hw * 0.6]) { acc.box('dark', f, u - 1, u + 1, v0 + dep, v0 + dep + 0.08, 1, 3.4); acc.box('mark', f, u - 1.2, u + 1.2, v0 + dep, v0 + dep + 0.1, 3.4, 3.6); }
  // Leuchtband an der Traufe (ab 2001 LED in Vereinsfarbe)
  for (const v of [v0 - 0.08, v0 + dep + 0.02]) acc.box(e >= 2 ? 'cladClub' : 'awning', f, um - hw, um + hw, v, v + 0.06, h * 0.55 - 1.2, h * 0.55 - 0.4);
  // Foyer aus Glas vor der Halle
  const fw = Math.min(hw - 4, 22);
  acc.box('concrete', f, um - fw, um + fw, v0 - 8, v0, 0, 0.3);
  acc.box('glass', f, um - fw, um + fw, v0 - 8, v0 - 7.9, 0.3, 8);
  for (let u = um - fw; u <= um + fw; u += 2.5) acc.box('dark', f, u - 0.07, u + 0.07, v0 - 8.1, v0 - 7.8, 0.3, 8);
  for (const u of [um - fw, um + fw]) acc.box('glass', f, u - 0.05, u + 0.05, v0 - 8, v0, 0.3, 8);
  flatRoof(acc, f, um - fw - 1, um + fw + 1, v0 - 9.5, v0, 8, 'dark');
  const [ff] = walls(f, um - fw, um + fw, v0 - 8, v0)[0];
  for (const o of [fw - 6, fw, fw + 6]) door(acc, ff, o, 2.4, 2.8, 'dark');
  signBand(acc, ff, fw - 9, fw + 9, 9, 11.2, 0.3, true, big ? 'ARENA' : 'HALLE');
  // Technik auf dem Dach entfällt (gewölbt); Lieferhof seitlich mit zwei Lkw-Rampen
  acc.box('asphalt', f, um + hw, Math.min(u1 - 2, um + hw + 10), v0 + 6, v0 + dep - 6, 0.05, 0.1);
  for (const v of [vm - 6, vm + 2]) acc.box('dark', f, um + hw - 0.1, um + hw, v, v + 4, 1, 5);
  // Parkplatz hinter der Halle
  const vp = v0 + dep + 6;
  driveway(acc, f, um + hw - 1.5, u1, vp + 13 < d ? vp : v0 + dep - 6); // über den Lieferhof
  for (let v = vp; v + 13 < d; v += 15) { acc.box('asphalt', f, u0 + 3, u1 - 3, v, v + 13, 0.05, 0.1); carRow(acc, f, u0 + 3, u1 - 3, v + 3, k + v, e, 0.45); carRow(acc, f, u0 + 3, u1 - 3, v + 10, k + v + 3, e, 0.4); }
  for (let v = v0; v < v0 + dep; v += 10) T(acc, f, u0 + 3, v, 0.7);
  void vm;
}

// ---------------------------------------------------------------- Solarpark
function solar(acc: Acc, f: Frame, u0: number, u1: number, d: number, lv: number, e: Era, k: number) {
  acc.box('parkLawn', f, u0 + 1, u1 - 1, 1, d - 1, 0.05, 0.08);
  const rows = Math.floor((d - 16) / 7.5), seg = 9.6;
  for (let r = 0; r < rows; r++) {
    const v = 8 + r * 7.5;
    for (let u = u0 + 3; u + seg < u1 - 3; u += seg + 0.8) {
      // Modultisch: schräg nach Süden (zur Straße hin geneigt), Stützen
      acc.quad('solar', P(f, u, v, 0.8), P(f, u + seg, v, 0.8), P(f, u + seg, v + 4, 2.6), P(f, u, v + 4, 2.6));
      acc.quad('steel', P(f, u, v + 4, 2.58), P(f, u + seg, v + 4, 2.58), P(f, u + seg, v, 0.78), P(f, u, v, 0.78));
      for (let x = u + 0.6; x < u + seg; x += 3) { acc.box('steel', f, x - 0.05, x + 0.05, v + 0.2 - 0.05, v + 0.2 + 0.05, 0, 0.9); acc.box('steel', f, x - 0.05, x + 0.05, v + 3.8 - 0.05, v + 3.8 + 0.05, 0, 2.6); }
    }
  }
  // Wechselrichter und Trafo an der Einfahrt, ab Stufe 2 Speichercontainer
  body(acc, f, u0 + 3, u0 + 7, 1.5, 4.5, 2.8, 'concrete'); acc.box('roofDark', f, u0 + 2.8, u0 + 7.2, 1.3, 4.7, 2.8, 3);
  if (lv >= 2) for (let i = 0; i < 3; i++) { const u = u0 + 9 + i * 7; acc.box('adWhite', f, u, u + 6, 1.5, 4, 0, 2.6); acc.box('steel', f, u - 0.05, u + 6.05, 1.45, 4.05, 2.55, 2.7); }
  fenceAround(acc, f, u0 + 0.8, u1 - 0.8, 0.8, d - 0.8, [u0 + 9 + (lv >= 2 ? 21 : 0), u0 + 14 + (lv >= 2 ? 21 : 0)], 'steel', 2);
  void e; void k;
}

// ---------------------------------------------------------------- Mobilitätsstation
function mobility(acc: Acc, f: Frame, u0: number, u1: number, d: number, e: Era, k: number) {
  const um = (u0 + u1) / 2;
  acc.box('paved', f, u0 + 2, u1 - 2, 2, 30, 0.05, 0.1);
  // Dach mit Solarzellen über Leihrädern und Rollern
  acc.box('steel', f, um - 12, um + 12, 6, 6.2, 0, 0);
  for (const u of [um - 11, um, um + 11]) acc.box('steel', f, u - 0.1, u + 0.1, 8 - 0.1, 8 + 0.1, 0, 3.2);
  acc.quad('solar', P(f, um - 12, 5.5, 3.1), P(f, um + 12, 5.5, 3.1), P(f, um + 12, 10.5, 3.6), P(f, um - 12, 10.5, 3.6));
  acc.quad('steel', P(f, um - 12, 10.5, 3.58), P(f, um + 12, 10.5, 3.58), P(f, um + 12, 5.5, 3.08), P(f, um - 12, 5.5, 3.08));
  for (let i = 0, u = um - 11; u < um + 11; u += 0.9, i++) {
    acc.box('steel', f, u - 0.03, u + 0.03, 7, 9, 0.7, 0.75);
    if (hash(k + i) < 0.7) { acc.box(i % 4 === 3 ? 'carGreen' : 'cladClub', f, u - 0.04, u + 0.04, 7.2, 8.8, 0.5, 0.95); acc.box('tyre', f, u - 0.03, u + 0.03, 7.1, 7.6, 0.05, 0.6); acc.box('tyre', f, u - 0.03, u + 0.03, 8.4, 8.9, 0.05, 0.6); }
  }
  // Ladesäulen mit Elektroautos
  for (let i = 0; i < 6; i++) {
    const u = um - 13 + i * 5.2;
    acc.box('mark', f, u - 1.33, u - 1.25, 16, 21, 0.1, 0.12);
    acc.box('adWhite', f, u - 0.25, u + 0.25, 14.6, 15.0, 0, 1.6); acc.box('adLed', f, u - 0.18, u + 0.18, 14.58, 14.6, 1.1, 1.4);
    if (hash(k + i * 2.3) < 0.7) parkedCar(acc, f, u, 18.5, k + i * 9, e);
  }
  // Kiosk mit Fahrradwerkstatt
  body(acc, f, u1 - 12, u1 - 4, 22, 28, 3.2, 'glass'); flatRoof(acc, f, u1 - 12, u1 - 4, 22, 28, 3.2, 'dark');
  acc.box('roofGreen', f, u1 - 11.7, u1 - 4.3, 22.3, 27.7, 3.45, 3.55);
  green(acc, f, u0 + 1, u1 - 1, 32, d - 1, k);
}

// ---------------------------------------------------------------- Megastore (großes eigenes Haus draußen, ab 1995)
function megastore(acc: Acc, f: Frame, u0: number, u1: number, d: number, lv: number, e: Era, k: number) {
  const um = (u0 + u1) / 2, hw = Math.min(lv >= 3 ? 30 : 24, (u1 - u0) / 2 - 5), v0 = 34, dep = lv >= 3 ? 34 : 28, h = lv >= 3 ? 11 : 8.5;
  // Kundenparkplatz vor dem Haus, Weg mit Bäumen zum Eingang
  acc.box('asphalt', f, u0 + 3, u1 - 3, 3, v0 - 6, 0.05, 0.1);
  carRow(acc, f, u0 + 3, um - 5, 8, k + 3, e, 0.6); carRow(acc, f, um + 5, u1 - 3, 8, k + 5, e, 0.6);
  carRow(acc, f, u0 + 3, um - 5, 20, k + 7, e, 0.5); carRow(acc, f, um + 5, u1 - 3, 20, k + 11, e, 0.5);
  acc.box('paved', f, um - 4, um + 4, 3, v0, 0.06, 0.12);
  for (let v = 6; v < v0 - 4; v += 7) { T(acc, f, um - 5.5, v, 0.55); T(acc, f, um + 5.5, v, 0.55); }
  acc.box('paved', f, um - hw - 2, um + hw + 2, v0 - 6, v0, 0.06, 0.12);
  // Halle: Sockel, Wand in Vereinsfarbe, Glasfront mit Vordach, Schriftzug
  body(acc, f, um - hw, um + hw, v0, v0 + dep, h, e >= 2 ? 'cladDark' : 'clad');
  const [front, len] = walls(f, um - hw, um + hw, v0, v0 + dep)[0];
  acc.box('cladClub', front, 0, len, -0.12, 0, h - 2.6, h - 0.4);
  acc.box('glass', front, len / 2 - 12, len / 2 + 12, -0.06, 0, 0.45, h - 3);
  for (let u = len / 2 - 12; u <= len / 2 + 12.01; u += 3) acc.box('steel', front, u - 0.06, u + 0.06, -0.1, 0, 0.45, h - 3);
  door(acc, front, len / 2 - 2, 3.2, 2.8, 'steel'); door(acc, front, len / 2 + 2, 3.2, 2.8, 'steel');
  acc.box('fascia', front, len / 2 - 14, len / 2 + 14, -3.2, 0, h - 3, h - 2.7);
  for (const u of [len / 2 - 13.5, len / 2 + 13.5]) acc.box('steel', front, u - 0.1, u + 0.1, -3.1, -2.9, 0, h - 3);
  const sc = lv >= 3 ? len * 0.27 : len / 2; // neben dem Glaswürfel, sonst mittig
  signBand(acc, front, sc - 9, sc + 9, h + 0.1, h + 2.4, 0.3, true, 'FANSHOP');
  // Schaufenster mit Trikots (Farbflächen) zu beiden Seiten
  for (const a of [3, len - 13]) { acc.box('glass', front, a, a + 10, -0.06, 0, 0.9, 3.4); for (let i = 0; i < 4; i++) acc.box(i % 2 ? 'cladClub' : 'adWhite', front, a + 1 + i * 2.4, a + 2.6 + i * 2.4, -0.03, -0.01, 1.4, 2.9); }
  flatRoof(acc, f, um - hw, um + hw, v0, v0 + dep, h, 'fascia', 5, k);
  if (lv >= 3) {
    // Erlebnis-Megastore: gläserner Würfel am Eingang mit Lichtband, Videowand an der Seite
    acc.box('glassClear', f, um - 7, um + 7, v0 - 5, v0 + 2, 0.12, h + 3);
    acc.box('roof', f, um - 7.3, um + 7.3, v0 - 5.3, v0 + 2.3, h + 3, h + 3.3);
    acc.box('adLed', f, um - 7.05, um + 7.05, v0 - 5.06, v0 - 5, h + 2.2, h + 2.7);
    const [side, sl] = walls(f, um - hw, um + hw, v0, v0 + dep)[1];
    acc.box('dark', side, sl / 2 - 6, sl / 2 + 6, -0.3, 0, 3, 9); acc.box('adLed', side, sl / 2 - 5.6, sl / 2 + 5.6, -0.33, -0.3, 3.4, 8.6);
  }
  // Lieferhof hinten
  acc.box('asphalt', f, um + hw - 16, um + hw, v0 + dep, v0 + dep + 12, 0.05, 0.1);
  acc.box('concrete', f, um + hw - 14, um + hw - 4, v0 + dep, v0 + dep + 2.2, 0, 1.2);
  green(acc, f, u0 + 1, u1 - 1, Math.min(d - 2, v0 + dep + 16), d - 1, k);
}

// ---------------------------------------------------------------- Fanprojekt-Treff (Fanhaus)
function fanHouse(acc: Acc, f: Frame, u0: number, u1: number, d: number, e: Era, k: number) {
  const um = (u0 + u1) / 2, v0 = 16, hw = 9, dep = 11, h = 3.4;
  acc.box('paved', f, u0 + 3, u1 - 3, 2, v0, 0.05, 0.1);
  // Haus mit Satteldach, Wände bemalt in Vereinsfarbe und bunten Flächen
  body(acc, f, um - hw, um + hw, v0, v0 + dep, h, e === 0 ? 'brick' : 'plaster');
  gable(acc, 'tile', e === 0 ? 'brick' : 'plaster', f, um - hw, um + hw, v0, v0 + dep, h, 3.2);
  const ws = walls(f, um - hw, um + hw, v0, v0 + dep);
  const [front, len] = ws[0];
  const paint: Mat[] = ['cladClub', 'adBlue', 'adYellow', 'awning', 'adRed'];
  for (let i = 0; i < 5; i++) acc.box(paint[(i + Math.floor(hash(k) * 5)) % 5], front, 0.4 + i * (len - 0.8) / 5, 0.4 + (i + 1) * (len - 0.8) / 5 - 0.1, -0.05, -0.01, 0.6, 2.9);
  door(acc, front, len / 2, 1.6, 2.4, 'dark');
  for (const u of [3, len - 3]) win(acc, front, u, 1.2, 1.8, 1.3);
  for (const [w, l] of [ws[1], ws[3]]) { win(acc, w, l / 2, 1.2, 1.6, 1.3); acc.box('cladClub', w, 0.5, l - 0.5, -0.05, -0.01, 0.6, 1.0); }
  signBand(acc, front, len / 2 - 4, len / 2 + 4, h - 0.2, h + 0.9, 0.2, false, 'FANHAUS');
  // Überdachter Treffpunkt mit Bänken, Tischtennisplatte, Fahrradständer
  acc.box('steel', f, um + hw + 3, um + hw + 3.15, v0 + 1, v0 + 1.15, 0, 2.8); acc.box('steel', f, um + hw + 11, um + hw + 11.15, v0 + 1, v0 + 1.15, 0, 2.8);
  acc.box('steel', f, um + hw + 3, um + hw + 3.15, v0 + 8, v0 + 8.15, 0, 2.8); acc.box('steel', f, um + hw + 11, um + hw + 11.15, v0 + 8, v0 + 8.15, 0, 2.8);
  acc.box('roof', f, um + hw + 2.6, um + hw + 11.6, v0 + 0.6, v0 + 8.6, 2.8, 3.0);
  for (const v of [v0 + 2.5, v0 + 6]) { acc.box('bench', f, um + hw + 4, um + hw + 10, v, v + 1.2, 0.72, 0.78); acc.box('bench', f, um + hw + 4, um + hw + 10, v - 0.8, v - 0.4, 0.42, 0.46); }
  acc.box('adBlue', f, um - hw - 7, um - hw - 4.3, v0 + 3, v0 + 4.5, 0.74, 0.78); acc.box('steel', f, um - hw - 5.7, um - hw - 5.6, v0 + 3, v0 + 4.5, 0.78, 0.93);
  for (let i = 0; i < 6; i++) { const u = um - hw - 1 - i * 0.9; acc.box('steel', f, u - 0.03, u + 0.03, v0 + 9, v0 + 10.6, 0.3, 0.75); if (hash(k + i) < 0.6) acc.box('cladClub', f, u - 0.04, u + 0.04, v0 + 9.1, v0 + 10.5, 0.45, 0.9); }
  // Wiese mit Bäumen, Weg
  green(acc, f, u0 + 1, u1 - 1, v0 + dep + 6, d - 1, k);
}

/** Bau des Vereinsviertels im Streifen [u0, u1] × [0, d] eines Grundstücks; false = kein Bau dieses Schlüssels. */
export function quarterBuilding(acc: Acc, f: Frame, key: string, lv: number, u0: number, u1: number, d: number, year?: number): boolean {
  const e = eraOf(year), k = Math.round(u0 * 13 + d * 7 + f.x * 0.1);
  switch (key) {
    case 'busPark': busPark(acc, f, u0, u1, d, lv, e, k); return true;
    case 'bolzplatz': bolzplatz(acc, f, u0, u1, d, lv, e, k); return true;
    case 'hotel': hotel(acc, f, u0, u1, d, lv, e, k); return true;
    case 'office': office(acc, f, u0, u1, d, lv, e, k); return true;
    case 'eventHall': eventHall(acc, f, u0, u1, d, lv, e, k); return true;
    case 'solar': solar(acc, f, u0, u1, d, lv, e, k); return true;
    case 'mobility': mobility(acc, f, u0, u1, d, e, k); return true;
    // Megastore und Fanhaus stehen auch auf dem Vorplatz (venues.ts); auf einem Grundstück als eigenes großes Haus
    case 'megastore': if (lv < 2) return false; megastore(acc, f, u0, u1, d, lv, e, k); return true;
    case 'fanProject': if (lv < 2) return false; fanHouse(acc, f, u0, u1, d, e, k); return true;
    default: return false;
  }
}
