// Spielstände mit offenem Ergebnis-Fenster (Teambuilding, Fanclubbesuche, Tournee, Weihnachtsfeier) für Mockups:
//   node scripts/run-ts.mjs tests/mockups/result-prep.ts <ordner>
import { writeFileSync, mkdirSync } from 'node:fs';
import { compressToUTF16 } from 'lz-string';
import { createNewGame } from '../../src/game/newGame';
import { HEADLESS_UI, processDay } from '../../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../../src/game/ownMatch';
import { leaguesFor, leaguePreview } from '../../src/screens/newgame/clubPreview';
import type { Game } from '../../src/game/state';
import { planEvent, busyDays } from '../../src/game/calendarPlans';
import { tourOffers, xmasCost } from '../../src/game/clubTrips';
import { xmasDefs } from '../../src/data/clubTrips';
import { addDaysUTC } from '../../src/data/activities';
import { SAVE_VERSION } from '../../src/engine/save';
import { clubMgmt } from '../../src/game/clubMgmt';

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null), setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; }, clear: () => store.clear(),
};
const dir = process.argv[2] || 'test-output/result-mock';
mkdirSync(dir, { recursive: true });
const mgr = { name: 'Test', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'ex_pro', startMode: 'manager' } as any;
const write = (g: Game, file: string) => {
  const c = g.clubs[g.managedClubId];
  const data = { meta: { slot: 'sim', name: file, managerName: 'Test', clubName: c.name, clubId: c.id, season: g.season, gameDate: g.calendar.currentDate, savedAt: new Date().toISOString(), version: SAVE_VERSION }, game: g };
  writeFileSync(`${dir}/${file}`, 'LZ1:' + compressToUTF16(JSON.stringify(data)));
  console.log(`${dir}/${file}: ${c.name}, ${g.calendar.currentDate}, Ergebnisse ${clubMgmt(g).planResults?.length ?? 0}`);
};
const tick = (g: Game) => { if (!processDay(g, HEADLESS_UI)) { const due = findOwnMatchDue(g); if (due) { quickSimOwnMatch(g, due); processDay(g, HEADLESS_UI); } } };
const free = (g: Game, from: string, days: number) => {
  const busy = busyDays(g);
  const match = new Set(g.fixtures.filter((m) => m.involvesPlayerClub).map((m) => m.date));
  for (let d = from, i = 0; i < 60; i++, d = addDaysUTC(d, 1)) {
    let ok = true;
    for (let k = 0; k < days; k++) { const x = addDaysUTC(d, k); if (busy.has(x) || match.has(x)) ok = false; }
    if (ok) return d;
  }
  return from;
};
const runTo = (g: Game, end: string) => { let n = 0; while (g.calendar.currentDate <= end && n++ < 400) tick(g); };
const plan = (g: Game, type: any, days: number, meta: any, label: string, from?: string, cost = 0) => {
  const start = free(g, from ?? addDaysUTC(g.calendar.currentDate, 2), days);
  const e = planEvent(g, type, start, days, cost, meta, label, () => undefined);
  if (e) throw new Error(e);
  runTo(g, addDaysUTC(start, days - 1));
};
const pids = (g: Game, n: number) => g.clubs[g.managedClubId].playerIds.filter((id) => !g.players[id]?.isYouth).slice(0, n);
const make = (club: string, startYear?: number) => createNewGame({ managedClubId: club, manager: mgr, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, ...(startYear ? { startYear } : {}) } as any);

if (!process.env.ONLY) { const g = make('fra'); plan(g, 'teambuilding', 1, { goal: 'zusammenhalt', idea: 'abend' }, 'Teambuilding: Kegelabend'); write(g, 'r1-teambuilding-1975.txt'); }
if (!process.env.ONLY) { const g = make('fra'); plan(g, 'fanvisit', 1, { pids: pids(g, 5) }, 'Fanclubbesuche'); write(g, 'r2-fanvisit-1975.txt'); }
if (!process.env.ONLY) { const g = make('fra'); const o = tourOffers(g).find((x) => x.def.id === 'kuestenturnier')!; plan(g, 'tour', o.days, { tourId: o.def.id, money: o.fee }, `Sommertournee: ${o.name}`); write(g, 'r3-tour-1975.txt'); }
const lgs = leaguesFor('ger', 2017).filter((l) => l.tier === 1);
const top = leaguePreview(lgs[0].key, 'ger', 2017)[0].id;
{
  const g = make(top, 2017);
  const o = tourOffers(g).find((x) => x.def.id === 'asien')!;
  plan(g, 'tour', o.days, { tourId: o.def.id, money: o.fee }, `Sommertournee: ${o.name}`);
  write(g, 'r4-tour-2017.txt');
  clubMgmt(g).planResults = [];
  runTo(g, '2017-11-28');
  g.clubs[g.managedClubId].finances.balance = Math.max(g.clubs[g.managedClubId].finances.balance, 1e8);
  const d = xmasDefs(2017).find((x) => x.id === 'show')!;
  plan(g, 'xmas', 1, { xmasId: d.id, guests: ['family', 'sponsors'] }, `Weihnachtsfeier: ${d.label}`, '2017-12-01', xmasCost(g, d, ['family', 'sponsors']));
  write(g, 'r5-xmas-2017.txt');
}
