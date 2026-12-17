// =============================================================================
// STADION IN 3D – ZUSCHAUER. Jeder Zuschauer ist eine kleine Figur (Rumpf und
// Kopf als zwei Quader), alle zusammen als zwei Instanz-Netze gezeichnet. Die
// Füllung folgt der Auslastung je Block und Rang; Kleidung mischt Vereinsfarben
// und Alltagsfarben, in der Fankurve fast nur Vereinsfarben, im Gästeblock die
// Farbe der Gäste. Sehr große Stadien werden ausgedünnt (MAX_FIGURES), damit
// auch schwächere Rechner mitkommen.
// =============================================================================
import { BoxGeometry, Color, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, MeshStandardMaterial, Object3D } from 'three';
import type { BlockId, StadiumBlock } from '../types';
import { balconySeats } from './lounges';
import { Dim, Profile, TREAD, frameOf, inTunnelMouth, inVipZone, lengthOf, pointAt, sectionsOf } from './layout';
import { FanUniforms, fanMaterial, setFanSide } from './fanShader';
import { seatPitch } from './seats';

export interface CrowdInput {
  /** Auslastung 0–1: eine Zahl für alles oder je Block (fehlt ein Block: `rate`). */
  rate: number;
  byBlock?: Partial<Record<BlockId, number>>;
  /** Vereinsfarben der Heimfans. */
  home: string; alt?: string;
  /** Blöcke der Fankurve und des Gästeblocks, Farbe der Gäste. */
  fanBlocks?: BlockId[]; awayBlocks?: BlockId[]; away?: string;
}
export const MAX_FIGURES = 70000;
/** Hohe Grafikstufe: mehr und rundere Figuren. */
export const MAX_FIGURES_HIGH = 130000;
const EVERYDAY = ['#3b4a63', '#5a5f66', '#7c6f62', '#2e3a44', '#8a8f96', '#4d5b4a', '#9a4a42', '#c9c6bd', '#31455e', '#6d6a75'];
const SKIN = ['#e6c3a5', '#d9ad8c', '#c4936f', '#9c6b4c', '#f0d2b8'];
const hash = (a: number, b: number, c: number) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };

/** Eine Figur: Ort (Spiel-Koordinaten, z oben), Blickrichtung, Größe; `side` 0 = Zuschauer, 1 = Heimkurve, 2 = Gäste;
 *  `t` = Lage entlang des Blocks (0–1), `rf` = Reihe im Block von unten (0–1) – für Choreos (stadium3d/fans.ts). */
export interface Fig { x: number; y: number; z: number; rot: number; stand: boolean; col: string; skin: string; hgt: number; side: 0 | 1 | 2; block: BlockId; t: number; rf: number; nx: number; ny: number; vip?: boolean }

/** Gebaute Zuschauer; `hide(ids, on)` blendet Figuren aus (für die Modelle nahe der Kamera, crowdModels.ts). */
export interface CrowdBuilt { group: Group; count: number; triangles: number; figs: Fig[]; hide: (ids: number[], on: boolean) => void }

