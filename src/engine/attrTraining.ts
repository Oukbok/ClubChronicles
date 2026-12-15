// =============================================================================
// Training von unten (Wunsch Pascal 12/2026): Jeder Wert hat ein eigenes Konto.
// -----------------------------------------------------------------------------
// • Reiz: Trainingseinheiten (Block-Gewicht × Intensität) und Einsatzminuten (Schlüsselwerte
//   0,4, Sekundärwerte 0,3, übrige 0,15 je 90 Minuten) – im Schnitt zweier Wochen.
// • Bedarf: 0,4 Reiz je Woche hält einen Wert; ab Ende 20 steigt der Bedarf des Körpers steil
//   (Technik leicht), Torhüter vier Jahre später, Epoche/Langlebigkeit verschieben.
// • Mehr Reiz lässt den Wert steigen, bis zum Dreifachen des Bedarfs (darüber bringt Training
//   nichts mehr); weniger lässt ihn mit fester Höchstrate sinken.
// • Kopfwerte lernen vor allem über Spielminuten und lassen ab 31 langsam nach.
// • Verletzt: kein Training; 80 % des Verlusts kommen nach dem Comeback schnell zurück.
// • Das Konto zahlt sofort aus: erreicht es +1, steigt der Wert in dieser Woche, bei −1 sinkt er.
// Bewertungsrunden verändern Werte nur noch über Ereignisse (engine/ratingEvents.ts).
// =============================================================================
import type { AttributeKey, DaySlots, Player, Position, TrainingBlock } from '../types';
import { BLOCKS_BY_ID, createDefaultWeeklyPlan } from './weeklyTraining';
import { weightsFor, rawSuitability } from './positions';
import { attrCap, paradeAttrsOf } from './attrCaps';
import { groupOf } from './attributeAging';

/** Bedarf zum Halten eines Werts (Reiz je Woche) bis Ende 20. */
export const NEED = 0.4;
/** Lerntempo über dem Bedarf (Punkte je Woche bei doppeltem Bedarf, vor Faktoren). */
export const GAIN = 0.13;
/** Lerntempo der Kopfwerte je Reiz-Einheit. */
export const KOPF_GAIN = 0.035;
/** Höchster Verlust je Woche ganz ohne Reiz. */
export const LOSS: Record<string, number> = { tempo: 0.24, kraft: 0.2, technik: 0.08 };
/** Lernbonus der Position. */
export const ROLE_MUL = { key: 1.2, sek: 1.1, other: 1.0 } as const;
/** Minutenreiz je 90 Minuten. */
export const MINUTE_REIZ = { key: 0.4, sek: 0.3, other: 0.15 } as const;
/** Torhüter altern rund vier Jahre später (Konzept Fassung 2). */
export const GK_SHIFT = 4;
/** Anteil des Verletzungsverlusts, der nach dem Comeback zurückkommt, und Tempo je Woche. */
export const COMEBACK_SHARE = 0.8;
export const COMEBACK_STEP = 0.35;
/** Einheiten am Tag nach dem Spiel für Spieler unter 30 Minuten. */
export const FOLGETAG: string[] = ['spielform', 'kondition'];
/** Schwerpunkt: Anteil des Trainingszuwachses der übrigen Werte, der dem gewählten Wert zugutekommt. */
export const FOCUS_SHARE = 0.3;
/** Trainingsgruppe: Anteil am Reiz der übrigen Werte, den der Schwerpunkt-Bereich bekommt (game/trainingGroups.ts). */
export const GROUP_FOCUS_SHARE = 0.12;
/** Fremde Werte wachsen höchstens bis Stärke + 5 (Paradewerte ausgenommen). */
export const FOREIGN_ROOM = 5;

const INT: Record<string, number> = { low: 0.7, medium: 1, high: 1.3 };
const GK_KEYS = new Set<AttributeKey>(['reflexes', 'handling', 'kicking', 'aerialReach', 'oneOnOnes', 'communication', 'rushingOut']);
const SKIP = new Set<AttributeKey>(['fitness', 'experience']);

