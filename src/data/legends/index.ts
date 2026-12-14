// Aktive Liste der Starspieler. Der eingebaute Datensatz liefert BUILTIN_LEGENDS;
// ein eigener Datensatz ersetzt die Liste in place (data/dataset/apply.ts).
import { LEGENDS_A } from './list1';
import { LEGENDS_B } from './list2';
import { LEGENDS_C } from './list3';
import { LEGENDS_D } from './list4';
import { LEGENDS_E } from './list5';
import { LEGENDS_F } from './list6';
import { LEGENDS_G } from './list7';
import { LEGENDS_H } from './list8';
import { LEGENDS_I } from './list9';
import { LEGENDS_J } from './list10';
import { starsOf, type LegendDef } from './types';
import { BUILTIN_CAREERS } from './careers';
import { parseCareer } from './career';
import { SQUAD_LEGENDS, SQUAD_PATCH, withBundesliga, withHistoryCareer } from './squads';
import { patchDef } from './squads/format';
import { withUnknownFill } from './squads/unknownFill';

export * from './types';
export * from './career';

/** Eingebaute Liste; jeder Eintrag trägt seine Sterne (ältere Einträge: aus dem Potenzial abgeleitet, gleiche Werte). */
export const BUILTIN_LEGENDS: LegendDef[] = [...LEGENDS_A, ...LEGENDS_B, ...LEGENDS_C, ...LEGENDS_D, ...LEGENDS_E, ...LEGENDS_F, ...LEGENDS_G, ...LEGENDS_H, ...LEGENDS_I, ...LEGENDS_J].map((d) => (d.stars != null ? d : { ...d, stars: starsOf(d) }))
  .map((d) => (BUILTIN_CAREERS[d.id] && !d.career ? { ...d, career: parseCareer(BUILTIN_CAREERS[d.id]) } : d))
  // Echte Kader ab 2022: bestehende Starspieler ergänzen, neue Kaderspieler anhängen (squads/).
  .map((d) => (SQUAD_PATCH[d.id] ? patchDef(d, SQUAD_PATCH[d.id]) : d))
  .concat(SQUAD_LEGENDS)
  // Bundesliga 2025/26 und 2026/27: Abgleich mit den echten Kadern (Vertrag, Gehalt, Stärke, Stärken) gilt zuletzt.
  .map(withBundesliga)
  // Laufbahn 1975–2021 aus den echten Kadern vor die Laufbahn ab 2022 (nur Kaderspieler, die erst später beginnen).
  .map(withHistoryCareer)
  // Stationen „?“ (Verein unbekannt) aus Wikidata nachgetragen (squads/unknownFill.ts), zuletzt.
  .map(withUnknownFill);

/**
 * Die im laufenden Spiel gültige Liste (wird beim Anwenden eines Datensatzes ersetzt). Bis dahin teilt sie
 * die Einträge mit der eingebauten Liste (Leistung 12/2026: ≈ 27 000 Einträge nicht doppelt im Speicher);
 * `applyDataset` legt eigene Kopien an, bevor etwas daran geändert wird.
 */
export const LEGENDS: LegendDef[] = BUILTIN_LEGENDS.slice();

/** Ist die aktive Liste noch genau die eingebaute (gleiche Einträge, nichts angewendet)? */
export function legendsArePristine(): boolean {
  if (LEGENDS.length !== BUILTIN_LEGENDS.length) return false;
  for (let i = 0; i < LEGENDS.length; i++) if (LEGENDS[i] !== BUILTIN_LEGENDS[i]) return false;
  return true;
}

let byId: { n: number; first: LegendDef | undefined; last: LegendDef | undefined; m: Map<string, LegendDef> } | null = null;
/**
 * Eintrag nach Kennung. Zwischengespeichert (Wunsch Pascal: beliebig viele eigene Stars im Editor –
 * tausende Einträge dürfen den Jahreslauf nicht bremsen); neu aufgebaut, wenn der Datensatz die
 * Liste ersetzt oder verlängert.
 */
export function legendById(id: string): LegendDef | undefined {
  const n = LEGENDS.length, first = LEGENDS[0], last = LEGENDS[n - 1];
  if (!byId || byId.n !== n || byId.first !== first || byId.last !== last) {
    const m = new Map<string, LegendDef>();
    for (const l of LEGENDS) if (!m.has(l.id)) m.set(l.id, l);
    byId = { n, first, last, m };
  }
  const hit = byId.m.get(id);
  if (!hit || hit.id === id) return hit;
  byId = null; // Kennung wurde an Ort und Stelle geändert
  return LEGENDS.find((l) => l.id === id);
}

/**
 * Ältere Datensätze (vor Sternen bzw. Laufbahnen gespeichert): fehlende Sterne und Laufbahnen aus der
 * eingebauten Liste ergänzen (gleiche Kennung), sonst Sterne aus dem Potenzial. Eine bewusst geleerte
 * Laufbahn (`career: []`) bleibt leer. Rückgabe: etwas ergänzt.
 */
export function completeLegends(list: LegendDef[]): boolean {
  let n = 0;
  const b = new Map(BUILTIN_LEGENDS.map((x) => [x.id, x]));
  for (const l of list) {
    if (!l || typeof l !== 'object') continue;
    const o = b.get(l.id);
    if (l.stars == null) { l.stars = o?.stars ?? starsOf(l); n++; }
    if (l.career === undefined && o?.career?.length) { l.career = JSON.parse(JSON.stringify(o.career)); n++; }
  }
  return n > 0;
}
