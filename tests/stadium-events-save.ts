// Spielstand für Screenshots des Fensters „Veranstaltungen“: Vorlage test-2020 mit Anfragen der Winterpause
// und einer abgerechneten Sommerpause.  OUT=datei node scripts/run-ts.mjs tests/stadium-events-save.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import { drawRequests, eventMoney } from '../src/engine/stadiumEvents';
import { CalendarEngine } from '../src/engine/calendar';
import { book } from '../src/engine/finances';

const src = process.env.SRC || 'public/saves/test-1980.txt';
const data = JSON.parse(decompressFromUTF16(readFileSync(src, 'utf8').slice(4))!);
const g = data.game;
const club = g.clubs[g.managedClubId];
const today: string = g.calendar.currentDate;
const year = Number(today.slice(0, 4));
const days = (from: string, to: string) => { const out: string[] = []; for (let d = from; d <= to; d = CalendarEngine.addDays(d, 1)) out.push(d); return out; };
const ev = (club.stadium.events ??= {});
ev.requests = []; ev.gen = [`${year}-summer`, `${year}-winter`]; ev.closed = [`${year}-summer`];
let n = 0;
for (const d of drawRequests(club, year, 'Deutschland', 'summer', days(`${year}-05-25`, `${year}-07-28`), true)) {
  const fee = eventMoney(d.feeBase, year);
  ev.requests.push({ id: `sev-x${n++}`, kind: d.kind, window: 'summer', year, date: d.date, until: d.date, fee, ...(d.count > 1 ? { count: d.count } : {}), status: n % 4 === 3 ? 'no' : 'done' });
  if (n % 4 !== 3) book(club.finances, d.date, fee, 'stadium_events', 'Stadionmiete', true);
}
const wins = [
  ...drawRequests(club, year, 'Deutschland', 'winter', days(CalendarEngine.addDays(today, 8), `${year}-12-30`), true),
  ...drawRequests(club, year + 1, 'Deutschland', 'summer', days(`${year + 1}-05-25`, `${year + 1}-07-28`), true),
];
for (const [i, d] of wins.entries()) {
  ev.requests.push({ id: `sev-x${n++}`, kind: d.kind, window: d.date.slice(5, 7) > '10' ? 'winter' : 'summer', year: Number(d.date.slice(0, 4)), date: d.date, until: CalendarEngine.addDays(today, 7), fee: eventMoney(d.feeBase, year), ...(d.count > 1 ? { count: d.count } : {}), status: i === 0 ? 'yes' : 'open' });
}
console.log(ev.requests.map((r: any) => `${r.date} ${r.kind} ${r.status} ${r.fee}`).join('\n'));
writeFileSync(process.env.OUT || 'test-output/sev-save.txt', 'LZ1:' + compressToUTF16(JSON.stringify(data)));
