// =============================================================================
// STADION IN 3D – EINRICHTUNGEN AUF DEM GELÄNDE (Plan „Ein Gelände für alles“,
// Etappe 3): Trainingszentrum, Jugendakademie, Nachwuchsleistungszentrum,
// Leistungszentrum, Medizin und Reha stehen auf eigenen Grundstücken und
// wachsen mit ihrer Stufe (1–5): mehr und bessere Plätze, Zäune, Flutlicht,
// größere Häuser, Halle. Die Breite folgt den belegten Parzellen. Trainingsplätze
// haben Stadionmaß (105 × 68 m, Wunsch Pascal 13.12.2026) und liegen mit der
// langen Seite in die Tiefe des Grundstücks; zwei Parzellen fassen einen Platz.
// Ohne DOM, fest je Standort.
// =============================================================================
import { Acc, V } from './acc';
import { PITCH_X, PITCH_Y } from './layout';
import type { Frame } from './layout';
import type { Mat } from './palette';
import { hash, tree } from './plants';
import { venue } from './venues';
import { carAt } from './houses';
import { session } from './drills';
import { quarterBuilding } from './quarter';
import { crest, eraOf, walls } from './clubBuildings';
import type { Era } from './clubBuildings';
import { letters } from './lettering';

export interface CampusSite { key: string; level: number; parcels: number }
const world = (f: Frame, u: number, v: number): [number, number] => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u];
const P = (f: Frame, u: number, v: number, z: number): V => { const [x, y] = world(f, u, v); return [x, y, z]; };

/**
 * Tor auf dem Trainingsplatz mit Tiefe (Fehler Pascal 14.12.2026: bloße Rahmen „standen komisch“): Pfosten, Latte,
 * Bodenrahmen und schräge Streben nach hinten. `u` = Torlinie, `dir` = Richtung nach hinten, `half` = halbe Breite.
 */
/** Ballfang hinter den Toren: Tor 1,8 m tief, Zaun mit Luft dahinter (Pascal 17.12.2026: Tor verschwand in der Wand). */
const GOAL_BACK = 2.6;
export function goalFrame(acc: Acc, f: Frame, u: number, dir: number, vm: number, half: number, h: number, depth: number, w: number, z = 0.11) {
  const ub = u + dir * depth;
  for (const v of [vm - half, vm + half]) {
    acc.beam('goal', P(f, u, v, z), P(f, u, v, h), w);
    acc.beam('goal', P(f, u, v, z + w / 2), P(f, ub, v, z + w / 2), w * 0.7);
    acc.beam('goal', P(f, u, v, h), P(f, ub, v, z + w / 2), w * 0.7);
  }
  acc.beam('goal', P(f, u, vm - half, h), P(f, u, vm + half, h), w);
  acc.beam('goal', P(f, ub, vm - half, z + w / 2), P(f, ub, vm + half, z + w / 2), w * 0.7);
}
/** Spielfeld, lange Seite entlang u: Rasen in Mähstreifen, Linien, Tore; `art` = Kunstrasen (gleichmäßig, dunkler Rand). */
function pitch(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number, good: boolean, art = false) {
  const n = Math.max(4, Math.round((u1 - u0) / 9));
  if (art) acc.box('asphalt', f, u0 - 2, u1 + 2, v0 - 2, v1 + 2, 0.05, 0.08);
  // Mähbahnen quer zur Länge in eigenen Rasenflächen (Fehler Pascal 15.12.2026: der Gartenrasen brachte schräge
  // Streifen und Blattbild auf den Platz); ein schlechter Platz ist einfarbig
  for (let i = 0; i < n; i++) acc.box(art ? 'pitchB' : i % 2 ? 'pitchA' : good ? 'pitchB' : 'pitchA', f, u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n, v0, v1, 0.08, 0.11);
  const t = 0.14, z0 = 0.11, z1 = 0.13, um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
  acc.box('mark', f, u0, u1, v0, v0 + t, z0, z1); acc.box('mark', f, u0, u1, v1 - t, v1, z0, z1);
  acc.box('mark', f, u0, u0 + t, v0, v1, z0, z1); acc.box('mark', f, u1 - t, u1, v0, v1, z0, z1); acc.box('mark', f, um - t / 2, um + t / 2, v0, v1, z0, z1);
  for (const [a, s] of [[u0, 1], [u1, -1]] as [number, number][]) {
    const b = a + s * (u1 - u0) * (16.5 / 105), w = (v1 - v0) * (20.16 / 68); // Strafraum 16,5 × 40,32 m
    acc.box('mark', f, Math.min(a, b), Math.max(a, b), vm - w, vm - w + t, z0, z1); acc.box('mark', f, Math.min(a, b), Math.max(a, b), vm + w - t, vm + w, z0, z1);
    acc.box('mark', f, b - t / 2, b + t / 2, vm - w, vm + w, z0, z1);
    // Tor
    goalFrame(acc, f, a, -s, vm, 3.66, 2.44, 1.8, 0.12);
  }
  // Mittelkreis als geschlossener Ring (vorher 16 gleich gerichtete Striche, die wie ein verzerrter Strichkreis aussahen) und Anstoßpunkt
  const r = Math.min(9.15, (v1 - v0) * 0.17), ring = (a: number, q: number) => P(f, um + Math.cos(a) * q, vm + Math.sin(a) * q, z1);
  for (let k = 0; k < 48; k++) { const a = (k / 48) * Math.PI * 2, b = ((k + 1) / 48) * Math.PI * 2; acc.quad('mark', ring(a, r - t / 2), ring(b, r - t / 2), ring(b, r + t / 2), ring(a, r + t / 2)); }
  acc.box('mark', f, um - 0.15, um + 0.15, vm - 0.15, vm + 0.15, z0, z1);
}
function mast(acc: Acc, f: Frame, u: number, v: number, h: number) {
  acc.box('steel', f, u - 0.15, u + 0.15, v - 0.15, v + 0.15, 0, h);
  acc.box('lamp', f, u - 1.1, u + 1.1, v - 0.25, v + 0.25, h, h + 0.7);
}
function ballFence(acc: Acc, f: Frame, u0: number, u1: number, v: number, h: number) {
  acc.box('siteNet', f, u0, u1, v - 0.03, v + 0.03, 0, h);
  for (let u = u0; u <= u1 + 0.01; u += Math.max(4, (u1 - u0) / Math.max(1, Math.round((u1 - u0) / 6)))) acc.box('steel', f, u - 0.07, u + 0.07, v - 0.07, v + 0.07, 0, h + 0.15);
}
/** Haus mit Flachdach, Fensterbändern je Geschoss und Eingang zur Straße (−v). */
/** Gebäude auf dem Gelände: Sockel, Fensterbänder, Eingang mit Vordach; mit `label` eine Attika mit Wappen und Schriftzug
 *  zur Straße (vorher schlichte Riegel ohne Namen, Pascal 17.12.2026: „veraltet“), ab 2001 auf einem Band in Vereinsfarbe. */
