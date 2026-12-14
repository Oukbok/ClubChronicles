// =============================================================================
// Stadion-Veranstaltungen (engine/stadiumEvents.ts, game/stadiumEvents.ts):
// Veranstaltungswert, Anfragen je Epoche/Land/Qualität, Ablauf eines Jahres.
//   node scripts/run-ts.mjs tests/stadium-events-test.ts   (npm run test:stadiumevents)
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { Game } from '../src/game/state';
import { eventMoney, eventOutlook, eventQuality } from '../src/engine/stadiumEvents';
import { eventsState, setEventsAuto, stadiumEventsDaily, answerEventRequest } from '../src/game/stadiumEvents';
import { migrateStadiumEvents } from '../src/game/loadMigrations';
import { CalendarEngine } from '../src/engine/calendar';
import { loungeLimit } from '../src/engine/stadiumStandard';
import { formatMoney, yearOf } from '../src/engine/economy';
import { revenueOf } from '../src/engine/clubEconomy';
import type { Club } from '../src/types';
import { personOf } from '../src/game/person';

let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };

const g: Game = createNewGame({
  managedClubId: 'fra',
  manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
const me = g.clubs[g.managedClubId];
const orig = JSON.parse(JSON.stringify(me.stadium));

/** Stadion auf den Stand eines Neubaus im Jahr `y` bringen (volles Dach, Komfortsitze, Logen, Videowand, Bahnhof). */
function modernize(c: Club, y: number, roof = true) {
  c.stadium.built = y;
  for (const b of c.stadium.blocks!) {
    b.roof = roof ? 'full' : 'partial';
    for (const t of b.tiers) { t.seat = y >= 1985 ? 'schale' : 'bank'; t.rows = 36; }
    b.lounges = y >= 1985 ? loungeLimit(b.id, y) : 0;
    b.vip = y >= 1980 && (b.id.startsWith('main') || b.id.startsWith('opp'));
  }
  c.stadium.extras = { board: y >= 2005 ? 'cube' : y >= 1994 ? 'video' : 'elektro', spots: y >= 2005 ? ['center'] : ['north', 'south'], ads: 'druck', track: false };
  c.stadium.condition = 100;
  const gm: any = (c.grounds ??= {} as any);
  gm.modules = { ...(gm.modules ?? {}), transit: { level: 4 }, parking: { level: 4 } };
}
const sum = (o: ReturnType<typeof eventOutlook>, y: number) => o.reduce((s, k) => s + k.expected * eventMoney(k.feeBase, y), 0);

console.log('\nJahr  Fall           Wert  Sommer (Anz./Miete)        Winter (Anz./Miete)       Umsatz-Anteil');
const rev1975 = 4.5e6;
for (const y of [1975, 1985, 1995, 2005, 2015, 2025]) {
  for (const [name, mod] of [['Bestand 1975', false], ['Neubau', true]] as const) {
    me.stadium = JSON.parse(JSON.stringify(orig));
    if (mod) modernize(me, y);
    const q = eventQuality(me, y);
    if (y === 1975) console.log('  Plätze', q.capacity);
    const s = eventOutlook(me, y, 'Deutschland', 'summer', true, q), w = eventOutlook(me, y, 'Deutschland', 'winter', true, q);
    const n = (o: typeof s) => o.reduce((a, k) => a + k.expected, 0).toFixed(1);
    const total = sum(s, y) + sum(w, y);
    const share = total / (rev1975 * (await import('../src/engine/economy')).economyScale(y));
    console.log(`${y}  ${name.padEnd(14)} ${String(q.score).padStart(4)}  ${n(s).padStart(5)} / ${formatMoney(sum(s, y), y).padEnd(18)} ${n(w).padStart(5)} / ${formatMoney(sum(w, y), y).padEnd(18)} ${(share * 100).toFixed(1)} %`);
  }
}

// Qualität: modern > Bestand, und mehr Anfragen
me.stadium = JSON.parse(JSON.stringify(orig));
const qOld = eventQuality(me, 2015);
const eOld = eventOutlook(me, 2015, 'Deutschland', 'summer', true, qOld).reduce((a, k) => a + k.expected, 0);
modernize(me, 2015);
const qNew = eventQuality(me, 2015);
const eNew = eventOutlook(me, 2015, 'Deutschland', 'summer', true, qNew).reduce((a, k) => a + k.expected, 0);
ok(qNew.score > qOld.score + 20, `Neubau 2015 hat höheren Veranstaltungswert (${qOld.score} → ${qNew.score})`);
ok(eNew > eOld * 1.5, `Neubau bekommt deutlich mehr Anfragen (${eOld.toFixed(1)} → ${eNew.toFixed(1)})`);
// Epoche: Konzerte selten 1975, häufig 2025
const c75 = eventOutlook(me, 1976, 'Deutschland', 'summer', true).find((k) => k.def.kind === 'concert')!.expected;
const c25 = eventOutlook(me, 2025, 'Deutschland', 'summer', true).find((k) => k.def.kind === 'concert')!.expected;
ok(c25 > c75 * 5, `Konzerte 1976 ${c75} → 2025 ${c25} je Sommer`);
// Land: Rugby nur in Rugby-Ländern, Eishockey nur in Eishockey-Ländern
ok(!eventOutlook(me, 2015, 'Deutschland', 'summer', true).some((k) => k.def.kind === 'rugby'), 'kein Rugby in Deutschland');
ok(eventOutlook(me, 2015, 'Frankreich', 'summer', true).some((k) => k.def.kind === 'rugby' && k.expected > 0), 'Rugby in Frankreich');
ok(eventOutlook(me, 2015, 'Deutschland', 'winter', true).some((k) => k.def.kind === 'hockey' && k.expected > 0), 'Eishockey im Winter in Deutschland');
ok(!eventOutlook(me, 2015, 'Spanien', 'winter', true).some((k) => k.def.kind === 'hockey'), 'kein Eishockey in Spanien');
// Ostblock vor 1990: wenig Markt
const east = eventOutlook(me, 1985, 'DDR', 'summer', true).reduce((a, k) => a + k.expected, 0);
const west = eventOutlook(me, 1985, 'Deutschland', 'summer', true).reduce((a, k) => a + k.expected, 0);
ok(east < west * 0.5, `DDR 1985 deutlich weniger Anfragen (${east.toFixed(1)} gegen ${west.toFixed(1)})`);
// Winter ohne Dach: keine Konzerte im Winter
modernize(me, 2015, false);
ok(!eventOutlook(me, 2015, 'Deutschland', 'winter', true).some((k) => k.def.kind === 'winterConcert' && k.expected > 0), 'Winterkonzert nur unter vollem Dach');

// Migration alter Schalter
me.stadium.events = { concerts: true, lastYear: 1975 } as any;
migrateStadiumEvents(g);
ok(me.stadium.events!.auto === true && !('concerts' in me.stadium.events!), 'alte Schalter → Geschäftsstelle sagt zu');
migrateStadiumEvents(g);
ok(me.stadium.events!.auto === true, 'Migration idempotent');

// Ablauf eines Jahres: modernes Stadion, selbst entscheiden
me.stadium = JSON.parse(JSON.stringify(orig));
modernize(me, 1976);
me.stadium.events = {};
const ev = eventsState(me);
const inc0 = me.finances.income.events ?? 0;
const bal0 = me.finances.balance;
let d = '1976-04-28';
const msgs0 = personOf(g).messages.length;
for (let i = 0; i < 110; i++) {
  g.calendar.currentDate = d;
  stadiumEventsDaily(g, d);
  if (d === '1976-05-02') {
    const open = (ev.requests ?? []).filter((r) => r.status === 'open');
    ok(open.length > 0, `Anfragen am 1. Mai: ${open.map((r) => `${r.date} ${r.kind}`).join(', ')}`);
    open.forEach((r, k) => answerEventRequest(g, r.id, k !== 1));
  }
  d = CalendarEngine.addDays(d, 1);
}
const done = (ev.requests ?? []).filter((r) => r.status === 'done');
ok(done.length > 0 && (me.finances.income.events ?? 0) - inc0 === done.reduce((s, r) => s + r.fee, 0), `Miete gebucht: ${formatMoney((me.finances.income.events ?? 0) - inc0, 1976)} in Bilanz-Zeile Veranstaltungen`);
ok((ev.requests ?? []).every((r) => r.status !== 'open' && r.status !== 'yes'), 'keine offenen Anfragen nach dem Sommer');
ok(personOf(g).messages.length >= msgs0 + 2, 'Nachrichten: Anfragen + Abrechnung');
ok((ev.closed ?? []).includes('1976-summer'), 'Sommer abgerechnet');
console.log('  Kontostand', formatMoney(me.finances.balance - bal0, 1976), ' Umsatzanteil', ((me.finances.income.events ?? 0) / Math.max(1, revenueOf(me.finances)) * 100).toFixed(1), '%');
// Winter mit „Geschäftsstelle sagt zu“
setEventsAuto(g, true);
modernize(me, 1990);
for (const day of ['1990-11-01', '1990-11-02']) { g.calendar.currentDate = day; stadiumEventsDaily(g, day); }
const w = (ev.requests ?? []).filter((r) => r.window === 'winter');
ok(w.length > 0 && w.every((r) => r.status === 'yes'), `Winter: ${w.length} Anfragen gleich zugesagt (${w.map((r) => r.kind).join(', ') || '–'})`);
void yearOf;

console.log(fails ? `\n${fails} Prüfung(en) fehlgeschlagen` : '\nAlle Prüfungen bestanden');
process.exit(fails ? 1 : 0);
