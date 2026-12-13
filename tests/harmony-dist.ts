// Verteilung der Harmonie-Stufen in den Test-Vorlagen (eigener Verein + KI-Vereine).
// node scripts/run-ts.mjs tests/harmony-dist.ts [vorlagen…]  (Standard: alle sechs)
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { lineupHarmony } from '../src/game/harmonyGame';
import { pairTuple, validHarmony, GRADE_LABEL, type HarmonyGrade } from '../src/engine/harmony';
import type { Game } from '../src/game/state';
import type { Club } from '../src/types';

const names = process.argv.slice(2).length ? process.argv.slice(2) : ['1980', '1990', '2000', '2010', '2020', '2030'];
const GR: HarmonyGrade[] = ['blind', 'gut', 'okay', 'fremd', 'reibung'];
const pct = (n: number, t: number) => (t ? Math.round(100 * n / t) : 0);
const row = (d: Record<string, number>) => { const t = GR.reduce((s, g) => s + (d[g] ?? 0), 0); return GR.map((g) => `${GRADE_LABEL[g]} ${String(pct(d[g] ?? 0, t)).padStart(2)} %`).join(' · '); };
const all: Record<string, number> = {}, allAi: Record<string, number> = {};
for (const n of names) {
  const txt = readFileSync(`public/saves/test-${n}.txt`, 'utf8');
  const raw = JSON.parse(txt.startsWith('LZ1:') ? decompressFromUTF16(txt.slice(4)) : txt);
  const g: Game = raw.game ?? raw;
  prepareLoadedGame(g);
  const own = g.managedClubId;
  const lg = g.clubs[own].leagueId;
  const dOwn: Record<string, number> = {}, dAi: Record<string, number> = {};
  const byGames: Record<string, Record<string, number>> = {};
  let effOwn = 0, effAi = 0, nAi = 0;
  const parts = { play: 0, past: 0, personal: 0, n: 0 };
  let spark = 0, sparkGood = 0;
  for (const c of Object.values(g.clubs) as Club[]) {
    if (c.guest || (c.playerIds?.length ?? 0) < 11 || c.leagueId !== lg) continue;
    const lh = lineupHarmony(g, c.id);
    const d = c.id === own ? dOwn : dAi;
    for (const p of lh.pairs) {
      d[p.grade] = (d[p.grade] ?? 0) + 1;
      const t = validHarmony(c.harmony) ? pairTuple(c.harmony, p.a, p.b) : undefined;
      const gm = t ? t[0] / 10 : 0;
      const b = gm < 5 ? '<5' : gm < 20 ? '5-19' : gm < 50 ? '20-49' : gm < 100 ? '50-99' : '100+';
      (byGames[b] ??= {})[p.grade] = (byGames[b][p.grade] ?? 0) + 1;
      if (p.reasons.some((r) => r.includes('Draht'))) { spark++; if (p.grade === 'gut' || p.grade === 'blind') sparkGood++; }
      parts.play += p.parts.play; parts.past += p.parts.past; parts.personal += p.parts.personal; parts.n++;
    }
    if (c.id === own) effOwn = lh.effectPct; else { effAi += lh.effectPct; nAi++; }
  }
  for (const g2 of GR) { all[g2] = (all[g2] ?? 0) + (dOwn[g2] ?? 0) + (dAi[g2] ?? 0); allAi[g2] = (allAi[g2] ?? 0) + (dAi[g2] ?? 0); }
  console.log(`\n${n}  ${g.clubs[own].name}  (${g.calendar.currentDate})`);
  console.log(`  eigene Elf: ${row(dOwn)}  Wirkung ${effOwn} %`);
  console.log(`  KI (Liga):  ${row(dAi)}  Wirkung Ø ${(effAi / Math.max(1, nAi)).toFixed(2)} %`);
  console.log(`  Sofort-Draht: ${spark} von ${parts.n} Verbindungen (${pct(spark, parts.n)} %), davon Gut/Blind ${sparkGood}`);
  console.log(`  Bausteine Ø play ${Math.round(parts.play / parts.n)} past ${Math.round(parts.past / parts.n)} personal ${Math.round(parts.personal / parts.n)}`);
  for (const b of ['<5', '5-19', '20-49', '50-99', '100+']) if (byGames[b]) console.log(`  Spiele ${b.padEnd(6)}: ${row(byGames[b])}  (n=${GR.reduce((s, x) => s + (byGames[b][x] ?? 0), 0)})`);
}
console.log(`\nGESAMT alle: ${row(all)}`);
console.log(`GESAMT KI:   ${row(allAi)}`);
