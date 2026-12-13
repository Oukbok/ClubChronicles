// =============================================================================
// ERZEUGTE NATIONALSPIELER (Wunsch Pascal 12/2026: „Für Länder, die nicht
// ausreichend Spieler haben, müssen extra dafür Spieler generiert werden …
// Als Verein steht bei diesen ‚Spielt in der heimischen Liga‘.“)
// -----------------------------------------------------------------------------
// Rein abgeleitet, nichts im Spielstand: je Nation und Geburtsjahrgang zwei feste
// Spieler (ID `nf~<Nation>~<Jahrgang>~<Platz>`), Name, Position und Höchstwert aus
// einem Hash – derselbe Spieler trägt also über die Jahre denselben Namen, wird
// älter, steigt und fällt. Stärke um die Grundstärke der Nation (data/nationalTeams.ts),
// knapp darunter, wie bisher die Lücken einer Startelf (Grundstärke − 3).
// Sie kommen nur dazu, wenn die Spielwelt zu wenige Kandidaten hat (< FILL_MIN,
// < GK_MIN Torhüter): dann die besten so vieler wie fehlen. Hat das Land später
// echte Spieler (Weltspieler-Kader der Auslandsligen), verschwinden sie von selbst.
// =============================================================================
import type { Position } from '../../types';
import { NATION_BY_CODE, baseStrength } from '../../data/nationalTeams';
import { NATION_NAMES } from '../../data/worldNations';
import { nameListFor } from '../../data/nationNames';
import { originOfNat } from '../../data/origins';
import { BLOCKED_NAMES } from '../../data/namePools';
import { hashStr } from '../../engine/leagues';

/** Mindestzahl Kandidaten je Nation (Kader 26) und Torhüter. */
export const FILL_MIN = 26;
export const GK_MIN = 3;
/** Vereins-Kennung der erzeugten Spieler (kein Verein der Spielwelt). */
export const HOME_LEAGUE = '';
export const HOME_LEAGUE_TEXT = 'Spielt in der heimischen Liga';
export const isFillId = (id: string) => id.startsWith('nf~');

export interface FillCand { id: string; name: string; nat: string; pos: Position; ov: number; age: number; clubId: string; full: boolean; fill: true }

const FIELD: [Position, number][] = [['IV', 20], ['RV', 7], ['LV', 7], ['DM', 9], ['ZM', 14], ['OM', 8], ['RM', 5], ['LM', 5], ['RA', 5], ['LA', 5], ['MS', 15]];
const FIELD_SUM = FIELD.reduce((a, [, w]) => a + w, 0);
const h01 = (s: string) => (hashStr(s) % 100000) / 100000;

function fieldPos(u: number): Position {
  let x = u * FIELD_SUM;
  for (const [p, w] of FIELD) { if ((x -= w) < 0) return p; }
  return 'ZM';
}

/** Stärke im Alter aus dem Höchstwert (Anstieg bis 24, Plateau bis 30, dann Abfall). */
const ovAt = (peak: number, age: number) =>
  Math.round(age < 24 ? peak - (24 - age) * 1.6 : age > 30 ? peak - (age - 30) * 1.8 : peak);

/** Name eines erzeugten Spielers (fest je ID, Namenslisten der Nation). */
export function fillName(nat: string, id: string): string {
  const key = NATION_NAMES[nat];
  const list = key ? nameListFor(key) : (() => { const o = originOfNat(nat); return o ? { first: o.first, last: o.last } : nameListFor(undefined); })();
  for (let k = 0; k < 6; k++) {
    const f = list.first[hashStr(`${id}|f|${k}`) % list.first.length];
    const l = list.last[hashStr(`${id}|l|${k}`) % list.last.length];
    const n = `${f} ${l}`;
    if (f !== l && !BLOCKED_NAMES.has(n)) return n;
  }
  return `${list.first[0]} ${list.last[0]}`.trim();
}

let memo: { year: number; m: Map<string, FillCand[]> } = { year: -1, m: new Map() };
export function clearFillCache(): void { memo = { year: -1, m: new Map() }; }

/** Alle erzeugten Spieler einer Nation im Jahr (17 bis 34 Jahre, zwei je Jahrgang), beste zuerst. */
export function fillPool(nat: string, year: number): FillCand[] {
  if (memo.year !== year) memo = { year, m: new Map() };
  const hit = memo.m.get(nat);
  if (hit) return hit;
  const def = NATION_BY_CODE[nat];
  const base = def ? baseStrength(def, year) : 55;
  const off = hashStr(`${nat}|gk`) % 5;
  const out: FillCand[] = [];
  for (let born = year - 34; born <= year - 17; born++) {
    for (let slot = 0; slot < 2; slot++) {
      const id = `nf~${nat}~${born}~${slot}`;
      const gk = slot === 0 ? (born + off) % 5 === 0 : h01(`${id}|gk`) < 0.07;
      const pos: Position = gk ? 'TW' : fieldPos(h01(`${id}|p`));
      const peak = base - 7.5 + h01(`${id}|s`) * 8;
      const age = year - born;
      out.push({ id, name: fillName(nat, id), nat, pos, ov: Math.max(20, Math.min(92, ovAt(peak, age))), age, clubId: HOME_LEAGUE, full: false, fill: true });
    }
  }
  out.sort((a, b) => b.ov - a.ov);
  memo.m.set(nat, out);
  return out;
}

/** Erzeugte Spieler, die einer Nation mit `real` Kandidaten (davon `realGk` Torhüter) fehlen. */
export function fillFor(nat: string, year: number, real: number, realGk: number): FillCand[] {
  const needGk = Math.max(0, GK_MIN - realGk);
  const need = Math.max(0, FILL_MIN - real);
  if (!need && !needGk) return [];
  const pool = fillPool(nat, year);
  const gks = pool.filter((c) => c.pos === 'TW').slice(0, needGk);
  const field = pool.filter((c) => c.pos !== 'TW').slice(0, Math.max(0, need - gks.length));
  return [...gks, ...field];
}

/** Anzeige-Daten eines erzeugten Spielers zu einer ID (Name, Position, Stärke im Jahr). */
export function fillById(id: string, year: number): FillCand | null {
  if (!isFillId(id)) return null;
  const nat = id.split('~')[1];
  return fillPool(nat, year).find((c) => c.id === id) ?? null;
}
