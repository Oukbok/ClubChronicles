// =============================================================================
// STADION IN 3D – LOGEN UND BUSINESS-CLUB (Wunsch Pascal 17.12.2026: VIP-Bereiche
// deutlich erkennbar, Logen sichtbar). Jede Loge des Blocks (`lounges`) ist ein
// eigener verglaster Raum im Logenband zwischen Unter- und Mittelrang: helles
// Glas, warm beleuchtete Rückwand, Trennwände, Theke, davor drei Reihen
// Logenplätze mit dunklen Polstern und gläsernen Trennwänden. Ein Block mit
// VIP-Bereich hat in der Mitte den Business-Club (durchgehende Glasfront mit
// Vereinsfarbe, Tische) und davor den VIP-Sitzbereich mit Glasbrüstung.
// Tribünen mit nur einem Rang tragen die Logen als Reihe hinter der obersten
// Stufe (layout.ts `box`). Logenplätze und VIP-Sitze: seatLook.ts.
// =============================================================================
import type { StadiumBlock } from '../types';
import type { Acc, Edge, P } from './acc';
import { Dim, Profile, SLAB, TREAD, VIP_SPAN, frameOf, lengthOf } from './layout';
import { framesOf } from './styleParts';

/** Logenraum: Breite (höchstens), Tiefe des sichtbaren Raums. */
const BOX_W = 5, ROOM = 3.6;
/** Reihen Logenplätze vor jeder Loge. */
export const BOX_ROWS = 3;

/** Ein Logenraum (oder der Business-Club) als Abschnitt t0–t1 des Blocks. */
export interface LoungeSlot { t0: number; t1: number; vip?: boolean }
/** Glasfront der Logen: Abstand von der Vorderkante, Boden- und Deckenhöhe. */
export interface LoungeFront { F: number; z0: number; zc: number; row: boolean }

export function loungeFront(prof: Profile): LoungeFront | null {
  const t = prof.tiers[1];
  if (t?.lounge) return { F: t.backD, z0: t.backZ, zc: t.z0 - SLAB, row: false };
  if (prof.box) return { F: prof.box.d0, z0: prof.box.z0, zc: prof.box.z1, row: true };
  return null;
}

/** Lage der Logen und des Business-Clubs im Block (Anteile entlang des Blocks). */
export function loungeSlots(dim: Dim, b: StadiumBlock, prof: Profile): LoungeSlot[] {
  const f = loungeFront(prof);
  if (!f || (!b.lounges && !b.vip)) return [];
  const len = lengthOf(dim, b.id, f.F), out: LoungeSlot[] = [];
  const n = Math.max(0, b.lounges);
  if (b.vip) {
    const c0 = 0.5 - VIP_SPAN, c1 = 0.5 + VIP_SPAN;
    out.push({ t0: c0, t1: c1, vip: true });
    const right = Math.ceil(n / 2), left = n - right;
    const room = (c0 * len - 0.6);
    const w = Math.min(BOX_W, room / Math.max(1, right)) / len;
    for (let k = 0; k < right; k++) out.push({ t0: c1 + k * w, t1: c1 + (k + 1) * w });
    for (let k = 0; k < left; k++) out.push({ t0: c0 - (k + 1) * w, t1: c0 - k * w });
  } else if (n) {
    const w = Math.min(BOX_W, (len - 1) / n) / len, s = (1 - n * w) / 2;
    for (let k = 0; k < n; k++) out.push({ t0: s + k * w, t1: s + (k + 1) * w });
  }
  return out.sort((a, c) => a.t0 - c.t0);
}

/** Logenplatz: eine der letzten Reihen des untersten Rangs vor einer Loge (nicht vor dem Business-Club). */
export function boxSeatAt(slots: LoungeSlot[] | undefined, prof: Profile, r: number, rows: number, tt: number): boolean {
  if (!slots?.length || r < rows - BOX_ROWS || !loungeFront(prof)) return false;
  return slots.some((s) => !s.vip && tt >= s.t0 && tt <= s.t1);
}

