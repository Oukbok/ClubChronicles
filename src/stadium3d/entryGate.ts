// =============================================================================
// STADION IN 3D – EINGANGSTOR AN DER GRUNDSTÜCKSGRENZE (Pascal 14.12.2026:
// „dieses Gate muss neu gemacht werden“). Ersetzt das Modell 'gate'.
// Aufbau: zwei Kassenhäuschen links und rechts, dazwischen je drei Drehkreuze
// und in der Mitte die freie Zufahrt. Je Epoche: 1970er Ziegel mit Stahlportal
// und Gittertoren, 1990er Putz mit Fachwerkträger, ab 2001 Vordach mit
// Schriftband, Glas und hüfthohen Drehsperren.
// =============================================================================
import { Acc, V } from './acc';
import type { Frame } from './layout';
import type { Mat } from './palette';
import { body, door, eraOf, flatRoof, lampPost, signBand, walls, win } from './clubBuildings';

const P = (f: Frame, u: number, v: number, z: number): V => [f.x + f.nx * v - f.ny * u, f.y + f.ny * v + f.nx * u, z];

/** Drehkreuz bei u: Käfig bis über Kopfhöhe (bis 2000) oder hüfthohe Sperre mit drei Armen. */
function turnstile(acc: Acc, g: Frame, u: number, full: boolean) {
  if (full) {
    for (const [a, b] of [[-0.4, -0.5], [0.4, -0.5], [-0.4, 0.5], [0.4, 0.5]]) acc.box('steel', g, u + a - 0.04, u + a + 0.04, b - 0.04, b + 0.04, 0, 2.3);
    acc.box('steel', g, u - 0.44, u + 0.44, -0.54, 0.54, 2.3, 2.38);
    acc.box('steel', g, u - 0.04, u + 0.04, -0.04, 0.04, 0, 2.3);
    for (let z = 0.3; z < 2.2; z += 0.28) for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + z; acc.beam('steel', P(g, u, 0, z), P(g, u + Math.cos(a) * 0.38, Math.sin(a) * 0.38, z), 0.03); }
    for (const s of [-1, 1]) for (let v = -0.5; v <= 0.51; v += 0.2) acc.box('steel', g, u + s * 0.42 - 0.015, u + s * 0.42 + 0.015, v - 0.015, v + 0.015, 0, 2.3);
  } else {
    acc.box('steel', g, u + 0.2, u + 0.45, -0.45, 0.45, 0, 1.0);
    acc.box('dark', g, u + 0.19, u + 0.46, -0.3, -0.1, 0.85, 0.95);
    acc.box('lamp', g, u + 0.19, u + 0.2, -0.42, -0.36, 0.88, 0.94);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; acc.beam('steel', P(g, u + 0.2, 0, 0.95), P(g, u + 0.2 - 0.55 * (0.6 + 0.4 * Math.cos(a)), 0.3 * Math.sin(a), 0.95 - 0.25 * Math.max(0, Math.cos(a))), 0.035); }
    acc.box('glassClear', g, u - 0.52, u - 0.48, -0.5, 0.5, 0.1, 1.1);
  }
}
/** Gittertor-Flügel ab Scharnier u, nach innen (+v) aufgeschwenkt. */
function gateWing(acc: Acc, g: Frame, u: number, len: number) {
  acc.box('steel', g, u - 0.05, u + 0.05, 0, len, 0, 0.08);
  acc.box('steel', g, u - 0.05, u + 0.05, 0, len, 2.0, 2.1);
  for (let v = 0; v <= len + 0.01; v += 0.22) acc.box('steel', g, u - 0.02, u + 0.02, v - 0.02, v + 0.02, 0, 2.25);
  acc.box('steel', g, u - 0.08, u + 0.08, -0.08, 0.08, 0, 2.4);
}