function hall(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number, floors: number, wall: Mat, glassy = false, label = '', e: Era = 1) {
  const h = floors * 3.2 + 0.4;
  acc.box('concrete', f, u0 - 0.1, u1 + 0.1, v0 - 0.1, v1 + 0.1, 0, 0.4);
  acc.box(wall, f, u0, u1, v0, v1, 0.4, h);
  for (let s = 0; s < floors; s++) {
    const z = 1.2 + s * 3.2, zt = z + (glassy ? 2.1 : 1.4);
    acc.box('glass', f, u0 + 0.8, u1 - 0.8, v0 - 0.05, v0, z, zt); acc.box('glass', f, u0 + 0.8, u1 - 0.8, v1, v1 + 0.05, z, zt);
    if (!glassy) for (let u = u0 + 3; u < u1 - 2; u += 3) { acc.box(wall, f, u - 0.25, u + 0.25, v0 - 0.07, v0, z - 0.1, zt + 0.1); acc.box(wall, f, u - 0.25, u + 0.25, v1, v1 + 0.07, z - 0.1, zt + 0.1); }
    // Stirnseiten: Fensterband auch dort, sonst wirken die Riegel von der Seite wie Kisten
    if (v1 - v0 > 6) for (const u of [u0, u1]) acc.box('glass', f, u - 0.05, u + 0.05, v0 + 1.2, v1 - 1.2, z, zt);
    // Geschossband
    if (s > 0) acc.box(e >= 2 ? 'dark' : 'concrete', f, u0 - 0.06, u1 + 0.06, v0 - 0.06, v1 + 0.06, z - 0.55, z - 0.35);
  }
  // Attika mit Abdeckung, Fallrohre an den Ecken
  const top = label ? h + 0.9 : h;
  if (label) acc.box(wall, f, u0, u1, v0, v1, h, top);
  acc.box(e >= 2 ? 'dark' : 'roofDark', f, u0 - 0.3, u1 + 0.3, v0 - 0.3, v1 + 0.3, top, top + 0.3);
  for (const [u, v] of [[u0 + 0.15, v0 - 0.15], [u1 - 0.15, v0 - 0.15], [u0 + 0.15, v1 + 0.15], [u1 - 0.15, v1 + 0.15]]) acc.box('steel', f, u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0.4, top);
  const um = (u0 + u1) / 2;
  acc.box(glassy ? 'glass' : 'dark', f, um - 1, um + 1, v0 - 0.09, v0, 0.4, 2.7);
  acc.box(e >= 2 ? 'dark' : 'awning', f, um - 2.2, um + 2.2, v0 - 1.8, v0, 2.9, 3.05);
  if (e >= 2) acc.box('lamp', f, um - 2, um + 2, v0 - 1.75, v0 - 1.6, 2.86, 2.9);
  if (!label) return;
  const [fw, fl] = walls(f, u0, u1, v0, v1)[0], lh = 0.6, w = Math.min(fl - 4, label.length * 0.75 + 2);
  const lu = fl / 2 + 0.6;
  if (e >= 2) acc.box('cladClub', fw, lu - w / 2 - 1.4, lu + w / 2 + 0.3, -0.1, 0, h + 0.05, top - 0.05);
  crest(acc, fw, lu - w / 2 - 0.7, h + 0.45, 0.38, 0.14);
  letters(acc, fw, label, lu, h + 0.15, lh, 0.12, e >= 2 ? 'adWhite' : 'awning', w);
}