export function buildCrowd(dim: Dim, blocks: StadiumBlock[], profiles: Record<string, Profile>, c: CrowdInput, skip: (id: BlockId) => boolean, high = false, anim?: FanUniforms): CrowdBuilt {
  const figs: Fig[] = [];
  const alt = c.alt ?? '#f1f1ec';
  blocks.forEach((b, bi) => {
    const prof = profiles[b.id];
    if (!prof?.tiers.length || skip(b.id)) return;
    const rate = Math.max(0, Math.min(1, c.byBlock?.[b.id] ?? c.rate));
    if (rate <= 0) return;
    const fan = c.fanBlocks?.includes(b.id), away = c.awayBlocks?.includes(b.id);
    const rowsAll = prof.tiers.reduce((a, t) => a + t.rows, 0) || 1;
    let rowBase = 0;
    prof.tiers.forEach((t, ti) => {
      const stand = t.seat === 'steh';
      // VIP-Plätze: Business-/Komfortsitze und der VIP-Bereich eines Blocks (layout.ts inVipZone) (Kleidung der Zuschauermodelle)
      const vipTier = t.seat === 'business' || t.seat === 'komfort';
      const pitch = seatPitch(b.tiers[ti] ?? {}, stand ? 0.45 : 0.5);
      for (let r = 0; r < t.rows; r++) {
        const d = t.d0 + r * TREAD + 0.44, z = t.z0 + r * t.rise + (stand ? 0 : 0.42);
        const len = lengthOf(dim, b.id, d);
        for (const [t0, t1] of sectionsOf(len)) {
          const n = Math.floor(((t1 - t0) * len) / pitch);
          for (let k = 0; k < n; k++) {
            const h = hash(bi * 7 + ti, r, k + t0 * 1000);
            if (h > rate) continue;
            const tt = t0 + ((k + 0.5) / n) * (t1 - t0);
            if (inTunnelMouth(dim, b.id, prof, d, tt)) continue;
            const f = frameOf(dim, b.id, tt);
            const p = pointAt(f, d, z);
            const u = hash(k, bi, r * 3 + ti);
            const col = away ? (u < 0.8 ? c.away ?? '#2f6fb5' : EVERYDAY[Math.floor(u * 50) % EVERYDAY.length])
              : u < (fan ? 0.62 : 0.3) ? c.home : u < (fan ? 0.85 : 0.42) ? alt : EVERYDAY[Math.floor(u * 97) % EVERYDAY.length];
            figs.push({ x: p[0], y: p[1], z: p[2], rot: Math.atan2(-f.nx, -f.ny), stand, col, skin: SKIN[Math.floor(hash(r, k, bi) * SKIN.length)], hgt: stand ? 1.35 : 0.62, side: away ? 2 : fan ? 1 : 0, block: b.id, t: tt, rf: (rowBase + r + 0.5) / rowsAll, nx: f.nx, ny: f.ny, vip: vipTier || inVipZone(b, ti, r, t.rows, tt, prof) || undefined });
          }
        }
      }
      rowBase += t.rows;
    });
    // Logenbalkon (lounges.ts): Gäste in Anzug, etwas lockerer besetzt
    for (const s of balconySeats(dim, b, prof)) {
      const k = Math.round(s.tt * 1e4);
      if (hash(bi * 13 + 5, s.r, k) > rate * 0.85) continue;
      const u = hash(k, bi, s.r + 9);
      const p = pointAt(s.f, s.d, s.z + 0.48);
      figs.push({ x: p[0], y: p[1], z: p[2], rot: Math.atan2(-s.f.nx, -s.f.ny), stand: false, col: u < 0.25 ? c.home : EVERYDAY[Math.floor(u * 97) % EVERYDAY.length], skin: SKIN[Math.floor(hash(s.r, k, bi) * SKIN.length)], hgt: 0.62, side: 0, block: b.id, t: s.tt, rf: 1, nx: s.f.nx, ny: s.f.ny, vip: true });
    }
  });
  // Ausdünnen: gleichmäßig jede n-te Figur weglassen
  const max = high ? MAX_FIGURES_HIGH : MAX_FIGURES;
  const keep = figs.length > max ? max / figs.length : 1;
  const list = keep < 1 ? figs.filter((_, i) => Math.floor(i * keep) !== Math.floor((i - 1) * keep)) : figs;
  const group = new Group();
  group.userData.crowd = true;
  if (!list.length) return { group, count: 0, triangles: 0, figs: [], hide: () => {} };
  const mat = () => { const m = new MeshStandardMaterial({ roughness: 0.9, flatShading: !high }); return anim ? fanMaterial(m, anim) : m; };
  // hohe Stufe: Rumpf mit Schultern (nach unten schmaler), runder Kopf
  const body = new InstancedMesh(high ? new CylinderGeometry(0.2, 0.15, 1, 8).scale(1.08, 1, 0.72) : new BoxGeometry(0.42, 1, 0.3), mat(), list.length);
  const head = new InstancedMesh(high ? new IcosahedronGeometry(0.12, 1) : new BoxGeometry(0.22, 0.24, 0.22), mat(), list.length);
  const o = new Object3D(), col = new Color();
  list.forEach((g, i) => {
    const hgt = g.hgt;
    o.position.set(g.x, g.z + hgt / 2, g.y); o.rotation.set(0, g.rot, 0); o.scale.set(1, hgt, 1); o.updateMatrix();
    body.setMatrixAt(i, o.matrix); body.setColorAt(i, col.set(g.col));
    o.position.set(g.x, g.z + hgt + 0.13, g.y); o.scale.set(1, 1, 1); o.updateMatrix();
    head.setMatrixAt(i, o.matrix); head.setColorAt(i, col.set(g.skin));
  });
  if (anim) { const sides = list.map((g) => g.side); setFanSide(body, sides); setFanSide(head, sides); }
  for (const m of [body, head]) {
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.raycast = () => { /* Zuschauer sind nicht anklickbar – der Block dahinter schon */ };
    m.frustumCulled = false;
    group.add(m);
  }
  const keepB = body.instanceMatrix.array.slice(), keepH = head.instanceMatrix.array.slice();
  const hide = (ids: number[], on: boolean) => {
    for (const i of ids) for (const [m, k] of [[body, keepB], [head, keepH]] as const) {
      const a = m.instanceMatrix.array as Float32Array;
      if (on) a.fill(0, i * 16, i * 16 + 16); else a.set(k.subarray(i * 16, i * 16 + 16), i * 16);
    }
    body.instanceMatrix.needsUpdate = true; head.instanceMatrix.needsUpdate = true;
  };
  return { group, count: list.length, triangles: list.length * 24, figs: list, hide };
}
