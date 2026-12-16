// =============================================================================
// STADION IN 3D – STILE. Fassade und Dach eines Blocks je Stillinie (A Backstein
// & Giebel, B Sichtbeton, C Stahl, D Geschwungene Schale, E Glaskasten) und
// Epoche (0–4). Welche Linien es gibt und wie sie heißen: engine/stadiumStyles.ts.
// Die Ränge selbst sind in allen Stilen gleich (build.ts) – der Stil ist rein
// optisch. Übertragen aus den Blender-Skizzen des Probelaufs (stadium2.py).
// =============================================================================
import type { BlockId, StadiumBlock } from '../types';
import { BLOCK_SIDE } from '../engine/stadiumBlocks';
import { Acc, Edge, P } from './acc';
import { Dim, Frame, Profile, TREAD, frameOf, lengthOf, pointAt } from './layout';
import type { Mat } from './palette';

type Roof = 'flat' | 'gable' | 'truss' | 'pylon' | 'mast' | 'ring' | 'wave' | 'fold' | 'barrel' | 'cantilever' | 'tent' | 'vault' | 'goalpost' | 'arch' | 'grid';
type Facade = 'plain' | 'brick' | 'brickarch' | 'fins' | 'vcol' | 'clad' | 'glass' | 'lamella' | 'media' | 'diagrid' | 'bank' | 'shell' | 'arcade' | 'timber' | 'postmodern' | 'towers';
export interface StyleSpec { roof: Roof; facade: Facade; roofMat?: Mat; /** Material des Dachtragwerks (sonst je Dachart). */ frame?: Mat; /** Höhe der Welle (m). */ amp?: number; /** Material von Rippen, Verkleidung, Lamellen. */ skin?: Mat; spokes?: boolean;
  /** Kurzform „C0“, aus der der Stil stammt (hifi/types.ts baut danach den neuen Typ). */ key?: string }

const S = (roof: Roof, facade: Facade, o: Partial<StyleSpec> = {}): StyleSpec => ({ roof, facade, ...o });
export const STYLE_SPECS: Record<string, StyleSpec[]> = {
  A: [S('gable', 'brick', { roofMat: 'roofDark' }), S('grid', 'brickarch', { frame: 'shell' }), S('truss', 'brickarch', { roofMat: 'roofDark' }), S('ring', 'brickarch', { roofMat: 'roofDark' }), S('ring', 'timber', { roofMat: 'roofGreen', spokes: true })],
  B: [S('cantilever', 'plain', { roofMat: 'concrete' }), S('truss', 'fins', { roofMat: 'concrete' }), S('wave', 'lamella', { amp: 3 }), S('ring', 'fins', { skin: 'shell' }), S('wave', 'vcol', { roofMat: 'roofGreen', amp: 4 })],
  C: [S('truss', 'clad', { skin: 'cladClub', frame: 'steel' }), S('pylon', 'clad', { skin: 'cladClub' }), S('mast', 'glass'), S('ring', 'glass', { roofMat: 'membrane', spokes: true }), S('fold', 'diagrid', { roofMat: 'membrane' })],
  D: [S('gable', 'bank', { roofMat: 'tile' }), S('arch', 'postmodern', { frame: 'shell' }), S('ring', 'shell', { roofMat: 'membrane' }), S('ring', 'shell', { roofMat: 'membrane', spokes: true }), S('wave', 'shell', { roofMat: 'membrane', amp: 6 })],
  E: [S('barrel', 'clad', { skin: 'cladClub' }), S('grid', 'towers', { frame: 'steel' }), S('arch', 'glass', { frame: 'shell' }), S('ring', 'lamella'), S('ring', 'media', { roofMat: 'solar' })],
};
// Linien F bis H (ab 2022, Wahl Pascal 15.12.2026); davor die Ausprägung der verwandten Linie
STYLE_SPECS.F = [...STYLE_SPECS.A.slice(0, 3), S('wave', 'timber', { roofMat: 'roofGreen', amp: 3 }), S('wave', 'timber', { roofMat: 'solar', amp: 5 })];
STYLE_SPECS.G = [...STYLE_SPECS.C.slice(0, 3), S('fold', 'diagrid', { roofMat: 'membrane' }), S('fold', 'media', { roofMat: 'membrane' })];
STYLE_SPECS.H = [...STYLE_SPECS.E.slice(0, 3), S('grid', 'glass', { frame: 'shell' }), S('fold', 'glass', { roofMat: 'solar' })];
/**
 * Vorschläge für die Siebziger (Auftrag Pascal 14.12.2026: zehn Stadien je Epoche, er wählt fünf). Noch nicht im Spiel wählbar,
 * nur über die Kurzform „X0“ … „X9“ auf der Testseite (`showSeventies`). Namen dazu in `tests/stadium3d-page.ts`.
 */