/** Trainingshalle: Tonnendach über einer Wand aus Wellblech (vorher Stufen aus Planen), Lichtband unter dem Dach, Tor an der Stirn. */
function trainingHall(acc: Acc, f: Frame, u0: number, u1: number, v0: number, v1: number, e: Era) {
  const wh = 6, rise = Math.min(5, (u1 - u0) * 0.18), n = 10;
  acc.box('concrete', f, u0 - 0.1, u1 + 0.1, v0 - 0.1, v1 + 0.1, 0, 0.4);
  acc.box('clad', f, u0, u1, v0, v1, 0.4, wh - 1.2);
  // Lichtband rundum unter dem Dach
  acc.box('glass', f, u0 + 0.02, u1 - 0.02, v0 + 0.02, v1 - 0.02, wh - 1.2, wh);
  for (let v = v0; v <= v1; v += 6) for (const u of [u0, u1]) acc.box('steel', f, u - 0.1, u + 0.1, v - 0.1, v + 0.1, wh - 1.2, wh);
  const roof: Mat = e >= 3 ? 'membrane' : 'roof';
  const zAt = (k: number) => wh + rise * Math.sin((Math.PI * k) / n), uAt = (k: number) => u0 - 0.4 + ((u1 - u0 + 0.8) * k) / n;
  for (let k = 0; k < n; k++) {
    const a0 = uAt(k), a1 = uAt(k + 1), z0 = zAt(k), z1 = zAt(k + 1);
    acc.quad(roof, P(f, a0, v0 - 0.4, z0), P(f, a1, v0 - 0.4, z1), P(f, a1, v1 + 0.4, z1), P(f, a0, v1 + 0.4, z0));
    acc.quad(roof, P(f, a0, v1 + 0.4, z0), P(f, a1, v1 + 0.4, z1), P(f, a1, v0 - 0.4, z1), P(f, a0, v0 - 0.4, z0));
    // Stirnwände unter dem Bogen
    for (const v of [v0, v1]) {
      acc.quad('clad', P(f, a0, v, wh), P(f, a1, v, wh), P(f, a1, v, z1), P(f, a0, v, z0));
      acc.quad('clad', P(f, a0, v, z0), P(f, a1, v, z1), P(f, a1, v, wh), P(f, a0, v, wh));
    }
  }
  // Rolltor und Tür an der Stirn zur Straße, Schriftzug darüber
  const um = (u0 + u1) / 2;
  acc.box('steel', f, um - 2.5, um + 2.5, v0 - 0.08, v0, 0.4, 4.2);
  for (let z = 0.8; z < 4.2; z += 0.35) acc.box('dark', f, um - 2.5, um + 2.5, v0 - 0.1, v0 - 0.08, z, z + 0.04);
  acc.box('dark', f, um + 3.5, um + 4.5, v0 - 0.08, v0, 0.4, 2.6);
  const [fw, fl] = walls(f, u0, u1, v0, v1)[0];
  letters(acc, fw, 'HALLE', fl / 2, wh + 0.4, Math.min(1.1, rise * 0.35), 0.1, e >= 2 ? 'adWhite' : 'awning', fl * 0.4);
}