export type Reiz = Partial<Record<AttributeKey, number>>;
/** Ursache einer Wertänderung: Training, Spielpraxis, Alter, zu wenig trainiert, Verletzung, Comeback, Ereignis, Sonderförderung. */
export type TCause = 'tr' | 'sp' | 'al' | 'ma' | 'vl' | 'cb' | 'ev' | 'ex';
export const CAUSE_LABEL: Record<TCause, string> = {
  tr: 'Training', sp: 'Spielpraxis', al: 'Alter', ma: 'zu wenig trainiert', vl: 'Verletzung', cb: 'Comeback', ev: 'Ereignis', ex: 'Sonderförderung',
};
/** Eine sichtbare Wertänderung (Protokoll eigener Kader). */
export interface AttrChange { d: string; k: AttributeKey; v: number; c: TCause; to: number }

// -----------------------------------------------------------------------------
// Reiz aus Einheiten
// -----------------------------------------------------------------------------
/** Reiz eines Trainingstags (je Wert), Extraeinheit ×1,15. */
export function dayReiz(day: DaySlots, out: Reiz = {}, blockFactor?: (b: TrainingBlock) => number): Reiz {
  const slots = [day.slot1, day.slot2, day.extra];
  slots.forEach((id, i) => {
    const b = id ? BLOCKS_BY_ID[id] : null;
    if (!b) return;
    const f = (INT[b.intensity] ?? 1) * (i === 2 ? 1.15 : 1) * (blockFactor ? blockFactor(b) : 1);
    for (const [k, v] of Object.entries(b.attributes) as [AttributeKey, number][]) {
      if (SKIP.has(k)) continue;
      out[k] = (out[k] ?? 0) + v * f;
    }
  });
  return out;
}

/** Torwarttraining der Torhüter (drei Einheiten je Woche im Standard). */
function keeperReiz(out: Reiz, n: number): void {
  const b = BLOCKS_BY_ID.torwart;
  if (!b) return;
  for (const [k, v] of Object.entries(b.attributes) as [AttributeKey, number][]) if (!SKIP.has(k)) out[k] = (out[k] ?? 0) + v * n;
}

let aiWeek: { mid: Reiz; week: Reiz; folge: Reiz } | null = null;
/** Wochenreiz der KI-Vereine aus dem Standardplan (Mo–Sa), dazu ein Werktag und die Folgetag-Einheiten. */
function aiPlan(): { mid: Reiz; week: Reiz; folge: Reiz } {
  if (aiWeek) return aiWeek;
  const days = createDefaultWeeklyPlan().days;
  const week: Reiz = {};
  for (let i = 0; i < 6; i++) dayReiz(days[i], week);
  const mid = dayReiz(days[2]);
  const folge = dayReiz({ slot1: FOLGETAG[0], slot2: FOLGETAG[1], extra: null });
  aiWeek = { mid, week, folge };
  return aiWeek;
}

/** Eigener Verein: Reiz eines Trainingstags dem Konto der Woche gutschreiben. */
export function addDayReiz(p: Player, day: DaySlots, blockFactor?: (b: TrainingBlock) => number,
  /** Trainingsgruppe (game/trainingGroups.ts): Lernreiz-Faktor und Schwerpunkt-Werte. */
  group?: { learn: number; focus?: AttributeKey[] } | null): void {
  const d = p.development;
  const r = (d.tR ??= {});
  const day1 = dayReiz(day, {}, blockFactor);
  if (p.naturalPosition === 'TW' && (day.slot1 || day.slot2)) keeperReiz(day1, 0.6);
  if (group) groupReiz(day1, group.learn, group.focus);
  for (const [k, v] of Object.entries(day1) as [AttributeKey, number][]) r[k] = Math.round(((r[k] ?? 0) + v) * 1000) / 1000;
}

/**
 * Trainingsgruppe auf den Tagesreiz: Faktor auf alles, dann Schwerpunkt als Nullsumme – die Werte des
 * Bereichs bekommen GROUP_FOCUS_SHARE des Reizes aller übrigen Werte.
 */
