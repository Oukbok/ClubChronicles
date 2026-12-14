// =============================================================================
// STADION IN 3D – KLEINTEILE, die aus Klötzen ein Stadion machen (Wunsch Pascal
// 12/2026): Geländer an jeder Rangkante, Mundlöcher (Zugänge) in den Rängen,
// Trainerbänke und Spielertunnel an der Haupttribüne, Eckfahnen. Alles nur
// Zierde: nicht anklickbar, ohne Einfluss auf Plätze oder Kosten.
// =============================================================================
import type { StadiumBlock } from '../types';
import { available } from './props';
import { BLOCK_SIDE } from '../engine/stadiumBlocks';
import { Acc, Edge, P } from './acc';
import { Dim, Frame, PITCH_X, PITCH_Y, Profile, TREAD, TUNNEL_DOOR, TUNNEL_HALF, frameOf, lengthOf, sectionsOf, tunnelMouth } from './layout';
import { framesOf } from './styleParts';

const bar = (d: number, z: number, w = 0.07): Edge[] => {
  const p: P[] = [[d - w, z], [d - w, z + w * 2], [d + w, z + w * 2], [d + w, z]];
  return p.map((a, i) => ({ a, b: p[(i + 1) % 4], m: 'steel' as const }));
};

/** Geländer und Mundlöcher eines Blocks. */
export function buildBlockDetails(acc: Acc, dim: Dim, b: StadiumBlock, prof: Profile) {
  if (!prof.tiers.length) return;
  const all = framesOf(dim, b.id), curve = BLOCK_SIDE[b.id] === 'curve';
  prof.tiers.forEach((t, i) => {
    // Geländer an der Vorderkante jedes Rangs (zwei Holme), am Unterrang auf der Mauer
    const d = i === 0 ? 0.05 : t.d0 + 0.05, z = t.z0;
    acc.sweep([...bar(d, z + 1.0), ...bar(d, z + 0.55, 0.04)], all);
    // Tunnelmund in der Mitte der Haupttribüne: Betonkörper über den unteren Reihen mit dunkler Öffnung, oben ein Geländer
    if (i === 0 && b.id === 'main_m') {
      const f = frameOf(dim, b.id, 0.5), m = tunnelMouth(t);
      acc.box('concrete', f, -TUNNEL_HALF, TUNNEL_HALF, -0.15, m.depth, 0, m.top);
      acc.box('dark', f, -2.05, 2.05, -0.19, -0.13, 0, TUNNEL_DOOR - 0.25);
      // Abdeckplatte mit Überstand und Rahmen um die Tür (Stahl), damit der Körper nicht wie ein Klotz wirkt
      acc.box('fascia', f, -TUNNEL_HALF - 0.12, TUNNEL_HALF + 0.12, -0.3, m.depth, m.top - 0.25, m.top);
      acc.box('steel', f, -2.2, 2.2, -0.21, -0.15, TUNNEL_DOOR - 0.25, TUNNEL_DOOR - 0.1);
      for (const u of [-2.2, 2.05]) acc.box('steel', f, u, u + 0.15, -0.21, -0.15, 0, TUNNEL_DOOR - 0.1);
      acc.box('steel', f, -TUNNEL_HALF, TUNNEL_HALF, -0.12, -0.04, m.top + 0.95, m.top + 1.03);
      for (const u of [-TUNNEL_HALF + 0.05, 0, TUNNEL_HALF - 0.05]) acc.box('steel', f, u - 0.03, u + 0.03, -0.12, -0.06, m.top, m.top + 1);
    }
    // Geländer am oberen Umgang
    acc.sweep(bar(t.d1 - 0.1, t.z1 + 1.0), all);
    // Mundlöcher: ab 16 Reihen ein Zugang je Abschnitt auf knapp halber Höhe (nicht in den Ecken)
    if (curve || t.rows < 16) return;
    const row = Math.floor(t.rows * 0.42), vd = t.d0 + row * TREAD, vz = t.z0 + row * t.rise, top = vz + 3 * t.rise + 1.05;
    const secs = sectionsOf(lengthOf(dim, b.id, (t.d0 + t.d1) / 2));
    secs.forEach(([t0, t1], k) => {
      if (secs.length > 2 && k % 2 === 1) return;
      const f = frameOf(dim, b.id, (t0 + t1) / 2);
      acc.box('concrete', f, -1.7, 1.7, vd, vd + 3 * TREAD, vz, top);
      // dunkle Öffnung zum Feld hin, darüber ein Geländer
      acc.box('dark', f, -1.25, 1.25, vd - 0.04, vd + 0.02, vz + 0.05, top - 0.35);
      acc.box('steel', f, -1.7, 1.7, vd - 0.04, vd + 0.04, top + 0.5, top + 0.58);
    });
  });
}

/** Trainerbänke, Spielertunnel und Eckfahnen (einmal je Stadion). */
export function buildPitchDetails(acc: Acc, dim: Dim, blocks: StadiumBlock[], primary = '#c8102e') {
  const main = blocks.find((b) => b.id === 'main_m');
  const f: Frame = frameOf(dim, 'main_m', 0.5);
  // Abstand der Vorderkante zur Seitenlinie (mit Laufbahn größer)
  const gap = Math.abs(f.y) - PITCH_Y / 2;
  const d1 = -gap + 3.6, d0 = -gap + 2;
  for (const s of [-1, 1]) {
    const u = s > 0 ? 7 : -16, w = 9;
    // fertiges Modell (6 m lang, offene Seite nach −y im Modell): Rücken zur Tribüne
    if (available.has('dugout')) { const [x, y] = [f.x - f.ny * (u + w / 2), f.y + f.ny * ((d0 + d1) / 2)]; acc.props.push({ model: 'dugout', x, y, rot: Math.PI / 2, scale: 1.4 }); continue; }
    acc.box('glassClear', f, u, u + w, d1 - 0.08, d1, 0, 1.9);
    acc.box('glassClear', f, u, u + w, d0 - 0.3, d1, 1.9, 2.0);
    acc.box('glassClear', f, u - 0.06, u, d0, d1, 0, 1.9); acc.box('glassClear', f, u + w, u + w + 0.06, d0, d1, 0, 1.9);
    acc.box('bench', f, u + 0.3, u + w - 0.3, d1 - 0.75, d1 - 0.3, 0.38, 0.48);
    acc.box('steel', f, u, u + w, d0 - 0.3, d0 - 0.22, 1.86, 1.94);
  }
  // Spielertunnel: Vordach von der Tribüne bis kurz vor die Seitenlinie
  // fertiges Modell (tunnel.glb: 4 m breit, 2,8 m hoch, 1 m lang ab z = 0, gestreckt bis kurz vor die Seitenlinie), Wände in Vereinsfarbe
  if (main?.tiers.length && available.has('tunnel')) {
    const len = gap - 1.0;
    acc.props.push({ model: 'tunnel', x: f.x + f.nx * 0.2, y: f.y + f.ny * 0.2, rot: Math.atan2(-f.nx, -f.ny), stretch: len, paint: [primary, primary] });
  } else if (main?.tiers.length) {
    acc.box('glassClear', f, -2.2, 2.2, -gap + 1.2, 0.2, 2.35, 2.45);
    for (const u of [-2.2, 2.2]) for (let d = -gap + 1.4; d < 0; d += 2.4) acc.box('steel', f, u - 0.05, u + 0.05, d - 0.05, d + 0.05, 0, 2.35);
    acc.box('dark', f, -1.9, 1.9, -0.02, 0.06, 0, 2.2);
  }
}