/**
 * Rahmen eines Platzes, der mit der langen Seite in die Tiefe des Grundstücks liegt: u' läuft von der Straße weg
 * (0 bis Länge), v' quer (Mitte bei `uc`; die Straßen-rechte Seite ist −v').
 */
const turned = (f: Frame, uc: number, v0: number): Frame => { const [x, y] = world(f, uc, v0); return { x, y, nx: f.ny, ny: -f.nx }; };
/** Platz in Stadionmaß (105 × 68 m, layout.ts), lange Seite in die Tiefe; `pitches()` verteilt so viele, wie in die Breite passen. */
const LANE = PITCH_Y + 4;
function fullPitch(acc: Acc, f: Frame, uc: number, d: number, good: boolean, art: boolean): Frame {
  const t = turned(f, uc, Math.max(7, d - PITCH_X - GOAL_BACK - 0.4));
  pitch(acc, t, 0, PITCH_X, -PITCH_Y / 2, PITCH_Y / 2, good, art);
  return t;
}

/**
 * Trainingszentrum: Plätze in Stadionmaß (je zwei Parzellen einer), Kabinenhaus daneben oder als flacher Bau an der
 * Straße, ab Stufe 3 Ballfangzäune und Flutlicht, ab 4 Tribüne, ab 5 Kunstrasen und Trainingshalle.
 */
function training(acc: Acc, f: Frame, u0: number, u1: number, d: number, lv: number, e: Era) {
  const W = u1 - u0;
  let n = Math.max(1, Math.floor((W + 1) / LANE));
  if (lv >= 4 && n >= 3) n--; // Platz für Funktionsgebäude und Halle
  const S = Math.max(0, W - n * LANE), side = S >= 14, hx = PITCH_Y / 2;
  for (let i = 0; i < n; i++) {
    const t = fullPitch(acc, f, u1 - S - LANE / 2 - i * LANE, d, lv >= 2, lv >= 5 && i === n - 1 && n > 1);
    // Wunsch Pascal 15.12.2026: auf jedem Platz ein anderes Training, jeder zweite mit wenigen Spielern (drills.ts)
    session(acc, t, 0, PITCH_X, -hx, hx, i, 12 + lv * 2, u0 * 1.7 + f.x * 0.01 + f.y * 0.013);
    if (lv >= 3) {
      for (const u of [-GOAL_BACK, PITCH_X + GOAL_BACK]) ballFence(acc, turned(t, u, 0), -hx + 6, hx - 6, 0, 5); // hinter beiden Toren
      for (const u of [PITCH_X * 0.2, PITCH_X * 0.8]) for (const v of [-hx - 1.6, hx + 1.6]) mast(acc, t, u, v, 14 + lv);
    }
    if (lv >= 4 && i === 0 && side) { // kleine Tribüne an der Längsseite zum Funktionsgebäude
      for (let r = 0; r < 4; r++) acc.box('concrete', t, PITCH_X * 0.3, PITCH_X * 0.7, -hx - 3 - r * 0.8, -hx - 2.2 - r * 0.8, 0, 0.4 + r * 0.4);
      acc.box('roof', t, PITCH_X * 0.3 - 0.5, PITCH_X * 0.7 + 0.5, -hx - 6.2, -hx - 2, 4.2, 4.4);
      for (const u of [PITCH_X * 0.3, PITCH_X * 0.5, PITCH_X * 0.7]) acc.box('steel', t, u - 0.08, u + 0.08, -hx - 6, -hx - 5.84, 0, 4.2);
    }
  }
  if (side) { // Funktionsgebäude neben den Plätzen, Stellplätze davor, ab Stufe 5 die Trainingshalle dahinter
    const b0 = u1 - S + (S >= 22 ? 9 : 2), he = 10 + 9 + lv * 1.5;
    hall(acc, f, b0, u1 - 3, 10, he, lv >= 4 ? 2 : 1, lv >= 3 ? 'plaster' : 'house', lv >= 5, 'TRAININGSZENTRUM', e);
    acc.box('asphalt', f, b0, u1 - 3, 2, 8, 0.05, 0.08);
    for (let u = b0 + 1.6, i = 0; u < u1 - 4.5 && i < 2 + lv * 2; u += 2.6, i++) carAt(acc, f, u, 5, u * 3.3, false);
    if (lv >= 5) {
      const h0 = he + 6, h1 = Math.min(d - 4, h0 + (S >= 50 ? 62 : 24));
      trainingHall(acc, f, b0, u1 - 3, h0, h1, e);
    }
  } else { // kein Raum neben dem Platz: flaches Kabinenhaus an der Straße
    const um = (u0 + u1) / 2, hw = Math.min(W / 2 - 6, 12 + lv * 3);
    hall(acc, f, um - hw, um + hw, 1.2, 5.6, 1, lv >= 3 ? 'plaster' : 'house', false, 'TRAININGSZENTRUM', e);
    for (let i = 0; i < 2 + lv; i++) carAt(acc, f, um + hw + 2.5 + i * 2.6, 3.4, i * 3.3 + u0, false);
  }
}

