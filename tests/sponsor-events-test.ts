// Sponsor-Ereignisse ohne Oberfläche (game/sponsorEvents.ts, sponsorBidding.ts, sponsorMood.ts):
//   node scripts/run-ts.mjs tests/sponsor-events-test.ts [stand.txt] [ausgabe-stand.txt]
// Prüft: Stimmung je Vertrag (0–100, Gründe), Ereignisse über eine Saison, vorzeitige Verlängerung auf Anfrage,
// Abwerbeangebot annehmen (Herausforderer übernimmt sofort), Verhandlung mit beiden (drei Runden, Annahme),
// Schieflage annehmen/Frist, Speichern/Laden. Mit Ausgabe: Stand mit offenem Abwerbeangebot (Screenshots).
import { readFileSync, writeFileSync } from 'node:fs';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import { HEADLESS_UI, processDay } from '../src/game/day';
import { migratePositions2 } from '../src/game/positions2Migration';
import { makeOffers } from '../src/engine/sponsorship';
import { askEarlyRenewal, decideSponsorEvent, openSponsorEvents, sponsorEventState, sponsorEvents, sponsorEventsMonthly, type SponsorEvent } from '../src/game/sponsorEvents';
import { BID_ROUNDS, acceptBid, sendDemand, startBid } from '../src/game/sponsorBidding';
import { moodWord } from '../src/game/sponsorMood';
import { clubTierNow } from '../src/game/sponsorGame';
import { yearOf } from '../src/engine/economy';

let fails = 0;
const ok = (c: unknown, msg: string) => { if (!c) { fails++; console.error('FEHLER:', msg); } else console.log('ok', msg); };
const inp = process.argv[2] || 'public/saves/test-2020.txt';
const out = process.argv[3];

const raw = readFileSync(inp, 'utf8');
const data: any = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
const g = data.game;
migratePositions2(g);
delete g.simAutoManage;
const c = g.clubs[g.managedClubId];

// 1) Eine Saison laufen lassen: Stimmungen und Ereignisse entstehen.
for (let i = 0; i < 330; i++) processDay(g, HEADLESS_UI);
const deals = c.commerce?.deals ?? [];
ok(deals.length > 0, `Verträge vorhanden (${deals.length})`);
ok(deals.every((d: any) => typeof d.mood === 'number' && d.mood >= 0 && d.mood <= 100), 'Stimmung je Vertrag 0–100');
ok(deals.some((d: any) => (d.moodWhy ?? []).length > 0), 'Gründe der Stimmung vorhanden');
console.log('  Stimmungen:', deals.slice(0, 6).map((d: any) => `${d.partner}: ${moodWord(d.mood)}`).join(' | '));
const evs = sponsorEvents(g);
console.log('  Ereignisse in ~11 Monaten:', evs.map((e) => `${e.kind}/${e.status}`).join(', ') || 'keine');
ok(Array.isArray(evs), 'Ereignisliste je Manager (humans[…].sponsorEvents)');

const today = () => g.calendar.currentDate;
const fresh = () => (c.commerce.deals as any[]).filter((d) => !openSponsorEvents(g).some((e) => e.dealId === d.id));

// 2) Vorzeitige Verlängerung auf Anfrage (begeisterter Partner).
const dx = fresh().find((d) => d.yearsLeft >= 2) ?? fresh()[0];
if (dx.yearsLeft < 2) { dx.yearsLeft = 3; dx.yearsTotal = Math.max(dx.yearsTotal, 3); }
dx.mood = 92;
const before = { left: dx.yearsLeft, value: dx.annualValue };
const ask = askEarlyRenewal(g, dx.id);
ok(!!ask.event, `Anfrage bringt Angebot (${ask.text})`);
if (ask.event) {
  const r = decideSponsorEvent(g, ask.event.id, 'accept');
  ok(r.ok && dx.yearsLeft > before.left && !!dx.next, `Verlängert: ${before.left} → ${dx.yearsLeft} Jahre, ab nächster Saison ${dx.next?.annualValue}`);
}
ok(!askEarlyRenewal(g, dx.id).event, 'Zweite Anfrage in derselben Saison geht nicht');

// Hilfsfunktion: Ereignis direkt anlegen.
const st = sponsorEventState(g);
function add(kind: SponsorEvent['kind'], d: any, extra: Partial<SponsorEvent> = {}): SponsorEvent {
  const e: SponsorEvent = { id: `spe${++st.seq}`, kind, clubId: c.id, date: today(), until: today(), dealId: d.id, slot: d.slot, partner: d.partner, industry: d.industry, country: d.country, status: 'open', ...extra };
  e.until = '2099-01-01';
  st.list.unshift(e);
  return e;
}
const challenger = (d: any, pct: number) => {
  const o = makeOffers({ club: c, year: yearOf(today()), season: g.season, tier: clubTierNow(g, c), deals: c.commerce.deals, until: '2099-01-01' }, d.slot, 2, `t${st.seq}`)[0];
  return { ...o, annualValue: Math.round(d.annualValue * (1 + pct)), years: 4 };
};