export function buildLounges(acc: Acc, dim: Dim, b: StadiumBlock, prof: Profile, slots: LoungeSlot[]) {
  const fr = loungeFront(prof);
  if (!fr) return;
  const { F, z0, zc, row } = fr;
  const t0 = prof.tiers[0];
  // Reihe mit Logen auf einem einzelnen Rang: Körper mit Vordach, Dachplatte und Rückwand
  if (row && prof.box) {
    const B = prof.box, top = zc + 0.4;
    const body: Edge[] = [
      { a: [F, zc], b: [F - 0.5, zc], m: 'soffit' }, { a: [F - 0.5, zc], b: [F - 0.5, top], m: 'fascia' },
      { a: [F - 0.5, top], b: [B.d1, top], m: 'roof' }, { a: [B.d1, top], b: [B.d1, 0], m: 'facade' },
    ];
    const poly: P[] = [[F, 0], [F, zc], [F - 0.5, zc], [F - 0.5, top], [B.d1, top], [B.d1, 0]];
    acc.sweep(body, framesOf(dim, b.id), { poly, m: 'facade' });
  }
  // Abschnitte ohne Loge: dunkles Glas (Umlauf) im Band, Wand mit Fensterband auf der Logenreihe
  let t = 0;
  const gap = (a: number, c: number) => {
    if (c - a < 0.004) return;
    const edges: Edge[] = row
      ? [{ a: [F, z0], b: [F, z0 + 0.9], m: 'facade' }, { a: [F, z0 + 0.9], b: [F, zc - 0.5], m: 'glass' }, { a: [F, zc - 0.5], b: [F, zc], m: 'facade' }]
      : [{ a: [F, z0], b: [F, zc], m: 'glass' }];
    acc.sweep(edges, framesOf(dim, b.id, a, c));
  };
  for (const s of slots) { gap(t, s.t0); t = Math.max(t, s.t1); }
  gap(t, 1);
  for (const s of slots) room(acc, dim, b, F, z0, zc, s);
  // Logenplätze: gläserne Trennwände zwischen den Logen über die letzten Reihen
  if (t0) {
    const edgesT = new Set<number>();
    for (const s of slots) if (!s.vip) { edgesT.add(Math.round(s.t0 * 1e4)); edgesT.add(Math.round(s.t1 * 1e4)); }
    for (const k of edgesT) {
      const f = frameOf(dim, b.id, k / 1e4);
      for (let r = t0.rows - BOX_ROWS; r < t0.rows; r++) {
        if (r < 0) continue;
        const d = t0.d0 + r * TREAD, z = t0.z0 + r * t0.rise;
        acc.box('glassClear', f, -0.03, 0.03, d, d + TREAD, z, z + 1.05);
      }
    }
  }
  // VIP-Sitzbereich: Glasbrüstung vorn mit Handlauf in Vereinsfarbe, gläserne Seitenwände
  if (b.vip && t0 && t0.seat !== 'steh') {
    const r0 = Math.floor(t0.rows * 0.5), d0 = t0.d0 + r0 * TREAD - 0.08, z = t0.z0 + r0 * t0.rise;
    acc.sweep([{ a: [d0, z], b: [d0, z + 1.0], m: 'glassClear' }, { a: [d0, z + 1.0], b: [d0 + 0.12, z + 1.0], m: 'cladClub' }, { a: [d0 + 0.12, z + 1.0], b: [d0 + 0.12, z + 0.94], m: 'cladClub' }],
      framesOf(dim, b.id, 0.5 - VIP_SPAN, 0.5 + VIP_SPAN));
    for (const tt of [0.5 - VIP_SPAN, 0.5 + VIP_SPAN]) {
      const f = frameOf(dim, b.id, tt);
      for (let r = r0; r < t0.rows; r++) {
        const d = t0.d0 + r * TREAD, zz = t0.z0 + r * t0.rise;
        acc.box('glassClear', f, -0.04, 0.04, d - (r === r0 ? 0.08 : 0), d + TREAD, zz, zz + 1.2);
        acc.box('cladClub', f, -0.05, 0.05, d, d + TREAD, zz + 1.2, zz + 1.26);
      }
    }
  }
}