/**
 * Jugendakademie und Nachwuchsleistungszentrum: ab zwei Parzellen Plätze in Stadionmaß, auf einer einzelnen Parzelle
 * ein Kleinfeld (55 × 35 m) hinter dem Schulhaus; ab Stufe 3 Internat.
 */
function youth(acc: Acc, f: Frame, u0: number, u1: number, d: number, lv: number, modern: boolean, e: Era) {
  const name = modern ? 'NACHWUCHSZENTRUM' : 'JUGENDAKADEMIE';
  const W = u1 - u0, seed = u0 * 2.3 + f.x * 0.017 + f.y * 0.011 + (modern ? 50 : 0), sc = modern ? 0.9 : 0.78;
  const wall = modern ? 'clad' : 'brick', wall2 = modern ? 'plaster' : 'house';
  if (W < LANE - 1) { // eine Parzelle: Schulhaus vorn, Kleinfeld dahinter
    const um = (u0 + u1) / 2, hw = Math.min(17.5, W / 2 - 1), t = turned(f, um, d - 58);
    pitch(acc, t, 0, 55, -hw, hw, lv >= 2, modern);
    session(acc, t, 0, 55, -hw, hw, 0, 8 + lv, seed, sc);
    hall(acc, f, u0 + 4, u1 - 4, 9, 9 + 10 + lv, lv >= 3 ? 2 : 1, wall, modern, name, e);
    if (lv >= 3) hall(acc, f, u0 + 4, u1 - 4, 9 + 10 + lv + 5, Math.min(d - 62, 9 + 10 + lv + 5 + 11), lv >= 5 ? 3 : 2, wall2, false, '', e);
    for (let u = u0 + 5; u < u1 - 6; u += 1.2) acc.box('steel', f, u, u + 0.08, 4.5, 6.3, 0, 1); // Fahrradständer
    return;
  }
  let n = Math.max(1, Math.min(2, Math.floor((W + 1) / LANE)));
  const S = Math.max(0, W - n * LANE), side = S >= 14, hx = PITCH_Y / 2;
  for (let i = 0; i < n; i++) {
    const t = fullPitch(acc, f, u1 - S - LANE / 2 - i * LANE, d, lv >= 2, modern && i === 0);
    session(acc, t, 0, PITCH_X, -hx, hx, i + 1, 9 + lv, seed, sc);
    if (lv >= 3) for (const u of [-GOAL_BACK, PITCH_X + GOAL_BACK]) ballFence(acc, turned(t, u, 0), -hx + 8, hx - 8, 0, 4);
    if (lv >= 4 || modern) for (const u of [PITCH_X * 0.25, PITCH_X * 0.75]) mast(acc, t, u, hx + 1.6, 12);
  }
  if (side) {
    const b0 = u1 - S + 3;
    hall(acc, f, b0, u1 - 2.5, 9, 9 + 10 + lv, lv >= 3 ? 2 : 1, wall, modern, name, e);
    if (lv >= 3) hall(acc, f, b0, u1 - 2.5, 9 + 10 + lv + 5, 9 + 10 + lv + 5 + 16, lv >= 5 ? 3 : 2, wall2, false, '', e);
    for (let u = b0 + 1; u < u1 - 4; u += 1.2) acc.box('steel', f, u, u + 0.08, 4.5, 6.3, 0, 1);
  } else { // Schulhaus als flacher Bau an der Straße
    const um = (u0 + u1) / 2, hw = Math.min(W / 2 - 6, 14 + lv * 2);
    hall(acc, f, um - hw, um + hw, 1.2, 5.6, 1, wall, modern, name, e);
    for (let u = um + hw + 2; u < um + hw + 8; u += 1.2) acc.box('steel', f, u, u + 0.08, 2.2, 4, 0, 1);
  }
}