export function groupReiz(r: Reiz, learn: number, focus?: AttributeKey[], share = GROUP_FOCUS_SHARE): void {
  for (const k of Object.keys(r) as AttributeKey[]) r[k] = (r[k] ?? 0) * learn;
  if (!focus?.length) return;
  const fs = new Set(focus);
  let rest = 0;
  for (const [k, v] of Object.entries(r) as [AttributeKey, number][]) if (!fs.has(k)) rest += v ?? 0;
  if (rest <= 0) return;
  // Langzeittest 15.12.2026 (tests/training-groups-bench.ts): ein Anteil am Reiz der übrigen Werte geht
  // zu gleichen Teilen an die Werte des Bereichs – auch wenn der Wochenplan sie kaum trainiert.
  const extra = rest * share;
  for (const k of Object.keys(r) as AttributeKey[]) if (!fs.has(k)) r[k] = (r[k] ?? 0) * (1 - share);
  for (const k of focus) r[k] = (r[k] ?? 0) + extra / focus.length;
}

/** Folgetag eigener Verein: wer gestern mindestens 30 Minuten gespielt hat, regeneriert. */
export function folgetagDay(): DaySlots { return { slot1: FOLGETAG[0], slot2: FOLGETAG[1], extra: null }; }

// -----------------------------------------------------------------------------
// Rollen und Alter
// -----------------------------------------------------------------------------
export type Role = 'key' | 'sek' | 'other';
export function roleOf(p: Player, k: AttributeKey): Role {
  const w = weightsFor(p.naturalPosition) as Partial<Record<AttributeKey, number>>;
  if ((w[k] ?? 0) >= 2) return 'key';
  if ((w[k] ?? 0) > 0) return 'sek';
  for (const sp of p.secondaryPositions ?? []) if (((weightsFor(sp as Position) as Partial<Record<AttributeKey, number>>)[k] ?? 0) > 0) return 'sek';
  return 'other';
}

/** Bedarf-Faktor je Alter (effektives Alter: Epoche, Langlebigkeit, Torhüter). */
export function ageNeed(grp: string, age: number): number {
  if (grp === 'technik') return age <= 29 ? 1 : 1 + (age - 29) * 0.45;
  return age <= 27 ? 1 : 1 + Math.pow(age - 27, 1.5) * 0.9;
}
/** Lerntempo je Gruppe und Alter. */
export function learnAge(grp: string, age: number): number {
  if (grp === 'kopf') return age <= 19 ? 0.85 : age <= 30 ? 1 : 0.8;
  if (grp === 'technik') return age <= 21 ? 1 : age <= 24 ? 0.85 : age <= 27 ? 0.6 : age <= 30 ? 0.4 : 0.15;
  return age <= 21 ? 1.1 : age <= 24 ? 0.85 : age <= 27 ? 0.5 : age <= 29 ? 0.25 : 0.1;
}

// -----------------------------------------------------------------------------
// Wochenschritt
// -----------------------------------------------------------------------------
export interface WeekInput {
  /** Einsatzminuten dieser Woche (Profis) und gewichtete Minuten der zweiten Mannschaft. */
  minutes: number;
  reserve: number;
  /** Lernfaktor (Talent, Charakter, Trainingsqualität, Trainerteam …), 1 = Durchschnitt. */
  learn: number;
  /** Faktor auf den Altersabbau (Training, Professionalität, Trainerteam), 1 = Durchschnitt. */
  decline: number;
  /** Erreichbares Potenzial (Stärke wächst nicht darüber). */
  reach: number;
  /** Verschiebung des Alterns in Jahren (Epoche + Langlebigkeit), ohne Torhüter. */
  ageShift: number;
  /** KI-Verein: Reiz aus dem Standardplan statt aus den täglichen Einheiten. */
  ai: boolean;
  /** Spieltag der Woche (Protokoll). */
  date: string;
  /** Protokoll der sichtbaren Änderungen führen (eigener Kader). */
  log: boolean;
}

