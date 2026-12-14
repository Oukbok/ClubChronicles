// Ligaansehen mit unteren Ligen (game/leagueRepTiers.ts, Wunsch Pascal 14.12.2026): Prüft an den Vorlagen 1980 und 2030,
// dass jede Ebene unter der darüber liegt, die deutsche 2. Liga vor kleinen ersten Ligen steht und die Plätze grob
// den Opta-Ranglisten 2024/25 entsprechen (englische 2. Liga Top 12, deutsche 2. Liga Platz 10–25).
//   npm run test:leaguerep-tiers
import { readFileSync } from 'node:fs';
import lz from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import type { Game } from '../src/game/state';
import { leagueRepRows } from '../src/game/leagueRepTable';
import { countryRepBoard } from '../src/game/countryRepBoard';
import { leagueRepInfo2 } from '../src/game/leagueRepInfo';
import { startLeagueRep, leagueRepHook } from '../src/game/leagueRepGame';

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) { fails++; console.log('FEHLER: ' + msg); } else console.log('ok   ' + msg); };
for (const name of ['test-1980', 'test-2030']) {
  const txt = readFileSync(`public/saves/${name}.txt`, 'utf8');
  let g = (JSON.parse(txt.startsWith('LZ1:') ? lz.decompressFromUTF16(txt.slice(4))! : txt) as { game: Game }).game;
  const r = prepareLoadedGame(g as never) as unknown as Game | undefined; if (r && (r as Game).calendar) g = r;
  const rows = leagueRepRows(g);
  const lower = rows.filter((x) => x.tier > 1);
  console.log(`== ${name} (${g.season}): ${rows.length} Ligen, davon ${lower.length} untere`);
  ok(lower.length >= 30, `${name}: mindestens 30 untere Ligen`);
  ok(rows.every((x) => Number.isFinite(x.rep) && x.rep >= 0 && x.rep <= 100), `${name}: alle Werte 0–100`);
  ok(new Set(rows.map((x) => x.key)).size === rows.length, `${name}: Zeilenschlüssel eindeutig`);
  const byC = new Map<string, number[]>();
  for (const x of rows) { const a = byC.get(x.country) ?? []; a[x.tier] = x.rep; byC.set(x.country, a); }
  ok([...byC.values()].every((a) => a.every((v, t) => t <= 1 || v < a[t - 1])), `${name}: jede Ebene unter der darüber`);
  const idx = (k: string) => rows.findIndex((x) => x.key === k) + 1;
  const ger2 = rows.find((x) => x.home && x.tier === 2);
  ok(!!ger2 && ger2.rep > (rows.find((x) => x.key === 'Somalia')?.rep ?? 0), `${name}: deutsche 2. Liga vor Somalia (${ger2?.rep})`);
  ok(rows.filter((x) => x.own).length === 1, `${name}: genau eine eigene Liga markiert`);
  ok(countryRepBoard(g).length === rows.filter((x) => x.tier === 1).length, `${name}: Reiter Ruf zeigt nur 1. Ligen`);
  if (name === 'test-2030') {
    ok(idx('England#2') <= 12, `${name}: englische 2. Liga Top 12 (Platz ${idx('England#2')})`);
    const gi = rows.indexOf(ger2!) + 1;
    ok(gi >= 10 && gi <= 25, `${name}: deutsche 2. Liga Platz 10–25 (Platz ${gi})`);
    ok(idx('Italien#2') >= 12 && idx('Italien#2') <= 30, `${name}: italienische 2. Liga Platz 12–30 (Platz ${idx('Italien#2')})`);
  }
  // Rechte Box (Wunsch Pascal 14.12.2026): Infos für jede Zeile, Ursachen je Saison mit „Entwicklung der Ligen“.
  ok(rows.every((x) => { const i = leagueRepInfo2(g, x); return i.curve.length > 0 && i.drivers.length > 0 && i.drivers.every((d) => d.seasons.length === 5); }), `${name}: Box-Infos für alle Zeilen`);
  if (name === 'test-1980') {
    g.leagueRepMode = 'historic';
    startLeagueRep(g, 1975);
    const hook = leagueRepHook(g)!;
    for (let y = 1976; y <= 1980; y++) hook(y);
    const es = g.world!.countries['Spanien'];
    ok((es.repWhy ?? []).length === 5, `${name}: Ursachen für 5 Saisons festgehalten`);
    const sum = (es.repWhy ?? []).reduce((a, w) => a + w[1] + w[2] + w[3] + w[4] + w[5], 0);
    ok(Math.abs(sum - (es.rep! - (es.repStart ?? es.rep!))) < 1, `${name}: Ursachen ergeben die Veränderung (${sum.toFixed(1)})`);
    const row = leagueRepRows(g).find((x) => x.key === 'Spanien')!;
    const drv = leagueRepInfo2(g, row).drivers;
    ok(drv.length === 5 && drv.some((d) => d.seasons.some((s) => s.v !== 0)), `${name}: Box zeigt die Ursachen je Saison (${drv.map((d) => d.label).join(', ')})`);
  }
}
console.log(fails ? `${fails} Fehler` : 'OK');
process.exit(fails ? 1 : 0);
