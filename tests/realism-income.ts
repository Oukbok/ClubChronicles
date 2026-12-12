// Realismus: Einnahmen je Posten (Vorsaison) des eigenen Vereins gegen die KI-Vereine der Liga.
// node scripts/run-ts.mjs tests/realism-income.ts <stand.txt> [saisons-zurück=1]
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
const raw = readFileSync(process.argv[2], 'utf8');
const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game;
const back = Number(process.argv[3] ?? 1);
const ids = new Set((g.table?.rows ?? []).map((r: any) => r.clubId));
const keys = ['ticketSales', 'tvMoney', 'sponsorship', 'advertising', 'merchandise', 'catering', 'prizeMoney', 'commercial', 'matchday', 'membership', 'other', 'transferIncome'];
const M = (v: number) => (v / 1e6).toFixed(1);
const rows = Object.values<any>(g.clubs).filter((c) => ids.has(c.id)).map((c) => { const h = c.finances.seasonHistory ?? []; return { c, h: h[h.length - back] }; }).filter((x) => x.h)
  .sort((a, b) => b.h.revenue - a.h.revenue);
console.log(`Saison ${rows[0]?.h.season} | Spalten: Umsatz | ${keys.join(' ')}`);
for (const { c, h } of rows) console.log(`${c.id === g.managedClubId ? '*' : ' '} ${c.shortName} Ruf ${c.reputation} Zusch ${(c.stadium?.averageAttendanceRate ?? 0).toFixed(2)} Kap ${c.stadium?.capacity} | ${M(h.revenue)} | ${keys.map((k) => M(h.income[k] ?? 0)).join(' ')}`);
console.log('--- Marke/Anlagen');
for (const { c } of rows.slice(0, 8)) console.log(`${c.id === g.managedClubId ? '*' : ' '} ${c.shortName} Marke ${JSON.stringify(c.brand)} Fanshop-Stufe ${c.infrastructure?.merchandising} Megastore ${c.grounds?.modules?.megastore?.level ?? 0} Boost ${c.merchShop?.boost ?? '-'} Deals ${(c.commerce?.deals ?? []).length} Erbe ${JSON.stringify((g as any).legacy?.[c.id] ?? (g as any).clubLegacy?.[c.id] ?? '')}`);
