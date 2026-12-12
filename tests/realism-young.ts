// Realismus: Starspieler mit hohem Potenzial – Stand, Alter, Verein (Ruf), Trainerteam.
// node scripts/run-ts.mjs tests/realism-young.ts <stand.txt>
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { LEGENDS } from '../src/data/legends';
const raw = readFileSync(process.argv[2], 'utf8');
const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game;
const year = Number(g.calendar.currentDate.slice(0, 4));
const rows: string[] = [];
for (const d of LEGENDS) {
  const pid = g.legends2?.done?.[d.id];
  if (!pid || pid === '-' || pid === '~') continue;
  const p = g.players[pid];
  const wp = !p && (g.worldPool?.p ?? []).find((w: any) => w[0] === pid);
  if (d.potential < 92) continue;
  if (p) rows.push(`${d.lastName.padEnd(14)} Pot ${d.potential} → wahr ${p.development?.truePotential ?? p.potential} | ${p.age} J. Stärke ${p.overall} | ${g.clubs[p.clubId]?.shortName ?? p.clubId} Ruf ${g.clubs[p.clubId]?.reputation ?? '-'} | Prof ${p.hidden?.professionalism ?? p.personality?.professionalism ?? '-'}`);
  else if (wp) rows.push(`${d.lastName.padEnd(14)} Pot ${d.potential} | Welt ${year - wp[6]} J. Stärke ${wp[8]} Pot ${wp[9]} | ${wp[1]}`);
}
console.log(rows.join('\n'));
