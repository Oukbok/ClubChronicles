// Echte Kader 2022–2026 aller ersten Ligen Europas (Wunsch Pascal 12.12.2026): Arbeitsdaten für process.ts aus dem Repo
// (Herkünfte, Länder, bestehende Einträge mit Laufbahn, Stärke der zugeordneten Vereine je Spielstart 2022–2026).
// Aufruf: WORK=<ordner mit tm2game-eu.json> node scripts/run-ts.mjs scripts/squads/europe/export.ts
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { ORIGINS } from '../../../src/data/origins';
import { BUILTIN_LEGENDS, LEGEND_COUNTRIES } from '../../../src/data/legends';
import { createNewGame } from '../../../src/game/newGame';
import { WP_FIELD as W } from '../../../src/game/worldPool';

const WORK = process.env.WORK ?? 'eu-work';
mkdirSync(WORK, { recursive: true });

const origins: Record<string, { nat: string; first: string[] }> = {};
const corigin: Record<string, string> = {};
for (const o of Object.values(ORIGINS) as any[]) { origins[o.id] = { nat: o.nationality, first: o.first }; corigin[o.nationality] ??= o.id; }
const legends = BUILTIN_LEGENDS.map((l: any) => ({ id: l.id, f: l.firstName, l: l.lastName, b: l.birth, c: l.country, sq: !!l.squad, car: (l.career ?? []).map((s: any) => [s.from, s.club, s.loan ? 1 : 0, s.youth ? 1 : 0]), r: l.ratings ?? {} }));
writeFileSync(`${WORK}/exp.json`, JSON.stringify({ origins, corigin, countries: LEGEND_COUNTRIES, legends }));

const ids = [...new Set(Object.values(JSON.parse(readFileSync(`${WORK}/tm2game-eu.json`, 'utf8')) as Record<string, string>))].filter((x) => x !== '?');
const top = (xs: number[]) => { const s = [...xs].sort((a, b) => b - a).slice(0, 14); return s.length ? Math.round(s.reduce((a, b) => a + b, 0) / s.length * 10) / 10 : 0; };
const out: Record<string, Record<string, number>> = {};
for (let y = 2022; y <= 2026; y++) {
  const g: any = createNewGame({ managedClubId: 'fra', startYear: y, manager: { name: 'T', nationality: 'GER', birthYear: 1970, style: 'balanced', background: 'newcomer' }, difficulty: 'normal', realisticSquads: true, injuriesEnabled: true, speedMs: 0, legends: false } as any);
  const byClub = new Map<string, number[]>();
  for (const w of g.worldPool?.p ?? []) { if (w[W.youth]) continue; const c = String(w[W.club]); (byClub.get(c) ?? byClub.set(c, []).get(c)!).push(w[W.ov]); }
  const r: Record<string, number> = {};
  for (const id of ids) {
    const c = g.clubs[id] ?? g.clubs['w_' + id];
    r[id] = c ? top(c.playerIds.map((p: string) => g.players[p]?.overall ?? 0)) : top(byClub.get(id) ?? byClub.get('w_' + id) ?? []);
  }
  out[y] = r;
  console.log('Vereinsstärke', y, Object.values(r).filter((v) => v > 0).length, '/', ids.length);
}
writeFileSync(`${WORK}/clubstr.json`, JSON.stringify(out));
