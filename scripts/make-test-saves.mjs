// =============================================================================
// Test-Vorlagen erzeugen (Wunsch Pascal 11.12.2026, ersetzt die drei Stände nach 10/25/50 Jahren):
//   ein durchgehender Lauf ab 1975 als Manager „Pascal Franke“ (erstes Gesicht der Galerie),
//   Start Frankfurt Rot, Sicherung jeweils am 10.12. von 1980, 1990, 2000, 2010, 2020 und 2030
//   → public/saves/test-1980.txt … test-2030.txt und public/saves/index.json (im Spiel unter
//   Spiel laden › Test-Vorlagen). Nur zum Testen, nicht im fertigen Spiel.
// Ein Simulationslauf (tests/sim.ts) mit Manager-Autopilot (MANAGER=1, tests/simManager*.ts):
// Trainerteam, Bauen/Jugend, Postfach-Entscheidungen, Pressekonferenzen, Halbzeit-Ansprachen,
// Versammlungen, Kalender (Testspiele, Sichtung, Tournee, Weihnachtsfeier), Trainingslager
// (CAMP=drills), Versprechen zum ersten Training (PROMISES=aware) und Fähigkeiten wie ein
// Mensch; Kader, Verträge und Transfers wie die KI. Dauert etwa 20–40 Minuten:
//   node scripts/make-test-saves.mjs
// Danach steht die Karriere je Stand (Platzierungen, Titel) in test-output/test-saves-career.md.
// =============================================================================
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import lz from 'lz-string';
import { addTestPoints } from './test-saves-points.mjs';

const YEARS = [1980, 1990, 2000, 2010, 2020, 2030];
const START = 1975;
const file = (y) => `test-${y}.txt`;
execFileSync('node', ['scripts/sim.mjs', String(Math.max(...YEARS) - START)], {
  stdio: ['ignore', 'inherit', 'inherit'],
  env: {
    ...process.env, CLUB: process.env.CLUB ?? 'fra', MANAGER: '1', CAMP: 'drills', PROMISES: 'aware',
    // Realismus wie der Standard im Spielstart (Lebendige Geschichte, Ligen + Vereine): damit haben die Vorlagen
    // „Entwicklung der Ligen“ und der Lauf prüft alle Einflüsse aufs Ligaansehen (tests/simLeagueRepCheck.ts).
    REALISM: process.env.REALISM ?? 'standard',
    DUMPS: YEARS.map((y) => `${y - START}:public/saves/${file(y)}`).join(','), SEED: process.env.SEED ?? '1975',
  },
});

// Ungenutzte Fähigkeitspunkte aller Stufen zum Ausprobieren (Wunsch Pascal 15.12.2026).
for (const r of addTestPoints(YEARS)) console.log(`test-${r.year}: Fähigkeitspunkte Bronze ${r.bronze}, Silber ${r.silver}, Gold ${r.gold}`);

const today = new Date().toISOString().slice(0, 10);
const report = [`# Karriere Pascal Franke in den Test-Vorlagen (erzeugt ${today})`, ''];
const list = YEARS.map((y) => {
  const raw = readFileSync(`public/saves/${file(y)}`, 'utf8');
  const { meta, game } = JSON.parse(lz.decompressFromUTF16(raw.slice(4)));
  const person = game.humans ? Object.values(game.humans)[0] : game; // seit 12/2026 je Person (game/person.ts)
  const stints = person?.career?.stints ?? game.career?.stints ?? [];
  report.push(`## Stand ${meta.gameDate} (${meta.season}, ${meta.clubName})`);
  for (const s of stints) {
    const titles = s.seasons.flatMap((x) => (x.titles ?? []).map((t) => `${t} ${x.season}`));
    const best = s.seasons.filter((x) => x.tier === 1).map((x) => x.pos);
    report.push(`- ${s.clubName} seit ${s.from}${s.to ? ` bis ${s.to}` : ''}: ${s.seasons.length} Saisons, Ligen ${[...new Set(s.seasons.map((x) => x.tier))].join('/') || '-'}, beste Platzierung 1. Liga ${best.length ? Math.min(...best) : '-'}`);
    report.push(`  - Titel: ${titles.join(', ') || 'keine'}`);
    report.push(`  - Platzierungen: ${s.seasons.map((x) => `${x.season.slice(2)} ${x.tier}.L/${x.pos}`).join(' · ')}`);
  }
  report.push('');
  return { file: file(y), name: `Test ${y}`, clubName: meta.clubName, season: meta.season, gameDate: meta.gameDate, generated: today, note: `Pascal Franke seit 1975 · erzeugt ${today}` };
});
writeFileSync('public/saves/index.json', JSON.stringify(list, null, 2) + '\n');
// Karten-Angaben fürs Fenster „Spiel laden“ (Platz, Form, Kontostand …; Wunsch Pascal 17.12.2026).
execFileSync('node', ['scripts/run-ts.mjs', 'scripts/test-saves-cards.ts'], { stdio: ['ignore', 'inherit', 'inherit'] });
mkdirSync('test-output', { recursive: true });
writeFileSync('test-output/test-saves-career.md', report.join('\n') + '\n');
console.log('Vorlagen geschrieben:', YEARS.map(file).join(', '));
console.log(report.join('\n'));
