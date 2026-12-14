// Realismus 12/2026: Stärke nach Alter (Liga + Weltpool), ≥85/≥80 je Altersgruppe und Potenzial-Lücke.
// node scripts/run-ts.mjs tests/realism-agecurve.ts <stand.txt>
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
const raw = readFileSync(process.argv[2], 'utf8');
const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game;
const year = Number(g.calendar.currentDate.slice(0, 4));
const rows: { age: number; ov: number; pot: number; src: string }[] = [];
for (const p of Object.values(g.players) as any[]) rows.push({ age: p.age, ov: p.overall, pot: p.development?.truePotential ?? p.potential, src: 'L' });
for (const w of (g.worldPool?.p ?? []) as any[]) rows.push({ age: year - w[6], ov: w[8], pot: w[9], src: 'W' });
const bk = [[16, 19], [20, 21], [22, 23], [24, 25], [26, 27], [28, 29], [30, 31], [32, 40]];
console.log('Jahr', year, 'Spieler', rows.length);
for (const [a, b] of bk) {
  const r = rows.filter((x) => x.age >= a && x.age <= b);
  console.log(`${a}-${b}: n=${r.length} ≥90 ${r.filter((x) => x.ov >= 90).length} ≥85 ${r.filter((x) => x.ov >= 85).length} ≥80 ${r.filter((x) => x.ov >= 80).length} | Pot≥90 ${r.filter((x) => x.pot >= 90).length} Pot≥85 ${r.filter((x) => x.pot >= 85).length} | Lücke Pot≥85: Ø ${(r.filter((x) => x.pot >= 85).reduce((s, x) => s + x.pot - x.ov, 0) / Math.max(1, r.filter((x) => x.pot >= 85).length)).toFixed(1)}`);
}
