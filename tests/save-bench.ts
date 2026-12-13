// Leistung mit den Test-Vorlagen (Runde 3): Vorlage laden, n Tage spielen wie load-hash.ts,
// je Tag die Rechenzeit, Wochen-Summen, Saisonwechsel (Tag mit dem Datumssprung auf den 1.7.),
// Heap nach GC zu Beginn/Ende, optional CPU-Profil (Eigenzeit je Funktion, Top-Liste).
//   node scripts/run-ts.mjs tests/save-bench.ts 0 (bündeln), dann
//   node --expose-gc --max-old-space-size=6000 test-output/save-bench.mjs [tage=60]   (run-ts gibt --expose-gc nicht weiter)
//   SAVE=public/saves/test-2030.txt · PROF=1 Eigenzeit-Top · TOP=40 · HASH=1 Hash am Ende
//   HEAPSNAP=pfad Heap-Schnappschuss am Ende · SIZES=1 Heap-Anteile der größten Spielstand-Felder
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Session } from 'node:inspector/promises';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { processDay, type DayUi } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import type { Game } from '../src/game/state';
import { startNextSeason } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';

let seed = 12345;
Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const gc = (globalThis as any).gc as (() => void) | undefined;
if (!gc) console.log('(ohne --expose-gc: Heap ohne Sammlung)');
const heap = () => { gc?.(); gc?.(); return process.memoryUsage().heapUsed / 1048576; };
const heap0 = heap();
const t0 = performance.now();
const g = (() => { const raw = readFileSync(process.env.SAVE ?? 'public/saves/test-2030.txt', 'utf8'); return JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game as Game; })();
const tParse = performance.now();
prepareLoadedGame(g);
const tPrep = performance.now();
(g as any).simAutoManage = true;
const ui: DayUi = { onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {}, onCupDraw: () => false, onCampEnd: () => true, onTransferWindow: () => true, onIndoorShow: () => false } as DayUi;
const tick = () => { if (!processDay(g, ui)) { const due = findOwnMatchDue(g); if (due) { quickSimOwnMatch(g, due); processDay(g, ui); } } };
const days = Number(process.argv[2] ?? 60);
console.log(`LOAD ${g.calendar.currentDate}  parse ${(tParse - t0).toFixed(0)} ms  prepare ${(tPrep - tParse).toFixed(0)} ms  heap ${heap0.toFixed(0)} → ${heap().toFixed(0)} MB`);

const session = process.env.PROF === '1' ? new Session() : null;
if (session) { session.connect(); await session.post('Profiler.enable'); await session.post('Profiler.setSamplingInterval', { interval: 500 }); await session.post('Profiler.start'); }

