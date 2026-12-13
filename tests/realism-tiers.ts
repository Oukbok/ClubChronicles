// Realismus: Stärke der besten Elf in Liga 1 gegen die Spitze der Liga 2 (Weltspieler) und Ruf.
// node scripts/run-ts.mjs tests/realism-tiers.ts <stand.txt>
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
const raw = readFileSync(process.argv[2], 'utf8');
const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game;
const top11 = (ovs: number[]) => { const o = [...ovs].sort((a, b) => b - a).slice(0, 11); return o.reduce((a, b) => a + b, 0) / Math.max(1, o.length); };
const l1 = Object.values<any>(g.clubs).filter((c) => c.playerIds?.length > 15 && !c.id.startsWith('am') && g.table?.rows?.some((r: any) => r.clubId === c.id));
const rows1 = l1.map((c) => ({ id: c.shortName, rep: c.reputation, v: top11(c.playerIds.map((id: string) => g.players[id]?.overall ?? 0)), bal: c.finances.balance, rank: g.table.rows.findIndex((r: any) => r.clubId === c.id) + 1 })).sort((a, b) => b.v - a.v);
console.log('Liga 1 Top11:', rows1.map((r) => `${r.id} ${r.v.toFixed(1)} (Ruf ${r.rep}, Pl ${r.rank})`).join(' | '));
const byClub = new Map<string, number[]>();
for (const w of g.worldPool?.p ?? []) { const a = byClub.get(w[1]) ?? []; a.push(w[8]); byClub.set(w[1], a); }
const sims = Object.entries<any>(g.simClubs ?? {}).filter(([, s]) => s.tier === 2);
const rows2 = sims.map(([id, s]) => ({ id: s.shortName ?? id, str: s.strength, rep: s.reputation, v: top11(byClub.get(id) ?? []), n: byClub.get(id)?.length ?? 0 })).sort((a, b) => b.v - a.v);
console.log('Liga 2 (Sim):', rows2.slice(0, 10).map((r) => `${r.id} ${r.v.toFixed(1)} (Sim ${r.str}, Ruf ${r.rep}, n ${r.n})`).join(' | '));
const med = (xs: number[]) => { const t = [...xs].sort((a, b) => a - b); return t[t.length >> 1]; };
console.log(`Median L1 ${med(rows1.map((r) => r.v)).toFixed(1)} | L1 Platz 15–18 nach Stärke ${rows1.slice(-4).map((r) => r.v.toFixed(1)).join('/')} | L2 Top3 ${rows2.slice(0, 3).map((r) => r.v.toFixed(1)).join('/')} | L2 Median ${med(rows2.map((r) => r.v)).toFixed(1)}`);