// 3) Abwerbeangebot annehmen.
const dp = fresh().find((d) => d.slot === 'brust') ?? fresh()[0];
const ch = challenger(dp, 0.3);
const ep = add('poach', dp, { pct: 0.3, offer: ch, popup: true });
const bal = c.finances.balance;
const rp = decideSponsorEvent(g, ep.id, 'accept');
const nowDeal = c.commerce.deals.find((d: any) => d.slot === dp.slot && d.partner === ch.partner);
ok(rp.ok && !!nowDeal && !c.commerce.deals.includes(dp), `Herausforderer übernimmt sofort (${rp.text})`);
ok(c.finances.balance === bal, 'Keine Ablöse für den Verein');

// 4) Verhandlung mit beiden: drei Runden, dann bisherigen Partner nehmen.
const db = fresh().find((d) => ['brust', 'ausruester', 'premium', 'banden', 'aermel', 'copartner'].includes(d.slot) && d !== nowDeal) ?? fresh()[0];
db.mood = 80;
const eb = add('poach', db, { pct: 0.25, offer: challenger(db, 0.25), popup: true });
const bid = startBid(g, eb.id);
ok(!!bid && bid.firms.length === 2, 'Verhandlung mit beiden eröffnet');
for (let r = 0; r < BID_ROUNDS; r++) {
  const top = Math.max(...bid!.firms.map((f) => f.value));
  sendDemand(g, eb.id, { value: Math.round(top * 1.06), years: 4, title: 0, camp: true });
}
console.log('  Runden:', bid!.hist.map((h) => h.join(' / ')).join(' → '));
ok(bid!.round === BID_ROUNDS || eb.status !== 'open', 'Drei Runden gespielt');
ok(!!sendDemand(g, eb.id, { value: 1, years: 3, title: 0, camp: true }), 'Keine vierte Runde');
const oldF = bid!.firms.find((f) => f.side === 'old')!;
if (eb.status === 'open' && !oldF.out) {
  const v = oldF.value;
  ok(acceptBid(g, eb.id, 'old') === null && db.annualValue === v && eb.status === 'done', `Bisheriger Partner bleibt zu ${v}`);
} else console.log('  (bisheriger Partner ausgestiegen – Annahme übersprungen)');

// 5) Schieflage: annehmen kürzt, Frist ohne Antwort kürzt ebenfalls.
const dc = fresh()[0];
const v0 = dc.annualValue;
const ec = add('crisis', dc, { pct: 0.3, popup: true });
ok(decideSponsorEvent(g, ec.id, 'accept').ok && Math.abs(dc.annualValue - v0 * 0.7) <= 500, `Schieflage angenommen: ${v0} → ${dc.annualValue}`);
const dc2 = fresh()[0];
const v1 = dc2.annualValue;
const ec2 = add('crisis', dc2, { pct: 0.3, popup: true });
ec2.until = '2000-01-01';
sponsorEventsMonthly(g, c, today());
ok(ec2.status === 'done' && dc2.annualValue < v1, `Frist abgelaufen: Partner kürzt selbst (${ec2.outcome})`);

// 6) Speichern/Laden: Daten sind reines JSON.
const back = JSON.parse(JSON.stringify(g));
ok(back.humans?.h1?.sponsorEvents?.list?.length === sponsorEvents(g).length, 'Ereignisse überstehen Speichern/Laden');

if (out) {
  const d = fresh().find((x) => x.slot === 'brust') ?? fresh()[0];
  const e = add('poach', d, { pct: 0.32, offer: challenger(d, 0.32), popup: true, cause: 'Der Verein ist mehr wert geworden, als der laufende Vertrag zahlt.' });
  e.until = '2099-01-01';
  const d2 = fresh().find((x) => x !== d && x.yearsLeft >= 1) ?? fresh()[1];
  d2.mood = 90; if (d2.yearsLeft < 2) { d2.yearsLeft = 3; }
  st.once = {};
  askEarlyRenewal(g, d2.id);
  const d3 = fresh().find((x) => x !== d && x !== d2);
  if (d3) add('crisis', d3, { pct: 0.3, popup: true, seen: true, cause: 'Die Pandemie legt das Geschäft lahm.' });
  writeFileSync(out, 'LZ1:' + compressToUTF16(JSON.stringify(data)));
  console.log('Stand geschrieben:', out);
}

console.log(fails ? `${fails} Fehler` : 'Alle Prüfungen bestanden.');
process.exit(fails ? 1 : 0);