export const PROPOSALS_70: StyleSpec[] = [
  S('cantilever', 'plain', { roofMat: 'concrete' }), S('gable', 'brick', { roofMat: 'roofDark' }), S('cantilever', 'fins', { roofMat: 'concrete' }),
  S('truss', 'clad', { skin: 'cladClub', frame: 'steel' }), S('gable', 'bank', { roofMat: 'tile' }), S('tent', 'plain', { roofMat: 'membrane' }),
  S('flat', 'clad', { skin: 'plaster', roofMat: 'roofDark' }), S('gable', 'timber', { roofMat: 'tile' }), S('barrel', 'clad', { skin: 'cladClub' }), S('vault', 'arcade', { roofMat: 'shell' }),
];
/** Vorschläge für die Epoche ab 1988 (Kurzform „Y0“ … „Y9“, Testseite `showProposal('Y', …)`). */
export const PROPOSALS_88: StyleSpec[] = [
  S('pylon', 'clad', { skin: 'cladClub' }), S('truss', 'brick', { roofMat: 'roofDark' }), S('truss', 'fins', { roofMat: 'concrete' }), S('cantilever', 'bank', { roofMat: 'concrete' }),
  S('goalpost', 'brick', { frame: 'shell' }), S('arch', 'postmodern', { frame: 'shell' }), S('grid', 'brickarch', { frame: 'shell' }), S('vault', 'fins', { roofMat: 'membrane' }),
  S('grid', 'towers', { frame: 'steel' }), S('truss', 'clad', { skin: 'cladClub' }),
];
/** Vorschläge für die Epoche ab 2003 (Kurzform „Z0“ … „Z9“, Testseite `showProposal('Z', …)`). */
export const PROPOSALS_03: StyleSpec[] = [
  S('truss', 'brickarch', { roofMat: 'roofDark' }), S('truss', 'fins'), S('mast', 'glass'), S('ring', 'shell', { roofMat: 'membrane' }), S('truss', 'glass'),
  S('arch', 'glass', { frame: 'shell' }), S('pylon', 'diagrid'), S('wave', 'lamella', { amp: 3 }), S('goalpost', 'clad', { skin: 'cladClub', frame: 'shell' }), S('vault', 'vcol', { roofMat: 'membrane' }),
];
/** Vorschläge für die Epoche ab 2022 (Kurzform „W0“ … „W9“, Testseite `showProposal('W', …)`). */
export const PROPOSALS_22: StyleSpec[] = [
  S('ring', 'brickarch', { roofMat: 'roofDark' }), S('ring', 'fins', { skin: 'shell' }), S('ring', 'glass', { roofMat: 'membrane', spokes: true }), S('ring', 'shell', { roofMat: 'membrane', spokes: true }), S('ring', 'lamella'),
  S('wave', 'timber', { roofMat: 'roofGreen', amp: 3 }), S('ring', 'media', { roofMat: 'solar' }), S('fold', 'diagrid', { roofMat: 'membrane' }), S('vault', 'timber', { roofMat: 'solar' }), S('grid', 'glass', { frame: 'shell' }),
];
/** Vorschläge für die Epoche ab 2030 (Kurzform „V0“ … „V9“, Testseite `showProposal('V', …)`). */
export const PROPOSALS_30: StyleSpec[] = [
  S('wave', 'brickarch', { roofMat: 'roofGreen', amp: 3 }), S('wave', 'vcol', { roofMat: 'roofGreen', amp: 4 }), S('fold', 'diagrid', { roofMat: 'membrane' }), S('wave', 'shell', { roofMat: 'membrane', amp: 6 }), S('ring', 'media', { roofMat: 'solar' }),
  S('wave', 'timber', { roofMat: 'solar', amp: 5 }), S('fold', 'media', { roofMat: 'membrane' }), S('ring', 'timber', { roofMat: 'roofGreen', spokes: true }), S('vault', 'diagrid', { roofMat: 'membrane' }), S('fold', 'glass', { roofMat: 'solar' }),
];
/** Stil aus der Kurzform „C3“; unbekannt = neutraler Sichtbeton. */
const specRaw = (key?: string): StyleSpec => (key?.[0] === 'X' ? PROPOSALS_70[Number(key[1])] : key?.[0] === 'Y' ? PROPOSALS_88[Number(key[1])] : key?.[0] === 'Z' ? PROPOSALS_03[Number(key[1])] : key?.[0] === 'W' ? PROPOSALS_22[Number(key[1])] : key?.[0] === 'V' ? PROPOSALS_30[Number(key[1])] : undefined) ?? STYLE_SPECS[key?.[0] ?? 'B']?.[Number(key?.[1] ?? 0)] ?? STYLE_SPECS.B[0];
export const specOf = (key?: string): StyleSpec => ({ ...specRaw(key), key });

/** Rahmen eines Blocks zwischen t0 und t1: gerade Blöcke zwei, Ecken in Bogenstücken. */
export function framesOf(dim: Dim, id: BlockId, t0 = 0, t1 = 1): Frame[] {
  const n = BLOCK_SIDE[id] === 'curve' ? Math.max(2, Math.ceil(12 * (t1 - t0))) : 1;
  return Array.from({ length: n + 1 }, (_, i) => frameOf(dim, id, t0 + ((t1 - t0) * i) / n));
}
const rect = (d0: number, z0: number, d1: number, z1: number): P[] => [[d0, z0], [d1, z0], [d1, z1], [d0, z1]];
const loop = (p: P[], m: Mat): Edge[] => p.map((a, i) => ({ a, b: p[(i + 1) % p.length], m }));
/** Höhenversatz einer Welle an der Stelle eines Rahmens: über den Geraden hoch, hinter den Toren tief – rundum stetig. */
const wave = (amp: number, f: Frame) => -amp * Math.cos(2 * Math.atan2(f.y, f.x)) * 0.5 + amp * 0.5;