/** Ein Logenraum oder der Business-Club hinter der Glasfront. */
function room(acc: Acc, dim: Dim, b: StadiumBlock, F: number, z0: number, zc: number, s: LoungeSlot) {
  const D = ROOM, h = zc - z0;
  acc.sweep([
    { a: [F, z0], b: [F, z0 + 0.3], m: 'dark' },
    { a: [F, z0 + 0.3], b: [F, zc - (s.vip ? 0.45 : 0.18)], m: 'loungeGlass' },
    { a: [F, zc - (s.vip ? 0.45 : 0.18)], b: [F, zc], m: s.vip ? 'cladClub' : 'steel' },
    { a: [F, z0 + 0.02], b: [F + D, z0 + 0.02], m: 'deck' },
    { a: [F + D, zc], b: [F, zc], m: 'loungeWall' },
    { a: [F + D, z0], b: [F + D, zc], m: 'loungeLit' },
    // Lichtbänder an der Decke
    { a: [F + 0.7, zc - 0.04], b: [F + 1.0, zc - 0.04], m: 'lamp' }, { a: [F + D - 0.9, zc - 0.04], b: [F + D - 0.6, zc - 0.04], m: 'lamp' },
  ], framesOf(dim, b.id, s.t0, s.t1));
  const len = lengthOf(dim, b.id, F), w = (s.t1 - s.t0) * len;
  const mid = frameOf(dim, b.id, (s.t0 + s.t1) / 2);
  // Hängeleuchten: warme Scheiben unter der Decke, etwa alle 1,8 m
  for (let u = -w / 2 + 0.9; u < w / 2 - 0.5; u += 1.8) {
    acc.box('steel', mid, u - 0.02, u + 0.02, F + 1.58, F + 1.62, zc - 0.7, zc);
    acc.box('lamp', mid, u - 0.25, u + 0.25, F + 1.35, F + 1.85, zc - 0.78, zc - 0.7);
  }
  if (s.vip) {
    // Business-Club: Pfosten alle 2,5 m, runde Tische mit Stühlen, lange Theke hinten
    const n = Math.max(2, Math.round(w / 2.5));
    for (let k = 1; k < n; k++) acc.box('steel', frameOf(dim, b.id, s.t0 + ((s.t1 - s.t0) * k) / n), -0.05, 0.05, F - 0.06, F + 0.06, z0, zc);
    for (let u = -w / 2 + 2; u < w / 2 - 1.5; u += 3.2) {
      acc.box('loungeWall', mid, u - 0.45, u + 0.45, F + 1.1, F + 1.9, z0 + 0.72, z0 + 0.78);
      acc.box('dark', mid, u - 0.06, u + 0.06, F + 1.44, F + 1.56, z0, z0 + 0.72);
      for (const du of [-0.75, 0.75]) acc.box('seatVip', mid, u + du - 0.22, u + du + 0.22, F + 1.3, F + 1.7, z0, z0 + 0.95);
    }
    acc.box('dark', mid, -w / 2 + 1, w / 2 - 1, F + D - 0.7, F + D - 0.1, z0, z0 + 1.1);
  } else {
    // Loge: Trennwände links und rechts, Pfosten an der Front, Theke an der Rückwand, zwei Sessel
    for (const tt of [s.t0, s.t1]) {
      const f = frameOf(dim, b.id, tt);
      acc.box('loungeWall', f, -0.06, 0.06, F, F + D, z0, zc);
      acc.box('steel', f, -0.08, 0.08, F - 0.08, F + 0.04, z0, zc);
    }
    acc.box('dark', mid, -w / 2 + 0.5, w / 2 - 0.5, F + D - 0.6, F + D - 0.1, z0, z0 + 1.0);
    for (const du of [-w / 4, w / 4]) acc.box('seatVip', mid, du - 0.3, du + 0.3, F + 0.6, F + 1.2, z0, z0 + Math.min(0.9, h * 0.3));
  }
}