/** Eingangstor in der Lücke des Grenzzauns: `f` = Seitenmitte auf der Grenze, Normale nach außen; `year` wählt die Epoche. */
export function entryGate(acc: Acc, f: Frame, year?: number) {
  const e = eraOf(year);
  // Rahmen mit Front nach außen (−v zeigt zur Straße), damit die Wand-Helfer die Straßenseite als Front nehmen
  const g: Frame = { x: f.x, y: f.y, nx: -f.nx, ny: -f.ny };
  const bu0 = 6.3, bu1 = 9.9, bv0 = -1.6, bv1 = 1.9, bh = e >= 2 ? 3.1 : 2.8;
  const wall: Mat = e === 0 ? 'brick' : e === 1 ? 'plaster' : e === 2 ? 'dark' : 'bench';
  for (const s of [-1, 1]) {
    const u0 = s > 0 ? bu0 : -bu1, u1 = s > 0 ? bu1 : -bu0;
    body(acc, g, u0, u1, bv0, bv1, bh, wall);
    const ws = walls(g, u0, u1, bv0, bv1);
    // Kassenfenster zur Straße, Tür zur Zufahrt hin innen
    const [fw, fl] = ws[0];
    win(acc, fw, fl / 2, 1.0, e >= 2 ? 2.2 : 1.5, e >= 2 ? 1.5 : 1.1, e === 0 ? 'trunk' : 'steel', e === 0 ? 2 : 0, false);
    acc.box(e >= 2 ? 'steel' : 'curb', fw, fl / 2 - 0.9, fl / 2 + 0.9, -0.4, 0, 0.95, 1.02);
    const [bw, bl] = ws[2];
    door(acc, bw, bl / 2, 0.95, 2.1, e === 0 ? 'trunk' : 'steel', e >= 2);
    const [iw, il] = ws[s > 0 ? 3 : 1];
    win(acc, iw, il / 2, 1.0, 1.4, 1.0, e === 0 ? 'trunk' : 'steel', 0, false);
    if (e <= 1) {
      acc.box(e ? 'roof' : 'roofDark', g, u0 - 0.35, u1 + 0.35, bv0 - 0.45, bv1 + 0.35, bh, bh + 0.2);
      acc.box('fascia', g, u0 - 0.37, u1 + 0.37, bv0 - 0.47, bv1 + 0.37, bh - 0.08, bh + 0.05);
      if (e === 0) for (const v of [bv0, bv1]) acc.box('concrete', g, u0 - 0.06, u1 + 0.06, v - 0.06, v + 0.06, 1.95, 2.05);
    } else flatRoof(acc, g, u0, u1, bv0, bv1, bh, e === 3 ? 'adClub' : 'fascia', 0);
    // Drehkreuze zwischen Häuschen und Zufahrt
    for (let i = 0; i < 3; i++) turnstile(acc, g, s * (3.75 + i * 0.85), e <= 1);
    acc.box('steel', g, s * 3.25 - 0.05, s * 3.25 + 0.05, -0.6, 0.6, 0, e <= 1 ? 2.4 : 1.1);
    lampPost(acc, g, s * 11.5, 2.5, e);
  }
  if (e === 0) {
    // Stahlportal mit Schriftband über der Zufahrt, Gittertore nach innen geöffnet
    for (const s of [-1, 1]) { acc.box('brick', g, s * 6.3 - 0.45, s * 6.3 + 0.45, -0.45, 0.45, 0, 5.2); acc.box('concrete', g, s * 6.3 - 0.55, s * 6.3 + 0.55, -0.55, 0.55, 5.2, 5.4); gateWing(acc, g, s * 3.2, 2.9); }
    acc.box('steel', g, -6.1, 6.1, -0.12, 0.12, 4.35, 4.5);
    const [fw] = walls(g, -5.9, 5.9, -0.15, 0.15)[0], [bw] = walls(g, -5.9, 5.9, -0.15, 0.15)[2];
    signBand(acc, fw, 0.3, 11.5, 4.5, 5.15, 0.1, false, 'STADION'); signBand(acc, bw, 0.3, 11.5, 4.5, 5.15, 0.1, false, 'STADION');
    for (const s of [-1, 1]) acc.box('lamp', g, s * 6.3 - 0.18, s * 6.3 + 0.18, -0.18, 0.18, 5.4, 5.75);
  } else if (e === 1) {
    // Fachwerkträger auf zwei Gitterstützen, Schriftband darunter
    for (const s of [-1, 1]) for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) acc.box('steel', g, s * 5.6 + a - 0.06, s * 5.6 + a + 0.06, b - 0.06, b + 0.06, 0, 6.2);
    for (const z of [5.4, 6.2]) for (const b of [-0.3, 0.3]) acc.box('steel', g, -5.9, 5.9, b - 0.06, b + 0.06, z - 0.06, z + 0.06);
    for (let u = -5.6; u < 5.5; u += 0.8) for (const b of [-0.3, 0.3]) acc.beam('steel', P(g, u, b, 5.4), P(g, u + 0.8, b, 6.2), 0.035);
    const [fw] = walls(g, -5.2, 5.2, -0.36, 0.36)[0], [bw] = walls(g, -5.2, 5.2, -0.36, 0.36)[2];
    signBand(acc, fw, 0, 10.4, 4.5, 5.25, 0.08, true, 'STADION'); signBand(acc, bw, 0, 10.4, 4.5, 5.25, 0.08, false, 'STADION');
    for (const s of [-1, 1]) gateWing(acc, g, s * 3.2, 2.9);
  } else {
    // Vordach über alles auf schlanken Stützen, Schriftband an der Stirn, Lichtleisten
    const z = 4.8, v0 = -3.4, v1 = 3.0;
    acc.box('roof', g, -10.8, 10.8, v0, v1, z, z + 0.3);
    acc.box(e === 3 ? 'adClub' : 'fascia', g, -10.9, 10.9, v0 - 0.08, v1 + 0.08, z - 0.12, z + 0.05);
    for (const u of [-10.5, -6.1, 6.1, 10.5]) for (const v of [v0 + 0.4, v1 - 0.4]) acc.box('steel', g, u - 0.1, u + 0.1, v - 0.1, v + 0.1, 0, z);
    for (const u of [-6.5, 0, 6.5]) acc.box('lamp', g, u - 2.5, u + 2.5, -0.1, 0.1, z - 0.04, z);
    const [fw] = walls(g, -10.9, 10.9, v0 - 0.08, v1 + 0.08)[0], [bw] = walls(g, -10.9, 10.9, v0 - 0.08, v1 + 0.08)[2];
    signBand(acc, fw, 4.5, 17.3, z + 0.3, z + 1.15, 0.12, true, 'STADION'); signBand(acc, bw, 4.5, 17.3, z + 0.3, z + 1.15, 0.12, false, 'STADION');
    // Glaswände zwischen den Sperren als Leitung
    for (const s of [-1, 1]) acc.box('glassClear', g, s * 6.25 - 0.03, s * 6.25 + 0.03, -1.6, 1.9, 0.1, 1.1);
  }
}