// PROFDAYS=2031-07-01,… CPU-Profil nur dieser Tage → /tmp/perf/day-<datum>.cpuprofile
const PROFDAYS = new Set((process.env.PROFDAYS ?? '').split(',').filter(Boolean));
const daySession = PROFDAYS.size || process.env.PROFSEASON ? new Session() : null; // PROFSEASON=1: Saisonwechsel → /tmp/perf/season.cpuprofile
if (daySession) { daySession.connect(); await daySession.post('Profiler.enable'); await daySession.post('Profiler.setSamplingInterval', { interval: 200 }); }
const times: number[] = []; const dates: string[] = []; let seasonMs = 0; let seasonDate = '';
for (let d = 1; d <= days; d++) {
  if (CalendarEngine.isSeasonOver(g.calendar)) {
    if (process.env.PROFSEASON && daySession) await daySession.post('Profiler.start');
    const s = performance.now(); startNextSeason(g); seasonMs = performance.now() - s; seasonDate = g.calendar.currentDate;
    if (process.env.PROFSEASON && daySession) { const { profile } = await daySession.post('Profiler.stop') as any; writeFileSync('/tmp/perf/season.cpuprofile', JSON.stringify(profile)); }
    console.log(`\nSEASON → ${seasonDate} ${seasonMs.toFixed(0)} ms`);
  }
  const profDay = PROFDAYS.has(g.calendar.currentDate);
  if (profDay) { await daySession!.post('Profiler.start'); }
  const s = performance.now();
  dates.push(g.calendar.currentDate);
  tick();
  if (profDay) { const { profile } = await daySession!.post('Profiler.stop') as any; writeFileSync(`/tmp/perf/day-${dates.at(-1)}.cpuprofile`, JSON.stringify(profile)); }
  times.push(performance.now() - s);
  await new Promise((r) => setImmediate(r)); // wie im Browser: jeder Tag eine eigene Aufgabe (Zwischenspeicher je Aufgabe)
  if (process.env.HEAPEVERY && d % Number(process.env.HEAPEVERY) === 0) console.log(`\nH d${d} ${g.calendar.currentDate} heap ${heap().toFixed(0)} MB json ${(JSON.stringify(g).length / 1e6).toFixed(1)} MB`);
  if ((process.env.SNAPAT ?? '').split(',').includes(String(d))) { gc?.(); const { writeHeapSnapshot } = await import('node:v8'); console.log('\nSNAP', d, heap().toFixed(0), writeHeapSnapshot(`/tmp/perf/snap-${d}.heapsnapshot`), heap().toFixed(0)); }
  if (d % 7 === 0) process.stdout.write(`W${d / 7}:${times.slice(-7).reduce((a, b) => a + b, 0).toFixed(0)} `);
}
console.log();
const sorted = [...times].sort((a, b) => a - b);
const sum = times.reduce((a, b) => a + b, 0);
console.log(`DAYS ${days} → ${g.calendar.currentDate}  sum ${(sum / 1000).toFixed(2)} s  avg ${(sum / days).toFixed(1)} ms  p50 ${sorted[days >> 1].toFixed(1)}  p95 ${sorted[Math.floor(days * 0.95)].toFixed(1)}  max ${sorted[days - 1].toFixed(0)}  week avg ${(sum / days * 7).toFixed(0)} ms`);
if (process.env.TOPDAYS) console.log('SLOWEST', times.map((t, i) => [t, dates[i]] as const).sort((a, b) => b[0] - a[0]).slice(0, Number(process.env.TOPDAYS)).map(([t, d]) => `${d} ${t.toFixed(0)}`).join(', '));
console.log(`HEAP end ${heap().toFixed(0)} MB`);
if (process.env.HEAPSNAP) { const { writeHeapSnapshot } = await import('node:v8'); console.log('SNAP', writeHeapSnapshot(process.env.HEAPSNAP)); }
// Namen im Welt-Transferprotokoll stehen seit Runde 3 als „¦xxxx“ (game/worldTransfers.ts): für den Vergleich mit älteren Ständen zurückgewandelt.
if (process.env.HASH === '1') console.log('HASH', createHash('sha1').update(JSON.stringify(g).replace(/\u00a6([0-9a-f]{4})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)))).digest('hex').slice(0, 12));

if (session) {
  const { profile } = await session.post('Profiler.stop') as any;
  if (process.env.PROFOUT) writeFileSync(process.env.PROFOUT, JSON.stringify(profile));
  const dt = (profile.endTime - profile.startTime) / 1000 / Math.max(1, profile.samples.length);
  const self = new Map<string, number>();
  const byId = new Map<number, any>(profile.nodes.map((n: any) => [n.id, n]));
  const incl = new Map<string, number>();
  const walk = (n: any, stack: Set<string>): number => {
    const key = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`;
    const own = (n.hitCount ?? 0) * dt;
    self.set(key, (self.get(key) ?? 0) + own);
    const had = stack.has(key); stack.add(key);
    let s = own; for (const c of n.children ?? []) s += walk(byId.get(c), stack);
    if (!had) { stack.delete(key); incl.set(key, (incl.get(key) ?? 0) + s); }
    return s;
  };
  walk(profile.nodes[0], new Set());
  const top = Number(process.env.TOP ?? 40);
  console.log('--- self ms'); for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, top)) console.log(v.toFixed(0).padStart(7), k);
  console.log('--- inclusive ms'); for (const [k, v] of [...incl].sort((a, b) => b[1] - a[1]).slice(0, top * 2)) console.log(v.toFixed(0).padStart(7), k);
}
