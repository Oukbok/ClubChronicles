// Realismus: Ausländeranteil der Liga 1 nach Herkunft des Spielers (ID-Muster).
// node scripts/run-ts.mjs tests/realism-foreign.ts <stand.txt>
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
const raw = readFileSync(process.argv[2], 'utf8');
const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game;
const ids = new Set((g.table?.rows ?? []).map((r: any) => r.clubId));
const kind = (id: string) => id.includes('_y_') || id.includes('_y') && /_y\d/.test(id) ? 'Jugend' : /_r\d{4}_/.test(id) ? 'Nachrücker' : /_(t|imp)\d{4}/.test(id) ? 'Ausland-erzeugt' : /_uk\d{4}/.test(id) ? 'unten-erzeugt' : /^w/.test(id) ? 'Welt' : /_p\d+$/.test(id) ? 'Start' : /leg|^L/.test(id) ? 'Star' : 'sonst';
const by: Record<string, [number, number]> = {};
let all = 0, fr = 0;
for (const c of Object.values<any>(g.clubs)) {
  if (!ids.has(c.id) || c.id === g.managedClubId) continue;
  for (const id of c.playerIds) { const p = g.players[id]; if (!p) continue; const f = p.nationality !== 'GER' ? 1 : 0; const k = kind(id); by[k] ??= [0, 0]; by[k][0]++; by[k][1] += f; all++; fr += f; }
}
console.log(`${g.season} KI Liga 1: ${all} Spieler, Ausländer ${(100 * fr / all).toFixed(0)} % |`, Object.entries(by).sort((a, b) => b[1][0] - a[1][0]).map(([k, [n, f]]) => `${k} ${n} (${(100 * f / n).toFixed(0)} % A.)`).join(' | '));
const ex = Object.values<any>(g.clubs).filter((c) => ids.has(c.id)).flatMap((c) => c.playerIds).filter((id: string) => kind(id) === 'sonst').slice(0, 8);
console.log('sonst z. B.', ex.join(' '));
