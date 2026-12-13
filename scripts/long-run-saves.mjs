// =============================================================================
// Langlauf der Test-Vorlagen (12/2026): jede Vorlage aus public/saves/ gut 10 Saisons
// weiterspielen (Manager-Autopilot wie scripts/make-test-saves.mjs) und je Saison die
// Datenprüfung aus tests/simAudit.ts laufen lassen. Bericht je Vorlage in
// test-output/long/run-<jahr>.log, Endstand in test-output/long/end-<jahr>.txt.
//   node scripts/long-run-saves.mjs                 (alle 6, drei gleichzeitig)
//   YEARS=1980,2030 SEASONS=5 JOBS=2 node scripts/long-run-saves.mjs
// Dauer: etwa 4–6 Minuten je Vorlage.
// =============================================================================
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

const YEARS = (process.env.YEARS ?? '1980,1990,2000,2010,2020,2030').split(',');
const SEASONS = process.env.SEASONS ?? '11'; // 11 = Rest der laufenden Saison + 10 volle
const JOBS = Number(process.env.JOBS ?? 3);
mkdirSync('test-output/long', { recursive: true });

const run = (y) => new Promise((done) => {
  const env = {
    ...process.env, LOAD: `public/saves/test-${y}.txt`, MANAGER: '1', CAMP: 'drills', PROMISES: 'aware', AUDIT: '1',
    DUMP: `test-output/long/end-${y}.txt`, NODE_OPTIONS: '--max-old-space-size=7000',
  };
  const log = `test-output/long/run-${y}.log`;
  const child = spawn(process.execPath, ['scripts/sim.mjs', SEASONS], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  const chunks = [];
  child.stdout.on('data', (d) => chunks.push(d));
  child.stderr.on('data', (d) => chunks.push(d));
  child.on('close', async (code) => {
    const { writeFileSync } = await import('node:fs');
    writeFileSync(log, Buffer.concat(chunks));
    console.log(`${y}: ${code === 0 ? 'fertig' : `FEHLER (Exit ${code})`} → ${log}`);
    done(code ?? 1);
  });
});

const queue = [...YEARS];
const codes = [];
await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async () => {
  while (queue.length) codes.push(await run(queue.shift()));
}));
let finds = 0;
for (const y of YEARS) {
  const text = readFileSync(`test-output/long/run-${y}.log`, 'utf8');
  const f = text.split('\n').filter((l) => l.includes('AUDIT-FUND'));
  finds += f.length;
  console.log(`\n== ${y}: ${f.length} Funde`);
  for (const l of f.slice(0, 20)) console.log(l.trim().slice(0, 300));
}
process.exit(codes.some((c) => c !== 0) ? 1 : 0);