const r3 = (x: number) => Math.round(x * 1000) / 1000;

/**
 * Ein Wochenschritt für einen Profi: Reiz → Konto je Wert → ganze Punkte sofort.
 * Gibt die sichtbaren Änderungen zurück (leer, wenn sich kein Wert bewegt hat).
 */
export function trainWeek(p: Player, w: WeekInput): AttrChange[] {
  const d = p.development;
  const inj = !!p.injury;
  const gk = p.naturalPosition === 'TW';
  const age = p.age;
  const ea = age - w.ageShift - (gk ? GK_SHIFT : 0);
  // Trainingsreiz der Woche
  let R: Reiz;
  if (inj) R = {};
  else if (w.ai) {
    const plan = aiPlan();
    R = { ...plan.week };
    // Englische Woche (mehr als ein Spiel): ein Werktag fällt aus.
    if (w.minutes > 120) for (const [k, v] of Object.entries(plan.mid) as [AttributeKey, number][]) R[k] = Math.max(0, (R[k] ?? 0) - v);
    // Folgetag: wer kaum gespielt hat, trainiert richtig.
    if (w.minutes < 30) for (const [k, v] of Object.entries(plan.folge) as [AttributeKey, number][]) R[k] = (R[k] ?? 0) + v;
    if (gk) keeperReiz(R, 3);
  } else R = d.tR ?? {};
  const prev = d.tP ?? R;
  d.tP = Object.fromEntries(Object.entries(R).filter(([, v]) => (v ?? 0) > 0).map(([k, v]) => [k, r3(v!)])) as Reiz;
  delete d.tR;

  const st = rawSuitability(p, p.naturalPosition);
  const stRoom = Math.max(0, Math.min(1, (w.reach + 0.5 - st) / 4));
  const parade = new Set(paradeAttrsOf(p));
  const acc = (d.tAcc ??= {});
  const season = (d.tS ??= {});
  const back = d.tB ?? {};
  const mins = w.minutes + w.reserve * 0.7;
  const changes: AttrChange[] = [];
  // Erster Durchgang: Beiträge je Wert und Ursache.
  const rows: { k: AttributeKey; v: number; cap: number; room: number; c: Record<TCause, number> }[] = [];
  for (const k of Object.keys(p.attributes) as AttributeKey[]) {
    if (SKIP.has(k) || (!gk && GK_KEYS.has(k))) continue;
    const grp = groupOf(k);
    if (grp === 'charakter' || grp === 'fest') continue;
    const role = roleOf(p, k);
    const v = p.attributes[k] ?? 50;
    let cap = attrCap(p, k, w.reach);
    if (role === 'other' && !parade.has(k)) cap = Math.min(cap, Math.max(v, Math.round(st) + FOREIGN_ROOM));
    const room = Math.max(0, Math.min(1, (cap - v) / 10, stRoom));
    const sat = 1 / (1 + Math.max(0, season[k] ?? 0) / 3);
    const mul = ROLE_MUL[role] * sat * room * w.learn;
    const r = inj ? 0 : ((R[k] ?? 0) + (prev[k] ?? R[k] ?? 0)) / 2;
    const m = inj ? 0 : (mins / 90) * MINUTE_REIZ[role];
    // Beiträge dieser Woche je Ursache
    let tr = 0, sp = 0, al = 0, ma = 0, vl = 0, cb = 0;
    if (grp === 'kopf') {
      const ga = KOPF_GAIN * learnAge('kopf', age) * mul;
      if (!inj) { tr = ga * r * 0.5; sp = ga * m * 2.2; }
      if (ea >= 31) al = -0.03 * (ea - 30) * w.decline;
    } else {
      const B = NEED * ageNeed(grp, ea);
      const x = (r + m) / B;
      if (!inj && (back[k] ?? 0) > 0) { cb = Math.min(back[k]!, COMEBACK_STEP); back[k] = r3(back[k]! - cb); if (back[k]! <= 0.001) delete back[k]; }
      if (x >= 1) {
        const gain = GAIN * learnAge(grp, age) * mul * Math.pow(Math.min(x, 3) - 1, 0.6);
        if (gain > 0 && r + m > 0) { tr = gain * r / (r + m); sp = gain * m / (r + m); }
      } else {
        const loss = (LOSS[grp] ?? 0.04) * (1 - x);
        if (inj) { vl = -loss; back[k] = r3((back[k] ?? 0) + loss * COMEBACK_SHARE); }
        else {
          const base = (LOSS[grp] ?? 0.04) * Math.max(0, 1 - (r + m) / NEED);
          ma = -base;
          al = -(loss - base) * w.decline;
        }
      }
    }
    rows.push({ k, v, cap, room: room * sat, c: { tr, sp, al, ma, vl, cb, ev: 0, ex: 0 } });
  }
  // Schwerpunkt (Wunsch Pascal 13.12.2026): ein gewählter Wert bekommt einen Teil des Trainingszuwachses
  // der übrigen Werte – er steigt um so viel schneller, wie die anderen zusammen langsamer steigen.
  const focus = !inj ? d.tF : undefined;
  const fr = focus ? rows.find((x) => x.k === focus) : undefined;
  if (fr) {
    const others = rows.reduce((a, x) => a + (x !== fr && x.c.tr > 0 ? x.c.tr : 0), 0);
    const extra = others * FOCUS_SHARE * fr.room;
    if (extra > 0) {
      const keep = 1 - extra / others;
      for (const x of rows) if (x !== fr && x.c.tr > 0) x.c.tr *= keep;
      fr.c.tr += extra;
    }
  }
  // Zweiter Durchgang: Konten buchen, ganze Punkte auszahlen.
  for (const { k, v, cap, c } of rows) {
    const { tr, sp, al, ma, vl, cb } = c;
    const delta = tr + sp + al + ma + vl + cb;
    if (Math.abs(delta) < 1e-6) continue;
    if (tr + sp > 0) season[k] = r3((season[k] ?? 0) + tr + sp);
    let a = (acc[k] ?? 0) + delta;
    let cur = v;
    while (a >= 1 && cur < Math.min(99, cap)) { cur++; a -= 1; }
    while (a <= -1 && cur > 1) { cur--; a += 1; }
    // Am Deckel bleibt höchstens knapp ein Punkt im Konto.
    a = Math.max(-0.999, Math.min(0.999, a));
    acc[k] = r3(a);
    if (cur !== v) {
      p.attributes[k] = cur;
      const causes: [TCause, number][] = [['tr', tr], ['sp', sp], ['al', al], ['ma', ma], ['vl', vl], ['cb', cb]];
      const dir = Math.sign(cur - v);
      const main = causes.filter(([, x]) => Math.sign(x) === dir).sort((a1, b1) => Math.abs(b1[1]) - Math.abs(a1[1]))[0]?.[0] ?? (dir > 0 ? 'tr' : 'al');
      changes.push({ d: w.date, k, v: cur - v, c: main, to: cur });
    }
  }
  if (Object.keys(back).length) d.tB = back; else delete d.tB;
  for (const k of Object.keys(acc) as AttributeKey[]) if (Math.abs(acc[k] ?? 0) < 0.0005) delete acc[k];
  if (w.log && changes.length) {
    const log = (d.tLog ??= []);
    log.push(...changes);
    if (log.length > 80) log.splice(0, log.length - 80);
  } else if (!w.log && d.tLog) delete d.tLog;
  return changes;
}