/** Verbindet Querschnitte an n+1 Stellen zu einer Haut (für Wellen und Faltdächer, deren Schnitt sich ändert). */
function loft(acc: Acc, m: Mat, dim: Dim, id: BlockId, n: number, prof: (f: Frame, i: number) => P[], closed = true) {
  let prev: [number, number, number][] | null = null;
  for (let i = 0; i <= n; i++) {
    const f = frameOf(dim, id, i / n);
    const cur = prof(f, i).map((p) => pointAt(f, p[0], p[1]));
    if (prev) for (let k = 0; k < cur.length - (closed ? 0 : 1); k++) { const j = (k + 1) % cur.length; acc.quad(m, prev[k], prev[j], cur[j], cur[k]); }
    prev = cur;
  }
}

// ----------------------------------------------------------------------------- Fassade
export function buildFacade(acc: Acc, dim: Dim, b: StadiumBlock, prof: Profile, st: StyleSpec) {
  const all = framesOf(dim, b.id), db = prof.depth, zb = prof.height, L = lengthOf(dim, b.id, db);
  const sw = (m: Mat, p: P[], t0 = 0, t1 = 1) => acc.sweep(loop(p, m), t0 === 0 && t1 === 1 ? all : framesOf(dim, b.id, t0, t1), { poly: p, m });
  const at = (t: number, d: number, z: number) => pointAt(frameOf(dim, b.id, t), d, z);
  const every = (step: number, fn: (t: number, k: number, n: number) => void, ends = true) => { const n = Math.max(1, Math.round(L / step)); for (let k = 0; k < n + (ends ? 1 : 0); k++) fn(ends ? k / n : (k + 0.5) / n, k, n); };
  const skin = st.skin;
  switch (st.facade) {
    case 'brick':
      sw('brick', rect(db, 0, db + 0.5, zb + 1.1));
      sw('glass', rect(db + 0.45, zb * 0.5, db + 0.58, Math.min(zb * 0.5 + 1.6, zb)), 0.04, 0.96);
      sw('shell', rect(db - 0.15, zb + 0.7, db + 0.65, zb + 1.2));
      break;
    case 'brickarch': {
      const h1 = zb * 0.55;
      sw('brick', rect(db, 0, db + 0.6, h1));
      sw('shell', rect(db - 0.1, h1, db + 0.8, h1 + 0.5));
      sw('glass', rect(db, h1 + 0.5, db + 0.3, zb + 1.1));
      every(6, (t, k, n) => { const w = 1.6 / L; sw('dark', rect(db + 0.55, 0, db + 0.66, Math.min(6, h1 * 0.7)), Math.max(0, t - w), Math.min(1, t + w)); if (k === n - 1) return; }, false);
      every(6, (t) => acc.beam('brick', at(t, db + 0.5, 0), at(t, db + 0.5, zb + 1.1), 0.9));
      break;
    }
    case 'fins': {
      const m = skin ?? 'concrete';
      sw('dark', rect(db, 0, db + 0.4, zb + 1.1));
      every(m === 'shell' ? 2.2 : 3.2, (t) => acc.beam(m, at(t, db + (m === 'shell' ? 2.2 : 3.2), 0), at(t, db + 0.3, zb + 1.1), m === 'shell' ? 0.35 : 0.6));
      sw(m, rect(db - 0.2, zb + 0.3, db + 0.6, zb + 1.2));
      break;
    }
    case 'vcol':
      sw('dark', rect(db, 0, db + 0.4, zb + 1.1));
      sw('glass', rect(db + 0.4, 0, db + 0.55, zb * 0.3));
      every(9, (t, k, n) => { for (const t2 of [t - 0.5 / n, t + 0.5 / n]) acc.beam('shell', at(t, db + 3.5, 0.5), at(Math.min(1, Math.max(0, t2)), db + 0.4, zb - 1.2), 1.1); }, false);
      sw('shell', rect(db - 0.2, zb - 1.3, db + 0.9, zb + 1.2));
      break;
    case 'clad':
      sw('wall', rect(db, 0, db + 0.4, zb * 0.35));
      sw(skin ?? 'clad', rect(db, zb * 0.35, db + 0.6, zb + 1.1));
      every(6, (t) => acc.beam('steel', at(t, db + 0.65, 0), at(t, db + 0.65, zb + 1.1), 0.25));
      break;
    case 'glass':
      sw('concrete', rect(db, 0, db + 0.6, Math.min(4.5, zb * 0.4)));
      sw('glass', rect(db, Math.min(4.5, zb * 0.4), db + 0.45, zb + 1.1));
      every(4.5, (t) => acc.beam('steel', at(t, db + 0.5, Math.min(4.5, zb * 0.4)), at(t, db + 0.5, zb + 1.1), 0.16));
      sw('steel', rect(db - 0.1, zb + 0.9, db + 0.6, zb + 1.2));
      break;
    case 'lamella':
      sw('dark', rect(db, 0, db + 0.3, zb + 1.1));
      every(1.5, (t) => acc.beam('shell', at(t, db + 1.3, 0.4), at(t, db + 1.3, zb + 1.4), 0.3));
      sw('shell', rect(db + 0.9, zb + 1.2, db + 1.7, zb + 1.6));
      break;
    case 'media': {
      sw('dark', rect(db, 0, db + 0.5, zb + 1.1));
      const n = Math.max(2, Math.round(zb / 4.5));
      for (let k = 1; k <= n; k++) { const z = (zb * k) / (n + 0.4); sw(k % 2 ? 'adLed' : 'adLedB', rect(db + 0.5, z - 0.35, db + 0.62, z + 0.35)); }
      break;
    }
    case 'diagrid':
      sw('glass', rect(db, 0, db + 0.3, zb + 1.1));
      every(7, (t, k, n) => { if (k === n) return; acc.beam('shell', at(t, db + 0.5, 0), at((k + 1) / n, db + 0.5, zb + 1.1), 0.4); acc.beam('shell', at((k + 1) / n, db + 0.5, 0), at(t, db + 0.5, zb + 1.1), 0.4); });
      sw('shell', rect(db - 0.1, zb + 0.7, db + 0.8, zb + 1.2));
      sw('shell', rect(db, 0, db + 0.8, 0.6));
      break;
    case 'arcade': {
      // Bogengänge in zwei Geschossen: verputzte Wand, Gesimse, Öffnungen nach oben schmaler (Bogen in drei Stufen)
      const m = skin ?? 'plaster', h1 = Math.min(zb * 0.5, 6), w = 1.25 / L;
      sw(m, rect(db, 0, db + 0.7, zb + 1.1));
      sw('shell', rect(db - 0.1, h1 - 0.2, db + 0.95, h1 + 0.25)); sw('shell', rect(db - 0.1, zb + 0.8, db + 0.95, zb + 1.3));
      every(4.6, (t) => { for (const [z0, z1] of [[0, h1 - 0.5], [h1 + 0.5, zb + 0.4]]) {
        if (z1 - z0 < 2.2) continue;
        // Bogen: Halbkreis in sechs Stufen über dem geraden Teil; die Öffnung liegt im Schatten (kein Schwarz)
        const r = 1.25, zs = z1 - r;
        sw('soffit', rect(db + 0.66, z0, db + 0.76, zs), Math.max(0, t - w), Math.min(1, t + w));
        for (let q = 0; q < 6; q++) { const k = Math.sqrt(1 - ((q + 0.5) / 6) ** 2); sw('soffit', rect(db + 0.66, zs + (r * q) / 6, db + 0.76, zs + (r * (q + 1)) / 6), Math.max(0, t - w * k), Math.min(1, t + w * k)); }
      } }, false);
      break;
    }
    case 'postmodern': {
      // Postmoderne: heller Putz, farbiges Sockelband, in jedem zweiten Feld ein gestufter Giebel über der Mauerkrone, quadratische Fenster
      const w = 3.4 / L;
      sw('plaster', rect(db, 0, db + 0.6, zb + 1.1)); sw(skin ?? 'cladClub', rect(db + 0.6, 0, db + 0.72, Math.min(3, zb * 0.3)));
      sw('shell', rect(db - 0.1, zb + 0.9, db + 0.8, zb + 1.3));
      every(11, (t, k) => {
        if (k % 2 === 0) for (let q = 0; q < 5; q++) sw(q === 4 ? 'shell' : 'plaster', rect(db, zb + 1.3 + q * 0.7, db + 0.6, zb + 2 + q * 0.7), Math.max(0, t - w * (1 - q / 5)), Math.min(1, t + w * (1 - q / 5)));
        for (const z of zb > 9 ? [zb * 0.45, zb * 0.75] : [zb * 0.6]) for (const o of [-1.9, 0, 1.9]) sw('glass', rect(db + 0.6, z, db + 0.68, z + 1.3), Math.max(0, t + (o - 0.65) / L), Math.min(1, t + (o + 0.65) / L));
      }, false);
      break;
    }
    case 'towers': {
      // Betonwand mit umlaufenden Bändern, am Anfang jedes Blocks ein achteckiger Treppenturm mit Rampenbändern
      sw('concrete', rect(db, 0, db + 0.5, zb + 1.1));
      for (let z = 3.2; z < zb; z += 3.2) sw('shell', rect(db + 0.5, z, db + 0.75, z + 0.5));
      if (BLOCK_SIDE[b.id] !== 'curve') {
        const f = frameOf(dim, b.id, 0), p = pointAt(f, db + 2.4, 0), r = 2.2, top = zb + 3, q = Math.SQRT1_2;
        for (const [nx, ny] of [[f.nx, f.ny], [(f.nx - f.ny) * q, (f.nx + f.ny) * q]]) {
          const g: Frame = { x: p[0], y: p[1], nx, ny };
          acc.box('concrete', g, -r, r, -r, r, 0, top);
          for (let z = 4.8; z < top - 0.5; z += 4.8) acc.box('shell', g, -r - 0.12, r + 0.12, -r - 0.12, r + 0.12, z, z + 0.4);
        }
      }
      break;
    }
    case 'timber':
      // Holztribüne: Bretterwand auf gemauertem Sockel, weiße Leisten und Traufbrett
      sw('brick', rect(db - 0.05, 0, db + 0.45, 0.7)); sw('bench', rect(db, 0.7, db + 0.35, zb + 1.1));
      every(3, (t) => acc.beam('shell', at(t, db + 0.4, 0.7), at(t, db + 0.4, zb + 1.1), 0.18));
      sw('shell', rect(db - 0.1, zb + 0.8, db + 0.55, zb + 1.2));
      break;
    case 'bank': {
      // Erdwall: Rasenböschung hinter der Tribüne, oben eine niedrige Mauer
      // (höchstens 11 m hoch – darüber steht eine Betonwand)
      const hb = Math.min(zb, 11);
      sw('bank', [[db, 0], [db + hb * 1.7 + 1, 0], [db + 0.8, hb], [db, hb]]);
      sw('concrete', rect(db - 0.2, hb, db + 0.4, zb + 1.1));
      break;
    }
    case 'shell': {
      // Runde Hülle: bauchiger Schnitt vom Boden bis unter das Dach
      const top = zb + (b.roof !== 'none' ? 5.2 : 1.1), bulge = Math.min(7, 2 + top * 0.18);
      const amp = st.amp ?? 0;
      loft(acc, 'shell', dim, b.id, Math.max(all.length - 1, Math.round(L / 8)), (f) => {
        const h = top + (b.roof !== 'none' ? wave(amp, f) : 0);
        return [0, 0.2, 0.45, 0.7, 0.9, 1].map((u) => [db + 0.3 + bulge * Math.sin(Math.PI * Math.min(1, u * 1.08)) * (1 - u * 0.25), h * u] as P).concat([[db, h], [db, 0]]);
      });
      break;
    }
    default: {
      // Schlichter Beton: Pfeiler im Raster, Sockelband und Mauerkrone
      every(8, (t) => acc.beam('wall', at(t, db + 0.15, 0), at(t, db + 0.15, zb), 0.7));
      const bh = Math.min(3, zb * 0.4);
      acc.sweep([{ a: [db + 0.3, 0], b: [db + 0.3, bh], m: 'soffit' }, { a: [db + 0.3, bh], b: [db, bh], m: 'soffit' }], all);
      sw('wall', rect(db - 0.2, zb, db + 0.45, zb + 1.1));
    }
  }
}

