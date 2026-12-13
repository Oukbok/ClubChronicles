// =============================================================================
// Fairness der Spielernoten je Position (engine/match/rating.ts):
//   node scripts/run-ts.mjs tests/gradeFairBench.ts [spiele je Stand] [stände]
//   stände = Komma-Liste aus new (Spielstart 1975) und Test-Vorlagen (1980 … 2030), Standard new,1990,2000,2020,2030
// Je Position (TW, IV, AV, DM, ZM, OM, Flügel im Mittelfeld FM / im Angriff FA, ST) über alle Stände: Mittel, Streuung, Anteil sehr guter
// (≥ 7,5 / ≥ 8,5) und sehr schlechter (≤ 3,0 / ≤ 2,0) Noten, Spieler des Spiels, Note je Stärke-Band und
// „bereinigte“ Abweichung bei gleicher Stärke (Rest nach Ausgleich über die Stärke relativ zum Spiel).
// Gewertet werden nur Startelf-Spieler mit voller Spielzeit (Kurzeinsätze bleiben absichtlich nahe 5).
// JSON=datei schreibt die Zahlen zusätzlich als JSON (Vorher/Nachher-Vergleich).
// =============================================================================
import { readFileSync, writeFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { migrateValueSet2 } from '../src/game/valueSet2Migration';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { grade, gradeParts, GRADE_BUCKET, POS_CAL, type GradeBucket } from '../src/engine/match/rating';
import { finishMatch } from '../src/engine/match/finish';

const N = Number(process.argv[2] ?? 600);
// CAL='{"TW":{"base":0.1,"k":1.1}}' überschreibt den Ausgleich je Position (zum Einmessen).
if (process.env.CAL) for (const [k, v] of Object.entries(JSON.parse(process.env.CAL))) Object.assign((POS_CAL as any)[k], v);
const SAVES = (process.argv[3] ?? 'new,1990,2000,2020,2030').split(',');
let seed = Number(process.env.SEED ?? 7); // SEED=… für eine unabhängige Gegenprobe
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Flügel getrennt nach Mittelfeld (RM/LM) und Angriff (RA/LA), weil die Engine sie verschiedenen Mannschaftsteilen zuordnet.
const BUCKETS = ['TW', 'IV', 'AV', 'DM', 'ZM', 'OM', 'FM', 'FA', 'ST'] as const;
type Bucket = GradeBucket;
const BUCKET = GRADE_BUCKET;

interface Row { b: Bucket; save: string; rel: number; g: number; motm: boolean; sc: number; si: number; te: number; da: number; gp: number; cl: number }
const rows: Row[] = [];

function loadGame(name: string): any {
  if (name === 'new') return createNewGame({
    managedClubId: 'mgl',
    manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  });
  const raw = readFileSync(`public/saves/test-${name}.txt`, 'utf8');
  const d = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
  const game = d.game ?? d.state ?? d;
  setEraYear(Number(game.calendar.currentDate.slice(0, 4)));
  migrateValueSet2(game);
  return game;
}

for (const sv of SAVES) {
  const t0 = Date.now();
  const g = loadGame(sv);
  // Paarungen ähnlich starker Vereine (Nachbarn nach Ansehen) wie in einer Liga, dazu ab und zu ein Ungleichgewicht.
  const clubs = leagueClubs(g).filter((c) => c.playerIds.length >= 14).sort((a, b) => b.reputation - a.reputation);
  const year = Number(g.calendar.currentDate.slice(0, 4));
  setEraYear(year);
  for (let i = 0; i < N; i++) {
    const hi = Math.floor(Math.random() * clubs.length);
    const gap = Math.random() < 0.85 ? 1 + Math.floor(Math.random() * 8) : 9 + Math.floor(Math.random() * 30);
    const ai = Math.min(clubs.length - 1, Math.max(0, hi + (Math.random() < 0.5 ? gap : -gap)));
    if (ai === hi) continue;
    const sim = new MatchSim(clubs[hi], clubs[ai], g.players, { year, seed: i * 977 + 13 + Number(process.env.SEED ?? 0) * 100003, humanClubIds: [] });
    sim.runToEnd();
    const out = finishMatch(sim, {});
    const motm = out.result.manOfTheMatchId;
    const starters = [...sim.home.players, ...sim.away.players].filter((m) => m.started);
    const avgBase = starters.reduce((s, m) => s + m.base, 0) / Math.max(1, starters.length);
    for (const m of starters) {
      if (m.minuteOut !== null || m.sentOff) continue; // nur volle Spielzeit (Platzverweise verzerren)
      const p = gradeParts(sim, m);
      rows.push({ b: BUCKET[m.pos], save: sv, rel: m.base - avgBase, g: grade(sim, m), motm: m.id === motm, sc: p.scenes, si: p.silent, te: p.team, da: p.day, gp: m.gkPrev ?? 0, cl: m.claims ?? 0 });
    }
  }
  console.error(`${sv} (${year}): ${N} Spiele in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2))); };
const pct = (xs: number[], f: (x: number) => boolean) => xs.filter(f).length / Math.max(1, xs.length) * 100;
const f2 = (x: number) => x.toFixed(2);
const f1 = (x: number) => x.toFixed(1);

// Gerade Note ~ Stärke relativ zum Spiel je Stand (alle Positionen gemeinsam): Rest je Position = Vorteil bei gleicher Stärke.
const ys = rows.map((r) => r.g);
const my = mean(ys);
const fits = new Map<string, [number, number, number]>();
for (const s of SAVES) {
  const rs = rows.filter((r) => r.save === s);
  const mx = mean(rs.map((r) => r.rel)), mys = mean(rs.map((r) => r.g));
  const b = rs.reduce((a, r) => a + (r.rel - mx) * (r.g - mys), 0) / Math.max(1e-9, rs.reduce((a, r) => a + (r.rel - mx) ** 2, 0));
  fits.set(s, [mx, mys, b]);
}
const fit = (r: Row) => { const [mx, mys, b] = fits.get(r.save)!; return mys + b * (r.rel - mx); };
const slope = mean([...fits.values()].map((f) => f[2]));

const BANDS: [string, (x: number) => boolean][] = [
  ['≤ −6', (x) => x <= -6], ['−6…−2', (x) => x > -6 && x <= -2], ['−2…+2', (x) => x > -2 && x < 2], ['+2…+6', (x) => x >= 2 && x < 6], ['≥ +6', (x) => x >= 6],
];

const json: any = { n: rows.length, slope, byPos: {} };
console.log(`${rows.length} Noten (Startelf, volle Spielzeit) aus ${SAVES.join(', ')} · Mittel ${f2(my)} ±${f2(sd(ys))} · Note je Stärkepunkt ${slope.toFixed(3)}`);
console.log('Pos.     Anz.   Mittel  Streu  ≥7,5%  ≥8,5%  ≤3,0%  ≤2,0%  SdS%   Rest   Steig. | Szenen still  Mannsch Tagesf');
const rests: number[] = [], tops: number[] = [], flops: number[] = [];
for (const b of BUCKETS) {
  const rs = rows.filter((r) => r.b === b);
  const gs = rs.map((r) => r.g);
  const rest = mean(rs.map((r) => r.g - fit(r)));
  // Steigung innerhalb der Position (je Stand zentriert): wie stark zählt die eigene Stärke?
  const cx = rs.map((r) => r.rel - fits.get(r.save)![0]), cy = rs.map((r) => r.g - fit(r));
  const mcx = mean(cx), mcy = mean(cy);
  const pslope = slope + cx.reduce((a, x, i) => a + (x - mcx) * (cy[i] - mcy), 0) / Math.max(1e-9, cx.reduce((a, x) => a + (x - mcx) ** 2, 0));
  const top = pct(gs, (x) => x >= 7.5), flop = pct(gs, (x) => x <= 3);
  rests.push(rest); tops.push(top); flops.push(flop);
  const o = { n: rs.length, mean: mean(gs), sd: sd(gs), top75: top, top85: pct(gs, (x) => x >= 8.5), flop3: flop, flop2: pct(gs, (x) => x <= 2), motm: pct(rs.map((r) => (r.motm ? 1 : 0)), (x) => x === 1), rest, slope: pslope,
    bands: Object.fromEntries(BANDS.map(([k, f]) => { const bs = rs.filter((r) => f(r.rel)).map((r) => r.g); return [k, { n: bs.length, mean: mean(bs), top75: pct(bs, (x) => x >= 7.5), flop3: pct(bs, (x) => x <= 3) }]; })),
    bySave: Object.fromEntries(SAVES.map((s) => [s, mean(rs.filter((r) => r.save === s).map((r) => r.g - fit(r)))])),
  };
  (o as any).resSd = sd(cy);
  // Ränder bei gleicher Stärke: Note mindestens 2 Punkte über bzw. unter dem Erwartungswert für diese Stärke
  (o as any).hi2 = pct(cy, (x) => x >= 2); (o as any).lo2 = pct(cy, (x) => x <= -2);
  json.byPos[b] = o;
  console.log(`${b.padEnd(7)} ${String(rs.length).padStart(6)}  ${f2(o.mean)}   ${f2(o.sd)}  ${f1(o.top75).padStart(5)}  ${f1(o.top85).padStart(5)}  ${f1(o.flop3).padStart(5)}  ${f1(o.flop2).padStart(5)}  ${f1(o.motm).padStart(5)}  ${(rest >= 0 ? '+' : '') + f2(rest)}  ${pslope.toFixed(3)} | ${f2(mean(rs.map((r) => r.sc))).padStart(6)} ${f2(mean(rs.map((r) => r.si))).padStart(5)} ${f2(mean(rs.map((r) => r.te))).padStart(6)} ${f2(mean(rs.map((r) => r.da))).padStart(6)}`);
}
console.log('\nStärke relativ zum Spiel je Position (Mittel ± Streuung): ' + BUCKETS.map((b) => { const r = rows.filter((x) => x.b === b).map((x) => x.rel); return `${b} ${f1(mean(r))}±${f1(sd(r))}`; }).join(' · '));
console.log('\nMittel je Stärke-Band (Stärke relativ zum Schnitt der 22 Startspieler), in Klammern Anteil ≥ 7,5 %:');
console.log('Pos.    ' + BANDS.map(([k]) => k.padStart(14)).join(''));
for (const b of BUCKETS) console.log(b.padEnd(8) + BANDS.map(([k]) => { const x = json.byPos[b].bands[k]; return x.n < 30 ? '–'.padStart(14) : `${f2(x.mean)} (${f1(x.top75)})`.padStart(14); }).join(''));
{ const tw = rows.filter((r) => r.b === 'TW');
  console.log('Torwart je Band: verhinderte Tore / abgefangene Flanken: ' + BANDS.map(([k, f]) => { const x = tw.filter((r) => f(r.rel)); return `${k} ${f2(mean(x.map((r) => r.gp)))}/${f2(mean(x.map((r) => r.cl)))}`; }).join(' · ')); }
if (process.env.DIAG) for (const sv of SAVES) { const tw = rows.filter((r) => r.b === 'TW' && r.save === sv); const gx = tw.map((r) => r.gp), rx = tw.map((r) => r.rel); const mg = mean(gx), mr = mean(rx);
  const cov = mean(tw.map((r) => (r.gp - mg) * (r.rel - mr))); console.log(`  ${sv}: gp ${f2(mg)} ±${f2(sd(gx))} · je Stärkepunkt ${(cov / sd(rx) ** 2).toFixed(4)} · r ${(cov / sd(rx) / sd(gx)).toFixed(2)}`); }
console.log('\nRest bei gleicher Stärke je Stand:');
console.log('Pos.    ' + SAVES.map((s) => s.padStart(8)).join(''));
for (const b of BUCKETS) console.log(b.padEnd(8) + SAVES.map((s) => { const v = json.byPos[b].bySave[s]; return ((v >= 0 ? '+' : '') + f2(v)).padStart(8); }).join(''));
const spread = (a: number[]) => Math.max(...a) - Math.min(...a);
json.spread = { rest: spread(rests), top75: spread(tops), flop3: spread(flops) };
console.log(`\nSpanne zwischen den Positionen: Rest ${f2(spread(rests))} Notenpunkte · Anteil ≥ 7,5 ${f1(spread(tops))} %-Punkte · Anteil ≤ 3,0 ${f1(spread(flops))} %-Punkte`);
// Vorschlag für den nächsten Ausgleich: Rest abziehen, Streuung (bei gleicher Stärke) auf den Schnitt bringen.
const tgtSd = mean(BUCKETS.map((b) => json.byPos[b].resSd));
const next = Object.fromEntries(BUCKETS.map((b) => { const c = POS_CAL[b], o = json.byPos[b];
  const k = Math.round(c.k * Math.pow(tgtSd / o.resSd, 0.8) * 100) / 100;
  return [b, { base: Math.round((c.base - o.rest / c.k) * 100) / 100, k }]; }));
console.log('Streuung bei gleicher Stärke: ' + BUCKETS.map((b) => `${b} ${f2(json.byPos[b].resSd)}`).join(' · '));
console.log('Bei gleicher Stärke ≥ 2 Punkte besser / schlechter als erwartet (%): ' + BUCKETS.map((b) => `${b} ${f1(json.byPos[b].hi2)}/${f1(json.byPos[b].lo2)}`).join(' · '));
console.log('Vorschlag CAL=' + JSON.stringify(next));
json.cal = POS_CAL;
if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(json, null, 1));