/** Neue Saison: Sättigung zurücksetzen. */
export function resetSeasonGain(p: Player): void { delete p.development.tS; }

/**
 * Einmalige Gutschrift in Stärkepunkten (Trainingslager, Halle, Mentor, Juwel …): wird auf die
 * Konten der Positionswerte verteilt (Schlüsselwerte doppelt) – ganze Punkte zahlen sofort aus.
 * Rückgabe: sichtbare Änderungen.
 */
export function creditStrength(p: Player, v: number, date = '', log = false): AttrChange[] {
  if (!v) return [];
  const w = weightsFor(p.naturalPosition) as Partial<Record<AttributeKey, number>>;
  const keys = (Object.keys(w) as AttributeKey[]).filter((k) => (w[k] ?? 0) > 0 && !SKIP.has(k));
  const wsum = keys.reduce((a, k) => a + (w[k] ?? 0), 0);
  if (!wsum) return [];
  // Stärke ≈ gewichtetes Mittel: v Stärkepunkte = v Punkte auf jedem gewichteten Wert.
  const acc = (p.development.tAcc ??= {});
  const out: AttrChange[] = [];
  for (const k of keys) {
    let a = (acc[k] ?? 0) + v;
    let cur = p.attributes[k] ?? 50;
    const old = cur;
    const cap = v > 0 ? attrCap(p, k, 99) : 99;
    while (a >= 1 && cur < Math.min(99, cap)) { cur++; a -= 1; }
    while (a <= -1 && cur > 1) { cur--; a += 1; }
    acc[k] = r3(Math.max(-0.999, Math.min(0.999, a)));
    if (cur !== old) { p.attributes[k] = cur; out.push({ d: date, k, v: cur - old, c: 'ex', to: cur }); }
  }
  if (log && out.length) { const l = (p.development.tLog ??= []); l.push(...out); if (l.length > 80) l.splice(0, l.length - 80); }
  return out;
}

