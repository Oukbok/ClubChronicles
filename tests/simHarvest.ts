// =============================================================================
// HARVEST=datei.json: sammelt während der Simulation alle Texte des Spielstands
// (Postfach, Presse, Ereignisse, Verläufe …) – Grundlage für die Sprachprüfung
// `node scripts/run-ts.mjs tests/i18n-harvest-check.ts datei.json [sprache]`.
// Wöchentlich alle Bereiche außer den großen Stammdaten, zum Saisonende alles.
// =============================================================================
import { writeFileSync } from 'node:fs';
import type { Game } from '../src/game/state';

const seen = new Map<string, string>(); // Text → erster Fundort (oberster Schlüssel.Feld)
const HEAVY = new Set(['players', 'clubs', 'simClubs', 'worldPlayers', 'world', 'retired', 'staff', 'staffPool']);
const TEXTY = /[A-Za-zÄÖÜäöüß]{3,}/;
const IDLIKE = /^[a-z0-9_\-.:|/#~]+$/i;

function walk(v: unknown, where: string, depth: number): void {
  if (typeof v === 'string') {
    if (v.length < 4 || v.length > 4000 || !TEXTY.test(v) || (IDLIKE.test(v) && !v.includes(' '))) return;
    if (!seen.has(v)) seen.set(v, where);
    return;
  }
  if (!v || typeof v !== 'object' || depth > 14) return;
  if (Array.isArray(v)) { for (const x of v) walk(x, where, depth + 1); return; }
  for (const [k, x] of Object.entries(v as Record<string, unknown>)) walk(x, depth < 2 ? `${where}.${k}` : where, depth + 1);
}

export function harvest(g: Game, full: boolean): void {
  for (const [k, v] of Object.entries(g as unknown as Record<string, unknown>)) {
    if (!full && HEAVY.has(k)) continue;
    walk(v, k, 0);
  }
}

export function harvestWrite(file: string): void {
  const out: Record<string, string> = {};
  for (const [t, w] of seen) out[t] = w;
  writeFileSync(file, JSON.stringify(out, null, 0));
  console.log(`   HARVEST ${seen.size} Texte → ${file}`);
}