/** Leistungszentrum: Glashaus mit Laufbahn und Sprintstrecke. */
function performance(acc: Acc, f: Frame, u0: number, u1: number, d: number, lv: number, e: Era) {
  hall(acc, f, u0 + 4, u1 - 4, 14, Math.min(d - 6, 14 + 16 + lv * 2), lv >= 4 ? 2 : 1, 'clad', true, 'LEISTUNGSZENTRUM', e);
  for (let i = 0; i < 3; i++) acc.box('adRed', f, u0 + 4, u1 - 4, 4 + i * 1.3, 5.2 + i * 1.3, 0.05, 0.08);
  for (let i = 0; i <= 3; i++) acc.box('mark', f, u0 + 4, u1 - 4, 3.95 + i * 1.3, 4.05 + i * 1.3, 0.08, 0.1);
}

/** Medizinische Abteilung und Reha-Zentrum: Praxisbau, Reha mit Glasanbau (Bewegungsbad), Stellplätze. */
function clinic(acc: Acc, f: Frame, u0: number, u1: number, d: number, lv: number, reha: boolean, e: Era) {
  const v1 = Math.min(d - 8, 16 + 12 + lv);
  hall(acc, f, u0 + 4, u1 - 4, 16, v1, lv >= 4 ? 2 : 1, 'plaster', false, reha ? 'REHA' : 'MEDIZIN', e);
  if (reha) { acc.box('glassClear', f, u0 + 6, u1 - 6, v1, v1 + 8, 0, 4.2); acc.box('roof', f, u0 + 5.7, u1 - 5.7, v1 - 0.2, v1 + 8.3, 4.2, 4.4); }
  acc.box('asphalt', f, u0 + 4, u1 - 4, 3, 12, 0.05, 0.08);
  for (let u = u0 + 6, i = 0; u < u1 - 6 && i < 3 + lv; u += 2.7, i++) carAt(acc, f, u, 7.5, u * 2.1 + lv, i === 0 && !reha);
  acc.box('hedge', f, u0 + 2, u0 + 2.7, 3, v1, 0, 1.2);
}

/**
 * Einrichtungen eines Grundstücks (`only` = nur dieses Gebäude zeichnen, Vorschau im Planer): jede bekommt entlang der Straße eine Breite
 * nach ihren Parzellen, der Rest bleibt Wiese. `w`/`d` = halbe Breite und Tiefe, `size` = Parzellen des Grundstücks.
 */
export function buildCampus(acc: Acc, f: Frame, w: number, d: number, size: number, sites: CampusSite[], year?: number, only?: string) {
  if (!only) acc.box('lawn', f, -w, w, 0, d, 0, 0.05);
  let u = -w + 1;
  const per = (2 * w - 2) / Math.max(size, sites.reduce((a, s) => a + s.parcels, 0));
  for (const s of sites) {
    const u1 = u + s.parcels * per, lv = Math.max(1, Math.min(5, s.level));
    // Vorschau im Planer (viewer.ts): nur das geplante Gebäude, die übrigen behalten ihren Platz
    if (only && s.key !== only) { u = u1; continue; }
    const e = eraOf(year);
    if (s.key === 'trainingCenter') training(acc, f, u, u1, d, lv, e);
    else if (s.key === 'youthAcademy') youth(acc, f, u, u1, d, lv, false, e);
    else if (s.key === 'nlz') youth(acc, f, u, u1, d, lv, true, e);
    else if (s.key === 'performanceCenter') performance(acc, f, u, u1, d, lv, e);
    else if (s.key === 'medical' || s.key === 'rehaCenter') clinic(acc, f, u, u1, d, lv, s.key === 'rehaCenter', e);
    else if (quarterBuilding(acc, f, s.key, lv, u, u1, d, year)) { /* Vereinsviertel (quarter.ts) */ }
    else {
      // Anlage des Umfelds (Parkplatz, Museum, Vereinsheim …) auf einem Grundstück: derselbe Bau wie auf dem Vorplatz, Front zur Straße
      const um = (u + u1) / 2, v0 = s.key === 'parking' ? 6 : 12;
      acc.box('pad', f, u + 2, u1 - 2, 3, Math.min(d - 4, 46), 0.05, 0.1);
      venue(acc, s.key, lv, { x: f.x + f.nx * v0 - f.ny * um, y: f.y + f.ny * v0 + f.nx * um, nx: f.nx, ny: f.ny }, year);
    }
    u = u1;
  }
  void P;
}