/** Ein Wert und sein Konto: wohin der Plan ihn diese Woche treibt (für die Trainingsseite). */
export function accountOf(p: Player, k: AttributeKey): number { return p.development.tAcc?.[k] ?? 0; }

/**
 * Fortschrittsmaß für Berichte (Trainerstab-Quartal, Trainingslager): Summe aller Werte samt
 * Kontoständen, grob in Stärkepunkten (÷ 10). Ersetzt die alten Entwicklungspunkte.
 */
export function devProgress(p: Player): number {
  let s = 0;
  for (const v of Object.values(p.attributes)) s += typeof v === 'number' ? v : 0;
  for (const v of Object.values(p.development?.tAcc ?? {})) s += v ?? 0;
  return Math.round(s * 10) / 100;
}

/** Werte, die als Schwerpunkt im Training gewählt werden können (Schlüsselwerte zuerst). */
export function focusKeys(p: Player): AttributeKey[] {
  const gk = p.naturalPosition === 'TW';
  const ord: Record<Role, number> = { key: 0, sek: 1, other: 2 };
  return (Object.keys(p.attributes) as AttributeKey[])
    .filter((k) => !SKIP.has(k) && (gk || !GK_KEYS.has(k)) && groupOf(k) !== 'charakter' && groupOf(k) !== 'fest')
    .sort((a, b) => ord[roleOf(p, a)] - ord[roleOf(p, b)]);
}

/** Schwerpunkt-Werte gruppiert für die Auswahl (Training › Individuelle Spieler › Reiter Fähigkeit), feste Reihenfolge. */
export function focusGroups(p: Player): { id: string; label: string; keys: AttributeKey[] }[] {
  const keys = focusKeys(p);
  const pick = (f: (k: AttributeKey) => boolean) => keys.filter(f);
  const out = [
    { id: 'torwart', label: 'Torwart', keys: pick((k) => GK_KEYS.has(k)) },
    { id: 'technik', label: 'Technik', keys: pick((k) => !GK_KEYS.has(k) && groupOf(k) === 'technik') },
    { id: 'koerper', label: 'Körper', keys: pick((k) => !GK_KEYS.has(k) && (groupOf(k) === 'tempo' || groupOf(k) === 'kraft')) },
    { id: 'kopf', label: 'Kopf', keys: pick((k) => !GK_KEYS.has(k) && groupOf(k) === 'kopf') },
  ];
  return out.filter((x) => x.keys.length);
}