// ----------------------------------------------------------------------------- Dach
/**
 * Innenkante eines vollen Dachs (Abstand von der Vorderkante, Höhe der Unterseite): Sattel- und Tonnendächer stehen auf
 * Stützen in der Tribüne und enden früher als die frei tragenden Dächer. Daran hängt der Videoring am Dach (equipment.ts).
 */
export function roofEdge(prof: Profile, st: StyleSpec): { d: number; z: number } {
  const top = prof.tiers[prof.tiers.length - 1], dB = prof.depth + 0.8, zB = prof.height + 5.2;
  if (st.roof === 'gable' || st.roof === 'barrel') return { d: Math.max(1.5, (top?.d0 ?? 0) * 0.25) - 0.6, z: zB - 0.45 };
  return { d: -2.5, z: zB + (dB + 2.5) * 0.06 };
}
export function buildRoof(acc: Acc, dim: Dim, b: StadiumBlock, prof: Profile, st: StyleSpec, run: BlockId[] = [b.id]) {
  const top = prof.tiers[prof.tiers.length - 1];
  const full = b.roof === 'full';
  const all = framesOf(dim, b.id);
  const m: Mat = st.roofMat ?? 'roof';
  const dB = prof.depth + 0.8, zB = prof.height + 5.2;
  const dF = full ? -2.5 : top.d0 + (prof.depth - top.d0) * 0.45;
  const Lm = lengthOf(dim, b.id, (dF + dB) / 2);
  const at = (t: number, d: number, z: number) => pointAt(frameOf(dim, b.id, t), d, z);
  // Höhe der Tribüne an der Stelle d (für vordere Pfosten)
  const standZ = (d: number) => { let z = 0; for (const t of prof.tiers) if (d >= t.d0) z = t.z0 + Math.min(t.rows, Math.floor((d - t.d0) / TREAD)) * t.rise; return z; };
  const bays = (step: number, fn: (t: number, k: number, n: number) => void) => { const n = Math.max(1, Math.round(Lm / step)); for (let k = 0; k <= n; k++) fn(k / n, k, n); };
  const slab = (p: P[]) => acc.sweep(loop(p, m), all, { poly: p, m });
  const backPost = (t: number, z = zB) => acc.beam('steel', at(t, prof.depth - 0.3, prof.height), at(t, prof.depth - 0.3, z), 0.5);

  if (st.roof === 'gable') {
    // Satteldach auf Stützen: First in der Mitte, Traufen gleich hoch, vorn Pfosten in der Tribüne
    const f0 = full ? Math.max(1.5, top.d0 * 0.25) : dF, dM = (f0 + dB) / 2, zR = zB + Math.min(4, (dB - f0) * 0.22);
    acc.sweep([{ a: [f0 - 0.6, zB - 0.15], b: [dM, zR], m }, { a: [dM, zR], b: [dB + 0.6, zB - 0.15], m }, { a: [f0 - 0.6, zB - 0.45], b: [f0 - 0.6, zB - 0.15], m: 'shell' }, { a: [dB + 0.6, zB - 0.15], b: [dB + 0.6, zB - 0.45], m: 'shell' }], all,
      { poly: [[f0 - 0.6, zB - 0.45], [dB + 0.6, zB - 0.45], [dB + 0.6, zB - 0.15], [dM, zR], [f0 - 0.6, zB - 0.15]], m: 'shell' });
    bays(8, (t) => { backPost(t, zB - 0.3); acc.beam('steel', at(t, f0 + 0.4, standZ(f0 + 0.4)), at(t, f0 + 0.4, zB - 0.3), 0.3); acc.beam('steel', at(t, f0, zB - 0.4), at(t, dB, zB - 0.4), 0.3); });
    return;
  }
  if (st.roof === 'barrel') {
    // Tonnendach aus Blech auf Stützen: Bogen von der Traufe vorn zur Traufe hinten
    const f0 = full ? Math.max(1.5, top.d0 * 0.25) : dF, rise = Math.min(4.5, (dB - f0) * 0.2), n = 8;
    const arc = (o: number): P[] => Array.from({ length: n + 1 }, (_, i) => [f0 - 0.6 + ((dB - f0 + 1.2) * i) / n, zB - 0.2 + o + rise * Math.sin((Math.PI * i) / n)] as P);
    const poly = [...arc(0), ...arc(0.25).reverse()];
    acc.sweep(loop(poly, m), all, { poly, m });
    bays(8, (t) => { backPost(t, zB - 0.3); acc.beam('steel', at(t, f0 + 0.4, standZ(f0 + 0.4)), at(t, f0 + 0.4, zB - 0.3), 0.3); acc.beam('steel', at(t, f0, zB - 0.35), at(t, dB, zB - 0.35), 0.3); });
    return;
  }
  if (st.roof === 'goalpost' || st.roof === 'arch' || st.roof === 'grid') {
    const fm: Mat = st.frame ?? 'steel', zF = zB + (dB - dF) * 0.06, dm = (dF + dB) / 2;
    slab([[dF, zF], [dB, zB], [dB, zB + 0.4], [dF, zF + 0.28]]);
    const zAt = (d: number) => zB + ((zF - zB) * (dB - d)) / (dB - dF) + 0.4;
    // Tragwerk über alle zusammenhängenden Blöcke der Seite: nur der erste Block zeichnet es, s läuft von 0 bis 1 über die ganze Reihe
    let ids = run.includes(b.id) ? run : [b.id];
    if (BLOCK_SIDE[b.id] === 'curve') ids = [b.id];
    const end = (id: BlockId, t: number) => pointAt(frameOf(dim, id, t), dm, 0), gap = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (ids.length > 1 && gap(end(ids[0], 1), end(ids[1], 0)) > gap(end(ids[0], 0), end(ids[1], 1))) ids = [...ids].reverse();
    const first = ids[0] === b.id, Ls = ids.reduce((a, id) => a + lengthOf(dim, id, dm), 0);
    const at = (s: number, d: number, z: number) => { const x = Math.min(ids.length - 1e-6, Math.max(0, s * ids.length)), j = Math.floor(x); return pointAt(frameOf(dim, ids[j], x - j), d, z); };
    if (st.roof === 'goalpost') {
      // Ein großer Fachwerkträger über die ganze Länge trägt die Vorderkante, er steht auf zwei Pfeilern an den Enden
      const d = dF + 1.6, n = first ? Math.max(4, Math.round(Ls / 6)) : 0, h = Math.min(8, 4 + Ls * 0.03), z0 = zAt(d);
      for (let k = 0; k < n; k++) { const a = k / n, c = (k + 1) / n; acc.beam(fm, at(a, d, z0), at(c, d, z0), 0.6); acc.beam(fm, at(a, d, z0 + h), at(c, d, z0 + h), 0.6); acc.beam(fm, at(k % 2 ? a : c, d, z0), at(k % 2 ? c : a, d, z0 + h), 0.32); }
      for (let k = 0; first && k <= n; k++) acc.beam(fm, at(k / n, d, z0), at(k / n, d, z0 + h), 0.32);
      if (first) for (const t of [0, 1]) acc.beam(fm, at(t, d, 0), at(t, d, z0 + h), 1.1);
      bays(9, (t) => { backPost(t); acc.beam('steel', pointAt(frameOf(dim, b.id, t), dB, zB + 0.4), pointAt(frameOf(dim, b.id, t), d, z0), 0.4); });
    } else if (st.roof === 'arch') {
      // Ein Stahlbogen spannt über die Tribüne, das Dach hängt an Seilen
      const n = first ? Math.max(8, Math.round(Ls / 7)) : 0, h = Math.min(30, 8 + Ls * 0.13), zA = (t: number) => zAt(dm) - 1.5 + h * 4 * t * (1 - t);
      for (let k = 0; k < n; k++) acc.beam(fm, at(k / n, dm, zA(k / n)), at((k + 1) / n, dm, zA((k + 1) / n)), 1);
      for (let k = 1; k < n; k++) for (const d of [dF + 1.5, dB - 1]) acc.beam('steel', at(k / n, dm, zA(k / n)), at(k / n, d, zAt(d)), 0.12);
      bays(9, (t) => { backPost(t); if (!full) acc.beam('steel', pointAt(frameOf(dim, b.id, t), dF + 1, standZ(dF + 1)), pointAt(frameOf(dim, b.id, t), dF + 1, zF), 0.35); });
    } else {
      const at = (t: number, d: number, z: number) => pointAt(frameOf(dim, b.id, t), d, z);
      // Trägerrost über dem Dach: Längs- und Querträger im Raster, hinten auf Stützen
      const hk = fm === 'shell' ? 1.3 : 2.2, wd = fm === 'shell' ? 0.3 : 0.65, ds = [dF + 0.8, dm, dB - 0.6];
      for (const d of ds) { const n = Math.max(2, Math.round(Lm / 6)); for (let k = 0; k < n; k++) acc.beam(fm, at(k / n, d, zAt(d) + hk), at((k + 1) / n, d, zAt(d) + hk), wd); }
      bays(fm === 'shell' ? 5 : 9, (t) => { backPost(t); acc.beam(fm, at(t, ds[0], zAt(ds[0]) + hk), at(t, ds[2], zAt(ds[2]) + hk), wd); for (const d of ds) acc.beam(fm, at(t, d, zAt(d) - 0.2), at(t, d, zAt(d) + hk), wd * 0.7); if (!full) acc.beam('steel', at(t, dF + 1, standZ(dF + 1)), at(t, dF + 1, zF), 0.35); });
    }
    return;
  }
  if (st.roof === 'cantilever') {
    // Auskragendes Betondach ohne Stützen im Blick: dicke Platte, die nach vorn dünner wird, Rippen, schräge Rückstützen
    const zF = zB + (dB - dF) * 0.1;
    slab([[dF, zF], [dB + 1, zB - 0.9], [dB + 1, zB + 0.5], [dF, zF + 0.22]]);
    bays(7, (t) => {
      acc.beam('concrete', at(t, prof.depth + 0.3, prof.height - 0.5), at(t, dB + 0.4, zB - 0.6), 1);
      acc.beam('concrete', at(t, dB + 0.6, zB - 1.2), at(t, dF + 1.2, zF - 0.25), 0.55);
      acc.beam('concrete', at(t, prof.depth + 3.4, 0), at(t, dB + 0.6, zB - 0.4), 0.8);
    });
    return;
  }
  if (st.roof === 'tent') {
    // Zeltdach: helle Haut, an Masten hinter der Tribüne hochgezogen, dazwischen Tiefpunkte mit Abspannung
    const nb = Math.max(1, Math.round(Lm / 18)), n = nb * 2, dm = (dF + dB) / 2, pk = (i: number) => (i % 2 ? 6.5 : 0);
    loft(acc, m, dim, b.id, n, (_f, i) => { const o = pk(i); return [[dF - 0.5, zB + 1.2 + o * 0.15], [dm, zB + 0.6 + o], [dB + 1.5, zB - 1.5 + o * 0.1], [dB + 1.5, zB - 1.35 + o * 0.1], [dm, zB + 0.75 + o], [dF - 0.5, zB + 1.35 + o * 0.15]]; });
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      if (i % 2) {
        acc.beam('steel', at(t, dB + 2.5, 0), at(t, dB + 2.5, zB + 11.5), 0.7);
        acc.beam('steel', at(t, dB + 2.5, zB + 11.3), at(t, dm, zB + 7.2), 0.14); acc.beam('steel', at(t, dB + 2.5, zB + 11.3), at(t, dF - 0.4, zB + 2.2), 0.12);
        acc.beam('steel', at(t, dB + 2.5, zB + 11.3), at(t, dB + 12, 0), 0.14);
      } else { acc.beam('steel', at(t, dB + 1.5, zB - 1.5), at(t, dB + 5.5, 0), 0.16); backPost(t, zB - 1.4); if (!full) acc.beam('steel', at(t, dF + 1, standZ(dF + 1)), at(t, dF + 1, zB + 1.1), 0.3); }
    }
    return;
  }
  if (st.roof === 'vault') {
    // Dünne Betonschale: steigt zur Innenkante, zwischen den Stützen leicht gewölbt
    const nb = Math.max(1, Math.round(Lm / 9)), n = nb * 4, dm = (dF + dB) / 2, up = (dB - dF) * 0.16;
    loft(acc, m, dim, b.id, n, (_f, i) => { const o = 1.4 * Math.abs(Math.sin((Math.PI * i) / 4)); return [[dF, zB + up + o], [dm, zB + up * 0.35 + o * 0.8], [dB + 0.8, zB - 0.6 + o * 0.5], [dB + 0.8, zB - 0.4 + o * 0.5], [dm, zB + up * 0.35 + o * 0.8 + 0.2], [dF, zB + up + o + 0.18]]; });
    for (let k = 0; k <= nb; k++) { const t = k / nb; acc.beam('concrete', at(t, prof.depth + 0.2, prof.height - 0.5), at(t, dB + 0.5, zB - 0.6), 0.9); acc.beam('concrete', at(t, dB + 0.5, zB - 0.7), at(t, dF + 2, zB + up * 0.85), 0.4); if (!full) acc.beam('concrete', at(t, dF + 1, standZ(dF + 1)), at(t, dF + 1, zB + up * 0.9), 0.4); }
    return;
  }
  if (st.roof === 'wave' || st.roof === 'fold') {
    const amp = st.amp ?? 0, fold = st.roof === 'fold';
    const n = Math.max(all.length - 1, Math.round(Lm / (fold ? 5 : 8))) * (fold ? 1 : 1);
    const rise = (dB - dF) * (fold ? 0.05 : 0.1);
    const off = (f: Frame, i: number) => (fold ? (i % 2 ? 1.6 : 0) : wave(amp, f));
    loft(acc, m, dim, b.id, n, (f, i) => { const o = off(f, i); return [[dF, zB + rise + o], [dB, zB + o], [dB, zB + o + 0.5], [dF, zB + rise + o + 0.3]]; });
    // Rand vorn und hinten, Stützen hinten
    loft(acc, fold ? 'steel' : 'shell', dim, b.id, n, (f, i) => { const o = off(f, i); return rect(dF - 0.3, zB + rise + o - 0.2, dF + 0.5, zB + rise + o + 0.6); });
    for (let k = 0; k <= n; k += fold ? 2 : 1) { const f = frameOf(dim, b.id, k / n), o = off(f, k); acc.beam('steel', pointAt(f, prof.depth - 0.3, prof.height), pointAt(f, prof.depth - 0.3, zB + o), 0.5); if (!full) acc.beam('steel', pointAt(f, dF + 1, standZ(dF + 1)), pointAt(f, dF + 1, zB + rise + o), 0.35); else acc.beam('steel', pointAt(f, dB, zB + o + 0.5), pointAt(f, dF + 0.6, zB + rise + o + 0.5), fold ? 0.4 : 0.5); }
    return;
  }
  if (st.roof === 'ring') {
    // Leichtes Ringdach: dünne Haut, steigt zur Innenkante, Druckring vorn, auf Wunsch Speichen
    const zF = zB + (dB - dF) * 0.12;
    slab([[dF, zF], [dB, zB], [dB, zB + 0.25], [dF, zF + 0.2]]);
    acc.sweep(loop(rect(dF - 0.4, zF - 0.3, dF + 0.4, zF + 0.5), 'steel'), all);
    acc.sweep(loop(rect(dB - 0.3, zB - 0.5, dB + 0.5, zB + 0.5), 'steel'), all);
    bays(st.spokes ? 6 : 10, (t) => { backPost(t); if (full) acc.beam('steel', at(t, dB, zB - 0.2), at(t, dF, zF - 0.2), st.spokes ? 0.18 : 0.4); else acc.beam('steel', at(t, dF + 1, standZ(dF + 1)), at(t, dF + 1, zF), 0.35); if (st.spokes && full) acc.beam('steel', at(t, dB, zB + 3.5), at(t, dF, zF + 0.3), 0.12); if (st.spokes && full) acc.beam('steel', at(t, dB, zB), at(t, dB, zB + 3.5), 0.3); });
    return;
  }
  // Platte mit leichtem Gefälle nach hinten: flach, Fachwerk, Pylonen, Masten
  const zF = zB + (dB - dF) * 0.06;
  slab([[dF, zF], [dB, zB], [dB, zB + 0.45], [dF, zF + 0.3]]);
  const tm: Mat = st.frame ?? (st.skin === 'steel' || st.roof !== 'truss' ? 'steel' : 'concrete');
  if (st.roof === 'pylon' || st.roof === 'mast') {
    const mast = st.roof === 'mast', h = zB + (mast ? 24 : 13);
    bays(mast ? 60 : 20, (t) => {
      const d = dB + (mast ? 3 : 1.5);
      acc.beam('steel', at(t, d, 0), at(t, d, h), mast ? 1.6 : 0.9);
      for (const u of mast ? [0.15, 0.4, 0.65, 0.9] : [0.35, 0.85]) acc.beam('steel', at(t, d, h - 0.5), at(t, dB + (dF - dB) * u, zB + (zF - zB) * u + 0.4), 0.14);
      acc.beam('steel', at(t, d, h - 0.5), at(t, d + (mast ? 14 : 8), 0), 0.14);
      if (mast) for (const dt of [-0.22, 0.22]) { const t2 = Math.min(1, Math.max(0, t + dt)); if (t2 !== t) acc.beam('steel', at(t, d, h - 0.5), at(t2, dF + 2, zF + 0.4), 0.12); }
    });
  }
  bays(9, (t) => {
    backPost(t);
    if (!full) { acc.beam('steel', at(t, dF + 1, standZ(dF + 1)), at(t, dF + 1, zF), 0.35); return; }
    acc.beam(tm, at(t, dB, zB + 0.45), at(t, dF + 0.6, zF + 0.5), 0.7);
    if (st.roof === 'truss') {
      // Fachwerk über dem Dach: Pfosten hinten, Zugstab nach vorn, zwei Streben
      const hk = Math.min(6, 2.5 + (dB - dF) * 0.09);
      acc.beam(tm, at(t, dB - 0.4, zB), at(t, dB - 0.4, zB + hk), 0.5);
      acc.beam(tm, at(t, dB - 0.4, zB + hk), at(t, dF + 1, zF + 0.6), 0.3);
      for (const u of [0.33, 0.66]) acc.beam(tm, at(t, dB + (dF - dB) * u, zB + (zF - zB) * u + 0.5), at(t, dB + (dF - dB) * u, zB + hk * (1 - u) + (zF - zB) * u + 0.5), 0.22);
    }
  });
}
